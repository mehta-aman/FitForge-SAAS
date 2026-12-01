<?php

namespace App\Modules\Biometrics\Services;

class FitnessMetricsService
{
    const KG_TO_LB = 2.20462262;
    const CM_TO_INCH = 0.393700787;

    /**
     * Calculate Basal Metabolic Rate (BMR) via the Mifflin–St Jeor equation.
     */
    public function calculateBmr(float $weightKg, float $heightCm, int $age, string $gender = 'male'): float
    {
        $weightKg = max(30.0, $weightKg);
        $heightCm = max(100.0, $heightCm);
        $age = max(14, min(100, $age));

        if (strtolower($gender) === 'female') {
            // Female: 10 * weight + 6.25 * height - 5 * age - 161
            return round((10 * $weightKg) + (6.25 * $heightCm) - (5 * $age) - 161, 2);
        }

        // Male (default): 10 * weight + 6.25 * height - 5 * age + 5
        return round((10 * $weightKg) + (6.25 * $heightCm) - (5 * $age) + 5, 2);
    }

    /**
     * Calculate Total Daily Energy Expenditure (TDEE).
     */
    public function calculateTdee(float $bmr, string $activityLevel = 'moderate'): float
    {
        $multipliers = [
            'sedentary' => 1.20,      // Little/no exercise
            'light' => 1.375,         // 1-3 days/week
            'moderate' => 1.55,       // 3-5 days/week
            'active' => 1.725,        // 6-7 days/week
            'very_active' => 1.90,    // Athlete / physical job
        ];

        $mult = $multipliers[strtolower($activityLevel)] ?? 1.55;
        return round($bmr * $mult, 0);
    }

    /**
     * Calculate Macronutrient distribution based on daily calorie target and fitness goal.
     */
    public function calculateMacros(float $dailyCalories, float $weightKg, string $goal = 'muscle_gain'): array
    {
        $weightKg = max(30.0, $weightKg);

        // Protein: 2.0g to 2.2g per kg
        $proteinGrams = round($weightKg * 2.2, 0);
        $proteinCalories = $proteinGrams * 4;

        // Fat: 25% of total calories
        $fatCalories = $dailyCalories * 0.25;
        $fatGrams = round($fatCalories / 9, 0);

        // Carbs: Remainder of calories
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
