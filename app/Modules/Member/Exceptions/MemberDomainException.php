<?php

namespace App\Modules\Member\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class MemberDomainException extends HttpException
{
    public function __construct(string $message = 'Member domain error.', int $statusCode = 400, ?\Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
