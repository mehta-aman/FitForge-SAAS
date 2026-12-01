<?php

namespace App\Services;

use App\Models\Gym;
use App\Modules\Tenant\Contracts\TenantContextInterface;

class TenantContext implements TenantContextInterface
{
    private ?Gym $tenant = null;
    private bool $isDomainContext = false;
    private bool $bypassTenantScope = false;

    /**
     * Set the active tenant gym and synchronize Spatie team context.
     */
    public function setTenant(?Gym $tenant, bool $isDomainContext = false): void
    {
        $this->tenant = $tenant;
        $this->isDomainContext = $isDomainContext;

        if (function_exists('setPermissionsTeamId') && app()->bound(\Spatie\Permission\PermissionRegistrar::class)) {
            setPermissionsTeamId($tenant?->id);
            app(\Spatie\Permission\PermissionRegistrar::class)->forgetCachedPermissions();
        }

        $this->flushAuthUserPermissionsCache();
    }

    /**
     * Determine if tenant was resolved via subdomain or custom domain.
     */
    public function isDomainContext(): bool
    {
        return $this->isDomainContext;
    }

    /**
     * Set whether this context originated from a domain/subdomain route.
     */
    public function setIsDomainContext(bool $isDomainContext): void
    {
        $this->isDomainContext = $isDomainContext;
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
     * Execute a callback within an explicit tenant context and restore previous context upon completion or exception.
     */
    public function runInTenantContext(Gym $tenant, callable $callback): mixed
    {
        $previousTenant = $this->tenant;
        $previousDomainContext = $this->isDomainContext;

        try {
            $this->setTenant($tenant);
            return $callback($tenant);
        } finally {
            $this->setTenant($previousTenant, $previousDomainContext);
        }
    }

    /**
     * Execute a callback with tenant context cleared and restore previous context upon completion or exception.
     */
    public function runWithoutTenant(callable $callback): mixed
    {
        $previousTenant = $this->tenant;
        $previousDomainContext = $this->isDomainContext;
        $previousBypass = $this->bypassTenantScope;

        try {
            $this->reset();
            $this->bypassTenantScope = true;
            return $callback();
        } finally {
            $this->bypassTenantScope = $previousBypass;
            $this->setTenant($previousTenant, $previousDomainContext);
        }
    }

    /**
     * Check if the tenant query scope is currently explicitly bypassed.
     */
    public function isBypassingTenantScope(): bool
    {
        return $this->bypassTenantScope;
    }

    /**
     * Set explicit tenant scope bypass flag (used by internal platform workers/migrations).
     */
    public function setBypassTenantScope(bool $bypass): void
    {
        $this->bypassTenantScope = $bypass;
    }

    /**
     * Reset the tenant context back to global platform scope and purge Spatie team context.
     */
    public function reset(): void
    {
        $this->tenant = null;
        $this->isDomainContext = false;
        $this->bypassTenantScope = false;

        if (function_exists('setPermissionsTeamId') && app()->bound(\Spatie\Permission\PermissionRegistrar::class)) {
            setPermissionsTeamId(null);
            app(\Spatie\Permission\PermissionRegistrar::class)->forgetCachedPermissions();
        }

        $this->flushAuthUserPermissionsCache();
    }

    /**
     * Flush cached in-memory roles and permissions from authenticated user model.
     */
    protected function flushAuthUserPermissionsCache(): void
    {
        if (function_exists('auth') && app()->bound('auth') && auth()->check()) {
            $user = auth()->user();
            if ($user) {
                if (method_exists($user, 'syncSpatieTeamContext')) {
                    $user->syncSpatieTeamContext();
                } else {
                    $user->unsetRelation('roles');
                    $user->unsetRelation('permissions');
                }
            }
        }
    }
}
