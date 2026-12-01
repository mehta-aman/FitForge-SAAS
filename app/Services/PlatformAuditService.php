<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class PlatformAuditService
{
    /**
     * Record an immutable audit log entry with dual-context actor tracking and sensitive-data sanitization.
     */
    public static function log(
        string $action,
        ?int $gymId = null,
        ?Model $entity = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?string $reason = null,
        ?Request $request = null
    ): AuditLog {
        $request = $request ?? request();
        $user = Auth::user();
        $impersonatedById = session('impersonating_superadmin_id');

        return AuditLog::withoutTenant()->create([
            'gym_id' => $gymId ?? $entity?->gym_id ?? session('impersonated_gym_id'),
            'user_id' => $user?->id,
            'actor_role' => $user?->role ?? 'system',
            'impersonated_by_id' => $impersonatedById ? (int) $impersonatedById : null,
            'action' => $action,
            'reason' => $reason,
            'entity_type' => $entity ? get_class($entity) : null,
            'entity_id' => $entity?->getKey(),
            'old_values' => static::sanitizeValues($oldValues),
            'new_values' => static::sanitizeValues($newValues),
            'ip_address' => $request?->ip() ?? '127.0.0.1',
            'user_agent' => $request?->userAgent() ?? 'FitForge Platform',
            'created_at' => now(),
        ]);
    }

    /**
     * Recursively redact passwords, plaintext tokens, invitation tokens, secrets, and sensitive credentials.
     *
     * @param array<string, mixed>|null $values
     * @return array<string, mixed>|null
     */
    public static function sanitizeValues(?array $values): ?array
    {
        if ($values === null) {
            return null;
        }

        $sensitivePatterns = [
            'password',
            'token',
            'secret',
            'authorization',
            'credit_card',
            'card_number',
            'cvv',
            'cvc',
            'private_key',
            'passkey',
        ];

        $sanitized = [];
        foreach ($values as $key => $value) {
            $lowerKey = strtolower((string) $key);
            $isSensitive = false;
            foreach ($sensitivePatterns as $pattern) {
                if (str_contains($lowerKey, $pattern)) {
                    $isSensitive = true;
                    break;
                }
            }

            if ($isSensitive) {
                $sanitized[$key] = '[REDACTED]';
            } elseif (is_array($value)) {
                $sanitized[$key] = static::sanitizeValues($value);
            } else {
                $sanitized[$key] = $value;
            }
        }

        return $sanitized;
    }
}
