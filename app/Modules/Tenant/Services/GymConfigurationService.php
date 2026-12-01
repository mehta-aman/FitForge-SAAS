<?php

namespace App\Modules\Tenant\Services;

use App\Models\Gym;
use App\Models\User;
use App\Modules\Tenant\Contracts\GymConfigurationServiceInterface;
use App\Modules\Tenant\Policies\GymConfigurationPolicy;
use App\Services\PlatformAuditService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GymConfigurationService implements GymConfigurationServiceInterface
{
    protected GymConfigurationPolicy $policy;

    public function __construct(?GymConfigurationPolicy $policy = null)
    {
        $this->policy = $policy ?? new GymConfigurationPolicy();
    }

    /**
     * Get the consolidated configuration dictionary for a facility.
     *
     * @return array<string, mixed>
     */
    public function getConfiguration(Gym $gym): array
    {
        return [
            'profile' => [
                'id' => $gym->id,
                'uuid' => $gym->uuid,
                'name' => $gym->name,
                'slug' => $gym->slug,
                'description' => $gym->description,
                'address' => $gym->address,
                'city' => $gym->city,
                'state' => $gym->state,
                'postal_code' => $gym->postal_code,
                'website' => $gym->website,
                'social_links' => $gym->social_links ?? [],
                'phone' => $gym->phone,
                'email' => $gym->email,
                'status' => $gym->status,
                'qr_token' => $gym->qr_token,
            ],
            'branding' => [
                'logo_url' => $gym->logo_url,
                'secondary_logo_url' => $gym->secondary_logo_url,
                'favicon_url' => $gym->favicon_url,
                'brand_color' => $gym->brand_color ?? '#6366f1',
                'custom_domain' => $gym->custom_domain,
            ],
            'operations' => [
                'opening_time' => $gym->opening_time ?? '06:00',
                'closing_time' => $gym->closing_time ?? '22:00',
                'operating_days' => $gym->operating_days ?? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                'timezone' => $gym->timezone ?? 'Asia/Kolkata',
                'currency' => $gym->currency ?? 'INR',
                'currency_symbol' => $gym->currency_symbol ?? '₹',
                'weight_unit' => $gym->weight_unit ?? 'kg',
                'height_unit' => $gym->height_unit ?? 'cm',
            ],
            'membership_policy' => [
                'min_initial_payment_type' => $gym->min_initial_payment_type ?? 'percentage',
                'min_initial_payment_val' => (float) ($gym->min_initial_payment_val ?? 30.00),
                'require_member_approval' => (bool) ($gym->require_member_approval ?? false),
                'allow_online_registration' => (bool) ($gym->allow_online_registration ?? true),
            ],
            'meta' => [
                'created_at' => $gym->created_at?->toISOString(),
                'updated_at' => $gym->updated_at?->toISOString(),
            ],
        ];
    }

    /**
     * Update the gym profile.
     *
     * @param array<string, mixed> $data
     */
    public function updateProfile(Gym $gym, array $data, User $actor): Gym
    {
        if (!$this->canActorManageSettings($actor, $gym)) {
            throw ValidationException::withMessages([
                'authorization' => ['Unauthorized: Only facility owners can modify general gym profile settings.'],
            ]);
        }

        $oldValues = $gym->only(['name', 'slug', 'description', 'address', 'city', 'state', 'postal_code', 'website', 'phone', 'email']);

        // Slug change validation & formatting
        if (!empty($data['slug']) && $data['slug'] !== $gym->slug) {
            $formattedSlug = Str::slug($data['slug']);

            if (empty($formattedSlug)) {
                throw ValidationException::withMessages([
                    'slug' => ['The slug must contain valid alphanumeric characters.'],
                ]);
            }

            $slugExists = Gym::where('slug', $formattedSlug)
                ->where('id', '!=', $gym->id)
                ->exists();

            if ($slugExists) {
                throw ValidationException::withMessages([
                    'slug' => ["The slug '{$formattedSlug}' is already in use by another facility."],
                ]);
            }

            $gym->slug = $formattedSlug;
        }

        if (isset($data['name'])) {
            $gym->name = trim((string) $data['name']);
        }
        if (array_key_exists('description', $data)) {
            $gym->description = $data['description'] !== null ? trim((string) $data['description']) : null;
        }
        if (array_key_exists('address', $data)) {
            $gym->address = $data['address'] !== null ? trim((string) $data['address']) : null;
        }
        if (array_key_exists('city', $data)) {
            $gym->city = $data['city'] !== null ? trim((string) $data['city']) : null;
        }
        if (array_key_exists('state', $data)) {
            $gym->state = $data['state'] !== null ? trim((string) $data['state']) : null;
        }
        if (array_key_exists('postal_code', $data)) {
            $gym->postal_code = $data['postal_code'] !== null ? trim((string) $data['postal_code']) : null;
        }
        if (array_key_exists('website', $data)) {
            $gym->website = $data['website'] !== null ? trim((string) $data['website']) : null;
        }
        if (array_key_exists('social_links', $data)) {
            $gym->social_links = is_array($data['social_links']) ? $data['social_links'] : [];
        }
        if (array_key_exists('phone', $data)) {
            $gym->phone = $data['phone'] !== null ? trim((string) $data['phone']) : null;
        }
        if (array_key_exists('email', $data)) {
            $gym->email = $data['email'] !== null ? trim((string) $data['email']) : null;
        }

        $gym->save();

        PlatformAuditService::log(
            action: 'gym.profile.updated',
            gymId: $gym->id,
            entity: $gym,
            oldValues: $oldValues,
            newValues: $gym->only(['name', 'slug', 'description', 'address', 'city', 'state', 'postal_code', 'website', 'phone', 'email']),
            reason: "Facility profile updated by {$actor->name} ({$actor->role})"
        );

        return $gym->fresh();
    }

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
    ): Gym {
        if ($actor && !$this->canActorManageSettings($actor, $gym)) {
            throw ValidationException::withMessages([
                'authorization' => ['Unauthorized: Only facility owners can modify branding assets.'],
            ]);
        }

        $oldValues = $gym->only(['brand_color', 'custom_domain', 'logo_url', 'secondary_logo_url', 'favicon_url']);

        if (!empty($data['brand_color'])) {
            $color = trim((string) $data['brand_color']);
            if (preg_match('/^#([a-f0-9]{6}|[a-f0-9]{3})$/i', $color)) {
                $gym->brand_color = strtolower($color);
            }
        }

        if (array_key_exists('custom_domain', $data)) {
            $customDomain = $data['custom_domain'] !== null ? trim((string) $data['custom_domain']) : null;
            if ($customDomain !== null) {
                $customDomain = strtolower(preg_replace('#^https?://#', '', rtrim($customDomain, '/')));
            }
            $gym->custom_domain = $customDomain;
        }

        // 1. Primary Logo Upload
        if ($primaryLogo) {
            $this->validateImageFile($primaryLogo, ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'], 2048, 'logo');
            $logoPath = $this->storeBrandingFile($gym, $primaryLogo, 'logo');
            $gym->logo_url = '/storage/' . ltrim($logoPath, '/');
        } elseif (array_key_exists('logo_url', $data) && is_string($data['logo_url']) && !empty($data['logo_url'])) {
            $gym->logo_url = trim($data['logo_url']);
        }

        // 2. Secondary Logo Upload
        if ($secondaryLogo) {
            $this->validateImageFile($secondaryLogo, ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'], 2048, 'secondary_logo');
            $secPath = $this->storeBrandingFile($gym, $secondaryLogo, 'secondary_logo');
            $gym->secondary_logo_url = '/storage/' . ltrim($secPath, '/');
        }

        // 3. Favicon Upload
        if ($favicon) {
            $this->validateImageFile($favicon, ['image/x-icon', 'image/png', 'image/svg+xml', 'image/vnd.microsoft.icon'], 1024, 'favicon');
            $favPath = $this->storeBrandingFile($gym, $favicon, 'favicon');
            $gym->favicon_url = '/storage/' . ltrim($favPath, '/');
        }

        $gym->save();

        if ($actor) {
            PlatformAuditService::log(
                action: 'gym.branding.updated',
                gymId: $gym->id,
                entity: $gym,
                oldValues: $oldValues,
                newValues: $gym->only(['brand_color', 'custom_domain', 'logo_url', 'secondary_logo_url', 'favicon_url']),
                reason: "Branding updated by {$actor->name}"
            );
        }

        return $gym->fresh();
    }

    /**
     * Update facility operational preferences (hours, days, timezone, currency, measurement units).
     *
     * @param array<string, mixed> $data
     */
    public function updateOperationalSettings(Gym $gym, array $data, User $actor): Gym
    {
        if (!$this->canActorManageSettings($actor, $gym)) {
            throw ValidationException::withMessages([
                'authorization' => ['Unauthorized: Only facility owners can modify operational settings.'],
            ]);
        }

        $oldValues = $gym->only(['opening_time', 'closing_time', 'operating_days', 'timezone', 'currency', 'currency_symbol', 'weight_unit', 'height_unit']);

        // Timezone validation
        if (!empty($data['timezone'])) {
            $timezone = trim((string) $data['timezone']);
            if (!in_array($timezone, timezone_identifiers_list(), true)) {
                throw ValidationException::withMessages([
                    'timezone' => ["Invalid timezone identifier '{$timezone}'."],
                ]);
            }
            $gym->timezone = $timezone;
        }

        // Currency validation & symbol resolution
        if (!empty($data['currency'])) {
            $currency = strtoupper(trim((string) $data['currency']));
            $currencyMap = [
                'INR' => '₹',
                'USD' => '$',
                'EUR' => '€',
                'GBP' => '£',
                'AED' => 'AED',
                'CAD' => '$',
                'AUD' => '$',
                'SGD' => '$',
            ];

            if (!array_key_exists($currency, $currencyMap)) {
                throw ValidationException::withMessages([
                    'currency' => ["Currency '{$currency}' is currently unsupported."],
                ]);
            }

            $gym->currency = $currency;
            $gym->currency_symbol = $data['currency_symbol'] ?? $currencyMap[$currency];
        } elseif (!empty($data['currency_symbol'])) {
            $gym->currency_symbol = trim((string) $data['currency_symbol']);
        }

        // Operating hours validation
        if (!empty($data['opening_time'])) {
            if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $data['opening_time'])) {
                throw ValidationException::withMessages([
                    'opening_time' => ['Opening time must be in HH:MM 24-hour format.'],
                ]);
            }
            $gym->opening_time = $data['opening_time'];
        }

        if (!empty($data['closing_time'])) {
            if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $data['closing_time'])) {
                throw ValidationException::withMessages([
                    'closing_time' => ['Closing time must be in HH:MM 24-hour format.'],
                ]);
            }
            $gym->closing_time = $data['closing_time'];
        }

        // Operating days validation
        if (isset($data['operating_days'])) {
            $validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
            $days = is_array($data['operating_days']) ? $data['operating_days'] : [];
            $filteredDays = array_values(array_intersect($days, $validDays));
            if (empty($filteredDays)) {
                throw ValidationException::withMessages([
                    'operating_days' => ['At least one valid operating day must be selected.'],
                ]);
            }
            $gym->operating_days = $filteredDays;
        }

        // Measurement units
        if (!empty($data['weight_unit'])) {
            $gym->weight_unit = in_array(strtolower($data['weight_unit']), ['lbs', 'pounds'], true) ? 'lbs' : 'kg';
        }
        if (!empty($data['height_unit'])) {
            $gym->height_unit = in_array(strtolower($data['height_unit']), ['in', 'inches', 'ft'], true) ? 'in' : 'cm';
        }

        // Backward compatibility: synchronize with gyms.settings JSON array
        $currentSettings = $gym->settings ?? [];
        $currentSettings['currency'] = $gym->currency;
        $currentSettings['currency_symbol'] = $gym->currency_symbol;
        $currentSettings['timezone'] = $gym->timezone;
        $currentSettings['opening_time'] = $gym->opening_time;
        $currentSettings['closing_time'] = $gym->closing_time;
        $currentSettings['operating_days'] = $gym->operating_days;
        $gym->settings = $currentSettings;

        $gym->save();

        PlatformAuditService::log(
            action: 'gym.operations.updated',
            gymId: $gym->id,
            entity: $gym,
            oldValues: $oldValues,
            newValues: $gym->only(['opening_time', 'closing_time', 'operating_days', 'timezone', 'currency', 'currency_symbol', 'weight_unit', 'height_unit']),
            reason: "Operational settings updated by {$actor->name}"
        );

        return $gym->fresh();
    }

    /**
     * Update membership policies (Rule C initial payment threshold, approval requirements, online registration).
     * Accessible by both Owner and authorized Manager.
     *
     * @param array<string, mixed> $data
     */
    public function updateMembershipPolicy(Gym $gym, array $data, User $actor): Gym
    {
        if (!$this->canActorManageMembershipPolicy($actor, $gym)) {
            throw ValidationException::withMessages([
                'authorization' => ['Unauthorized: You do not hold permissions to modify membership deposit policies.'],
            ]);
        }

        $oldValues = $gym->only(['min_initial_payment_type', 'min_initial_payment_val', 'require_member_approval', 'allow_online_registration']);

        if (isset($data['min_initial_payment_type'])) {
            $type = strtolower((string) $data['min_initial_payment_type']);
            if (!in_array($type, ['percentage', 'fixed'], true)) {
                throw ValidationException::withMessages([
                    'min_initial_payment_type' => ['Policy type must be either percentage or fixed.'],
                ]);
            }
            $gym->min_initial_payment_type = $type;
        }

        if (isset($data['min_initial_payment_val'])) {
            $val = (float) $data['min_initial_payment_val'];
            if ($val < 0) {
                throw ValidationException::withMessages([
                    'min_initial_payment_val' => ['Minimum payment threshold cannot be negative.'],
                ]);
            }
            if ($gym->min_initial_payment_type === 'percentage' && $val > 100) {
                throw ValidationException::withMessages([
                    'min_initial_payment_val' => ['Percentage deposit threshold cannot exceed 100%.'],
                ]);
            }
            $gym->min_initial_payment_val = $val;
        }

        if (array_key_exists('require_member_approval', $data)) {
            $gym->require_member_approval = (bool) $data['require_member_approval'];
        }

        if (array_key_exists('allow_online_registration', $data)) {
            $gym->allow_online_registration = (bool) $data['allow_online_registration'];
        }

        // Backward compatibility: synchronize with gyms.settings JSON array
        $currentSettings = $gym->settings ?? [];
        $currentSettings['initial_payment_policy'] = [
            'type' => $gym->min_initial_payment_type,
            'value' => (float) $gym->min_initial_payment_val,
        ];
        $currentSettings['initial_payment_min_percent'] = $gym->min_initial_payment_type === 'percentage'
            ? (float) $gym->min_initial_payment_val
            : 30;
        $currentSettings['require_member_approval'] = $gym->require_member_approval;
        $currentSettings['allow_online_registration'] = $gym->allow_online_registration;
        $gym->settings = $currentSettings;

        $gym->save();

        PlatformAuditService::log(
            action: 'gym.membership_policy.updated',
            gymId: $gym->id,
            entity: $gym,
            oldValues: $oldValues,
            newValues: $gym->only(['min_initial_payment_type', 'min_initial_payment_val', 'require_member_approval', 'allow_online_registration']),
            reason: "Rule C membership deposit policy updated by {$actor->name} ({$actor->role})"
        );

        return $gym->fresh();
    }

    /**
     * Determine if an actor is authorized to manage general gym settings.
     */
    public function canActorManageSettings(User $actor, Gym $gym): bool
    {
        return $this->policy->update($actor, $gym);
    }

    /**
     * Determine if an actor is authorized to manage membership/deposit policies.
     */
    public function canActorManageMembershipPolicy(User $actor, Gym $gym): bool
    {
        return $this->policy->updateMembershipPolicy($actor, $gym);
    }

    /**
     * Store branding asset safely in tenant-isolated public disk folder.
     */
    protected function storeBrandingFile(Gym $gym, UploadedFile $file, string $prefix): string
    {
        $extension = $file->getClientOriginalExtension() ?: 'png';
        // Sanitize extension
        $cleanExt = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $extension));
        $filename = "{$prefix}_" . Str::random(24) . ".{$cleanExt}";
        $folder = "gyms/{$gym->id}/branding";

        return $file->storeAs($folder, $filename, 'public');
    }

    /**
     * Validate image file size and mime types to prevent malicious uploads and path traversal.
     *
     * @param array<string> $allowedMimes
     */
    protected function validateImageFile(UploadedFile $file, array $allowedMimes, int $maxKb, string $field): void
    {
        if (!$file->isValid()) {
            throw ValidationException::withMessages([
                $field => ['The uploaded file failed verification.'],
            ]);
        }

        $mime = $file->getMimeType();
        if (!in_array($mime, $allowedMimes, true)) {
            throw ValidationException::withMessages([
                $field => ["Invalid file format [{$mime}]. Allowed formats: " . implode(', ', $allowedMimes)],
            ]);
        }

        $sizeKb = (int) ceil($file->getSize() / 1024);
        if ($sizeKb > $maxKb) {
            throw ValidationException::withMessages([
                $field => ["File size ({$sizeKb} KB) exceeds maximum allowed limit of {$maxKb} KB."],
            ]);
        }
    }
}
