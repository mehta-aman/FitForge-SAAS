export type GenderOption = 'male' | 'female' | 'other';
export type UnitPreference = 'metric' | 'imperial';

export interface FitnessGoalOption {
    value: string;
    label: string;
    subtitle: string;
    calorieBadge: string;
    deltaKcal: number;
}

export interface ActivityLevelOption {
    value: string;
    slug: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
    label: string;
    subtitle: string;
    multiplier: number;
    badge: string;
}

export const FITNESS_GOAL_OPTIONS: FitnessGoalOption[] = [
    {
        value: 'Muscle Gain (Hypertrophy Split)',
        label: 'Muscle Gain',
        subtitle: 'Hypertrophy split & lean surplus',
        calorieBadge: '+250 kcal surplus',
        deltaKcal: 250,
    },
    {
        value: 'Fat Loss / Leaning',
        label: 'Fat Loss & Cut',
        subtitle: 'Calorie deficit preserving lean mass',
        calorieBadge: '-400 kcal deficit',
        deltaKcal: -400,
    },
    {
        value: 'Strength & Powerlifting',
        label: 'Strength & Power',
        subtitle: 'Maximal output & neural recovery',
        calorieBadge: '+200 kcal fuel',
        deltaKcal: 200,
    },
    {
        value: 'Endurance & Conditioning',
        label: 'Endurance & Cardio',
        subtitle: 'Aerobic work capacity & stamina',
        calorieBadge: 'Maintenance',
        deltaKcal: 0,
    },
    {
        value: 'General Health & Mobility',
        label: 'Health & Mobility',
        subtitle: 'Daily energy, joints & longevity',
        calorieBadge: 'Maintenance',
        deltaKcal: 0,
    },
    {
        value: 'Athletic Performance',
        label: 'Athletic Speed',
        subtitle: 'Explosive power & sport agility',
        calorieBadge: 'Balanced fuel',
        deltaKcal: 0,
    },
];

export const ACTIVITY_LEVEL_OPTIONS: ActivityLevelOption[] = [
    {
        value: 'Sedentary',
        slug: 'sedentary',
        label: 'Sedentary',
        subtitle: 'Desk work, minimal structured movement',
        multiplier: 1.2,
        badge: '1.20x BMR',
    },
    {
        value: 'Lightly Active (1-2 days)',
        slug: 'light',
        label: 'Lightly Active',
        subtitle: '1–2 training sessions per week',
        multiplier: 1.375,
        badge: '1.38x BMR',
    },
    {
        value: 'Moderately Active (3-5 days)',
        slug: 'moderate',
        label: 'Moderately Active',
        subtitle: '3–5 structured workouts per week',
        multiplier: 1.55,
        badge: '1.55x BMR',
    },
    {
        value: 'Very Active (6-7 training days)',
        slug: 'active',
        label: 'Very Active',
        subtitle: '6–7 intense training days weekly',
        multiplier: 1.725,
        badge: '1.73x BMR',
    },
    {
        value: 'Extremely Active / Athlete',
        slug: 'very_active',
        label: 'Athlete / Pro',
        subtitle: 'Double sessions or heavy physical labor',
        multiplier: 1.9,
        badge: '1.90x BMR',
    },
];

export const KG_TO_LB = 2.20462262;
export const CM_TO_INCH = 0.393700787;

export function kgToLb(kg: number): number {
    return Math.round(kg * KG_TO_LB * 10) / 10;
}

export function lbToKg(lb: number): number {
    return Math.round((lb / KG_TO_LB) * 10) / 10;
}

export function cmToInch(cm: number): number {
    return Math.round(cm * CM_TO_INCH * 10) / 10;
}

export function inchToCm(inch: number): number {
    return Math.round((inch / CM_TO_INCH) * 10) / 10;
}

export function resolveAgeFromBirthdate(
    birthdate?: string | null,
    fallback = 26,
): number {
    if (!birthdate) return fallback;
    const parsed = new Date(birthdate);
    if (Number.isNaN(parsed.getTime())) return fallback;

    const today = new Date();
    let age = today.getFullYear() - parsed.getFullYear();
    const monthDiff = today.getMonth() - parsed.getMonth();
    if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < parsed.getDate())
    ) {
        age--;
    }

    return Math.max(14, Math.min(100, age));
}

