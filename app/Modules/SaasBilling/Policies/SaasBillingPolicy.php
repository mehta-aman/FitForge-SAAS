<?php

namespace App\Modules\SaasBilling\Policies;

use App\Models\Gym;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class SaasBillingPolicy
{
    /**
     * Determine whether the user can manage platform SaaS plans.
     * Restricted strictly to Platform Super Admins.
     */
    public function managePlans(?User $user): bool
    {
        return $user?->isSuperAdmin() ?? false;
    }

    /**
     * Determine whether the user can manage SaaS subscriptions.
     * Restricted strictly to Platform Super Admins.
     */
    public function manageSubscriptions(?User $user): bool
    {
        return $user?->isSuperAdmin() ?? false;
    }

    /**
     * Determine whether the user can manage platform invoices and payments.
     * Restricted strictly to Platform Super Admins.
     */
    public function manageBilling(?User $user): bool
    {
        return $user?->isSuperAdmin() ?? false;
    }

    /**
     * Determine whether the user can view a gym's SaaS subscription.
     * Allowed:
     *   - Platform Super Admin (subject to active support session targeting if in session mode).
     *   - Gym Owner (ONLY for facilities they own).
     * Forbidden:
     *   - Managers, Trainers, Floor Staff, Members, Cross-gym Owners.
     */
    public function viewSubscription(?User $user, SaasSubscription $subscription): bool
    {
        return $this->canAccessGymBilling($user, (int) $subscription->gym_id);
    }

    /**
     * Determine whether the user can view a gym's SaaS invoice.
     */
    public function viewInvoice(?User $user, SaasInvoice $invoice): bool
    {
        return $this->canAccessGymBilling($user, (int) $invoice->gym_id);
    }

    /**
     * Determine whether the user can view a gym's SaaS payment.
     */
    public function viewPayment(?User $user, SaasPayment $payment): bool
    {
        return $this->canAccessGymBilling($user, (int) $payment->gym_id);
    }

    /**
     * General access check for gym-specific SaaS billing records.
     */
    public function canAccessGymBilling(?User $user, int $gymId): bool
    {
        if (!$user) {
            return false;
        }

        // 1. Super Admin: Permitted globally or under an active unexpired support session for THIS gym
        if ($user->isSuperAdmin()) {
            $supportSession = session('support_session');
            if (!$supportSession) {
                return true; // Global platform console mode
            }

            $sessionGymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
            $expiresAt = $supportSession['expires_at'] ?? 0;

            if ($sessionGymId && (int) $sessionGymId !== $gymId) {
                return false; // Impersonating another gym; cross-gym access blocked
            }

            if ($expiresAt !== 0 && now()->timestamp > $expiresAt) {
                return false; // Support session expired
            }

            return true;
        }

        // 2. Gym Owner: Allowed ONLY for facilities they genuinely own
        if ($user->isOwner()) {
            return $this->userOwnsGym($user, $gymId);
        }

        // 3. Managers, Trainers, Members: Strictly Forbidden
        return false;
    }

    /**
     * Check if a user possesses ownership of the specified gym.
     */
    public function userOwnsGym(User $user, int $gymId): bool
    {
        if ((int) $user->gym_id === $gymId && in_array($user->role, ['owner', 'admin'], true)) {
            return true;
        }

        if ($user->ownedGyms()->where('gyms.id', $gymId)->exists()) {
            return true;
        }

        return DB::table('gym_user')
            ->where('gym_id', $gymId)
            ->where('user_id', $user->id)
            ->where('role', 'owner')
            ->where('status', 'approved')
            ->exists();
    }
}
