<?php

namespace App\Modules\Common\Exceptions;

use RuntimeException;

class InvalidDomainDependencyException extends RuntimeException
{
    public function __construct(string $fromDomain, string $toDomain, string $reason = '')
    {
        $message = "Prohibited domain dependency: '{$fromDomain}' is not permitted to depend on '{$toDomain}'.";
        if ($reason) {
            $message .= " Reason: {$reason}";
        }
        parent::__construct($message);
    }
}
