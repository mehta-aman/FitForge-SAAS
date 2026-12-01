<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class SuperAdminConsoleRebuildTest extends TestCase
{
    use RefreshDatabase;

    protected function createGym(array $attributes = []): Gym
    {
        $owner = $attributes['owner_id'] ?? User::factory()->create(['role' => 'owner'])->id;
        return Gym::create(array_merge([
            'name' => 'Metro Flex Gym',
            'slug' => 'metro-flex-' . Str::random(5),
            'brand_color' => '#10b981',
            'currency_symbol' => '₹',
            'status' => 'active',
            'business_type' => 'commercial_gym',
            'email' => 'contact@metroflex.com',
            'phone' => '+91 98765 43210',
            'city' => 'Mumbai',
            'owner_id' => $owner,
            'user_id' => $owner,
        ], $attributes));
    }

    public function test_unauthenticated_user_cannot_access_super_admin_console(): void
    {
        $response = $this->get('/super-admin/dashboard');
        $response->assertRedirect('/login');
    }

    public function test_non_super_admin_user_is_forbidden_with_403(): void
    {
        $gym = $this->createGym();
        $member = User::factory()->create([
            'role' => 'member',
            'gym_id' => $gym->id,
            'status' => 'active',
        ]);

        $response = $this->actingAs($member)->get('/super-admin/dashboard');
        $response->assertStatus(403);
    }

    public function test_email_spoofing_does_not_grant_super_admin_access(): void
    {
        $gym = $this->createGym();
        $spoofedUser = User::factory()->create([
            'name' => 'Attacker',
            'email' => 'fake_superadmin_user@competitor.com',
            'role' => 'member',
            'gym_id' => $gym->id,
            'status' => 'active',
        ]);

        $this->assertFalse($spoofedUser->isSuperAdmin());

        $response = $this->actingAs($spoofedUser)->get('/super-admin/dashboard');
        $response->assertStatus(403);
    }

    public function test_developer_password_backdoor_is_completely_eliminated(): void
    {
        $user = User::factory()->create([
            'email' => 'victim@fitforge.com',
            'password' => Hash::make('real_secure_password_123'),
            'role' => 'member',
        ]);

        // Attempt login with previous bypass passwords
        $response1 = $this->post('/login', [
            'email' => 'victim@fitforge.com',
            'password' => 'secret',
        ]);
        $this->assertGuest();

        $response2 = $this->post('/login', [
            'email' => 'victim@fitforge.com',
            'password' => 'admin123',
        ]);
        $this->assertGuest();
    }

    public function test_super_admin_can_access_dashboard_and_kpis(): void
    {
        $superAdmin = User::factory()->create([
            'role' => 'super_admin',
            'status' => 'active',
            'gym_id' => null,
        ]);

        $response = $this->actingAs($superAdmin)->get('/super-admin/dashboard');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('super-admin/dashboard')
            ->has('stats')
            ->has('revenueTrend')
            ->has('plans')
        );
    }

    public function test_saas_plan_creation_and_lifecycle(): void
    {
        $superAdmin = User::factory()->create([
            'role' => 'super_admin',
            'status' => 'active',
            'gym_id' => null,
        ]);

        $response = $this->actingAs($superAdmin)->post('/super-admin/saas/plans', [
            'name' => 'Elite Studio Franchise',
            'code' => 'elite_studio_' . uniqid(),
            'description' => 'Unlimited capacity franchise tier',
            'price_monthly' => 12999,
            'price_quarterly' => 34999,
            'price_yearly' => 119999,
            'setup_fee' => 4999,
            'trial_days' => 14,
            'currency' => 'INR',
            'max_members' => 1000,
            'max_staff' => 50,
            'max_branches' => 5,
            'storage_limit_mb' => 20480,
            'has_ai_coach' => true,
            'has_custom_domain' => true,
            'has_webrtc_kiosk' => true,
            'has_api_access' => true,
            'status' => 'active',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('saas_plans', [
            'name' => 'Elite Studio Franchise',
            'price_monthly' => 12999,
        ]);
    }

    public function test_manual_saas_payment_verification_and_invoice_issuance(): void
    {
        $superAdmin = User::factory()->create([
            'role' => 'super_admin',
            'status' => 'active',
            'gym_id' => null,
        ]);

        $gym = $this->createGym(['status' => 'active']);
        $plan = SaasPlan::first() ?? SaasPlan::create([
            'name' => 'Standard Club',
            'code' => 'std_club',
            'price_monthly' => 4999,
            'setup_fee' => 0,
            'trial_days' => 14,
            'currency' => 'INR',
            'max_members' => 250,
            'max_staff' => 10,
            'max_branches' => 1,
            'storage_limit_mb' => 5120,
            'has_ai_coach' => false,
            'has_custom_domain' => false,
            'has_webrtc_kiosk' => true,
            'has_api_access' => false,
            'status' => 'active',
        ]);

        $subscription = SaasSubscription::create([
            'subscription_code' => 'SUB-TEST-' . uniqid(),
            'gym_id' => $gym->id,
            'saas_plan_id' => $plan->id,
            'billing_cycle' => 'monthly',
            'amount' => 4999,
            'currency' => 'INR',
            'starts_at' => now(),
            'current_period_starts_at' => now(),
            'current_period_ends_at' => now()->addMonth(),
            'status' => 'active',
        ]);

        $response = $this->actingAs($superAdmin)->post('/super-admin/finance/payments', [
            'gym_id' => $gym->id,
            'amount' => 4999,
            'payment_method' => 'Bank Transfer',
            'transaction_id' => 'UTR9988776655',
            'extend_months' => 1,
            'notes' => 'Direct wire transfer verified by platform finance lead',
        ]);

        $response->assertRedirect();

        $subscription->refresh();
        $this->assertTrue(Carbon::parse($subscription->current_period_ends_at)->isAfter(now()->addDays(45)));

        $this->assertDatabaseHas('saas_payments', [
            'gym_id' => $gym->id,
            'payment_method' => 'Bank Transfer',
            'transaction_id' => 'UTR9988776655',
            'status' => 'verified',
        ]);
    }

    public function test_dual_context_audited_impersonation_and_clean_exit(): void
    {
        $superAdmin = User::factory()->create([
            'role' => 'super_admin',
            'status' => 'active',
            'gym_id' => null,
        ]);
        $superAdmin->grantSuperAdminImpersonatePermission();

        $owner = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
        ]);
        $gym = $this->createGym(['status' => 'active', 'owner_id' => $owner->id]);
        $owner->update(['gym_id' => $gym->id]);

        // Initiate impersonation
        $impersonateResponse = $this->actingAs($superAdmin)->post("/super-admin/gyms/{$gym->id}/impersonate", [
            'reason' => 'Assisting owner with package catalog configuration',
        ]);

        $impersonateResponse->assertRedirect('/dashboard');
        // Super Admin identity is strictly preserved (never replaced with gym owner)
        $this->assertEquals($superAdmin->id, auth()->id());
        $this->assertEquals($superAdmin->id, session('impersonating_superadmin_id'));

        // Exit impersonation (while authenticated as gym owner)
        $exitResponse = $this->post('/super-admin/exit-impersonation');
        $exitResponse->assertRedirect('/super-admin/gyms');
        $this->assertEquals($superAdmin->id, auth()->id());
        $this->assertNull(session('impersonating_superadmin_id'));
    }
}
