<?php

namespace App\Http\Middleware;

use App\Modules\Governance\Contracts\SupportSessionGovernanceInterface;
use App\Services\PlatformAuditService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ValidateImpersonationSession
{
    public function __construct(
        protected SupportSessionGovernanceInterface $governance
    ) {}

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $sessionData = $request->session()->get('support_session');
        $legacySuperAdminId = $request->session()->get('impersonating_superadmin_id');

        // If no support session is active, proceed normally
        if (!$sessionData && !$legacySuperAdminId) {
            return $next($request);
        }

        $user = $request->user();
        $gymId = $sessionData['gym_id'] ?? $request->session()->get('impersonated_gym_id');
        $superAdminId = $sessionData['super_admin_id'] ?? $legacySuperAdminId;

        // 1. Verify user authenticity: current user must be the Super Admin who initiated the session
        if (!$user || $user->id !== (int) $superAdminId || !$user->isSuperAdmin()) {
            $this->terminateSession($request);
            abort(403, 'Unauthorized support session user.');
        }

        // 2. Enforce strict 30-minute server-side session expiry
        if ($this->governance->isSessionExpired($sessionData ?? [])) {
            $this->terminateSession($request);

            PlatformAuditService::log(
                action: 'superadmin.support_session_expired',
                gymId: $gymId ? (int) $gymId : null,
                reason: 'Support session expired after 30 minutes',
                request: $request
            );

            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'message' => 'Support session has expired. Please re-authenticate from the Super Admin console.',
                ], 403);
            }

            return redirect()->route('super-admin.gyms')->with('error', 'Support session expired after 30 minutes.');
        }

        // 3. Block destructive and sensitive financial operations
        if ($this->governance->isRestrictedOperation($request)) {
            PlatformAuditService::log(
                action: 'superadmin.blocked_action_attempt',
                gymId: $gymId ? (int) $gymId : null,
                reason: "Blocked restricted operation during support session: [{$request->method()}] {$request->path()}",
                request: $request
            );

            abort(403, 'Restricted action: This operation is strictly prohibited during an audited Super Admin support session.');
        }

        return $next($request);
    }

    /**
     * Determine if the incoming request constitutes a restricted destructive or financial operation.
     */
    protected function isRestrictedOperation(Request $request): bool
    {
        return $this->governance->isRestrictedOperation($request);
    }

    /**
     * Terminate support session and safely reset tenant context.
     */
    protected function terminateSession(Request $request): void
    {
        $this->governance->terminateSession($request);
    }
}
