<?php

declare(strict_types=1);

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Real-time kiosk turnstile event log used to push instant check-in,
 * check-out, and access-denied notifications to active kiosk displays.
 */
class KioskEvent extends Model
{
    use BelongsToTenant, HasFactory;

    protected $fillable = [
        'gym_id',
        'user_id',
        'attendance_id',
        'action',
        'method',
        'member_name',
        'member_code',
        'plan_name',
        'message',
        'has_dues',
        'dues_amount',
        'monthly_visits',
        'streak',
        'duration_minutes',
    ];

    protected $casts = [
        'has_dues' => 'boolean',
        'dues_amount' => 'float',
        'monthly_visits' => 'integer',
        'streak' => 'integer',
        'duration_minutes' => 'integer',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function attendance(): BelongsTo
    {
        return $this->belongsTo(Attendance::class, 'attendance_id');
    }
}
