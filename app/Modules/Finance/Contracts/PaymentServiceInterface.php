<?php

namespace App\Modules\Finance\Contracts;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Finance\DTOs\PaymentData;

interface PaymentServiceInterface
{
    /**
     * Record a payment installment or full payment against a booking.
     */
    public function recordPayment(
        Booking $booking,
        PaymentData|array $paymentData,
        ?User $actor = null,
        ?string $idempotencyToken = null
    ): Payment;

    /**
     * Authorize, reject, or execute a refund request under Option A rules.
     */
    public function processRefund(
        RefundRequest $refund,
        string $action,
        ?string $reviewNote = null,
        ?User $actor = null
    ): array;

    /**
     * Perform an exhaustive financial audit and ledger reconciliation across all bookings for a gym.
     */
    public function reconcileGym(Gym $gym): array;
}
