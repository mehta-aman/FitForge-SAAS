<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TrainerMemberAssignment extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'gym_id',
        'member_id',
        'trainer_id',
        'assigned_by_user_id',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(User::class, 'member_id');
    }

    public function trainer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'trainer_id');
    }

    public function assignedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by_user_id');
    }

    /**
     * Check if a member is actively and explicitly assigned to a trainer in a facility.
     */
    public static function isTrainerAssignedToMember(int $gymId, int $trainerId, int $memberId): bool
    {
        return static::withoutTenant()
            ->where('gym_id', $gymId)
            ->where('trainer_id', $trainerId)
            ->where('member_id', $memberId)
            ->exists();
    }
}
