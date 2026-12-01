<?php

namespace App\Modules\Biometrics\Contracts;

use App\Models\Measurement;
use App\Models\User;
use Illuminate\Support\Collection;

interface BiometricsServiceInterface
{
    /**
     * Retrieve measurement ledger history for an athlete.
     */
    public function getMemberMeasurements(User $actor, User $member, ?int $gymId = null): Collection;

    /**
     * Retrieve the most recent measurement for an athlete.
     */
    public function getLatestMeasurement(User $actor, User $member, ?int $gymId = null): ?Measurement;

    /**
     * Record a new body measurement entry for an athlete.
     *
     * @param array<string, mixed> $data
     */
    public function recordMeasurement(User $actor, User $member, array $data, ?int $gymId = null): Measurement;

    /**
     * Delete an existing body measurement entry.
     */
    public function deleteMeasurement(User $actor, Measurement $measurement): bool;

    /**
     * Calculate Basal Metabolic Rate (BMR) via Mifflin-St Jeor formula.
     */
    public function calculateBmr(float $weightKg, float $heightCm, int $age, string $gender = 'male'): float;

    /**
     * Calculate Total Daily Energy Expenditure (TDEE).
     */
    public function calculateTdee(float $bmr, string $activityLevel = 'moderate'): float;

    /**
     * Calculate Macronutrient distribution.
     *
     * @return array<string, mixed>
     */
    public function calculateMacros(float $dailyCalories, float $weightKg, string $goal = 'muscle_gain'): array;

    /**
     * Calculate Body Mass Index (BMI).
     *
     * @return array<string, mixed>
     */
    public function calculateBmi(float $weightKg, float $heightCm): array;

    /**
     * Calculate Waist-to-Height Ratio (WHtR).
     *
     * @return array<string, mixed>
     */
    public function calculateWhtr(float $waistCm, float $heightCm): array;

    /**
     * Check if an actor is authorized to access an athlete's biometric records.
     */
    public function canAccessBiometrics(User $actor, User $member, ?int $gymId = null): bool;
}
