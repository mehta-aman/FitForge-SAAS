<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Gym extends Model
{
    use HasFactory;

    protected $fillable = [
        'uuid',
        'name',
        'slug',
        'custom_domain',
        'owner_id',
        'logo_url',
        'brand_color',
        'currency_symbol',
        'min_initial_payment_type',
        'min_initial_payment_val',
        'address',
        'phone',
        'email',
        'status',
        'qr_token',
        'settings',
    ];

    protected $casts = [
        'settings' => 'array',
        'min_initial_payment_val' => 'decimal:2',
    ];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($gym) {
            if (empty($gym->uuid)) {
                $gym->uuid = (string) Str::uuid();
            }
            if (empty($gym->qr_token)) {
                $gym->qr_token = 'GYM-QR-' . strtoupper(Str::slug($gym->slug ?? 'default')) . '-' . strtoupper(Str::random(6));
            }
        });
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'gym_id');
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function packages(): HasMany
    {
        return $this->hasMany(Package::class, 'gym_id');
    }

    public function categories(): HasMany
    {
        return $this->hasMany(Category::class, 'gym_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'gym_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'gym_id');
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class, 'gym_id');
    }

    public function memberProfiles(): HasMany
    {
        return $this->hasMany(MemberProfile::class, 'gym_id');
    }

    public function employeeProfiles(): HasMany
    {
        return $this->hasMany(EmployeeProfile::class, 'gym_id');
    }

    public function lostAndFound(): HasMany
    {
        return $this->hasMany(LostAndFound::class, 'gym_id');
    }
}
