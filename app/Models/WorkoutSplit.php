<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkoutSplit extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'gym_id',
        'creator_id',
        'name',
        'slug',
        'tagline',
        'description',
        'difficulty',
        'frequency',
        'is_facility_preset',
        'is_active',
        'is_featured',
        'created_by_name',
        'created_by_role',
    ];

    protected $casts = [
        'is_facility_preset' => 'boolean',
        'is_active' => 'boolean',
        'is_featured' => 'boolean',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    public function days(): HasMany
    {
        return $this->hasMany(WorkoutSplitDay::class, 'workout_split_id')->orderBy('day_index', 'asc');
    }
}
