<?php

namespace App\Traits;

use App\Exceptions\MissingTenantContextException;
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
        // 1. Automatically scope queries to active tenant (Fail-Closed)
        static::addGlobalScope('tenant', function (Builder $builder) {
            $context = app(TenantContext::class);
            if ($context->hasTenant()) {
                $model = $builder->getModel();
                $table = $model->getTable();
                $builder->where($table . '.gym_id', $context->getTenantId());
            } elseif (!$context->isBypassingTenantScope() && !static::hasExplicitGymIdCondition($builder)) {
                throw new MissingTenantContextException(
                    'Fail-Closed Tenancy Violation: Query executed on tenant model [' . get_class($builder->getModel()) . '] without an active tenant context.'
                );
            }
        });

        // 2. Automatically associate new records with active tenant and prevent gym_id spoofing
        static::creating(function (Model $model) {
            $context = app(TenantContext::class);
            if ($context->isBypassingTenantScope()) {
                return;
            }

            if ($context->hasTenant()) {
                $model->gym_id = $context->getTenantId();
                return;
            }

            // Platform audit records may have gym_id = null
            if (method_exists($model, 'allowsNullTenant') && $model->allowsNullTenant()) {
                return;
            }
            if (property_exists($model, 'allowsNullTenant') && $model->allowsNullTenant) {
                return;
            }

            // If gym_id is explicitly set when running in seeding/fixtures outside tenant context
            if (!empty($model->gym_id)) {
                return;
            }

            throw new MissingTenantContextException(
                'Cannot create tenant model [' . get_class($model) . '] without an active tenant context.'
            );
        });

        // 3. Prevent unauthorized alteration of gym_id after creation
        static::updating(function (Model $model) {
            $context = app(TenantContext::class);
            if ($context->isBypassingTenantScope()) {
                return;
            }

            if ($model->isDirty('gym_id')) {
                $originalGymId = $model->getOriginal('gym_id');
                throw new MissingTenantContextException(
                    "Tenant reassignment prohibited: cannot alter gym_id from [{$originalGymId}] to [{$model->gym_id}] on model [" . get_class($model) . "]."
                );
            }
        });
    }

    /**
     * Determine whether the query builder contains an explicit where clause on gym_id.
     */
    protected static function hasExplicitGymIdCondition(Builder $builder): bool
    {
        $table = $builder->getModel()->getTable();
        $wheres = $builder->getQuery()->wheres ?? [];

        foreach ($wheres as $where) {
            $column = $where['column'] ?? $where['first'] ?? null;
            if ($column === 'gym_id' || $column === "{$table}.gym_id") {
                return true;
            }
        }

        return false;
    }

    /**
     * Retrieve the model for a bound value with tenant scope removed,
     * allowing controllers and policies to evaluate cross-tenant 403 authorization.
     */
    public function resolveRouteBindingQuery($query, $value, $field = null)
    {
        return $query->withoutGlobalScope('tenant')->where($field ?? $this->getRouteKeyName(), $value);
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
