<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuditLog extends Model
{
    use HasFactory, BelongsToTenant;

    public bool $allowsNullTenant = true;

    public $timestamps = false;

    protected $fillable = [
        'gym_id',
        'user_id',
        'actor_role',
        'impersonated_by_id',
        'action',
        'reason',
        'entity_type',
        'entity_id',
        'old_values',
        'new_values',
        'ip_address',
        'user_agent',
        'created_at',
    ];

    protected $casts = [
        'old_values' => 'array',
        'new_values' => 'array',
        'created_at' => 'datetime',
    ];

    /**
     * Prevent mutating or deleting audit logs to guarantee immutable records.
     */
    protected static function booted(): void
    {
        static::updating(function ($model) {
            throw new \BadMethodCallException('Audit logs are immutable and cannot be modified.');
        });

        static::deleting(function ($model) {
            throw new \BadMethodCallException('Audit logs are immutable and cannot be deleted.');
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

    public function impersonatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'impersonated_by_id');
    }
}
