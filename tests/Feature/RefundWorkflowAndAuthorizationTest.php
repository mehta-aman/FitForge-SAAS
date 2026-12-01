<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\Finance\Services\FinancialService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class RefundWorkflowAndAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;
    protected User $ownerA;
    protected User $ownerB;
    protected User $managerA;
    protected User $managerB;
    protected User $memberA;
    protected User $memberA2;
    protected User $memberB;
    protected User $superAdmin;
    protected Package $packageA;
    protected Booking $bookingA;
    protected Package $packageB;
    protected Booking $bookingB;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('db:seed');

        $tenantContext = app(TenantContext::class);

        // Facility A
        $this->ownerA = User::factory()->create(['role' => 'owner', 'status' => 'active']);
        $this->gymA = Gym::create([
            'name' => 'Titan Gym A',
            'slug' => 'titan-gym-a',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
        ]);
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        // Facility B
        $this->ownerB = User::factory()->create(['role' => 'owner', 'status' => 'active']);
        $this->gymB = Gym::create([
            'name' => 'Apex Gym B',
            'slug' => 'apex-gym-b',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        // Managers
        $this->managerA = User::factory()->create([
            'role' => 'manager',
            'status' => 'active',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->managerA->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => Carbon::now(),
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ]);

        $this->managerB = User::factory()->create([
            'role' => 'manager',
            'status' => 'active',
            'gym_id' => $this->gymB->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->managerB->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => Carbon::now(),
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ]);

        // Members
        $this->memberA = User::factory()->create(['role' => 'member', 'status' => 'active', 'gym_id' => $this->gymA->id]);
        $this->memberA2 = User::factory()->create(['role' => 'member', 'status' => 'active', 'gym_id' => $this->gymA->id]);
        $this->memberB = User::factory()->create(['role' => 'member', 'status' => 'active', 'gym_id' => $this->gymB->id]);

        // Super Admin
        $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first();
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        // Packages & Bookings
        $tenantContext->setTenant($this->gymA);
        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Titan Gold Annual',
            'package_type' => 'annual',
            'duration_days' => 365,
            'price' => 12000.00,
            'status' => 'active',
        ]);
        $this->bookingA = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-REF-A01',
            'status' => 'active',
            'start_date' => Carbon::now()->format('Y-m-d'),
            'expire_date' => Carbon::now()->addYear()->format('Y-m-d'),
            'total_amount' => 12000.00,
            'paid_amount' => 12000.00,
            'balance_due' => 0.0,
            'payment_status' => 'full',
        ]);
        Payment::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA->id,
            'user_id' => $this->memberA->id,
            'receipt_no' => 'PAY-REF-A01',
            'amount' => 12000.00,
            'payment_method' => 'Cash',
            'payment_date' => Carbon::now(),
        ]);
        $tenantContext->reset();

        $tenantContext->setTenant($this->gymB);
        $this->packageB = Package::create([
            'gym_id' => $this->gymB->id,
            'package_name' => 'Apex Platinum Pass',
            'package_type' => 'annual',
            'duration_days' => 365,
            'price' => 15000.00,
            'status' => 'active',
        ]);
        $this->bookingB = Booking::create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'package_id' => $this->packageB->id,
            'booking_number' => 'BK-REF-B01',
            'status' => 'active',
            'start_date' => Carbon::now()->format('Y-m-d'),
            'expire_date' => Carbon::now()->addYear()->format('Y-m-d'),
            'total_amount' => 15000.00,
            'paid_amount' => 15000.00,
            'balance_due' => 0.0,
            'payment_status' => 'full',
        ]);
        Payment::create([
            'gym_id' => $this->gymB->id,
            'booking_id' => $this->bookingB->id,
            'user_id' => $this->memberB->id,
            'receipt_no' => 'PAY-REF-B01',
            'amount' => 15000.00,
            'payment_method' => 'Card',
            'payment_date' => Carbon::now(),
        ]);
        $tenantContext->reset();
    }

    /**
     * Helper to create pending refund on Booking A.
     */
    protected function createPendingRefundA(float $amount = 3000.00, ?User $assignedTo = null): RefundRequest
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);
        $refund = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->memberA->id,
            'assigned_to_user_id' => $assignedTo?->id,
            'requested_amount' => $amount,
            'refundable_balance' => max(0, $this->bookingA->paid_amount - $amount),
            'reason' => 'Relocation / schedule conflict',
            'status' => 'pending',
        ]);
        $tenantContext->reset();

        return $refund;
    }

    /**
     * 1. Owner can assign an eligible Manager.
     */
    public function test_owner_can_assign_eligible_manager(): void
    {
        $refund = $this->createPendingRefundA();

        $response = $this->actingAs($this->ownerA)->post('/api/refunds/assign', [
            'refund_id' => $refund->id,
            'assigned_to_user_id' => $this->managerA->id,
        ]);

        $response->assertRedirect();
        $this->assertEquals($this->managerA->id, $refund->fresh()->assigned_to_user_id);

        $this->assertDatabaseHas('audit_logs', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'action' => 'refund.assigned',
            'entity_id' => $refund->id,
        ]);
    }

    /**
     * 2. Owner cannot assign a Manager from another gym.
     */
    public function test_owner_cannot_assign_manager_from_another_gym(): void
    {
        $refund = $this->createPendingRefundA();

        $response = $this->actingAs($this->ownerA)->post('/api/refunds/assign', [
            'refund_id' => $refund->id,
            'assigned_to_user_id' => $this->managerB->id,
        ]);

        $response->assertStatus(403);
        $this->assertNull($refund->fresh()->assigned_to_user_id);
    }

    /**
     * 3. Manager cannot review an unassigned refund.
     */
    public function test_manager_cannot_review_unassigned_refund(): void
    {
        $refund = $this->createPendingRefundA(); // assigned_to_user_id is null

        $response = $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'review',
            'review_note' => 'Attempting review without assignment',
        ]);

        $response->assertStatus(403);
        $this->assertNull($refund->fresh()->review_note);
    }

    /**
     * 4. Assigned Manager can submit a review note.
     */
    public function test_assigned_manager_can_submit_review_note(): void
    {
        $refund = $this->createPendingRefundA(3000.00, $this->managerA);

        $response = $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'review',
            'review_note' => 'Verified medical certificate and relocation documentation.',
        ]);

        $response->assertRedirect();
        $this->assertEquals('Verified medical certificate and relocation documentation.', $refund->fresh()->review_note);

        $this->assertDatabaseHas('audit_logs', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->managerA->id,
            'action' => 'refund.reviewed',
            'entity_id' => $refund->id,
        ]);
    }

    /**
     * 5. Manager review leaves status as pending.
     */
    public function test_manager_review_leaves_status_as_pending(): void
    {
        $refund = $this->createPendingRefundA(2500.00, $this->managerA);

        $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'review',
            'review_note' => 'Review completed: member is eligible for prorated refund.',
        ]);

        $this->assertEquals('pending', $refund->fresh()->status);
        $this->assertEquals(12000.00, (float) $this->bookingA->fresh()->paid_amount);
    }

    /**
     * 6. Manager cannot approve a refund.
     */
    public function test_manager_cannot_approve_a_refund(): void
    {
        $refund = $this->createPendingRefundA(3000.00, $this->managerA);

        $response = $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
            'review_note' => 'Manager trying to approve',
        ]);

        $response->assertStatus(403);
        $this->assertEquals('pending', $refund->fresh()->status);
    }

    /**
     * 7. Manager cannot reject a refund.
     */
    public function test_manager_cannot_reject_a_refund(): void
    {
        $refund = $this->createPendingRefundA(3000.00, $this->managerA);

        $response = $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'reject',
            'review_note' => 'Manager trying to reject',
        ]);

        $response->assertStatus(403);
        $this->assertEquals('pending', $refund->fresh()->status);
    }

    /**
     * 8. Manager cannot execute a refund.
     */
    public function test_manager_cannot_execute_a_refund(): void
    {
        $refund = $this->createPendingRefundA(3000.00, $this->managerA);

        $response = $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'process',
            'review_note' => 'Manager trying to process',
        ]);

        $response->assertStatus(403);
        $this->assertEquals('pending', $refund->fresh()->status);
    }

    /**
     * 9. Owner can approve an eligible refund.
     */
    public function test_owner_can_approve_an_eligible_refund(): void
    {
        $refund = $this->createPendingRefundA(4000.00, $this->managerA);

        $response = $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
            'review_note' => 'Approved per executive policy.',
        ]);

        $response->assertRedirect();
        $this->assertEquals('approved', $refund->fresh()->status);

        $refreshedBooking = $this->bookingA->fresh();
        $this->assertEquals(8000.00, (float) $refreshedBooking->paid_amount);
        $this->assertEquals(4000.00, (float) $refreshedBooking->balance_due);
        $this->assertEquals('partial', $refreshedBooking->payment_status);

        $this->assertDatabaseHas('audit_logs', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'action' => 'refund.authorized',
            'entity_id' => $refund->id,
        ]);
    }

    /**
     * 10. Owner can reject an eligible refund.
     */
    public function test_owner_can_reject_an_eligible_refund(): void
    {
        $refund = $this->createPendingRefundA(4000.00, $this->managerA);

        $response = $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'reject',
            'review_note' => 'Rejected: Refund period has expired.',
        ]);

        $response->assertRedirect();
        $this->assertEquals('rejected', $refund->fresh()->status);
        $this->assertNotNull($refund->fresh()->processed_at);

        // Booking ledger must remain untouched
        $this->assertEquals(12000.00, (float) $this->bookingA->fresh()->paid_amount);
        $this->assertEquals(0.00, (float) $this->bookingA->fresh()->balance_due);

        $this->assertDatabaseHas('audit_logs', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'action' => 'refund.rejected',
            'entity_id' => $refund->id,
        ]);
    }

    /**
     * 11. Only Owner can execute an approved refund.
     */
    public function test_only_owner_can_execute_an_approved_refund(): void
    {
        $refund = $this->createPendingRefundA(3000.00);

        // First, approve the refund
        $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $this->assertEquals('approved', $refund->fresh()->status);

        // Manager cannot execute approved refund
        $resManager = $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'execute',
        ]);
        $resManager->assertStatus(403);

        // Owner executes approved refund
        $resOwner = $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'execute',
        ]);
        $resOwner->assertRedirect();
        $this->assertEquals('processed', $refund->fresh()->status);
        $this->assertNotNull($refund->fresh()->processed_at);

        $this->assertDatabaseHas('audit_logs', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'action' => 'refund.processed',
            'entity_id' => $refund->id,
        ]);
    }

    /**
     * 12. Cross-gym Owner cannot approve or execute a refund.
     */
    public function test_cross_gym_owner_cannot_approve_or_execute_refund(): void
    {
        $refund = $this->createPendingRefundA(3000.00);

        // Owner B attempts to approve Gym A's refund
        $response = $this->actingAs($this->ownerB)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);

        $response->assertStatus(404);
        $this->assertEquals('pending', $refund->fresh()->status);
    }

    /**
     * 13. Member cannot access another member's refund.
     */
    public function test_member_cannot_access_another_members_refund(): void
    {
        // Member A2 attempts to request refund on Member A's booking
        $resRequest = $this->actingAs($this->memberA2)->post('/api/refunds/request', [
            'booking_id' => $this->bookingA->id,
            'requested_amount' => 1000.00,
            'reason' => 'Unauthorized member refund request',
        ]);
        $resRequest->assertStatus(403);

        // Member A2 attempts to action Member A's refund
        $refund = $this->createPendingRefundA(2000.00);
        $resAction = $this->actingAs($this->memberA2)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $resAction->assertStatus(403);
    }

    /**
     * 14. Super Admin without support session cannot manipulate tenant refunds.
     */
    public function test_super_admin_without_support_session_cannot_manipulate_refunds(): void
    {
        $refund = $this->createPendingRefundA(2000.00);

        // Ambient Super Admin attempting to approve
        $resAction = $this->actingAs($this->superAdmin)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $resAction->assertStatus(403);

        // Ambient Super Admin attempting to assign
        $resAssign = $this->actingAs($this->superAdmin)->post('/api/refunds/assign', [
            'refund_id' => $refund->id,
            'assigned_to_user_id' => $this->managerA->id,
        ]);
        $resAssign->assertStatus(403);

        $this->assertEquals('pending', $refund->fresh()->status);
    }

    /**
     * 15. Expired or mismatched support session cannot authorize refund operations.
     */
    public function test_expired_or_mismatched_support_session_cannot_authorize_refunds(): void
    {
        $refund = $this->createPendingRefundA(2000.00);

        // Support session active for Gym B (mismatched facility)
        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymB->id}/impersonate", [
            'reason' => 'Auditing facility financial ledgers for Gym B',
        ]);

        // Super Admin attempts to action Gym A refund
        $response = $this->actingAs($this->superAdmin)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $response->assertStatus(403);

        $this->assertEquals('pending', $refund->fresh()->status);
    }

    /**
     * 16. Duplicate execution is prevented.
     */
    public function test_duplicate_execution_is_prevented(): void
    {
        $refund = $this->createPendingRefundA(3000.00);

        // Approve and execute
        $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'execute',
        ]);
        $this->assertEquals('processed', $refund->fresh()->status);

        // Attempt second execution
        $responseDuplicate = $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'execute',
        ]);

        $responseDuplicate->assertRedirect();
        $responseDuplicate->assertSessionHas('error');
        $this->assertEquals('processed', $refund->fresh()->status);
    }

    /**
     * 17. Concurrent execution cannot produce duplicate refunds.
     */
    public function test_concurrent_execution_cannot_produce_duplicate_refunds(): void
    {
        $refund = $this->createPendingRefundA(2000.00);
        $financialService = app(FinancialService::class);

        // First, approve the refund
        $financialService->processRefund($refund, 'approve', null, $this->ownerA);
        $this->assertEquals('approved', $refund->fresh()->status);

        // Process first execution
        $financialService->processRefund($refund->fresh(), 'process', null, $this->ownerA);
        $this->assertEquals('processed', $refund->fresh()->status);

        // Simulate concurrent second execution
        $this->expectException(FinancialException::class);
        $this->expectExceptionMessage('has already been processed');

        $financialService->processRefund($refund->fresh(), 'process', null, $this->ownerA);
    }

    /**
     * 18. Refund amount cannot exceed the eligible refundable balance.
     */
    public function test_refund_amount_cannot_exceed_eligible_refundable_balance(): void
    {
        // Booking paid_amount is 12000.00, attempting to request 15000.00
        $response = $this->actingAs($this->memberA)->post('/api/refunds/request', [
            'booking_id' => $this->bookingA->id,
            'requested_amount' => 15000.00,
            'reason' => 'Exorbitant refund attempt',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('refund_requests', [
            'booking_id' => $this->bookingA->id,
            'requested_amount' => 15000.00,
        ]);
    }

    /**
     * 19. Failed transactions do not create partial financial records.
     */
    public function test_failed_transactions_do_not_create_partial_records(): void
    {
        $refund = $this->createPendingRefundA(5000.00);
        $financialService = app(FinancialService::class);

        // Artificially corrupt booking paid_amount to simulate an impossible state
        $this->bookingA->update(['paid_amount' => 1000.00]);

        try {
            $financialService->processRefund($refund, 'approve', null, $this->ownerA);
            $this->fail('Expected FinancialException was not thrown');
        } catch (FinancialException $e) {
            $this->assertStringContainsString('cannot exceed total paid amount', $e->getMessage());
        }

        // Assert zero partial mutations
        $refund->refresh();
        $this->assertEquals('pending', $refund->status);
        $this->assertEquals(1000.00, (float) $this->bookingA->fresh()->paid_amount);
        $this->assertDatabaseMissing('audit_logs', [
            'entity_id' => $refund->id,
            'action' => 'refund.authorized',
        ]);
    }

    /**
     * 20. Existing authorized payment and refund workflows continue working.
     */
    public function test_existing_authorized_payment_and_refund_workflows_continue_working(): void
    {
        // 1. Member requests valid refund
        $resReq = $this->actingAs($this->memberA)->post('/api/refunds/request', [
            'booking_id' => $this->bookingA->id,
            'requested_amount' => 3000.00,
            'reason' => 'Standard refund request',
        ]);
        $resReq->assertRedirect();

        $refund = RefundRequest::withoutTenant()
            ->where('booking_id', $this->bookingA->id)
            ->where('requested_amount', 3000.00)
            ->first();
        $this->assertNotNull($refund);

        // 2. Owner assigns to Manager A
        $resAssign = $this->actingAs($this->ownerA)->post('/api/refunds/assign', [
            'refund_id' => $refund->id,
            'assigned_to_user_id' => $this->managerA->id,
        ]);
        $resAssign->assertRedirect();

        // 3. Manager A reviews
        $resRev = $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'review',
            'review_note' => 'Case documents in order.',
        ]);
        $resRev->assertRedirect();
        $this->assertEquals('pending', $refund->fresh()->status);

        // 4. Owner approves
        $resApprove = $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $resApprove->assertRedirect();
        $this->assertEquals('approved', $refund->fresh()->status);

        // 5. Owner executes
        $resExec = $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'execute',
        ]);
        $resExec->assertRedirect();
        $this->assertEquals('processed', $refund->fresh()->status);
        $this->assertNotNull($refund->fresh()->processed_at);

        // Financial invariant check: paid + balance == total
        $b = $this->bookingA->fresh();
        $this->assertEquals((float) $b->total_amount, round((float) $b->paid_amount + (float) $b->balance_due, 2));
    }
}
