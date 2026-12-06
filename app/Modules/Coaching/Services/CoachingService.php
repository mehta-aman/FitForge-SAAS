<?php

namespace App\Modules\Coaching\Services;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Streak;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Modules\Biometrics\Contracts\BiometricsServiceInterface;
use App\Modules\Biometrics\Services\FitnessMetricsService;
use App\Modules\Coaching\Contracts\CoachingServiceInterface;
use App\Modules\Coaching\Exceptions\CoachingDomainException;
use App\Modules\Coaching\Exceptions\UnauthorizedCoachingAccessException;
use App\Modules\Coaching\Policies\CoachingPolicy;
use App\Modules\Fitness\Contracts\FitnessServiceInterface;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class CoachingService implements CoachingServiceInterface
{
    public function __construct(
        protected FitnessServiceInterface $fitnessService,
        protected BiometricsServiceInterface $biometricsService,
        protected CoachingPolicy $policy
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

        throw new CoachingDomainException('Tenant context is required for coaching operations.', 400);
    }

    /**
     * Check if a member belongs to a facility.
     */
    protected function userBelongsToGym(User $user, int $gymId): bool
    {
        return ((int) $user->gym_id === $gymId)
            || $user->gyms()->where('gyms.id', $gymId)->exists()
            || DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->exists();
    }

    /**
     * Retrieve members assigned to a specific trainer.
     */
    public function getAssignedMembers(User $trainer, ?int $gymId = null): Collection
    {
        $resolvedGymId = $this->resolveGymId($gymId, $trainer);

        $assignments = TrainerMemberAssignment::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('trainer_id', $trainer->id)
            ->with(['member.memberProfile'])
            ->get();

        return $assignments->pluck('member')->filter()->values();
    }

    /**
     * Retrieve trainers assigned to a specific member.
     */
    public function getAssignedTrainers(User $member, ?int $gymId = null): Collection
    {
        $resolvedGymId = $this->resolveGymId($gymId, $member);

        $assignments = TrainerMemberAssignment::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('member_id', $member->id)
            ->with(['trainer.employeeProfile'])
            ->get();

        return $assignments->pluck('trainer')->filter()->values();
    }

    /**
     * Check if a trainer is explicitly assigned to a member.
     */
    public function isTrainerAssignedToMember(int|string $trainerId, int|string $memberId, ?int $gymId = null): bool
    {
        $query = TrainerMemberAssignment::withoutTenant()
            ->where('trainer_id', (int) $trainerId)
            ->where('member_id', (int) $memberId);

        if ($gymId) {
            $query->where('gym_id', (int) $gymId);
        }

        return $query->exists();
    }

    /**
     * Assign a trainer to a member (authorized facility managers/owners only).
     */
    public function assignTrainer(User $actor, User $trainer, User $member, ?int $gymId = null): TrainerMemberAssignment
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        // 1. Authorization check
        if (! $this->policy->manageAssignments($actor, $resolvedGymId)) {
            throw new UnauthorizedCoachingAccessException('Unauthorized: Only facility owners and managers can assign trainers.');
        }

        // 2. Self-assignment prevention
        if ((int) $actor->id === (int) $trainer->id && ! $actor->isSuperAdmin()) {
            $gym = Gym::find($resolvedGymId);
            if (! $gym || (int) $gym->owner_id !== (int) $actor->id) {
                $actorMembership = DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->first();
                $actorRole = $actorMembership?->role ?? $actor->role;
                if (in_array($actorRole, ['trainer', 'coach', 'fitness_coach'], true)) {
                    throw new UnauthorizedCoachingAccessException('Unauthorized: Trainers cannot self-assign members.');
                }
            }
        }

        // 3. Verify member belongs to facility (Cross-gym member rejection)
        if (! $this->userBelongsToGym($member, $resolvedGymId)) {
            throw new UnauthorizedCoachingAccessException('Access denied: Target member does not belong to this facility.');
        }

        // 4. Verify trainer belongs to facility (Cross-gym trainer rejection)
        if (! $this->userBelongsToGym($trainer, $resolvedGymId)) {
            throw new UnauthorizedCoachingAccessException('Access denied: Target trainer does not belong to this facility.');
        }

        // 5. Update or Create Assignment
        $assignment = TrainerMemberAssignment::withoutTenant()->updateOrCreate(
            [
                'gym_id' => $resolvedGymId,
                'member_id' => $member->id,
            ],
            [
                'trainer_id' => $trainer->id,
                'assigned_by_user_id' => $actor->id,
            ]
        );

        PlatformAuditService::log(
            action: 'coaching.trainer_assigned',
            gymId: $resolvedGymId,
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
    public function removeTrainerAssignment(User $actor, User $member, ?int $gymId = null): bool
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        if (! $this->policy->manageAssignments($actor, $resolvedGymId)) {
            throw new UnauthorizedCoachingAccessException('Unauthorized: Only facility owners and managers can remove trainer assignments.');
        }

        $deleted = TrainerMemberAssignment::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('member_id', $member->id)
            ->delete();

        PlatformAuditService::log(
            action: 'coaching.trainer_unassigned',
            gymId: $resolvedGymId,
            reason: "Trainer assignment revoked for member {$member->name} by {$actor->name}",
            request: request()
        );

        return $deleted > 0;
    }

    /**
     * Retrieve coaching summary, notes, and progression for an athlete.
     */
    public function getCoachingSummary(User $actor, User $member, ?int $gymId = null): array
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        if (! $this->canAccessCoaching($actor, $member, $resolvedGymId)) {
            throw new UnauthorizedCoachingAccessException('Access denied: You are not authorized to view coaching records for this athlete.');
        }

        $assignedTrainers = $this->getAssignedTrainers($member, $resolvedGymId);
        $latestMeasurement = $this->biometricsService->getLatestMeasurement($actor, $member, $resolvedGymId);
        $workouts = $this->fitnessService->getMemberWorkouts($actor, $member, $resolvedGymId);

        $streak = Streak::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $member->id)
            ->first();

        return [
            'member' => [
                'id' => $member->id,
                'name' => $member->name,
            ],
            'assigned_trainers' => $assignedTrainers->map(fn ($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'specialization' => $t->employeeProfile?->specialization ?? 'General Fitness',
            ]),
            'workout_routines_count' => $workouts->count(),
            'current_streak' => $streak?->current_streak ?? 0,
            'longest_streak' => $streak?->longest_streak ?? 0,
            'latest_measurement' => $latestMeasurement ? [
                'weight_kg' => (float) $latestMeasurement->weight_kg,
                'height_cm' => (float) ($latestMeasurement->height_cm ?? 0),
                'body_fat_percentage' => (float) ($latestMeasurement->body_fat_percentage ?? 0),
                'recorded_date' => $latestMeasurement->recorded_date,
            ] : null,
        ];
    }

    /**
     * Build a sanitized, least-privilege context array for AI coaching services.
     * Guaranteed to exclude passwords, 2FA tokens, financial/payment data, and other members' information.
     */
    public function buildAiCoachingContext(User $actor, User $member, ?int $gymId = null): array
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        // 1. Strict Authorization check
        if (! $this->policy->accessAiCoaching($actor, $member, $resolvedGymId)) {
            throw new UnauthorizedCoachingAccessException('Access denied: You are not authorized to request AI coaching context for this member.');
        }

        // 2. Fetch member public profile (strictly excluding credentials and sensitive auth details)
        $profile = MemberProfile::withoutTenant()->where('user_id', $member->id)->first();
        $safeAthleteData = [
            'id' => $member->id,
            'name' => $member->name,
            'member_code' => $profile?->member_code ?? ('FF-'.str_pad((string) $member->id, 5, '0', STR_PAD_LEFT)),
            'fitness_goal' => $profile?->fitness_goals ?? 'General Fitness & Health',
            'experience_level' => $profile?->experience_level ?? 'Intermediate',
        ];

        // 3. Biometric indicators (via BiometricsServiceInterface)
        $latestMeasurement = $this->biometricsService->getLatestMeasurement($actor, $member, $resolvedGymId);
        $metricsHelper = app(FitnessMetricsService::class);
        $weightKg = (float) ($latestMeasurement?->weight_kg ?? $metricsHelper->parseNumericMeasurement($profile?->weight, 'kg') ?? 75.0);
        $heightCm = (float) ($latestMeasurement?->height_cm ?? $metricsHelper->parseNumericMeasurement($profile?->height, 'cm') ?? 175.0);
        $age = $metricsHelper->resolveAgeFromBirthdate($profile?->date_of_birth?->format('Y-m-d') ?? ($member->birthdate ? (string) $member->birthdate : null), 28);
        $gender = $profile?->gender ?? ($member->gender ? strtolower((string) $member->gender) : 'male');
        $activityLevel = $profile?->activity_level ?? 'moderate';
        $goal = $profile?->fitness_goals ?? 'muscle_gain';

        $bmiInfo = $this->biometricsService->calculateBmi($weightKg, $heightCm);
        $bmr = $this->biometricsService->calculateBmr($weightKg, $heightCm, $age, $gender);
        $tdee = $this->biometricsService->calculateTdee($bmr, $activityLevel);
        $targetCalories = $metricsHelper->calculateGoalCalories($tdee, $goal);
        $macros = $this->biometricsService->calculateMacros($targetCalories, $weightKg, $goal);

        $biometricsContext = [
            'weight_kg' => $weightKg,
            'height_cm' => $heightCm,
            'bmi' => $bmiInfo['bmi'],
            'bmi_category' => $bmiInfo['category'],
            'bmr_calories' => $bmr,
            'tdee_calories' => $tdee,
            'target_macros' => $macros,
        ];

        // 4. Workout routine summary
        $gym = Gym::find($resolvedGymId);
        $todayRoutine = $this->fitnessService->getTodayRoutine($actor, $member, $gym);

        $workoutContext = [
            'day_of_week' => $todayRoutine['dayOfWeek'] ?? 'Today',
            'is_rest_day' => $todayRoutine['isRestDay'] ?? false,
            'active_workout_name' => $todayRoutine['workout']?->name ?? 'Default Routine',
            'exercises_count' => count($todayRoutine['exercises'] ?? []),
        ];

        // 5. Activity consistency
        $streak = Streak::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $member->id)
            ->first();

        $consistencyContext = [
            'current_streak_days' => $streak?->current_streak ?? 0,
            'longest_streak_days' => $streak?->longest_streak ?? 0,
        ];

        // Explicit Security Assurance: No passwords, no 2FA secrets, no payments, no credit cards, no saas records
        return [
            'facility_id' => $resolvedGymId,
            'athlete' => $safeAthleteData,
            'biometrics' => $biometricsContext,
            'workout' => $workoutContext,
            'consistency' => $consistencyContext,
            'sanitization_verified' => true,
        ];
    }

    /**
     * Verify whether an actor is authorized to access coaching services for a member.
     */
    public function canAccessCoaching(User $actor, User $member, ?int $gymId = null): bool
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        return $this->policy->view($actor, $member, $resolvedGymId);
    }
}
