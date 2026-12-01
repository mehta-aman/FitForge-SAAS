<?php

namespace App\Modules\Coaching\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class CoachingDomainException extends HttpException
{
    public function __construct(string $message = 'Coaching domain error.', int $statusCode = 400, ?\Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
