<?php

namespace App\Modules\Tenant\Contracts;

use App\Models\Gym;

interface TenantContextInterface
{
    /**
     * Set the active tenant gym and synchronize Spatie team context.
     */
    public function setTenant(?Gym $tenant, bool $isDomainContext = false): void;

    /**
     * Determine if tenant was resolved via subdomain or custom domain.
     */
    public function isDomainContext(): bool;

    /**
     * Set whether this context originated from a domain/subdomain route.
     */
    public function setIsDomainContext(bool $isDomainContext): void;

    /**
     * Get the active tenant gym instance.
     */
    public function getTenant(): ?Gym;

    /**
     * Get the active tenant ID, or null if in global platform context.
     */
    public function getTenantId(): ?int;

    /**
     * Check if an active tenant is bound.
     */
    public function hasTenant(): bool;

    /**
     * Alias for hasTenant().
     */
    public function check(): bool;

    /**
     * Return tenant slug.
     */
    public function slug(): ?string;

    /**
     * Return tenant name or platform default.
     */
    public function name(): string;

    /**
     * Return tenant currency symbol (defaults to ₹).
     */
    public function currencySymbol(): string;

    /**
     * Return tenant primary brand color.
     */
    public function brandColor(): string;

    /**
     * Return tenant check-in QR token.
     */
    public function qrToken(): ?string;

    /**
     * Execute a callback within an explicit tenant context and restore previous context upon completion.
     */
    public function runInTenantContext(Gym $tenant, callable $callback): mixed;

    /**
     * Execute a callback with tenant context cleared and restore previous context upon completion.
     */
    public function runWithoutTenant(callable $callback): mixed;

    /**
     * Check if the tenant query scope is currently explicitly bypassed.
     */
    public function isBypassingTenantScope(): bool;

    /**
     * Set explicit tenant scope bypass flag.
     */
    public function setBypassTenantScope(bool $bypass): void;

    /**
     * Reset the tenant context back to global platform scope.
     */
    public function reset(): void;
}
