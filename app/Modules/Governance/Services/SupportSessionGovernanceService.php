<?php

namespace App\Modules\Governance\Services;

use App\Models\Gym;
use App\Models\User;
use App\Modules\Governance\Contracts\SupportSessionGovernanceInterface;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\Request;
use InvalidArgumentException;

class SupportSessionGovernanceService implements SupportSessionGovernanceInterface
{
    /**
     * Hard session duration in seconds (30 minutes).
     */
    public const SESSION_LIFETIME_SECONDS = 1800;

    /**
     * Minimum justification length in characters.
     */
    public const MIN_JUSTIFICATION_LENGTH = 15;

    /**
     * Determine whether the actor is authorized to start a support session.
     */
    public function canStartSession(User $actor, Gym $gym, ?User $targetUser = null): bool
    {
        // 1. Actor must be an active Super Admin with impersonate permission
        if (!$actor->isSuperAdmin() || !$actor->can('super_admin.impersonate')) {
            return false;
        }

        // 2. Cannot impersonate another Super Admin user
        if ($targetUser && $targetUser->isSuperAdmin()) {
            return false;
        }

        // 3. Cannot impersonate a gym facility whose owner is another Super Admin
        if ($gym->owner && $gym->owner->isSuperAdmin() && $gym->owner->id !== $actor->id) {
            return false;
        }

        return true;
    }

    /**
     * Start an audited, time-boxed support session.
     *
     * @return array<string, mixed>
     *
     * @throws AuthorizationException
     * @throws InvalidArgumentException
     */
    public function startSession(User $actor, Gym $gym, string $reason, ?User $targetUser = null): array
    {
        if (!$this->canStartSession($actor, $gym, $targetUser)) {
            if ($targetUser && $targetUser->isSuperAdmin()) {
                throw new InvalidArgumentException('Super Admin users cannot impersonate other Super Admin users.');
            }
            if ($gym->owner && $gym->owner->isSuperAdmin() && $gym->owner->id !== $actor->id) {
                throw new InvalidArgumentException('Super Admin users cannot impersonate another Super Admin account.');
            }
            throw new AuthorizationException('Unauthorized: super_admin.impersonate permission required.');
        }

        $trimmedReason = trim($reason);
        if (mb_strlen($trimmedReason) < self::MIN_JUSTIFICATION_LENGTH) {
            throw new InvalidArgumentException(
                sprintf('Support session justification must be at least %d characters.', self::MIN_JUSTIFICATION_LENGTH)
            );
        }

        $startedAt = now()->timestamp;
        $expiresAt = $startedAt + self::SESSION_LIFETIME_SECONDS;

        $sessionData = [
            'gym_id' => $gym->id,
            'gym_name' => $gym->name,
            'super_admin_id' => $actor->id,
            'reason' => $trimmedReason,
            'started_at' => $startedAt,
            'expires_at' => $expiresAt,
        ];

        session([
            'support_session' => $sessionData,
            'impersonating_superadmin_id' => $actor->id,
            'impersonated_gym_id' => $gym->id,
            'impersonated_gym_name' => $gym->name,
            'impersonation_reason' => $trimmedReason,
        ]);

        // Synchronize tenant and Spatie team context
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($gym);
        if (function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId($gym->id);
        }

        // Forensic audit logging
        PlatformAuditService::log(
            action: 'superadmin.support_session_start',
            gymId: $gym->id,
            entity: $gym,
            reason: $trimmedReason,
            request: request()
        );

        return $sessionData;
    }

    /**
     * Validate the active support session for the incoming request.
     */
    public function validateSession(Request $request): bool
    {
        $sessionData = $request->session()->get('support_session');
        $legacySuperAdminId = $request->session()->get('impersonating_superadmin_id');

        if (!$sessionData && !$legacySuperAdminId) {
            return true;
        }

        $user = $request->user();
        $superAdminId = $sessionData['super_admin_id'] ?? $legacySuperAdminId;

        if (!$user || $user->id !== (int) $superAdminId || !$user->isSuperAdmin()) {
            return false;
        }

        if ($this->isSessionExpired($sessionData ?? [])) {
            return false;
        }

        return true;
    }

    /**
     * Safely terminate the active support session and restore actor context.
     */
    public function terminateSession(?Request $request = null): void
    {
        if ($request && $request->hasSession()) {
            $request->session()->forget([
                'support_session',
                'impersonating_superadmin_id',
                'impersonated_gym_id',
                'impersonated_gym_name',
                'impersonation_reason',
            ]);
        }

        if (function_exists('session')) {
            session()->forget([
                'support_session',
                'impersonating_superadmin_id',
                'impersonated_gym_id',
                'impersonated_gym_name',
                'impersonation_reason',
            ]);
        }

        if (app()->bound(TenantContext::class)) {
            app(TenantContext::class)->reset();
        }

        if (function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId(null);
        }
    }

    /**
     * Check if a support session has exceeded its 30-minute hard expiry lease.
     *
     * @param array<string, mixed> $sessionData
     */
    public function isSessionExpired(array $sessionData): bool
    {
        $expiresAt = $sessionData['expires_at'] ?? 0;

        return $expiresAt > 0 && now()->timestamp > $expiresAt;
    }

    /**
     * Determine if the incoming request constitutes a prohibited destructive or financial mutation.
     */
    public function isRestrictedOperation(Request $request): bool
    {
        // Allow session exit
        if ($request->is('super-admin/exit-impersonation') || $request->is('api/super-admin/exit-impersonation')) {
            return false;
        }

        // 1. Block ALL HTTP DELETE requests
        if ($request->isMethod('DELETE')) {
            return true;
        }

        // Safe methods (GET, HEAD, OPTIONS) permitted
        if ($request->isMethodSafe()) {
            return false;
        }

        // 2. Refund approval, rejection, processing, and manager assignment
        if ($request->is('api/refunds*') || $request->is('refunds*')) {
            return true;
        }

        // 3. Payment recording and financial disbursements
        if ($request->is('api/payments*') || $request->is('payments*')) {
            return true;
        }

        // 4. Facility banking and payment settings mutations
        if ($request->is('api/settings/gym*') || $request->is('settings/gym*')) {
            return true;
        }

        // 5. Owner credentials, profile security, 2FA, and passkeys
        if ($request->is('settings/password*') ||
            $request->is('settings/profile*') ||
            $request->is('settings/two-factor*') ||
            $request->is('settings/passkeys*') ||
            $request->is('settings/security*')) {
            return true;
        }

        // 6. Package and membership configuration mutations
        if ($request->is('api/packages*') ||
            $request->is('packages*') ||
            $request->is('super-admin/packages*')) {
            return true;
        }

        // 7. Staff roles and administrator management
        if ($request->is('super-admin/administrators*') ||
            $request->is('super-admin/staff*') ||
            $request->is('security/administrators*') ||
            $request->is('api/staff*')) {
            return true;
        }

        // 8. SaaS billing mutations
        if ($request->is('settings/billing*') ||
            $request->is('api/super-admin/gyms/*/subscription') ||
            $request->is('api/super-admin/gyms/*/saas-payment')) {
            return true;
        }

        // 9. Destructive tenant operations
        if ($request->is('super-admin/gyms/*/suspend') ||
            $request->is('super-admin/gyms/*/reject') ||
            $request->is('api/super-admin/gyms/*/suspend') ||
            $request->is('api/super-admin/gyms/*/reject')) {
            return true;
        }

        return false;
    }
}
