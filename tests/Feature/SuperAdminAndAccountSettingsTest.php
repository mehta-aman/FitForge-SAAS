<?php

use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');

    $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first()
        ?? User::factory()->create([
            'name' => 'Super Administrator',
            'email' => 'superadmin@fitforge.com',
            'role' => 'super_admin',
            'password' => Hash::make('Password123!'),
        ]);

    $this->owner = User::where('email', 'admin@gmail.com')->first();
    $this->member = User::where('email', 'member@fitforge.com')->first();
    $this->gym = Gym::where('slug', 'central')->first();
});

test('non-superadmin users cannot access super admin console', function () {
    $response = $this->actingAs($this->owner)->get('/super-admin/gyms');
    $response->assertStatus(403);

    $responseMember = $this->actingAs($this->member)->get('/super-admin/gyms');
    $responseMember->assertStatus(403);
});

test('super admin can view console with complete platform telemetry and audit logs', function () {
    // 1. Master Operations Dashboard at /super-admin/dashboard
    $dashResponse = $this->actingAs($this->superAdmin)->get('/super-admin/dashboard');
    $dashResponse->assertStatus(200);
    $dashResponse->assertInertia(fn (Assert $page) => $page
        ->component('super-admin/dashboard')
        ->has('stats')
        ->has('pendingApplications')
        ->has('recentActivities')
        ->has('plans')
        ->where('stats.active_gyms', fn ($count) => $count >= 1)
    );

    // 2. Reconciled canonical gyms directory at /super-admin/gyms
    $gymsResponse = $this->actingAs($this->superAdmin)->get('/super-admin/gyms');
    $gymsResponse->assertStatus(200);
    $gymsResponse->assertInertia(fn (Assert $page) => $page
        ->component('super-admin/gyms/index')
        ->has('gyms')
        ->has('filters')
        ->has('saasPlans', 3)
    );
});

test('super admin can suspend and reactivate a facility tenant', function () {
    // 1. Suspend
    $suspendRes = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$this->gym->id}/suspend", [
        'reason' => 'Billing overdue and terms audit',
    ]);
    $suspendRes->assertRedirect();

    $this->gym->refresh();
    expect($this->gym->status)->toBe('suspended');

    // Verify Audit Log
    $log = AuditLog::withoutTenant()
        ->where('gym_id', $this->gym->id)
        ->where('action', 'tenant.suspended')
        ->first();
    expect($log)->not->toBeNull();
    expect($log->new_values['reason'])->toBe('Billing overdue and terms audit');

    // 2. Reactivate
    $reactivateRes = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$this->gym->id}/reactivate");
    $reactivateRes->assertRedirect();

    $this->gym->refresh();
    expect($this->gym->status)->toBe('active');

    $log2 = AuditLog::withoutTenant()
        ->where('gym_id', $this->gym->id)
        ->where('action', 'tenant.reactivated')
        ->first();
    expect($log2)->not->toBeNull();
});

test('super admin can update facility tenant settings including custom domain and saas plan', function () {
    $response = $this->actingAs($this->superAdmin)->put("/api/super-admin/gyms/{$this->gym->id}", [
        'name' => 'FitForge Central Headquarters',
        'slug' => 'central-hq',
        'custom_domain' => 'centralhq.fitforge.io',
        'currency_symbol' => '₹',
        'plan' => 'enterprise',
        'min_initial_payment_type' => 'percentage',
        'min_initial_payment_val' => 40,
        'phone' => '+91 99999 88888',
        'email' => 'hq@central.fitforge.com',
        'address' => 'Floor 5, Athletic Tower',
    ]);

    $response->assertRedirect();

    $this->gym->refresh();
    expect($this->gym->name)->toBe('FitForge Central Headquarters');
    expect($this->gym->slug)->toBe('central-hq');
    expect($this->gym->custom_domain)->toBe('centralhq.fitforge.io');
    expect($this->gym->settings['plan'])->toBe('enterprise');
    expect((float) $this->gym->min_initial_payment_val)->toBe(40.0);
});

test('super admin can regenerate kiosk QR token for a gym', function () {
    $oldToken = $this->gym->qr_token;

    $response = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$this->gym->id}/regenerate-qr");
    $response->assertRedirect();

    $this->gym->refresh();
    expect($this->gym->qr_token)->not->toBeNull();
    expect($this->gym->qr_token)->not->toBe($oldToken);
    expect($this->gym->qr_token)->toContain('GYM-QR-');
});

