<?php

namespace App\Http\Middleware;

use App\Services\LoginGreetingService;
use App\Services\TenantContext;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $supportSession = session('support_session');
        $legacySuperAdminId = session('impersonating_superadmin_id');
        $expiresAt = $supportSession['expires_at'] ?? 0;
        $isSupportActive = ($supportSession || $legacySuperAdminId) && ($expiresAt === 0 || now()->timestamp <= $expiresAt);

        $impersonationData = $isSupportActive ? [
            'is_impersonating' => true,
            'superadmin_id' => $supportSession['super_admin_id'] ?? $legacySuperAdminId,
            'gym_id' => $supportSession['gym_id'] ?? session('impersonated_gym_id'),
            'gym_name' => $supportSession['gym_name'] ?? session('impersonated_gym_name'),
            'reason' => $supportSession['reason'] ?? session('impersonation_reason'),
            'expires_at' => $expiresAt,
            'time_remaining_seconds' => $expiresAt > 0 ? max(0, $expiresAt - now()->timestamp) : 1800,
        ] : null;

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'currentGym' => app(TenantContext::class)->getTenant(),
            'auth' => [
                'user' => $request->user(),
                'facilities' => $request->user() && method_exists($request->user(), 'availableFacilities') ? $request->user()->availableFacilities() : [],
                'active_facility_id' => app(TenantContext::class)->getTenantId(),
            ],
            'impersonation' => $impersonationData,
            'support_session' => $isSupportActive ? ($supportSession ?? $impersonationData) : null,
            'loginGreeting' => fn () => app(LoginGreetingService::class)->resolvePendingGreetingPayload(
                $request->user(),
                app(TenantContext::class)->getTenant(),
            ),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
