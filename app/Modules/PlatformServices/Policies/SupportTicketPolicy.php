<?php

namespace App\Modules\PlatformServices\Policies;

use App\Models\SupportTicket;
use App\Models\User;
use App\Services\TenantContext;

class SupportTicketPolicy
{
    /**
     * Determine whether the user can view any support tickets.
     */
    public function viewAny(User $user): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        return in_array($user->role, ['owner', 'manager', 'admin', 'staff'], true);
    }

    /**
     * Determine whether the user can view the specific support ticket.
     * Prevents cross-tenant IDOR access.
     */
    public function view(User $user, SupportTicket $ticket): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Check if ticket creator
        if ($ticket->creator_user_id === $user->id) {
            return true;
        }

        // Check active tenant gym
        $activeGymId = app()->bound(TenantContext::class) ? app(TenantContext::class)->getTenantId() : null;
        $userGymId = $activeGymId ?? $user->gym_id;

        if ($ticket->gym_id !== null && $userGymId !== null && (int) $ticket->gym_id === (int) $userGymId) {
            return in_array($user->role, ['owner', 'manager', 'admin', 'staff'], true);
        }

        return false;
    }

    /**
     * Determine whether the user can create a support ticket.
     */
    public function create(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can reply to the ticket.
     */
    public function reply(User $user, SupportTicket $ticket): bool
    {
        return $this->view($user, $ticket);
    }

    /**
     * Determine whether the user can post internal support notes.
     * Strictly restricted to Platform Super Admins.
     */
    public function postInternalNote(User $user): bool
    {
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can assign or reassign support tickets.
     * Strictly restricted to Platform Super Admins.
     */
    public function assign(User $user, SupportTicket $ticket): bool
    {
        return $user->isSuperAdmin();
    }

    /**
     * Determine whether the user can update the status of the support ticket.
     */
    public function updateStatus(User $user, SupportTicket $ticket): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Gym Owner can close their own facility's ticket, but cannot touch other gyms' tickets
        if ($this->view($user, $ticket) && $user->role === 'owner') {
            return true;
        }

        return false;
    }

    /**
     * Tickets are immutable records and cannot be deleted.
     */
    public function delete(User $user, SupportTicket $ticket): bool
    {
        return false;
    }
}
