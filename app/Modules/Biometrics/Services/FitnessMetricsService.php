<?php

namespace App\Modules\Biometrics\Services;

use Carbon\Carbon;

class FitnessMetricsService
{
    public const KG_TO_LB = 2.20462262;

    public const CM_TO_INCH = 0.393700787;

    /**
     * Normalize descriptive activity labels or slugs into canonical TDEE multiplier keys.
     */
    public function normalizeActivityLevel(?string $activityLevel): string
    {
        $raw = strtolower(trim((string) $activityLevel));
        if ($raw === '') {
            return 'moderate';
        }

        return match (true) {
            str_contains($raw, 'sedentary') => 'sedentary',
            str_contains($raw, 'light') => 'light',
            str_contains($raw, 'extreme'), str_contains($raw, 'very_active'), str_contains($raw, 'athlete') => 'very_active',
            str_contains($raw, 'very active'), $raw === 'active' => 'active',
            str_contains($raw, 'moderate') => 'moderate',
            default => 'moderate',
        };
    }

    /**
     * Resolve age in years from a date-of-birth string with safe physiological bounds.
     */
    public function resolveAgeFromBirthdate(?string $dateOfBirth, int $fallback = 26): int
    {
        if (! $dateOfBirth) {
            return $fallback;
        }

        try {
            $years = Carbon::parse($dateOfBirth)->age;

            return max(14, min(100, $years));
        } catch (\Throwable) {
            return $fallback;
        }
    }

    /**
     * Parse a measurement string (e.g. "178 cm", "70 in", "75.5 kg", "165 lbs") into metric kg or cm.
     */
    public function parseNumericMeasurement(mixed $value, string $targetUnit = 'cm'): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_numeric($value)) {
            $num = (float) $value;

            return $num > 0 ? round($num, 2) : null;
        }

        $raw = strtolower(trim((string) $value));
        if (! preg_match('/(\d+(?:\.\d+)?)/', $raw, $matches)) {
            return null;
        }

        $num = (float) $matches[1];
        if ($num <= 0) {
            return null;
        }

        if ($targetUnit === 'kg' && (str_contains($raw, 'lb') || str_contains($raw, 'pound'))) {
            return round($num / self::KG_TO_LB, 2);
        }

        if ($targetUnit === 'cm' && (str_contains($raw, 'in') || str_contains($raw, '"'))) {
            return round($num / self::CM_TO_INCH, 2);
        }

        return round($num, 2);
    }

    /**
     * Calculate Basal Metabolic Rate (BMR) via the Mifflin-St Jeor equation.
     */
    public function calculateBmr(float $weightKg, float $heightCm, int $age, string $gender = 'male'): float
    {
        $weightKg = max(30.0, $weightKg);
        $heightCm = max(100.0, $heightCm);
        $age = max(14, min(100, $age));

        if (strtolower(trim($gender)) === 'female') {
            return round((10 * $weightKg) + (6.25 * $heightCm) - (5 * $age) - 161, 2);
        }

        return round((10 * $weightKg) + (6.25 * $heightCm) - (5 * $age) + 5, 2);
    }

    /**
     * Calculate Total Daily Energy Expenditure (TDEE).
     */
    public function calculateTdee(float $bmr, string $activityLevel = 'moderate'): float
    {
        $multipliers = [
            'sedentary' => 1.20,
            'light' => 1.375,
            'moderate' => 1.55,
            'active' => 1.725,
            'very_active' => 1.90,
        ];

        $normalized = $this->normalizeActivityLevel($activityLevel);
        $mult = $multipliers[$normalized] ?? 1.55;

        return round($bmr * $mult, 0);
    }

    /**
     * Adjust TDEE calorie budget according to the member's stated fitness goal.
     */
    public function calculateGoalCalories(float $tdee, ?string $goal = 'muscle_gain'): float
    {
        $raw = strtolower(trim((string) $goal));

        $delta = match (true) {
            str_contains($raw, 'fat'), str_contains($raw, 'loss'), str_contains($raw, 'lean'), str_contains($raw, 'cut') => -400,
            str_contains($raw, 'muscle'), str_contains($raw, 'hypertrophy'), str_contains($raw, 'bulk') => 250,
            str_contains($raw, 'strength'), str_contains($raw, 'power') => 200,
            default => 0,
        };

        return max(1200, round($tdee + $delta, 0));
    }

    /**
     * Calculate Macronutrient distribution based on daily calorie target and fitness goal.
     */
    public function calculateMacros(float $dailyCalories, float $weightKg, string $goal = 'muscle_gain'): array
    {
        $weightKg = max(30.0, $weightKg);
        $dailyCalories = max(1000.0, $dailyCalories);

        $proteinGrams = round($weightKg * 2.2, 0);
        $proteinCalories = $proteinGrams * 4;

        $fatCalories = $dailyCalories * 0.25;
        $fatGrams = round($fatCalories / 9, 0);

        $carbCalories = max(0, $dailyCalories - ($proteinCalories + $fatCalories));
        $carbGrams = round($carbCalories / 4, 0);

        return [
            'calories' => (int) $dailyCalories,
            'proteinGrams' => (int) $proteinGrams,
            'fatGrams' => (int) $fatGrams,
            'carbGrams' => (int) $carbGrams,
            'proteinPct' => (int) round(($proteinCalories / $dailyCalories) * 100),
            'fatPct' => (int) round(($fatCalories / $dailyCalories) * 100),
            'carbPct' => (int) round(($carbCalories / $dailyCalories) * 100),
        ];
    }

    /**
     * Calculate Body Mass Index (BMI).
     */
    public function calculateBmi(float $weightKg, float $heightCm): array
    {
        $heightMeters = max(1.0, $heightCm / 100);
        $bmi = round($weightKg / ($heightMeters * $heightMeters), 1);

        $category = match (true) {
            $bmi < 18.5 => 'Underweight',
            $bmi < 25.0 => 'Normal / Athletic',
            $bmi < 30.0 => 'Overweight',
            default => 'Obese',
        };

        return [
            'bmi' => $bmi,
            'category' => $category,
        ];
    }

    /**
     * Calculate Waist-to-Height Ratio (WHtR) - Golden standard for visceral fat indicator.
     */
    public function calculateWhtr(float $waistCm, float $heightCm): array
    {
        $ratio = round($waistCm / max(1.0, $heightCm), 2);

        $evaluation = match (true) {
            $ratio < 0.40 => 'Extremely Slim',
            $ratio <= 0.49 => 'Healthy / Athletic',
            $ratio <= 0.59 => 'Increased Risk',
            default => 'High Health Risk',
        };

        return [
            'whtr' => $ratio,
            'evaluation' => $evaluation,
        ];
    }

    /**
     * Convert kg to lbs.
     */
    public function kgToLb(float $kg): float
    {
        return round($kg * self::KG_TO_LB, 1);
    }

    /**
     * Convert cm to inches.
     */
    public function cmToInch(float $cm): float
    {
        return round($cm * self::CM_TO_INCH, 1);
    }
}
