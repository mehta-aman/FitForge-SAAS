<?php

namespace App\Services;

use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\User;
use App\Modules\Biometrics\Services\FitnessMetricsService;
use Carbon\Carbon;
use Illuminate\Support\Str;

/**
 * Shared coordinator for member onboarding biometrics, profile completeness,
 * and baseline Measurement persistence across Fortify, Public Portal, and Staff registration.
 */
class MemberOnboardingService
{
    public function __construct(
        protected FitnessMetricsService $metricsService,
    ) {}

    /**
     * Shared nullable validation rules accepted across all member registration endpoints.
     *
     * @return array<string, array<int, string>|string>
     */
    public static function validationRules(): array
    {
        return [
            'phone' => ['nullable', 'string', 'max:30'],
            'gender' => ['nullable', 'string', 'max:20'],
            'birthdate' => ['nullable', 'date'],
            'date_of_birth' => ['nullable', 'date'],
            'unit_preference' => ['nullable', 'string', 'max:30'],
            'height' => ['nullable', 'string', 'max:20'],
            'weight' => ['nullable', 'string', 'max:20'],
            'height_cm' => ['nullable', 'numeric', 'min:90', 'max:260'],
            'weight_kg' => ['nullable', 'numeric', 'min:25', 'max:350'],
            'target_weight' => ['nullable', 'max:30'],
            'target_date' => ['nullable', 'date'],
            'fitness_goals' => ['nullable', 'string', 'max:1000'],
            'activity_level' => ['nullable', 'string', 'max:100'],
            'body_fat_percentage' => ['nullable', 'numeric', 'min:3', 'max:70'],
            'chest_cm' => ['nullable', 'numeric', 'min:40', 'max:220'],
            'waist_cm' => ['nullable', 'numeric', 'min:35', 'max:220'],
            'hips_cm' => ['nullable', 'numeric', 'min:40', 'max:220'],
            'arms_cm' => ['nullable', 'numeric', 'min:15', 'max:90'],
            'thighs_cm' => ['nullable', 'numeric', 'min:25', 'max:130'],
            'emergency_contact_name' => ['nullable', 'string', 'max:150'],
            'emergency_contact_phone' => ['nullable', 'string', 'max:30'],
            'emergency_name' => ['nullable', 'string', 'max:150'],
            'emergency_phone' => ['nullable', 'string', 'max:30'],
            'medical_conditions' => ['nullable', 'string', 'max:1000'],
            'medical_notes' => ['nullable', 'string', 'max:1000'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * Normalize incoming registration attributes into clean profile and measurement buckets.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    public function normalizePayload(array $input): array
    {
        $rawGender = strtolower(trim((string) ($input['gender'] ?? '')));
        $gender = in_array($rawGender, ['male', 'female', 'other'], true) ? $rawGender : null;

        $dob = $input['date_of_birth'] ?? $input['birthdate'] ?? null;
        $unitPrefRaw = strtolower(trim((string) ($input['unit_preference'] ?? 'metric')));
        $unitPref = str_contains($unitPrefRaw, 'imperial') ? 'imperial' : 'metric';

        $heightCm = isset($input['height_cm']) && is_numeric($input['height_cm'])
            ? round((float) $input['height_cm'], 2)
            : $this->metricsService->parseNumericMeasurement($input['height'] ?? null, 'cm');

        $weightKg = isset($input['weight_kg']) && is_numeric($input['weight_kg'])
            ? round((float) $input['weight_kg'], 2)
            : $this->metricsService->parseNumericMeasurement($input['weight'] ?? null, 'kg');

        $heightDisplay = ! empty($input['height'])
            ? trim((string) $input['height'])
            : ($heightCm ? "{$heightCm} cm" : null);

        $weightDisplay = ! empty($input['weight'])
            ? trim((string) $input['weight'])
            : ($weightKg ? "{$weightKg} kg" : null);

        $targetWeight = isset($input['target_weight']) && $input['target_weight'] !== ''
            ? $this->metricsService->parseNumericMeasurement($input['target_weight'], 'kg')
            : null;

        $emergencyName = $input['emergency_contact_name'] ?? $input['emergency_name'] ?? null;
        $emergencyPhone = $input['emergency_contact_phone'] ?? $input['emergency_phone'] ?? null;
        $medicalNotes = $input['medical_conditions'] ?? $input['medical_notes'] ?? null;

        $payload = array_filter([
            'phone' => ! empty($input['phone']) ? trim((string) $input['phone']) : null,
            'gender' => $gender,
            'date_of_birth' => $dob ?: null,
            'unit_preference' => $input['unit_preference'] ?? $unitPref,
            'height' => $heightDisplay,
            'weight' => $weightDisplay,
            'height_cm' => $heightCm,
            'weight_kg' => $weightKg,
            'target_weight' => $targetWeight,
            'target_date' => ! empty($input['target_date']) ? $input['target_date'] : null,
            'fitness_goals' => ! empty($input['fitness_goals']) ? trim((string) $input['fitness_goals']) : null,
            'activity_level' => ! empty($input['activity_level']) ? trim((string) $input['activity_level']) : null,
            'body_fat_percentage' => $this->toNullableFloat($input['body_fat_percentage'] ?? null),
            'chest_cm' => $this->toNullableFloat($input['chest_cm'] ?? null),
            'waist_cm' => $this->toNullableFloat($input['waist_cm'] ?? null),
            'hips_cm' => $this->toNullableFloat($input['hips_cm'] ?? null),
            'arms_cm' => $this->toNullableFloat($input['arms_cm'] ?? null),
            'thighs_cm' => $this->toNullableFloat($input['thighs_cm'] ?? null),
            'emergency_contact_name' => $emergencyName ? trim((string) $emergencyName) : null,
            'emergency_contact_phone' => $emergencyPhone ? trim((string) $emergencyPhone) : null,
            'medical_conditions' => $medicalNotes ? trim((string) $medicalNotes) : null,
            'city' => ! empty($input['city']) ? trim((string) $input['city']) : null,
            'state' => ! empty($input['state']) ? trim((string) $input['state']) : null,
            'address' => ! empty($input['address']) ? trim((string) $input['address']) : null,
        ], static fn ($value) => $value !== null && $value !== '');

        return $payload;
    }

    /**
     * Hydrate or create a MemberProfile and initial Measurement checkpoint for a user in a gym.
     *
     * @param  array<string, mixed>  $explicitInput
     * @return array{profile: MemberProfile, measurement: ?Measurement}
     */
    public function hydrateProfileAndMeasurement(
        User $user,
        Gym $gym,
        array $explicitInput = [],
        ?int $recordedByUserId = null,
        ?string $memberCode = null,
        ?string $qrToken = null,
    ): array {
        $stored = is_array($user->onboarding_biometrics) ? $this->normalizePayload($user->onboarding_biometrics) : [];
        $explicit = $this->normalizePayload($explicitInput);
        $merged = array_merge($stored, $explicit);

        $nameParts = preg_split('/\s+/', trim((string) $user->name), 2);
        $existingProfile = MemberProfile::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        $profileAttributes = [
            'member_code' => $existingProfile?->member_code ?? $memberCode ?? MemberProfile::generateUniqueMemberCode($gym->id),
            'qr_checkin_token' => $existingProfile?->qr_checkin_token ?? $qrToken ?? ('QR-'.strtoupper(Str::slug($gym->slug)).'-'.strtoupper(Str::random(10))),
            'first_name' => $existingProfile?->first_name ?? ($nameParts[0] ?? $user->name),
            'last_name' => $existingProfile?->last_name ?? ($nameParts[1] ?? null),
            'gender' => $merged['gender'] ?? $existingProfile?->gender ?? ($user->gender ? strtolower((string) $user->gender) : null),
            'date_of_birth' => $merged['date_of_birth'] ?? $existingProfile?->date_of_birth ?? $user->birthdate,
            'unit_preference' => $merged['unit_preference'] ?? $existingProfile?->unit_preference ?? 'metric',
            'height' => $merged['height'] ?? $existingProfile?->height,
            'weight' => $merged['weight'] ?? $existingProfile?->weight,
            'target_weight' => $merged['target_weight'] ?? $existingProfile?->target_weight,
            'target_date' => $merged['target_date'] ?? $existingProfile?->target_date,
            'fitness_goals' => $merged['fitness_goals'] ?? $existingProfile?->fitness_goals ?? 'Strength, conditioning, and physique optimization',
            'activity_level' => $merged['activity_level'] ?? $existingProfile?->activity_level,
            'emergency_contact_name' => $merged['emergency_contact_name'] ?? $existingProfile?->emergency_contact_name,
            'emergency_contact_phone' => $merged['emergency_contact_phone'] ?? $existingProfile?->emergency_contact_phone ?? ($merged['phone'] ?? $user->phone),
            'medical_conditions' => $merged['medical_conditions'] ?? $existingProfile?->medical_conditions,
            'city' => $merged['city'] ?? $existingProfile?->city,
            'state' => $merged['state'] ?? $existingProfile?->state,
            'address' => $merged['address'] ?? $existingProfile?->address,
        ];

        $profile = MemberProfile::withoutTenant()->updateOrCreate(
            [
                'gym_id' => $gym->id,
                'user_id' => $user->id,
            ],
            $profileAttributes
        );

        $measurement = $this->createInitialMeasurementIfPresent($user, $gym, $merged, $recordedByUserId);

        return [
            'profile' => $profile,
            'measurement' => $measurement,
        ];
    }

    /**
     * Create the athlete's baseline Measurement record if anthropometric values were supplied.
     *
     * @param  array<string, mixed>  $merged
     */
    public function createInitialMeasurementIfPresent(
        User $user,
        Gym $gym,
        array $merged,
        ?int $recordedByUserId = null,
    ): ?Measurement {
        $hasBiometrics = isset($merged['weight_kg'])
            || isset($merged['height_cm'])
            || isset($merged['body_fat_percentage'])
            || isset($merged['chest_cm'])
            || isset($merged['waist_cm'])
            || isset($merged['hips_cm'])
            || isset($merged['arms_cm'])
            || isset($merged['thighs_cm']);

        if (! $hasBiometrics) {
            return null;
        }

        // Avoid duplicate baseline measurement when hydrating from stored onboarding JSON
        $alreadyHasBaseline = Measurement::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->exists();

        if ($alreadyHasBaseline) {
            return null;
        }

        return Measurement::create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'recorded_by_user_id' => $recordedByUserId ?? $user->id,
            'weight_kg' => $merged['weight_kg'] ?? null,
            'height_cm' => $merged['height_cm'] ?? null,
            'body_fat_percentage' => $merged['body_fat_percentage'] ?? null,
            'chest_cm' => $merged['chest_cm'] ?? null,
            'waist_cm' => $merged['waist_cm'] ?? null,
            'hips_cm' => $merged['hips_cm'] ?? null,
            'arms_cm' => $merged['arms_cm'] ?? null,
            'thighs_cm' => $merged['thighs_cm'] ?? null,
            'recorded_date' => Carbon::today()->toDateString(),
            'notes' => 'Initial onboarding baseline measurement',
        ]);
    }

    protected function toNullableFloat(mixed $value): ?float
    {
        if ($value === null || $value === '' || ! is_numeric($value)) {
            return null;
        }

        $float = round((float) $value, 2);

        return $float > 0 ? $float : null;
    }
}
