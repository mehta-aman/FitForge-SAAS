<?php

namespace App\Modules\Operations\Services;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\LostAndFound;
use App\Models\Task;
use App\Models\User;
use App\Modules\Operations\Contracts\OperationsServiceInterface;
use App\Modules\Operations\Exceptions\OperationsDomainException;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class OperationsService implements OperationsServiceInterface
{
    /**
     * Retrieve tasks for a facility.
     */
    public function getTasks(Gym $gym, array $filters = []): Collection
    {
        $tenantContext = app(TenantContext::class);
        $query = ($tenantContext->hasTenant() && (int) $tenantContext->getTenantId() === (int) $gym->id)
            ? Task::query()
            : Task::withoutTenant()->where('gym_id', $gym->id);

        if (isset($filters['completed'])) {
            $query->where('is_completed', (bool) $filters['completed']);
        }

        return $query->latest('id')->get();
    }

    /**
     * Create an operational task.
     */
    public function createTask(Gym $gym, array $data, User $creator): Task
    {
        $task = Task::withoutTenant()->create([
            'gym_id' => $gym->id,
            'user_id' => $creator->id,
            'title' => $data['title'],
            'is_completed' => false,
            'task_date' => $data['task_date'] ?? now()->toDateString(),
        ]);

        PlatformAuditService::log(
            action: 'task.created',
            gymId: $gym->id,
            entity: $task,
            reason: "Operational task '{$task->title}' created by {$creator->name}",
            request: request()
        );

        return $task;
    }

    /**
     * Toggle a task completion status.
     */
    public function toggleTask(Task $task, User $actor): Task
    {
        $newCompleted = !$task->is_completed;
        $task->update([
            'is_completed' => $newCompleted,
        ]);

        PlatformAuditService::log(
            action: 'task.toggled',
            gymId: $task->gym_id,
            entity: $task,
            newValues: ['is_completed' => $newCompleted],
            reason: "Task '{$task->title}' toggled to " . ($newCompleted ? 'completed' : 'pending') . " by {$actor->name}",
            request: request()
        );

        return $task;
    }

    /**
     * Retrieve lost and found items for a facility.
     */
    public function getLostAndFoundItems(Gym $gym, array $filters = []): Collection
    {
        $tenantContext = app(TenantContext::class);
        $query = ($tenantContext->hasTenant() && (int) $tenantContext->getTenantId() === (int) $gym->id)
            ? LostAndFound::query()
            : LostAndFound::withoutTenant()->where('gym_id', $gym->id);

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        return $query->latest('id')->get();
    }

    /**
     * Record a new lost and found item.
     */
    public function recordLostFoundItem(Gym $gym, array $data, User $actor): LostAndFound
    {
        $item = LostAndFound::withoutTenant()->create([
            'gym_id' => $gym->id,
            'item_name' => $data['item_name'],
            'category' => $data['category'] ?? 'general',
            'description' => $data['description'] ?? null,
            'location_found' => $data['location_found'] ?? 'Main Floor',
            'status' => 'found',
            'found_date' => $data['found_date'] ?? now()->toDateString(),
            'reported_by_user_id' => $actor->id,
        ]);

        PlatformAuditService::log(
            action: 'lost_found.recorded',
            gymId: $gym->id,
            entity: $item,
            reason: "Lost & Found item '{$item->item_name}' logged by {$actor->name}",
            request: request()
        );

        return $item;
    }

    /**
     * Claim a lost and found item.
     */
    public function claimLostFoundItem(LostAndFound $item, User $claimant, ?string $verificationDetails = null): LostAndFound
    {
        // Claimant must belong to the item's gym
        $gymId = $item->gym_id;
        $belongsToGym = $claimant->isSuperAdmin()
            || (int) $claimant->gym_id === (int) $gymId
            || DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $claimant->id)->exists();

        if (!$belongsToGym) {
            throw new OperationsDomainException('Unauthorized: You do not belong to the facility where this item was found.');
        }

        if ($item->status === 'claimed') {
            throw new OperationsDomainException('This item has already been claimed.');
        }

        $item->update([
            'status' => 'claimed',
            'claimed_by_name' => $claimant->name,
            'claimed_at' => now(),
        ]);

        PlatformAuditService::log(
            action: 'lost_found.claimed',
            gymId: $item->gym_id,
            entity: $item,
            reason: "Item '{$item->item_name}' claimed by {$claimant->name}",
            request: request()
        );

        return $item;
    }

    /**
     * Determine whether an actor can access an operational booking.
     * Prevents cross-gym booking IDOR.
     */
    public function canAccessBooking(User $actor, Booking $booking): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        if ((int) $booking->user_id === (int) $actor->id) {
            return true;
        }

        $gym = Gym::find($booking->gym_id);
        if ($gym && (int) $gym->owner_id === (int) $actor->id) {
            return true;
        }

        $membership = DB::table('gym_user')
            ->where('gym_id', $booking->gym_id)
            ->where('user_id', $actor->id)
            ->first();

        if ($membership && in_array($membership->role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'staff', 'admin'], true)) {
            return true;
        }

        if (!$membership && (int) $actor->gym_id === (int) $booking->gym_id && in_array($actor->role, ['owner', 'gym_owner', 'manager', 'gym_manager', 'staff', 'admin'], true)) {
            return true;
        }

        return false;
    }
}
