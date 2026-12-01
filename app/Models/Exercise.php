<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Exercise extends Model
{
    use HasFactory;

    protected $fillable = [
        'gym_id',
        'name',
        'slug',
        'category',
        'muscle_group',
        'secondary_muscles',
        'equipment',
        'difficulty_level',
        'movement_pattern',
        'instructions',
        'safety_notes',
        'video_url',
        'thumbnail_url',
        'is_published',
        'status',
    ];

    protected $casts = [
        'secondary_muscles' => 'array',
        'is_published' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (Exercise $exercise) {
            if (empty($exercise->slug) && !empty($exercise->name)) {
                $base = Str::slug($exercise->name);
                $count = static::where('slug', 'like', "{$base}%")->count();
                $exercise->slug = $count > 0 ? "{$base}-" . ($count + 1) : $base;
            }
        });
    }

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function workoutExercises(): HasMany
    {
        return $this->hasMany(WorkoutExercise::class, 'exercise_id');
    }

    public function isGlobal(): bool
    {
        return is_null($this->gym_id);
    }

    public function isPublished(): bool
    {
        return $this->is_published && $this->status === 'published';
    }

    public function scopeGlobal(Builder $query): Builder
    {
        return $query->whereNull('gym_id');
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true)->where('status', 'published');
    }
}
