<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\Gym;
use App\Models\User;
use App\Services\MemberOnboardingService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user with optional full onboarding biometrics.
     *
     * @param  array<string, mixed>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
            'gym_id' => ['nullable', 'integer', 'exists:gyms,id'],
            ...MemberOnboardingService::validationRules(),
        ])->validate();

        $onboarding = app(MemberOnboardingService::class);
        $normalized = $onboarding->normalizePayload($input);

        $selectedGym = null;
        if (! empty($input['gym_id'])) {
            $selectedGym = Gym::where('id', (int) $input['gym_id'])
                ->where('status', 'active')
                ->first();
        }

        return DB::transaction(function () use ($input, $normalized, $selectedGym, $onboarding): User {
            $user = User::create([
                'gym_id' => $selectedGym?->id,
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => $input['password'],
                'role' => 'member',
                'phone' => $normalized['phone'] ?? null,
                'gender' => $normalized['gender'] ?? null,
                'birthdate' => $normalized['date_of_birth'] ?? null,
                'onboarding_biometrics' => ! empty($normalized) ? $normalized : null,
            ]);

            if ($selectedGym) {
                DB::table('gym_user')->updateOrInsert(
                    [
                        'gym_id' => $selectedGym->id,
                        'user_id' => $user->id,
                    ],
                    [
                        'role' => 'member',
                        'status' => $selectedGym->require_member_approval ? 'pending' : 'approved',
                        'joined_at' => now(),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]
                );

                rescue(function () use ($user, $selectedGym) {
                    if (function_exists('setPermissionsTeamId')) {
                        setPermissionsTeamId($selectedGym->id);
                    }
                    $user->assignRole('member');
                }, null, false);

                $onboarding->hydrateProfileAndMeasurement($user, $selectedGym, $normalized, $user->id);
            }

            return $user;
        });
    }
}
