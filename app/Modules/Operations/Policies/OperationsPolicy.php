<?php

namespace App\Modules\Operations\Policies;

use App\Models\Gym;
use App\Models\LostAndFound;
use App\Models\Task;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OperationsPolicy
{
    /**
     * Determine whether the user can access operations in a facility.
     */
    public function view(User $user, Gym $gym): bool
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

        return in_array($role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'staff', 'trainer', 'admin'], true);
    }

    /**
     * Determine whether the user can manage operational tasks.
     */
    public function manageTasks(User $user, Gym $gym): bool
    {
        return $this->view($user, $gym);
    }

    /**
     * Determine whether the user can claim a lost & found item.
     */
    public function claimLostFound(User $user, LostAndFound $item): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Must belong to the gym where item was found
        $gymId = $item->gym_id;
        $belongsToGym = (int) $user->gym_id === (int) $gymId
            || DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $user->id)->exists();

        return $belongsToGym;
    }
}
