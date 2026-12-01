<?php

namespace App\Modules\Membership\Services;

use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use App\Modules\Membership\Contracts\PackageServiceInterface;
use App\Modules\Membership\Exceptions\MembershipLifecycleException;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PackageService implements PackageServiceInterface
{
    /**
     * Retrieve packages for a facility.
     */
    public function getPackages(Gym $gym, bool $activeOnly = true): Collection
    {
        $tenantContext = app(TenantContext::class);
        $query = ($tenantContext->hasTenant() && (int) $tenantContext->getTenantId() === (int) $gym->id)
            ? Package::query()
            : Package::withoutTenant()->where('gym_id', $gym->id);

        if ($activeOnly) {
            $query->where('status', 'active');
        }

        return $query->get();
    }

    /**
     * Create a new membership package for a facility.
     *
     * @param array{package_name: string, package_type?: string, price: float, duration_days: int, description?: string} $data
     */
    public function createPackage(Gym $gym, array $data, User $actor): Package
    {
        $this->authorizeManager($actor, $gym);

        $package = Package::withoutTenant()->create([
            'gym_id' => $gym->id,
            'package_name' => $data['package_name'],
            'package_type' => $data['package_type'] ?? 'standard',
            'price' => (float) $data['price'],
            'duration_days' => (int) $data['duration_days'],
            'description' => $data['description'] ?? null,
            'status' => $data['status'] ?? 'active',
        ]);

        PlatformAuditService::log(
            action: 'package.created',
            gymId: $gym->id,
            entity: $package,
            reason: "Package '{$package->package_name}' created by {$actor->name}",
            request: request()
        );

        return $package;
    }

    /**
     * Update an existing membership package.
     *
     * @param array<string, mixed> $data
     */
    public function updatePackage(Package $package, array $data, User $actor): Package
    {
        $gym = $package->gym ?? Gym::findOrFail($package->gym_id);
        $this->authorizeManager($actor, $gym);

        $oldValues = $package->only(['package_name', 'price', 'duration_days', 'status']);
        $package->update($data);

        PlatformAuditService::log(
            action: 'package.updated',
            gymId: $gym->id,
            entity: $package,
            oldValues: $oldValues,
            newValues: $package->only(['package_name', 'price', 'duration_days', 'status']),
            reason: "Package '{$package->package_name}' updated by {$actor->name}",
            request: request()
        );

        return $package;
    }

    /**
     * Delete/archive a membership package.
     */
    public function deletePackage(Package $package, User $actor): bool
    {
        $gym = $package->gym ?? Gym::findOrFail($package->gym_id);
        $this->authorizeManager($actor, $gym);

        // If package has bookings, soft-deactivate rather than hard delete to preserve financial history
        if ($package->bookings()->exists()) {
            $package->update(['status' => 'inactive']);
        } else {
            $package->delete();
        }

        PlatformAuditService::log(
            action: 'package.deleted',
            gymId: $gym->id,
            entity: $package,
            reason: "Package '{$package->package_name}' deleted/deactivated by {$actor->name}",
            request: request()
        );

        return true;
    }

    /**
     * Enforce manager/owner authorization for package mutations.
     */
    protected function authorizeManager(User $actor, Gym $gym): void
    {
        if ($actor->isSuperAdmin() || (int) $gym->owner_id === (int) $actor->id) {
            return;
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $actor->id)
            ->first();

        $role = $membership?->role ?? $actor->role;

        if (!in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'admin'], true)) {
            throw new MembershipLifecycleException('Unauthorized: Only facility owners and managers can manage membership packages.');
        }
    }
}
