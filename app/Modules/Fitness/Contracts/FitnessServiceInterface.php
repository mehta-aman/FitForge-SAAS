<?php

namespace App\Modules\Fitness\Contracts;

use App\Models\Gym;
use App\Models\User;
use App\Models\Workout;
use Illuminate\Support\Collection;

interface FitnessServiceInterface
{
    /**
     * Retrieve workout routines for an athlete, enforcing member ownership and trainer assignment.
     */
    public function getMemberWorkouts(User $actor, User $member, ?int $gymId = null): Collection;

    /**
     * Retrieve a specific workout routine by ID with authorization verification.
     */
    public function getWorkoutById(User $actor, int $workoutId): Workout;

    /**
     * Create a workout routine for an athlete or facility.
     *
     * @param array<string, mixed> $data
     */
    public function createWorkout(User $actor, array $data, ?int $gymId = null): Workout;

    /**
     * Update an existing workout routine.
     *
     * @param array<string, mixed> $data
     */
    public function updateWorkout(User $actor, Workout $workout, array $data): Workout;

    /**
     * Delete a workout routine.
     */
    public function deleteWorkout(User $actor, Workout $workout): bool;

    /**
     * Resolve the active workout routine for today for a member.
     *
     * @return array<string, mixed>
     */
    public function getTodayRoutine(User $actor, User $member, ?Gym $gym = null, string $preferredPreset = 'ppl'): array;

    /**
     * Log an exercise set, calculate volume, and update athlete activity streaks.
     *
     * @return array<string, mixed>
     */
    public function logSet(User $actor, User $athlete, int $workoutExerciseId, float $weightKg, int $reps, ?int $restSeconds = 60, ?int $gymId = null): array;

    /**
     * Retrieve turnkey system workout preset summaries.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getPresetSummaries(): array;

    /**
     * Check if an actor is authorized to access a given workout routine.
     */
    public function canAccessWorkout(User $actor, Workout $workout): bool;
}
