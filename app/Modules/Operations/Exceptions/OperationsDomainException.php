<?php

namespace App\Modules\Operations\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class OperationsDomainException extends HttpException
{
    public function __construct(string $message = 'Operations domain error.', int $statusCode = 400, ?\Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
