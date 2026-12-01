<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Gym;
use App\Services\PlatformAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class PlatformSettingController extends Controller
{
    /**
     * Feature Flags Management.
     */
    public function featureFlags(): Response
    {
        $flags = Cache::get('platform_feature_flags', [
            'kiosk_webrtc_scanner' => true,
            'financial_shield' => true,
            'biometric_calculator' => true,
            'hevy_workout_engine' => true,
            'subdomain_enforcement' => true,
            'ai_workout_generator' => true,
            'multi_factor_enforcement' => false,
            'public_self_registration' => true,
        ]);

        return Inertia::render('super-admin/platform/feature-flags', [
            'flags' => $flags,
        ]);
    }

    public function updateFeatureFlags(Request $request): RedirectResponse
    {
        $flags = $request->validate([
            'flags' => 'required|array',
        ])['flags'];

        $old = Cache::get('platform_feature_flags', []);
        Cache::forever('platform_feature_flags', $flags);

        PlatformAuditService::log(
            action: 'platform.feature_flags_updated',
            gymId: null,
            oldValues: $old,
            newValues: $flags,
            reason: 'Platform feature flags toggled by Super Admin',
            request: $request
        );

        return back()->with('status', 'Platform feature flags successfully updated.');
    }

    /**
     * Platform Announcements & Global Broadcasts.
     */
    public function announcements(): Response
    {
        $announcement = Cache::get('platform_broadcast_announcement', null);

        return Inertia::render('super-admin/platform/announcements', [
            'announcement' => $announcement,
        ]);
    }

    public function updateAnnouncement(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'message' => 'nullable|string|max:1000',
            'type' => 'required|string|in:info,warning,critical,scheduled_maintenance',
            'expires_at' => 'nullable|date',
            'active' => 'required|boolean',
        ]);

        if (empty($validated['message']) || !$validated['active']) {
            Cache::forget('platform_broadcast_announcement');
            $data = null;
        } else {
            $data = [
                'message' => $validated['message'],
                'type' => $validated['type'],
                'expires_at' => $validated['expires_at'],
                'updated_at' => now()->toIso8601String(),
            ];
            Cache::forever('platform_broadcast_announcement', $data);
        }

        PlatformAuditService::log(
            action: 'platform.announcement_updated',
            gymId: null,
            newValues: $data ?? ['active' => false],
            reason: 'Global platform broadcast announcement updated',
            request: $request
        );

        return back()->with('status', 'Platform broadcast announcement updated.');
    }

    /**
     * AI Management & Token Usage Telemetry.
     */
    public function aiManagement(): Response
    {
        $config = Cache::get('platform_ai_config', [
            'provider' => 'gemini',
            'model' => 'gemini-1.5-pro',
            'workout_generation_enabled' => true,
            'diet_plan_generation_enabled' => true,
            'monthly_token_budget' => 5000000,
            'current_month_tokens_used' => 842100,
        ]);

        return Inertia::render('super-admin/platform/ai', [
            'config' => $config,
        ]);
    }

    public function updateAiSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'provider' => 'required|string|in:gemini,openai,anthropic',
            'model' => 'required|string',
            'workout_generation_enabled' => 'required|boolean',
            'diet_plan_generation_enabled' => 'required|boolean',
            'monthly_token_budget' => 'required|integer|min:100000',
        ]);

        $current = Cache::get('platform_ai_config', ['current_month_tokens_used' => 842100]);
        $validated['current_month_tokens_used'] = $current['current_month_tokens_used'] ?? 0;

        Cache::forever('platform_ai_config', $validated);

        PlatformAuditService::log(
            action: 'platform.ai_config_updated',
            gymId: null,
            newValues: $validated,
            reason: 'Platform AI configuration updated',
            request: $request
        );

        return back()->with('status', 'AI engine configuration saved.');
    }

    /**
     * Notification Templates (Email, SMS, Push).
     */
    public function notifications(): Response
    {
        $templates = Cache::get('platform_notification_templates', [
            'welcome_member' => [
                'subject' => 'Welcome to FitForge!',
                'body' => 'Hi {{name}}, your membership has been activated at {{gym_name}}.',
            ],
            'invoice_paid' => [
                'subject' => 'Payment Receipt - FitForge',
                'body' => 'Hi {{owner_name}}, we received your SaaS subscription payment for {{gym_name}}.',
            ],
            'membership_expiring' => [
                'subject' => 'Membership Expiration Warning',
                'body' => 'Hi {{name}}, your pass expires in {{days}} days. Renew today to avoid interruption.',
            ],
        ]);

        return Inertia::render('super-admin/platform/notifications', [
            'templates' => $templates,
        ]);
    }

    public function updateNotificationTemplate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'template_key' => 'required|string',
            'subject' => 'required|string|max:255',
            'body' => 'required|string',
        ]);

        $templates = Cache::get('platform_notification_templates', []);
        $templates[$validated['template_key']] = [
            'subject' => $validated['subject'],
            'body' => $validated['body'],
        ];

        Cache::forever('platform_notification_templates', $templates);

        PlatformAuditService::log(
            action: 'platform.notification_template_updated',
            gymId: null,
            newValues: $validated,
            reason: "Updated notification template '{$validated['template_key']}'",
            request: $request
        );

        return back()->with('status', "Template '{$validated['template_key']}' saved.");
    }

    /**
     * Domain Management & Subdomain Routing Status.
     */
    public function domains(): Response
    {
        $gymsWithDomains = Gym::whereNotNull('slug')
            ->select(['id', 'name', 'slug', 'custom_domain', 'status', 'created_at'])
            ->latest('id')
            ->paginate(25)
            ->through(fn ($g) => [
                'id' => $g->id,
                'name' => $g->name,
                'subdomain' => "{$g->slug}.fitforge.com",
                'custom_domain' => $g->custom_domain,
                'ssl_status' => 'active',
                'status' => $g->status,
                'created_at' => $g->created_at?->format('d M Y'),
            ]);

        return Inertia::render('super-admin/platform/domains', [
            'domains' => $gymsWithDomains,
            'apex_domain' => config('app.url', 'fitforge.com'),
        ]);
    }

    /**
     * Platform Branding Management.
     */
    public function branding(): Response
    {
        $branding = Cache::get('platform_branding', [
            'platform_name' => 'FitForge Enterprise',
            'support_email' => 'support@fitforge.com',
            'primary_color' => '#10b981',
            'dark_mode_default' => true,
            'whitelabel_footer' => 'Powered by FitForge SaaS Platform Engine',
        ]);

        return Inertia::render('super-admin/platform/branding', [
            'branding' => $branding,
        ]);
    }

    public function updateBranding(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'platform_name' => 'required|string|max:100',
            'support_email' => 'required|email|max:150',
            'primary_color' => 'required|string|max:20',
            'dark_mode_default' => 'required|boolean',
            'whitelabel_footer' => 'required|string|max:255',
        ]);

        Cache::forever('platform_branding', $validated);

        PlatformAuditService::log(
            action: 'platform.branding_updated',
            gymId: null,
            newValues: $validated,
            reason: 'Platform branding defaults updated',
            request: $request
        );

        return back()->with('status', 'Branding configurations saved.');
    }

    /**
     * Platform Integrations & External APIs.
     */
    public function integrations(): Response
    {
        $integrations = Cache::get('platform_integrations', [
            'stripe_enabled' => true,
            'stripe_mode' => 'sandbox',
            'razorpay_enabled' => true,
            'resend_smtp_enabled' => true,
            'twilio_sms_enabled' => false,
            'cloudflare_turnstile_enabled' => true,
        ]);

        return Inertia::render('super-admin/platform/integrations', [
            'integrations' => $integrations,
        ]);
    }

    public function updateIntegrations(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'stripe_enabled' => 'required|boolean',
            'stripe_mode' => 'required|string|in:sandbox,live',
            'razorpay_enabled' => 'required|boolean',
            'resend_smtp_enabled' => 'required|boolean',
            'twilio_sms_enabled' => 'required|boolean',
            'cloudflare_turnstile_enabled' => 'required|boolean',
        ]);

        Cache::forever('platform_integrations', $validated);

        PlatformAuditService::log(
            action: 'platform.integrations_updated',
            gymId: null,
            newValues: $validated,
            reason: 'Payment gateway and communications integrations modified',
            request: $request
        );

        return back()->with('status', 'Integration keys and settings updated.');
    }
}
