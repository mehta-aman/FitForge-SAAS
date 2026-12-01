<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class GymApplication extends Model
{
    use HasFactory;

    protected $fillable = [
        'uuid',
        'gym_name',
        'slug',
        'business_type',
        'owner_name',
        'owner_email',
        'owner_phone',
        'address',
        'city',
        'state',
        'country',
        'postal_code',
        'saas_plan_id',
        'billing_cycle',
        'quoted_price',
        'currency',
        'application_status',
        'payment_status',
        'payment_method',
        'transaction_reference',
        'proof_attachment_url',
        'admin_notes',
        'rejection_reason',
        'verified_by_user_id',
        'created_gym_id',
        'created_owner_id',
        'reviewed_at',
    ];

    protected $casts = [
        'quoted_price' => 'float',
        'reviewed_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function (GymApplication $app) {
            if (empty($app->uuid)) {
                $app->uuid = (string) Str::uuid();
            }
        });
    }

    public function saasPlan(): BelongsTo
    {
        return $this->belongsTo(SaasPlan::class, 'saas_plan_id');
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by_user_id');
    }

    public function createdGym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'created_gym_id');
    }

    public function createdOwner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_owner_id');
    }

    public function isPendingReview(): bool
    {
        return in_array($this->application_status, ['submitted', 'under_review', 'payment_verification'], true);
    }

    public function isApproved(): bool
    {
        return $this->application_status === 'approved';
    }

    public function isPaid(): bool
    {
        return $this->payment_status === 'paid';
    }
}
