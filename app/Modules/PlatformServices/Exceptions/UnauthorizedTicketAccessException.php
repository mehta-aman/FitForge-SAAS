<?php

namespace App\Modules\PlatformServices\Exceptions;

class UnauthorizedTicketAccessException extends SupportTicketException
{
    public function __construct(string $message = 'Unauthorized access to support ticket.', ?\Throwable $previous = null)
    {
        parent::__construct($message, 403, $previous);
    }
}
