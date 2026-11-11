<?php

namespace App\Traits;

use App\Models\Gym;
use App\Services\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

trait BelongsToTenant
{
    /**
     * Boot the BelongsToTenant trait.
     */
    protected static function bootBelongsToTenant(): void
    {
        // 1. Automatically scope queries to active tenant
        static::addGlobalScope('tenant', function (Builder $builder) {
            $context = app(TenantContext::class);
            if ($context->hasTenant()) {
                $model = $builder->getModel();
                $table = $model->getTable();
                $builder->where($table . '.gym_id', $context->getTenantId());
            }
        });

        // 2. Automatically associate new records with active tenant
        static::creating(function (Model $model) {
            $context = app(TenantContext::class);
            if ($context->hasTenant() && empty($model->gym_id)) {
                $model->gym_id = $context->getTenantId();
            }
        });
    }

    /**
     * Relationship to Gym tenant.
     */
    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    /**
     * Query scope to bypass tenant global scope.
     */
    public function scopeWithoutTenant(Builder $query): Builder
    {
        return $query->withoutGlobalScope('tenant');
    }

    /**
     * Query scope to query explicitly for a given tenant ID.
     */
    public function scopeForTenant(Builder $query, int $gymId): Builder
    {
        return $query->withoutGlobalScope('tenant')->where($this->getTable() . '.gym_id', $gymId);
    }
}
