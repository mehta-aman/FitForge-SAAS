<?php

namespace App\Services;

use App\Models\Gym;
use App\Models\Streak;
use App\Models\User;
use Illuminate\Support\Carbon;

class StreakService
{
    /**
     * Record daily fitness activity (check-in or workout set log) and increment streak.
     */
    public function recordActivity(User $user, ?Gym $gym = null): Streak
    {
        $gymId = $gym?->id ?? $user->gym_id ?? Gym::first()?->id;
        if (!$gymId) {
            $owner = User::firstOrCreate(
                ['email' => 'system_owner@fitforge.com'],
                ['name' => 'System Gym Owner', 'password' => bcrypt('password'), 'role' => 'owner', 'email_verified_at' => now()]
            );
            $defaultGym = Gym::firstOrCreate(['slug' => 'central'], ['name' => 'FitForge Central Gym', 'status' => 'active', 'owner_id' => $owner->id]);
            $gymId = $defaultGym->id;
        }
        $today = Carbon::today();
        $yesterday = Carbon::yesterday();

        $streak = Streak::firstOrCreate(
            ['gym_id' => $gymId, 'user_id' => $user->id],
            ['current_streak' => 0, 'longest_streak' => 0, 'last_activity_date' => null]
        );

        // If already recorded today, return existing streak
        if ($streak->last_activity_date && Carbon::parse($streak->last_activity_date)->isSameDay($today)) {
            return $streak;
        }

        if ($streak->last_activity_date && Carbon::parse($streak->last_activity_date)->isSameDay($yesterday)) {
            // Consecutive day: increment streak
            $streak->current_streak++;
        } else {
            // Missed day or brand new streak: reset to 1
            $streak->current_streak = 1;
        }

        if ($streak->current_streak > $streak->longest_streak) {
            $streak->longest_streak = $streak->current_streak;
        }

        $streak->last_activity_date = $today->toDateString();
        $streak->save();

        return $streak;
    }

    /**
     * Get the current streak for a user.
     */
    public function getStreak(User $user, ?Gym $gym = null): Streak
    {
        $gymId = $gym?->id ?? $user->gym_id ?? Gym::first()?->id;
        if (!$gymId) {
            $owner = User::firstOrCreate(
                ['email' => 'system_owner@fitforge.com'],
                ['name' => 'System Gym Owner', 'password' => bcrypt('password'), 'role' => 'owner', 'email_verified_at' => now()]
            );
            $defaultGym = Gym::firstOrCreate(['slug' => 'central'], ['name' => 'FitForge Central Gym', 'status' => 'active', 'owner_id' => $owner->id]);
            $gymId = $defaultGym->id;
        }

        return Streak::firstOrCreate(
            ['gym_id' => $gymId, 'user_id' => $user->id],
            ['current_streak' => 0, 'longest_streak' => 0, 'last_activity_date' => null]
        );
    }
}
