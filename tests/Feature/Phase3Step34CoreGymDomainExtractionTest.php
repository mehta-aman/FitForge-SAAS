<?php

namespace Tests\Feature;

use App\Exceptions\MissingTenantContextException;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\MembershipFreeze;
use App\Models\Package;
use App\Models\Payment;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Models\Workout;
use App\Modules\Finance\Contracts\ReceiptNumberGeneratorInterface;
use App\Modules\Member\Contracts\MemberServiceInterface;
use App\Modules\Member\Exceptions\UnauthorizedMemberAccessException;
use App\Modules\Membership\Contracts\MembershipLifecycleServiceInterface;
use App\Modules\Membership\Contracts\PackageServiceInterface;
use App\Modules\Membership\Exceptions\MembershipLifecycleException;
use App\Modules\Operations\Contracts\OperationsServiceInterface;
use App\Modules\Staff\Contracts\StaffServiceInterface;
use App\Modules\Staff\Exceptions\StaffDomainException;
use App\Modules\Staff\Exceptions\UnauthorizedStaffActionException;
use App\Services\InvitationTokenService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Phase3Step34CoreGymDomainExtractionTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;

    protected User $ownerA;
    protected User $managerA;
    protected User $trainerA;
    protected User $memberA;

    protected User $ownerB;
    protected User $managerB;
    protected User $trainerB;
    protected User $memberB;

    protected User $superAdmin;
    protected Package $packageA;
    protected Package $packageB;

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
            'name' => 'FitForge Uptown',
            'slug' => 'uptown',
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

        // Staff & Member for Gym A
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

        // Staff & Member for Gym B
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

        // Packages
        $this->packageA = Package::withoutTenant()->firstOrCreate(
            ['gym_id' => $this->gymA->id, 'package_name' => 'Alpha 30 Days'],
            ['price' => 1500.00, 'duration_days' => 30, 'status' => 'active', 'package_type' => 'standard']
        );

        $this->packageB = Package::withoutTenant()->firstOrCreate(
            ['gym_id' => $this->gymB->id, 'package_name' => 'Uptown Pro Pass'],
            ['price' => 2500.00, 'duration_days' => 60, 'status' => 'active', 'package_type' => 'premium']
        );
    }

    /**
     * Point 1: Global user identity remains distinct from gym membership.
     */
    public function test_01_global_user_identity_remains_distinct_from_gym_membership(): void
    {
        $user = User::factory()->create([
            'email' => 'multi.gym@fitforge.test',
            'name' => 'Multi Facility Athlete',
        ]);

        // Belongs to Gym A as member with approved status
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $user->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Belongs to Gym B with pending status
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $user->id,
            'role' => 'member',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $memberService = app(MemberServiceInterface::class);

        // In Gym A: approved
        $this->assertTrue($memberService->isMemberApproved($user, $this->gymA));

        // In Gym B: pending
        $this->assertFalse($memberService->isMemberApproved($user, $this->gymB));

        // Global User identity is singular
        $this->assertEquals(1, User::where('email', 'multi.gym@fitforge.test')->count());
    }

    /**
     * Point 2: A user can hold different approved roles in different gyms.
     */
    public function test_02_a_user_can_hold_different_approved_roles_in_different_gyms(): void
    {
        $dualUser = User::factory()->create([
            'email' => 'dual.role@fitforge.test',
        ]);

        // Gym A: Manager
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $dualUser->id,
            'role' => 'manager',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Gym B: Member
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $dualUser->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $roleInA = DB::table('gym_user')->where('gym_id', $this->gymA->id)->where('user_id', $dualUser->id)->value('role');
        $roleInB = DB::table('gym_user')->where('gym_id', $this->gymB->id)->where('user_id', $dualUser->id)->value('role');

        $this->assertEquals('manager', $roleInA);
        $this->assertEquals('member', $roleInB);
    }

    /**
     * Point 3: Gym A cannot access Gym B member records.
     */
    public function test_03_gym_a_cannot_access_gym_b_member_records(): void
    {
        $memberService = app(MemberServiceInterface::class);

        // Staff of Gym A attempts to access member of Gym B
        $this->assertFalse(
            $memberService->canAccessMember($this->managerA, $this->memberB, $this->gymA)
        );

        $response = $this->actingAs($this->managerA)->deleteJson("/api/members/{$this->memberB->id}");
        $response->assertStatus(403);
    }

    /**
     * Point 4: Pending members cannot access operational features.
     */
    public function test_04_pending_members_cannot_access_operational_features(): void
    {
        $pendingMember = User::factory()->create([
            'email' => 'pending.athlete@fitforge.test',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'pending',
            'approval_status' => 'pending',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $pendingMember->id,
            'role' => 'member',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        MemberProfile::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $pendingMember->id,
            'member_code' => 'FF-PEND-001',
            'qr_checkin_token' => 'QR-PEND-001',
        ]);

        // Check-in attempt by pending member must be rejected
        $response = $this->actingAs($pendingMember)->postJson('/api/check-in', [
            'member_code' => 'FF-PEND-001',
        ]);

        $this->assertEquals(403, $response->status());
        $this->assertFalse($response->json('success'));
    }

    /**
     * Point 5: Unauthorized users cannot approve members.
     */
    public function test_05_unauthorized_users_cannot_approve_members(): void
    {
        $pendingUser = User::factory()->create([
            'gym_id' => $this->gymA->id,
            'status' => 'pending',
            'approval_status' => 'pending',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $pendingUser->id,
            'role' => 'member',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $memberService = app(MemberServiceInterface::class);

        // Regular member cannot approve
        $this->expectException(UnauthorizedMemberAccessException::class);
        $memberService->approveMember($pendingUser, $this->gymA, $this->memberA);
    }

    /**
     * Point 6: Staff invitations preserve identity verification.
     */
    public function test_06_staff_invitations_preserve_identity_verification(): void
    {
        $token = 'plain_secret_token_123';
        $hashedToken = \App\Services\InvitationTokenService::hashToken($token);

        $invitation = \App\Models\FacilityInvitation::create([
            'gym_id' => $this->gymA->id,
            'email' => 'verified.coach@test.com',
            'role' => 'trainer',
            'token_hash' => $hashedToken,
            'expires_at' => now()->addDays(7),
            'invited_by_user_id' => $this->ownerA->id,
        ]);

        // Mismatched token verification fails
        $this->assertFalse(
            \App\Services\InvitationTokenService::verifyToken('invalid_token', $invitation->token_hash)
        );

        // Authentic token matches
        $this->assertTrue(
            \App\Services\InvitationTokenService::verifyToken($token, $invitation->token_hash)
        );
    }

    /**
     * Point 7: Staff cannot escalate their own roles.
     */
    public function test_07_staff_cannot_escalate_their_own_roles(): void
    {
        $staffService = app(StaffServiceInterface::class);

        // Manager attempts to escalate own role to owner
        $this->expectException(UnauthorizedStaffActionException::class);
        $staffService->updateStaffRole($this->managerA, $this->gymA, 'owner', $this->managerA);
    }

    /**
     * Point 8: Staff cannot access another gym's records.
     */
    public function test_08_staff_cannot_access_another_gyms_records(): void
    {
        $staffService = app(StaffServiceInterface::class);

        // Manager A tries to manage Trainer B in Gym B
        $this->expectException(UnauthorizedStaffActionException::class);
        $staffService->updateStaffRole($this->trainerB, $this->gymB, 'trainer', $this->managerA);
    }

    /**
     * Point 9: Membership packages are tenant-scoped.
     */
    public function test_09_membership_packages_are_tenant_scoped(): void
    {
        $packageService = app(PackageServiceInterface::class);

        $packagesA = $packageService->getPackages($this->gymA);
        $packagesB = $packageService->getPackages($this->gymB);

        $this->assertTrue($packagesA->contains('id', $this->packageA->id));
        $this->assertFalse($packagesA->contains('id', $this->packageB->id));

        $this->assertTrue($packagesB->contains('id', $this->packageB->id));
        $this->assertFalse($packagesB->contains('id', $this->packageA->id));
    }

    /**
     * Point 10: Members cannot modify unauthorized package pricing.
     */
    public function test_10_members_cannot_modify_unauthorized_package_pricing(): void
    {
        $packageService = app(PackageServiceInterface::class);

        $this->expectException(MembershipLifecycleException::class);
        $packageService->updatePackage($this->packageA, ['price' => 1.00], $this->memberA);
    }

    /**
     * Point 11: Membership activation and expiry preserve existing rules.
     */
    public function test_11_membership_activation_and_expiry_preserve_existing_rules(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);

        $lifecycle = app(MembershipLifecycleServiceInterface::class);

        $booking = $lifecycle->renew(
            user: $this->memberA,
            package: $this->packageA,
            paymentData: ['paid_amount' => 1500.00, 'payment_method' => 'Cash'],
            actor: $this->ownerA,
            gym: $this->gymA
        );

        $this->assertEquals(Carbon::today()->toDateString(), $booking->start_date->toDateString());
        $expectedExpire = Carbon::today()->addDays($this->packageA->duration_days)->toDateString();
        $this->assertEquals($expectedExpire, $booking->expire_date->toDateString());
        $this->assertEquals('active', $booking->status);

        $tenantContext->reset();
    }

    /**
     * Point 12: Renewal and freeze behavior remain intact.
     */
    public function test_12_renewal_and_freeze_behavior_remain_intact(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);

        $lifecycle = app(MembershipLifecycleServiceInterface::class);

        // 1. Initial Pass
        $booking = $lifecycle->renew($this->memberA, $this->packageA, ['paid_amount' => 1500.00], $this->ownerA, $this->gymA);

        // 2. Early Renewal (Rule B chained start date)
        $renewalBooking = $lifecycle->renew($this->memberA, $this->packageA, ['paid_amount' => 1500.00], $this->ownerA, $this->gymA);
        $this->assertEquals('scheduled', $renewalBooking->status);
        $this->assertEquals($booking->expire_date->copy()->addDay()->toDateString(), $renewalBooking->start_date->toDateString());

        // 3. Freeze & Unfreeze
        $freeze = $lifecycle->freeze($booking, ['reason' => 'Medical recovery'], $this->ownerA);
        $this->assertEquals('frozen', $booking->fresh()->status);

        $lifecycle->unfreeze($booking, $this->ownerA);
        $this->assertEquals('active', $booking->fresh()->status);

        $tenantContext->reset();
    }

    /**
     * Point 13: Membership payment integration uses approved Finance contracts.
     */
    public function test_13_membership_payment_integration_uses_approved_finance_contracts(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);

        $generator = app(ReceiptNumberGeneratorInterface::class);
        $receiptNumber = $generator->generate($this->gymA);

        $this->assertStringStartsWith('central-REC-', $receiptNumber);
        $this->assertEquals(28, strlen($receiptNumber)); // central-REC- (12) + 16 hex chars = 28

        $tenantContext->reset();
    }

    /**
     * Point 14: Operations cannot bypass Finance authorization.
     */
    public function test_14_operations_cannot_bypass_finance_authorization(): void
    {
        // Member attempting to record payment or trigger financial mutation without authorization gets 403
        $response = $this->actingAs($this->memberA)->post('/api/payments', [
            'amount' => 500,
        ]);
        $response->assertStatus(403);
    }

    /**
     * Point 15: Cross-gym booking access is blocked.
     */
    public function test_15_cross_gym_booking_access_is_blocked(): void
    {
        $bookingA = Booking::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-TEST-1234',
            'status' => 'active',
            'start_date' => now()->toDateString(),
            'expire_date' => now()->addDays(30)->toDateString(),
            'total_amount' => 1500.00,
            'paid_amount' => 1500.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);

        $operationsService = app(OperationsServiceInterface::class);

        // Staff of Gym B cannot access Gym A's booking
        $this->assertFalse(
            $operationsService->canAccessBooking($this->managerB ?? $this->ownerB, $bookingA)
        );
    }

    /**
     * Point 16: Trainers access only explicitly assigned members.
     */
    public function test_16_trainers_access_only_explicitly_assigned_members(): void
    {
        $memberService = app(MemberServiceInterface::class);

        // Trainer A is NOT assigned to Member A
        $this->assertFalse(
            $memberService->canAccessMember($this->trainerA, $this->memberA, $this->gymA)
        );

        // Explicit assignment created
        $staffService = app(StaffServiceInterface::class);
        $staffService->assignTrainerToMember($this->gymA, $this->trainerA, $this->memberA, $this->ownerA);

        // Now Trainer A has verified access
        $this->assertTrue(
            $memberService->canAccessMember($this->trainerA, $this->memberA, $this->gymA)
        );
    }

    /**
     * Point 17: Trainers cannot self-assign.
     */
    public function test_17_trainers_cannot_self_assign(): void
    {
        $staffService = app(StaffServiceInterface::class);

        // Trainer A attempts to assign self
        $this->expectException(UnauthorizedStaffActionException::class);
        $staffService->assignTrainerToMember($this->gymA, $this->trainerA, $this->memberA, $this->trainerA);
    }

    /**
     * Point 18: Cross-gym trainer assignments are rejected.
     */
    public function test_18_cross_gym_trainer_assignments_are_rejected(): void
    {
        $staffService = app(StaffServiceInterface::class);

        // Attempting to assign Gym A's trainer to Gym B's member in Gym A
        $this->expectException(StaffDomainException::class);
        $staffService->assignTrainerToMember($this->gymA, $this->trainerA, $this->memberB, $this->ownerA);
    }

    /**
     * Point 19: Unassigned trainers cannot log workouts or measurements.
     */
    public function test_19_unassigned_trainers_cannot_log_workouts_or_measurements(): void
    {
        // Trainer A is not assigned to Member A
        TrainerMemberAssignment::withoutTenant()
            ->where('gym_id', $this->gymA->id)
            ->where('trainer_id', $this->trainerA->id)
            ->where('member_id', $this->memberA->id)
            ->delete();

        // Attempting to store measurement returns 403
        $response = $this->actingAs($this->trainerA)->post('/api/measurements', [
            'user_id' => $this->memberA->id,
            'weight_kg' => 75.5,
            'recorded_date' => now()->toDateString(),
        ]);
        $response->assertStatus(403);
    }

    /**
     * Point 20: Reassignment and unassignment enforce authorization.
     */
    public function test_20_reassignment_and_unassignment_enforce_authorization(): void
    {
        $staffService = app(StaffServiceInterface::class);

        $secondTrainer = User::factory()->create([
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $secondTrainer->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 1. Initial assignment to Trainer A
        $staffService->assignTrainerToMember($this->gymA, $this->trainerA, $this->memberA, $this->ownerA);
        $this->assertTrue($staffService->isTrainerAssignedToMember($this->gymA, $this->trainerA, $this->memberA));

        // 2. Reassignment to Second Trainer replaces Trainer A
        $staffService->assignTrainerToMember($this->gymA, $secondTrainer, $this->memberA, $this->ownerA);
        $this->assertFalse($staffService->isTrainerAssignedToMember($this->gymA, $this->trainerA, $this->memberA));
        $this->assertTrue($staffService->isTrainerAssignedToMember($this->gymA, $secondTrainer, $this->memberA));

        // 3. Unassignment revokes Second Trainer immediately
        $staffService->removeTrainerAssignment($this->gymA, $this->memberA, $this->ownerA);
        $this->assertFalse($staffService->isTrainerAssignedToMember($this->gymA, $secondTrainer, $this->memberA));
    }

    /**
     * Point 21: Tenant context remains fail-closed.
     */
    public function test_21_tenant_context_remains_fail_closed(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->reset();

        $this->assertFalse($tenantContext->hasTenant());
        $this->assertNull($tenantContext->getTenantId());
    }

    /**
     * Point 22: Existing role and permission isolation remains intact.
     */
    public function test_22_existing_role_and_permission_isolation_remains_intact(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);

        $this->assertEquals($this->gymA->id, $tenantContext->getTenantId());
        $this->assertTrue($this->ownerA->isOwner());

        $tenantContext->reset();
    }

    /**
     * Point 23: Super Admin support-session restrictions remain intact.
     */
    public function test_23_super_admin_support_session_restrictions_remain_intact(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Verifying financial restrictions during support session mode',
        ]);

        // Financial mutation blocked
        $res = $this->actingAs($this->superAdmin)->post('/api/payments', ['amount' => 100]);
        $res->assertStatus(403);
    }

    /**
     * Point 24: Existing receipt and payment security remains intact.
     */
    public function test_24_existing_receipt_and_payment_security_remains_intact(): void
    {
        $generator = app(ReceiptNumberGeneratorInterface::class);
        $receiptA = $generator->generate($this->gymA);
        $receiptB = $generator->generate($this->gymB);

        $this->assertStringStartsWith('central-REC-', $receiptA);
        $this->assertStringStartsWith('uptown-REC-', $receiptB);
        $this->assertNotEquals($receiptA, $receiptB);
    }
}
