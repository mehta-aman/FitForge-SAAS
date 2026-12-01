<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Step23ManagerWorkspaceDecompositionTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gymA;
    private Gym $gymB;

    private User $ownerA;
    private User $managerA;
    private User $trainerA;
    private User $memberA;

    private User $ownerB;
    private User $managerB;
    private User $memberB;

    private Package $packageA;

    private RefundRequest $assignedRefundA;
    private RefundRequest $unassignedRefundA;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym A Setup
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@mgr-test.fitforge',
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
            'email' => 'manager.a@mgr-test.fitforge',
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
            'email' => 'trainer.a@mgr-test.fitforge',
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
            'email' => 'member.a@mgr-test.fitforge',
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
        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Alpha Gold 30',
            'price' => 6000.00,
            'duration_days' => 30,
            'is_active' => true,
        ]);

        $bookingA = Booking::create([
            'booking_number' => 'BKG-ALPHA-MGR-001',
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'total_amount' => 6000.00,
            'paid_amount' => 4000.00,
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
            'receipt_no' => 'REC-MGR-ALPHA-001',
            'amount' => 4000.00,
            'payment_method' => 'UPI',
            'payment_date' => now(),
        ]);

        // 1 refund explicitly assigned to Manager A
        $this->assignedRefundA = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->managerA->id,
            'assigned_to_user_id' => $this->managerA->id,
            'requested_amount' => 800.00,
            'reason' => 'Relocation refund request',
            'status' => 'pending',
        ]);

        // 1 refund NOT assigned to Manager A (assigned to Owner A or unassigned)
        $this->unassignedRefundA = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->ownerA->id,
            'assigned_to_user_id' => null,
            'requested_amount' => 1200.00,
            'reason' => 'Direct owner audit case',
            'status' => 'pending',
        ]);

        // 2. Gym B Setup (Cross-tenant testing)
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@mgr-test.fitforge',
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

        $this->managerB = User::factory()->create([
            'email' => 'manager.b@mgr-test.fitforge',
            'name' => 'Manager Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
            'gym_id' => $this->gymB->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->managerB->id, 'role' => 'manager', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->memberB = User::factory()->create([
            'email' => 'member.b@mgr-test.fitforge',
            'name' => 'Member Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymB->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->memberB->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 1. MANAGER WORKSPACE DECOMPOSED VIEW & OPTION A SHIELDING
    |--------------------------------------------------------------------------
    */

    public function test_manager_workspace_renders_decomposed_domain_components_with_option_a_shielding(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace/manager');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->where('activeRole', 'manager')
            ->where('currentGym.id', $this->gymA->id)
            ->where('currentGym.name', 'Facility Alpha')
            ->where('canViewGrossFinancials', false)
            // Option A Shielding: Gross revenue and receivables are strictly masked to 0.00
            ->where('liveDatabase.counts.revenueMTD', '₹0.00')
            ->where('liveDatabase.counts.outstandingDues', '₹0.00')
            ->where('liveDatabase.counts.authorizedRefunds', '₹0.00')
            // Manager sees only explicitly assigned pending refund count (1 out of 2)
            ->where('liveDatabase.counts.pendingRefunds', 1)
            // Option A Shielding: General payment transaction ledger is completely empty
            ->has('liveDatabase.payments', 0)
            // Option A Shielding: Financial reconciliation is null
            ->where('liveDatabase.reconciliation', null)
            // Manager sees only assigned refund requests (1 case)
            ->has('liveDatabase.refundRequests', 1)
            ->where('liveDatabase.refundRequests.0.id', $this->assignedRefundA->id)
            ->where('liveDatabase.refundRequests.0.requestedAmount', '₹800.00')
            // Front-desk operational data remains functional
            ->where('liveDatabase.counts.totalMembers', 1)
            ->has('liveDatabase.packages', 1)
        );
    }

    /*
    |--------------------------------------------------------------------------
    | 2. FINANCIAL ACCESS RESTRICTIONS & REFUND WORKFLOW BOUNDARIES
    |--------------------------------------------------------------------------
    */

    public function test_manager_cannot_export_accounting_csv(): void
    {
        $response = $this->actingAs($this->managerA)->get('/api/finance/export');
        $response->assertForbidden();
    }

    public function test_manager_cannot_inspect_unassigned_refund_cases(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace/manager');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->has('liveDatabase.refundRequests', 1)
            ->where('liveDatabase.refundRequests.0.id', $this->assignedRefundA->id)
        );

        // Ensure unassigned refund ID does not leak in the response props
        $props = $response->original->getData()['page']['props']['liveDatabase']['refundRequests'];
        $ids = collect($props)->pluck('id')->all();
        $this->assertNotContains($this->unassignedRefundA->id, $ids);
    }

    public function test_manager_can_verify_assigned_refund_case(): void
    {
        // 1. Manager can submit review for assigned case
        $response = $this->actingAs($this->managerA)->postJson('/api/refunds/action', [
            'refund_id' => $this->assignedRefundA->id,
            'action' => 'review',
            'review_note' => 'Manager verified relocation documentation',
        ]);

        $response->assertRedirect();
        $this->assignedRefundA->refresh();
        $this->assertEquals('Manager verified relocation documentation', $this->assignedRefundA->review_note);
        $this->assertEquals('pending', $this->assignedRefundA->status);

        // 2. Manager CANNOT approve or execute refund payout (Owner-only privilege)
        $approveResp = $this->actingAs($this->managerA)->postJson('/api/refunds/action', [
            'refund_id' => $this->assignedRefundA->id,
            'action' => 'approve',
        ]);
        $approveResp->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 3. OWNER-ONLY SETTINGS & ADMINISTRATION PREVENTION
    |--------------------------------------------------------------------------
    */

    public function test_manager_cannot_access_owner_workspace_route(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace/owner');
        $response->assertForbidden();
    }

    public function test_manager_cannot_update_facility_settings(): void
    {
        $response = $this->actingAs($this->managerA)->post('/api/settings/gym', [
            'name' => 'Manager Illicit Rename',
            'brand_color' => '#ff0000',
        ]);

        $response->assertForbidden();
        $this->gymA->refresh();
        $this->assertEquals('Facility Alpha', $this->gymA->name);
    }

    public function test_manager_cannot_deactivate_facility_owner_or_staff(): void
    {
        // Manager cannot deactivate Owner
        $ownerDeact = $this->actingAs($this->managerA)->deleteJson("/api/facility/staff/{$this->ownerA->id}");
        $ownerDeact->assertForbidden();

        // Manager cannot deactivate other staff (Owner-only privilege)
        $staffDeact = $this->actingAs($this->managerA)->deleteJson("/api/facility/staff/{$this->trainerA->id}");
        $staffDeact->assertForbidden();
    }

    public function test_manager_cannot_elevate_staff_roles(): void
    {
        $response = $this->actingAs($this->managerA)->putJson("/api/facility/staff/{$this->trainerA->id}", [
            'role' => 'manager',
        ]);

        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 4. MANAGER STAFF INVITATION DELEGATION BOUNDARIES
    |--------------------------------------------------------------------------
    */

    public function test_manager_can_invite_trainers_and_floor_staff(): void
    {
        $response = $this->actingAs($this->managerA)->postJson('/api/facility/invitations', [
            'email' => 'newtrainer@mgr-test.fitforge',
            'role' => 'trainer',
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('facility_invitations', [
            'gym_id' => $this->gymA->id,
            'email' => 'newtrainer@mgr-test.fitforge',
            'role' => 'trainer',
        ]);
    }

    public function test_manager_cannot_invite_managers_or_owners(): void
    {
        // 1. Cannot invite another manager
        $mgrResp = $this->actingAs($this->managerA)->postJson('/api/facility/invitations', [
            'email' => 'peermanager@mgr-test.fitforge',
            'role' => 'manager',
        ]);
        $mgrResp->assertForbidden();

        // 2. Cannot invite an owner
        $ownerResp = $this->actingAs($this->managerA)->postJson('/api/facility/invitations', [
            'email' => 'newowner@mgr-test.fitforge',
            'role' => 'owner',
        ]);
        $ownerResp->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 5. FRONT-DESK OPERATIONAL WORKFLOWS
    |--------------------------------------------------------------------------
    */

    public function test_manager_can_register_new_member(): void
    {
        $response = $this->actingAs($this->managerA)->post('/api/members', [
            'name' => 'New FrontDesk Athlete',
            'email' => 'frontdesk.athlete@mgr-test.fitforge',
            'phone' => '+91 99887 76655',
            'package_id' => $this->packageA->id,
            'paid_amount' => 6000.00,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('users', [
            'email' => 'frontdesk.athlete@mgr-test.fitforge',
            'name' => 'New FrontDesk Athlete',
            'role' => 'member',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 6. CROSS-TENANT ISOLATION
    |--------------------------------------------------------------------------
    */

    public function test_manager_a_cannot_access_gym_b_records_or_workspace_context(): void
    {
        // Manager A attempts to pass Gym B session context
        $response = $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymB->id])
            ->get('/workspace/manager');

        // EnsureActiveMembership redirects to fallback facility or 403s on JSON
        $response->assertRedirect(route('dashboard'));

        // JSON access receives 403 Forbidden
        $jsonResp = $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymB->id])
            ->getJson('/workspace/manager');
        $jsonResp->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 7. OWNER WORKSPACE ACCESS INTEGRITY
    |--------------------------------------------------------------------------
    */

    public function test_owner_can_access_manager_workspace_with_full_authority(): void
    {
        // Owner has hierarchical access to manager workspace
        $response = $this->actingAs($this->ownerA)->get('/workspace/manager');
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->where('currentGym.id', $this->gymA->id)
        );
    }
}
