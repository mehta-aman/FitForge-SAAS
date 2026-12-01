<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MemberProfile extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'gym_id',
        'user_id',
        'member_code',
        'first_name',
        'last_name',
        'emergency_contact_name',
        'emergency_contact_phone',
        'medical_conditions',
        'fitness_goals',
        'activity_level',
        'unit_preference',
        'qr_checkin_token',
        'date_of_birth',
        'gender',
        'height',
        'weight',
        'target_weight',
        'target_date',
        'city',
        'state',
        'address',
        'active_split_id',
        'active_split_slug',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'target_date' => 'date',
    ];

    /**
     * Generate a globally unique, strictly numeric 5-digit member code (e.g. FF-10245).
     * Guaranteed to contain only digits after 'FF-' for turnstile kiosk keypad compatibility.
     */
    public static function generateUniqueMemberCode(?int $gymId = null): string
    {
        do {
            $digits = str_pad((string) random_int(10000, 99999), 5, '0', STR_PAD_LEFT);
            $code = 'FF-' . $digits;
        } while (static::withoutTenant()->where('member_code', $code)->exists());

        return $code;
    }

    protected static function booted(): void
    {
        static::creating(function (MemberProfile $profile) {
            if (empty($profile->member_code)) {
                $profile->member_code = static::generateUniqueMemberCode($profile->gym_id);
            }
            if (empty($profile->qr_checkin_token)) {
                $profile->qr_checkin_token = 'qr_' . \Illuminate\Support\Str::random(24);
            }
        });
    }

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function activeSplit(): BelongsTo
    {
        return $this->belongsTo(WorkoutSplit::class, 'active_split_id');
    }
}
