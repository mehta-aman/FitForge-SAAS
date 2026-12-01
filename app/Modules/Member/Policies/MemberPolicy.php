<?php

namespace App\Modules\Member\Policies;

use App\Models\Gym;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Support\Facades\DB;

class MemberPolicy
{
    /**
     * Resolve target gym context.
     */
    protected function resolveGym(?Gym $gym): ?Gym
    {
        if ($gym) {
            return $gym;
        }

        if (app()->bound(TenantContext::class) && app(TenantContext::class)->hasTenant()) {
            return app(TenantContext::class)->getTenant();
        }

        return null;
    }

    /**
     * Helper to resolve the actor's role in the target gym.
     * Returns empty string if the actor is not affiliated with the target gym.
     */
    protected function resolveActorRoleInGym(User $actor, Gym $gym): string
    {
        if ($actor->isSuperAdmin()) {
            return 'super_admin';
        }

        if ((int) $gym->owner_id === (int) $actor->id) {
            return 'owner';
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $actor->id)
            ->first();

        if ($membership) {
            return (string) $membership->role;
        }

        if ((int) $actor->gym_id === (int) $gym->id) {
            return (string) $actor->role;
        }

        return '';
    }

    /**
     * Determine whether the actor can view members directory.
     */
    public function viewAny(User $actor, ?Gym $gym = null): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        $gym = $this->resolveGym($gym);
        if (!$gym) {
            return false;
        }

        $role = $this->resolveActorRoleInGym($actor, $gym);

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'staff', 'floor_staff', 'admin'], true);
    }

    /**
     * Determine whether the actor can register members for the facility.
     */
    public function create(User $actor, ?Gym $gym = null): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        $gym = $this->resolveGym($gym);
        if (!$gym) {
            return false;
        }

        $role = $this->resolveActorRoleInGym($actor, $gym);

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'staff', 'floor_staff', 'admin'], true);
    }

    /**
     * Determine whether the actor can view the target member.
     */
    public function view(User $actor, User $targetMember, ?Gym $gym = null): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        if ($actor->id === $targetMember->id) {
            return true;
        }

        $gym = $this->resolveGym($gym) ?? $actor->gyms()->first() ?? $actor->gym;
        if (!$gym) {
            return false;
        }

        // Check if target member belongs to this facility
        $targetBelongs = (int) $targetMember->gym_id === (int) $gym->id
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $targetMember->id)->exists();

        if (!$targetBelongs) {
            return false;
        }

        $role = $this->resolveActorRoleInGym($actor, $gym);

        if (in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'staff', 'floor_staff', 'admin'], true)) {
            return true;
        }

        // Trainers can ONLY view if explicitly assigned
        if (in_array($role, ['trainer', 'coach', 'fitness_coach'], true) || ($actor->gym_id === $gym->id && $actor->isTrainer())) {
            return TrainerMemberAssignment::isTrainerAssignedToMember($gym->id, $actor->id, $targetMember->id);
        }

        return false;
    }

    /**
     * Determine whether the actor can update the target member.
     */
    public function update(User $actor, User $targetMember, ?Gym $gym = null): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        if ($actor->id === $targetMember->id) {
            return true;
        }

        $gym = $this->resolveGym($gym) ?? $actor->gyms()->first() ?? $actor->gym;
        if (!$gym) {
            return false;
        }

        $targetBelongs = (int) $targetMember->gym_id === (int) $gym->id
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $targetMember->id)->exists();

        if (!$targetBelongs) {
            return false;
        }

        $role = $this->resolveActorRoleInGym($actor, $gym);

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'admin'], true);
    }

    /**
     * Determine whether the actor can approve a pending member.
     */
    public function approve(User $actor, User $targetMember, ?Gym $gym = null): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        $gym = $this->resolveGym($gym) ?? $actor->gyms()->first() ?? $actor->gym;
        if (!$gym) {
            return false;
        }

        $targetBelongs = (int) $targetMember->gym_id === (int) $gym->id
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $targetMember->id)->exists();

        if (!$targetBelongs) {
            return false;
        }

        $role = $this->resolveActorRoleInGym($actor, $gym);

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'admin'], true);
    }

    /**
     * Determine whether the actor can reject a pending member.
     */
    public function reject(User $actor, User $targetMember, ?Gym $gym = null): bool
    {
        return $this->approve($actor, $targetMember, $gym);
    }

    /**
     * Determine whether the actor can update membership status (active, inactive, suspended).
     */
    public function updateStatus(User $actor, User $targetMember, ?Gym $gym = null): bool
    {
        return $this->approve($actor, $targetMember, $gym);
    }

    /**
     * Determine whether the actor can assign/remove trainers.
     */
    public function assignTrainer(User $actor, User $targetMember, ?Gym $gym = null): bool
    {
        return $this->approve($actor, $targetMember, $gym);
    }

    /**
     * Determine whether the actor can delete/remove a member from the facility.
     */
    public function delete(User $actor, User $targetMember, ?Gym $gym = null): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        $gym = $this->resolveGym($gym) ?? $actor->gyms()->first() ?? $actor->gym;
        if (!$gym) {
            return false;
        }

        $targetBelongs = (int) $targetMember->gym_id === (int) $gym->id
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $targetMember->id)->exists();

        if (!$targetBelongs) {
            return false;
        }

        $role = $this->resolveActorRoleInGym($actor, $gym);

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'admin'], true);
    }
}
