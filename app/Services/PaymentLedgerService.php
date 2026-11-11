<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Finance\Services\FinancialService;
use App\Modules\Finance\Services\ReceiptService;

class PaymentLedgerService
{
    public function __construct(
        protected FinancialService $financialService,
        protected ReceiptService $receiptService
    ) {}

    /**
     * Record a payment transaction against a membership pass.
     */
    public function recordPayment(Booking $booking, array $paymentData, ?User $actor = null): Payment
    {
        return $this->financialService->recordPayment($booking, $paymentData, $actor);
    }

    /**
     * Process an authorized refund disbursement (Strictly Gym Owner / Super Admin).
     */
    public function processRefund(RefundRequest $refundRequest, User $actor, ?string $reviewNote = null): RefundRequest
    {
        return $this->financialService->processRefund($refundRequest, $actor, $reviewNote);
    }

    /**
     * Run full financial reconciliation across tenant gym bookings and ledgers.
     */
    public function reconcileGym(int|Gym $gym): array
    {
        $gymId = $gym instanceof Gym ? $gym->id : $gym;
        return $this->financialService->reconcileGym($gymId);
    }

    /**
     * Calculate net paid amount for a given booking.
     */
    public function getNetPaid(Booking $booking): float
    {
        return (float) $booking->paid_amount;
    }

    /**
     * Calculate outstanding dues for a given booking.
     */
    public function getOutstandingDues(Booking $booking): float
    {
        return max(0.0, round((float) $booking->total_amount - (float) $booking->paid_amount, 2));
    }

    /**
     * Authorize and compile receipt data for a booking pass.
     */
    public function compileReceipt(Booking $booking, ?User $viewer = null): array
    {
        return $this->receiptService->compileReceiptData($booking, $viewer);
    }
}
