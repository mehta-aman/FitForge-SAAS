<?php

namespace App\Modules\Biometrics\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class BiometricsDomainException extends HttpException
{
    public function __construct(string $message = 'Biometrics domain error.', int $statusCode = 400, ?\Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
