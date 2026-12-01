<?php

namespace App\Modules\PlatformServices\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class SupportTicketException extends HttpException
{
    public function __construct(string $message = 'Support ticket error.', int $statusCode = 400, ?\Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
