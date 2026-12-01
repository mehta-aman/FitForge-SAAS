<?php

namespace App\Modules\Staff\Services;

use App\Models\EmployeeProfile;
use App\Models\Gym;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Modules\Staff\Contracts\StaffServiceInterface;
use App\Modules\Staff\Exceptions\StaffDomainException;
use App\Modules\Staff\Exceptions\UnauthorizedStaffActionException;
use App\Services\PlatformAuditService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\PermissionRegistrar;

class StaffService implements StaffServiceInterface
{
    /**
     * Retrieve the staff roster for a facility.
     *
     * @param array<string, mixed> $filters
     */
    public function getStaffRoster(Gym $gym, array $filters = []): Collection|LengthAwarePaginator
    {
        $query = User::where(function ($q) use ($gym) {
            $q->where('gym_id', $gym->id)
              ->orWhereHas('gyms', fn ($gQ) => $gQ->where('gyms.id', $gym->id));
        })
        ->where(function ($q) use ($gym) {
            $q->whereIn('role', ['owner', 'gym_owner', 'manager', 'gym_manager', 'trainer', 'coach', 'fitness_coach', 'staff'])
              ->orWhereExists(function ($sub) use ($gym) {
                  $sub->select(DB::raw(1))
                      ->from('gym_user')
                      ->whereColumn('gym_user.user_id', 'users.id')
                      ->where('gym_user.gym_id', $gym->id)
                      ->whereIn('gym_user.role', ['owner', 'gym_owner', 'manager', 'gym_manager', 'trainer', 'coach', 'fitness_coach', 'staff']);
              });
        })
        ->with(['employeeProfile' => fn ($eQ) => $eQ->where('gym_id', $gym->id)]);

        if (!empty($filters['role'])) {
            $role = $filters['role'];
            $query->where(function ($q) use ($role, $gym) {
                $q->where('role', $role)
                  ->orWhereExists(function ($sub) use ($gym, $role) {
                      $sub->select(DB::raw(1))
                          ->from('gym_user')
                          ->whereColumn('gym_user.user_id', 'users.id')
                          ->where('gym_user.gym_id', $gym->id)
                          ->where('gym_user.role', $role);
                  });
            });
        }

        if (isset($filters['paginate']) && $filters['paginate']) {
            return $query->paginate($filters['per_page'] ?? 25);
        }

        return $query->get();
    }

    /**
     * Retrieve employee profile for staff member in a facility.
     */
    public function getEmployeeProfile(User $staff, Gym $gym): ?EmployeeProfile
    {
        return EmployeeProfile::where('gym_id', $gym->id)
            ->where('user_id', $staff->id)
            ->first();
    }

    /**
     * Update or create employee profile for staff member.
     *
     * @param array<string, mixed> $data
     */
    public function updateEmployeeProfile(User $staff, Gym $gym, array $data, ?User $actor = null): EmployeeProfile
    {
        $profile = EmployeeProfile::updateOrCreate(
            [
                'gym_id' => $gym->id,
                'user_id' => $staff->id,
            ],
            $data
        );

        if ($actor) {
            PlatformAuditService::log(
                action: 'staff.profile_updated',
                gymId: $gym->id,
                entity: $profile,
                reason: "Employee profile for {$staff->name} updated by {$actor->name}",
                request: request()
            );
        }

        return $profile;
    }

    /**
     * Update staff member's role within a facility.
     * Strictly enforces privilege hierarchy (managers cannot promote to owner or promote themselves).
     */
    public function updateStaffRole(User $staff, Gym $gym, string $newRole, User $actor): bool
    {
        // 1. Authorization check
        $isOwner = $actor->isSuperAdmin()
            || ((int) $gym->owner_id === (int) $actor->id)
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $actor->id)->whereIn('role', ['owner', 'gym_owner'])->exists();

