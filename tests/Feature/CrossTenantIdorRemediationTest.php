<?php

namespace Tests\Feature;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\Package;
use App\Models\ProgressLog;
use App\Models\RefundRequest;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CrossTenantIdorRemediationTest extends TestCase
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
    protected Package $packageB;
    protected Booking $bookingA;
    protected Booking $bookingB;
    protected WorkoutExercise $workoutExerciseB;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('db:seed');

        $tenantContext = app(TenantContext::class);

        // Gym A
        $this->ownerA = User::factory()->create(['role' => 'owner', 'status' => 'active']);
        $this->gymA = Gym::create([
            'name' => 'Titan Gym A',
            'slug' => 'titan-gym-a',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
        ]);
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        // Gym B
        $this->ownerB = User::factory()->create(['role' => 'owner', 'status' => 'active']);
        $this->gymB = Gym::create([
            'name' => 'Apex Gym B',
            'slug' => 'apex-gym-b',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        // Managers
        $this->managerA = User::factory()->create(['role' => 'manager', 'status' => 'active', 'gym_id' => $this->gymA->id]);
        $this->managerB = User::factory()->create(['role' => 'manager', 'status' => 'active', 'gym_id' => $this->gymB->id]);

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
            'booking_number' => 'BK-TITAN-001',
            'status' => 'active',
            'start_date' => Carbon::now()->format('Y-m-d'),
            'expire_date' => Carbon::now()->addYear()->format('Y-m-d'),
            'total_amount' => 12000.00,
            'paid_amount' => 12000.00,
            'balance_due' => 0.0,
            'payment_status' => 'full',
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
            'booking_number' => 'BK-APEX-001',
            'status' => 'active',
            'start_date' => Carbon::now()->format('Y-m-d'),
            'expire_date' => Carbon::now()->addYear()->format('Y-m-d'),
            'total_amount' => 15000.00,
            'paid_amount' => 15000.00,
            'balance_due' => 0.0,
            'payment_status' => 'full',
        ]);

        $workoutB = Workout::create([
            'gym_id' => $this->gymB->id,
            'name' => 'Apex Push Day',
            'day_of_week' => 1,
        ]);
        $exerciseB = Exercise::create([
            'gym_id' => $this->gymB->id,
            'name' => 'Incline Barbell Press',
            'muscle_group' => 'Chest',
        ]);
        $this->workoutExerciseB = WorkoutExercise::create([
            'workout_id' => $workoutB->id,
            'exercise_id' => $exerciseB->id,
            'sets' => 4,
            'reps' => 10,
        ]);
        $tenantContext->reset();
    }

    /**
     * 1. Owner cannot access receipt of another gym.
     */
    public function test_owner_cannot_access_receipt_of_another_gym(): void
    {
        $response = $this->actingAs($this->ownerA)->getJson("/receipt/{$this->bookingB->id}");
        $response->assertStatus(403);
    }

    /**
     * 2. Member can access own receipt but cannot access another member's receipt.
     */
    public function test_member_can_access_own_receipt_but_not_another_members_receipt(): void
    {
        // Own receipt: 200 OK
        $resOwn = $this->actingAs($this->memberA)->getJson("/receipt/{$this->bookingA->id}");
        $resOwn->assertStatus(200);

        // Another member's receipt in same gym: 403 Forbidden
        $resOtherSameGym = $this->actingAs($this->memberA2)->getJson("/receipt/{$this->bookingA->id}");
        $resOtherSameGym->assertStatus(403);

        // Another member's receipt in different gym: 403 Forbidden
        $resOtherDiffGym = $this->actingAs($this->memberA)->getJson("/receipt/{$this->bookingB->id}");
        $resOtherDiffGym->assertStatus(403);
    }

    /**
     * 3. Owner can access receipts within their own gym.
     */
    public function test_owner_can_access_receipt_within_their_gym(): void
    {
        $response = $this->actingAs($this->ownerA)->getJson("/receipt/{$this->bookingA->id}");
        $response->assertStatus(200);
    }

    /**
     * 4. Receipt PDF authorization enforces active gym boundary.
     */
    public function test_receipt_pdf_authorization_enforces_active_gym_boundary(): void
    {
        // Owner A cannot download PDF for Gym B's booking
        $resOwnerB = $this->actingAs($this->ownerA)->get("/receipt/{$this->bookingB->id}/pdf");
        $resOwnerB->assertStatus(403);

        // Owning Member A can download their own PDF
        $resMemberOwn = $this->actingAs($this->memberA)->get("/receipt/{$this->bookingA->id}/pdf");
        $resMemberOwn->assertStatus(200);
        $resMemberOwn->assertHeader('content-type', 'application/pdf');

        // Other member cannot download Member A's PDF
        $resOtherMember = $this->actingAs($this->memberB)->get("/receipt/{$this->bookingA->id}/pdf");
        $resOtherMember->assertStatus(403);
    }

    /**
     * 5. Cross-gym package manipulation is rejected.
     */
    public function test_cross_gym_package_manipulation_is_rejected(): void
    {
        // Owner A attempts to modify Package B belonging to Gym B
        $resUpdate = $this->actingAs($this->ownerA)->put("/api/packages/{$this->packageB->id}", [
            'package_name' => 'Hacked Package Name',
            'price' => 10.00,
            'duration_days' => 30,
            'package_type' => 'monthly',
        ]);
        $resUpdate->assertStatus(403);

        // Owner A attempts to delete Package B belonging to Gym B
        $resDelete = $this->actingAs($this->ownerA)->delete("/api/packages/{$this->packageB->id}");
        $resDelete->assertStatus(403);
    }

    /**
     * 6. Unauthorized package creation is rejected.
     */
    public function test_unauthorized_package_creation_is_rejected(): void
    {
        // Member attempts to create package
        $resMember = $this->actingAs($this->memberA)->post('/api/packages', [
            'package_name' => 'Rogue Member Package',
            'price' => 500.00,
            'duration_days' => 30,
            'package_type' => 'standard',
        ]);
        $resMember->assertStatus(403);
    }

    /**
     * 7. Membership renewal IDOR prevention.
     */
    public function test_membership_renewal_idor_prevention(): void
    {
        // Owner A attempts to renew Member B (from Gym B)
        $resCrossMember = $this->actingAs($this->ownerA)->post('/api/memberships/renew', [
            'user_id' => $this->memberB->id,
            'package_id' => $this->packageA->id,
        ]);
        $resCrossMember->assertStatus(403);

        // Owner A attempts to renew with Package B (from Gym B)
        $resCrossPackage = $this->actingAs($this->ownerA)->post('/api/memberships/renew', [
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageB->id,
        ]);
        $resCrossPackage->assertStatus(404);

        // Member A attempts to renew Member A2's pass
        $resMemberCross = $this->actingAs($this->memberA)->post('/api/memberships/renew', [
            'user_id' => $this->memberA2->id,
            'package_id' => $this->packageA->id,
        ]);
        $resMemberCross->assertStatus(403);
    }

    /**
     * 8. Membership freeze and unfreeze IDOR prevention.
     */
    public function test_membership_freeze_and_unfreeze_idor_prevention(): void
    {
        // Owner A attempts to freeze Gym B's booking
        $resFreezeCross = $this->actingAs($this->ownerA)->post('/api/memberships/freeze', [
            'booking_id' => $this->bookingB->id,
            'freeze_days' => 14,
            'reason' => 'Cross-tenant attack attempt',
        ]);
        $resFreezeCross->assertStatus(404);

        // Member A attempts to freeze Member B's booking
        $resMemberFreeze = $this->actingAs($this->memberA)->post('/api/memberships/freeze', [
            'booking_id' => $this->bookingB->id,
            'freeze_days' => 14,
            'reason' => 'Cross-tenant member attack',
        ]);
        $resMemberFreeze->assertStatus(404);

        // Member A attempts to unfreeze Gym B's booking
        $resUnfreeze = $this->actingAs($this->memberA)->post('/api/memberships/unfreeze', [
            'booking_id' => $this->bookingB->id,
            'reason' => 'Attempting unauthorized unfreeze',
        ]);
        $resUnfreeze->assertStatus(404);
    }

    /**
     * 9. Attendance check-out IDOR prevention.
     */
    public function test_attendance_checkout_idor_prevention(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymB);
        $attendanceB = Attendance::create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'check_in_time' => Carbon::now()->subHour(),
            'status' => 'active_on_floor',
            'method' => 'kiosk',
        ]);
        $tenantContext->reset();

        // Staff/Owner of Gym A attempts to checkout attendance of Gym B
        $response = $this->actingAs($this->ownerA)->postJson('/api/check-out', [
            'attendance_id' => $attendanceB->id,
        ]);
        $response->assertStatus(403);
    }

    /**
     * 10. Refund assignment and action IDOR prevention.
     */
    public function test_refund_assignment_and_action_idor_prevention(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymB);
        $refundB = RefundRequest::create([
            'gym_id' => $this->gymB->id,
            'booking_id' => $this->bookingB->id,
            'user_id' => $this->memberB->id,
            'requested_by_user_id' => $this->memberB->id,
            'requested_amount' => 5000.00,
            'reason' => 'Relocation refund request',
            'status' => 'pending',
        ]);
        $tenantContext->reset();

        $tenantContext->setTenant($this->gymA);
        $refundA = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->memberA->id,
            'requested_amount' => 4000.00,
            'reason' => 'Medical reason refund',
            'status' => 'pending',
        ]);
        $tenantContext->reset();

        // Owner A attempts to assign Gym B's refund
        $resAssignCrossRefund = $this->actingAs($this->ownerA)->post('/api/refunds/assign', [
            'refund_id' => $refundB->id,
            'assigned_to_user_id' => $this->managerA->id,
        ]);
        $resAssignCrossRefund->assertStatus(404);

        // Owner A attempts to assign Gym A's refund to Manager B (of Gym B)
        $resAssignCrossManager = $this->actingAs($this->ownerA)->post('/api/refunds/assign', [
            'refund_id' => $refundA->id,
            'assigned_to_user_id' => $this->managerB->id,
        ]);
        $resAssignCrossManager->assertStatus(403);

        // Owner A attempts to action Gym B's refund
        $resActionCrossRefund = $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refundB->id,
            'action' => 'approve',
        ]);
        $resActionCrossRefund->assertStatus(404);
    }

    /**
     * 11. Member update and delete IDOR prevention.
     */
    public function test_member_update_and_delete_idor_prevention(): void
    {
        // Owner A attempts to edit Member B (of Gym B)
        $resUpdate = $this->actingAs($this->ownerA)->put("/api/members/{$this->memberB->id}", [
            'name' => 'Tampered Member B',
        ]);
        $resUpdate->assertStatus(403);

        // Owner A attempts to deactivate Member B (of Gym B)
        $resDelete = $this->actingAs($this->ownerA)->delete("/api/members/{$this->memberB->id}");
        $resDelete->assertStatus(403);
    }

    /**
     * 12. Finance export authorization.
     */
    public function test_finance_export_authorization(): void
    {
        // Owner B attempts to export while targeting Gym A domain/context
        // (Without ownership of Gym A, export must be denied)
        $resOwnerB = $this->actingAs($this->ownerB)
            ->withHeaders(['X-Tenant-Slug' => $this->gymA->slug])
            ->get('/api/finance/export');
        $resOwnerB->assertStatus(403);

        // Member A attempts to export finance ledgers
        $resMember = $this->actingAs($this->memberA)->get('/api/finance/export');
        $resMember->assertStatus(403);

        // Legitimate Owner A can export Gym A finances
        $resOwnerA = $this->actingAs($this->ownerA)
            ->withHeaders(['X-Tenant-Slug' => $this->gymA->slug])
            ->get('/api/finance/export');
        $resOwnerA->assertStatus(200);
        $resOwnerA->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    /**
     * 13. Workout logging IDOR prevention.
     */
    public function test_workout_logging_idor_prevention(): void
    {
        // Member A (Gym A) attempts to log set against Gym B's workout exercise
        $response = $this->actingAs($this->memberA)->postJson('/api/workouts/log-set', [
            'workout_exercise_id' => $this->workoutExerciseB->id,
            'weight_kg' => 80.0,
            'reps' => 8,
        ]);

        $response->assertStatus(403);
    }

    /**
     * 14. Dual-role users across different gyms operate with contextual boundaries.
     */
    public function test_dual_role_users_across_different_gyms(): void
    {
        // Dual-role user: Owner of Gym A, but regular Member of Gym B
        $dualUser = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $dualUser->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => Carbon::now(),
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $dualUser->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => Carbon::now(),
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ]);

        // When acting on Gym A (where they are owner), can access Gym A receipt
        $resGymA = $this->actingAs($dualUser)
            ->withHeaders(['X-Tenant-Slug' => $this->gymA->slug])
            ->getJson("/receipt/{$this->bookingA->id}");
        $resGymA->assertStatus(200);

        // In Gym B, they are merely a member, not the owner or owning member of Booking B!
        // Attempting to inspect Member B's receipt in Gym B must be rejected!
        $resGymB = $this->actingAs($dualUser)
            ->withHeaders(['X-Tenant-Slug' => $this->gymB->slug])
            ->getJson("/receipt/{$this->bookingB->id}");
        $resGymB->assertStatus(403);
    }

    /**
     * 15. Super Admin support-session restrictions on receipts.
     */
    public function test_super_admin_support_session_restrictions_on_receipts(): void
    {
        // A. Super Admin with NO support session: rejected
        $resNoSession = $this->actingAs($this->superAdmin)->getJson("/receipt/{$this->bookingA->id}");
        $resNoSession->assertStatus(403);

        // B. Super Admin with support session for Gym B attempts to access Gym A receipt: rejected
        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymB->id}/impersonate", [
            'reason' => 'Auditing facility financial ledgers for Gym B',
        ]);
        $resWrongGym = $this->actingAs($this->superAdmin)->getJson("/receipt/{$this->bookingA->id}");
        $resWrongGym->assertStatus(403);

        // C. Super Admin with support session for Gym A can inspect Gym A receipt
        $this->actingAs($this->superAdmin)->post('/super-admin/exit-impersonation');
        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Auditing facility financial ledgers for Gym A',
        ]);
        $resCorrectGym = $this->actingAs($this->superAdmin)->getJson("/receipt/{$this->bookingA->id}");
        $resCorrectGym->assertStatus(200);
    }

    /**
     * 16. Unassigned manager cannot access another member's receipt.
     */
    public function test_unassigned_manager_cannot_access_another_members_receipt(): void
    {
        // Manager A is NOT assigned to any refund on Booking A
        $response = $this->actingAs($this->managerA)->getJson("/receipt/{$this->bookingA->id}");
        $response->assertStatus(403);

        // Manager A cannot access Booking B's receipt
        $responseCross = $this->actingAs($this->managerA)->getJson("/receipt/{$this->bookingB->id}");
        $responseCross->assertStatus(403);
    }

    /**
     * 17. Assigned manager cannot access the full receipt page.
     */
    public function test_assigned_manager_cannot_access_the_full_receipt_page(): void
    {
        // Create refund on Booking A assigned to Manager A
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);
        $refund = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->memberA->id,
            'assigned_to_user_id' => $this->managerA->id,
            'requested_amount' => 2000.00,
            'reason' => 'Disputed charge investigation',
            'status' => 'pending',
        ]);
        $tenantContext->reset();

        // Even though assigned to the refund case, full receipt document view is forbidden under Option A
        $response = $this->actingAs($this->managerA)->getJson("/receipt/{$this->bookingA->id}");
        $response->assertStatus(403);
    }

    /**
     * 18. Assigned manager cannot download the official receipt PDF.
     */
    public function test_assigned_manager_cannot_download_the_official_receipt_pdf(): void
    {
        // Create refund on Booking A assigned to Manager A
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);
        $refund = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->memberA->id,
            'assigned_to_user_id' => $this->managerA->id,
            'requested_amount' => 2000.00,
            'reason' => 'Disputed charge investigation',
            'status' => 'pending',
        ]);
        $tenantContext->reset();

        // Official downloadable PDF receipt must be blocked for managers
        $response = $this->actingAs($this->managerA)->get("/receipt/{$this->bookingA->id}/pdf");
        $response->assertStatus(403);
    }

    /**
     * 19. Super Admin without support session cannot create packages.
     */
    public function test_super_admin_without_support_session_cannot_create_packages(): void
    {
        $initialCount = Package::withoutTenant()->count();

        // Super Admin (no support session) attempts to create a package
        $response = $this->actingAs($this->superAdmin)->post('/api/packages', [
            'package_name' => 'Rogue Super Admin Package',
            'package_type' => 'annual',
            'duration_days' => 365,
            'price' => 9999.00,
        ]);

        $response->assertStatus(403);
        $this->assertEquals($initialCount, Package::withoutTenant()->count());
        $this->assertDatabaseMissing('packages', ['package_name' => 'Rogue Super Admin Package']);
    }

    /**
     * 20. Super Admin cannot create packages in a gym different from the active support session.
     */
    public function test_super_admin_cannot_create_packages_in_different_gym_than_support_session(): void
    {
        // Support session active for Gym A
        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Super Admin auditing Gym A package catalog',
        ]);

        // Attempt to inject Gym B ID during package creation
        $response = $this->actingAs($this->superAdmin)->post('/api/packages', [
            'gym_id' => $this->gymB->id,
            'package_name' => 'Injected Cross-Gym Package',
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 5000.00,
        ]);

        $response->assertStatus(403);
        $this->assertDatabaseMissing('packages', ['package_name' => 'Injected Cross-Gym Package']);
    }

    /**
     * 21. Client-submitted gym_id cannot inject a different tenant.
     */
    public function test_client_submitted_gym_id_cannot_inject_a_different_tenant(): void
    {
        // Owner A attempts to inject Gym B ID into package creation
        $response = $this->actingAs($this->ownerA)->post('/api/packages', [
            'gym_id' => $this->gymB->id,
            'package_name' => 'Injected Owner Package',
            'package_type' => 'quarterly',
            'duration_days' => 90,
            'price' => 7500.00,
        ]);

        $response->assertStatus(403);
        $this->assertDatabaseMissing('packages', ['package_name' => 'Injected Owner Package']);
    }

    /**
     * 22. Super Admin without support session cannot check out attendance.
     */
    public function test_super_admin_without_support_session_cannot_check_out_attendance(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymB);
        $attendance = Attendance::create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'check_in_time' => Carbon::now()->subMinutes(45),
            'status' => 'active_on_floor',
            'method' => 'kiosk',
        ]);
        $tenantContext->reset();

        $response = $this->actingAs($this->superAdmin)->postJson('/api/check-out', [
            'attendance_id' => $attendance->id,
        ]);

        $response->assertStatus(403);
        $this->assertEquals('active_on_floor', $attendance->fresh()->status);
        $this->assertNull($attendance->fresh()->check_out_time);
    }

    /**
     * 23. Super Admin cannot check out attendance in a gym different from the support session.
     */
    public function test_super_admin_cannot_check_out_attendance_in_different_gym(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymB);
        $attendanceB = Attendance::create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'check_in_time' => Carbon::now()->subMinutes(60),
            'status' => 'active_on_floor',
            'method' => 'kiosk',
        ]);
        $tenantContext->reset();

        // Support session active for Gym A
        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Auditing check-in operations in facility A',
        ]);

        // Attempt to check out attendance in Gym B
        $response = $this->actingAs($this->superAdmin)->postJson('/api/check-out', [
            'attendance_id' => $attendanceB->id,
        ]);

        $response->assertStatus(403);
        $this->assertEquals('active_on_floor', $attendanceB->fresh()->status);
        $this->assertNull($attendanceB->fresh()->check_out_time);
    }

    /**
     * 24. Super Admin without support session cannot log workout sets.
     */
    public function test_super_admin_without_support_session_cannot_log_workout_sets(): void
    {
        $response = $this->actingAs($this->superAdmin)->postJson('/api/workouts/log-set', [
            'workout_exercise_id' => $this->workoutExerciseB->id,
            'weight_kg' => 100.0,
            'reps' => 10,
        ]);

        $response->assertStatus(403);
        $this->assertDatabaseMissing('progress_logs', [
            'user_id' => $this->superAdmin->id,
            'workout_exercise_id' => $this->workoutExerciseB->id,
        ]);
    }

    /**
     * 25. Super Admin cannot log workout sets in another gym.
     */
    public function test_super_admin_cannot_log_workout_sets_in_another_gym(): void
    {
        // Support session active for Gym A
        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Auditing athletic workout programming for Gym A',
        ]);

        // Attempt to log set on Gym B's workout exercise
        $response = $this->actingAs($this->superAdmin)->postJson('/api/workouts/log-set', [
            'workout_exercise_id' => $this->workoutExerciseB->id,
            'weight_kg' => 95.0,
            'reps' => 8,
        ]);

        $response->assertStatus(403);
        $this->assertDatabaseMissing('progress_logs', [
            'user_id' => $this->superAdmin->id,
            'workout_exercise_id' => $this->workoutExerciseB->id,
        ]);
    }

    /**
     * 26. Existing authorized Owner, staff, and Member workflows continue to work.
     */
    public function test_existing_authorized_owner_staff_and_member_workflows_continue_to_work(): void
    {
        // A. Owner A creates valid package for Gym A
        $resPkg = $this->actingAs($this->ownerA)->post('/api/packages', [
            'package_name' => 'Titan Authorized Master Tier',
            'package_type' => 'annual',
            'duration_days' => 365,
            'price' => 20000.00,
        ]);
        $resPkg->assertRedirect(route('dashboard'));
        $this->assertDatabaseHas('packages', [
            'gym_id' => $this->gymA->id,
            'package_name' => 'Titan Authorized Master Tier',
        ]);

        // B. Owner A checks out attendance in Gym A
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gymA);
        $attendanceA = Attendance::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'check_in_time' => Carbon::now()->subMinutes(30),
            'status' => 'active_on_floor',
            'method' => 'kiosk',
        ]);
        $tenantContext->reset();

        $resCheckout = $this->actingAs($this->ownerA)->postJson('/api/check-out', [
            'attendance_id' => $attendanceA->id,
        ]);
        $resCheckout->assertStatus(200);
        $this->assertEquals('completed', $attendanceA->fresh()->status);

        // C. Member B logs workout set in Gym B
        $resWorkout = $this->actingAs($this->memberB)->postJson('/api/workouts/log-set', [
            'workout_exercise_id' => $this->workoutExerciseB->id,
            'weight_kg' => 75.0,
            'reps' => 12,
        ]);
        $resWorkout->assertStatus(200);
        $this->assertDatabaseHas('progress_logs', [
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'workout_exercise_id' => $this->workoutExerciseB->id,
        ]);

        // D. Owner A accesses receipt in Gym A
        $resReceipt = $this->actingAs($this->ownerA)->getJson("/receipt/{$this->bookingA->id}");
        $resReceipt->assertStatus(200);

        // E. Owning Member A downloads receipt PDF in Gym A
        $resPdf = $this->actingAs($this->memberA)->get("/receipt/{$this->bookingA->id}/pdf");
        $resPdf->assertStatus(200);
        $resPdf->assertHeader('content-type', 'application/pdf');
    }
}