test('super admin can broadcast and clear platform announcements', function () {
    // 1. Post broadcast
    $response = $this->actingAs($this->superAdmin)->post('/api/super-admin/broadcast', [
        'message' => 'Emergency maintenance scheduled for 03:00 UTC.',
        'type' => 'warning',
    ]);
    $response->assertRedirect();

    $cached = Cache::get('platform_broadcast_announcement');
    expect($cached)->not->toBeNull();
    expect($cached['message'])->toBe('Emergency maintenance scheduled for 03:00 UTC.');
    expect($cached['type'])->toBe('warning');

    // 2. Clear broadcast
    $clearResponse = $this->actingAs($this->superAdmin)->post('/api/super-admin/broadcast', [
        'message' => '',
    ]);
    $clearResponse->assertRedirect();

    expect(Cache::get('platform_broadcast_announcement'))->toBeNull();
});

test('user can update extended profile telemetry and emergency contacts', function () {
    $response = $this->actingAs($this->member)->patch('/settings/profile', [
        'name' => 'Atul Sharma Pro',
        'email' => 'member@fitforge.com',
        'phone' => '+91 91234 56789',
        'gender' => 'male',
        'birthdate' => '1995-06-15',
        'emergency_contact_name' => 'Sunita Sharma',
        'emergency_contact_phone' => '+91 99887 76655',
        'fitness_goals' => 'Compete in regional powerlifting meet',
    ]);

    $response->assertRedirect('/settings/profile');

    $this->member->refresh();
    expect($this->member->name)->toBe('Atul Sharma Pro');
    expect($this->member->phone)->toBe('+91 91234 56789');
    expect($this->member->gender)->toBe('male');

    $profile = MemberProfile::withoutTenant()->where('user_id', $this->member->id)->first();
    expect($profile)->not->toBeNull();
    expect($profile->emergency_contact_name)->toBe('Sunita Sharma');
    expect($profile->emergency_contact_phone)->toBe('+91 99887 76655');
    expect($profile->fitness_goals)->toBe('Compete in regional powerlifting meet');
});

test('gym owner can view and upgrade facility saas plan in billing settings', function () {
    $response = $this->actingAs($this->owner)->get('/settings/billing');
    $response->assertStatus(200);

    $response->assertInertia(fn (Assert $page) => $page
        ->component('settings/billing')
        ->where('isOwnerOrAdmin', true)
        ->has('saasPlans', 3)
        ->has('gym')
    );

    // Upgrade plan to enterprise
    $upgradeRes = $this->actingAs($this->owner)->post('/settings/billing/plan', [
        'plan' => 'enterprise',
    ]);
    $upgradeRes->assertRedirect();

    $this->gym->refresh();
    expect($this->gym->settings['plan'])->toBe('enterprise');
});

test('user can view and update notification preferences', function () {
    $response = $this->actingAs($this->member)->get('/settings/notifications');
    $response->assertStatus(200);

    $response->assertInertia(fn (Assert $page) => $page
        ->component('settings/notifications')
        ->has('preferences')
    );

    $updateRes = $this->actingAs($this->member)->patch('/settings/notifications', [
        'email_checkin' => false,
        'email_receipt' => true,
    ]);
    $updateRes->assertRedirect();
});

test('super admin can manually provision new gym facility with turnkey packages and owner', function () {
    $response = $this->actingAs($this->superAdmin)->post('/api/super-admin/gyms', [
        'name' => 'Titan Strength Club',
        'slug' => 'titan-strength',
        'custom_domain' => 'titanstrength.com',
        'owner_name' => 'Vikram Titan',
        'owner_email' => 'vikram@titanstrength.com',
        'owner_password' => 'SecurePass123!',
        'owner_phone' => '+91 98765 43210',
        'plan' => 'pro',
        'currency_symbol' => '₹',
        'brand_color' => '#EAB308',
        'min_initial_payment_type' => 'percentage',
        'min_initial_payment_val' => 50,
        'address' => 'Plot 42, Fitness Zone, Mumbai',
    ]);

    $response->assertRedirect();

    $gym = Gym::where('slug', 'titan-strength')->first();
    expect($gym)->not->toBeNull();
    expect($gym->name)->toBe('Titan Strength Club');
    expect($gym->status)->toBe('active');
    expect($gym->settings['plan'])->toBe('pro');

    $owner = User::where('email', 'vikram@titanstrength.com')->first();
    expect($owner)->not->toBeNull();
    expect($owner->gym_id)->toBe($gym->id);

    // Turnkey packages were created
    $packagesCount = \App\Models\Package::withoutTenant()->where('gym_id', $gym->id)->count();
    expect($packagesCount)->toBe(3);
});