        $actorMembership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $actor->id)
            ->first();

        $isManager = false;
        if ($actorMembership && in_array($actorMembership->role, ['manager', 'gym_manager'], true)) {
            $isManager = true;
        } elseif (!$actorMembership && (int) $actor->gym_id === (int) $gym->id && in_array($actor->role, ['manager', 'gym_manager'], true)) {
            $isManager = true;
        }

        if (!$isOwner && !$isManager) {
            throw new UnauthorizedStaffActionException('Unauthorized: Only facility owners and managers can update staff roles.');
        }

        // Managers cannot promote anyone to owner
        if ($isManager && in_array($newRole, ['owner', 'gym_owner'], true)) {
            throw new UnauthorizedStaffActionException('Unauthorized: Facility managers cannot assign owner privileges.');
        }

        // Managers cannot modify their own role (self-escalation prevention)
        if ($isManager && $actor->id === $staff->id) {
            throw new UnauthorizedStaffActionException('Unauthorized: Staff members cannot modify or escalate their own role.');
        }

        // Managers cannot modify owner accounts
        if ($isManager && (int) $gym->owner_id === (int) $staff->id) {
            throw new UnauthorizedStaffActionException('Unauthorized: Facility managers cannot alter facility owner accounts.');
        }

        $oldRole = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $staff->id)
            ->value('role') ?? $staff->role;

        // 2. Update gym_user membership record
        DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $staff->id)
            ->update([
                'role' => $newRole,
                'updated_at' => now(),
            ]);

        // 3. Update primary user record if primary gym
        if ((int) $staff->gym_id === (int) $gym->id) {
            $staff->update(['role' => $newRole]);
        }

        if (app()->bound(PermissionRegistrar::class)) {
            app(PermissionRegistrar::class)->forgetCachedPermissions();
        }

        PlatformAuditService::log(
            action: 'staff.role_updated',
            gymId: $gym->id,
            entity: $staff,
            oldValues: ['role' => $oldRole],
            newValues: ['role' => $newRole],
            reason: "Staff {$staff->name} role updated to {$newRole} by {$actor->name}",
            request: request()
        );

        return true;
    }

    /**
     * Deactivate a staff member within a facility.
     */
    public function deactivateStaff(User $staff, Gym $gym, User $actor): bool
    {
        if ((int) $gym->owner_id === (int) $staff->id) {
            throw new StaffDomainException('Cannot deactivate the primary facility owner.');
        }

        DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $staff->id)
            ->update([
                'status' => 'suspended',
                'updated_at' => now(),
            ]);

        if ((int) $staff->gym_id === (int) $gym->id) {
            $staff->update(['status' => 'suspended']);
        }

        PlatformAuditService::log(
            action: 'staff.deactivated',
            gymId: $gym->id,
            entity: $staff,
            reason: "Staff {$staff->name} deactivated by {$actor->name}",
            request: request()
        );

        return true;
    }

    /**
     * Reactivate a staff member within a facility.
     */
    public function activateStaff(User $staff, Gym $gym, User $actor): bool
    {
        DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $staff->id)
            ->update([
                'status' => 'approved',
                'updated_at' => now(),
            ]);

        if ((int) $staff->gym_id === (int) $gym->id) {
            $staff->update(['status' => 'active', 'approval_status' => 'approved']);
        }

        PlatformAuditService::log(
            action: 'staff.activated',
            gymId: $gym->id,
            entity: $staff,
            reason: "Staff {$staff->name} activated by {$actor->name}",
            request: request()
        );

        return true;
    }

    /**
     * Assign or reassign an eligible trainer to a member within a facility.
     * Enforces Step 2.4-R explicit assignment security.
     */
    public function assignTrainerToMember(Gym $gym, User $trainer, User $member, User $actor): TrainerMemberAssignment
    {
        // 1. Check actor authorization (Only Owner or Manager can assign)
        $isOwnerOrManager = $actor->isSuperAdmin()
            || ((int) $gym->owner_id === (int) $actor->id)
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $actor->id)->whereIn('role', ['owner', 'gym_owner', 'manager', 'gym_manager'])->exists();

        if (!$isOwnerOrManager) {
            throw new UnauthorizedStaffActionException('Unauthorized: Only facility owners and managers can assign trainers.');
        }

        // 2. Self-assignment prevention (Trainers cannot self-assign)
        if ($actor->id === $trainer->id && !$actor->isSuperAdmin() && (int) $gym->owner_id !== (int) $actor->id) {
            $actorMembership = DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $actor->id)->first();
            $actorRole = $actorMembership?->role ?? $actor->role;
            if (in_array($actorRole, ['trainer', 'coach', 'fitness_coach'], true)) {
                throw new UnauthorizedStaffActionException('Unauthorized: Trainers cannot self-assign members.');
            }
        }

        // 3. Verify Member belongs to this facility (Cross-gym member assignment rejected!)
        $memberBelongs = ((int) $member->gym_id === (int) $gym->id)
            || $member->gyms()->where('gyms.id', $gym->id)->exists()
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $member->id)->exists();

        if (!$memberBelongs) {
            throw new StaffDomainException('Target member does not belong to this facility.');
        }

        // 4. Verify Trainer belongs to this facility (Cross-gym trainer assignment rejected!)
        $trainerBelongs = ((int) $trainer->gym_id === (int) $gym->id)
            || $trainer->gyms()->where('gyms.id', $gym->id)->exists()
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $trainer->id)->exists();

        if (!$trainerBelongs) {
            throw new StaffDomainException('Target trainer does not belong to this facility.');
        }

        // 5. Verify Trainer holds eligible trainer role and is active/approved
        $trainerRoleMembership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $trainer->id)
            ->first();

        $canonicalRole = $trainerRoleMembership?->role ?? $trainer->role;
        $isEligibleTrainer = in_array($canonicalRole, ['trainer', 'coach', 'fitness_coach'], true) || $trainer->isTrainer();

        if (!$isEligibleTrainer || $trainer->status !== 'active' || $trainer->approval_status !== 'approved') {
            throw new StaffDomainException('Target user is not an eligible, active trainer for this facility.');
        }

        // 6. Update or Create Assignment (Reassignment immediately replaces prior trainer assignment)
        $assignment = TrainerMemberAssignment::withoutTenant()->updateOrCreate(
            [
                'gym_id' => $gym->id,
                'member_id' => $member->id,
            ],
            [
                'trainer_id' => $trainer->id,
                'assigned_by_user_id' => $actor->id,
            ]
        );

        PlatformAuditService::log(
            action: 'trainer.assigned',
            gymId: $gym->id,
            entity: $assignment,
            newValues: [
                'member_id' => $member->id,
                'trainer_id' => $trainer->id,
                'assigned_by' => $actor->id,
            ],
            reason: "Member {$member->name} assigned to Trainer {$trainer->name} by {$actor->name}",
            request: request()
        );

        return $assignment;
    }

    /**
     * Remove a trainer assignment for a member (immediate revocation).
     */
    public function removeTrainerAssignment(Gym $gym, User $member, User $actor): bool
    {
        $isOwnerOrManager = $actor->isSuperAdmin()
            || ((int) $gym->owner_id === (int) $actor->id)
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $actor->id)->whereIn('role', ['owner', 'gym_owner', 'manager', 'gym_manager'])->exists();

        if (!$isOwnerOrManager) {
            throw new UnauthorizedStaffActionException('Unauthorized: Only facility owners and managers can remove trainer assignments.');
        }

        $deleted = TrainerMemberAssignment::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('member_id', $member->id)
            ->delete();

        PlatformAuditService::log(
            action: 'trainer.unassigned',
            gymId: $gym->id,
            reason: "Trainer assignment removed for member {$member->name} by {$actor->name}",
            request: request()
        );

        return $deleted > 0;
    }

    /**
     * Check if a trainer is explicitly assigned to a member.
     */
    public function isTrainerAssignedToMember(Gym $gym, User $trainer, User $member): bool
    {
        return TrainerMemberAssignment::isTrainerAssignedToMember($gym->id, $trainer->id, $member->id);
    }
}
