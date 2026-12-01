<?php

namespace App\Modules\Member\Exceptions;

class UnauthorizedMemberAccessException extends MemberDomainException
{
    public function __construct(string $message = 'Unauthorized member access.', ?\Throwable $previous = null)
    {
        parent::__construct($message, 403, $previous);
    }
}
