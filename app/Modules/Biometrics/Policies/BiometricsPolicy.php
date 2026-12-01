<?php

namespace App\Modules\Biometrics\Policies;

use App\Models\Gym;
use App\Models\Measurement;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class BiometricsPolicy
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
            || ((int) $user->memberProfile?->gym_id === $gymId)
            || \App\Models\MemberProfile::withoutTenant()->where('user_id', $user->id)->where('gym_id', $gymId)->exists()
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
     * Determine whether the user can view the measurement record.
     */
    public function view(User $user, Measurement $measurement): bool
    {
        $gymId = (int) $measurement->gym_id;

        // 1. Cross-facility access prevention
        if (!$this->userBelongsToGym($user, $gymId)) {
            return false;
        }

        // 2. Owning Member access
        if ((int) $user->id === (int) $measurement->user_id) {
            return true;
        }

        // 3. Facility Owner / Manager access
        if ($this->isOwnerOrManager($user, $gymId)) {
            return true;
        }

        // 4. Explicit Trainer Assignment check (Step 2.4-R)
        $role = DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->value('role') ?? $user->role;
        $isTrainer = in_array($role, ['trainer', 'coach', 'fitness_coach'], true) || $user->isTrainer();

        if ($isTrainer) {
            return TrainerMemberAssignment::isTrainerAssignedToMember($gymId, $user->id, (int) $measurement->user_id);
        }

        return false;
    }

    /**
     * Determine whether the user can create a measurement for target member.
     */
    public function create(User $user, User $targetMember, ?int $gymId = null): bool
    {
        $gymId = $gymId ?? (int) $targetMember->gym_id;
        if (!$gymId || !$this->userBelongsToGym($user, $gymId)) {
            return false;
        }

        // Target member must also belong to this facility
        if (!$this->userBelongsToGym($targetMember, $gymId)) {
            return false;
        }

        // Owning member can always record for self
        if ((int) $user->id === (int) $targetMember->id) {
            return true;
        }

        // Owner / Manager can record
        if ($this->isOwnerOrManager($user, $gymId)) {
            return true;
        }

        // Trainer: explicit assignment required
        $role = DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->value('role') ?? $user->role;
        $isTrainer = in_array($role, ['trainer', 'coach', 'fitness_coach'], true) || $user->isTrainer();

        if ($isTrainer) {
            return TrainerMemberAssignment::isTrainerAssignedToMember($gymId, $user->id, (int) $targetMember->id);
        }

        return false;
    }

    /**
     * Determine whether the user can delete a measurement.
     */
    public function delete(User $user, Measurement $measurement): bool
    {
        $gymId = (int) $measurement->gym_id;

        if (!$this->userBelongsToGym($user, $gymId)) {
            return false;
        }

        // Super Admin / Owner / Manager
        if ($this->isOwnerOrManager($user, $gymId)) {
            return true;
        }

        // Owning Member can delete their own
        if ((int) $user->id === (int) $measurement->user_id) {
            return true;
        }

        // Trainer may delete only if explicitly assigned
        $role = DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->value('role') ?? $user->role;
        $isTrainer = in_array($role, ['trainer', 'coach', 'fitness_coach'], true) || $user->isTrainer();

        if ($isTrainer) {
            return TrainerMemberAssignment::isTrainerAssignedToMember($gymId, $user->id, (int) $measurement->user_id);
        }

        return false;
    }
}
