<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Measurement extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'gym_id',
        'user_id',
        'recorded_by_user_id',
        'weight_kg',
        'height_cm',
        'body_fat_percentage',
        'chest_cm',
        'waist_cm',
        'hips_cm',
        'arms_cm',
        'thighs_cm',
        'recorded_date',
        'notes',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by_user_id');
    }
}
