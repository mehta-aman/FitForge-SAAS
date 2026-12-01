<?php

namespace App\Modules\Fitness\Services;

use App\Models\Gym;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Models\Workout;
use App\Modules\Fitness\Contracts\FitnessServiceInterface;
use App\Modules\Fitness\Exceptions\FitnessDomainException;
use App\Modules\Fitness\Exceptions\UnauthorizedFitnessAccessException;
use App\Modules\Fitness\Policies\FitnessPolicy;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class FitnessService implements FitnessServiceInterface
{
    public function __construct(
        protected WorkoutRoutineService $routineService,
        protected FitnessPolicy $policy
    ) {}

    /**
     * Resolve the active gym ID for the context.
     */
    protected function resolveGymId(?int $gymId, User $actor): int
    {
        if ($gymId) {
            return $gymId;
        }

        $tenantContext = app(TenantContext::class);
        if ($tenantContext->hasTenant()) {
            return (int) $tenantContext->getTenantId();
        }

        if ($actor->gym_id) {
            return (int) $actor->gym_id;
        }

        throw new FitnessDomainException('Tenant context is required for fitness operations.', 400);
    }

    /**
     * Retrieve workout routines for an athlete.
     */
    public function getMemberWorkouts(User $actor, User $member, ?int $gymId = null): Collection
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        // 1. Cross-facility access check
        $memberBelongs = ((int) $member->gym_id === $resolvedGymId)
            || $member->gyms()->where('gyms.id', $resolvedGymId)->exists()
            || DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $member->id)->exists();

        if (!$memberBelongs) {
            throw new UnauthorizedFitnessAccessException('Access denied: Athlete does not belong to this facility.');
        }

        // 2. Authorization check
        $isSelf = (int) $actor->id === (int) $member->id;
        $isOwnerOrManager = $actor->isSuperAdmin()
            || DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->whereIn('role', ['owner', 'gym_owner', 'manager', 'gym_manager'])->exists()
            || ((int) $actor->gym_id === $resolvedGymId && ($actor->isOwner() || $actor->isManager()));

        $actorRole = DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->value('role') ?? $actor->role;
        $isTrainer = in_array($actorRole, ['trainer', 'coach', 'fitness_coach'], true) || $actor->isTrainer();

        $isAssignedTrainer = false;
        if ($isTrainer) {
            $isAssignedTrainer = TrainerMemberAssignment::isTrainerAssignedToMember($resolvedGymId, $actor->id, $member->id);
        }

        if (!$isSelf && !$isOwnerOrManager && !$isAssignedTrainer) {
            throw new UnauthorizedFitnessAccessException('Access denied: You are not authorized to view workout routines for this athlete.');
        }

        return Workout::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $member->id)
            ->with(['workoutExercises.exercise'])
            ->get();
    }

    /**
     * Retrieve a specific workout routine by ID.
     */
    public function getWorkoutById(User $actor, int $workoutId): Workout
    {
        $workout = Workout::withoutTenant()
            ->with(['workoutExercises.exercise'])
            ->findOrFail($workoutId);

        if (!$this->canAccessWorkout($actor, $workout)) {
            throw new UnauthorizedFitnessAccessException('Access denied: You are not authorized to view this workout routine.');
        }

        return $workout;
    }

    /**
     * Create a workout routine.
     */
    public function createWorkout(User $actor, array $data, ?int $gymId = null): Workout
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        $targetUserId = $data['user_id'] ?? null;
        if ($targetUserId) {
            $targetUser = User::findOrFail($targetUserId);

            // Cross-facility check
            $memberBelongs = ((int) $targetUser->gym_id === $resolvedGymId)
                || $targetUser->gyms()->where('gyms.id', $resolvedGymId)->exists()
                || DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $targetUser->id)->exists();

            if (!$memberBelongs) {
                throw new UnauthorizedFitnessAccessException('Access denied: Target athlete does not belong to this facility.');
            }

            // Trainer assignment check
            if ($actor->isTrainer() && !$actor->isOwner() && !$actor->isManager() && !$actor->isSuperAdmin()) {
                if ((int) $actor->id !== (int) $targetUserId) {
                    $isAssigned = TrainerMemberAssignment::isTrainerAssignedToMember($resolvedGymId, $actor->id, $targetUserId);
                    if (!$isAssigned) {
                        throw new UnauthorizedFitnessAccessException('Access denied: Athlete is not explicitly assigned to you.');
                    }
                }
            }

            // Member can only create for self
            if ($actor->isMember() && !$actor->isTrainer() && !$actor->isManager() && !$actor->isOwner() && !$actor->isSuperAdmin()) {
                if ((int) $actor->id !== (int) $targetUserId) {
                    throw new UnauthorizedFitnessAccessException('Access denied: Athletes may only create workouts for themselves.');
                }
            }
        }

        $workout = Workout::withoutTenant()->create([
            'gym_id' => $resolvedGymId,
            'user_id' => $targetUserId,
            'creator_id' => $actor->id,
            'name' => $data['name'],
            'day_of_week' => $data['day_of_week'] ?? null,
            'is_preset' => $data['is_preset'] ?? false,
            'preset_slug' => $data['preset_slug'] ?? null,
            'difficulty' => strtolower($data['difficulty'] ?? 'intermediate'),
            'goal' => $data['goal'] ?? 'Hypertrophy',
            'target_muscle' => $data['target_muscle'] ?? 'Full Body',
            'duration_minutes' => $data['duration_minutes'] ?? 45,
            'notes' => $data['notes'] ?? null,
        ]);

        PlatformAuditService::log(
            action: 'fitness.workout_created',
            gymId: $resolvedGymId,
            entity: $workout,
            reason: "Workout '{$workout->name}' created by {$actor->name}",
            request: request()
        );

        return $workout;
    }

    /**
     * Update an existing workout routine.
     */
    public function updateWorkout(User $actor, Workout $workout, array $data): Workout
    {
        if (!$this->canAccessWorkout($actor, $workout)) {
            throw new UnauthorizedFitnessAccessException('Access denied: You are not authorized to update this workout.');
        }

        $workout->update($data);

        PlatformAuditService::log(
            action: 'fitness.workout_updated',
            gymId: (int) $workout->gym_id,
            entity: $workout,
            reason: "Workout '{$workout->name}' updated by {$actor->name}",
            request: request()
        );

        return $workout;
    }

    /**
     * Delete a workout routine.
     */
    public function deleteWorkout(User $actor, Workout $workout): bool
    {
        if (!$this->canAccessWorkout($actor, $workout)) {
            throw new UnauthorizedFitnessAccessException('Access denied: You are not authorized to delete this workout.');
        }

        PlatformAuditService::log(
            action: 'fitness.workout_deleted',
            gymId: (int) $workout->gym_id,
            entity: $workout,
            reason: "Workout '{$workout->name}' deleted by {$actor->name}",
            request: request()
        );

        return (bool) $workout->delete();
    }

    /**
     * Resolve the active workout routine for today for a member.
     */
    public function getTodayRoutine(User $actor, User $member, ?Gym $gym = null, string $preferredPreset = 'ppl'): array
    {
        $resolvedGymId = $gym ? $gym->id : $this->resolveGymId(null, $actor);

        if (!$gym) {
            $gym = Gym::find($resolvedGymId);
        }

        $isSelf = (int) $actor->id === (int) $member->id;
        $isOwnerOrManager = $actor->isSuperAdmin()
            || DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->whereIn('role', ['owner', 'gym_owner', 'manager', 'gym_manager'])->exists()
            || ((int) $actor->gym_id === $resolvedGymId && ($actor->isOwner() || $actor->isManager()));

        $actorRole = DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->value('role') ?? $actor->role;
        $isTrainer = in_array($actorRole, ['trainer', 'coach', 'fitness_coach'], true) || $actor->isTrainer();

        $isAssignedTrainer = false;
        if ($isTrainer) {
            $isAssignedTrainer = TrainerMemberAssignment::isTrainerAssignedToMember($resolvedGymId, $actor->id, $member->id);
        }

        if (!$isSelf && !$isOwnerOrManager && !$isAssignedTrainer) {
            throw new UnauthorizedFitnessAccessException('Access denied: You are not authorized to view this athlete\'s workout routine.');
        }

        return $this->routineService->getTodayRoutine($member, $gym, $preferredPreset);
    }

    /**
     * Log an exercise set, calculate volume, and update athlete activity streaks.
     */
    public function logSet(User $actor, User $athlete, int $workoutExerciseId, float $weightKg, int $reps, ?int $restSeconds = 60, ?int $gymId = null): array
    {
        if (!$gymId) {
            $workoutExercise = \App\Models\WorkoutExercise::find($workoutExerciseId);
            $workout = $workoutExercise ? \App\Models\Workout::withoutTenant()->find($workoutExercise->workout_id) : null;
            $gymId = $workout?->gym_id;
        }

        if ($actor->isSuperAdmin()) {
            $supportSession = session('support_session');
            $sessionGymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
            $expiresAt = $supportSession['expires_at'] ?? 0;
            $hasValidSession = $sessionGymId && ((int) $sessionGymId === (int) $gymId) && ($expiresAt === 0 || now()->timestamp <= $expiresAt);

            if (!$hasValidSession) {
                throw new UnauthorizedFitnessAccessException('Access denied: Super Admin requires an active audited support session for this facility to log workout routines.');
            }
        }

        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        $isSelf = (int) $actor->id === (int) $athlete->id;
        $isOwnerOrManager = $actor->isSuperAdmin()
            || DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->whereIn('role', ['owner', 'gym_owner', 'manager', 'gym_manager'])->exists()
            || ((int) $actor->gym_id === $resolvedGymId && ($actor->isOwner() || $actor->isManager()));

        $actorRole = DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->value('role') ?? $actor->role;
        $isTrainer = in_array($actorRole, ['trainer', 'coach', 'fitness_coach'], true) || $actor->isTrainer();

        $isAssignedTrainer = false;
        if ($isTrainer) {
            $isAssignedTrainer = TrainerMemberAssignment::isTrainerAssignedToMember($resolvedGymId, $actor->id, $athlete->id);
        }

        if (!$isSelf && !$isOwnerOrManager && !$isAssignedTrainer) {
            throw new UnauthorizedFitnessAccessException('Access denied: You are not authorized to log workout sets for this athlete.');
        }

        return $this->routineService->logSet($athlete, $workoutExerciseId, $weightKg, $reps, $resolvedGymId);
    }

    /**
     * Retrieve turnkey system workout preset summaries.
     */
    public function getPresetSummaries(): array
    {
        return $this->routineService->getPresetSummaries();
    }

    /**
     * Check if an actor is authorized to access a given workout routine.
     */
    public function canAccessWorkout(User $actor, Workout $workout): bool
    {
        return $this->policy->view($actor, $workout);
    }
}
