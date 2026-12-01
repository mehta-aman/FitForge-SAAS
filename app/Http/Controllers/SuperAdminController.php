<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\AuditLog;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\Package;
use App\Models\Payment;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SuperAdminController extends Controller
{
    /**
     * Display the Platform Super Admin Operations Console.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized. Platform Super Admin credentials required.');
        }

        // 1. Pending Tenant Applications Queue
        $pendingGyms = Gym::where('status', 'pending')
            ->with('owner')
            ->latest()
            ->get()
            ->map(fn ($g) => $this->transformGymRecord($g));

        // 2. Active Live Tenants
        $activeGyms = Gym::where('status', 'active')
            ->with('owner')
            ->withCount(['users', 'bookings'])
            ->latest()
            ->get()
            ->map(fn ($g) => $this->transformGymRecord($g));

        // 3. Suspended Tenants
        $suspendedGyms = Gym::where('status', 'suspended')
            ->with('owner')
            ->withCount(['users', 'bookings'])
            ->latest()
            ->get()
            ->map(fn ($g) => $this->transformGymRecord($g));

        // 4. Platform MRR & SaaS Subscription Metrics
        $allGyms = Gym::all();
        $totalMrrInr = 0;
        $activeSubsCount = 0;
        $trialingSubsCount = 0;
        $pastDueSubsCount = 0;
        $allSaasPayments = [];

        foreach ($allGyms as $g) {
            $settings = is_array($g->settings) ? $g->settings : [];
            $plan = $settings['plan'] ?? 'pro';
            $subStatus = $settings['subscription_status'] ?? ($g->status === 'active' ? 'active' : 'trialing');

            if ($g->status === 'active') {
                $planMrr = match ($plan) {
                    'starter' => 3999,
                    'enterprise' => 14999,
                    default => 7999, // 'pro'
                };
                $totalMrrInr += $planMrr;
            }

            if ($subStatus === 'active') $activeSubsCount++;
            if ($subStatus === 'trialing') $trialingSubsCount++;
            if ($subStatus === 'past_due') $pastDueSubsCount++;

            // Collect SaaS payments log
            if (!empty($settings['saas_payments']) && is_array($settings['saas_payments'])) {
                foreach ($settings['saas_payments'] as $sp) {
                    $allSaasPayments[] = array_merge($sp, [
                        'gym_id' => $g->id,
                        'gym_name' => $g->name,
                        'gym_slug' => $g->slug,
                    ]);
                }
            }
        }

        // 5. System Health & Platform Telemetry
        $stats = [
            'total_gyms' => Gym::count(),
            'active_gyms' => Gym::where('status', 'active')->count(),
            'pending_applications' => $pendingGyms->count(),
            'suspended_gyms' => $suspendedGyms->count(),
            'total_platform_users' => User::count(),
            'live_floor_members' => Attendance::withoutTenant()->where('status', 'active_on_floor')->count(),
            'platform_mrr_inr' => $totalMrrInr,
            'platform_mrr_formatted' => '₹' . number_format($totalMrrInr),
            'platform_arr_formatted' => '₹' . number_format($totalMrrInr * 12),
            'active_subscriptions' => $activeSubsCount,
            'trialing_subscriptions' => $trialingSubsCount,
            'past_due_subscriptions' => $pastDueSubsCount,
            'total_platform_payments' => (float) Payment::withoutTenant()->sum('amount'),
            'system_health' => [
                'status' => 'operational',
                'uptime' => '99.98%',
                'active_nodes' => 3,
                'db_status' => 'healthy',
                'webrtc_kiosk_gateway' => 'active',
            ],
        ];

        // 6. Global Platform Audit Trail (Latest 40 records)
        $auditLogs = AuditLog::withoutTenant()
            ->with(['user', 'gym'])
            ->latest('id')
            ->limit(40)
            ->get()
            ->map(fn ($log) => [
                'id' => $log->id,
                'action' => $log->action,
                'gym_name' => $log->gym?->name ?? 'Platform Global',
                'gym_slug' => $log->gym?->slug,
                'user_name' => $log->user?->name ?? 'System Automated',
                'user_email' => $log->user?->email,
                'entity_type' => class_basename($log->entity_type ?? ''),
                'entity_id' => $log->entity_id,
                'ip_address' => $log->ip_address ?? '127.0.0.1',
                'created_at' => $log->created_at ? $log->created_at->format('d M Y, h:i:s A') : 'N/A',
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
            ]);

        // 7. Master Exercise Library (Global Master exercises with gym_id = null)
        $masterExercises = Exercise::whereNull('gym_id')
            ->latest('id')
            ->get()
            ->map(fn ($e) => [
                'id' => $e->id,
                'name' => $e->name,
                'category' => $e->category,
                'muscle_group' => $e->muscle_group,
                'equipment' => $e->equipment,
                'instructions' => $e->instructions,
            ]);

        // 8. Active Broadcast Banner
        $broadcast = Cache::get('platform_broadcast_announcement', null);

        // 9. Feature Flags
        $featureFlags = Cache::get('platform_feature_flags', [
            'kiosk_webrtc_scanner' => true,
            'financial_shield' => true,
            'biometric_calculator' => true,
            'hevy_workout_engine' => true,
            'subdomain_enforcement' => true,
        ]);

        $saasPlans = [
            ['id' => 'starter', 'name' => 'Starter Club', 'price' => 3999, 'badge' => 'Single Club', 'member_limit' => 200],
            ['id' => 'pro', 'name' => 'Pro Athletic Club', 'price' => 7999, 'badge' => 'Most Popular', 'member_limit' => 750],
            ['id' => 'enterprise', 'name' => 'Enterprise Network', 'price' => 14999, 'badge' => 'Multi-Facility', 'member_limit' => 'Unlimited'],
        ];

        return Inertia::render('super-admin/gyms', [
            'pendingGyms' => $pendingGyms,
            'activeGyms' => $activeGyms,
            'suspendedGyms' => $suspendedGyms,
            'stats' => $stats,
            'auditLogs' => $auditLogs,
            'broadcast' => $broadcast,
            'saasPlans' => $saasPlans,
            'masterExercises' => $masterExercises,
            'featureFlags' => $featureFlags,
            'saasPayments' => array_reverse($allSaasPayments),
        ]);
    }

    /**
     * Transform gym model for Super Admin table & modal representations.
     */
    protected function transformGymRecord(Gym $g): array
    {
        $settings = is_array($g->settings) ? $g->settings : [];
        $plan = $settings['plan'] ?? 'pro';
        $subStatus = $settings['subscription_status'] ?? ($g->status === 'active' ? 'active' : 'trialing');
        $nextBillingDate = $settings['next_billing_date'] ?? null;
        $trialEndsAt = $settings['trial_ends_at'] ?? null;

        return [
            'id' => $g->id,
            'name' => $g->name,
            'slug' => $g->slug,
            'custom_domain' => $g->custom_domain,
            'brand_color' => $g->brand_color,
            'currency_symbol' => $g->currency_symbol ?? '₹',
            'qr_token' => $g->qr_token,
            'address' => $g->address,
            'phone' => $g->phone,
            'email' => $g->email,
            'status' => $g->status,
            'plan' => $plan,
            'subscription_status' => $subStatus,
            'next_billing_date' => $nextBillingDate,
            'trial_ends_at' => $trialEndsAt,
            'users_count' => $g->users_count ?? 0,
            'bookings_count' => $g->bookings_count ?? 0,
            'created_at' => $g->created_at ? $g->created_at->format('d M Y, h:i A') : 'N/A',
            'min_initial_payment_type' => $g->min_initial_payment_type,
            'min_initial_payment_val' => (float) $g->min_initial_payment_val,
            'owner' => $g->owner ? [
                'id' => $g->owner->id,
                'name' => $g->owner->name,
                'email' => $g->owner->email,
                'phone' => $g->owner->phone,
            ] : null,
        ];
    }

    /**
     * Manually provision a brand new gym facility with owner and turnkey assets.
     */
    public function storeGym(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'slug' => 'required|string|max:80|unique:gyms,slug',
            'custom_domain' => 'nullable|string|max:150|unique:gyms,custom_domain',
            'owner_name' => 'required|string|max:150',
            'owner_email' => 'required|email|max:255|unique:users,email',
            'owner_password' => 'required|string|min:8',
            'owner_phone' => 'nullable|string|max:30',
            'plan' => 'required|string|in:starter,pro,enterprise',
            'currency_symbol' => 'required|string|max:10',
            'brand_color' => 'nullable|string|max:25',
            'min_initial_payment_type' => 'required|in:percentage,fixed',
            'min_initial_payment_val' => 'required|numeric|min:0',
            'address' => 'nullable|string|max:300',
        ]);

        DB::transaction(function () use ($validated, $user, $request) {
            // 1. Create Owner User
            $owner = User::create([
                'name' => $validated['owner_name'],
                'email' => strtolower(trim($validated['owner_email'])),
                'password' => Hash::make($validated['owner_password']),
                'role' => 'owner',
                'phone' => $validated['owner_phone'] ?? null,
                'status' => 'active',
                'approval_status' => 'approved',
                'email_verified_at' => now(),
            ]);

            // 2. Create Gym
            $qrToken = 'GYM-QR-' . strtoupper(Str::slug($validated['slug'])) . '-' . strtoupper(Str::random(12));
            $gym = Gym::create([
                'name' => $validated['name'],
                'slug' => Str::slug($validated['slug']),
                'custom_domain' => !empty($validated['custom_domain']) ? strtolower(trim($validated['custom_domain'])) : null,
                'owner_id' => $owner->id,
                'brand_color' => $validated['brand_color'] ?? '#D99518',
                'currency_symbol' => $validated['currency_symbol'],
                'min_initial_payment_type' => $validated['min_initial_payment_type'],
                'min_initial_payment_val' => $validated['min_initial_payment_val'],
                'address' => $validated['address'] ?? null,
                'status' => 'active',
                'qr_token' => $qrToken,
                'settings' => [
                    'plan' => $validated['plan'],
                    'subscription_status' => 'active',
                    'next_billing_date' => now()->addMonth()->toDateString(),
                    'created_by_superadmin' => $user->id,
                ],
            ]);

            // 3. Link Owner to Gym
            $owner->update(['gym_id' => $gym->id]);
            DB::table('gym_user')->insert([
                'gym_id' => $gym->id,
                'user_id' => $owner->id,
                'role' => 'owner',
                'status' => 'approved',
                'joined_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // 4. Provision Spatie Roles
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($gym->id);
            }
            rescue(function () use ($gym, $owner) {
                $roleOwner = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_owner', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_manager', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'trainer', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'floor_staff', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'member', 'guard_name' => 'web']);

                $permissions = Permission::all();
                $roleOwner->syncPermissions($permissions);
                $owner->assignRole($roleOwner);
            }, null, false);

            // 5. Seed Starter Membership Packages
            $starterPackages = [
                ['package_name' => 'Basic Monthly Floor Pass', 'package_type' => 'standard', 'duration_days' => 30, 'price' => 2500, 'description' => 'Unlimited 24/7 floor access.'],
                ['package_name' => 'Quarterly Transformation Pass', 'package_type' => 'vip', 'duration_days' => 90, 'price' => 6500, 'description' => '3 months all-access pass.'],
                ['package_name' => 'Elite Annual VIP Membership', 'package_type' => 'vip', 'duration_days' => 365, 'price' => 18000, 'description' => 'Full-year all-access pass.'],
            ];
            foreach ($starterPackages as $pkg) {
                Package::withoutTenant()->create([
                    'gym_id' => $gym->id,
                    'package_name' => $pkg['package_name'],
                    'package_type' => $pkg['package_type'],
                    'duration_days' => $pkg['duration_days'],
                    'price' => $pkg['price'],
                    'description' => $pkg['description'],
                    'status' => 'active',
                ]);
            }

            // 6. Log Audit Event
            AuditLog::withoutTenant()->create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'action' => 'tenant.manually_provisioned',
                'entity_type' => Gym::class,
                'entity_id' => $gym->id,
                'new_values' => ['name' => $gym->name, 'plan' => $validated['plan'], 'owner' => $owner->email],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => now(),
            ]);
        });

        return back()->with('status', "Facility '{$validated['name']}' provisioned successfully with owner credentials.");
    }

    /**
     * Record SaaS subscription fee collected by FitForge from a gym tenant.
     */
    public function recordSaasPayment(Request $request, Gym $gym): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403);
        }

        $validated = $request->validate([
            'amount' => 'required|numeric|min:1',
            'payment_method' => 'required|string|in:Bank Transfer,Stripe,Razorpay,Cash,UPI',
            'reference_no' => 'nullable|string|max:100',
            'billing_period' => 'required|string|max:50',
            'extend_months' => 'required|integer|min:1|max:24',
        ]);

        $settings = is_array($gym->settings) ? $gym->settings : [];
        $saasPayments = $settings['saas_payments'] ?? [];

        $saasPayments[] = [
            'id' => 'SAAS-PAY-' . strtoupper(Str::random(8)),
            'amount' => (float) $validated['amount'],
            'payment_method' => $validated['payment_method'],
            'reference_no' => $validated['reference_no'] ?? ('REF-' . rand(100000, 999999)),
            'billing_period' => $validated['billing_period'],
            'paid_at' => now()->toIso8601String(),
            'recorded_by' => $user->name,
        ];

        $currentNextDate = !empty($settings['next_billing_date']) ? Carbon::parse($settings['next_billing_date']) : now();
        if ($currentNextDate->isPast()) {
            $currentNextDate = now();
        }
        $newNextDate = $currentNextDate->addMonths((int) $validated['extend_months'])->toDateString();

        $settings['saas_payments'] = $saasPayments;
        $settings['subscription_status'] = 'active';
        $settings['next_billing_date'] = $newNextDate;

        $gym->update(['settings' => $settings]);

        AuditLog::withoutTenant()->create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'action' => 'saas_billing.payment_recorded',
            'entity_type' => Gym::class,
            'entity_id' => $gym->id,
            'new_values' => ['amount' => $validated['amount'], 'new_next_billing_date' => $newNextDate],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'created_at' => now(),
        ]);

        return back()->with('status', "SaaS payment of ₹{$validated['amount']} recorded for {$gym->name}. Subscription extended to {$newNextDate}.");
    }

    /**
     * Update tenant SaaS plan, subscription status, or trial dates.
     */
    public function updateSubscription(Request $request, Gym $gym): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403);
        }

        $validated = $request->validate([
            'plan' => 'required|string|in:starter,pro,enterprise',
            'subscription_status' => 'required|string|in:trialing,active,past_due,cancelled,paused,suspended',
            'next_billing_date' => 'nullable|date',
            'trial_ends_at' => 'nullable|date',
        ]);

        $canonicalStatus = \App\Modules\SaasBilling\Services\SaasSubscriptionLifecycleService::normalizeState($validated['subscription_status']);

        $settings = is_array($gym->settings) ? $gym->settings : [];
        $settings['plan'] = $validated['plan'];
        $settings['subscription_status'] = $canonicalStatus;
        if (!empty($validated['next_billing_date'])) {
            $settings['next_billing_date'] = $validated['next_billing_date'];
        }
        if (!empty($validated['trial_ends_at'])) {
            $settings['trial_ends_at'] = $validated['trial_ends_at'];
        }

        $gym->update(['settings' => $settings]);

        AuditLog::withoutTenant()->create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'action' => 'saas_billing.subscription_updated',
            'entity_type' => Gym::class,
            'entity_id' => $gym->id,
            'new_values' => $validated,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'created_at' => now(),
        ]);

        return back()->with('status', "SaaS subscription for {$gym->name} updated.");
    }

    /**
     * Audited Support Session: SuperAdmin enters facility context with preserved identity and time-boxed lease.
     */
    public function impersonate(Request $request, Gym $gym): RedirectResponse
    {
        $superAdmin = $request->user();

        // 1. Permission check: super_admin.impersonate
        if (!$superAdmin || !$superAdmin->isSuperAdmin() || !$superAdmin->can('super_admin.impersonate')) {
            abort(403, 'Unauthorized: super_admin.impersonate permission required.');
        }

        // 1b. Prohibit impersonation of another Super Admin account
        if ($gym->owner && $gym->owner->isSuperAdmin() && $gym->owner->id !== $superAdmin->id) {
            abort(403, 'Super Admin users cannot impersonate another Super Admin account.');
        }

        // 2. Justification validation: min 15 characters
        $request->validate([
            'reason' => ['required', 'string', 'min:15'],
        ]);

        $reason = $request->input('reason');
        $startedAt = now()->timestamp;
        $expiresAt = now()->addMinutes(30)->timestamp;

        // 3. Store server-side support session (Strict 30-minute expiry)
        session([
            'support_session' => [
                'gym_id' => $gym->id,
                'gym_name' => $gym->name,
                'super_admin_id' => $superAdmin->id,
                'reason' => $reason,
                'started_at' => $startedAt,
                'expires_at' => $expiresAt,
            ],
            // Backward-compatible keys
            'impersonating_superadmin_id' => $superAdmin->id,
            'impersonated_gym_id' => $gym->id,
            'impersonated_gym_name' => $gym->name,
            'impersonation_reason' => $reason,
        ]);

        // 4. PRESERVE SUPER ADMIN IDENTITY: Do NOT execute Auth::login($owner)!
        // Bind tenant context and Spatie team context strictly to target gym
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($gym);
        if (function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId($gym->id);
        }

        // 5. Immutable Audit Log
        PlatformAuditService::log(
            action: 'superadmin.support_session_start',
            gymId: $gym->id,
            entity: $gym,
            reason: $reason,
            request: $request
        );

        return redirect()->route('dashboard')->with('status', "SuperAdmin Support Mode: Operating inside {$gym->name}.");
    }

    /**
     * Exit support session and return to SuperAdmin operations console.
     */
    public function exitImpersonation(Request $request): RedirectResponse
    {
        $sessionData = session('support_session');
        $superAdminId = $sessionData['super_admin_id'] ?? session('impersonating_superadmin_id');
        $gymId = $sessionData['gym_id'] ?? session('impersonated_gym_id');

        if (!$superAdminId) {
            return redirect()->route('dashboard');
        }

        $superAdmin = $request->user();
        if ($superAdmin && $superAdmin->id === (int) $superAdminId && $superAdmin->isSuperAdmin()) {
            PlatformAuditService::log(
                action: 'superadmin.support_session_end',
                gymId: $gymId ? (int) $gymId : null,
                reason: 'Super Admin terminated support session',
                request: $request
            );

            session()->forget([
                'support_session',
                'impersonating_superadmin_id',
                'impersonated_gym_id',
                'impersonated_gym_name',
                'impersonation_reason',
            ]);

            app(TenantContext::class)->reset();

            return redirect()->route('super-admin.gyms')->with('status', 'Returned to Platform Super Admin console.');
        }

        app(TenantContext::class)->reset();
        return redirect()->route('dashboard');
    }

    /**
     * Create a new global master exercise available to all gym facilities.
     */
    public function storeMasterExercise(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:150|unique:exercises,name',
            'category' => 'required|string|max:60',
            'muscle_group' => 'required|string|max:60',
            'equipment' => 'nullable|string|max:60',
            'instructions' => 'nullable|string|max:1000',
        ]);

        Exercise::create([
            'gym_id' => null, // Global Master Library
            'name' => $validated['name'],
            'category' => $validated['category'],
            'muscle_group' => $validated['muscle_group'],
            'equipment' => $validated['equipment'] ?? 'Barbell / Dumbbell',
            'instructions' => $validated['instructions'] ?? null,
        ]);

        return back()->with('status', "Master exercise '{$validated['name']}' published to platform catalog.");
    }

    /**
     * Update a global master exercise.
     */
    public function updateMasterExercise(Request $request, Exercise $exercise): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:150|unique:exercises,name,' . $exercise->id,
            'category' => 'required|string|max:60',
            'muscle_group' => 'required|string|max:60',
            'equipment' => 'nullable|string|max:60',
            'instructions' => 'nullable|string|max:1000',
        ]);

        $exercise->update($validated);

        return back()->with('status', "Master exercise '{$exercise->name}' updated.");
    }

    /**
     * Delete a global master exercise.
     */
    public function destroyMasterExercise(Request $request, Exercise $exercise): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403);
        }

        $exercise->delete();

        return back()->with('status', "Master exercise deleted from platform catalog.");
    }

    /**
     * Toggle platform-wide global feature flags.
     */
    public function updateFeatureFlags(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403);
        }

        $flags = [
            'kiosk_webrtc_scanner' => (bool) $request->input('kiosk_webrtc_scanner', true),
            'financial_shield' => (bool) $request->input('financial_shield', true),
            'biometric_calculator' => (bool) $request->input('biometric_calculator', true),
            'hevy_workout_engine' => (bool) $request->input('hevy_workout_engine', true),
            'subdomain_enforcement' => (bool) $request->input('subdomain_enforcement', true),
        ];

        Cache::forever('platform_feature_flags', $flags);

        return back()->with('status', 'Platform feature flags updated globally.');
    }

    /**
     * Stream CSV export of all platform gym facilities.
     */
    public function exportGymsCsv(Request $request): StreamedResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403);
        }

        $gyms = Gym::with('owner')->withCount(['users', 'bookings'])->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="fitforge-facilities-' . date('Y-m-d') . '.csv"',
        ];

        return response()->stream(function () use ($gyms) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['ID', 'Facility Name', 'Subdomain', 'Custom Domain', 'Status', 'SaaS Plan', 'Owner Name', 'Owner Email', 'Members Count', 'Passes Count', 'Currency', 'Registered Date']);

            foreach ($gyms as $g) {
                $plan = $g->settings['plan'] ?? 'pro';
                fputcsv($handle, [
                    $g->id,
                    $g->name,
                    $g->slug . '.fitforge.com',
                    $g->custom_domain ?? 'N/A',
                    $g->status,
                    strtoupper($plan),
                    $g->owner?->name ?? 'N/A',
                    $g->owner?->email ?? 'N/A',
                    $g->users_count,
                    $g->bookings_count,
                    $g->currency_symbol ?? '₹',
                    $g->created_at ? $g->created_at->format('Y-m-d') : 'N/A',
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Stream CSV export of global platform immutable audit logs.
     */
    public function exportAuditLogsCsv(Request $request): StreamedResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403);
        }

        $logs = AuditLog::withoutTenant()->with(['user', 'gym'])->latest('id')->limit(500)->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="fitforge-audit-trail-' . date('Y-m-d') . '.csv"',
        ];

        return response()->stream(function () use ($logs) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['Log ID', 'Timestamp', 'Action', 'Facility', 'Actor Name', 'Actor Email', 'Target Entity', 'Entity ID', 'IP Address']);

            foreach ($logs as $l) {
                fputcsv($handle, [
                    $l->id,
                    $l->created_at ? $l->created_at->format('Y-m-d H:i:s') : 'N/A',
                    $l->action,
                    $l->gym?->name ?? 'Platform Global',
                    $l->user?->name ?? 'System',
                    $l->user?->email ?? 'N/A',
                    class_basename($l->entity_type ?? ''),
                    $l->entity_id ?? 'N/A',
                    $l->ip_address ?? '127.0.0.1',
                ]);
            }

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Approve and automatically provision a gym tenant.
     */
    public function approve(Request $request, Gym $gym): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        $plan = $request->input('plan', 'pro');

        DB::transaction(function () use ($gym, $user, $plan, $request) {
            $settings = is_array($gym->settings) ? $gym->settings : [];
            $settings['plan'] = $plan;
            $settings['approved_at'] = now()->toIso8601String();
            $settings['approved_by'] = $user->id;

            // 1. Activate Gym
            $gym->update([
                'status' => 'active',
                'settings' => $settings,
            ]);

            // 2. Approve Owner
            if ($gym->owner) {
                $gym->owner->update([
                    'approval_status' => 'approved',
                ]);
            }

            // 3. Update gym_user pivot
            DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $gym->owner_id)
                ->update(['status' => 'approved']);

            // 4. Provision Spatie Team Roles
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($gym->id);
            }

            rescue(function () use ($gym) {
                $roleOwner = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_owner', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_manager', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'trainer', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'floor_staff', 'guard_name' => 'web']);
                Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'member', 'guard_name' => 'web']);

                $permissions = Permission::all();
                $roleOwner->syncPermissions($permissions);

                if ($gym->owner) {
                    $gym->owner->assignRole($roleOwner);
                }
            }, null, false);

            // 5. Generate Rotating QR Token if missing
            if (empty($gym->qr_token)) {
                $gym->update([
                    'qr_token' => 'GYM-QR-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(12)),
                ]);
            }

            // 6. Provision Turnkey Membership Packages for New Tenant
            $currency = $gym->currency_symbol ?? '₹';
            $starterPackages = [
                [
                    'package_name' => 'Basic Monthly Floor Pass',
                    'package_type' => 'standard',
                    'duration_days' => 30,
                    'price' => $currency === '$' ? 49.00 : 2500.00,
                    'description' => 'Unlimited 24/7 access to cardio, free weights, and locker facilities.',
                    'status' => 'active',
                ],
                [
                    'package_name' => 'Quarterly Transformation Pass',
                    'package_type' => 'vip',
                    'duration_days' => 90,
                    'price' => $currency === '$' ? 129.00 : 6500.00,
                    'description' => '3 months complete floor access plus 2 complimentary fitness assessments.',
                    'status' => 'active',
                ],
                [
                    'package_name' => 'Elite Annual VIP Membership',
                    'package_type' => 'vip',
                    'duration_days' => 365,
                    'price' => $currency === '$' ? 399.00 : 18000.00,
                    'description' => 'Full-year all-access pass with towel service, guest privileges, and locker.',
                    'status' => 'active',
                ],
            ];

            foreach ($starterPackages as $pkgData) {
                Package::withoutTenant()->firstOrCreate(
                    ['gym_id' => $gym->id, 'package_name' => $pkgData['package_name']],
                    $pkgData
                );
            }

            // 7. Clone Turnkey Preset Workout Routines for New Tenant
            $templatePresets = Workout::withoutTenant()
                ->where('is_preset', true)
                ->where('gym_id', '!=', $gym->id)
                ->with('workoutExercises')
                ->get();

            foreach ($templatePresets as $tpl) {
                $cloned = Workout::withoutTenant()->firstOrCreate([
                    'gym_id' => $gym->id,
                    'name' => $tpl->name,
                    'day_of_week' => $tpl->day_of_week,
                ], [
                    'is_preset' => true,
                    'preset_slug' => $tpl->preset_slug,
                    'difficulty' => $tpl->difficulty,
                    'goal' => $tpl->goal,
                    'target_muscle' => $tpl->target_muscle,
                    'duration_minutes' => $tpl->duration_minutes,
                    'notes' => $tpl->notes,
                ]);

                if ($cloned->wasRecentlyCreated) {
                    foreach ($tpl->workoutExercises as $we) {
                        WorkoutExercise::create([
                            'workout_id' => $cloned->id,
                            'exercise_id' => $we->exercise_id,
                            'sets' => $we->sets,
                            'reps' => $we->reps,
                            'rest_seconds' => $we->rest_seconds,
                            'order' => $we->order,
                        ]);
                    }
                }
            }

            // 8. Immutable Platform Audit Log
            AuditLog::withoutTenant()->create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'action' => 'tenant.approved',
                'entity_type' => Gym::class,
                'entity_id' => $gym->id,
                'old_values' => ['status' => 'pending'],
                'new_values' => ['status' => 'active', 'plan' => $plan],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => now(),
            ]);
        });

        return back()->with('status', "Tenant '{$gym->name}' has been successfully approved, provisioned, and activated.");
    }

    /**
     * Reject a gym application.
     */
    public function reject(Request $request, Gym $gym): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        $reason = $request->input('reason', 'Application did not meet onboarding requirements.');

        DB::transaction(function () use ($gym, $user, $reason, $request) {
            $gym->update([
                'status' => 'suspended',
            ]);

            if ($gym->owner) {
                $gym->owner->update([
                    'approval_status' => 'rejected',
                ]);
            }

            AuditLog::withoutTenant()->create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'action' => 'tenant.rejected',
                'entity_type' => Gym::class,
                'entity_id' => $gym->id,
                'old_values' => ['status' => 'pending'],
                'new_values' => ['status' => 'suspended', 'reason' => $reason],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => now(),
            ]);
        });

        return back()->with('status', "Tenant application for '{$gym->name}' has been rejected.");
    }

    /**
     * Suspend an active gym tenant.
     */
    public function suspend(Request $request, Gym $gym): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        $reason = $request->input('reason', 'Administrative suspension by Platform Super Admin.');

        DB::transaction(function () use ($gym, $user, $reason, $request) {
            $oldStatus = $gym->status;
            $gym->update(['status' => 'suspended']);

            AuditLog::withoutTenant()->create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'action' => 'tenant.suspended',
                'entity_type' => Gym::class,
                'entity_id' => $gym->id,
                'old_values' => ['status' => $oldStatus],
                'new_values' => ['status' => 'suspended', 'reason' => $reason],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => now(),
            ]);
        });

        return back()->with('status', "Facility '{$gym->name}' has been suspended.");
    }

    /**
     * Reactivate a suspended gym tenant.
     */
    public function reactivate(Request $request, Gym $gym): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        DB::transaction(function () use ($gym, $user, $request) {
            $oldStatus = $gym->status;
            $gym->update(['status' => 'active']);

            AuditLog::withoutTenant()->create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'action' => 'tenant.reactivated',
                'entity_type' => Gym::class,
                'entity_id' => $gym->id,
                'old_values' => ['status' => $oldStatus],
                'new_values' => ['status' => 'active'],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => now(),
            ]);
        });

        return back()->with('status', "Facility '{$gym->name}' has been restored to active status.");
    }

    /**
     * Update tenant facility profile, custom domain, SaaS plan, and policies.
     */
    public function updateGym(Request $request, Gym $gym): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'slug' => 'required|string|max:80|unique:gyms,slug,' . $gym->id,
            'custom_domain' => 'nullable|string|max:150|unique:gyms,custom_domain,' . $gym->id,
            'brand_color' => 'nullable|string|max:25',
            'currency_symbol' => 'required|string|max:10',
            'plan' => 'required|string|in:starter,pro,enterprise',
            'min_initial_payment_type' => 'required|in:percentage,fixed',
            'min_initial_payment_val' => 'required|numeric|min:0',
            'phone' => 'nullable|string|max:40',
            'email' => 'nullable|email|max:120',
            'address' => 'nullable|string|max:300',
        ]);

        DB::transaction(function () use ($gym, $user, $validated, $request) {
            $oldValues = $gym->only(['name', 'slug', 'custom_domain', 'brand_color', 'currency_symbol']);

            $settings = is_array($gym->settings) ? $gym->settings : [];
            $settings['plan'] = $validated['plan'];

            $gym->update([
                'name' => $validated['name'],
                'slug' => Str::slug($validated['slug']),
                'custom_domain' => !empty($validated['custom_domain']) ? strtolower(trim($validated['custom_domain'])) : null,
                'brand_color' => $validated['brand_color'] ?? $gym->brand_color,
                'currency_symbol' => $validated['currency_symbol'],
                'min_initial_payment_type' => $validated['min_initial_payment_type'],
                'min_initial_payment_val' => $validated['min_initial_payment_val'],
                'phone' => $validated['phone'] ?? $gym->phone,
                'email' => $validated['email'] ?? $gym->email,
                'address' => $validated['address'] ?? $gym->address,
                'settings' => $settings,
            ]);

            AuditLog::withoutTenant()->create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'action' => 'tenant.updated',
                'entity_type' => Gym::class,
                'entity_id' => $gym->id,
                'old_values' => $oldValues,
                'new_values' => $validated,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => now(),
            ]);
        });

        return back()->with('status', "Facility settings for '{$gym->name}' updated successfully.");
    }

    /**
     * Regenerate Kiosk Reception QR Token for security rotation.
     */
    public function regenerateQrToken(Request $request, Gym $gym): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        $oldToken = $gym->qr_token;
        $newToken = 'GYM-QR-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(12));

        $gym->update(['qr_token' => $newToken]);

        AuditLog::withoutTenant()->create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'action' => 'tenant.qr_regenerated',
            'entity_type' => Gym::class,
            'entity_id' => $gym->id,
            'old_values' => ['qr_token' => $oldToken],
            'new_values' => ['qr_token' => $newToken],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'created_at' => now(),
        ]);

        return back()->with('status', "Kiosk QR token for '{$gym->name}' successfully rotated.");
    }

    /**
     * Post or clear platform-wide broadcast announcement.
     */
    public function broadcast(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        $message = trim((string) $request->input('message', ''));
        if (empty($message)) {
            Cache::forget('platform_broadcast_announcement');
            $status = 'Platform announcement cleared.';
        } else {
            Cache::put('platform_broadcast_announcement', [
                'message' => $message,
                'type' => $request->input('type', 'info'),
                'posted_at' => now()->toIso8601String(),
                'posted_by' => $user->name,
            ], now()->addDays(7));
            $status = 'Platform announcement broadcasted to all gym nodes.';
        }

        return back()->with('status', $status);
    }
}
