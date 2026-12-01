<?php

namespace App\Http\Controllers;

use App\Models\Gym;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FacilityContextController extends Controller
{
    /**
     * Switch active facility context for the authenticated user.
     */
    public function switch(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'gym_id' => ['required', 'integer', 'exists:gyms,id'],
        ]);

        $user = $request->user();
        $targetGymId = (int) $validated['gym_id'];
        $targetGym = Gym::findOrFail($targetGymId);

        // Security Guard: Target gym must be active
        if ($targetGym->status !== 'active') {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'The selected facility is currently not active.',
                ], 403);
            }
            return redirect()->back()->withErrors([
                'gym_id' => 'The selected facility is currently not active.',
            ]);
        }

        // Security Guard: User account must be active and approved (GAP-07 / Step 1.6 Section 7.2)
        if (!$user->isSuperAdmin() && (($user->status ?? 'active') !== 'active' || ($user->approval_status ?? 'approved') !== 'approved')) {
            $message = 'Your staff membership is pending approval.';
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $message,
                ], 403);
            }
            return redirect()->back()->withErrors(['gym_id' => $message]);
        }

        // Authorization Verification
        $isAuthorized = false;
        $resolvedRole = null;

        // 1. Super Admin with active audited support session
        if ($user->isSuperAdmin()) {
            $supportSession = $request->session()->get('support_session');
            $sessionGymId = $supportSession['gym_id'] ?? $request->session()->get('impersonated_gym_id');
            $expiresAt = $supportSession['expires_at'] ?? 0;
            $hasActiveSupportSession = $sessionGymId && ((int) $sessionGymId === $targetGymId) && ($expiresAt === 0 || now()->timestamp <= $expiresAt);

            if ($hasActiveSupportSession) {
                $isAuthorized = true;
                $resolvedRole = 'super_admin';
            } else {
                $message = 'Super Admin requires an active audited support session for this facility to switch context.';
                if ($request->is('api/*') || $request->expectsJson()) {
                    return response()->json([
                        'success' => false,
                        'message' => $message,
                    ], 403);
                }
                return redirect()->back()->withErrors(['gym_id' => $message]);
            }
        } else {
            // 2. Direct Facility Owner
            if ($targetGym->owner_id === $user->id || $user->ownedGyms()->where('gyms.id', $targetGymId)->exists()) {
                $isAuthorized = true;
                $resolvedRole = 'owner';
            }

            // 3. Approved Membership in gym_user
            if (!$isAuthorized) {
                $membership = DB::table('gym_user')
                    ->where('gym_id', $targetGymId)
                    ->where('user_id', $user->id)
                    ->first();

                if ($membership) {
                    if ($membership->status === 'approved') {
                        $isAuthorized = true;
                        $resolvedRole = $membership->role;
                    } else {
                        $statusMessage = match ($membership->status) {
                            'suspended' => 'Your membership at this facility is currently suspended.',
                            'pending' => 'Your membership registration at this facility is pending review.',
                            'rejected' => 'Your membership application at this facility was rejected.',
                            'inactive' => 'Your membership at this facility is inactive.',
                            default => 'Your membership status does not permit facility access.',
                        };

                        if ($request->is('api/*') || $request->expectsJson()) {
                            return response()->json([
                                'success' => false,
                                'message' => $statusMessage,
                            ], 403);
                        }
                        return redirect()->back()->withErrors(['gym_id' => $statusMessage]);
                    }
                }
            }
        }

        if (!$isAuthorized) {
            $unauthorizedMessage = 'Unauthorized. You do not hold an active approved membership at this facility.';
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $unauthorizedMessage,
                ], 403);
            }
            return redirect()->back()->withErrors(['gym_id' => $unauthorizedMessage]);
        }

        // Security Control: Regenerate session ID to mitigate Session Fixation (OWASP A07:2021)
        $request->session()->regenerate();

        // Store new active facility in session
        $request->session()->put('active_gym_id', $targetGymId);

        // Purge transient facility-scoped session keys
        $transientKeys = ['cart', 'pos_cart', 'member_filter', 'active_tab', 'transaction_filter'];
        foreach ($transientKeys as $key) {
            $request->session()->forget($key);
        }

        // Synchronize TenantContext and Spatie Permission Team
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($targetGym);

        if ($request->is('api/*') || $request->expectsJson()) {
            return response()->json([
                'success' => true,
                'message' => "Successfully switched active facility to {$targetGym->name}.",
                'facility' => [
                    'id' => $targetGym->id,
                    'name' => $targetGym->name,
                    'slug' => $targetGym->slug,
                    'role' => $resolvedRole,
                ],
            ]);
        }

        return redirect()->route('dashboard')->with('success', "Switched active facility to {$targetGym->name}.");
    }
}
