<?php

namespace App\Modules\Membership\Contracts;

use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use Illuminate\Support\Collection;

interface PackageServiceInterface
{
    /**
     * Retrieve packages for a facility.
     */
    public function getPackages(Gym $gym, bool $activeOnly = true): Collection;

    /**
     * Create a new membership package for a facility.
     *
     * @param array{package_name: string, package_type?: string, price: float, duration_days: int, description?: string} $data
     */
    public function createPackage(Gym $gym, array $data, User $actor): Package;

    /**
     * Update an existing membership package.
     *
     * @param array<string, mixed> $data
     */
    public function updatePackage(Package $package, array $data, User $actor): Package;

    /**
     * Delete/archive a membership package.
     */
    public function deletePackage(Package $package, User $actor): bool;
}
