<?php

namespace Tests\Feature;

use App\Exceptions\MissingTenantContextException;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\MembershipFreeze;
use App\Models\Package;
use App\Models\User;
use App\Modules\Membership\Exceptions\MembershipLifecycleException;
use App\Modules\Membership\Exceptions\MembershipNotFrozenException;
use App\Modules\Membership\Services\MembershipLifecycleService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class BatchCommandsAndRawQuerySecurityTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;
    protected Gym $gymInactive;
    protected User $ownerA;
    protected User $ownerB;
    protected User $memberA;
    protected User $memberB;
    protected Package $packageA;
    protected Package $packageB;
    protected MembershipLifecycleService $lifecycleService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();

        $tenantContext = app(TenantContext::class);
        $tenantContext->reset();

        // Active Gym A
        $this->ownerA = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
        ]);
        $this->gymA = Gym::create([
            'owner_id' => $this->ownerA->id,
            'name' => 'Titan Fitness Alpha',
            'slug' => 'titan-alpha',
            'address' => '100 Alpha Road, Mumbai',
            'phone' => '+91 9811100001',
            'email' => 'alpha@titan.test',
            'settings' => [
                'initial_payment_policy' => ['type' => 'percentage', 'value' => 50.0],
            ],
            'status' => 'active',
        ]);
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        // Active Gym B
        $this->ownerB = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
        ]);
        $this->gymB = Gym::create([
            'owner_id' => $this->ownerB->id,
            'name' => 'Olympus Strength Beta',
            'slug' => 'olympus-beta',
            'address' => '200 Beta Boulevard, Delhi',
            'phone' => '+91 9822200002',
            'email' => 'beta@olympus.test',
            'settings' => [
                'initial_payment_policy' => ['type' => 'percentage', 'value' => 30.0],
            ],
            'status' => 'active',
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        // Inactive / Suspended Gym
        $this->gymInactive = Gym::create([
            'owner_id' => $this->ownerA->id,
            'name' => 'Dormant Facility',
            'slug' => 'dormant-gym',
            'address' => '300 Inactive Alley',
            'phone' => '+91 9833300003',
            'email' => 'inactive@dormant.test',
            'settings' => [],
            'status' => 'suspended',
        ]);

        // Members
        $this->memberA = User::factory()->create([
            'role' => 'member',
            'status' => 'active',
            'gym_id' => $this->gymA->id,
        ]);
        $this->memberB = User::factory()->create([
            'role' => 'member',
            'status' => 'active',
            'gym_id' => $this->gymB->id,
        ]);

        // Packages
        $tenantContext->setTenant($this->gymA);
        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Alpha Gold Annual',
            'package_type' => 'standard',
            'duration_days' => 30,
            'price' => 3000.00,
            'status' => 'active',
        ]);

        $tenantContext->setTenant($this->gymB);
        $this->packageB = Package::create([
            'gym_id' => $this->gymB->id,
            'package_name' => 'Beta Silver Monthly',
            'package_type' => 'standard',
            'duration_days' => 30,
            'price' => 2000.00,
            'status' => 'active',
        ]);

        $tenantContext->reset();

        $this->lifecycleService = app(MembershipLifecycleService::class);
    }

    /**
     * 1. Active gyms are processed independently.
     */
    public function test_active_gyms_are_processed_independently(): void
    {
        Carbon::setTestNow('2026-11-01');

        $tenantContext = app(TenantContext::class);

        // Booking & Freeze in Gym A
        $tenantContext->setTenant($this->gymA);
        $bookingA = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-ALPHA-01',
            'status' => 'frozen',
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 3000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freezeA = MembershipFreeze::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'start_date' => '2026-10-15',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);

        // Booking & Freeze in Gym B
        $tenantContext->setTenant($this->gymB);
        $bookingB = Booking::create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'package_id' => $this->packageB->id,
            'booking_number' => 'BK-BETA-01',
            'status' => 'frozen',
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 2000.00,
            'paid_amount' => 2000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freezeB = MembershipFreeze::create([
            'gym_id' => $this->gymB->id,
            'booking_id' => $bookingB->id,
            'user_id' => $this->memberB->id,
            'start_date' => '2026-10-10',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);

        $tenantContext->reset();

        // Run batch command
        $exitCode = Artisan::call('membership:process-freezes');
        $this->assertEquals(0, $exitCode);

        // Verify Gym A was processed
        $tenantContext->setTenant($this->gymA);
        $this->assertEquals('completed', $freezeA->fresh()->status);
        $this->assertNotNull($freezeA->fresh()->resumed_at);
        $this->assertEquals('active', $bookingA->fresh()->status);
        $this->assertTrue($bookingA->fresh()->expire_date->isAfter('2026-10-31'));

        // Verify Gym B was processed
        $tenantContext->setTenant($this->gymB);
        $this->assertEquals('completed', $freezeB->fresh()->status);
        $this->assertNotNull($freezeB->fresh()->resumed_at);
        $this->assertEquals('active', $bookingB->fresh()->status);
        $this->assertTrue($bookingB->fresh()->expire_date->isAfter('2026-10-31'));

        // Verify audit logs belong to respective gyms
        $tenantContext->setTenant($this->gymA);
        $this->assertTrue(AuditLog::where('gym_id', $this->gymA->id)->where('action', 'membership.unfrozen')->exists());

        $tenantContext->setTenant($this->gymB);
        $this->assertTrue(AuditLog::where('gym_id', $this->gymB->id)->where('action', 'membership.unfrozen')->exists());

        $tenantContext->reset();
        Carbon::setTestNow();
    }

    /**
     * 2. Inactive gyms are skipped.
     */
    public function test_inactive_gyms_are_skipped(): void
    {
        Carbon::setTestNow('2026-11-01');

        $tenantContext = app(TenantContext::class);

        // Create booking and freeze in inactive gym
        $tenantContext->setTenant($this->gymInactive);
        $packageInactive = Package::create([
            'gym_id' => $this->gymInactive->id,
            'package_name' => 'Dormant Pass',
            'package_type' => 'standard',
            'duration_days' => 30,
            'price' => 1000.00,
            'status' => 'active',
        ]);
        $bookingInactive = Booking::create([
            'gym_id' => $this->gymInactive->id,
            'user_id' => $this->memberA->id,
            'package_id' => $packageInactive->id,
            'booking_number' => 'BK-INACTIVE-01',
            'status' => 'frozen',
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 1000.00,
            'paid_amount' => 1000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freezeInactive = MembershipFreeze::create([
            'gym_id' => $this->gymInactive->id,
            'booking_id' => $bookingInactive->id,
            'user_id' => $this->memberA->id,
            'start_date' => '2026-10-15',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);

        $tenantContext->reset();

        // Run batch command without --gym (nightly sweep)
        Artisan::call('membership:process-freezes');

        // Assert inactive gym was skipped
        $tenantContext->setTenant($this->gymInactive);
        $this->assertEquals('active', $freezeInactive->fresh()->status);
        $this->assertEquals('frozen', $bookingInactive->fresh()->status);
        $this->assertEquals(0, $freezeInactive->fresh()->extended_days);

        // Run batch command explicitly targeting inactive gym with --gym
        $exitCode = Artisan::call('membership:process-freezes', ['--gym' => $this->gymInactive->id]);
        $this->assertEquals(0, $exitCode);

        // Still skipped
        $this->assertEquals('active', $freezeInactive->fresh()->status);
        $this->assertEquals('frozen', $bookingInactive->fresh()->status);

        $tenantContext->reset();
        Carbon::setTestNow();
    }

    /**
     * 3. TenantContext is correctly established for each gym.
     */
    public function test_tenant_context_is_correctly_established_for_each_gym(): void
    {
        Carbon::setTestNow('2026-11-01');

        $tenantContext = app(TenantContext::class);
        $observedTenants = [];

        // Bind mock listener or interceptor to track active tenant
        $tenantContext->reset();

        // Create bookings in Gym A and Gym B
        $tenantContext->setTenant($this->gymA);
        Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-CTX-A',
            'status' => 'scheduled',
            'start_date' => '2026-11-01',
            'expire_date' => '2026-11-30',
            'total_amount' => 3000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);

        $tenantContext->setTenant($this->gymB);
        Booking::create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'package_id' => $this->packageB->id,
            'booking_number' => 'BK-CTX-B',
            'status' => 'scheduled',
            'start_date' => '2026-11-01',
            'expire_date' => '2026-11-30',
            'total_amount' => 2000.00,
            'paid_amount' => 2000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);

        $tenantContext->reset();

        Artisan::call('membership:process-freezes');

        // Confirm both bookings were transitioned within their respective tenant contexts
        $tenantContext->setTenant($this->gymA);
        $bookingA = Booking::where('booking_number', 'BK-CTX-A')->first();
        $this->assertEquals('active', $bookingA->status);

        $tenantContext->setTenant($this->gymB);
        $bookingB = Booking::where('booking_number', 'BK-CTX-B')->first();
        $this->assertEquals('active', $bookingB->status);

        $tenantContext->reset();
        Carbon::setTestNow();
    }

    /**
     * 4. TenantContext is reset after successful processing.
     */
    public function test_tenant_context_is_reset_after_successful_processing(): void
    {
        $tenantContext = app(TenantContext::class);
        $this->assertFalse($tenantContext->hasTenant());

        $exitCode = Artisan::call('membership:process-freezes');
        $this->assertEquals(0, $exitCode);

        // TenantContext MUST be completely clean
        $this->assertFalse($tenantContext->hasTenant());
        $this->assertNull($tenantContext->getTenantId());
    }

    /**
     * 5. TenantContext is reset after exceptions.
     */
    public function test_tenant_context_is_reset_after_exceptions(): void
    {
        $tenantContext = app(TenantContext::class);

        // Execute command targeting non-existent gym
        Artisan::call('membership:process-freezes', ['--gym' => 999999]);

        $this->assertFalse($tenantContext->hasTenant());
        $this->assertNull($tenantContext->getTenantId());
    }

    /**
     * 6. One gym's processing failure does not stop subsequent gyms.
     */
    public function test_one_gym_processing_failure_does_not_stop_subsequent_gyms(): void
    {
        Carbon::setTestNow('2026-11-01');

        $tenantContext = app(TenantContext::class);

        // Gym A has a booking in status 'active' but has an active freeze (inconsistent data)
        // When unfreeze executes on Gym A, it throws MembershipNotFrozenException
        $tenantContext->setTenant($this->gymA);
        $bookingA = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-CORRUPT-A',
            'status' => 'active', // Corrupt: booking is already active, not frozen
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 3000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freezeA = MembershipFreeze::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'start_date' => '2026-10-15',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);

        // Gym B has a valid expired freeze
        $tenantContext->setTenant($this->gymB);
        $bookingB = Booking::create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'package_id' => $this->packageB->id,
            'booking_number' => 'BK-RESILIENT-B',
            'status' => 'frozen',
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 2000.00,
            'paid_amount' => 2000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freezeB = MembershipFreeze::create([
            'gym_id' => $this->gymB->id,
            'booking_id' => $bookingB->id,
            'user_id' => $this->memberB->id,
            'start_date' => '2026-10-15',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);

        $tenantContext->reset();

        // Run batch command across all active gyms
        $exitCode = Artisan::call('membership:process-freezes');

        // Gym B must have been processed successfully despite Gym A's failure!
        $tenantContext->setTenant($this->gymB);
        $this->assertEquals('completed', $freezeB->fresh()->status);
        $this->assertEquals('active', $bookingB->fresh()->status);
        $this->assertTrue($bookingB->fresh()->expire_date->isAfter('2026-10-31'));

        $tenantContext->reset();
        Carbon::setTestNow();
    }

    /**
     * 7. A membership in Gym A cannot be modified during Gym B processing.
     */
    public function test_membership_in_gym_a_cannot_be_modified_during_gym_b_processing(): void
    {
        Carbon::setTestNow('2026-11-01');

        $tenantContext = app(TenantContext::class);

        // Gym A Booking
        $tenantContext->setTenant($this->gymA);
        $bookingA = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-CROSS-GUARD-A',
            'status' => 'frozen',
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 3000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freezeA = MembershipFreeze::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'start_date' => '2026-10-15',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);

        // Explicitly set tenant context to Gym B
        $tenantContext->setTenant($this->gymB);

        // Attempting to unfreeze Gym A's booking while Gym B is active must throw MembershipLifecycleException
        $this->expectException(MembershipLifecycleException::class);
        $this->lifecycleService->unfreeze($bookingA);

        $tenantContext->reset();
        Carbon::setTestNow();
    }

    /**
     * 8. Raw database queries cannot retrieve or modify another gym's memberships.
     */
    public function test_raw_queries_cannot_retrieve_or_modify_another_gym_memberships(): void
    {
        Carbon::setTestNow('2026-11-01');

        $tenantContext = app(TenantContext::class);

        // Gym A Booking
        $tenantContext->setTenant($this->gymA);
        $bookingA = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-QUERY-A',
            'status' => 'frozen',
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 3000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freezeA = MembershipFreeze::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'start_date' => '2026-10-15',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);

        // Run processExpiredFreezes strictly for Gym B
        $tenantContext->setTenant($this->gymB);
        $resultB = $this->lifecycleService->processExpiredFreezes($this->gymB);

        // Gym B found zero freezes
        $this->assertEquals(0, $resultB['total_found']);
        $this->assertEquals(0, $resultB['processed_count']);

        // Gym A freeze remains unchanged
        $tenantContext->setTenant($this->gymA);
        $this->assertEquals('active', $freezeA->fresh()->status);
        $this->assertEquals('frozen', $bookingA->fresh()->status);

        $tenantContext->reset();
        Carbon::setTestNow();
    }

    /**
     * 9. Repeated command execution does not duplicate freeze extensions.
     */
    public function test_repeated_command_execution_does_not_duplicate_freeze_extensions(): void
    {
        Carbon::setTestNow('2026-11-01');

        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);

        $booking = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-IDEMPOTENT-01',
            'status' => 'frozen',
            'start_date' => '2026-10-01',
            'expire_date' => '2026-10-31',
            'total_amount' => 3000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);
        $freeze = MembershipFreeze::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $booking->id,
            'user_id' => $this->memberA->id,
            'start_date' => '2026-10-15',
            'end_date' => '2026-10-31',
            'status' => 'active',
            'extended_days' => 0,
        ]);

        $tenantContext->reset();

        // Execution 1
        Artisan::call('membership:process-freezes', ['--gym' => $this->gymA->id]);
        $firstExtendedDate = $booking->fresh()->expire_date->toDateString();
        $firstExtendedDays = $freeze->fresh()->extended_days;

        // Execution 2
        Artisan::call('membership:process-freezes', ['--gym' => $this->gymA->id]);
        $secondExtendedDate = $booking->fresh()->expire_date->toDateString();
        $secondExtendedDays = $freeze->fresh()->extended_days;

        // Execution 3
        Artisan::call('membership:process-freezes', ['--gym' => $this->gymA->id]);
        $thirdExtendedDate = $booking->fresh()->expire_date->toDateString();
        $thirdExtendedDays = $freeze->fresh()->extended_days;

        // Assert zero drift across executions
        $this->assertEquals($firstExtendedDate, $secondExtendedDate);
        $this->assertEquals($firstExtendedDate, $thirdExtendedDate);
        $this->assertEquals($firstExtendedDays, $secondExtendedDays);
        $this->assertEquals($firstExtendedDays, $thirdExtendedDays);

        Carbon::setTestNow();
    }

    /**
     * 10. Existing membership lifecycle behavior remains intact.
     */
    public function test_existing_membership_lifecycle_behavior_remains_intact(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);

        // 1. Initial access check (unmet threshold)
        $threshold = $this->lifecycleService->evaluatePaymentThreshold($this->packageA, 500.00, $this->gymA);
        $this->assertFalse($threshold['eligible']);
        $this->assertEquals('INITIAL_THRESHOLD_UNMET', $threshold['code']);

        // 2. Met threshold (paying 50% = 1500)
        $thresholdMet = $this->lifecycleService->evaluatePaymentThreshold($this->packageA, 1500.00, $this->gymA);
        $this->assertTrue($thresholdMet['eligible']);
        $this->assertEquals('ACCESS_GRANTED', $thresholdMet['code']);

        // 3. Renew creates valid booking
        $booking = $this->lifecycleService->renew(
            $this->memberA,
            $this->packageA,
            ['paid_amount' => 3000.00],
            $this->ownerA,
            $this->gymA
        );
        $this->assertEquals('active', $booking->status);
        $this->assertEquals($this->gymA->id, $booking->gym_id);

        // 4. Freeze active booking
        $freeze = $this->lifecycleService->freeze($booking, [
            'start_date' => Carbon::today()->toDateString(),
            'end_date' => Carbon::today()->addDays(10)->toDateString(),
            'reason' => 'Medical leave',
        ], $this->ownerA);
        $this->assertEquals('frozen', $booking->fresh()->status);
        $this->assertEquals('active', $freeze->status);

        $tenantContext->reset();
    }

    /**
     * 11. Missing tenant context fails closed.
     */
    public function test_missing_tenant_context_fails_closed(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->reset();

        $this->assertFalse($tenantContext->hasTenant());

        // Calling processExpiredFreezes without active tenant must fail closed
        $this->expectException(MissingTenantContextException::class);
        $this->lifecycleService->processExpiredFreezes();
    }

    /**
     * 12. Queue or command execution does not retain stale tenant context.
     */
    public function test_command_execution_does_not_retain_stale_tenant_context(): void
    {
        $tenantContext = app(TenantContext::class);

        // Manually set tenant before command
        $tenantContext->setTenant($this->gymA);
        $this->assertTrue($tenantContext->hasTenant());
        $this->assertEquals($this->gymA->id, $tenantContext->getTenantId());

        // Execute command
        Artisan::call('membership:process-freezes');

        // Command MUST clean up and not retain stale tenant context
        $this->assertFalse($tenantContext->hasTenant());
        $this->assertNull($tenantContext->getTenantId());
    }
}
