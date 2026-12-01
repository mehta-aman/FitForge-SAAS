<?php

namespace App\Modules\Staff\Exceptions;

class UnauthorizedStaffActionException extends StaffDomainException
{
    public function __construct(string $message = 'Unauthorized staff action.', ?\Throwable $previous = null)
    {
        parent::__construct($message, 403, $previous);
    }
}
