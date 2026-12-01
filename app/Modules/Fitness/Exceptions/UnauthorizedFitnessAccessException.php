<?php

namespace App\Modules\Fitness\Exceptions;

class UnauthorizedFitnessAccessException extends FitnessDomainException
{
    public function __construct(string $message = 'Unauthorized fitness access.', ?\Throwable $previous = null)
    {
        parent::__construct($message, 403, $previous);
    }
}
