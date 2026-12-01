<?php

namespace App\Modules\Coaching\Exceptions;

class UnauthorizedCoachingAccessException extends CoachingDomainException
{
    public function __construct(string $message = 'Unauthorized coaching access.', ?\Throwable $previous = null)
    {
        parent::__construct($message, 403, $previous);
    }
}
