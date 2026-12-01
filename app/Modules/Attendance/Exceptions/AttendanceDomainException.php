<?php

namespace App\Modules\Attendance\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class AttendanceDomainException extends HttpException
{
    public function __construct(string $message = 'Attendance domain error.', int $statusCode = 400, ?\Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
