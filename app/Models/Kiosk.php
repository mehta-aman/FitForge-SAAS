<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Kiosk extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'gym_id',
        'name',
        'station_code',
        'kiosk_key',
        'status',
        'sound_enabled',
        'camera_scanner_enabled',
        'keypad_enabled',
        'auto_checkout_hours',
        'anti_double_tap_seconds',
        'last_heartbeat_at',
        'last_checkin_at',
        'ip_address',
        'device_info',
    ];

    protected $casts = [
        'sound_enabled' => 'boolean',
        'camera_scanner_enabled' => 'boolean',
        'keypad_enabled' => 'boolean',
        'auto_checkout_hours' => 'integer',
        'anti_double_tap_seconds' => 'integer',
        'last_heartbeat_at' => 'datetime',
        'last_checkin_at' => 'datetime',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function touchHeartbeat(?string $ip = null): void
    {
        $this->update([
            'last_heartbeat_at' => now(),
            'ip_address' => $ip ?? $this->ip_address,
        ]);
    }
}
