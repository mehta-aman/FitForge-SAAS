<?php

namespace App\Modules\Coaching\Policies;

use App\Models\Gym;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CoachingPolicy
{
    /**
     * Determine if the user belongs to the target gym.
     */
    protected function userBelongsToGym(User $user, int $gymId): bool
    {
        if ($user->isSuperAdmin()) {
            $supportSession = session('support_session');
            $sessionGymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
            $expiresAt = $supportSession['expires_at'] ?? 0;

            return $sessionGymId && ((int) $sessionGymId === $gymId) && ($expiresAt === 0 || now()->timestamp <= $expiresAt);
        }

        return ((int) $user->gym_id === $gymId)
            || $user->gyms()->where('gyms.id', $gymId)->exists()
            || DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->exists();
    }

    /**
     * Check if user is an owner or manager for a gym.
     */
    protected function isOwnerOrManager(User $user, int $gymId): bool
    {
        if ($user->isSuperAdmin()) {
            return $this->userBelongsToGym($user, $gymId);
        }

        $gym = Gym::find($gymId);
        if ($gym && (int) $gym->owner_id === (int) $user->id) {
            return true;
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $gymId)
            ->where('user_id', $user->id)
            ->first();

        if ($membership && in_array($membership->role, ['owner', 'gym_owner', 'manager', 'gym_manager'], true)) {
            return true;
        }

        if (!$membership && (int) $user->gym_id === $gymId && ($user->isOwner() || $user->isManager())) {
            return true;
        }

        return false;
    }

    /**
     * Determine whether the actor can view coaching records for target member.
     */
    public function view(User $user, User $member, int $gymId): bool
    {
        // 1. Cross-facility access prevention
        if (!$this->userBelongsToGym($user, $gymId)) {
            return false;
        }

        // 2. Owning Member access
        if ((int) $user->id === (int) $member->id) {
            return true;
        }

        // 3. Other members cannot view
        if ($user->isMember() && !$user->isOwner() && !$user->isManager() && !$user->isTrainer()) {
            return false;
        }

        // 4. Facility Owner / Manager access
        if ($this->isOwnerOrManager($user, $gymId)) {
            return true;
        }

        // 5. Explicit Trainer Assignment check (Step 2.4-R)
        $role = DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->value('role') ?? $user->role;
        $isTrainer = in_array($role, ['trainer', 'coach', 'fitness_coach'], true) || $user->isTrainer();

        if ($isTrainer) {
            return TrainerMemberAssignment::isTrainerAssignedToMember($gymId, $user->id, $member->id);
        }

        return false;
    }

    /**
     * Determine whether the actor can manage trainer-member assignments.
     * Trainers cannot self-assign or assign others.
     */
    public function manageAssignments(User $user, int $gymId): bool
    {
        if (!$this->userBelongsToGym($user, $gymId)) {
            return false;
        }

        return $this->isOwnerOrManager($user, $gymId);
    }

    /**
     * Determine whether the actor can access AI coaching context for target member.
     */
    public function accessAiCoaching(User $user, User $member, int $gymId): bool
    {
        return $this->view($user, $member, $gymId);
    }
}
