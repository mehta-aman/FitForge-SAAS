<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\SaasPlan;
use App\Services\PlatformAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SaasPlanController extends Controller
{
    /**
     * Display all SaaS Subscription Plan Tiers.
     */
    public function index(): Response
    {
        $plans = SaasPlan::withCount(['subscriptions as active_subscriptions_count' => function ($q) {
            $q->where('status', 'active');
        }])->orderBy('sort_order')->get();

        return Inertia::render('super-admin/saas/plans', [
            'plans' => $plans,
        ]);
    }

    /**
     * Store a new SaaS Plan.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'code' => 'required|string|max:50|unique:saas_plans,code',
            'description' => 'nullable|string|max:500',
            'price_monthly' => 'required|numeric|min:0',
            'price_quarterly' => 'nullable|numeric|min:0',
            'price_yearly' => 'nullable|numeric|min:0',
            'setup_fee' => 'nullable|numeric|min:0',
            'trial_days' => 'required|integer|min:0',
            'currency' => 'required|string|max:10',
            'max_members' => 'required|integer',
            'max_staff' => 'required|integer',
            'max_branches' => 'required|integer',
            'storage_limit_mb' => 'required|integer|min:256',
            'has_ai_coach' => 'boolean',
            'has_custom_domain' => 'boolean',
            'has_webrtc_kiosk' => 'boolean',
            'has_api_access' => 'boolean',
        ]);

        $plan = SaasPlan::create($validated);

        PlatformAuditService::log(
            action: 'saas_plan.created',
            entity: $plan,
            newValues: $validated,
            reason: 'New SaaS subscription plan tier created',
            request: $request
        );

        return back()->with('status', "SaaS Plan '{$plan->name}' created successfully.");
    }

    /**
     * Update an existing SaaS Plan.
     */
    public function update(Request $request, SaasPlan $plan): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'code' => 'required|string|max:50|unique:saas_plans,code,' . $plan->id,
            'description' => 'nullable|string|max:500',
            'price_monthly' => 'required|numeric|min:0',
            'price_quarterly' => 'nullable|numeric|min:0',
            'price_yearly' => 'nullable|numeric|min:0',
            'setup_fee' => 'nullable|numeric|min:0',
            'trial_days' => 'required|integer|min:0',
            'currency' => 'required|string|max:10',
            'max_members' => 'required|integer',
            'max_staff' => 'required|integer',
            'max_branches' => 'required|integer',
            'storage_limit_mb' => 'required|integer|min:256',
            'has_ai_coach' => 'boolean',
            'has_custom_domain' => 'boolean',
            'has_webrtc_kiosk' => 'boolean',
            'has_api_access' => 'boolean',
            'status' => 'required|string|in:active,archived',
        ]);

        $oldValues = $plan->toArray();
        $plan->update($validated);

        PlatformAuditService::log(
            action: 'saas_plan.updated',
            entity: $plan,
            oldValues: $oldValues,
            newValues: $validated,
            reason: 'SaaS subscription plan tier modified',
            request: $request
        );

        return back()->with('status', "SaaS Plan '{$plan->name}' updated.");
    }

    /**
     * Display Feature Entitlements Matrix.
     */
    public function entitlements(): Response
    {
        $plans = SaasPlan::where('status', 'active')->orderBy('sort_order')->get();

        $entitlements = [
            [
                'feature' => 'Kiosk WebRTC Scanner',
                'description' => 'Automated barcode / QR turnstile access control',
                'category' => 'Operations',
                'plans' => [
                    'starter' => true,
                    'pro' => true,
                    'enterprise' => true,
                ],
            ],
            [
                'feature' => 'Custom Domain Routing',
                'description' => 'Map custom apex or subdomains directly to facility',
                'category' => 'Branding',
                'plans' => [
                    'starter' => false,
                    'pro' => true,
                    'enterprise' => true,
                ],
            ],
            [
                'feature' => 'AI Biometric & Habit Coach',
                'description' => 'Automated workout suggestions & body composition analytics',
                'category' => 'AI & Coaching',
                'plans' => [
                    'starter' => false,
                    'pro' => true,
                    'enterprise' => true,
                ],
            ],
            [
                'feature' => 'Multi-Branch Franchise Architecture',
                'description' => 'Manage multiple gym facilities under one corporate account',
                'category' => 'Enterprise',
                'plans' => [
                    'starter' => false,
                    'pro' => false,
                    'enterprise' => true,
                ],
            ],
            [
                'feature' => 'REST API & Webhooks Access',
                'description' => 'Direct programmatic integration with external biometric sensors & turnstiles',
                'category' => 'Integrations',
                'plans' => [
                    'starter' => false,
                    'pro' => true,
                    'enterprise' => true,
                ],
            ],
        ];

        return Inertia::render('super-admin/saas/entitlements', [
            'plans' => $plans,
            'entitlements' => $entitlements,
        ]);
    }
}
