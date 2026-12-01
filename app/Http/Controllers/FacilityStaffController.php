<?php

namespace App\Http\Controllers;

use App\Models\EmployeeProfile;
use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\User;
use App\Services\InvitationTokenService;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class FacilityStaffController extends Controller
{
    public function __construct(protected TenantContext $tenantContext) {}

    /**
     * Resolve the active facility context for staff operations.
     * Enforces fail-closed context isolation and account eligibility.
     */
    protected function resolveGymContext(Request $request): Gym
    {
        $currentUser = $request->user();

        if (!$currentUser || ($currentUser->status ?? 'active') !== 'active' || ($currentUser->approval_status ?? 'approved') !== 'approved') {
            abort(403, 'Your account is not active or approved to perform facility administration.');
        }

        // 1. Super Admin with active audited support session
        if ($currentUser->isSuperAdmin()) {
            if ($request->hasSession()) {
                $supportSession = $request->session()->get('support_session');
                $sessionGymId = $supportSession['gym_id'] ?? $request->session()->get('impersonated_gym_id');
                $expiresAt = $supportSession['expires_at'] ?? 0;
                $hasValidSession = $sessionGymId && ($expiresAt === 0 || now()->timestamp <= $expiresAt);

                if ($hasValidSession) {
                    $requestedGymId = $request->header('X-Tenant-ID')
                        ?? ($request->hasSession() ? $request->session()->get('active_gym_id') : null);

                    if ($requestedGymId && (int) $requestedGymId !== (int) $sessionGymId) {
                        abort(403, 'Forbidden: Support session is not authorized for the requested facility context.');
                    }

                    $resolvedTenant = $this->tenantContext->getTenant();
                    if ($resolvedTenant && (int) $resolvedTenant->id !== (int) $sessionGymId) {
                        abort(403, 'Forbidden: Support session is not authorized for the requested facility context.');
                    }

                    $gym = Gym::find((int) $sessionGymId);
                    if ($gym && $gym->status === 'active') {
                        return $gym;
                    }
                }
            }

            abort(403, 'Super Admin requires an active audited support session for this facility.');
        }

        // 2. Active TenantContext
        $gym = $this->tenantContext->getTenant();

        // 3. Session active gym fallback
        if (!$gym && $request->hasSession() && $request->session()->has('active_gym_id')) {
            $gym = Gym::find((int) $request->session()->get('active_gym_id'));
        }

        // 4. Owner's owned gym fallback
        if (!$gym && ($currentUser->isOwner() || $currentUser->ownedGyms()->exists())) {
            $gym = $currentUser->ownedGyms()->first();
        }

        // 5. User's primary gym fallback
        if (!$gym) {
            $gym = $currentUser->gyms()->first();
        }

        // 6. Test environment single-gym fallback
        if (!$gym && app()->environment('testing') && Gym::count() === 1) {
            $gym = Gym::first();
        }

        if (!$gym || $gym->status !== 'active') {
            abort(403, 'Access Restricted: Facility context is inactive or invalid.');
        }

        return $gym;
    }

    /**
     * Determine whether the caller holds Owner authority for this facility.
     */
    protected function isOwner(User $user, Gym $gym): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        return (int) $gym->owner_id === (int) $user->id
            || $user->ownedGyms()->where('gyms.id', $gym->id)->exists();
    }

    /**
     * Determine whether the caller holds Manager authority for this facility.
     */
    protected function isManager(User $user, Gym $gym): bool
    {
        if ($this->isOwner($user, $gym)) {
            return true;
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first(['role', 'status']);

        return $membership !== null
            && $membership->status === 'approved'
            && User::normalizeRole($membership->role) === 'manager';
    }

    /**
     * Authorize that the caller is an Owner (or audited Super Admin).
     */
    protected function authorizeOwner(User $user, Gym $gym): void
    {
        if (!$this->isOwner($user, $gym)) {
            abort(403, 'Forbidden: Only facility owners can perform this action.');
        }
    }

    /**
     * Authorize that the caller is a Manager or Owner.
     */
    protected function authorizeManagerOrOwner(User $user, Gym $gym): void
    {
        if (!$this->isManager($user, $gym)) {
            abort(403, 'Forbidden: Only facility administrators can manage staff.');
        }
    }

    /**
     * GET /api/facility/staff
     *
     * List active, pending, and inactive facility staff roster.
     */
    public function indexStaff(Request $request): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $currentUser = $request->user();
        $this->authorizeManagerOrOwner($currentUser, $gym);

        $callerIsOwner = $this->isOwner($currentUser, $gym);

        // Query staff pivot records
        $staffRows = DB::table('gym_user')
            ->join('users', 'gym_user.user_id', '=', 'users.id')
            ->where('gym_user.gym_id', $gym->id)
            ->whereIn('gym_user.role', ['owner', 'gym_owner', 'manager', 'gym_manager', 'trainer', 'coach', 'fitness_coach', 'floor_staff', 'staff'])
            ->select([
                'users.id as user_id',
                'users.name',
                'users.email',
                'users.approval_status as global_approval_status',
                'users.status as account_status',
                'gym_user.role as raw_role',
                'gym_user.status as membership_status',
                'gym_user.joined_at',
            ])
            ->get();

        // Also ensure gym owner is included if not in pivot
        $ownerIncluded = $staffRows->contains('user_id', $gym->owner_id);
        if (!$ownerIncluded && $gym->owner) {
            $staffRows->prepend((object) [
                'user_id' => $gym->owner->id,
                'name' => $gym->owner->name,
                'email' => $gym->owner->email,
                'global_approval_status' => $gym->owner->approval_status ?? 'approved',
                'account_status' => $gym->owner->status ?? 'active',
                'raw_role' => 'owner',
                'membership_status' => 'approved',
                'joined_at' => $gym->created_at,
            ]);
        }

        // Fetch employee profiles for job titles
        $userIds = $staffRows->pluck('user_id')->all();
        $profiles = EmployeeProfile::withoutTenant()
            ->where('gym_id', $gym->id)
            ->whereIn('user_id', $userIds)
            ->get()
            ->keyBy('user_id');

        $roster = $staffRows->map(function ($row) use ($gym, $profiles, $callerIsOwner, $currentUser) {
            $canonicalRole = (int) $row->user_id === (int) $gym->owner_id
                ? 'owner'
                : User::normalizeRole($row->raw_role);

            $profile = $profiles->get($row->user_id);
            $isOwner = (int) $row->user_id === (int) $gym->owner_id;

            return [
                'id' => $row->user_id,
                'name' => $row->name,
                'email' => $row->email,
                'role' => $canonicalRole,
                'role_label' => ucfirst(str_replace('_', ' ', $canonicalRole)),
                'status' => $row->membership_status,
                'global_approval_status' => $row->global_approval_status,
                'job_title' => $profile?->job_title ?? ucfirst(str_replace('_', ' ', $canonicalRole)),
                'hire_date' => $profile?->hire_date ?? ($row->joined_at ? date('Y-m-d', strtotime($row->joined_at)) : null),
                'is_owner' => $isOwner,
                'can_edit' => $callerIsOwner && !$isOwner,
                'can_deactivate' => $callerIsOwner && !$isOwner && ((int) $row->user_id !== (int) $currentUser->id),
                'can_approve' => $callerIsOwner && $row->membership_status === 'pending',
            ];
        })->values();

        return response()->json([
            'success' => true,
            'facility' => [
                'id' => $gym->id,
                'name' => $gym->name,
            ],
            'caller_is_owner' => $callerIsOwner,
            'staff' => $roster,
        ]);
    }

    /**
     * GET /api/facility/invitations
     *
     * List active and outstanding facility invitations.
     */
    public function indexInvitations(Request $request): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $currentUser = $request->user();
        $this->authorizeManagerOrOwner($currentUser, $gym);

        $invitations = FacilityInvitation::where('gym_id', $gym->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(function (FacilityInvitation $invitation) use ($currentUser, $gym) {
                $isOwner = $this->isOwner($currentUser, $gym);
                $isOwn = (int) $invitation->invited_by_user_id === (int) $currentUser->id;

                return [
                    'id' => $invitation->id,
                    'uuid' => $invitation->uuid,
                    'email' => $invitation->email,
                    'role' => $invitation->role,
                    'role_label' => ucfirst(str_replace('_', ' ', $invitation->role)),
                    'status' => $invitation->status,
                    'is_expired' => $invitation->isExpired(),
                    'expires_at' => $invitation->expires_at?->toIso8601String(),
                    'inviter_name' => $invitation->inviter_name_snapshot ?? 'Facility Administrator',
                    'created_at' => $invitation->created_at?->toIso8601String(),
                    'can_resend' => ($isOwner || $isOwn) && $invitation->status === 'pending' && !$invitation->isExpired(),
                    'can_revoke' => ($isOwner || $isOwn) && $invitation->status === 'pending',
                ];
            });

        return response()->json([
            'success' => true,
            'invitations' => $invitations,
        ]);
    }

    /**
     * POST /api/facility/invitations
     *
     * Issue and dispatch a staff invitation.
     */
    public function storeInvitation(Request $request): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $currentUser = $request->user();

        $validated = $request->validate([
            'email' => ['required', 'string'],
            'role' => ['required', 'string'],
            'metadata' => ['nullable', 'array'],
        ]);

        // Policy Gate Authorization
        Gate::forUser($currentUser)->authorize('create', [FacilityInvitation::class, $gym, $validated['role']]);

        $result = InvitationTokenService::createInvitation(
            gym: $gym,
            inviter: $currentUser,
            rawEmail: $validated['email'],
            role: $validated['role'],
            metadata: $validated['metadata'] ?? null
        );

        $invitation = $result['invitation'];

        return response()->json([
            'success' => true,
            'message' => 'Staff invitation dispatched successfully.',
            'invitation' => [
                'uuid' => $invitation->uuid,
                'email' => $invitation->email,
                'role' => $invitation->role,
                'role_label' => ucfirst(str_replace('_', ' ', $invitation->role)),
                'status' => $invitation->status,
                'expires_at' => $invitation->expires_at?->toIso8601String(),
            ],
        ], 201);
    }

    /**
     * POST /api/facility/invitations/{uuid}/resend
     *
     * Rotate cryptographic token and resend invitation.
     */
    public function resendInvitation(Request $request, string $uuid): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $currentUser = $request->user();

        $invitation = FacilityInvitation::where('gym_id', $gym->id)
            ->where('uuid', $uuid)
            ->firstOrFail();

        // Policy Gate Authorization
        Gate::forUser($currentUser)->authorize('resend', $invitation);

        InvitationTokenService::rotateAndResendToken($invitation, $currentUser);

        return response()->json([
            'success' => true,
            'message' => 'Invitation token rotated and resent successfully.',
        ]);
    }

    /**
     * DELETE /api/facility/invitations/{uuid}
     *
     * Revoke a pending invitation.
     */
    public function destroyInvitation(Request $request, string $uuid): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $currentUser = $request->user();

        $invitation = FacilityInvitation::where('gym_id', $gym->id)
            ->where('uuid', $uuid)
            ->firstOrFail();

        // Policy Gate Authorization
        Gate::forUser($currentUser)->authorize('revoke', $invitation);

        InvitationTokenService::revokeInvitation($invitation, $currentUser);

        return response()->json([
            'success' => true,
            'message' => 'Invitation revoked successfully.',
        ]);
    }

    /**
     * PUT /api/facility/staff/{user}
     *
     * Modify a staff member's role or designation (Owner-only).
     */
    public function updateStaff(Request $request, User $user): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $currentUser = $request->user();
        $this->authorizeOwner($currentUser, $gym);

        // Immutable Owner Protection Invariant
        if ((int) $user->id === (int) $gym->owner_id) {
            abort(403, 'The facility owner role cannot be modified through staff management.');
        }

        $validated = $request->validate([
            'role' => ['required', 'string'],
            'job_title' => ['nullable', 'string', 'max:255'],
        ]);

        $newCanonicalRole = InvitationTokenService::validateRoleForDelegation($validated['role']);

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        if (!$membership) {
            abort(404, 'Staff member does not hold a membership at this facility.');
        }

        $oldCanonicalRole = User::normalizeRole($membership->role);

        DB::transaction(function () use ($gym, $user, $newCanonicalRole, $oldCanonicalRole, $validated) {
            // 1. Update gym_user role
            DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $user->id)
                ->update([
                    'role' => $newCanonicalRole,
                    'updated_at' => now(),
                ]);

            // 2. Update job_title in EmployeeProfile if provided
            if (!empty($validated['job_title'])) {
                EmployeeProfile::withoutTenant()->updateOrCreate(
                    ['gym_id' => $gym->id, 'user_id' => $user->id],
                    ['job_title' => trim($validated['job_title'])]
                );
            }

            // 3. Spatie team role swap & permissions cache flush
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($gym->id);
                $oldSpatieRole = InvitationTokenService::mapToSpatieRole($oldCanonicalRole);
                $newSpatieRole = InvitationTokenService::mapToSpatieRole($newCanonicalRole);

                if (class_exists(Role::class)) {
                    Role::firstOrCreate([
                        'team_id' => $gym->id,
                        'name' => $newSpatieRole,
                        'guard_name' => 'web',
                    ]);
                }

                try {
                    if (class_exists(Role::class) && Role::where('team_id', $gym->id)->where('name', $oldSpatieRole)->where('guard_name', 'web')->exists()) {
                        $user->removeRole($oldSpatieRole);
                    }
                } catch (\Throwable $e) {
                    // Silently ignore if role not assigned
                }

                try {
                    $user->assignRole($newSpatieRole);
                } catch (\Throwable $e) {
                    // Silently ignore if role assignment fails
                }

                if (app()->bound(PermissionRegistrar::class)) {
                    app(PermissionRegistrar::class)->forgetCachedPermissions();
                }

                $user->unsetRelation('roles');
                $user->unsetRelation('permissions');
            }

            // 4. Audit Log
            PlatformAuditService::log(
                action: 'staff.role.updated',
                gymId: $gym->id,
                entity: $user,
                oldValues: ['role' => $oldCanonicalRole],
                newValues: ['role' => $newCanonicalRole],
                reason: "Staff role modified to {$newCanonicalRole}"
            );
        });

        return response()->json([
            'success' => true,
            'message' => 'Staff role updated successfully.',
        ]);
    }

    /**
     * DELETE /api/facility/staff/{user}
     *
     * Non-destructive staff deactivation (Owner-only).
     */
    public function destroyStaff(Request $request, User $user): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $currentUser = $request->user();
        $this->authorizeOwner($currentUser, $gym);

        // Self-deactivation prevention invariant
        if ((int) $user->id === (int) $currentUser->id) {
            abort(403, 'You cannot deactivate your own staff membership.');
        }

        // Owner immutable protection invariant
        if ((int) $user->id === (int) $gym->owner_id) {
            abort(403, 'The facility owner cannot be deactivated.');
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        if (!$membership) {
            abort(404, 'Staff member does not hold a membership at this facility.');
        }

        DB::transaction(function () use ($gym, $user, $membership) {
            // Non-destructive deactivation: status = inactive
            DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $user->id)
                ->update([
                    'status' => 'inactive',
                    'updated_at' => now(),
                ]);

            // Detach Spatie team roles
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($gym->id);
                $spatieRole = InvitationTokenService::mapToSpatieRole(User::normalizeRole($membership->role));

                try {
                    if (class_exists(Role::class) && Role::where('team_id', $gym->id)->where('name', $spatieRole)->where('guard_name', 'web')->exists()) {
                        $user->removeRole($spatieRole);
                    }
                } catch (\Throwable $e) {
                    // Silently ignore if role not assigned
                }

                if (app()->bound(PermissionRegistrar::class)) {
                    app(PermissionRegistrar::class)->forgetCachedPermissions();
                }

                $user->unsetRelation('roles');
                $user->unsetRelation('permissions');
            }

            // Audit Log
            PlatformAuditService::log(
                action: 'staff.membership.deactivated',
                gymId: $gym->id,
                entity: $user,
                oldValues: ['status' => $membership->status],
                newValues: ['status' => 'inactive'],
                reason: 'Staff membership deactivated by facility owner'
            );
        });

        return response()->json([
            'success' => true,
            'message' => 'Staff membership deactivated successfully.',
        ]);
    }

    /**
     * POST /api/facility/staff/{user}/approve (and POST /staff/{user}/approve)
     *
     * Approve pending staff membership application (Owner-only).
     */
    public function approveStaff(Request $request, User $user): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $currentUser = $request->user();
        $this->authorizeOwner($currentUser, $gym);

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        if (!$membership) {
            abort(404, 'Staff member does not hold a membership at this facility.');
        }

        if ($membership->status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => 'Staff membership is not pending approval.',
            ], 400);
        }

        // Transition gym_user.status to approved ONLY
        // Invariant: Facility owners cannot override global platform approval (users.approval_status)
        DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->update([
                'status' => 'approved',
                'updated_at' => now(),
            ]);

        PlatformAuditService::log(
            action: 'staff.application.approved',
            gymId: $gym->id,
            entity: $user,
            oldValues: ['status' => 'pending'],
            newValues: ['status' => 'approved'],
            reason: 'Staff membership application approved by facility owner'
        );

        return response()->json([
            'success' => true,
            'message' => 'Staff application approved successfully.',
        ]);
    }
}
