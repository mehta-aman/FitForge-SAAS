<?php

namespace App\Http\Middleware;

use App\Services\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/**
 * Enforces fail-closed facility membership, approval, and tenant lifecycle guards
 * before allowing authenticated users into tenant-scoped web or API routes.
 */
class EnsureActiveMembership
{
    public function __construct(protected TenantContext $tenantContext) {}

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $tenant = $this->tenantContext->getTenant();

        // 1. Bypass unauthenticated requests or requests without active tenant context
        if (! $user || ! $tenant) {
            return $next($request);
        }

        // 2. Bypass global platform, public, or neutral routes
        if (
            $request->is('super-admin/*') ||
            $request->is('api/super-admin/*') ||
            $request->is('gym/*') ||
            $request->is('register-gym*') ||
            $request->is('api/facility/switch') ||
            $request->is('logout') ||
            $request->is('settings*') ||
            $request->is('api/check-in') ||
            $request->is('api/check-out') ||
            $request->is('kiosk/scan/*') ||
            $request->is('api/kiosk/*') ||
            $request->is('application-under-review*') ||
            $request->is('invitations/*') ||
            $request->is('api/invitations/*') ||
            $request->is('api/member/*')
        ) {
            return $next($request);
        }

        // 3. Super admin with active audited support session for this tenant
        if ($user->isSuperAdmin()) {
            if ($request->hasSession()) {
                $supportSession = $request->session()->get('support_session');
                $sessionGymId = $supportSession['gym_id'] ?? $request->session()->get('impersonated_gym_id');
                $expiresAt = $supportSession['expires_at'] ?? 0;
                $hasValidSession = $sessionGymId && ((int) $sessionGymId === (int) $tenant->id) && ($expiresAt === 0 || now()->timestamp <= $expiresAt);

                if ($hasValidSession) {
                    return $next($request);
                }
            }
        }

        // 4. Security check: If tenant is not active, non-superadmin cannot access it
        if ($tenant->status !== 'active') {
            if ($request->hasSession()) {
                $request->session()->forget('active_gym_id');
            }
            $this->tenantContext->reset();
            $message = 'The facility is currently not active.';
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json(['success' => false, 'message' => $message], 403);
            }

            return redirect()->route('profile.edit')->with('error', $message);
        }

        // 5. Global platform account approval guard (GAP-07 / Step 1.6 Section 7.2)
        if (($user->approval_status ?? 'approved') === 'pending') {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Your staff membership is pending approval.',
                ], 403);
            }

            return redirect()->route('application.under-review');
        }

        // 6. Direct gym owner
        if ($tenant->owner_id === $user->id || $user->ownedGyms()->where('gyms.id', $tenant->id)->exists()) {
            return $next($request);
        }

        // 7. Check membership in gym_user
        $membership = DB::table('gym_user')
            ->where('gym_id', $tenant->id)
            ->where('user_id', $user->id)
            ->first();

        if ($membership) {
            if ($membership->status === 'approved') {
                return $next($request);
            }

            // Explicit non-approved membership (suspended, pending, rejected, inactive)
            if ($request->hasSession()) {
                $request->session()->forget('active_gym_id');
            }
            $this->tenantContext->reset();

            if ($membership->status === 'pending') {
                if ($request->is('api/*') || $request->expectsJson()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Your staff membership is pending approval.',
                    ], 403);
                }

                return redirect()->route('application.under-review');
            }

            $statusMessage = match ($membership->status) {
                'suspended' => 'Your membership at this facility is currently suspended.',
                'rejected' => 'Your membership application at this facility was rejected.',
                'inactive' => 'Your membership at this facility is inactive.',
                default => 'Your membership at this facility is not active.',
            };

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $statusMessage,
                ], 403);
            }

            // Check if user has any other approved facilities to fallback to
            $available = $user->availableFacilities();
            if (! empty($available)) {
                $fallback = $available[0];
                if ((int) $fallback['id'] !== (int) $tenant->id) {
                    if ($request->hasSession()) {
                        $request->session()->put('active_gym_id', $fallback['id']);
                    }

                    return redirect()->route('dashboard')->with('error', $statusMessage);
                }
            }

            return redirect()->route('profile.edit')->with('error', $statusMessage);
        }

        // 8. Legacy fallback for single-facility users without pivot records
        if ($user->gym_id === $tenant->id && ($user->status ?? 'active') === 'active') {
            return $next($request);
        }

        // 9. Athletes / members without an approved gym can access the portal to explore & find gyms
        if ($user->role === 'member') {
            return $next($request);
        }

        // Fail-closed: User has no relationship to this tenant
        if ($request->hasSession()) {
            $request->session()->forget('active_gym_id');
        }
        $this->tenantContext->reset();

        $unauthorizedMessage = 'You do not hold an active membership at this facility.';

        if ($request->is('api/*') || $request->expectsJson()) {
            return response()->json([
                'success' => false,
                'message' => $unauthorizedMessage,
            ], 403);
        }

        $available = $user->availableFacilities();
        if (! empty($available)) {
            $fallback = $available[0];
            if ((int) $fallback['id'] !== (int) $tenant->id) {
                if ($request->hasSession()) {
                    $request->session()->put('active_gym_id', $fallback['id']);
                }

                return redirect()->route('dashboard')->with('error', $unauthorizedMessage);
            }
        }

        return redirect()->route('profile.edit')->with('error', $unauthorizedMessage);
    }
}
