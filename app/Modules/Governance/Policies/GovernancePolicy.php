<?php

namespace App\Modules\Governance\Policies;

use App\Models\User;

class GovernancePolicy
{
    /**
     * Determine whether the user can access the platform governance administration.
     * Strictly restricted to Platform Super Admins.
     */
    public function viewGovernance(?User $user): bool
    {
        return $user?->isSuperAdmin() ?? false;
    }

    /**
     * Determine whether the user can manage platform administrators.
     */
    public function manageAdministrators(?User $user): bool
    {
        return $user?->isSuperAdmin() ?? false;
    }

    /**
     * Determine whether the user can view platform security audit logs.
     */
    public function viewAuditLogs(?User $user): bool
    {
        return $user?->isSuperAdmin() ?? false;
    }

    /**
     * Determine whether the user can modify platform security settings.
     */
    public function updateSecuritySettings(?User $user): bool
    {
        return $user?->isSuperAdmin() ?? false;
    }

    /**
     * Determine whether the user can initiate support impersonation sessions.
     */
    public function impersonate(?User $user): bool
    {
        return ($user?->isSuperAdmin() ?? false) && $user->can('super_admin.impersonate');
    }
}
