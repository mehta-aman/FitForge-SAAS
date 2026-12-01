<?php

namespace App\Modules\Tenant\Policies;

use App\Models\Gym;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class GymConfigurationPolicy
{
    /**
     * Determine if an actor can view facility settings.
     */
    public function view(User $actor, Gym $gym): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        return $this->isActorAffiliatedWithGym($actor, $gym)
            && in_array($this->resolveRoleInGym($actor, $gym), ['owner', 'gym_owner', 'manager', 'gym_manager'], true);
    }

    /**
     * Determine if an actor can update general facility profile, branding, and operations.
     */
    public function update(User $actor, Gym $gym): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        if ((int) $gym->owner_id === (int) $actor->id) {
            return true;
        }

        return $this->isActorAffiliatedWithGym($actor, $gym)
            && in_array($this->resolveRoleInGym($actor, $gym), ['owner', 'gym_owner'], true);
    }

    /**
     * Determine if an actor can update membership / deposit policy (Rule C).
     * Authorized for both Owner and Manager.
     */
    public function updateMembershipPolicy(User $actor, Gym $gym): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        if ((int) $gym->owner_id === (int) $actor->id) {
            return true;
        }

        if (!$this->isActorAffiliatedWithGym($actor, $gym)) {
            return false;
        }

        $role = $this->resolveRoleInGym($actor, $gym);

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager'], true);
    }

    /**
     * Determine if an actor can update branding and assets.
     */
    public function updateBranding(User $actor, Gym $gym): bool
    {
        return $this->update($actor, $gym);
    }

    /**
     * Helper to verify actor is officially associated with the target gym.
     */
    protected function isActorAffiliatedWithGym(User $actor, Gym $gym): bool
    {
        if ((int) $gym->owner_id === (int) $actor->id) {
            return true;
        }

        if ((int) $actor->gym_id === (int) $gym->id) {
            return true;
        }

        return DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $actor->id)
            ->where('status', 'approved')
            ->exists();
    }

    /**
     * Helper to resolve the canonical role of the actor within the specific gym.
     */
    protected function resolveRoleInGym(User $actor, Gym $gym): string
    {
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
}
