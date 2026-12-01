<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\Package;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class GymController extends Controller
{
    /**
     * Display the Enterprise Gym & Studio Directory.
     */
    public function index(Request $request): Response
    {
        $search = $request->query('search', '');
        $status = $request->query('status', '');
        $planCode = $request->query('plan', '');

        $query = Gym::with(['owner', 'saasSubscription.plan'])
            ->withCount(['users as members_count' => function ($q) {
                $q->where('role', 'member');
            }, 'users as staff_count' => function ($q) {
                $q->whereIn('role', ['trainer', 'manager', 'staff', 'floor_staff']);
            }, 'bookings']);

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%")
                  ->orWhere('custom_domain', 'like', "%{$search}%")
                  ->orWhereHas('owner', function ($ownerQ) use ($search) {
                      $ownerQ->where('name', 'like', "%{$search}%")
                             ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        if (!empty($status)) {
            $query->where('status', $status);
        }

        $gyms = $query->latest('id')->paginate(15)->withQueryString()->through(function ($g) {
            $sub = $g->saasSubscription;
            $planName = $sub?->plan?->name ?? (is_array($g->settings) ? ($g->settings['plan'] ?? 'Pro Athletic Club') : 'Pro Athletic Club');

            return [
                'id' => $g->id,
                'name' => $g->name,
                'slug' => $g->slug,
                'custom_domain' => $g->custom_domain,
                'status' => $g->status,
                'brand_color' => $g->brand_color,
                'currency_symbol' => $g->currency_symbol ?? '₹',
                'qr_token' => $g->qr_token,
                'plan_name' => $planName,
                'subscription_status' => $sub?->status ?? ($g->status === 'active' ? 'active' : 'trialing'),
                'next_billing_date' => $sub?->current_period_ends_at?->format('d M Y') ?? 'N/A',
                'members_count' => $g->members_count,
                'staff_count' => $g->staff_count,
                'bookings_count' => $g->bookings_count,
                'owner' => $g->owner ? [
                    'id' => $g->owner->id,
                    'name' => $g->owner->name,
                    'email' => $g->owner->email,
                    'phone' => $g->owner->phone,
                ] : null,
                'created_at' => $g->created_at ? $g->created_at->format('d M Y') : 'N/A',
            ];
        });

        $saasPlans = SaasPlan::where('status', 'active')->orderBy('sort_order')->get();

        return Inertia::render('super-admin/gyms/index', [
            'gyms' => $gyms,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'plan' => $planCode,
            ],
            'saasPlans' => $saasPlans,
        ]);
    }

    /**
     * Display the Pending Gym Application Queue.
     */
    public function pending(Request $request): Response
    {
        $pendingGyms = Gym::where('status', 'pending')
            ->with('owner')
            ->latest('id')
            ->get()
            ->map(function ($g) {
                return [
                    'id' => $g->id,
                    'name' => $g->name,
                    'slug' => $g->slug,
                    'currency_symbol' => $g->currency_symbol ?? '₹',
                    'brand_color' => $g->brand_color,
                    'address' => $g->address,
                    'phone' => $g->phone,
                    'email' => $g->email,
                    'min_initial_payment_type' => $g->min_initial_payment_type,
                    'min_initial_payment_val' => (float) $g->min_initial_payment_val,
                    'created_at' => $g->created_at ? $g->created_at->format('d M Y, h:i A') : 'N/A',
                    'owner' => $g->owner ? [
                        'id' => $g->owner->id,
                        'name' => $g->owner->name,
                        'email' => $g->owner->email,
                        'phone' => $g->owner->phone,
                    ] : null,
                ];
            });

        $saasPlans = SaasPlan::where('status', 'active')->orderBy('sort_order')->get();

        return Inertia::render('super-admin/gyms/pending', [
            'pendingGyms' => $pendingGyms,
            'saasPlans' => $saasPlans,
        ]);
    }

    /**
     * Display the 17-Tab Deep-Dive Individual Gym Workspace.
     */
    public function show(Gym $gym): Response
    {
        $gym->load(['owner', 'saasSubscription.plan']);

        // 1. Overview & Business Profile Data
        $sub = $gym->saasSubscription;
        $plan = $sub?->plan ?? SaasPlan::where('code', 'pro')->first();

        // 2. Administrators & Managers
        $administrators = User::where('gym_id', $gym->id)
            ->where('role', 'manager')
            ->get(['id', 'name', 'email', 'phone', 'created_at']);

        // 3. Staff & Coaches
        $staff = User::where('gym_id', $gym->id)
            ->whereIn('role', ['trainer', 'coach', 'staff', 'floor_staff'])
            ->with('employeeProfile')
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'name' => $s->name,
                'email' => $s->email,
                'role' => $s->role,
                'job_title' => $s->employeeProfile?->job_title ?? ucfirst($s->role),
                'specialization' => $s->employeeProfile?->specialization,
                'hourly_rate' => $s->employeeProfile?->hourly_rate,
            ]);

        // 4. Restricted Member Inventory (Aggregate Metrics Only - Zero Athlete PII)
        $memberInventory = app(\App\Services\SuperAdminReadService::class)->getGymMemberInventory($gym);

        // 5. Membership Packages
        $packages = Package::withoutTenant()
            ->where('gym_id', $gym->id)
            ->withCount(['bookings' => fn ($q) => $q->withoutTenant()])
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'package_name' => $p->package_name,
                'package_type' => $p->package_type,
                'duration_days' => $p->duration_days,
                'price' => (float) $p->price,
                'status' => $p->status,
                'bookings_count' => $p->bookings_count,
            ]);

        // 6. SaaS Invoices & SaaS Payments
        $saasInvoices = $gym->saasInvoices()->latest('id')->limit(10)->get();
        $saasPayments = $gym->saasPayments()->latest('id')->limit(10)->get();

        // 7. Support History
        $supportTickets = $gym->supportTickets()->with('creator')->latest('id')->limit(10)->get();

        // 8. Audited Activity Logs for this Gym
        $activityLogs = AuditLog::withoutTenant()
            ->where('gym_id', $gym->id)
            ->with('user')
            ->latest('id')
            ->limit(25)
            ->get();

        $saasPlans = SaasPlan::where('status', 'active')->orderBy('sort_order')->get();

        return Inertia::render('super-admin/gyms/show', [
            'gym' => [
                'id' => $gym->id,
                'uuid' => $gym->uuid,
                'name' => $gym->name,
                'slug' => $gym->slug,
                'custom_domain' => $gym->custom_domain,
                'logo_url' => $gym->logo_url,
                'brand_color' => $gym->brand_color,
                'currency_symbol' => $gym->currency_symbol ?? '₹',
                'min_initial_payment_type' => $gym->min_initial_payment_type,
                'min_initial_payment_val' => (float) $gym->min_initial_payment_val,
                'address' => $gym->address,
                'phone' => $gym->phone,
                'email' => $gym->email,
                'status' => $gym->status,
                'qr_token' => $gym->qr_token,
                'created_at' => $gym->created_at ? $gym->created_at->format('d M Y, h:i A') : 'N/A',
                'owner' => $gym->owner ? [
                    'id' => $gym->owner->id,
                    'name' => $gym->owner->name,
                    'email' => $gym->owner->email,
                    'phone' => $gym->owner->phone,
                ] : null,
                'subscription' => $sub ? [
                    'id' => $sub->id,
                    'subscription_code' => $sub->subscription_code,
                    'plan_name' => $plan->name,
                    'plan_code' => $plan->code,
                    'status' => $sub->status,
                    'billing_interval' => $sub->billing_interval,
                    'current_period_starts_at' => $sub->current_period_starts_at->format('d M Y'),
                    'current_period_ends_at' => $sub->current_period_ends_at->format('d M Y'),
                    'custom_monthly_price' => $sub->custom_monthly_price,
                ] : null,
            ],
            'counts' => [
                'members' => $memberInventory['total_members'],
                'staff' => count($staff),
                'administrators' => count($administrators),
                'packages' => count($packages),
            ],
            'administrators' => $administrators,
            'staff' => $staff,
            'memberInventory' => $memberInventory,
            'members' => [],
            'packages' => $packages,
            'saasInvoices' => $saasInvoices,
            'saasPayments' => $saasPayments,
            'supportTickets' => $supportTickets,
            'activityLogs' => $activityLogs,
            'saasPlans' => $saasPlans,
        ]);
    }

    /**
     * Manually provision a brand new gym facility with turnkey assets and owner.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'slug' => 'required|string|max:80|unique:gyms,slug',
            'custom_domain' => 'nullable|string|max:150|unique:gyms,custom_domain',
            'owner_name' => 'required|string|max:150',
            'owner_email' => 'required|email|max:255|unique:users,email',
            'owner_password' => 'required|string|min:8',
            'owner_phone' => 'nullable|string|max:30',
            'plan_code' => 'required|string|exists:saas_plans,code',
            'currency_symbol' => 'required|string|max:10',
            'brand_color' => 'nullable|string|max:25',
            'min_initial_payment_type' => 'required|in:percentage,fixed',
            'min_initial_payment_val' => 'required|numeric|min:0',
            'address' => 'nullable|string|max:300',
        ]);

        DB::transaction(function () use ($validated, $request) {
            $user = $request->user();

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
            ]);

            // 3. Link Owner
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

            // 4. Provision SaaS Subscription
            $plan = SaasPlan::where('code', $validated['plan_code'])->first();
            if ($plan) {
                SaasSubscription::create([
                    'gym_id' => $gym->id,
                    'saas_plan_id' => $plan->id,
                    'subscription_code' => 'SUB-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(6)),
                    'billing_interval' => 'monthly',
                    'status' => 'active',
                    'starts_at' => now()->toDateString(),
                    'current_period_starts_at' => now()->toDateString(),
                    'current_period_ends_at' => now()->addMonth()->toDateString(),
                    'assigned_by_user_id' => $user->id,
                ]);
            }

            // 5. Provision Spatie Team Roles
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

            // 6. Turnkey Starter Membership Packages
            $currency = $gym->currency_symbol ?? '₹';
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

            // 7. Audit Log
            PlatformAuditService::log(
                action: 'tenant.manually_provisioned',
                gymId: $gym->id,
                entity: $gym,
                newValues: ['name' => $gym->name, 'plan' => $validated['plan_code'], 'owner' => $owner->email],
                reason: 'Direct platform manual turnkey provisioning',
                request: $request
            );
        });

        return back()->with('status', "Facility '{$validated['name']}' provisioned successfully.");
    }

    /**
     * Approve and automatically provision a pending gym application.
     */
    public function approve(Request $request, Gym $gym): RedirectResponse
    {
        $planCode = $request->input('plan_code', 'pro');

        DB::transaction(function () use ($gym, $planCode, $request) {
            $user = $request->user();

            // 1. Activate Gym
            $gym->update(['status' => 'active']);

            // 2. Approve Owner
            if ($gym->owner) {
                $gym->owner->update(['approval_status' => 'approved']);
            }

            // 3. Update gym_user pivot
            DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $gym->owner_id)
                ->update(['status' => 'approved']);

            // 4. Provision SaaS Subscription contract
            $plan = SaasPlan::where('code', $planCode)->first() ?? SaasPlan::first();
            if ($plan) {
                SaasSubscription::updateOrCreate(
                    ['gym_id' => $gym->id],
                    [
                        'saas_plan_id' => $plan->id,
                        'subscription_code' => 'SUB-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(6)),
                        'billing_interval' => 'monthly',
                        'status' => 'active',
                        'starts_at' => now()->toDateString(),
                        'current_period_starts_at' => now()->toDateString(),
                        'current_period_ends_at' => now()->addMonth()->toDateString(),
                        'assigned_by_user_id' => $user->id,
                    ]
                );
            }

            // 5. Provision Spatie Team Roles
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

            // 6. Generate QR Token if missing
            if (empty($gym->qr_token)) {
                $gym->update([
                    'qr_token' => 'GYM-QR-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(12)),
                ]);
            }

            // 7. Provision Turnkey Membership Packages
            $currency = $gym->currency_symbol ?? '₹';
            $starterPackages = [
                ['package_name' => 'Basic Monthly Floor Pass', 'package_type' => 'standard', 'duration_days' => 30, 'price' => 2500.00, 'description' => 'Unlimited 24/7 access.'],
                ['package_name' => 'Quarterly Transformation Pass', 'package_type' => 'vip', 'duration_days' => 90, 'price' => 6500.00, 'description' => '3 months complete floor access.'],
                ['package_name' => 'Elite Annual VIP Membership', 'package_type' => 'vip', 'duration_days' => 365, 'price' => 18000.00, 'description' => 'Full-year all-access pass.'],
            ];
            foreach ($starterPackages as $pkgData) {
                Package::withoutTenant()->firstOrCreate(
                    ['gym_id' => $gym->id, 'package_name' => $pkgData['package_name']],
                    array_merge($pkgData, ['status' => 'active'])
                );
            }

            // 8. Immutable Audit
            PlatformAuditService::log(
                action: 'tenant.approved',
                gymId: $gym->id,
                entity: $gym,
                oldValues: ['status' => 'pending'],
                newValues: ['status' => 'active', 'plan' => $planCode],
                reason: 'Application approved by platform Super Admin',
                request: $request
            );
        });

        return back()->with('status', "Tenant '{$gym->name}' has been successfully approved and activated.");
    }

    /**
     * Reject a gym application.
     */
    public function reject(Request $request, Gym $gym): RedirectResponse
    {
        $reason = $request->input('reason', 'Application did not meet onboarding requirements.');

        DB::transaction(function () use ($gym, $reason, $request) {
            $gym->update(['status' => 'suspended']);

            if ($gym->owner) {
                $gym->owner->update(['approval_status' => 'rejected']);
            }

            PlatformAuditService::log(
                action: 'tenant.rejected',
                gymId: $gym->id,
                entity: $gym,
                oldValues: ['status' => 'pending'],
                newValues: ['status' => 'suspended', 'reason' => $reason],
                reason: $reason,
                request: $request
            );
        });

        return back()->with('status', "Tenant application for '{$gym->name}' has been rejected.");
    }

    /**
     * Suspend an active gym tenant.
     */
    public function suspend(Request $request, Gym $gym): RedirectResponse
    {
        $reason = $request->input('reason', 'Administrative suspension by Platform Super Admin.');

        DB::transaction(function () use ($gym, $reason, $request) {
            $oldStatus = $gym->status;
            $gym->update(['status' => 'suspended']);

            PlatformAuditService::log(
                action: 'tenant.suspended',
                gymId: $gym->id,
                entity: $gym,
                oldValues: ['status' => $oldStatus],
                newValues: ['status' => 'suspended', 'reason' => $reason],
                reason: $reason,
                request: $request
            );
        });

        return back()->with('status', "Facility '{$gym->name}' has been suspended.");
    }

    /**
     * Reactivate a suspended gym tenant.
     */
    public function reactivate(Request $request, Gym $gym): RedirectResponse
    {
        DB::transaction(function () use ($gym, $request) {
            $oldStatus = $gym->status;
            $gym->update(['status' => 'active']);

            PlatformAuditService::log(
                action: 'tenant.reactivated',
                gymId: $gym->id,
                entity: $gym,
                oldValues: ['status' => $oldStatus],
                newValues: ['status' => 'active'],
                reason: 'Administrative restoration to active status',
                request: $request
            );
        });

        return back()->with('status', "Facility '{$gym->name}' restored to active status.");
    }

    /**
     * Update tenant facility profile, custom domain, and policies.
     */
    public function update(Request $request, Gym $gym): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'slug' => 'required|string|max:80|unique:gyms,slug,' . $gym->id,
            'custom_domain' => 'nullable|string|max:150|unique:gyms,custom_domain,' . $gym->id,
            'brand_color' => 'nullable|string|max:25',
            'currency_symbol' => 'required|string|max:10',
            'min_initial_payment_type' => 'required|in:percentage,fixed',
            'min_initial_payment_val' => 'required|numeric|min:0',
            'phone' => 'nullable|string|max:40',
            'email' => 'nullable|email|max:120',
            'address' => 'nullable|string|max:300',
        ]);

        DB::transaction(function () use ($gym, $validated, $request) {
            $oldValues = $gym->only(['name', 'slug', 'custom_domain', 'brand_color', 'currency_symbol']);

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
            ]);

            PlatformAuditService::log(
                action: 'tenant.updated',
                gymId: $gym->id,
                entity: $gym,
                oldValues: $oldValues,
                newValues: $validated,
                reason: 'Facility profile update',
                request: $request
            );
        });

        return back()->with('status', "Facility settings for '{$gym->name}' updated.");
    }

    /**
     * Regenerate Kiosk Reception QR Token for security rotation.
     */
    public function regenerateQr(Request $request, Gym $gym): RedirectResponse
    {
        $oldToken = $gym->qr_token;
        $newToken = 'GYM-QR-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(12));

        $gym->update(['qr_token' => $newToken]);

        PlatformAuditService::log(
            action: 'tenant.qr_regenerated',
            gymId: $gym->id,
            entity: $gym,
            oldValues: ['qr_token' => $oldToken],
            newValues: ['qr_token' => $newToken],
            reason: 'Security rotation of kiosk reception QR token',
            request: $request
        );

        return back()->with('status', "Kiosk QR token for '{$gym->name}' rotated.");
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
     * Directory of all Gym Owners across all facilities.
     */
    public function owners(Request $request): Response
    {
        $search = $request->query('search', '');

        $query = User::where('role', 'owner')
            ->with(['ownedGyms', 'gym'])
            ->latest('id');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $owners = $query->paginate(20)->withQueryString()->through(fn ($o) => [
            'id' => $o->id,
            'name' => $o->name,
            'email' => $o->email,
            'phone' => $o->phone,
            'status' => $o->status,
            'approval_status' => $o->approval_status,
            'gyms' => $o->ownedGyms->map(fn ($g) => ['id' => $g->id, 'name' => $g->name, 'slug' => $g->slug]),
            'created_at' => $o->created_at ? $o->created_at->format('d M Y') : 'N/A',
        ]);

        return Inertia::render('super-admin/gyms/owners', [
            'owners' => $owners,
            'search' => $search,
        ]);
    }

    /**
     * Directory of all Gym Administrators & Managers.
     */
    public function administrators(Request $request): Response
    {
        $search = $request->query('search', '');

        $query = User::where('role', 'manager')
            ->with('gym')
            ->latest('id');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $administrators = $query->paginate(20)->withQueryString()->through(fn ($m) => [
            'id' => $m->id,
            'name' => $m->name,
            'email' => $m->email,
            'phone' => $m->phone,
            'gym_name' => $m->gym?->name ?? 'Unassigned',
            'status' => $m->status,
            'created_at' => $m->created_at ? $m->created_at->format('d M Y') : 'N/A',
        ]);

        return Inertia::render('super-admin/gyms/administrators', [
            'administrators' => $administrators,
            'search' => $search,
        ]);
    }
}
