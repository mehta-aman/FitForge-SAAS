<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SaasPlan extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'description',
        'price_monthly',
        'price_quarterly',
        'price_yearly',
        'setup_fee',
        'trial_days',
        'currency',
        'max_members',
        'max_staff',
        'max_branches',
        'storage_limit_mb',
        'has_ai_coach',
        'has_custom_domain',
        'has_webrtc_kiosk',
        'has_api_access',
        'features_json',
        'status',
        'sort_order',
    ];

    protected $casts = [
        'price_monthly' => 'float',
        'price_quarterly' => 'float',
        'price_yearly' => 'float',
        'setup_fee' => 'float',
        'has_ai_coach' => 'boolean',
        'has_custom_domain' => 'boolean',
        'has_webrtc_kiosk' => 'boolean',
        'has_api_access' => 'boolean',
        'features_json' => 'array',
    ];

    public function subscriptions(): HasMany
    {
        return $this->hasMany(SaasSubscription::class, 'saas_plan_id');
    }
}