export function getActivityMultiplier(activityLevel?: string | null): number {
    const raw = (activityLevel || '').trim().toLowerCase();
    if (!raw) return 1.55;

    const exact = ACTIVITY_LEVEL_OPTIONS.find(
        (opt) => opt.value.toLowerCase() === raw || opt.slug === raw,
    );
    if (exact) return exact.multiplier;

    if (raw.includes('sedentary')) return 1.2;
    if (raw.includes('light')) return 1.375;
    if (
        raw.includes('extreme') ||
        raw.includes('very_active') ||
        raw.includes('athlete')
    ) {
        return 1.9;
    }
    if (raw.includes('very active') || raw === 'active') return 1.725;
    return 1.55;
}

export function getGoalCalorieDelta(goal?: string | null): number {
    const raw = (goal || '').trim().toLowerCase();
    if (!raw) return 250;

    if (
        raw.includes('fat') ||
        raw.includes('loss') ||
        raw.includes('lean') ||
        raw.includes('cut')
    ) {
        return -400;
    }
    if (
        raw.includes('muscle') ||
        raw.includes('hypertrophy') ||
        raw.includes('bulk')
    ) {
        return 250;
    }
    if (raw.includes('strength') || raw.includes('power')) {
        return 200;
    }
    return 0;
}

export interface LiveMetabolicSummary {
    age: number;
    bmr: number;
    tdee: number;
    targetCalories: number;
    proteinGrams: number;
    fatGrams: number;
    carbGrams: number;
    proteinPct: number;
    fatPct: number;
    carbPct: number;
    bmi: number;
    bmiCategory: string;
    whtr: number | null;
    whtrEvaluation: string | null;
}

/**
 * Compute real-time BMR, TDEE, Target Daily Calories, Macros, BMI, and WHtR
 * using the exact formulas in App\Modules\Biometrics\Services\FitnessMetricsService.
 */
export function calculateLiveMetabolicSummary(params: {
    weightKg?: number | string | null;
    heightCm?: number | string | null;
    birthdate?: string | null;
    gender?: string | null;
    activityLevel?: string | null;
    fitnessGoal?: string | null;
    waistCm?: number | string | null;
}): LiveMetabolicSummary {
    const rawWeight = Number(params.weightKg);
    const rawHeight = Number(params.heightCm);
    const weightKg = Math.max(
        30,
        Number.isFinite(rawWeight) && rawWeight > 0 ? rawWeight : 74,
    );
    const heightCm = Math.max(
        100,
        Number.isFinite(rawHeight) && rawHeight > 0 ? rawHeight : 175,
    );
    const age = resolveAgeFromBirthdate(params.birthdate, 26);
    const isFemale = (params.gender || '').trim().toLowerCase() === 'female';

    const bmr = Math.round(
        10 * weightKg + 6.25 * heightCm - 5 * age + (isFemale ? -161 : 5),
    );
    const tdee = Math.round(bmr * getActivityMultiplier(params.activityLevel));
    const targetCalories = Math.max(
        1200,
        Math.round(tdee + getGoalCalorieDelta(params.fitnessGoal)),
    );

    const proteinGrams = Math.round(weightKg * 2.2);
    const proteinCalories = proteinGrams * 4;
    const fatCalories = targetCalories * 0.25;
    const fatGrams = Math.round(fatCalories / 9);
    const carbCalories = Math.max(
        0,
        targetCalories - (proteinCalories + fatCalories),
    );
    const carbGrams = Math.round(carbCalories / 4);

    const heightM = Math.max(1, heightCm / 100);
    const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
    const bmiCategory =
        bmi < 18.5
            ? 'Underweight'
            : bmi < 25
              ? 'Normal / Athletic'
              : bmi < 30
                ? 'Overweight'
                : 'Obese';

    const rawWaist = Number(params.waistCm);
    let whtr: number | null = null;
    let whtrEvaluation: string | null = null;
    if (Number.isFinite(rawWaist) && rawWaist > 35) {
        whtr = Math.round((rawWaist / heightCm) * 100) / 100;
        whtrEvaluation =
            whtr < 0.4
                ? 'Extremely Slim'
                : whtr <= 0.49
                  ? 'Healthy / Athletic'
                  : whtr <= 0.59
                    ? 'Increased Risk'
                    : 'High Health Risk';
    }

    return {
        age,
        bmr,
        tdee,
        targetCalories,
        proteinGrams,
        fatGrams,
        carbGrams,
        proteinPct: Math.round((proteinCalories / targetCalories) * 100),
        fatPct: Math.round((fatCalories / targetCalories) * 100),
        carbPct: Math.round((carbCalories / targetCalories) * 100),
        bmi,
        bmiCategory,
        whtr,
        whtrEvaluation,
    };
}
