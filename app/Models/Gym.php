<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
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
        'secondary_logo_url',
        'favicon_url',
        'brand_color',
        'timezone',
        'currency',
        'currency_symbol',
        'opening_time',
        'closing_time',
        'operating_days',
        'weight_unit',
        'height_unit',
        'require_member_approval',
        'allow_online_registration',
        'min_initial_payment_type',
        'min_initial_payment_val',
        'address',
        'city',
        'state',
        'postal_code',
        'description',
        'website',
        'social_links',
        'phone',
        'email',
        'status',
        'qr_token',
        'settings',
    ];

    protected $casts = [
        'settings' => 'array',
        'social_links' => 'array',
        'operating_days' => 'array',
        'require_member_approval' => 'boolean',
        'allow_online_registration' => 'boolean',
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
            if (empty($gym->operating_days)) {
                $gym->operating_days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            }
        });
    }

    public function getOperatingDaysAttribute($value): array
    {
        if (is_array($value)) {
            return $value;
        }
        if (is_string($value)) {
            $decoded = json_decode($value, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }
        return ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'gym_id');
    }

    public function gymUsers(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(User::class, 'gym_user')
            ->withPivot('role', 'status', 'joined_at')
            ->withTimestamps();
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function packages(): HasMany
    {
        return $this->hasMany(Package::class, 'gym_id')->withoutGlobalScope('tenant');
    }

    public function categories(): HasMany
    {
        return $this->hasMany(Category::class, 'gym_id')->withoutGlobalScope('tenant');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'gym_id')->withoutGlobalScope('tenant');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'gym_id')->withoutGlobalScope('tenant');
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class, 'gym_id')->withoutGlobalScope('tenant');
    }

    public function memberProfiles(): HasMany
    {
        return $this->hasMany(MemberProfile::class, 'gym_id')->withoutGlobalScope('tenant');
    }

    public function employeeProfiles(): HasMany
    {
        return $this->hasMany(EmployeeProfile::class, 'gym_id')->withoutGlobalScope('tenant');
    }

    public function lostAndFound(): HasMany
    {
        return $this->hasMany(LostAndFound::class, 'gym_id')->withoutGlobalScope('tenant');
    }

    public function saasSubscriptions(): HasMany
    {
        return $this->hasMany(SaasSubscription::class, 'gym_id');
    }

    public function saasSubscription(): HasOne
    {
        return $this->hasOne(SaasSubscription::class, 'gym_id')->latestOfMany();
    }

    public function saasInvoices(): HasMany
    {
        return $this->hasMany(SaasInvoice::class, 'gym_id');
    }

    public function saasPayments(): HasMany
    {
        return $this->hasMany(SaasPayment::class, 'gym_id');
    }

    public function supportTickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class, 'gym_id');
    }

    public function kiosks(): HasMany
    {
        return $this->hasMany(Kiosk::class, 'gym_id')->withoutGlobalScope('tenant');
    }
}
