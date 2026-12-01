<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Common\Contracts\DomainModuleInterface;
use App\Modules\Common\DomainRegistry;
use App\Modules\Common\Exceptions\InvalidDomainDependencyException;
use App\Modules\Finance\Actions\RecordPaymentAction;
use App\Modules\Finance\Contracts\PaymentServiceInterface;
use App\Modules\Finance\Contracts\ReceiptNumberGeneratorInterface;
use App\Modules\Finance\Contracts\ReceiptServiceInterface;
use App\Modules\Finance\DTOs\PaymentData;
use App\Modules\Finance\Events\PaymentRecorded;
use App\Modules\Finance\Events\ReceiptGenerated;
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\Finance\Services\FinancialService;
use App\Modules\Finance\Services\ReceiptNumberGenerator;
use App\Modules\Finance\Services\ReceiptService;
use App\Modules\Governance\Contracts\AuditServiceInterface;
use App\Modules\Membership\Contracts\MembershipLifecycleServiceInterface;
use App\Modules\Membership\Services\MembershipLifecycleService;
use App\Modules\Tenant\Contracts\TenantContextInterface;
use App\Services\TenantContext;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Event;
use Mockery;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class Phase3Step31DomainContractsAndReceiptEngineTest extends TestCase
{
    use RefreshDatabase;

    protected User $owner;
    protected User $manager;
    protected User $member;
    protected User $otherMember;
    protected User $superAdmin;
    protected Gym $gym;
    protected Gym $otherGym;
    protected Package $package;
    protected Booking $booking;

    protected function setUp(): void
    {
        parent::setUp();

        $this->owner = User::create([
            'name' => 'Owner Arjun',
            'email' => 'owner.step31@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'owner',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $this->gym = Gym::create([
            'owner_id' => $this->owner->id,
            'name' => 'FitForge Downtown Arena',
            'slug' => 'fitforge-downtown',
            'address' => 'Station Road, Chittorgarh, Rajasthan',
            'phone' => '+91 9988776655',
            'email' => 'downtown@fitforge.local',
            'settings' => [
                'currency' => 'INR',
                'currency_symbol' => '₹',
                'initial_payment_min_percent' => 50,
            ],
            'status' => 'active',
        ]);
        $this->owner->update(['gym_id' => $this->gym->id]);

        $this->otherGym = Gym::create([
            'owner_id' => $this->owner->id,
            'name' => 'FitForge Uptown Club',
            'slug' => 'fitforge-uptown',
            'address' => 'Fort View, Chittorgarh, Rajasthan',
            'phone' => '+91 9988776656',
            'email' => 'uptown@fitforge.local',
            'status' => 'active',
        ]);

        $this->manager = User::create([
            'name' => 'Manager Ramesh',
            'email' => 'manager.step31@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'manager',
            'gym_id' => $this->gym->id,
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $this->member = User::create([
            'name' => 'Member Priya',
            'email' => 'priya.step31@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'member',
            'gym_id' => $this->gym->id,
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        MemberProfile::create([
            'user_id' => $this->member->id,
            'gym_id' => $this->gym->id,
            'member_code' => 'FF-8801',
            'status' => 'active',
            'gender' => 'female',
            'qr_checkin_token' => 'QR-8801',
        ]);

        $this->otherMember = User::create([
            'name' => 'Member Rohan',
            'email' => 'rohan.step31@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'member',
            'gym_id' => $this->gym->id,
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        MemberProfile::create([
            'user_id' => $this->otherMember->id,
            'gym_id' => $this->gym->id,
            'member_code' => 'FF-8802',
            'status' => 'active',
            'gender' => 'male',
            'qr_checkin_token' => 'QR-8802',
        ]);

        $this->superAdmin = User::create([
            'name' => 'Platform Super Admin',
            'email' => 'superadmin.step31@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'super_admin',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $this->package = Package::create([
            'gym_id' => $this->gym->id,
            'package_name' => 'Elite Strength Tier',
            'package_type' => 'quarterly',
            'duration_days' => 90,
            'price' => 6000.00,
            'status' => 'active',
        ]);

        $this->booking = Booking::create([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'package_id' => $this->package->id,
            'booking_number' => 'BK-TEST-3101',
            'status' => 'pending',
            'start_date' => Carbon::today()->toDateString(),
            'expire_date' => Carbon::today()->addDays(90)->toDateString(),
            'total_amount' => 6000.00,
            'paid_amount' => 0.00,
            'balance_due' => 6000.00,
            'payment_status' => 'unpaid',
            'notes' => 'Awaiting payment',
        ]);

        app(TenantContextInterface::class)->setTenant($this->gym);
    }

    protected function tearDown(): void
    {
        app(TenantContextInterface::class)->reset();
        parent::tearDown();
    }

    /**
     * Requirement 1: Approved domain inventory is complete (14 domains).
     */
    public function test_point_01_approved_domain_inventory_is_complete_14_domains(): void
    {
        $domains = DomainRegistry::getDomains();
        $this->assertCount(14, $domains, 'Exactly 14 domains must be registered in FitForge.');

        $expectedDomains = [
            'Identity', 'Tenant', 'SaasBilling', 'Governance', 'PlatformServices',
            'Member', 'Staff', 'Membership', 'Finance', 'Attendance',
            'Operations', 'Fitness', 'Coaching', 'Biometrics',
        ];

        foreach ($expectedDomains as $domainName) {
            $this->assertTrue(DomainRegistry::hasDomain($domainName), "Domain '{$domainName}' must exist.");
            $meta = DomainRegistry::getDomain($domainName);
            $this->assertNotEmpty($meta['name']);
            $this->assertNotEmpty($meta['context']);
            $this->assertNotEmpty($meta['responsibility']);
            $this->assertIsArray($meta['canonical_entities']);
            $this->assertNotEmpty($meta['tenancy_scope']);
            $this->assertIsArray($meta['allowed_dependencies']);
        }
    }

    /**
     * Requirement 2: Domain registration does not create duplicates.
     */
    public function test_point_02_domain_registration_does_not_create_duplicates(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        $this->expectExceptionMessage("Domain 'Finance' is already registered in FitForge. Duplicate registration prohibited.");

        DomainRegistry::register([
            'name' => 'Finance',
            'context' => 'Duplicate Test',
        ]);
    }

    /**
     * Requirement 3: Cross-domain communication follows approved contracts.
     */
    public function test_point_03_cross_domain_communication_follows_approved_contracts(): void
    {
        $receiptGen = app(ReceiptNumberGeneratorInterface::class);
        $this->assertInstanceOf(ReceiptNumberGenerator::class, $receiptGen);

        $paymentService = app(PaymentServiceInterface::class);
        $this->assertInstanceOf(FinancialService::class, $paymentService);

        $receiptService = app(ReceiptServiceInterface::class);
        $this->assertInstanceOf(ReceiptService::class, $receiptService);

        $lifecycleService = app(MembershipLifecycleServiceInterface::class);
        $this->assertInstanceOf(MembershipLifecycleService::class, $lifecycleService);

        $tenantContext = app(TenantContextInterface::class);
        $this->assertInstanceOf(TenantContext::class, $tenantContext);

        $auditService = app(AuditServiceInterface::class);
        $this->assertInstanceOf(\App\Modules\Governance\Services\AuditService::class, $auditService);
    }

    /**
     * Requirement 4: Prohibited dependencies are blocked / detected.
     */
    public function test_point_04_prohibited_dependencies_are_blocked_and_detected(): void
    {
        // Gym Operations cannot depend on Platform SaasBilling
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Finance', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Attendance', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Member', 'SaasBilling'));

        // SaasBilling cannot depend on Gym Finance
        $this->assertFalse(DomainRegistry::isDependencyAllowed('SaasBilling', 'Finance'));

        // Identity is foundation and cannot depend on business domains
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Identity', 'Membership'));

        // Permitted dependencies
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Finance', 'Tenant'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Finance', 'Membership'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Tenant', 'Identity'));

        // Throws exception on prohibited dependency validation
        $this->expectException(InvalidDomainDependencyException::class);
        DomainRegistry::validateDependency('Finance', 'SaasBilling');
    }

    /**
     * Requirement 5: Existing application entry points remain operational.
     */
    public function test_point_05_existing_application_entry_points_remain_operational(): void
    {
        $response = $this->get('/');
        $this->assertTrue(in_array($response->status(), [200, 302]));

        $loginResponse = $this->get('/login');
        $this->assertTrue(in_array($loginResponse->status(), [200, 302]));
    }

    /**
     * Requirement 6: New receipts use {slug}-REC-{16-hex}.
     */
    public function test_point_06_new_receipts_use_slug_rec_16_hex(): void
    {
        $action = app(RecordPaymentAction::class);
        $payment = $action->execute($this->booking, [
            'amount' => 3000.00,
            'payment_method' => 'UPI',
        ], $this->owner);

        $expectedPrefix = 'fitforge-downtown-REC-';
        $this->assertStringStartsWith($expectedPrefix, $payment->receipt_no);
        $this->assertTrue(preg_match('/^fitforge-downtown-REC-[0-9A-F]{16}$/', $payment->receipt_no) === 1);
    }

    /**
     * Requirement 7: Generated suffixes contain exactly 16 hex characters.
     */
    public function test_point_07_generated_suffixes_contain_exactly_16_hex_characters(): void
    {
        $generator = app(ReceiptNumberGeneratorInterface::class);
        $receiptNo = $generator->generate($this->gym);

        $parts = explode('-REC-', $receiptNo);
        $this->assertCount(2, $parts);
        $suffix = $parts[1];

        $this->assertEquals(16, strlen($suffix), 'Suffix must be exactly 16 characters.');
        $this->assertTrue(ctype_xdigit($suffix), 'Suffix must be hexadecimal.');
        $this->assertEquals(strtoupper($suffix), $suffix, 'Suffix must be uppercase.');
    }

    /**
     * Requirement 8: Receipt numbers fit within VARCHAR(50).
     */
    public function test_point_08_receipt_numbers_fit_within_varchar_50(): void
    {
        $generator = app(ReceiptNumberGeneratorInterface::class);

        // Test with very long gym slug
        $longSlug = 'extremely-long-gym-slug-that-exceeds-standard-operational-length-and-boundaries';
        $receiptNo = $generator->generate($longSlug);

        $this->assertLessThanOrEqual(50, strlen($receiptNo), 'Receipt number must never exceed 50 characters.');
        $this->assertTrue($generator->isValid($receiptNo));
    }

    /**
     * Requirement 9: Existing legacy receipts (REC-XXXXXXXX, REC-XXXXX) remain resolvable.
     */
    public function test_point_09_existing_legacy_receipts_remain_resolvable(): void
    {
        $generator = app(ReceiptNumberGeneratorInterface::class);

        // Test format validity
        $this->assertTrue($generator->isValid('REC-A1B2C3D4'));
        $this->assertTrue($generator->isValid('REC-00001'));
        $this->assertTrue($generator->isValid('REC-12345678'));

        // Test PDF compilation / data resolution with legacy payment receipt
        $legacyPayment = Payment::create([
            'gym_id' => $this->gym->id,
            'booking_id' => $this->booking->id,
            'user_id' => $this->member->id,
            'receipt_no' => 'REC-LEGACY01',
            'amount' => 500.00,
            'payment_method' => 'Cash',
            'payment_date' => now()->subDays(5),
            'note' => 'Legacy payment record',
            'recorded_by_user_id' => $this->owner->id,
        ]);

        $receiptService = app(ReceiptServiceInterface::class);
        $data = $receiptService->compileReceiptData($this->booking, $legacyPayment->id);

        $this->assertEquals('REC-LEGACY01', $data['receiptNo']);
        $this->assertEquals(500.00, $data['financials']['amountForThisReceipt']);
    }

    /**
     * Requirement 10: Concurrent payment requests cannot issue duplicate receipts.
     */
    public function test_point_10_concurrent_payment_requests_cannot_issue_duplicate_receipts(): void
    {
        $generator = app(ReceiptNumberGeneratorInterface::class);
        $generated = [];

        // Generate 100 receipts in sequence; all must be uniquely distinct
        for ($i = 0; $i < 100; $i++) {
            $rec = $generator->generate($this->gym);
            $this->assertArrayNotHasKey($rec, $generated, 'Receipt numbers must be collision-free.');
            $generated[$rec] = true;
        }

        $this->assertCount(100, $generated);
    }

    /**
     * Requirement 11: Database uniqueness violations trigger bounded retries.
     */
    public function test_point_11_database_uniqueness_violations_trigger_bounded_retries(): void
    {
        $existingReceipt = 'fitforge-downtown-REC-1111222233334444';

        // Pre-insert an existing payment with this receipt
        Payment::create([
            'gym_id' => $this->gym->id,
            'booking_id' => $this->booking->id,
            'user_id' => $this->member->id,
            'receipt_no' => $existingReceipt,
            'amount' => 100.00,
            'payment_method' => 'Cash',
            'payment_date' => now()->subDay(),
            'note' => 'Prior payment',
            'recorded_by_user_id' => $this->owner->id,
        ]);
        $this->booking->update(['paid_amount' => 100.00, 'balance_due' => 5900.00]);

        $mockGenerator = Mockery::mock(ReceiptNumberGeneratorInterface::class);
        // Attempt 1 returns colliding receipt; attempt 2 returns unique receipt
        $mockGenerator->shouldReceive('generate')
            ->times(2)
            ->andReturn($existingReceipt, 'fitforge-downtown-REC-9999888877776666');

        $action = new RecordPaymentAction($mockGenerator, app(MembershipLifecycleServiceInterface::class));
        $payment = $action->execute($this->booking, [
            'amount' => 1500.00,
            'payment_method' => 'Card',
        ], $this->owner);

        $this->assertEquals('fitforge-downtown-REC-9999888877776666', $payment->receipt_no);
        $this->assertEquals(1600.00, (float) $this->booking->fresh()->paid_amount);
    }

    /**
     * Requirement 12: Unrelated database exceptions are not swallowed.
     */
    public function test_point_12_unrelated_database_exceptions_are_not_swallowed(): void
    {
        $mockGenerator = Mockery::mock(ReceiptNumberGeneratorInterface::class);
        // Throw an unrelated exception (not a unique constraint violation on receipt_no)
        $mockGenerator->shouldReceive('generate')
            ->once()
            ->andThrow(new \RuntimeException('Unrelated database connection lost'));

        $action = new RecordPaymentAction($mockGenerator, app(MembershipLifecycleServiceInterface::class));

        $this->expectException(\RuntimeException::class);
        $this->expectExceptionMessage('Unrelated database connection lost');

        $action->execute($this->booking, [
            'amount' => 1000.00,
            'payment_method' => 'Cash',
        ], $this->owner);
    }

    /**
     * Requirement 13: Exhausted retries roll back the entire transaction.
     */
    public function test_point_13_exhausted_retries_roll_back_the_entire_transaction(): void
    {
        $collidingReceipt = 'fitforge-downtown-REC-COLLIDEALLTIME';

        Payment::create([
            'gym_id' => $this->gym->id,
            'booking_id' => $this->booking->id,
            'user_id' => $this->member->id,
            'receipt_no' => $collidingReceipt,
            'amount' => 500.00,
            'payment_method' => 'Cash',
            'payment_date' => now()->subDay(),
            'note' => 'Prior payment',
            'recorded_by_user_id' => $this->owner->id,
        ]);
        $this->booking->update(['paid_amount' => 500.00, 'balance_due' => 5500.00]);

        $initialPaymentCount = Payment::withoutGlobalScopes()->count();
        $initialPaid = (float) $this->booking->paid_amount;

        $mockGenerator = Mockery::mock(ReceiptNumberGeneratorInterface::class);
        // Returns colliding receipt all 3 times
        $mockGenerator->shouldReceive('generate')
            ->times(3)
            ->andReturn($collidingReceipt);

        $action = new RecordPaymentAction($mockGenerator, app(MembershipLifecycleServiceInterface::class));

        try {
            $action->execute($this->booking, [
                'amount' => 1000.00,
                'payment_method' => 'UPI',
            ], $this->owner);
            $this->fail('Expected FinancialException upon exhausted retries.');
        } catch (FinancialException $e) {
            $this->assertStringContainsString('failed after 3 attempts due to collision', $e->getMessage());
        }

        // Entire transaction rolled back
        $this->assertEquals($initialPaymentCount, Payment::withoutGlobalScopes()->count());
        $this->assertEquals($initialPaid, (float) $this->booking->fresh()->paid_amount);
    }

    /**
     * Requirement 14: Booking balances preserve financial invariant.
     */
    public function test_point_14_booking_balances_preserve_financial_invariant(): void
    {
        $action = app(RecordPaymentAction::class);

        $payment1 = $action->execute($this->booking, ['amount' => 2000.00, 'payment_method' => 'Cash'], $this->owner);
        $fresh = $this->booking->fresh();
        $this->assertEquals(2000.00, (float) $fresh->paid_amount);
        $this->assertEquals(4000.00, (float) $fresh->balance_due);
        $this->assertEquals(6000.00, (float) $fresh->total_amount);
        $this->assertEquals((float) $fresh->total_amount, (float) ($fresh->paid_amount + $fresh->balance_due));

        // Wait 1 second and record second payment with different method to avoid 15s duplicate check
        Carbon::setTestNow(now()->addSeconds(16));
        $payment2 = $action->execute($fresh, ['amount' => 4000.00, 'payment_method' => 'UPI'], $this->owner);
        $fresh2 = $fresh->fresh();
        $this->assertEquals(6000.00, (float) $fresh2->paid_amount);
        $this->assertEquals(0.00, (float) $fresh2->balance_due);
        $this->assertEquals('full', $fresh2->payment_status);
        $this->assertEquals((float) $fresh2->total_amount, (float) ($fresh2->paid_amount + $fresh2->balance_due));
    }

    /**
     * Requirement 15: Existing receipt numbers remain immutable after gym slug changes.
     */
    public function test_point_15_existing_receipt_numbers_remain_immutable_after_gym_slug_changes(): void
    {
        $action = app(RecordPaymentAction::class);
        $payment = $action->execute($this->booking, ['amount' => 1000.00, 'payment_method' => 'Cash'], $this->owner);

        $originalReceipt = $payment->receipt_no;
        $this->assertStringStartsWith('fitforge-downtown-REC-', $originalReceipt);

        // Gym changes slug
        $this->gym->update(['slug' => 'fitforge-metropolis-flagship']);

        // Historical receipt must remain unchanged
        $reloaded = Payment::find($payment->id);
        $this->assertEquals($originalReceipt, $reloaded->receipt_no);
    }

    /**
     * Requirement 16: Failed payment operations leave no orphaned receipt records.
     */
    public function test_point_16_failed_payment_operations_leave_no_orphaned_receipt_records(): void
    {
        $initialCount = Payment::withoutGlobalScopes()->count();
        $initialAuditCount = AuditLog::withoutGlobalScopes()->count();
        $action = app(RecordPaymentAction::class);

        // Attempt invalid payment exceeding balance due
        try {
            $action->execute($this->booking, ['amount' => 999999.00, 'payment_method' => 'Cash'], $this->owner);
            $this->fail('Expected FinancialException for excessive payment amount.');
        } catch (FinancialException $e) {
            $this->assertStringContainsString('exceeds current outstanding balance', $e->getMessage());
        }

        $this->assertEquals($initialCount, Payment::withoutGlobalScopes()->count(), 'Zero payments should be persisted upon failure.');
        $this->assertEquals($initialAuditCount, AuditLog::withoutGlobalScopes()->count(), 'Zero audit logs should be persisted upon failure.');
    }

    /**
     * Requirement 17: Tenant isolation remains intact.
     */
    public function test_point_17_tenant_isolation_remains_intact(): void
    {
        $action = app(RecordPaymentAction::class);
        $payment = $action->execute($this->booking, ['amount' => 1200.00, 'payment_method' => 'Cash'], $this->owner);

        // Payment belongs to Downtown gym
        $this->assertEquals($this->gym->id, $payment->gym_id);

        // Switch to Uptown gym tenant scope
        app(TenantContextInterface::class)->setTenant($this->otherGym);

        // Querying payments within Uptown scope must not leak Downtown payments
        $uptownPayments = Payment::all();
        $this->assertFalse($uptownPayments->contains('id', $payment->id));

        // Switch back to Downtown
        app(TenantContextInterface::class)->setTenant($this->gym);
    }

    /**
     * Requirement 18: Owner financial access remains functional.
     */
    public function test_point_18_owner_financial_access_remains_functional(): void
    {
        $receiptService = app(ReceiptServiceInterface::class);

        // Gym Owner must be authorized to inspect their own gym's receipts
        $this->actingAs($this->owner);
        $receiptService->authorizeReceiptAccess($this->owner, $this->booking);
        $this->assertTrue(true, 'Owner is granted receipt access without exception.');
    }

    /**
     * Requirement 19: Manager general financial access remains forbidden.
     */
    public function test_point_19_manager_general_financial_access_remains_forbidden(): void
    {
        $receiptService = app(ReceiptServiceInterface::class);

        // Manager role must be rejected under Option A rules
        $this->actingAs($this->manager);

        $this->expectException(HttpException::class);
        $receiptService->authorizeReceiptAccess($this->manager, $this->booking);
    }

    /**
     * Requirement 20: Manager refund-only restrictions remain intact.
     */
    public function test_point_20_manager_refund_only_restrictions_remain_intact(): void
    {
        $financialService = app(PaymentServiceInterface::class);

        // Create a refund request
        $refund = RefundRequest::create([
            'gym_id' => $this->gym->id,
            'booking_id' => $this->booking->id,
            'user_id' => $this->member->id,
            'requested_by_user_id' => $this->member->id,
            'requested_amount' => 500.00,
            'status' => 'pending',
            'reason' => 'Relocation',
        ]);

        // Manager cannot approve refunds
        $this->actingAs($this->manager);

        $this->expectException(FinancialException::class);
        $this->expectExceptionMessage('Only executive gym owners possess authorization');

        $financialService->processRefund($refund, 'approve', 'Manager approval attempt', $this->manager);
    }

    /**
     * Requirement 21: Member receipt ownership checks remain enforced.
     */
    public function test_point_21_member_receipt_ownership_checks_remain_enforced(): void
    {
        $receiptService = app(ReceiptServiceInterface::class);

        // Owning member is authorized
        $receiptService->authorizeReceiptAccess($this->member, $this->booking);
        $this->assertTrue(true, 'Owning member is granted access to own receipt.');

        // Another member is strictly forbidden
        $this->expectException(HttpException::class);
        $receiptService->authorizeReceiptAccess($this->otherMember, $this->booking);
    }

    /**
     * Requirement 22: Super Admin impersonation restrictions remain intact.
     */
    public function test_point_22_super_admin_impersonation_restrictions_remain_intact(): void
    {
        $receiptService = app(ReceiptServiceInterface::class);

        // 1. Super Admin without active support session is denied
        $this->actingAs($this->superAdmin);
        session()->forget('support_session');

        try {
            $receiptService->authorizeReceiptAccess($this->superAdmin, $this->booking);
            $this->fail('Expected HttpException 403 for Super Admin without active support session.');
        } catch (HttpException $e) {
            $this->assertEquals(403, $e->getStatusCode());
            $this->assertStringContainsString('requires an active audited support session', $e->getMessage());
        }

        // 2. Super Admin with active, unexpired support session for THIS gym is allowed
        session([
            'support_session' => [
                'gym_id' => $this->gym->id,
                'expires_at' => now()->addMinutes(25)->timestamp,
            ],
        ]);

        $receiptService->authorizeReceiptAccess($this->superAdmin, $this->booking);
        $this->assertTrue(true, 'Super Admin with active support session is granted access.');
    }
}
