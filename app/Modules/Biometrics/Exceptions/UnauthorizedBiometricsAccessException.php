<?php

namespace App\Modules\Biometrics\Exceptions;

class UnauthorizedBiometricsAccessException extends BiometricsDomainException
{
    public function __construct(string $message = 'Unauthorized biometrics access.', ?\Throwable $previous = null)
    {
        parent::__construct($message, 403, $previous);
    }
}
