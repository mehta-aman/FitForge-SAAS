<?php

namespace App\Http\Controllers;

use App\Models\Gym;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class WorkspaceController extends DashboardController
{
    /**
     * Resolve the trusted canonical role of the authenticated user within the active facility.
     * Enforces fail-closed identity verification:
     * - Inactive accounts or unapproved platform accounts are blocked.
     * - Direct facility owner is resolved as 'owner'.
     * - Pivot membership is resolved to canonical role ('owner', 'manager', 'trainer', 'floor_staff', 'member').
     * - Super Admin is resolved as 'super_admin'.
     */
    public function resolveUserRoleInGym(User $user, Gym $gym): string
    {
        // 1. Super Admin
        if ($user->isSuperAdmin()) {
            return 'super_admin';
        }

        // 2. Global account active & approval guard
        if (($user->status ?? 'active') !== 'active') {
            abort(403, 'Your account is deactivated.');
        }

        if (($user->approval_status ?? 'approved') === 'pending') {
            abort(403, 'Your staff membership is pending approval.');
        }

        // 3. Direct facility owner
        if ((int) $gym->owner_id === (int) $user->id || $user->ownedGyms()->where('gyms.id', $gym->id)->exists()) {
            return 'owner';
        }

        // 4. Look up membership in gym_user
        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first(['role', 'status']);

        if (!$membership) {
            if ($user->role === 'member' || empty($user->role)) {
                return 'member';
            }
            abort(403, 'Access Restricted: You do not hold an active membership at this facility.');
        }

        if ($membership->status === 'pending') {
            if ($membership->role === 'member') {
                return 'member';
            }
            abort(403, 'Your staff membership at this facility is pending approval.');
        }

        if ($membership->status !== 'approved') {
            if ($membership->role === 'member') {
                return 'member';
            }
            abort(403, "Your membership at this facility is {$membership->status}.");
        }

        return User::normalizeRole($membership->role);
    }

    /**
     * Dispatcher route:
     * Redirects the user to their authorized canonical role workspace based on trusted server context.
     */
    public function dispatchWorkspace(Request $request): SymfonyResponse
    {
        $user = $request->user();
        if (!$user) {
            return redirect()->route('login');
        }

        if ($user->isSuperAdmin()) {
            $supportSession = session('support_session');
            $gymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
            if (!$gymId) {
                return redirect()->route('super-admin.dashboard');
            }
        }

        $gym = $this->resolveActiveGym($request);
        $role = $this->resolveUserRoleInGym($user, $gym);

        return match ($role) {
            'owner', 'super_admin' => redirect()->route('workspace.owner'),
            'manager' => redirect()->route('workspace.manager'),
            'trainer' => redirect()->route('workspace.trainer'),
            'floor_staff', 'member' => redirect()->route('workspace.member'),
            default => redirect()->route('workspace.member'),
        };
    }

    /**
     * GET /dashboard:
     * Preserves legacy monolithic dashboard rendering during Phase 2 migration,
     * while supporting seamless workspace dispatching via query parameter or header.
     */
    public function dashboard(Request $request): Response|SymfonyResponse
    {
        $user = $request->user();
        if (!$user) {
            return redirect()->route('login');
        }

        if ($request->query('dispatch') || $request->header('X-Dispatch-Workspace')) {
            return $this->dispatchWorkspace($request);
        }

        return $this->index($request);
    }

    /**
     * Owner Workspace: GET /workspace/owner
     */
    public function owner(Request $request): Response
    {
        $gym = $this->resolveActiveGym($request);
        $user = $request->user();
        $role = $this->resolveUserRoleInGym($user, $gym);

        if ($role !== 'owner' && !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized: Access restricted to facility owners.');
        }

        $data = $this->buildWorkspaceData($gym, $request, 'owner');
        $data['activeRole'] = 'owner';
        $data['currentGym'] = $gym;
        $data['canViewGrossFinancials'] = $data['liveDatabase']['canViewGrossFinancials'] ?? true;

        return Inertia::render('workspaces/owner', $data);
    }

    /**
     * Manager Workspace: GET /workspace/manager
     */
    public function manager(Request $request): Response
    {
        $gym = $this->resolveActiveGym($request);
        $user = $request->user();
        $role = $this->resolveUserRoleInGym($user, $gym);

        if (!in_array($role, ['owner', 'manager']) && !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized: Access restricted to facility managers.');
        }

        $data = $this->buildWorkspaceData($gym, $request, 'manager');
        $data['activeRole'] = 'manager';
        $data['currentGym'] = $gym;
        $data['canViewGrossFinancials'] = $data['liveDatabase']['canViewGrossFinancials'] ?? false;

        return Inertia::render('workspaces/manager', $data);
    }

    /**
     * Trainer Workspace: GET /workspace/trainer
     */
    public function trainer(Request $request): Response
    {
        $gym = $this->resolveActiveGym($request);
        $user = $request->user();
        $role = $this->resolveUserRoleInGym($user, $gym);

        if (!in_array($role, ['owner', 'manager', 'trainer']) && !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized: Access restricted to facility trainers.');
        }

        $data = $this->buildWorkspaceData($gym, $request, 'trainer');
        $data['activeRole'] = 'trainer';
        $data['currentGym'] = $gym;
        $data['canViewGrossFinancials'] = false;

        return Inertia::render('workspaces/trainer', $data);
    }

    /**
     * Member Workspace: GET /workspace/member
     */
    public function member(Request $request): Response
    {
        $gym = $this->resolveActiveGym($request);
        $user = $request->user();
        $role = $this->resolveUserRoleInGym($user, $gym);

        if (!in_array($role, ['owner', 'manager', 'trainer', 'floor_staff', 'member']) && !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized: Access restricted to facility members.');
        }

        $data = $this->buildWorkspaceData($gym, $request, 'member');
        $data['activeRole'] = 'member';
        $data['currentGym'] = $gym;
        $data['canViewGrossFinancials'] = false;

        return Inertia::render('workspaces/member', $data);
    }
}
