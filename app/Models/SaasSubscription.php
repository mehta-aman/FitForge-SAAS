<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SaasSubscription extends Model
{
    use HasFactory;

    protected $fillable = [
        'gym_id',
        'saas_plan_id',
        'subscription_code',
        'billing_interval',
        'status',
        'starts_at',
        'current_period_starts_at',
        'current_period_ends_at',
        'trial_ends_at',
        'grace_period_ends_at',
        'custom_monthly_price',
        'assigned_by_user_id',
        'notes',
    ];

    protected $casts = [
        'starts_at' => 'date',
        'current_period_starts_at' => 'date',
        'current_period_ends_at' => 'date',
        'trial_ends_at' => 'date',
        'grace_period_ends_at' => 'date',
        'custom_monthly_price' => 'float',
    ];

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(SaasPlan::class, 'saas_plan_id');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(SaasInvoice::class, 'saas_subscription_id');
    }

    public function assignedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by_user_id');
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function isTrialing(): bool
    {
        return in_array($this->status, ['trialing', 'trial'], true);
    }

    public function isSuspended(): bool
    {
        return in_array($this->status, ['suspended', 'paused'], true);
    }

    public function isPastDue(): bool
    {
        return $this->status === 'past_due';
    }

    public function isCancelled(): bool
    {
        return $this->status === 'cancelled';
    }

    public function isExpired(): bool
    {
        return $this->status === 'expired';
    }
}
