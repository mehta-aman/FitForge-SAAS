<?php

namespace App\Modules\Biometrics\Services;

use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Modules\Biometrics\Contracts\BiometricsServiceInterface;
use App\Modules\Biometrics\Exceptions\BiometricsDomainException;
use App\Modules\Biometrics\Exceptions\UnauthorizedBiometricsAccessException;
use App\Modules\Biometrics\Policies\BiometricsPolicy;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class BiometricsService implements BiometricsServiceInterface
{
    public function __construct(
        protected FitnessMetricsService $metricsService,
        protected BiometricsPolicy $policy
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

        throw new BiometricsDomainException('Tenant context is required for biometrics operations.', 400);
    }

    /**
     * Check if a member belongs to a facility.
     */
    protected function memberBelongsToGym(User $member, int $gymId): bool
    {
        return ((int) $member->gym_id === $gymId)
            || ((int) $member->memberProfile?->gym_id === $gymId)
            || MemberProfile::withoutTenant()->where('user_id', $member->id)->where('gym_id', $gymId)->exists()
            || $member->gyms()->where('gyms.id', $gymId)->exists()
            || DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $member->id)->exists();
    }

    /**
     * Retrieve measurement ledger history for an athlete.
     */
    public function getMemberMeasurements(User $actor, User $member, ?int $gymId = null): Collection
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        if (!$this->memberBelongsToGym($member, $resolvedGymId)) {
            throw new UnauthorizedBiometricsAccessException('Access denied: Athlete does not belong to this facility.');
        }

        if (!$this->canAccessBiometrics($actor, $member, $resolvedGymId)) {
            throw new UnauthorizedBiometricsAccessException('Access denied: You are not authorized to view biometric records for this athlete.');
        }

        return Measurement::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $member->id)
            ->orderByDesc('recorded_date')
            ->orderByDesc('id')
            ->get();
    }

    /**
     * Retrieve the most recent measurement for an athlete.
     */
    public function getLatestMeasurement(User $actor, User $member, ?int $gymId = null): ?Measurement
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        if (!$this->memberBelongsToGym($member, $resolvedGymId)) {
            throw new UnauthorizedBiometricsAccessException('Access denied: Athlete does not belong to this facility.');
        }

        if (!$this->canAccessBiometrics($actor, $member, $resolvedGymId)) {
            throw new UnauthorizedBiometricsAccessException('Access denied: You are not authorized to view biometric records for this athlete.');
        }

        return Measurement::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $member->id)
            ->latest('recorded_date')
            ->first();
    }

    /**
     * Record a new body measurement entry for an athlete.
     */
    public function recordMeasurement(User $actor, User $member, array $data, ?int $gymId = null): Measurement
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        if (!$this->memberBelongsToGym($member, $resolvedGymId)) {
            throw new UnauthorizedBiometricsAccessException('Access denied: Target athlete does not belong to this facility.');
        }

        if (!$this->policy->create($actor, $member, $resolvedGymId)) {
            throw new UnauthorizedBiometricsAccessException('Access denied: You are not authorized to record measurements for this athlete.');
        }

        $measurement = Measurement::withoutTenant()->create([
            'gym_id' => $resolvedGymId,
            'user_id' => $member->id,
            'recorded_by_user_id' => $actor->id,
            'weight_kg' => $data['weight_kg'],
            'height_cm' => $data['height_cm'] ?? null,
            'body_fat_percentage' => $data['body_fat_percentage'] ?? null,
            'chest_cm' => $data['chest_cm'] ?? null,
            'waist_cm' => $data['waist_cm'] ?? null,
            'hips_cm' => $data['hips_cm'] ?? null,
            'arms_cm' => $data['arms_cm'] ?? null,
            'thighs_cm' => $data['thighs_cm'] ?? null,
            'recorded_date' => $data['recorded_date'] ?? now()->toDateString(),
            'notes' => $data['notes'] ?? null,
        ]);

        // Keep MemberProfile height/weight aligned if present
        $profile = MemberProfile::withoutTenant()->where('user_id', $member->id)->first();
        if ($profile) {
            $profile->update([
                'weight' => $data['weight_kg'] . ' kg',
                'height' => !empty($data['height_cm']) ? ($data['height_cm'] . ' cm') : $profile->height,
            ]);
        }

        PlatformAuditService::log(
            action: 'biometrics.measurement_recorded',
            gymId: $resolvedGymId,
            entity: $measurement,
            reason: "Measurement recorded for {$member->name} by {$actor->name}",
            request: request()
        );

        return $measurement;
    }

    /**
     * Delete an existing body measurement entry.
     */
    public function deleteMeasurement(User $actor, Measurement $measurement): bool
    {
        if (!$this->policy->delete($actor, $measurement)) {
            throw new UnauthorizedBiometricsAccessException('Access denied: You are not authorized to delete this measurement.');
        }

        PlatformAuditService::log(
            action: 'biometrics.measurement_deleted',
            gymId: (int) $measurement->gym_id,
            entity: $measurement,
            reason: "Measurement ID {$measurement->id} deleted by {$actor->name}",
            request: request()
        );

        return (bool) $measurement->delete();
    }

    /**
     * Calculate Basal Metabolic Rate (BMR) via Mifflin-St Jeor formula.
     */
    public function calculateBmr(float $weightKg, float $heightCm, int $age, string $gender = 'male'): float
    {
        return $this->metricsService->calculateBmr($weightKg, $heightCm, $age, $gender);
    }

    /**
     * Calculate Total Daily Energy Expenditure (TDEE).
     */
    public function calculateTdee(float $bmr, string $activityLevel = 'moderate'): float
    {
        return $this->metricsService->calculateTdee($bmr, $activityLevel);
    }

    /**
     * Calculate Macronutrient distribution.
     */
    public function calculateMacros(float $dailyCalories, float $weightKg, string $goal = 'muscle_gain'): array
    {
        return $this->metricsService->calculateMacros($dailyCalories, $weightKg, $goal);
    }

    /**
     * Calculate Body Mass Index (BMI).
     */
    public function calculateBmi(float $weightKg, float $heightCm): array
    {
        return $this->metricsService->calculateBmi($weightKg, $heightCm);
    }

    /**
     * Calculate Waist-to-Height Ratio (WHtR).
     */
    public function calculateWhtr(float $waistCm, float $heightCm): array
    {
        return $this->metricsService->calculateWhtr($waistCm, $heightCm);
    }

    /**
     * Check if an actor is authorized to access an athlete's biometric records.
     */
    public function canAccessBiometrics(User $actor, User $member, ?int $gymId = null): bool
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        if (!$this->memberBelongsToGym($member, $resolvedGymId)) {
            return false;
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

        return $isSelf || $isOwnerOrManager || $isAssignedTrainer;
    }
}
