<?php

namespace App\Modules\Operations\Contracts;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\LostAndFound;
use App\Models\Task;
use App\Models\User;
use Illuminate\Support\Collection;

interface OperationsServiceInterface
{
    /**
     * Retrieve tasks for a facility.
     */
    public function getTasks(Gym $gym, array $filters = []): Collection;

    /**
     * Create an operational task.
     */
    public function createTask(Gym $gym, array $data, User $creator): Task;

    /**
     * Toggle a task completion status.
     */
    public function toggleTask(Task $task, User $actor): Task;

    /**
     * Retrieve lost and found items for a facility.
     */
    public function getLostAndFoundItems(Gym $gym, array $filters = []): Collection;

    /**
     * Record a new lost and found item.
     */
    public function recordLostFoundItem(Gym $gym, array $data, User $actor): LostAndFound;

    /**
     * Claim a lost and found item.
     */
    public function claimLostFoundItem(LostAndFound $item, User $claimant, ?string $verificationDetails = null): LostAndFound;

    /**
     * Determine whether an actor can access an operational booking.
     * Prevents cross-gym booking IDOR.
     */
    public function canAccessBooking(User $actor, Booking $booking): bool;
}
