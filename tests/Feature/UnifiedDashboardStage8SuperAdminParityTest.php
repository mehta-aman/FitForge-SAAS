<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\MasterExercise;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedDashboardStage8SuperAdminParityTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;
    private User $ownerA;
    private Gym $gymA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->artisan('db:seed');

        $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first();
        if (!$this->superAdmin) {
            $this->superAdmin = User::factory()->create([
                'name' => 'Platform Super Admin',
                'email' => 'superadmin@fitforge.com',
                'role' => 'super_admin',
                'status' => 'active',
                'approval_status' => 'approved',
                'password' => Hash::make('Password123!'),
            ]);
        }
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->ownerA = User::factory()->create([
            'name' => 'Owner Alpha',
            'email' => 'owner.alpha@fitforge.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Alpha Athletic Club',
            'slug' => 'alpha-athletic',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
            'email' => 'alpha@fitforge.com',
            'currency_symbol' => '₹',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 50,
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
        ]);
    }

    /**
     * Requirement 1 & 2: Gym Provisioning & Editing.
     */
    public function test_parity_item_1_and_2_gym_provisioning_and_editing(): void
    {
        // 1. Provision Gym
        $response = $this->actingAs($this->superAdmin)->post('/api/super-admin/gyms', [
            'name' => 'Parity Gym Alpha',
            'slug' => 'parity-gym-alpha',
            'owner_name' => 'John Doe',
            'owner_email' => 'john.doe@parity.fitforge',
            'owner_password' => 'SecurePass123!',
            'plan' => 'pro',
            'currency_symbol' => '₹',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 50,
        ]);
        $response->assertRedirect();
        $this->assertDatabaseHas('gyms', ['slug' => 'parity-gym-alpha']);

        $gym = Gym::where('slug', 'parity-gym-alpha')->first();

        // 2. Edit Profile
        $editResp = $this->actingAs($this->superAdmin)->put("/api/super-admin/gyms/{$gym->id}", [
            'name' => 'Parity Gym Renamed',
            'slug' => 'parity-gym-renamed',
            'plan' => 'pro',
            'currency_symbol' => '₹',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 50,
        ]);
        $editResp->assertRedirect();
        $this->assertDatabaseHas('gyms', ['id' => $gym->id, 'name' => 'Parity Gym Renamed']);
    }

    /**
     * Requirement 3 & 4: Approval / Rejection & Suspension / Reactivate.
     */
    public function test_parity_item_3_and_4_approval_rejection_suspension_reactivation(): void
    {
        $pendingGym = Gym::create([
            'name' => 'Pending Review Gym',
            'slug' => 'pending-gym',
            'owner_id' => $this->ownerA->id,
            'status' => 'pending',
            'email' => 'pending@fitforge.com',
            'currency_symbol' => '₹',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 50,
        ]);

        // 3. Approve
        $approveResp = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$pendingGym->id}/approve");
        $approveResp->assertRedirect();
        $this->assertEquals('active', $pendingGym->fresh()->status);

        // 4. Suspend
        $suspendResp = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$pendingGym->id}/suspend", [
            'reason' => 'Audit compliance hold',
        ]);
        $suspendResp->assertRedirect();
        $this->assertEquals('suspended', $pendingGym->fresh()->status);

        // Reactivate
        $reactivateResp = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$pendingGym->id}/reactivate");
        $reactivateResp->assertRedirect();
        $this->assertEquals('active', $pendingGym->fresh()->status);
    }

    /**
     * Requirement 5: QR Token Rotation.
     */
    public function test_parity_item_5_qr_token_rotation(): void
    {
        $oldToken = $this->gymA->qr_token;

        $resp = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$this->gymA->id}/regenerate-qr");
        $resp->assertRedirect();

        $this->gymA->refresh();
        $this->assertNotEmpty($this->gymA->qr_token);
        if ($oldToken) {
            $this->assertNotEquals($oldToken, $this->gymA->qr_token);
        }
    }

    /**
     * Requirement 6: Owner Impersonation.
     */
    public function test_parity_item_6_owner_impersonation_support_session(): void
    {
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        $resp = $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Assisting owner with package catalog',
        ]);
        $resp->assertRedirect('/dashboard');
        $this->assertEquals($this->superAdmin->id, session('impersonating_superadmin_id'));
    }

    /**
     * Requirement 7: B2B SaaS Payments.
     */
    public function test_parity_item_7_b2b_saas_payment_recording(): void
    {
        $plan = SaasPlan::first();
        if ($plan) {
            SaasSubscription::create([
                'subscription_code' => 'SUB-PARITY-TEST',
                'gym_id' => $this->gymA->id,
                'saas_plan_id' => $plan->id,
                'billing_cycle' => 'monthly',
                'amount' => 4999,
                'currency' => 'INR',
                'starts_at' => now(),
                'current_period_starts_at' => now(),
                'current_period_ends_at' => now()->addMonth(),
                'status' => 'active',
            ]);
        }

        $resp = $this->actingAs($this->superAdmin)->post('/super-admin/finance/payments', [
            'gym_id' => $this->gymA->id,
            'amount' => 4999,
            'payment_method' => 'Bank Transfer',
            'transaction_id' => 'UTR123456789',
            'extend_months' => 1,
            'notes' => 'Test payment',
        ]);
        $resp->assertRedirect();
        $this->assertDatabaseHas('saas_payments', ['transaction_id' => 'UTR123456789']);
    }

    /**
     * Requirement 8: Master Exercise CRUD.
     */
    public function test_parity_item_8_master_exercise_crud(): void
    {
        $resp = $this->actingAs($this->superAdmin)->post('/api/super-admin/master-exercises', [
            'name' => 'Pendlay Strict Row Parity Test',
            'muscle_group' => 'Back',
            'category' => 'Compound',
            'equipment' => 'Barbell',
            'instructions' => 'Reset on floor each rep; torso strictly horizontal.',
        ]);
        $resp->assertRedirect();
        $this->assertDatabaseHas('exercises', ['name' => 'Pendlay Strict Row Parity Test']);
    }

    /**
     * Requirement 9: Feature Flags.
     */
    public function test_parity_item_9_feature_flags_update(): void
    {
        $resp = $this->actingAs($this->superAdmin)->post('/api/super-admin/feature-flags', [
            'flags' => [
                'enable_ai_coaching' => true,
                'maintenance_mode' => false,
            ],
        ]);
        $resp->assertRedirect();
    }

    /**
     * Requirement 10: Data Export (CSV).
     */
    public function test_parity_item_10_csv_data_exports(): void
    {
        $resp = $this->actingAs($this->superAdmin)->get('/api/super-admin/export/gyms');
        $resp->assertOk();
        $this->assertStringContainsString('text/csv', $resp->headers->get('content-type'));
    }

    /**
     * Modular Directory & Parallel Route Verification.
     */
    public function test_super_admin_modular_directory_route_mount(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/super-admin/data/gyms');
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/gyms/index')
            ->has('gyms')
            ->has('filters')
        );
    }
}
