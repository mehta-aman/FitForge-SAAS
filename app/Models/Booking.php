<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Booking extends Model
{
    use HasFactory, BelongsToTenant;

    protected $fillable = [
        'gym_id',
        'user_id',
        'package_id',
        'booking_number',
        'status',
        'start_date',
        'expire_date',
        'total_amount',
        'paid_amount',
        'balance_due',
        'payment_status',
        'notes',
    ];

    protected $casts = [
        'start_date' => 'date',
        'expire_date' => 'date',
        'total_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'balance_due' => 'decimal:2',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(Package::class, 'package_id')->withoutGlobalScope('tenant');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'booking_id')->withoutGlobalScope('tenant');
    }

    public function freezes(): HasMany
    {
        return $this->hasMany(MembershipFreeze::class, 'booking_id')->withoutGlobalScope('tenant');
    }

    public function refundRequests(): HasMany
    {
        return $this->hasMany(RefundRequest::class, 'booking_id')->withoutGlobalScope('tenant');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }

    public function scopeScheduled(Builder $query): Builder
    {
        return $query->where('status', 'scheduled');
    }

    public function scopeFrozen(Builder $query): Builder
    {
        return $query->where('status', 'frozen');
    }
}
