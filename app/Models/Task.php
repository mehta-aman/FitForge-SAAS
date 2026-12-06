<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Task extends Model
{
    use BelongsToTenant, HasFactory;

    protected $fillable = [
        'gym_id',
        'user_id',
        'habit_id',
        'title',
        'is_completed',
        'task_date',
    ];

    protected $casts = [
        'is_completed' => 'boolean',
        'task_date' => 'date',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function habit(): BelongsTo
    {
        return $this->belongsTo(MemberHabit::class, 'habit_id');
    }
}
