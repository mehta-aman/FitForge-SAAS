<?php

namespace App\Modules\Finance\Services;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\Membership\Services\MembershipLifecycleService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class FinancialService
{
    public function __construct(
        protected MembershipLifecycleService $lifecycleService
    ) {}

    /**
     * Record a payment installment or full payment against a booking.
     * Enforces duplicate defense, pessimistic locking, invariant checks, and threshold auto-promotion.
     */
    public function recordPayment(
        Booking $booking,
        array $paymentData,
        ?User $actor = null,
        ?string $idempotencyToken = null
    ): Payment {
        $amount = round((float) ($paymentData['amount'] ?? 0.0), 2);
        if ($amount <= 0.0) {
            throw new FinancialException('Payment amount must be greater than zero.');
        }

        $paymentMethod = $paymentData['payment_method'] ?? 'Cash';
        $note = $paymentData['note'] ?? 'Installment payment recorded at counter.';

        return DB::transaction(function () use ($booking, $amount, $paymentMethod, $note, $actor) {
            // Row-level pessimistic locking
            $lockedBooking = Booking::where('id', $booking->id)->lockForUpdate()->firstOrFail();

            // 1. Anti-Duplicate submission protection (15 seconds window for exact same booking, amount & method)
            $recentDuplicate = Payment::where('booking_id', $lockedBooking->id)
                ->where('amount', $amount)
                ->where('payment_method', $paymentMethod)
                ->where('created_at', '>=', Carbon::now()->subSeconds(15))
                ->exists();

            if ($recentDuplicate) {
                throw new FinancialException('Duplicate payment submission detected. Please wait 15 seconds before submitting identical transactions.');
            }

            // 2. Validate against outstanding balance due
            $currentBalance = (float) $lockedBooking->balance_due;
            if ($amount > $currentBalance + 0.009) {
                throw new FinancialException("Payment amount of ₹" . number_format($amount, 2) . 
                    " exceeds current outstanding balance due of ₹" . number_format($currentBalance, 2) . ".");
            }

            // 3. Balance calculations with decimal safety
            $totalAmount = (float) $lockedBooking->total_amount;
            $newPaid = round((float) $lockedBooking->paid_amount + $amount, 2);
            $newBalance = max(0.0, round($totalAmount - $newPaid, 2));
            $paymentStatus = ($newBalance <= 0.0) ? 'full' : ($newPaid > 0.0 ? 'partial' : 'unpaid');

            // 4. Assert mandatory financial invariant: paid_amount + balance_due = total_amount
            if (abs(($newPaid + $newBalance) - $totalAmount) > 0.01) {
                throw new FinancialException("Financial invariant violated: paid (₹{$newPaid}) + balance (₹{$newBalance}) != total (₹{$totalAmount}). Transaction rolled back.");
            }

            // 5. Generate unique receipt number
            $receiptNo = 'REC-' . strtoupper(Str::random(8));

            $payment = Payment::create([
                'gym_id' => $lockedBooking->gym_id,
                'booking_id' => $lockedBooking->id,
                'user_id' => $lockedBooking->user_id,
                'receipt_no' => $receiptNo,
                'amount' => $amount,
                'payment_method' => $paymentMethod,
                'payment_date' => Carbon::now(),
                'note' => $note,
                'recorded_by_user_id' => $actor?->id ?? auth()->id() ?? 1,
            ]);

            // 6. Check if booking was pending due to Rule C initial threshold and can now be activated
            $newStatus = $lockedBooking->status;
            $notes = $lockedBooking->notes ?? '';

            if ($lockedBooking->status === 'pending' && $lockedBooking->package) {
                $gym = $lockedBooking->gym ?? Gym::find($lockedBooking->gym_id);
                $threshold = $this->lifecycleService->evaluatePaymentThreshold($lockedBooking->package, $newPaid, $gym);

                if ($threshold['eligible']) {
                    $newStatus = 'active';
                    $notes = trim($notes . "\n[Activated on " . Carbon::today()->toDateString() . " upon satisfying initial payment threshold of ₹" . number_format($threshold['required_initial'], 2) . "]");
                }
            }

            // 7. Update booking
            $lockedBooking->update([
                'paid_amount' => $newPaid,
                'balance_due' => $newBalance,
                'payment_status' => $paymentStatus,
                'status' => $newStatus,
                'notes' => $notes,
            ]);

            // 8. Immutable audit trail
            AuditLog::create([
                'gym_id' => $lockedBooking->gym_id,
                'user_id' => $actor?->id ?? auth()->id() ?? $lockedBooking->user_id,
                'action' => 'payment.recorded',
                'entity_type' => Payment::class,
                'entity_id' => $payment->id,
                'old_values' => [
                    'paid_amount' => $lockedBooking->getOriginal('paid_amount'),
                    'balance_due' => $lockedBooking->getOriginal('balance_due'),
                    'payment_status' => $lockedBooking->getOriginal('payment_status'),
                ],
                'new_values' => [
                    'payment_id' => $payment->id,
                    'receipt_no' => $receiptNo,
                    'amount' => $amount,
                    'payment_method' => $paymentMethod,
                    'new_paid' => $newPaid,
                    'new_balance' => $newBalance,
                    'payment_status' => $paymentStatus,
                    'status' => $newStatus,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return $payment;
        });
    }

    /**
     * Authorize or reject a refund request under Option A rules.
     * Restricts authorization strictly to owner/super_admin.
     * Enforces refundable balance limits, balance recalculations, and invariant consistency.
     */
    public function processRefund(
        RefundRequest $refund,
        string $action,
        ?string $reviewNote = null,
        ?User $actor = null
    ): array {
        $actor = $actor ?? auth()->user();

        // Option A Enforcement: Strictly Owner or SuperAdmin
        if (!in_array($actor?->role, ['owner', 'super_admin'], true)) {
            throw new FinancialException('Access Restricted: Only executive gym owners possess authorization to approve or process refund cases under Option A.');
        }

        if (!in_array($action, ['approve', 'reject', 'process'], true)) {
            throw new FinancialException("Invalid refund action '{$action}'. Permitted actions: approve, reject, process.");
        }

        return DB::transaction(function () use ($refund, $action, $reviewNote, $actor) {
            $lockedRefund = RefundRequest::where('id', $refund->id)->lockForUpdate()->firstOrFail();
            $lockedBooking = Booking::where('id', $lockedRefund->booking_id)->lockForUpdate()->firstOrFail();

            if ($lockedRefund->status === 'processed' || $lockedRefund->status === 'rejected') {
                throw new FinancialException("Refund case #{$lockedRefund->id} has already been closed with status '{$lockedRefund->status}'.");
            }

            $requestedAmount = (float) $lockedRefund->requested_amount;

            if ($action === 'reject') {
                $lockedRefund->update([
                    'status' => 'rejected',
                    'review_note' => $reviewNote ?? $lockedRefund->review_note,
                    'processed_at' => Carbon::now(),
                ]);

                AuditLog::create([
                    'gym_id' => $lockedRefund->gym_id,
                    'user_id' => $actor->id,
                    'action' => 'refund.rejected',
                    'entity_type' => RefundRequest::class,
                    'entity_id' => $lockedRefund->id,
                    'old_values' => ['status' => $lockedRefund->getOriginal('status')],
                    'new_values' => [
                        'status' => 'rejected',
                        'review_note' => $reviewNote,
                        'rejected_by' => $actor->name,
                    ],
                    'ip_address' => request()->ip() ?? '127.0.0.1',
                    'user_agent' => request()->userAgent() ?? 'FitForge System',
                    'created_at' => Carbon::now(),
                ]);

                return [
                    'status' => 'rejected',
                    'refund' => $lockedRefund->fresh(),
                    'booking' => $lockedBooking->fresh(),
                ];
            }

            // Approval / Process flow
            if ($requestedAmount > (float) $lockedBooking->paid_amount) {
                throw new FinancialException("Refund amount of ₹" . number_format($requestedAmount, 2) . 
                    " cannot exceed total paid amount of ₹" . number_format((float) $lockedBooking->paid_amount, 2) . ".");
            }

            $totalAmount = (float) $lockedBooking->total_amount;
            $newPaid = max(0.0, round((float) $lockedBooking->paid_amount - $requestedAmount, 2));
            $newBalance = max(0.0, round($totalAmount - $newPaid, 2));
            $paymentStatus = ($newBalance <= 0.0) ? 'full' : ($newPaid > 0.0 ? 'partial' : 'unpaid');

            // Invariant assertion
            if (abs(($newPaid + $newBalance) - $totalAmount) > 0.01) {
                throw new FinancialException("Financial invariant violated during refund: paid (₹{$newPaid}) + balance (₹{$newBalance}) != total (₹{$totalAmount}).");
            }

            $newRefundStatus = ($action === 'process') ? 'processed' : 'approved';

            $lockedRefund->update([
                'status' => $newRefundStatus,
                'review_note' => $reviewNote ?? $lockedRefund->review_note,
                'processed_at' => Carbon::now(),
            ]);

            $lockedBooking->update([
                'paid_amount' => $newPaid,
                'balance_due' => $newBalance,
                'payment_status' => $paymentStatus,
                'notes' => trim(($lockedBooking->notes ?? '') . "\n[Refund of ₹" . number_format($requestedAmount, 2) . " authorized by {$actor->name} on " . Carbon::today()->toDateString() . "]"),
            ]);

            AuditLog::create([
                'gym_id' => $lockedRefund->gym_id,
                'user_id' => $actor->id,
                'action' => 'refund.authorized',
                'entity_type' => RefundRequest::class,
                'entity_id' => $lockedRefund->id,
                'old_values' => [
                    'status' => $lockedRefund->getOriginal('status'),
                    'paid_amount' => $lockedBooking->getOriginal('paid_amount'),
                    'balance_due' => $lockedBooking->getOriginal('balance_due'),
                ],
                'new_values' => [
                    'status' => $newRefundStatus,
                    'refund_id' => $lockedRefund->id,
                    'booking_id' => $lockedBooking->id,
                    'amount' => $requestedAmount,
                    'new_paid' => $newPaid,
                    'new_balance' => $newBalance,
                    'payment_status' => $paymentStatus,
                    'authorized_by' => $actor->name,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return [
                'status' => $newRefundStatus,
                'refund' => $lockedRefund->fresh(),
                'booking' => $lockedBooking->fresh(),
                'adjusted_paid' => $newPaid,
                'adjusted_balance' => $newBalance,
            ];
        });
    }

    /**
     * Perform an exhaustive financial audit and ledger reconciliation across all bookings for a gym.
     * Asserts invariant: paid_amount + balance_due == total_amount
     * Asserts payment consistency: sum(payments) - sum(approved_refunds) == booking.paid_amount
     */
    public function reconcileGym(Gym $gym): array
    {
        $bookings = Booking::where('gym_id', $gym->id)
            ->with(['payments', 'refundRequests'])
            ->get();

        $totalBookings = $bookings->count();
        $balancedCount = 0;
        $discrepancies = [];
        $totalGrossRevenue = 0.0;
        $totalOutstandingDues = 0.0;
        $totalRefunded = 0.0;
        $paymentMethodsBreakdown = [
            'Cash' => 0.0,
            'Card' => 0.0,
            'UPI' => 0.0,
            'Bank Transfer' => 0.0,
            'Online' => 0.0,
        ];

        foreach ($bookings as $b) {
            $totalAmount = (float) $b->total_amount;
            $paidAmount = (float) $b->paid_amount;
            $balanceDue = (float) $b->balance_due;

            $totalGrossRevenue += $paidAmount;
            $totalOutstandingDues += $balanceDue;

            // Check invariant: paid + balance == total
            $sum = round($paidAmount + $balanceDue, 2);
            $invariantMatches = (abs($sum - $totalAmount) < 0.01);

            // Payments ledger sum
            $paymentsSum = round((float) $b->payments->sum('amount'), 2);
            $refundsSum = round((float) $b->refundRequests->whereIn('status', ['approved', 'processed'])->sum('requested_amount'), 2);
            $expectedPaid = max(0.0, round($paymentsSum - $refundsSum, 2));

            // Payments breakdown
            foreach ($b->payments as $p) {
                $method = $p->payment_method ?? 'Cash';
                $paymentMethodsBreakdown[$method] = ($paymentMethodsBreakdown[$method] ?? 0.0) + (float) $p->amount;
            }

            $totalRefunded += $refundsSum;

            if ($invariantMatches && abs($expectedPaid - $paidAmount) < 0.01) {
                $balancedCount++;
            } else {
                $discrepancies[] = [
                    'booking_id' => $b->id,
                    'booking_number' => $b->booking_number,
                    'total_amount' => $totalAmount,
                    'paid_amount' => $paidAmount,
                    'balance_due' => $balanceDue,
                    'expected_paid_from_ledger' => $expectedPaid,
                    'payments_sum' => $paymentsSum,
                    'refunds_sum' => $refundsSum,
                    'error' => !$invariantMatches 
                        ? 'Invariant violated: paid + balance != total' 
                        : 'Ledger mismatch: payments - refunds != paid_amount',
                ];
            }
        }

        return [
            'total_bookings_audited' => $totalBookings,
            'balanced_bookings_count' => $balancedCount,
            'discrepancies_count' => count($discrepancies),
            'discrepancies' => $discrepancies,
            'is_fully_reconciled' => count($discrepancies) === 0,
            'metrics' => [
                'gross_revenue' => $totalGrossRevenue,
                'outstanding_dues' => $totalOutstandingDues,
                'total_refunded' => $totalRefunded,
                'payment_methods' => $paymentMethodsBreakdown,
            ],
        ];
    }
}
