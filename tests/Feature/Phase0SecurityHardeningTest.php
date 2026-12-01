<?php

namespace Tests\Feature;

use App\Exceptions\MissingTenantContextException;
use App\Jobs\Middleware\SetTenantContextJobMiddleware;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\MembershipFreeze;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\Finance\Services\FinancialService;
use App\Modules\Membership\Exceptions\MembershipLifecycleException;
use App\Modules\Membership\Services\MembershipLifecycleService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Phase0SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gym1;
    protected Gym $gym2;
    protected User $owner1;
    protected User $owner2;
    protected User $manager1;
    protected User $member1;
    protected User $member2;
    protected User $superAdmin;
    protected Package $package1;
    protected Booking $booking1;
    protected TenantContext $tenantContext;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();

        $this->tenantContext = app(TenantContext::class);
        $this->tenantContext->reset();

        // Facility 1
        $this->owner1 = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
        ]);
        $this->gym1 = Gym::create([
            'owner_id' => $this->owner1->id,
            'name' => 'Titan Alpha Gym',
            'slug' => 'titan-alpha-' . uniqid(),
            'address' => '100 Alpha Way',
            'phone' => '+91 9800000001',
            'email' => 'alpha@titan.test',
            'status' => 'active',
        ]);
        $this->owner1->update(['gym_id' => $this->gym1->id]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gym1->id,
            'user_id' => $this->owner1->id,
            'role' => 'owner',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Facility 2
        $this->owner2 = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
        ]);
        $this->gym2 = Gym::create([
            'owner_id' => $this->owner2->id,
            'name' => 'Olympus Beta Gym',
            'slug' => 'olympus-beta-' . uniqid(),
            'address' => '200 Beta Blvd',
            'phone' => '+91 9800000002',
            'email' => 'beta@olympus.test',
            'status' => 'active',
        ]);
        $this->owner2->update(['gym_id' => $this->gym2->id]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gym2->id,
            'user_id' => $this->owner2->id,
            'role' => 'owner',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Manager in Gym 1
        $this->manager1 = User::factory()->create([
            'role' => 'manager',
            'status' => 'active',
            'gym_id' => $this->gym1->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gym1->id,
            'user_id' => $this->manager1->id,
            'role' => 'manager',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Members
        $this->member1 = User::factory()->create([
            'role' => 'member',
            'status' => 'active',
            'gym_id' => $this->gym1->id,
        ]);
        $this->member2 = User::factory()->create([
            'role' => 'member',
            'status' => 'active',
            'gym_id' => $this->gym2->id,
        ]);

        // Super Admin
        $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first();
        if (!$this->superAdmin) {
            $this->superAdmin = User::factory()->create([
                'name' => 'FitForge Platform SuperAdmin',
                'email' => 'superadmin@fitforge.com',
                'role' => 'super_admin',
                'status' => 'active',
            ]);
        }
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        // Baseline Package & Booking for Gym 1
        $this->tenantContext->setTenant($this->gym1);
        $this->package1 = Package::create([
            'gym_id' => $this->gym1->id,
            'package_name' => 'Titan Annual Pass',
            'package_type' => 'annual',
            'duration_days' => 365,
            'price' => 12000.00,
            'status' => 'active',
        ]);

        $this->booking1 = Booking::create([
            'gym_id' => $this->gym1->id,
            'user_id' => $this->member1->id,
            'package_id' => $this->package1->id,
            'booking_number' => 'BK-ALPHA-SEC-01',
            'status' => 'active',
            'start_date' => Carbon::today()->toDateString(),
            'expire_date' => Carbon::today()->addDays(365)->toDateString(),
            'total_amount' => 12000.00,
            'paid_amount' => 12000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);

        $this->tenantContext->reset();
    }

    /**
     * Test 1: Fail-closed tenancy throws exception without tenant context.
     * Verified against Step 0.4 requirements.
     */
    public function test_fail_closed_tenancy_throws_exception_without_tenant(): void
    {
        $this->tenantContext->reset();
        $this->assertFalse($this->tenantContext->hasTenant());

        $this->expectException(MissingTenantContextException::class);
        Booking::all();
    }

    /**
     * Test 2: Client gym_id spoofing prevention.
     * Verifies that tenant-owned model creation overrides client-supplied gym_id.
     */
    public function test_tenant_creation_overrides_client_supplied_gym_id(): void
    {
        $this->tenantContext->setTenant($this->gym1);

        $package = Package::create([
            'gym_id' => $this->gym2->id, // Attempted spoof of Gym 2 ID
            'package_name' => 'Spoofed Gold Membership',
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 2500,
            'status' => 'active',
        ]);

        // Model must be bound to active tenant (Gym 1), NOT client-supplied Gym 2
        $this->assertEquals($this->gym1->id, $package->fresh()->gym_id);
        $this->assertNotEquals($this->gym2->id, $package->fresh()->gym_id);

        $this->tenantContext->reset();
    }

    /**
     * Test 3: Batch scheduler command per-gym isolation and clean teardown.
     * Verified against Step 0.8 requirements.
     */
    public function test_batch_freeze_processor_iterates_all_active_gyms(): void
    {
        Carbon::setTestNow('2026-11-01');

        $this->tenantContext->setTenant($this->gym1);
        $booking = Booking::create([
            'gym_id' => $this->gym1->id,
            'user_id' => $this->member1->id,
            'package_id' => $this->package1->id,
            'booking_number' => 'BK-BATCH-EXP',
            'status' => 'frozen',
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 12000.00,
            'paid_amount' => 12000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freeze = MembershipFreeze::create([
            'gym_id' => $this->gym1->id,
            'booking_id' => $booking->id,
            'user_id' => $this->member1->id,
            'start_date' => '2026-10-15',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);
        $this->tenantContext->reset();

        $exitCode = Artisan::call('membership:process-freezes');
        $this->assertEquals(0, $exitCode);

        // Assert context was completely cleared after command
        $this->assertFalse($this->tenantContext->hasTenant());
        $this->assertNull($this->tenantContext->getTenantId());

        // Assert freeze was processed
        $this->tenantContext->setTenant($this->gym1);
        $this->assertEquals('completed', $freeze->fresh()->status);
        $this->assertEquals('active', $booking->fresh()->status);

        $this->tenantContext->reset();
        Carbon::setTestNow();
    }

    /**
     * Test 4: Cross-tenant receipt IDOR is blocked.
     * Verified against Step 0.6 requirements.
     */
    public function test_cross_tenant_receipt_idor_is_blocked(): void
    {
        $this->tenantContext->setTenant($this->gym2);
        $package2 = Package::create([
            'gym_id' => $this->gym2->id,
            'package_name' => 'Beta Silver',
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 2000.00,
            'status' => 'active',
        ]);
        $booking2 = Booking::create([
            'gym_id' => $this->gym2->id,
            'user_id' => $this->member2->id,
            'package_id' => $package2->id,
            'booking_number' => 'BK-BETA-SEC-02',
            'status' => 'active',
            'start_date' => Carbon::today()->toDateString(),
            'expire_date' => Carbon::today()->addDays(30)->toDateString(),
            'total_amount' => 2000.00,
            'paid_amount' => 2000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $this->tenantContext->reset();

        // Owner 1 attempts to access Gym 2's receipt
        $response = $this->actingAs($this->owner1)
            ->get(route('receipt.show', $booking2->id));

        $response->assertStatus(403);
    }

    /**
     * Test 5: Unauthorized package creation blocked.
     * Verified against Step 0.6/0.7 requirements.
     */
    public function test_unauthorized_user_cannot_create_packages(): void
    {
        $response = $this->actingAs($this->member1)
            ->post(route('api.packages.store'), [
                'package_name' => 'Hacked VIP Tier',
                'package_type' => 'annual',
                'duration_days' => 365,
                'price' => 10,
            ]);

        $response->assertStatus(403);
    }

    /**
     * Test 6: Tenant context cleanup after HTTP exception.
     * Verified against Step 0.2 requirements.
     */
    public function test_tenant_context_resets_after_http_exception(): void
    {
        $this->get('/non-existent-triggering-404-error');
        app()->terminate();

        $this->assertFalse($this->tenantContext->hasTenant());
        $this->assertNull($this->tenantContext->getTenantId());
    }

    /**
     * Test 7: Queue worker context reset on job completion and exception.
     * Verified against Step 0.2 requirements.
     */
    public function test_queue_worker_resets_tenant_context_between_jobs(): void
    {
        $this->assertFalse($this->tenantContext->hasTenant());

        $middleware = new SetTenantContextJobMiddleware($this->gym1);

        $dummyJob = new class implements ShouldQueue {
            public int $gymId = 1;
        };

        // 1. Success case: context set during job, cleared in finally
        $capturedTenantId = null;
        $middleware->handle($dummyJob, function ($job) use (&$capturedTenantId) {
            $capturedTenantId = app(TenantContext::class)->getTenantId();
            return true;
        });

        $this->assertEquals($this->gym1->id, $capturedTenantId);
        $this->assertFalse($this->tenantContext->hasTenant());
        $this->assertNull($this->tenantContext->getTenantId());

        // 2. Exception case: context guaranteed reset in finally
        try {
            $middleware->handle($dummyJob, function ($job) {
                throw new \RuntimeException('Job failed during async execution.');
            });
        } catch (\RuntimeException $e) {
            // Handled
        }

        $this->assertFalse($this->tenantContext->hasTenant());
        $this->assertNull($this->tenantContext->getTenantId());
    }

    /**
     * Test 8: SuperAdmin support session 30-minute TTL expiry.
     * Verified against Step 0.5 requirements.
     */
    public function test_superadmin_support_session_expires_after_30_minutes(): void
    {
        // Session expired 1 minute ago
        session([
            'support_session' => [
                'gym_id' => $this->gym1->id,
                'gym_name' => $this->gym1->name,
                'super_admin_id' => $this->superAdmin->id,
                'reason' => 'Performing ledger review for support ticket #4492',
                'started_at' => now()->subMinutes(31)->timestamp,
                'expires_at' => now()->subMinute()->timestamp,
            ],
            'impersonating_superadmin_id' => $this->superAdmin->id,
            'impersonated_gym_id' => $this->gym1->id,
        ]);

        $response = $this->actingAs($this->superAdmin)
            ->get(route('dashboard'));

        // Expired support session redirects back to Super Admin console
        $response->assertRedirect(route('super-admin.gyms'));
        $this->assertNull(session('support_session'));
        $this->assertFalse($this->tenantContext->hasTenant());
    }

    /**
     * Test 9: Manager cannot approve or execute refunds under Option A rules.
     * Verified against Step 0.7 requirements.
     */
    public function test_manager_cannot_approve_or_execute_refund(): void
    {
        $this->tenantContext->setTenant($this->gym1);
        $refund = RefundRequest::create([
            'gym_id' => $this->gym1->id,
            'booking_id' => $this->booking1->id,
            'user_id' => $this->member1->id,
            'requested_by_user_id' => $this->member1->id,
            'assigned_to_user_id' => $this->manager1->id,
            'requested_amount' => 2000.00,
            'status' => 'pending',
            'reason' => 'Relocation out of state',
        ]);
        $this->tenantContext->reset();

        // 1. Attempt approval by manager -> 403 Forbidden
        $responseApprove = $this->actingAs($this->manager1)
            ->post(route('api.refunds.action'), [
                'refund_id' => $refund->id,
                'action' => 'approve',
            ]);
        $responseApprove->assertStatus(403);
        $this->assertEquals('pending', $refund->fresh()->status);

        // 2. Attempt execution by manager -> 403 Forbidden
        $responseExecute = $this->actingAs($this->manager1)
            ->post(route('api.refunds.action'), [
                'refund_id' => $refund->id,
                'action' => 'execute',
            ]);
        $responseExecute->assertStatus(403);
        $this->assertEquals('pending', $refund->fresh()->status);
    }

    /**
     * Test 10: Session-authenticated POST rejects requests lacking CSRF token.
     * Verified against Step 0.3 requirements.
     */
    public function test_mutation_routes_reject_requests_missing_csrf(): void
    {
        // Set env away from 'testing' so ValidateCsrfToken::runningUnitTests() returns false
        $this->app['env'] = 'production';

        try {
            $response = $this->withMiddleware()
                ->actingAs($this->owner1)
                ->post(route('api.members.store'), [
                    'name' => 'CSRF Malicious Request',
                    'email' => 'csrf_attacker@test.com',
                    'phone' => '+91 99999 88888',
                ]);

            $response->assertStatus(419);
        } finally {
            $this->app['env'] = 'testing';
        }
    }

    /**
     * Test 11: Spatie permission-team synchronization strictly binds to active gym.
     * Verified against Step 0.2 requirements.
     */
    public function test_spatie_permission_team_id_synchronizes_with_tenant(): void
    {
        $this->tenantContext->setTenant($this->gym1);
        $this->assertEquals($this->gym1->id, getPermissionsTeamId());

        $this->tenantContext->setTenant($this->gym2);
        $this->assertEquals($this->gym2->id, getPermissionsTeamId());

        $this->tenantContext->reset();
        $this->assertNull(getPermissionsTeamId());
    }

    /**
     * Test 12: Financial ledger immutability and duplicate refund prevention.
     * Verified against Step 0.7 requirements.
     */
    public function test_financial_ledger_immutability_and_duplicate_refund_prevention(): void
    {
        $this->tenantContext->setTenant($this->gym1);

        $payment = Payment::create([
            'gym_id' => $this->gym1->id,
            'booking_id' => $this->booking1->id,
            'user_id' => $this->member1->id,
            'amount' => 12000.00,
            'payment_method' => 'Card',
            'receipt_no' => 'REC-SEC-01',
            'payment_date' => Carbon::now(),
        ]);

        $refund = RefundRequest::create([
            'gym_id' => $this->gym1->id,
            'booking_id' => $this->booking1->id,
            'user_id' => $this->member1->id,
            'requested_by_user_id' => $this->member1->id,
            'requested_amount' => 4000.00,
            'status' => 'pending',
            'reason' => 'Downgrade request',
        ]);

        $this->tenantContext->reset();

        $financialService = app(FinancialService::class);

        // 1. Approve refund (Owner)
        $this->actingAs($this->owner1)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $this->assertEquals('approved', $refund->fresh()->status);
        $this->assertEquals(8000.00, (float) $this->booking1->fresh()->paid_amount);
        $this->assertEquals(4000.00, (float) $this->booking1->fresh()->balance_due);

        // 2. Execute refund (Owner)
        $this->actingAs($this->owner1)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'execute',
        ]);
        $this->assertEquals('processed', $refund->fresh()->status);

        // 3. Prevent duplicate execution -> throws FinancialException
        $this->expectException(FinancialException::class);
        $financialService->processRefund($refund->fresh(), 'process', null, $this->owner1);

        // 4. Verify historical payment record was NOT modified or deleted
        $this->assertNotNull($payment->fresh());
        $this->assertEquals(12000.00, (float) $payment->fresh()->amount);
        $this->assertEquals('REC-SEC-01', $payment->fresh()->receipt_no);
    }

    /**
     * Test 13: Manager can submit review note without mutating status.
     * Verified against Step 0.7 requirements.
     */
    public function test_manager_can_submit_review_note_without_mutating_status(): void
    {
        $this->tenantContext->setTenant($this->gym1);
        $refund = RefundRequest::create([
            'gym_id' => $this->gym1->id,
            'booking_id' => $this->booking1->id,
            'user_id' => $this->member1->id,
            'requested_by_user_id' => $this->member1->id,
            'assigned_to_user_id' => $this->manager1->id,
            'requested_amount' => 1500.00,
            'status' => 'pending',
            'reason' => 'Schedule conflict',
        ]);
        $this->tenantContext->reset();

        // Assigned Manager submits review note
        $response = $this->actingAs($this->manager1)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'review',
            'review_note' => 'Member verified eligible for medical partial adjustment.',
        ]);

        $response->assertSessionHasNoErrors();
        $this->assertEquals('pending', $refund->fresh()->status);
        $this->assertEquals('Member verified eligible for medical partial adjustment.', $refund->fresh()->review_note);

        // Audit log verified
        $this->tenantContext->setTenant($this->gym1);
        $this->assertTrue(AuditLog::where('gym_id', $this->gym1->id)
            ->where('action', 'refund.reviewed')
            ->where('entity_id', $refund->id)
            ->exists());
        $this->tenantContext->reset();
    }

    /**
     * Test 14: Cross-gym membership unfreeze attempt is rejected.
     * Verified against Step 0.8 requirements.
     */
    public function test_cross_gym_membership_unfreeze_is_rejected(): void
    {
        $this->tenantContext->setTenant($this->gym1);
        $booking1 = Booking::create([
            'gym_id' => $this->gym1->id,
            'user_id' => $this->member1->id,
            'package_id' => $this->package1->id,
            'booking_number' => 'BK-FROZEN-SEC',
            'status' => 'frozen',
            'start_date' => Carbon::today()->subDays(10)->toDateString(),
            'expire_date' => Carbon::today()->addDays(20)->toDateString(),
            'total_amount' => 12000.00,
            'paid_amount' => 12000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $this->tenantContext->reset();

        // While tenant context is set to Gym 2, unfreezing Gym 1 booking must fail
        $this->tenantContext->setTenant($this->gym2);
        $lifecycleService = app(MembershipLifecycleService::class);

        $this->expectException(MembershipLifecycleException::class);
        $lifecycleService->unfreeze($booking1);

        $this->tenantContext->reset();
    }
}
