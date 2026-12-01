<?php

namespace App\Policies;

use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\User;
use Illuminate\Auth\Access\HandlesAuthorization;
use Illuminate\Support\Facades\DB;

class FacilityInvitationPolicy
{
    use HandlesAuthorization;

    /**
     * Determine whether the user is eligible for facility IAM actions.
     * Suspended, banned, or unapproved global user accounts are strictly denied.
     */
    protected function isEligibleUser(User $user): bool
    {
        return ($user->status ?? 'active') === 'active'
            && ($user->approval_status ?? 'approved') === 'approved';
    }

    /**
     * Determine whether the user is the direct owner of the gym.
     */
    protected function isOwnerOfGym(User $user, Gym $gym): bool
    {
        return (int) $gym->owner_id === (int) $user->id
            || $user->ownedGyms()->where('gyms.id', $gym->id)->exists();
    }

    /**
     * Determine whether the user holds an active approved Manager membership at this gym.
     */
    protected function isManagerOfGym(User $user, Gym $gym): bool
    {
        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first(['role', 'status']);

        return $membership !== null
            && $membership->status === 'approved'
            && User::normalizeRole($membership->role) === 'manager';
    }

    /**
     * Determine whether the user is a platform super admin with an active, unexpired support session for this gym.
     */
    protected function isSuperAdminWithSupportSession(User $user, Gym $gym): bool
    {
        if (!$user->isSuperAdmin()) {
            return false;
        }

        try {
            $supportSession = session('support_session');
            $sessionGymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
            $expiresAt = $supportSession['expires_at'] ?? 0;

            return !empty($sessionGymId)
                && ((int) $sessionGymId === (int) $gym->id)
                && ($expiresAt === 0 || now()->timestamp <= $expiresAt);
        } catch (\Throwable $e) {
            return false;
        }
    }

    /**
     * Determine whether the user can view invitations for a facility.
     */
    public function viewAny(User $user, Gym $gym): bool
    {
        if (!$this->isEligibleUser($user)) {
            return false;
        }

        return $this->isOwnerOfGym($user, $gym)
            || $this->isManagerOfGym($user, $gym)
            || $this->isSuperAdminWithSupportSession($user, $gym);
    }

    /**
     * Determine whether the user can view a specific invitation.
     */
    public function view(User $user, FacilityInvitation $invitation): bool
    {
        return $this->viewAny($user, $invitation->gym);
    }

    /**
     * Determine whether the user can create an invitation with a designated target role for a gym.
     */
    public function create(User $user, Gym $gym, string $targetRole): bool
    {
        if (!$this->isEligibleUser($user)) {
            return false;
        }

        $canonicalTargetRole = User::normalizeRole($targetRole);

        // Strict rejection: owner, super_admin, and member roles cannot be delegated via staff invitations
        if (!in_array($canonicalTargetRole, ['manager', 'trainer', 'floor_staff'], true)) {
            return false;
        }

        // 1. Facility Owner: can invite manager, trainer, floor_staff
        if ($this->isOwnerOfGym($user, $gym)) {
            return true;
        }

        // 2. Facility Manager: can invite trainer and floor_staff ONLY (cannot invite manager or peer)
        if ($this->isManagerOfGym($user, $gym)) {
            return in_array($canonicalTargetRole, ['trainer', 'floor_staff'], true);
        }

        // 3. Super Admin with active audited support session
        if ($this->isSuperAdminWithSupportSession($user, $gym)) {
            return true;
        }

        // Fail-closed for all other roles (trainer, floor_staff, member, unassigned)
        return false;
    }

    /**
     * Determine whether the user can resend a pending invitation.
     */
    public function resend(User $user, FacilityInvitation $invitation): bool
    {
        if (!$this->isEligibleUser($user)) {
            return false;
        }

        // Only pending, unexpired invitations can be resent
        if ($invitation->status !== 'pending' || $invitation->isExpired()) {
            return false;
        }

        $gym = $invitation->gym;

        // Facility Owner can resend any pending invitation for their gym
        if ($this->isOwnerOfGym($user, $gym)) {
            return true;
        }

        // Facility Manager can only resend their OWN pending invitations
        if ($this->isManagerOfGym($user, $gym)) {
            return (int) $invitation->invited_by_user_id === (int) $user->id;
        }

        // Super Admin with active audited support session
        if ($this->isSuperAdminWithSupportSession($user, $gym)) {
            return true;
        }

        return false;
    }

    /**
     * Determine whether the user can revoke a pending invitation.
     */
    public function revoke(User $user, FacilityInvitation $invitation): bool
    {
        if (!$this->isEligibleUser($user)) {
            return false;
        }

        // Only pending invitations can be revoked
        if ($invitation->status !== 'pending') {
            return false;
        }

        $gym = $invitation->gym;

        // Facility Owner can revoke ANY pending invitation for their gym
        if ($this->isOwnerOfGym($user, $gym)) {
            return true;
        }

        // Facility Manager can only revoke their OWN pending invitations
        if ($this->isManagerOfGym($user, $gym)) {
            return (int) $invitation->invited_by_user_id === (int) $user->id;
        }

        // Super Admin with active audited support session
        if ($this->isSuperAdminWithSupportSession($user, $gym)) {
            return true;
        }

        return false;
    }
}