test('super admin can record b2b saas subscription payments and extend billing date', function () {
    $response = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$this->gym->id}/saas-payment", [
        'amount' => 7999,
        'payment_method' => 'Razorpay',
        'reference_no' => 'RZP-SAAS-100234',
        'billing_period' => 'Nov 2026 - Dec 2026',
        'extend_months' => 1,
    ]);

    $response->assertRedirect();

    $this->gym->refresh();
    $settings = $this->gym->settings;
    expect($settings['subscription_status'])->toBe('active');
    expect($settings['saas_payments'])->toBeArray();
    expect(count($settings['saas_payments']))->toBeGreaterThanOrEqual(1);

    $lastPayment = end($settings['saas_payments']);
    expect((float) $lastPayment['amount'])->toEqual(7999);
    expect($lastPayment['reference_no'])->toBe('RZP-SAAS-100234');
});

test('super admin can update tenant subscription plan and status', function () {
    $response = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$this->gym->id}/subscription", [
        'plan' => 'enterprise',
        'subscription_status' => 'active',
        'next_billing_date' => '2027-01-01',
    ]);

    $response->assertRedirect();

    $this->gym->refresh();
    $subSettings = $this->gym->settings;
    expect($subSettings['plan'])->toBe('enterprise');
    expect($subSettings['subscription_status'])->toBe('active');
    expect($subSettings['next_billing_date'])->toBe('2027-01-01');
});

test('super admin can impersonate gym owner and exit back to super admin portal', function () {
    // 1. Enter impersonation with mandatory justification
    $this->superAdmin->grantSuperAdminImpersonatePermission();
    $response = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$this->gym->id}/impersonate", [
        'reason' => 'Customer requested help configuring membership packages',
    ]);
    $response->assertRedirect(route('dashboard'));

    // Super Admin identity preserved
    expect(auth()->id())->toBe($this->superAdmin->id);
    expect(session('impersonating_superadmin_id'))->toBe($this->superAdmin->id);
    expect(session('impersonated_gym_id'))->toBe($this->gym->id);

    // 2. Exit impersonation
    $exitResponse = $this->post('/api/super-admin/exit-impersonation');
    $exitResponse->assertRedirect(route('super-admin.gyms'));

    expect(auth()->id())->toBe($this->superAdmin->id);
    expect(session('impersonating_superadmin_id'))->toBeNull();
});

test('super admin can manage master exercise catalog', function () {
    // 1. Store
    $storeRes = $this->actingAs($this->superAdmin)->post('/api/super-admin/master-exercises', [
        'name' => 'Master Hex Bar Deadlift',
        'category' => 'Strength',
        'muscle_group' => 'Posterior Chain',
        'equipment' => 'Hex Bar',
        'instructions' => 'Step inside hex bar, hinge at hips, pull through heels with neutral spine.',
    ]);
    $storeRes->assertRedirect();

    $exercise = \App\Models\Exercise::where('name', 'Master Hex Bar Deadlift')->first();
    expect($exercise)->not->toBeNull();
    expect($exercise->gym_id)->toBeNull();

    // 2. Update
    $updateRes = $this->actingAs($this->superAdmin)->put("/api/super-admin/master-exercises/{$exercise->id}", [
        'name' => 'Master Hex Bar Deadlift (High Handles)',
        'category' => 'Strength',
        'muscle_group' => 'Legs & Back',
        'equipment' => 'Trap Bar',
        'instructions' => 'Updated coaching cues for high handle setup.',
    ]);
    $updateRes->assertRedirect();

    $exercise->refresh();
    expect($exercise->name)->toBe('Master Hex Bar Deadlift (High Handles)');

    // 3. Destroy
    $destroyRes = $this->actingAs($this->superAdmin)->delete("/api/super-admin/master-exercises/{$exercise->id}");
    $destroyRes->assertRedirect();

    expect(\App\Models\Exercise::find($exercise->id))->toBeNull();
});

test('super admin can toggle platform feature flags', function () {
    $response = $this->actingAs($this->superAdmin)->post('/api/super-admin/feature-flags', [
        'kiosk_webrtc_scanner' => true,
        'financial_shield' => false,
        'biometric_calculator' => true,
        'hevy_workout_engine' => true,
        'subdomain_enforcement' => false,
    ]);
    $response->assertRedirect();

    $flags = Cache::get('platform_feature_flags');
    expect($flags)->toBeArray();
    expect($flags['financial_shield'])->toBeFalse();
    expect($flags['subdomain_enforcement'])->toBeFalse();
    expect($flags['kiosk_webrtc_scanner'])->toBeTrue();
});

test('super admin can export facilities and audit trail csv', function () {
    $resGyms = $this->actingAs($this->superAdmin)->get('/api/super-admin/export/gyms');
    $resGyms->assertStatus(200);
    $resGyms->assertHeader('content-type', 'text/csv; charset=UTF-8');

    $resLogs = $this->actingAs($this->superAdmin)->get('/api/super-admin/export/audit-logs');
    $resLogs->assertStatus(200);
    $resLogs->assertHeader('content-type', 'text/csv; charset=UTF-8');
});
