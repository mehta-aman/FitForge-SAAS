<?php

namespace App\Modules\Fitness\Policies;

use App\Models\Gym;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Models\Workout;
use Illuminate\Support\Facades\DB;

class FitnessPolicy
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
     * Determine whether the user can view the workout routine.
     */
    public function view(User $user, Workout $workout): bool
    {
        $gymId = (int) $workout->gym_id;

        // 1. Cross-facility access prevention
        if (!$this->userBelongsToGym($user, $gymId)) {
            return false;
        }

        // 2. Gym Presets (no specific member assigned)
        if (!$workout->user_id) {
            return true;
        }

        // 3. Owning Member access
        if ((int) $user->id === (int) $workout->user_id) {
            return true;
        }

        // 4. Facility Owner / Manager access
        if ($this->isOwnerOrManager($user, $gymId)) {
            return true;
        }

        // 5. Explicit Trainer Assignment check (Step 2.4-R)
        $role = DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->value('role') ?? $user->role;
        $isTrainer = in_array($role, ['trainer', 'coach', 'fitness_coach'], true) || $user->isTrainer();

        if ($isTrainer) {
            return TrainerMemberAssignment::isTrainerAssignedToMember($gymId, $user->id, (int) $workout->user_id);
        }

        return false;
    }

    /**
     * Determine whether the user can create workout routines.
     */
    public function create(User $user, ?int $gymId = null): bool
    {
        $gymId = $gymId ?? (int) $user->gym_id;
        if (!$gymId) {
            return false;
        }

        return $this->userBelongsToGym($user, $gymId);
    }

    /**
     * Determine whether the user can update the workout routine.
     */
    public function update(User $user, Workout $workout): bool
    {
        $gymId = (int) $workout->gym_id;

        if (!$this->userBelongsToGym($user, $gymId)) {
            return false;
        }

        if ($this->isOwnerOrManager($user, $gymId)) {
            return true;
        }

        if ((int) $user->id === (int) $workout->user_id) {
            return true;
        }

        $role = DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->value('role') ?? $user->role;
        $isTrainer = in_array($role, ['trainer', 'coach', 'fitness_coach'], true) || $user->isTrainer();

        if ($isTrainer && $workout->user_id) {
            return TrainerMemberAssignment::isTrainerAssignedToMember($gymId, $user->id, (int) $workout->user_id);
        }

        return false;
    }

    /**
     * Determine whether the user can delete the workout routine.
     */
    public function delete(User $user, Workout $workout): bool
    {
        return $this->update($user, $workout);
    }
}
