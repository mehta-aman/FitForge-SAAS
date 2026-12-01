<?php

namespace App\Modules\Finance\Services;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Finance\Actions\RecordPaymentAction;
use App\Modules\Finance\Contracts\PaymentServiceInterface;
use App\Modules\Finance\DTOs\PaymentData;
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\Membership\Services\MembershipLifecycleService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class FinancialService implements PaymentServiceInterface
{
    public function __construct(
        protected MembershipLifecycleService $lifecycleService,
        protected ?RecordPaymentAction $recordPaymentAction = null
    ) {
        $this->recordPaymentAction = $recordPaymentAction ?? app(RecordPaymentAction::class);
    }

    /**
     * Record a payment installment or full payment against a booking.
     * Enforces duplicate defense, pessimistic locking, invariant checks, and threshold auto-promotion.
     */
    public function recordPayment(
        Booking $booking,
        PaymentData|array $paymentData,
        ?User $actor = null,
        ?string $idempotencyToken = null
    ): Payment {
        return $this->recordPaymentAction->execute($booking, $paymentData, $actor, $idempotencyToken);
    }

    /**
     * Authorize, reject, or execute a refund request under Option A rules.
     * Restricts authorization strictly to owner/super_admin with active gym support session.
     * Enforces refundable balance limits, balance recalculations, and invariant consistency.
     */
    public function processRefund(
        RefundRequest $refund,
        string $action,
        ?string $reviewNote = null,
        ?User $actor = null
    ): array {
        $actor = $actor ?? auth()->user();

        $tenantContext = app(\App\Services\TenantContext::class);
        if (!$tenantContext->hasTenant() && $refund->gym_id) {
            $gym = \App\Models\Gym::find($refund->gym_id);
            if ($gym) {
                $tenantContext->setTenant($gym);
            }
        }

        // Super Admin must have an active support session targeting this facility
        if ($actor?->isSuperAdmin()) {
            $supportSession = session('support_session');
            $sessionGymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
            $expiresAt = $supportSession['expires_at'] ?? 0;
            if (!$sessionGymId || (int) $sessionGymId !== (int) $refund->gym_id || ($expiresAt !== 0 && now()->timestamp > $expiresAt)) {
                throw new FinancialException('Access Restricted: Super Admin requires an active audited support session targeting this facility to authorize refunds.');
            }
        } elseif (!$actor?->isOwner()) {
            throw new FinancialException('Access Restricted: Only executive gym owners possess authorization to approve or process refund cases under Option A.');
        } else {
            // Verify caller actually owns this facility
            $ownsGym = ($actor->gym_id === (int) $refund->gym_id && in_array($actor->role, ['owner', 'admin'], true))
                || $actor->ownedGyms()->where('gyms.id', $refund->gym_id)->exists()
                || \Illuminate\Support\Facades\DB::table('gym_user')->where('gym_id', $refund->gym_id)->where('user_id', $actor->id)->where('role', 'owner')->exists();
            if (!$ownsGym) {
                throw new FinancialException('Access Restricted: You do not own the facility associated with this refund.');
            }
        }

        // Normalize action names
        if ($action === 'execute') {
            $action = 'process';
        }

        if (!in_array($action, ['approve', 'reject', 'process'], true)) {
            throw new FinancialException("Invalid refund action '{$action}'. Permitted actions: approve, reject, process, execute.");
        }

        return DB::transaction(function () use ($refund, $action, $reviewNote, $actor) {
            $lockedRefund = RefundRequest::where('id', $refund->id)->lockForUpdate()->firstOrFail();
            $lockedBooking = Booking::where('id', $lockedRefund->booking_id)->lockForUpdate()->firstOrFail();

            $requestedAmount = (float) $lockedRefund->requested_amount;

            // 1. REJECT
            if ($action === 'reject') {
                if ($lockedRefund->status === 'processed') {
                    throw new FinancialException("Refund case #{$lockedRefund->id} has already been processed and cannot be rejected.");
                }
                if ($lockedRefund->status === 'rejected') {
                    throw new FinancialException("Refund case #{$lockedRefund->id} has already been closed with status 'rejected'.");
                }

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

            // 2. APPROVE
            if ($action === 'approve') {
                if ($lockedRefund->status === 'approved') {
                    throw new FinancialException("Refund case #{$lockedRefund->id} has already been approved.");
                }
                if ($lockedRefund->status === 'processed') {
                    throw new FinancialException("Refund case #{$lockedRefund->id} has already been processed.");
                }
                if ($lockedRefund->status === 'rejected') {
                    throw new FinancialException("Refund case #{$lockedRefund->id} has already been rejected and cannot be approved.");
                }

                if ($requestedAmount <= 0) {
                    throw new FinancialException("Refund amount must be greater than zero.");
                }

                if ($requestedAmount > (float) $lockedBooking->paid_amount) {
                    throw new FinancialException("Refund amount of ₹" . number_format($requestedAmount, 2) . 
                        " cannot exceed total paid amount of ₹" . number_format((float) $lockedBooking->paid_amount, 2) . ".");
                }

                $totalAmount = (float) $lockedBooking->total_amount;
                $newPaid = max(0.0, round((float) $lockedBooking->paid_amount - $requestedAmount, 2));
                $newBalance = max(0.0, round($totalAmount - $newPaid, 2));
                $paymentStatus = ($newBalance <= 0.0) ? 'full' : ($newPaid > 0.0 ? 'partial' : 'unpaid');

                // Invariant assertion: paid + balance == total
                if (abs(($newPaid + $newBalance) - $totalAmount) > 0.01) {
                    throw new FinancialException("Financial invariant violated during refund: paid (₹{$newPaid}) + balance (₹{$newBalance}) != total (₹{$totalAmount}).");
                }

                $lockedRefund->update([
                    'status' => 'approved',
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
                        'status' => 'approved',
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
                    'status' => 'approved',
                    'refund' => $lockedRefund->fresh(),
                    'booking' => $lockedBooking->fresh(),
                    'adjusted_paid' => $newPaid,
                    'adjusted_balance' => $newBalance,
                ];
            }

            // 3. PROCESS / EXECUTE
            if ($action === 'process') {
                if ($lockedRefund->status === 'pending') {
                    throw new FinancialException("Refund case #{$lockedRefund->id} must be approved by the owner before execution.");
                }
                if ($lockedRefund->status === 'rejected') {
                    throw new FinancialException("Refund case #{$lockedRefund->id} has been rejected and cannot be executed.");
                }
                if ($lockedRefund->status === 'processed') {
                    throw new FinancialException("Refund case #{$lockedRefund->id} has already been processed.");
                }

                $lockedRefund->update([
                    'status' => 'processed',
                    'review_note' => $reviewNote ?? $lockedRefund->review_note,
                    'processed_at' => Carbon::now(),
                ]);

                AuditLog::create([
                    'gym_id' => $lockedRefund->gym_id,
                    'user_id' => $actor->id,
                    'action' => 'refund.processed',
                    'entity_type' => RefundRequest::class,
                    'entity_id' => $lockedRefund->id,
                    'old_values' => ['status' => 'approved'],
                    'new_values' => [
                        'status' => 'processed',
                        'refund_id' => $lockedRefund->id,
                        'amount' => $requestedAmount,
                        'executed_by' => $actor->name,
                    ],
                    'ip_address' => request()->ip() ?? '127.0.0.1',
                    'user_agent' => request()->userAgent() ?? 'FitForge System',
                    'created_at' => Carbon::now(),
                ]);

                return [
                    'status' => 'processed',
                    'refund' => $lockedRefund->fresh(),
                    'booking' => $lockedBooking->fresh(),
                ];
            }
        });
    }

    /**
     * Perform an exhaustive financial audit and ledger reconciliation across all bookings for a gym.
     * Asserts invariant: paid_amount + balance_due == total_amount
     * Asserts payment consistency: sum(payments) - sum(approved_refunds) == booking.paid_amount
     */
    public function reconcileGym(Gym $gym): array
    {
        $tenantContext = app(\App\Services\TenantContext::class);
        if (!$tenantContext->hasTenant()) {
            $tenantContext->setTenant($gym);
        }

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
