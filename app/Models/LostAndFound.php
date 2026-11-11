<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LostAndFound extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'lost_and_found';

    protected $fillable = [
        'gym_id',
        'item_name',
        'category',
        'description',
        'location_found',
        'found_date',
        'status',
        'reported_by_user_id',
        'claimed_by_name',
        'claimed_at',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function reportedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reported_by_user_id');
    }
}
