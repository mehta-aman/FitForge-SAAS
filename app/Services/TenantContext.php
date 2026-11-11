<?php

namespace App\Services;

use App\Models\Gym;

class TenantContext
{
    private ?Gym $tenant = null;

    /**
     * Set the active tenant gym and synchronize Spatie team context.
     */
    public function setTenant(?Gym $tenant): void
    {
        $this->tenant = $tenant;

        if ($tenant && function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId($tenant->id);
        }
    }

    /**
     * Get the active tenant gym instance.
     */
    public function getTenant(): ?Gym
    {
        return $this->tenant;
    }

    /**
     * Get the active tenant ID, or null if in global platform context.
     */
    public function getTenantId(): ?int
    {
        return $this->tenant?->id;
    }

    /**
     * Check if an active tenant is bound.
     */
    public function hasTenant(): bool
    {
        return $this->tenant !== null;
    }

    /**
     * Alias for hasTenant().
     */
    public function check(): bool
    {
        return $this->hasTenant();
    }

    /**
     * Return tenant slug.
     */
    public function slug(): ?string
    {
        return $this->tenant?->slug;
    }

    /**
     * Return tenant name or platform default.
     */
    public function name(): string
    {
        return $this->tenant?->name ?? config('app.name', 'FitForge');
    }

    /**
     * Return tenant currency symbol (defaults to ₹).
     */
    public function currencySymbol(): string
    {
        return $this->tenant?->currency_symbol ?? '₹';
    }

    /**
     * Return tenant primary brand color (defaults to #6366f1).
     */
    public function brandColor(): string
    {
        return $this->tenant?->brand_color ?? '#6366f1';
    }

    /**
     * Return tenant check-in QR token.
     */
    public function qrToken(): ?string
    {
        return $this->tenant?->qr_token;
    }

    /**
     * Reset the tenant context back to global platform scope.
     */
    public function reset(): void
    {
        $this->tenant = null;

        if (function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId(null);
        }
    }
}
