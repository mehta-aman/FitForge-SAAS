<?php

namespace App\Modules\Finance\Actions;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Payment;
use App\Models\User;
use App\Modules\Finance\Contracts\ReceiptNumberGeneratorInterface;
use App\Modules\Finance\DTOs\PaymentData;
use App\Modules\Finance\Events\PaymentRecorded;
use App\Modules\Finance\Events\ReceiptGenerated;
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\Membership\Contracts\MembershipLifecycleServiceInterface;
use App\Services\TenantContext;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Throwable;

class RecordPaymentAction
{
    public function __construct(
        protected ReceiptNumberGeneratorInterface $receiptGenerator,
        protected MembershipLifecycleServiceInterface $lifecycleService
    ) {}

    /**
     * Execute atomic payment recording with pessimistic locking, anti-duplicate checks,
     * financial invariant validation, and bounded collision-resistant receipt generation.
     *
     * @throws FinancialException|Throwable
     */
    public function execute(
        Booking $booking,
        PaymentData|array $paymentData,
        ?User $actor = null,
        ?string $idempotencyToken = null
    ): Payment {
        $data = $paymentData instanceof PaymentData 
            ? $paymentData 
            : PaymentData::fromArray($paymentData);

        $amount = $data->amount;
        $paymentMethod = $data->paymentMethod;
        $note = $data->note ?? 'Installment payment recorded at counter.';
        $paymentDate = $data->paymentDate ?? Carbon::now();

        // Synchronize tenant context if uninitialized
        $tenantContext = app(TenantContext::class);
        if (!$tenantContext->hasTenant() && $booking->gym_id) {
            $gym = Gym::find($booking->gym_id);
            if ($gym) {
                $tenantContext->setTenant($gym);
            }
        }

        return DB::transaction(function () use ($booking, $amount, $paymentMethod, $note, $paymentDate, $actor) {
            // 1. Pessimistic write lock on target booking
            /** @var Booking $lockedBooking */
            $lockedBooking = Booking::where('id', $booking->id)->lockForUpdate()->firstOrFail();

            // 2. 15-second duplicate payment prevention window
            $recentDuplicate = Payment::where('booking_id', $lockedBooking->id)
                ->where('amount', $amount)
                ->where('payment_method', $paymentMethod)
                ->where('created_at', '>=', Carbon::now()->subSeconds(15))
                ->exists();

            if ($recentDuplicate) {
                throw new FinancialException('Duplicate payment submission detected. Please wait 15 seconds before submitting identical transactions.');
            }

            // 3. Balance due validation
            $currentBalance = (float) $lockedBooking->balance_due;
            if ($amount > $currentBalance + 0.009) {
                throw new FinancialException("Payment amount of ₹" . number_format($amount, 2) . 
                    " exceeds current outstanding balance due of ₹" . number_format($currentBalance, 2) . ".");
            }

            // 4. Invariant calculations (paid + balance == total)
            $totalAmount = (float) $lockedBooking->total_amount;
            $newPaid = round((float) $lockedBooking->paid_amount + $amount, 2);
            $newBalance = max(0.0, round($totalAmount - $newPaid, 2));
            $paymentStatus = ($newBalance <= 0.0) ? 'full' : ($newPaid > 0.0 ? 'partial' : 'unpaid');

            if (abs(($newPaid + $newBalance) - $totalAmount) > 0.01) {
                throw new FinancialException("Financial invariant violated: paid (₹{$newPaid}) + balance (₹{$newBalance}) != total (₹{$totalAmount}). Transaction rolled back.");
            }

            // 5. Gym entity resolution for slug prefix
            $gym = $lockedBooking->gym ?? Gym::find($lockedBooking->gym_id);
            $gymTarget = $gym ?? 'gym';

            // 6. Bounded retry loop for collision-resistant receipt number (up to 3 attempts)
            $maxAttempts = 3;
            $payment = null;

            for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
                $receiptNo = $this->receiptGenerator->generate($gymTarget);

                try {
                    // Use savepoint-isolated transaction for receipt insertion
                    $payment = DB::transaction(function () use ($lockedBooking, $receiptNo, $amount, $paymentMethod, $paymentDate, $note, $actor) {
                        return Payment::create([
                            'gym_id' => $lockedBooking->gym_id,
                            'booking_id' => $lockedBooking->id,
                            'user_id' => $lockedBooking->user_id,
                            'receipt_no' => $receiptNo,
                            'amount' => $amount,
                            'payment_method' => $paymentMethod,
                            'payment_date' => $paymentDate,
                            'note' => $note,
                            'recorded_by_user_id' => $actor?->id ?? auth()->id() ?? 1,
                        ]);
                    });

                    // Successfully created without collision
                    break;
                } catch (Throwable $e) {
                    if ($this->isReceiptUniqueViolation($e)) {
                        if ($attempt < $maxAttempts) {
                            continue; // Retry with fresh random bytes
                        }

                        // Retries exhausted: fail closed and rollback
                        throw new FinancialException("Receipt number generation failed after {$maxAttempts} attempts due to collision. Transaction rolled back.", 0, $e);
                    }

                    // Unrelated database error (foreign key, connection drop, etc.) -> DO NOT SWALLOW!
                    throw $e;
                }
            }

            if (!$payment) {
                throw new FinancialException("Payment record could not be persisted. Transaction rolled back.");
            }

            // 7. Check if booking was pending due to Rule C initial payment threshold
            $newStatus = $lockedBooking->status;
            $notes = $lockedBooking->notes ?? '';

            if ($lockedBooking->status === 'pending' && $lockedBooking->package) {
                $threshold = $this->lifecycleService->evaluatePaymentThreshold($lockedBooking->package, $newPaid, $gym);

                if ($threshold['eligible']) {
                    $newStatus = 'active';
                    $notes = trim($notes . "\n[Activated on " . Carbon::today()->toDateString() . " upon satisfying initial payment threshold of ₹" . number_format($threshold['required_initial'], 2) . "]");
                }
            }

            // 8. Update booking
            $lockedBooking->update([
                'paid_amount' => $newPaid,
                'balance_due' => $newBalance,
                'payment_status' => $paymentStatus,
                'status' => $newStatus,
                'notes' => $notes,
            ]);

            // 9. Immutable audit trail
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
                    'receipt_no' => $payment->receipt_no,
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

            // 10. Dispatch domain events
            PaymentRecorded::dispatch($payment, $lockedBooking, $actor);
            ReceiptGenerated::dispatch($payment, $payment->receipt_no, (int) $lockedBooking->gym_id, (int) $lockedBooking->id);

            return $payment;
        });
    }

    /**
     * Determine if a thrown database exception represents a unique constraint violation on payments.receipt_no.
     */
    protected function isReceiptUniqueViolation(Throwable $e): bool
    {
        if ($e instanceof UniqueConstraintViolationException) {
            $msg = strtolower($e->getMessage());
            return str_contains($msg, 'receipt_no') || str_contains($msg, 'payments_receipt_no_unique');
        }

        if ($e instanceof QueryException) {
            $msg = strtolower($e->getMessage());
            $sqlState = (string) $e->getCode();

            // SQLSTATE 23000 (MySQL/SQLite integrity constraint) or 23505 (PostgreSQL unique violation)
            $isConstraintState = in_array($sqlState, ['23000', '23505', '19'], true);

            $referencesReceipt = str_contains($msg, 'receipt_no') 
                || str_contains($msg, 'payments_receipt_no_unique')
                || str_contains($msg, 'unique constraint failed: payments.receipt_no');

            return $isConstraintState && $referencesReceipt;
        }

        return false;
    }
}
