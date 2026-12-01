<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkoutSplitDay extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'workout_split_id',
        'gym_id',
        'day_name',
        'day_index',
        'is_rest',
        'title',
        'target_muscles',
        'duration',
        'intensity',
        'cues',
        'exercises',
    ];

    protected $casts = [
        'is_rest' => 'boolean',
        'exercises' => 'array',
        'day_index' => 'integer',
    ];

    public function split(): BelongsTo
    {
        return $this->belongsTo(WorkoutSplit::class, 'workout_split_id');
    }

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }
}
