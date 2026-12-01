<?php

namespace App\Modules\Common\Contracts;

interface DomainModuleInterface
{
    /**
     * Get the unique domain identifier name.
     */
    public function getName(): string;

    /**
     * Get the architectural context (e.g. Platform Core, Gym Operations, etc.).
     */
    public function getContext(): string;

    /**
     * Get the primary domain responsibility summary.
     */
    public function getResponsibility(): string;

    /**
     * List canonical Eloquent entities owned by this domain.
     *
     * @return array<string>
     */
    public function getCanonicalEntities(): array;

    /**
     * Get tenancy scope model: 'global', 'tenant-scoped', 'platform', or 'mixed'.
     */
    public function getTenancyScope(): string;

    /**
     * Get allowed inbound domain dependencies.
     *
     * @return array<string>
     */
    public function getAllowedDependencies(): array;
}
