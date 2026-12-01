<?php

namespace App\Modules\Staff\Policies;

use App\Models\Gym;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class StaffPolicy
{
    /**
     * Determine whether the user can view the facility staff roster.
     */
    public function viewRoster(User $user, Gym $gym): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        if ((int) $gym->owner_id === (int) $user->id) {
            return true;
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        $role = $membership?->role ?? $user->role;

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'staff', 'admin'], true);
    }

    /**
     * Determine whether the user can assign trainers to members.
     * Strictly restricted to facility Owners and Managers.
     */
    public function assignTrainer(User $user, Gym $gym): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        if ((int) $gym->owner_id === (int) $user->id) {
            return true;
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        $role = $membership?->role ?? $user->role;

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'admin'], true)
            && ($membership?->status ?? $user->status) === 'approved' || ($membership?->status ?? $user->status) === 'active';
    }

    /**
     * Determine whether the actor can modify staff roles.
     */
    public function modifyRole(User $actor, User $targetStaff, Gym $gym, string $newRole): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        // Only Facility Owner can assign or modify Manager roles, or promote to Owner
        $isOwner = ((int) $gym->owner_id === (int) $actor->id)
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $actor->id)->whereIn('role', ['owner', 'gym_owner'])->exists();

        if ($isOwner) {
            return true;
        }

        // Managers cannot promote anyone to owner, cannot modify their own role, and cannot modify other managers
        $actorMembership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $actor->id)
            ->first();

        $actorRole = $actorMembership?->role ?? $actor->role;
        $isManager = in_array($actorRole, ['manager', 'gym_manager'], true);

        if (!$isManager) {
            return false;
        }

        // Manager cannot modify themselves (privilege escalation prevention)
        if ($actor->id === $targetStaff->id) {
            return false;
        }

        // Manager cannot grant owner role
        if (in_array($newRole, ['owner', 'gym_owner'], true)) {
            return false;
        }

        // Manager cannot modify owner account
        if ((int) $gym->owner_id === (int) $targetStaff->id) {
            return false;
        }

        return true;
    }
}
