<?php

namespace App\Modules\Fitness\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class FitnessDomainException extends HttpException
{
    public function __construct(string $message = 'Fitness domain error.', int $statusCode = 400, ?\Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
