<?php

namespace App\Modules\SaasBilling\Exceptions;

use RuntimeException;

class InvalidSubscriptionTransitionException extends RuntimeException
{
    public function __construct(string $fromState, string $toState, string $reason = '')
    {
        $message = "Invalid SaaS subscription transition from '{$fromState}' to '{$toState}'.";
        if ($reason) {
            $message .= " Reason: {$reason}";
        }
        parent::__construct($message);
    }
}
