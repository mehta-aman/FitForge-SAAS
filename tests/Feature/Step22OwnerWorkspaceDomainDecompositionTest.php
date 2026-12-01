<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Step22OwnerWorkspaceDomainDecompositionTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gymA;
    private Gym $gymB;

    private User $ownerA;
    private User $managerA;
    private User $trainerA;
    private User $memberA;

    private User $ownerB;
    private User $memberB;

    private User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym A Setup
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@domain-test.fitforge',
            'name' => 'Owner Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Facility Alpha',
            'slug' => 'facility-alpha',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
            'currency_symbol' => '₹',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 50,
        ]);
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->ownerA->id, 'role' => 'owner', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->managerA = User::factory()->create([
            'email' => 'manager.a@domain-test.fitforge',
            'name' => 'Manager Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->managerA->id, 'role' => 'manager', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->trainerA = User::factory()->create([
            'email' => 'trainer.a@domain-test.fitforge',
            'name' => 'Trainer Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->trainerA->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->memberA = User::factory()->create([
            'email' => 'member.a@domain-test.fitforge',
            'name' => 'Member Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->memberA->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Seed Package, Booking & Payment for Gym A
        $packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Alpha Gold 30',
            'price' => 5000.00,
            'duration_days' => 30,
            'is_active' => true,
        ]);

        $bookingA = Booking::create([
            'booking_number' => 'BKG-ALPHA-001',
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $packageA->id,
            'total_amount' => 5000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 2000.00,
            'payment_status' => 'partial',
            'start_date' => now(),
            'expire_date' => now()->addDays(30),
            'status' => 'active',
        ]);

        Payment::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'receipt_no' => 'REC-ALPHA-001',
            'amount' => 3000.00,
            'payment_method' => 'UPI',
            'payment_date' => now(),
        ]);

        RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->managerA->id,
            'requested_amount' => 500.00,
            'reason' => 'Schedule conflict',
            'status' => 'pending',
        ]);

        // 2. Gym B Setup (Cross-tenant testing)
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@domain-test.fitforge',
            'name' => 'Owner Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Facility Beta',
            'slug' => 'facility-beta',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
            'currency_symbol' => '€',
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->ownerB->id, 'role' => 'owner', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->memberB = User::factory()->create([
            'email' => 'member.b@domain-test.fitforge',
            'name' => 'Member Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymB->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->memberB->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // 3. Super Admin Setup
        $this->superAdmin = User::factory()->create([
            'email' => 'superadmin@domain-test.fitforge',
            'name' => 'Super Administrator',
            'role' => 'super_admin',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 1. OWNER WORKSPACE DECOMPOSED VIEW & PROPS
    |--------------------------------------------------------------------------
    */

    public function test_owner_workspace_renders_decomposed_domain_components_with_full_props(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/workspace/owner');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/owner')
            ->where('activeRole', 'owner')
            ->where('currentGym.id', $this->gymA->id)
            ->where('currentGym.name', 'Facility Alpha')
            ->where('canViewGrossFinancials', true)
            ->has('liveDatabase.counts', fn ($counts) => $counts
                ->where('totalMembers', 1)
                ->where('revenueMTD', '₹3,000.00')
                ->where('outstandingDues', '₹2,000.00')
                ->where('pendingRefunds', 1)
                ->etc()
            )
            ->has('liveDatabase.payments', 1)
            ->where('liveDatabase.payments.0.receiptNo', 'REC-ALPHA-001')
            ->where('liveDatabase.payments.0.amount', '₹3,000.00')
            ->has('liveDatabase.packages', 1)
            ->has('liveDatabase.reconciliation')
        );
    }

    /*
    |--------------------------------------------------------------------------
    | 2. OWNER FINANCIAL PRIVILEGES & OPTION A GOVERNANCE
    |--------------------------------------------------------------------------
    */

    public function test_owner_can_export_financial_accounting_csv(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/api/finance/export');

        $response->assertOk();
        $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');
        $this->assertStringContainsString('REC-ALPHA-001', $response->streamedContent());
        $this->assertStringContainsString('3000.00', $response->streamedContent());
    }

    public function test_manager_cannot_export_financial_accounting_csv(): void
    {
        $response = $this->actingAs($this->managerA)->get('/api/finance/export');
        $response->assertForbidden();
    }

    public function test_member_cannot_export_financial_accounting_csv(): void
    {
        $response = $this->actingAs($this->memberA)->get('/api/finance/export');
        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 3. OWNER FACILITY SETTINGS & POLICY ENGINE
    |--------------------------------------------------------------------------
    */

    public function test_owner_can_update_facility_settings_and_rule_c_deposit_rules(): void
    {
        $response = $this->actingAs($this->ownerA)->post('/api/settings/gym', [
            'name' => 'Facility Alpha Renamed',
            'brand_color' => '#10b981',
            'currency_symbol' => '₹',
            'phone' => '+91 98765 43210',
            'email' => 'contact@facilityalpha.com',
            'address' => '100 Fitness Blvd, New Delhi',
            'custom_domain' => 'alpha.fitforge.local',
            'min_initial_payment_type' => 'fixed',
            'min_initial_payment_val' => 1500,
        ]);

        $response->assertRedirect();
        $this->gymA->refresh();

        $this->assertEquals('Facility Alpha Renamed', $this->gymA->name);
        $this->assertEquals('#10b981', $this->gymA->brand_color);
        $this->assertEquals('fixed', $this->gymA->min_initial_payment_type);
        $this->assertEquals(1500, (int) $this->gymA->min_initial_payment_val);
    }

    public function test_manager_cannot_update_facility_settings(): void
    {
        $response = $this->actingAs($this->managerA)->post('/api/settings/gym', [
            'name' => 'Tampered Name',
        ]);

        $response->assertForbidden();
    }

    public function test_member_cannot_update_facility_settings(): void
    {
        $response = $this->actingAs($this->memberA)->post('/api/settings/gym', [
            'name' => 'Tampered Name',
        ]);

        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 4. CROSS-TENANT ISOLATION IN SENSITIVE OPERATIONS
    |--------------------------------------------------------------------------
    */

    public function test_owner_a_cannot_access_gym_b_records_or_financial_data(): void
    {
        // Add sensitive payment to Gym B
        $packageB = Package::create([
            'gym_id' => $this->gymB->id,
            'package_name' => 'Beta Platinum',
            'price' => 15000.00,
            'duration_days' => 90,
            'is_active' => true,
        ]);

        $bookingB = Booking::create([
            'booking_number' => 'BKG-BETA-001',
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'package_id' => $packageB->id,
            'total_amount' => 15000.00,
            'paid_amount' => 15000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
            'start_date' => now(),
            'expire_date' => now()->addDays(90),
            'status' => 'active',
        ]);

        Payment::create([
            'gym_id' => $this->gymB->id,
            'booking_id' => $bookingB->id,
            'user_id' => $this->memberB->id,
            'receipt_no' => 'REC-BETA-EXCLUSIVE-999',
            'amount' => 15000.00,
            'payment_method' => 'Card',
            'payment_date' => now(),
        ]);

        // Request owner A workspace: must NOT contain Gym B payment
        $response = $this->actingAs($this->ownerA)->get('/workspace/owner');
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->where('currentGym.id', $this->gymA->id)
            ->where('liveDatabase.counts.revenueMTD', '₹3,000.00')
            ->where('liveDatabase.payments.0.receiptNo', 'REC-ALPHA-001')
        );

        // Owner A exporting CSV must NOT contain Gym B records
        $csvResponse = $this->actingAs($this->ownerA)->get('/api/finance/export');
        $csvResponse->assertOk();
        $this->assertStringNotContainsString('REC-BETA-EXCLUSIVE-999', $csvResponse->streamedContent());
    }

    public function test_owner_a_cannot_tamper_with_gym_b_settings(): void
    {
        // Owner A tries to pass Gym B tenant context to update its settings
        $response = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymB->id])
            ->post('/api/settings/gym', [
                'name' => 'Illicit Hijack Name',
            ]);

        // EnsureActiveMembership rejects unauthorized tenant context and returns 403 or redirects
        if ($response->isRedirect()) {
            $this->gymB->refresh();
            $this->assertEquals('Facility Beta', $this->gymB->name);
        } else {
            $response->assertForbidden();
            $this->gymB->refresh();
            $this->assertEquals('Facility Beta', $this->gymB->name);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | 5. OWNER STAFF DELEGATION PERMISSIONS
    |--------------------------------------------------------------------------
    */

    public function test_owner_can_manage_facility_staff_and_roles(): void
    {
        // 1. Owner lists staff
        $indexResp = $this->actingAs($this->ownerA)->getJson('/api/facility/staff');
        $indexResp->assertOk();
        $indexResp->assertJsonFragment(['email' => 'manager.a@domain-test.fitforge']);

        // 2. Owner modifies staff role
        $updateResp = $this->actingAs($this->ownerA)->putJson("/api/facility/staff/{$this->managerA->id}", [
            'role' => 'trainer',
        ]);
        $updateResp->assertOk();
        $this->assertEquals('trainer', DB::table('gym_user')->where('gym_id', $this->gymA->id)->where('user_id', $this->managerA->id)->value('role'));

        // 3. Owner deactivates staff
        $destroyResp = $this->actingAs($this->ownerA)->deleteJson("/api/facility/staff/{$this->managerA->id}");
        $destroyResp->assertOk();
        $this->assertEquals('inactive', DB::table('gym_user')->where('gym_id', $this->gymA->id)->where('user_id', $this->managerA->id)->value('status'));
    }

    public function test_unauthorized_roles_blocked_from_owner_workspace(): void
    {
        $this->actingAs($this->managerA)->get('/workspace/owner')->assertForbidden();
        $this->actingAs($this->trainerA)->get('/workspace/owner')->assertForbidden();
        $this->actingAs($this->memberA)->get('/workspace/owner')->assertForbidden();
    }

    public function test_unauthenticated_user_blocked_from_owner_workspace(): void
    {
        $this->get('/workspace/owner')->assertRedirect('/login');
    }
}
