<?php

namespace App\Modules\Membership\Policies;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class MembershipPolicy
{
    /**
     * Determine whether the user can manage packages for a facility.
     * Members and trainers CANNOT manage packages or alter package pricing.
     */
    public function managePackages(User $user, Gym $gym): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        if ((int) $gym->owner_id === (int) $user->id) {
            return true;
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        $role = $membership?->role ?? $user->role;

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'admin'], true);
    }

    /**
     * Determine whether the user can view a booking.
     */
    public function viewBooking(User $user, Booking $booking): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        if ((int) $booking->user_id === (int) $user->id) {
            return true;
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $booking->gym_id)
            ->where('user_id', $user->id)
            ->first();

        $role = $membership?->role ?? $user->role;

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'admin'], true);
    }

    /**
     * Determine whether the user can renew a membership.
     */
    public function renew(User $user, Booking $booking): bool
    {
        return $this->viewBooking($user, $booking);
    }

    /**
     * Determine whether the user can freeze/unfreeze a membership.
     */
    public function freeze(User $user, Booking $booking): bool
    {
        return $this->viewBooking($user, $booking);
    }
}
