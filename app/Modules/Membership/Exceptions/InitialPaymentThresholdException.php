<?php

namespace App\Modules\Membership\Exceptions;

class InitialPaymentThresholdException extends MembershipLifecycleException
{
    public function __construct(
        public readonly float $required,
        public readonly float $paid,
        public readonly float $shortfall,
        string $message = ''
    ) {
        $msg = $message ?: "Initial payment threshold unmet. Required: ₹{$required}, Paid: ₹{$paid}, Shortfall: ₹{$shortfall}.";
        parent::__construct($msg);
    }
}
