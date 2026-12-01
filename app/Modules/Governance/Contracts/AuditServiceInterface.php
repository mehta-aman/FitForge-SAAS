<?php

namespace App\Modules\Governance\Contracts;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

interface AuditServiceInterface
{
    /**
     * Record an immutable audit log entry.
     */
    public function record(
        string $action,
        Model|string|null $entity = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?User $actor = null,
        ?int $gymId = null
    ): AuditLog;
}
