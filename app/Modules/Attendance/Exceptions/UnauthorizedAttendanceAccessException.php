<?php

namespace App\Modules\Attendance\Exceptions;

class UnauthorizedAttendanceAccessException extends AttendanceDomainException
{
    public function __construct(string $message = 'Unauthorized attendance access.', ?\Throwable $previous = null)
    {
        parent::__construct($message, 403, $previous);
    }
}
