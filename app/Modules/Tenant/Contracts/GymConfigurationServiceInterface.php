<?php

namespace App\Modules\Tenant\Contracts;

use App\Models\Gym;
use App\Models\User;
use Illuminate\Http\UploadedFile;

interface GymConfigurationServiceInterface
{
    /**
     * Get the consolidated configuration dictionary for a facility.
     *
     * @return array<string, mixed>
     */
    public function getConfiguration(Gym $gym): array;

    /**
     * Update the gym profile (name, slug, description, address, city, state, postal code, website, social links).
     *
     * @param array<string, mixed> $data
     */
    public function updateProfile(Gym $gym, array $data, User $actor): Gym;

    /**
     * Update branding assets and color palette.
     *
     * @param array<string, mixed> $data
     */
    public function updateBranding(
        Gym $gym,
        array $data,
        ?UploadedFile $primaryLogo = null,
        ?UploadedFile $secondaryLogo = null,
        ?UploadedFile $favicon = null,
        ?User $actor = null
    ): Gym;

    /**
     * Update facility operational preferences (hours, days, timezone, currency, measurement units).
     *
     * @param array<string, mixed> $data
     */
    public function updateOperationalSettings(Gym $gym, array $data, User $actor): Gym;

    /**
     * Update membership policies (Rule C initial payment threshold, approval requirements, online registration).
     *
     * @param array<string, mixed> $data
     */
    public function updateMembershipPolicy(Gym $gym, array $data, User $actor): Gym;

    /**
     * Determine if an actor is authorized to manage general gym settings.
     */
    public function canActorManageSettings(User $actor, Gym $gym): bool;

    /**
     * Determine if an actor is authorized to manage membership/deposit policies.
     */
    public function canActorManageMembershipPolicy(User $actor, Gym $gym): bool;
}
