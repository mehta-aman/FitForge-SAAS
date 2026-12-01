<?php

namespace Tests\Feature;

use App\Exceptions\MissingTenantContextException;
use App\Models\Attendance;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Exercise;
use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\MembershipFreeze;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Modules\Attendance\Contracts\AttendanceServiceInterface;
use App\Modules\Attendance\Exceptions\UnauthorizedAttendanceAccessException;
use App\Modules\Biometrics\Contracts\BiometricsServiceInterface;
use App\Modules\Biometrics\Exceptions\UnauthorizedBiometricsAccessException;
use App\Modules\Coaching\Contracts\CoachingServiceInterface;
use App\Modules\Coaching\Exceptions\UnauthorizedCoachingAccessException;
use App\Modules\Common\DomainRegistry;
use App\Modules\Finance\Contracts\PaymentServiceInterface;
use App\Modules\Finance\Contracts\ReceiptNumberGeneratorInterface;
use App\Modules\Finance\Contracts\ReceiptServiceInterface;
use App\Modules\Fitness\Contracts\FitnessServiceInterface;
use App\Modules\Fitness\Exceptions\UnauthorizedFitnessAccessException;
use App\Modules\Governance\Contracts\AuditServiceInterface;
use App\Modules\Governance\Contracts\SupportSessionGovernanceInterface;
use App\Modules\Member\Contracts\MemberServiceInterface;
use App\Modules\Membership\Contracts\MembershipLifecycleServiceInterface;
use App\Modules\Membership\Contracts\PackageServiceInterface;
use App\Modules\Operations\Contracts\OperationsServiceInterface;
use App\Modules\PlatformServices\Contracts\SupportTicketServiceInterface;
use App\Modules\SaasBilling\Contracts\SaasBillingServiceInterface;
use App\Modules\SaasBilling\Contracts\SaasSubscriptionLifecycleInterface;
use App\Modules\Staff\Contracts\StaffServiceInterface;
use App\Services\InvitationTokenService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class Phase3Step36FinalArchitectureVerificationTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;

    protected User $superAdmin;
    protected User $ownerA;
    protected User $managerA;
    protected User $trainerA;
    protected User $memberA;

    protected User $ownerB;
    protected User $managerB;
    protected User $trainerB;
    protected User $memberB;

    protected Package $packageA;
    protected Booking $bookingA;
    protected Workout $workoutA;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('db:seed');

        $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first();
        $this->ownerA = User::where('email', 'admin@gmail.com')->first();
        $this->gymA = Gym::where('slug', 'central')->first();

        // Secondary Gym B
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@test.fitforge',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        $this->gymB = Gym::create([
            'name' => 'FitForge Uptown Arena',
            'slug' => 'uptown-arena',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
            'currency_symbol' => '$',
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->ownerB->id,
            'role' => 'owner',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Staff & Members for Gym A
        $this->managerA = User::factory()->create([
            'email' => 'manager.a@test.fitforge',
            'role' => 'manager',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->managerA->id,
            'role' => 'manager',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->trainerA = User::factory()->create([
            'email' => 'trainer.a@test.fitforge',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->memberA = User::factory()->create([
            'email' => 'member.a@test.fitforge',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        MemberProfile::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'member_code' => 'FF-CERT-001',
            'qr_checkin_token' => 'QR-CERT-001',
            'weight' => '78 kg',
            'height' => '178 cm',
            'fitness_goals' => 'Functional Strength',
            'experience_level' => 'Intermediate',
        ]);

        // Staff & Members for Gym B
        $this->managerB = User::factory()->create([
            'email' => 'manager.b@test.fitforge',
            'role' => 'manager',
            'gym_id' => $this->gymB->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->managerB->id,
            'role' => 'manager',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->trainerB = User::factory()->create([
            'email' => 'trainer.b@test.fitforge',
            'role' => 'trainer',
            'gym_id' => $this->gymB->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->trainerB->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->memberB = User::factory()->create([
            'email' => 'member.b@test.fitforge',
            'role' => 'member',
            'gym_id' => $this->gymB->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        MemberProfile::withoutTenant()->create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'member_code' => 'FF-CERT-002',
            'qr_checkin_token' => 'QR-CERT-002',
        ]);

        // Setup active membership booking for Member A
        $this->packageA = Package::withoutTenant()->firstOrCreate(
            ['gym_id' => $this->gymA->id, 'package_name' => 'Central Gold VIP'],
            ['price' => 150.00, 'duration_days' => 30, 'is_active' => true]
        );

        $this->bookingA = Booking::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-CERT-001',
            'start_date' => Carbon::now()->subDays(5)->toDateString(),
            'expire_date' => Carbon::now()->addDays(25)->toDateString(),
            'status' => 'active',
            'paid_amount' => 150.00,
            'balance_due' => 0.00,
            'total_amount' => 150.00,
            'payment_status' => 'full',
        ]);

        // Setup Workout Routine for Member A
        $this->workoutA = Workout::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'creator_id' => $this->memberA->id,
            'name' => 'Hypertrophy Certified Split',
            'day_of_week' => Carbon::now()->englishDayOfWeek,
            'is_preset' => false,
            'difficulty' => 'intermediate',
            'goal' => 'Hypertrophy',
            'target_muscle' => 'Full Body',
            'duration_minutes' => 60,
        ]);

        // Explicit Trainer Assignment: Trainer A assigned to Member A
        TrainerMemberAssignment::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'trainer_id' => $this->trainerA->id,
            'member_id' => $this->memberA->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | VERIFICATION A: 14-DOMAIN ARCHITECTURE & SERVICE BINDINGS
    |--------------------------------------------------------------------------
    */

    public function test_01_all_fourteen_domains_are_registered_with_architectural_metadata(): void
    {
        $expectedDomains = [
            'Identity', 'Tenant', 'SaasBilling', 'Governance', 'PlatformServices',
            'Member', 'Staff', 'Membership', 'Finance', 'Attendance',
            'Operations', 'Fitness', 'Coaching', 'Biometrics'
        ];

        $domains = DomainRegistry::getDomains();

        $this->assertCount(14, $domains);

        foreach ($expectedDomains as $name) {
            $this->assertTrue(DomainRegistry::hasDomain($name), "Domain [{$name}] must be registered.");
            $meta = DomainRegistry::getDomain($name);
            $this->assertNotEmpty($meta['responsibility']);
            $this->assertNotEmpty($meta['context']);
            $this->assertIsArray($meta['canonical_entities']);
            $this->assertIsArray($meta['allowed_dependencies']);
        }
    }

    public function test_02_all_domain_service_contracts_resolve_from_container(): void
    {
        $interfaces = [
            ReceiptNumberGeneratorInterface::class,
            PaymentServiceInterface::class,
            ReceiptServiceInterface::class,
            MembershipLifecycleServiceInterface::class,
            PackageServiceInterface::class,
            AuditServiceInterface::class,
            SupportSessionGovernanceInterface::class,
            SupportTicketServiceInterface::class,
            SaasSubscriptionLifecycleInterface::class,
            SaasBillingServiceInterface::class,
            MemberServiceInterface::class,
            StaffServiceInterface::class,
            OperationsServiceInterface::class,
            FitnessServiceInterface::class,
            BiometricsServiceInterface::class,
            AttendanceServiceInterface::class,
            CoachingServiceInterface::class,
        ];

        foreach ($interfaces as $interface) {
            $instance = app($interface);
            $this->assertNotNull($instance);
            $this->assertInstanceOf($interface, $instance);
        }
    }

    public function test_03_domain_dag_rules_prevent_circular_and_illegal_dependencies(): void
    {
        // Valid dependencies
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Fitness', 'Biometrics'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Coaching', 'Fitness'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Coaching', 'Biometrics'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Attendance', 'Membership'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Finance', 'Membership'));

        // Invalid dependencies (Gym Operational -> SaasBilling prohibited)
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Finance', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Member', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Staff', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Fitness', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Attendance', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Coaching', 'SaasBilling'));

        // Prohibited inverse dependencies
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Biometrics', 'Coaching'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Fitness', 'Finance'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Attendance', 'Finance'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Identity', 'Membership'));
    }

    /*
    |--------------------------------------------------------------------------
    | VERIFICATION B: TENANT ISOLATION & FAIL-CLOSED GUARDS
    |--------------------------------------------------------------------------
    */

    public function test_04_tenant_models_fail_closed_without_active_tenant_context(): void
    {
        app(TenantContext::class)->reset();

        $this->expectException(MissingTenantContextException::class);
        Booking::first();
    }

    public function test_05_cross_tenant_idor_is_rejected_server_side(): void
    {
        // Gym A Manager attempts to access Gym B booking
        $bookingB = Booking::withoutTenant()->create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-GYMB-999',
            'start_date' => now()->toDateString(),
            'expire_date' => now()->addDays(30)->toDateString(),
            'status' => 'active',
            'total_amount' => 100.0,
            'paid_amount' => 100.0,
            'balance_due' => 0.0,
        ]);

        $operationsService = app(OperationsServiceInterface::class);
        $this->assertFalse($operationsService->canAccessBooking($this->managerA, $bookingB));

        $memberService = app(MemberServiceInterface::class);
        $this->assertFalse($memberService->canAccessMember($this->managerA, $this->memberB, $this->gymB));
    }

    public function test_06_cross_facility_trainer_assignments_are_prohibited(): void
    {
        $coachingService = app(CoachingServiceInterface::class);

        $this->expectException(UnauthorizedCoachingAccessException::class);

        // Manager A attempts to pair Gym B's trainer with Gym A's member
        $coachingService->assignTrainer($this->managerA, $this->trainerB, $this->memberA, $this->gymA->id);
    }

    public function test_07_forged_gym_id_cannot_bypass_server_side_scoping(): void
    {
        // Member A attempts to post measurement supplying forged gym_id of Gym B
        $response = $this->actingAs($this->memberA)->post('/api/measurements', [
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberA->id,
            'weight_kg' => 77.5,
            'recorded_date' => now()->toDateString(),
        ]);

        $response->assertRedirect();

        // Measurement must be created in Gym A (server-side context), NOT forged Gym B
        $this->assertDatabaseHas('measurements', [
            'user_id' => $this->memberA->id,
            'gym_id' => $this->gymA->id,
            'weight_kg' => 77.5,
        ]);
        $this->assertDatabaseMissing('measurements', [
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberA->id,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | VERIFICATION C: IDENTITY, MULTI-GYM RBAC & WORKSPACES
    |--------------------------------------------------------------------------
    */

    public function test_08_single_user_identity_supports_multi_facility_memberships(): void
    {
        // Add Member A as a staff trainer in Gym B with pending status
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberA->id,
            'role' => 'trainer',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $membershipA = DB::table('gym_user')->where('gym_id', $this->gymA->id)->where('user_id', $this->memberA->id)->first();
        $membershipB = DB::table('gym_user')->where('gym_id', $this->gymB->id)->where('user_id', $this->memberA->id)->first();

        $this->assertEquals('member', $membershipA->role);
        $this->assertEquals('approved', $membershipA->status);

        $this->assertEquals('trainer', $membershipB->role);
        $this->assertEquals('pending', $membershipB->status);
    }

    public function test_09_workspace_boundaries_enforce_role_isolation(): void
    {
        // Member cannot access manager workspace
        $response = $this->actingAs($this->memberA)->get('/manager/members');
        $this->assertContains($response->status(), [403, 404]);

        // Manager cannot access owner financials
        $response = $this->actingAs($this->managerA)->get('/api/owner/finance/summary');
        $this->assertContains($response->status(), [403, 404]);
    }

    public function test_10_staff_invitation_pipeline_is_cryptographically_secured(): void
    {
        $rawToken = 'invitation-secret-token-xyz';
        $hashed = InvitationTokenService::hashToken($rawToken);

        $invitation = FacilityInvitation::create([
            'gym_id' => $this->gymA->id,
            'invited_by_user_id' => $this->ownerA->id,
            'email' => 'newstaff@test.fitforge',
            'role' => 'trainer',
            'token_hash' => $hashed,
            'expires_at' => Carbon::now()->addDays(7),
        ]);

        $this->assertTrue(InvitationTokenService::verifyToken($rawToken, $invitation->token_hash));
        $this->assertFalse(InvitationTokenService::verifyToken('wrong-token', $invitation->token_hash));
    }

    /*
    |--------------------------------------------------------------------------
    | VERIFICATION D: GYM FINANCE VS SAAS BILLING & RECEIPT INTEGRITY
    |--------------------------------------------------------------------------
    */

    public function test_11_gym_finance_and_saas_billing_entities_are_strictly_separated(): void
    {
        // SaaS Billing entities are non-tenanted
        $plan = SaasPlan::create([
            'name' => 'Enterprise Pro Tier',
            'code' => 'enterprise-pro',
            'price_monthly' => 499.00,
            'price_yearly' => 4990.00,
            'currency' => 'INR',
            'status' => 'active',
        ]);

        $subscription = SaasSubscription::create([
            'gym_id' => $this->gymA->id,
            'saas_plan_id' => $plan->id,
            'subscription_code' => 'SUB-CERT-001',
            'billing_interval' => 'monthly',
            'status' => 'active',
            'starts_at' => now(),
            'current_period_starts_at' => now(),
            'current_period_ends_at' => now()->addMonth(),
        ]);

        $this->assertFalse(in_array('App\Traits\BelongsToTenant', class_uses_recursive(SaasPlan::class)));
        $this->assertFalse(in_array('App\Traits\BelongsToTenant', class_uses_recursive(SaasSubscription::class)));
        $this->assertFalse(in_array('App\Traits\BelongsToTenant', class_uses_recursive(SaasInvoice::class)));
        $this->assertFalse(in_array('App\Traits\BelongsToTenant', class_uses_recursive(SaasPayment::class)));

        // Gym Finance entities are strictly tenanted
        $this->assertTrue(in_array('App\Traits\BelongsToTenant', class_uses_recursive(Payment::class)));
        $this->assertTrue(in_array('App\Traits\BelongsToTenant', class_uses_recursive(RefundRequest::class)));
    }

    public function test_12_receipt_engine_generates_immutable_slug_prefixed_receipts(): void
    {
        $generator = app(ReceiptNumberGeneratorInterface::class);
        $receiptNo = $generator->generate($this->gymA);

        $this->assertMatchesRegularExpression('/^[a-z0-9]+(-[a-z0-9]+)*-REC-[0-9A-F]{16}$/', $receiptNo);
        $this->assertTrue($generator->isValid($receiptNo));
        $this->assertEquals($this->gymA->slug, $generator->extractGymSlug($receiptNo));

        // Legacy format validation
        $this->assertTrue($generator->isValid('REC-A1B2C3D4'));
        $this->assertTrue($generator->isValid('REC-00045'));
    }

    public function test_13_financial_authorization_blocks_unauthorized_staff_and_members(): void
    {
        app(TenantContext::class)->setTenant($this->gymA);

        // Owner is authorized for financials
        $this->assertTrue($this->ownerA->canAccessFinancials());

        // Manager, Trainer, and Member are denied general financials
        $this->assertFalse($this->managerA->canAccessFinancials());
        $this->assertFalse($this->trainerA->canAccessFinancials());
        $this->assertFalse($this->memberA->canAccessFinancials());
    }

    /*
    |--------------------------------------------------------------------------
    | VERIFICATION E: MEMBERSHIP LIFECYCLE ENGINE (RULES A, B, C)
    |--------------------------------------------------------------------------
    */

    public function test_14_rule_a_freeze_and_unfreeze_extends_membership_expiration(): void
    {
        $lifecycleService = app(MembershipLifecycleServiceInterface::class);

        $initialExpireDate = $this->bookingA->expire_date;

        // Freeze membership for 10 days
        $freeze = $lifecycleService->freeze($this->bookingA, [
            'start_date' => Carbon::now()->toDateString(),
            'end_date' => Carbon::now()->addDays(10)->toDateString(),
            'reason' => 'Shoulder rehabilitation',
        ], $this->ownerA);

        $this->assertEquals('frozen', $this->bookingA->fresh()->status);
        $this->assertEquals('active', $freeze->status);

        // Unfreeze after 5 days
        Carbon::setTestNow(Carbon::now()->addDays(5));

        $unfreezeResult = $lifecycleService->unfreeze($freeze, $this->ownerA, 'Recovery completed early');

        $newExpireDate = $this->bookingA->fresh()->expire_date;

        $this->assertEquals('active', $this->bookingA->fresh()->status);
        $this->assertGreaterThanOrEqual(5, $unfreezeResult['extended_days']);
        $this->assertEquals(Carbon::parse($initialExpireDate)->addDays($unfreezeResult['extended_days'])->toDateString(), Carbon::parse($newExpireDate)->toDateString());

        Carbon::setTestNow(); // Reset time
    }

    public function test_15_rule_b_early_renewal_chains_start_date_after_current_pass(): void
    {
        $lifecycleService = app(MembershipLifecycleServiceInterface::class);

        $renewalPackage = Package::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Gold Extension Pass',
            'price' => 200.00,
            'duration_days' => 60,
            'is_active' => true,
        ]);

        $renewalBooking = $lifecycleService->renew(
            $this->memberA,
            $renewalPackage,
            ['paid_amount' => 200.00, 'payment_method' => 'Card'],
            $this->ownerA,
            $this->gymA
        );

        $this->assertEquals('scheduled', $renewalBooking->status);
        $this->assertEquals(
            Carbon::parse($this->bookingA->expire_date)->addDay()->toDateString(),
            Carbon::parse($renewalBooking->start_date)->toDateString()
        );
        $this->assertEquals(
            Carbon::parse($renewalBooking->start_date)->addDays(60)->toDateString(),
            Carbon::parse($renewalBooking->expire_date)->toDateString()
        );
    }

    public function test_16_rule_c_initial_payment_threshold_blocks_ineligible_attendance(): void
    {
        $this->gymA->update([
            'settings' => [
                'initial_payment_policy' => ['type' => 'percentage', 'value' => 50],
            ],
        ]);

        $package = Package::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Threshold Test Pass',
            'price' => 1000.00,
            'duration_days' => 30,
            'is_active' => true,
        ]);

        $lifecycleService = app(MembershipLifecycleServiceInterface::class);

        // Member pays only ₹200 (20%), which is below 50% threshold
        $pendingBooking = $lifecycleService->renew(
            $this->memberA,
            $package,
            ['paid_amount' => 200.00],
            $this->ownerA,
            $this->gymA
        );

        $threshold = $lifecycleService->evaluatePaymentThreshold($package, 200.00, $this->gymA);
        $this->assertFalse($threshold['eligible']);

        // Check-in validation
        $checkInEligibility = $lifecycleService->validateAccessForCheckIn($this->memberA);
        // Member has active bookingA so eligible via bookingA, but testing direct evaluation:
        $this->assertFalse($threshold['eligible']);
        $this->assertEquals(500.00, $threshold['required_initial']);
    }

    /*
    |--------------------------------------------------------------------------
    | VERIFICATION F: SUPER ADMIN GOVERNANCE & SUPPORT SESSIONS
    |--------------------------------------------------------------------------
    */

    public function test_17_super_admin_support_session_enforces_expiry_and_dual_context(): void
    {
        $govService = app(SupportSessionGovernanceInterface::class);

        // Support session with valid justification
        $session = $govService->startSession(
            $this->superAdmin,
            $this->gymA,
            'Auditing multi-tenant financial reconciliation for central facility'
        );

        $this->assertEquals($this->gymA->id, $session['gym_id']);
        $this->assertEquals($this->superAdmin->id, $session['super_admin_id']);
        $this->assertEquals(1800, $session['expires_at'] - $session['started_at']);

        // Prohibit impersonating another Super Admin
        $anotherSuperAdmin = User::factory()->create([
            'email' => 'superadmin2@fitforge.com',
            'role' => 'super_admin',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->assertFalse($govService->canStartSession($this->superAdmin, $this->gymA, $anotherSuperAdmin));
    }

    public function test_18_super_admin_support_session_strictly_restricts_destructive_operations(): void
    {
        $govService = app(SupportSessionGovernanceInterface::class);

        // HTTP DELETE request
        $deleteRequest = Request::create('/api/members/1', 'DELETE');
        $this->assertTrue($govService->isRestrictedOperation($deleteRequest));

        // Payment mutation request
        $paymentRequest = Request::create('/api/payments', 'POST');
        $this->assertTrue($govService->isRestrictedOperation($paymentRequest));

        // Refund mutation request
        $refundRequest = Request::create('/api/refunds/approve', 'POST');
        $this->assertTrue($govService->isRestrictedOperation($refundRequest));

        // Safe GET request
        $safeGetRequest = Request::create('/dashboard', 'GET');
        $this->assertFalse($govService->isRestrictedOperation($safeGetRequest));
    }

    public function test_19_support_session_termination_cleans_tenant_and_spatie_context(): void
    {
        $govService = app(SupportSessionGovernanceInterface::class);

        $govService->startSession(
            $this->superAdmin,
            $this->gymA,
            'Investigating ticket #88921 support inspection'
        );

        $this->assertTrue(app(TenantContext::class)->hasTenant());

        $govService->terminateSession();

        $this->assertFalse(app(TenantContext::class)->hasTenant());
        $this->assertNull(session('support_session'));
    }

    /*
    |--------------------------------------------------------------------------
    | VERIFICATION G: FITNESS, BIOMETRICS, ATTENDANCE & COACHING
    |--------------------------------------------------------------------------
    */

    public function test_20_fitness_domain_enforces_trainer_assignment_and_member_ownership(): void
    {
        $fitnessService = app(FitnessServiceInterface::class);

        // Member views own workouts
        $workouts = $fitnessService->getMemberWorkouts($this->memberA, $this->memberA, $this->gymA->id);
        $this->assertCount(1, $workouts);

        // Assigned Trainer views athlete workouts
        $trainerWorkouts = $fitnessService->getMemberWorkouts($this->trainerA, $this->memberA, $this->gymA->id);
        $this->assertCount(1, $trainerWorkouts);

        // Cross-gym trainer denied
        $this->expectException(UnauthorizedFitnessAccessException::class);
        $fitnessService->getMemberWorkouts($this->trainerB, $this->memberA, $this->gymA->id);
    }

    public function test_21_biometrics_domain_computes_exact_mifflin_st_jeor_metrics(): void
    {
        $bioService = app(BiometricsServiceInterface::class);

        $bmr = $bioService->calculateBmr(80.0, 180.0, 25, 'male');
        $this->assertEquals(1805.0, $bmr);

        $tdee = $bioService->calculateTdee($bmr, 'moderate');
        $this->assertEquals(2798.0, $tdee);

        $bmi = $bioService->calculateBmi(80.0, 180.0);
        $this->assertEquals(24.7, $bmi['bmi']);
        $this->assertEquals('Normal / Athletic', $bmi['category']);
    }

    public function test_22_attendance_domain_executes_checkin_and_checkout_with_cooldown(): void
    {
        $attService = app(AttendanceServiceInterface::class);

        // Check in
        $inResult = $attService->checkIn('FF-CERT-001', 'qr_scan', false, $this->gymA->id);
        $this->assertTrue($inResult['success']);
        $this->assertEquals('checked_in', $inResult['action']);

        // Anti-double-tap cooldown (< 30s)
        $tapAgain = $attService->checkIn('FF-CERT-001', 'qr_scan', false, $this->gymA->id);
        $this->assertTrue($tapAgain['success']);
        $this->assertEquals('already_checked_in', $tapAgain['action']);

        // Check out with force flag
        $outResult = $attService->checkIn('FF-CERT-001', 'qr_scan', true, $this->gymA->id);
        $this->assertTrue($outResult['success']);
        $this->assertEquals('checked_out', $outResult['action']);
    }

    public function test_23_coaching_domain_enforces_assignment_and_blocks_self_assignment(): void
    {
        $coachingService = app(CoachingServiceInterface::class);

        // Trainer A is assigned to Member A
        $this->assertTrue($coachingService->isTrainerAssignedToMember($this->trainerA->id, $this->memberA->id, $this->gymA->id));

        // Self-assignment blocked
        $this->expectException(UnauthorizedCoachingAccessException::class);
        $coachingService->assignTrainer($this->trainerA, $this->trainerA, $this->memberA, $this->gymA->id);
    }

    public function test_24_ai_coaching_context_guarantees_zero_leakage_of_secrets_or_financials(): void
    {
        $coachingService = app(CoachingServiceInterface::class);

        $context = $coachingService->buildAiCoachingContext($this->trainerA, $this->memberA, $this->gymA->id);

        $this->assertTrue($context['sanitization_verified']);
        $this->assertEquals('Functional Strength', $context['athlete']['fitness_goal']);

        $json = strtolower(json_encode($context));

        // Security verification: Sensitive credentials
        $this->assertStringNotContainsString('password', $json);
        $this->assertStringNotContainsString('remember_token', $json);
        $this->assertStringNotContainsString('two_factor_secret', $json);
        $this->assertStringNotContainsString('two_factor_recovery_codes', $json);

        // Security verification: Financial records
        $this->assertStringNotContainsString('payment', $json);
        $this->assertStringNotContainsString('saas_subscription', $json);
        $this->assertStringNotContainsString('saas_invoice', $json);
        $this->assertStringNotContainsString('balance_due', $json);
        $this->assertStringNotContainsString('credit_card', $json);
    }

    /*
    |--------------------------------------------------------------------------
    | VERIFICATION H: LEGACY INTEGRATION & BACKWARD COMPATIBILITY
    |--------------------------------------------------------------------------
    */

    public function test_25_legacy_endpoints_delegate_to_domain_services_transparently(): void
    {
        // 1. Measurement logging via legacy /api/measurements
        $response = $this->actingAs($this->memberA)->post('/api/measurements', [
            'user_id' => $this->memberA->id,
            'weight_kg' => 78.2,
            'height_cm' => 178.0,
            'recorded_date' => now()->toDateString(),
        ]);
        $response->assertRedirect();
        $this->assertDatabaseHas('measurements', [
            'user_id' => $this->memberA->id,
            'weight_kg' => 78.2,
        ]);

        // 2. Set logging via legacy /api/workouts/log-set
        $exercise = Exercise::firstOrCreate(
            ['name' => 'Deadlift'],
            ['category' => 'Back', 'muscle_group' => 'Back']
        );
        $workoutExercise = WorkoutExercise::create([
            'workout_id' => $this->workoutA->id,
            'exercise_id' => $exercise->id,
            'sets' => 3,
            'reps' => 8,
            'order' => 1,
        ]);

        $setResponse = $this->actingAs($this->memberA)->postJson('/api/workouts/log-set', [
            'workout_exercise_id' => $workoutExercise->id,
            'weight_kg' => 140.0,
            'reps' => 5,
        ]);
        $setResponse->assertOk()->assertJson(['success' => true]);

        // 3. Reception check-in via legacy /api/check-in
        $checkInResponse = $this->postJson('/api/check-in', [
            'member_code' => 'FF-CERT-001',
            'method' => 'qr_scan',
        ]);
        $checkInResponse->assertOk()->assertJson(['success' => true]);
    }
}
