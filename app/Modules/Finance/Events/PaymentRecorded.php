<?php

namespace App\Modules\Finance\Events;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PaymentRecorded
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public readonly Payment $payment,
        public readonly Booking $booking,
        public readonly ?User $actor = null,
        public readonly array $metadata = []
    ) {}
}
