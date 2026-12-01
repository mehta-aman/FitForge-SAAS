<?php

namespace App\Modules\Staff\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class StaffDomainException extends HttpException
{
    public function __construct(string $message = 'Staff domain error.', int $statusCode = 400, ?\Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
