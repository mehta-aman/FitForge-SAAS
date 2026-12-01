<?php

namespace App\Http\Controllers;

use App\Models\Gym;
use App\Modules\Tenant\Contracts\GymConfigurationServiceInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class GymConfigurationController extends DashboardController
{
    protected GymConfigurationServiceInterface $configService;

    public function __construct(GymConfigurationServiceInterface $configService)
    {
        $this->configService = $configService;
    }

    /**
     * Return structured facility configuration.
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        if (!$this->configService->canActorManageSettings($user, $gym) && !$this->configService->canActorManageMembershipPolicy($user, $gym)) {
            abort(403, 'Unauthorized: Access restricted to facility administrators.');
        }

        $config = $this->configService->getConfiguration($gym);
        $config['permissions'] = [
            'can_manage_settings' => $this->configService->canActorManageSettings($user, $gym),
            'can_manage_membership_policy' => $this->configService->canActorManageMembershipPolicy($user, $gym),
        ];

        return response()->json([
            'success' => true,
            'data' => $config,
        ]);
    }

    /**
     * Unified facility settings update (handles profile, branding, operations, and membership policy).
     */
    public function update(Request $request): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        $validated = $request->validate([
            // Profile fields
            'name' => 'nullable|string|max:150',
            'slug' => 'nullable|string|max:80',
            'description' => 'nullable|string|max:2000',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:150',
            'address' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'postal_code' => 'nullable|string|max:20',
            'website' => 'nullable|string|max:255',
            'social_links' => 'nullable|array',

            // Branding fields & uploads
            'brand_color' => 'nullable|string|max:20',
            'custom_domain' => 'nullable|string|max:150',
            'logo' => 'nullable|file|max:2048',
            'secondary_logo' => 'nullable|file|max:2048',
            'favicon' => 'nullable|file|max:1024',
            'logo_url' => 'nullable|string|max:500',

            // Operational preferences
            'opening_time' => 'nullable|string|max:10',
            'closing_time' => 'nullable|string|max:10',
            'operating_days' => 'nullable|array',
            'timezone' => 'nullable|string|max:64',
            'currency' => 'nullable|string|max:10',
            'currency_symbol' => 'nullable|string|max:10',
            'weight_unit' => 'nullable|string|in:kg,lbs',
            'height_unit' => 'nullable|string|in:cm,in',

            // Membership deposit rules
            'min_initial_payment_type' => 'nullable|in:percentage,fixed',
            'min_initial_payment_val' => 'nullable|numeric|min:0',
            'require_member_approval' => 'nullable|boolean',
            'allow_online_registration' => 'nullable|boolean',
        ]);

        $canManageSettings = $this->configService->canActorManageSettings($user, $gym);
        $canManageMembership = $this->configService->canActorManageMembershipPolicy($user, $gym);

        $settingsFields = [
            'name', 'slug', 'description', 'address', 'city', 'state', 'postal_code',
            'website', 'social_links', 'phone', 'email', 'brand_color', 'custom_domain',
            'logo', 'secondary_logo', 'favicon', 'logo_url', 'opening_time', 'closing_time',
            'operating_days', 'timezone', 'currency', 'currency_symbol', 'weight_unit', 'height_unit',
        ];

        $isAttemptingSettings = $request->hasAny($settingsFields);
        $isAttemptingMembership = $request->hasAny([
            'min_initial_payment_type', 'min_initial_payment_val', 'require_member_approval', 'allow_online_registration',
        ]);

        if ($isAttemptingSettings && !$canManageSettings) {
            abort(403, 'Unauthorized: Only facility owners can modify facility profile, branding, and operational settings.');
        }

        if ($isAttemptingMembership && !$canManageMembership) {
            abort(403, 'Unauthorized: Access restricted to facility administrators.');
        }

        if (!$canManageSettings && !$canManageMembership) {
            abort(403, 'Unauthorized: Access restricted to facility administrators.');
        }

        // 1. Update Profile (Owner only)
        if ($canManageSettings && ($request->has('name') || $request->has('slug') || $request->has('address') || $request->has('phone') || $request->has('email'))) {
            $this->configService->updateProfile($gym, $validated, $user);
        }

        // 2. Update Branding (Owner only)
        if ($canManageSettings && ($request->has('brand_color') || $request->has('custom_domain') || $request->hasFile('logo') || $request->hasFile('secondary_logo') || $request->hasFile('favicon') || $request->has('logo_url'))) {
            $this->configService->updateBranding(
                $gym,
                $validated,
                $request->file('logo'),
                $request->file('secondary_logo'),
                $request->file('favicon'),
                $user
            );
        }

        // 3. Update Operational Preferences (Owner only)
        if ($canManageSettings && ($request->has('opening_time') || $request->has('closing_time') || $request->has('operating_days') || $request->has('timezone') || $request->has('currency') || $request->has('currency_symbol') || $request->has('weight_unit') || $request->has('height_unit'))) {
            $this->configService->updateOperationalSettings($gym, $validated, $user);
        }

        // 4. Update Membership Deposit Policy (Owner or authorized Manager)
        if ($canManageMembership && ($request->has('min_initial_payment_type') || $request->has('min_initial_payment_val') || $request->has('require_member_approval') || $request->has('allow_online_registration'))) {
            $this->configService->updateMembershipPolicy($gym, $validated, $user);
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => "Facility settings for '{$gym->name}' updated successfully.",
                'data' => $this->configService->getConfiguration($gym->fresh()),
            ]);
        }

        return redirect()->back()->with('success', "Facility settings for '{$gym->name}' updated successfully.");
    }

    /**
     * Dedicated endpoint for membership & deposit policy updates (accessible by Manager).
     */
    public function updateMembershipPolicy(Request $request): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        $validated = $request->validate([
            'min_initial_payment_type' => 'required|in:percentage,fixed',
            'min_initial_payment_val' => 'required|numeric|min:0',
            'require_member_approval' => 'nullable|boolean',
            'allow_online_registration' => 'nullable|boolean',
        ]);

        $this->configService->updateMembershipPolicy($gym, $validated, $user);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => "Membership deposit policies updated successfully.",
                'data' => $this->configService->getConfiguration($gym->fresh()),
            ]);
        }

        return redirect()->back()->with('success', "Membership deposit policies updated successfully.");
    }
}
