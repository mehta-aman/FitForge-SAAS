<?php

namespace App\Modules\Governance\Services;

use App\Models\AuditLog;
use App\Models\User;
use App\Modules\Governance\Contracts\AuditServiceInterface;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class AuditService implements AuditServiceInterface
{
    /**
     * Record an immutable audit log entry with actor preservation and sensitive credential redaction.
     */
    public function record(
        string $action,
        Model|string|null $entity = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?User $actor = null,
        ?int $gymId = null
    ): AuditLog {
        $actor = $actor ?? (auth()->check() ? auth()->user() : null);

        $entityType = null;
        $entityId = null;

        if ($entity instanceof Model) {
            $entityType = get_class($entity);
            $entityId = $entity->getKey();
            $gymId = $gymId ?? ($entity->gym_id ?? null);
        } elseif (is_string($entity)) {
            $entityType = $entity;
        }

        if ($gymId === null && app()->bound(TenantContext::class)) {
            $gymId = app(TenantContext::class)->getTenantId();
        }

        $impersonatedById = session('impersonating_superadmin_id');

        return AuditLog::withoutTenant()->create([
            'gym_id' => $gymId,
            'user_id' => $actor?->id,
            'actor_role' => $actor?->role ?? 'system',
            'impersonated_by_id' => $impersonatedById ? (int) $impersonatedById : null,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'old_values' => PlatformAuditService::sanitizeValues($oldValues),
            'new_values' => PlatformAuditService::sanitizeValues($newValues),
            'ip_address' => request()->ip() ?? '127.0.0.1',
            'user_agent' => request()->userAgent() ?? 'FitForge System',
            'created_at' => Carbon::now(),
        ]);
    }
}
