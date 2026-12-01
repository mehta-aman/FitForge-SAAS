<?php

namespace App\Modules\SaasBilling\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

class SaasBillingException extends HttpException
{
    public function __construct(
        string $message = 'Access to SaaS billing records is restricted under platform security policies.',
        int $statusCode = 403,
        ?\Throwable $previous = null
    ) {
        parent::__construct($statusCode, $message, $previous, [], $statusCode);
    }
}
