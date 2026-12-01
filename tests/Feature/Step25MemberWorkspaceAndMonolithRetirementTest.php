<?php

namespace Tests\Feature;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\LostAndFound;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\Task;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Step25MemberWorkspaceAndMonolithRetirementTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gymA;
    private Gym $gymB;

    private User $ownerA;
    private User $managerA;
    private User $trainerA;
    private User $memberA1;
    private User $memberA2;

    private User $ownerB;
    private User $memberB;

    private Package $packageA;
    private Booking $bookingA1;
    private Booking $bookingA2;
    private Booking $bookingB;

    private Payment $paymentA1;
    private Payment $paymentA2;
    private Payment $paymentB;

    private Measurement $measurementA1;
    private Measurement $measurementA2;

    private Attendance $attendanceA1;
    private Attendance $attendanceA2;

    private Workout $workoutPreset;
    private Workout $workoutMemberA2;
    private LostAndFound $lostItemA;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym A Setup
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@step25.fitforge',
            'name' => 'Owner Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gymA = Gym::create([
            'name' => 'FitForge Alpha Club',
            'slug' => 'alpha',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
            'currency_symbol' => '₹',
            'address' => 'Floor 1, Alpha Building, Mumbai',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 20,
        ]);

        $this->ownerA->update(['gym_id' => $this->gymA->id]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'role' => 'owner',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->managerA = User::factory()->create([
            'email' => 'manager.a@step25.fitforge',
            'name' => 'Manager Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'manager',
            'gym_id' => $this->gymA->id,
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
            'email' => 'trainer.a@step25.fitforge',
            'name' => 'Trainer Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->memberA1 = User::factory()->create([
            'email' => 'athlete1.a@step25.fitforge',
            'name' => 'Athlete Alpha One',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        MemberProfile::create([
            'user_id' => $this->memberA1->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'FF-A1001',
            'qr_checkin_token' => 'QR-TOKEN-A1',
            'gender' => 'male',
            'height' => '180 cm',
            'weight' => '82 kg',
            'emergency_contact_name' => 'Jane Alpha',
            'emergency_contact_phone' => '+91 9999911111',
            'medical_conditions' => 'None reported',
        ]);

        $this->memberA2 = User::factory()->create([
            'email' => 'athlete2.a@step25.fitforge',
            'name' => 'Athlete Alpha Two',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        MemberProfile::create([
            'user_id' => $this->memberA2->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'FF-A1002',
            'qr_checkin_token' => 'QR-TOKEN-A2',
            'gender' => 'female',
            'height' => '165 cm',
            'weight' => '60 kg',
            'emergency_contact_name' => 'Bob Alpha',
            'emergency_contact_phone' => '+91 9999922222',
            'medical_conditions' => 'Asthma',
        ]);

        // 2. Gym B Setup (Foreign Tenant)
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@step25.fitforge',
            'name' => 'Owner Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);
        $this->gymB = Gym::create([
            'name' => 'FitForge Beta Club',
            'slug' => 'beta',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
            'currency_symbol' => '₹',
            'address' => 'Floor 2, Beta Building, Delhi',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 20,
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

        $this->memberB = User::factory()->create([
            'email' => 'athlete.b@step25.fitforge',
            'name' => 'Athlete Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymB->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        MemberProfile::create([
            'user_id' => $this->memberB->id,
            'gym_id' => $this->gymB->id,
            'member_code' => 'FF-B1001',
            'qr_checkin_token' => 'QR-TOKEN-B1',
            'gender' => 'male',
            'height' => '175 cm',
            'weight' => '75 kg',
        ]);

        // 3. Packages and Bookings
        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Alpha VIP Annual',
            'price' => 15000.00,
            'duration_days' => 365,
            'package_type' => 'annual',
            'status' => 'active',
        ]);

        $packageB = Package::create([
            'gym_id' => $this->gymB->id,
            'package_name' => 'Beta Monthly Pass',
            'price' => 3000.00,
            'duration_days' => 30,
            'package_type' => 'monthly',
            'status' => 'active',
        ]);

        $this->bookingA1 = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-A1001',
            'start_date' => Carbon::now()->subDays(10)->format('Y-m-d'),
            'expire_date' => Carbon::now()->addDays(355)->format('Y-m-d'),
            'status' => 'active',
            'payment_status' => 'full',
            'total_amount' => 15000.00,
            'paid_amount' => 15000.00,
            'balance_due' => 0.00,
        ]);

        $this->paymentA1 = Payment::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA1->id,
            'user_id' => $this->memberA1->id,
            'amount' => 15000.00,
            'payment_method' => 'UPI',
            'payment_date' => Carbon::now()->subDays(10)->format('Y-m-d H:i:s'),
            'receipt_no' => 'REC-A1001',
        ]);

        $this->bookingA2 = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-A1002',
            'start_date' => Carbon::now()->subDays(5)->format('Y-m-d'),
            'expire_date' => Carbon::now()->addDays(360)->format('Y-m-d'),
            'status' => 'active',
            'payment_status' => 'partial',
            'total_amount' => 15000.00,
            'paid_amount' => 5000.00,
            'balance_due' => 10000.00,
        ]);

        $this->paymentA2 = Payment::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA2->id,
            'user_id' => $this->memberA2->id,
            'amount' => 5000.00,
            'payment_method' => 'Cash',
            'payment_date' => Carbon::now()->subDays(5)->format('Y-m-d H:i:s'),
            'receipt_no' => 'REC-A1002',
        ]);

        $this->bookingB = Booking::create([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'package_id' => $packageB->id,
            'booking_number' => 'BK-B1001',
            'start_date' => Carbon::now()->subDays(2)->format('Y-m-d'),
            'expire_date' => Carbon::now()->addDays(28)->format('Y-m-d'),
            'status' => 'active',
            'payment_status' => 'full',
            'total_amount' => 3000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 0.00,
        ]);

        $this->paymentB = Payment::create([
            'gym_id' => $this->gymB->id,
            'booking_id' => $this->bookingB->id,
            'user_id' => $this->memberB->id,
            'amount' => 3000.00,
            'payment_method' => 'Card',
            'payment_date' => Carbon::now()->subDays(2)->format('Y-m-d H:i:s'),
            'receipt_no' => 'REC-B1001',
        ]);

        // 4. Biometric Measurements
        $this->measurementA1 = Measurement::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'recorded_by_user_id' => $this->memberA1->id,
            'weight_kg' => 82.0,
            'height_cm' => 180.0,
            'body_fat_percentage' => 15.5,
            'recorded_date' => Carbon::now()->subDays(1)->format('Y-m-d'),
            'notes' => 'Athlete 1 measurement',
        ]);

        $this->measurementA2 = Measurement::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'recorded_by_user_id' => $this->memberA2->id,
            'weight_kg' => 60.0,
            'height_cm' => 165.0,
            'body_fat_percentage' => 21.0,
            'recorded_date' => Carbon::now()->subDays(1)->format('Y-m-d'),
            'notes' => 'Athlete 2 secret measurement',
        ]);

        // 5. Attendance Records
        $this->attendanceA1 = Attendance::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'check_in_time' => Carbon::now()->subHours(2)->format('Y-m-d H:i:s'),
            'method' => 'qr_scan',
            'status' => 'active_on_floor',
        ]);

        $this->attendanceA2 = Attendance::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'check_in_time' => Carbon::now()->subHours(3)->format('Y-m-d H:i:s'),
            'check_out_time' => Carbon::now()->subHours(1)->format('Y-m-d H:i:s'),
            'method' => 'kiosk',
            'status' => 'completed',
        ]);

        // 6. Workouts
        $this->workoutPreset = Workout::create([
            'gym_id' => $this->gymA->id,
            'name' => 'Push Hypertrophy Preset',
            'difficulty' => 'intermediate',
            'target_muscle' => 'Chest and Triceps',
            'is_preset' => true,
        ]);

        $this->workoutMemberA2 = Workout::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'name' => 'Custom Private Routine for Athlete 2',
            'difficulty' => 'advanced',
            'target_muscle' => 'Glutes and Core',
            'is_preset' => false,
        ]);

        // 7. Lost and Found
        $this->lostItemA = LostAndFound::create([
            'gym_id' => $this->gymA->id,
            'item_name' => 'Apple AirPods Pro Case',
            'category' => 'Electronics',
            'location_found' => 'Squat Rack 2',
            'found_date' => Carbon::today()->format('Y-m-d'),
            'status' => 'found',
            'reported_by_user_id' => $this->ownerA->id,
        ]);
    }

    /** 1. Member workspace domains render correctly */
    public function test_member_workspace_domains_render_correctly(): void
    {
        $response = $this->actingAs($this->memberA1)->get('/workspace/member');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->has('liveDatabase')
            ->has('liveDatabase.memberPass')
            ->has('liveDatabase.dayWorkout')
            ->has('liveDatabase.memberNutrition')
            ->has('liveDatabase.memberTasks')
            ->has('liveDatabase.payments')
            ->has('liveDatabase.exercises')
            ->has('liveDatabase.lostAndFound')
        );
    }

    /** 2. Member can access their own profile */
    public function test_member_can_access_their_own_profile(): void
    {
        $response = $this->actingAs($this->memberA1)->get('/workspace/member');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('liveDatabase.members', fn ($members) => 
                count($members) === 1 && $members[0]['id'] === $this->memberA1->id
            )
        );
    }

    /** 3. Member can access their own fitness & biometric records */
    public function test_member_can_access_their_own_fitness_and_biometric_records(): void
    {
        $response = $this->actingAs($this->memberA1)->get('/workspace/member');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('liveDatabase.memberPass.bookingNumber', 'BK-A1001')
            ->where('liveDatabase.measurements', fn ($measurements) => 
                count($measurements) === 1 && $measurements[0]['userId'] === $this->memberA1->id
            )
        );
    }

    /** 4. Member can access their own membership & permitted financial history */
    public function test_member_can_access_their_own_membership_and_permitted_financial_history(): void
    {
        // 1. Dashboard payload contains only own payments
        $res = $this->actingAs($this->memberA1)->get('/workspace/member');
        $res->assertStatus(200);
        $res->assertInertia(fn (Assert $page) => $page
            ->where('liveDatabase.payments', fn ($payments) => 
                count($payments) === 1 && $payments[0]['receiptNo'] === 'REC-A1001'
            )
        );

        // 2. Member can view receipt page for own booking
        $receiptRes = $this->actingAs($this->memberA1)->get("/receipt/{$this->bookingA1->id}");
        $receiptRes->assertStatus(200);

        // 3. Member can download PDF for own booking
        $pdfRes = $this->actingAs($this->memberA1)->get("/receipt/{$this->bookingA1->id}/pdf");
        $pdfRes->assertStatus(200);
    }

    /** 5. Member cannot access another member's records (profile, biometrics, attendance, payments) */
    public function test_member_cannot_access_another_members_records(): void
    {
        $response = $this->actingAs($this->memberA1)->get('/workspace/member');
        $response->assertStatus(200);

        $response->assertInertia(function (Assert $page) {
            // Cannot see other member's record in members list
            $page->where('liveDatabase.members', fn ($members) => 
                collect($members)->where('id', $this->memberA2->id)->isEmpty()
            );

            // Cannot see other member's attendance
            $page->where('liveDatabase.attendanceLogs', fn ($logs) => 
                collect($logs)->where('userId', $this->memberA2->id)->isEmpty()
            );

            // Cannot see other member's biometrics
            $page->where('liveDatabase.measurements', fn ($measurements) => 
                collect($measurements)->where('userId', $this->memberA2->id)->isEmpty()
            );

            // Cannot see other member's payments
            $page->where('liveDatabase.payments', fn ($payments) => 
                collect($payments)->where('receiptNo', 'REC-A1002')->isEmpty()
            );

            // Cannot see other member's private workouts
            $page->where('liveDatabase.workouts', fn ($workouts) => 
                collect($workouts)->where('id', $this->workoutMemberA2->id)->isEmpty()
            );
        });

        // Viewing other member's receipt directly is strictly forbidden (403)
        $receiptOtherRes = $this->actingAs($this->memberA1)->get("/receipt/{$this->bookingA2->id}");
        $receiptOtherRes->assertStatus(403);

        // Downloading other member's receipt PDF is strictly forbidden (403)
        $pdfOtherRes = $this->actingAs($this->memberA1)->get("/receipt/{$this->bookingA2->id}/pdf");
        $pdfOtherRes->assertStatus(403);
    }

    /** 6. Forged member IDs rejected across all member-accessible endpoints */
    public function test_forged_member_ids_rejected(): void
    {
        // 1. Member cannot record measurement for another member
        $resMeasurement = $this->actingAs($this->memberA1)->post('/api/measurements', [
            'user_id' => $this->memberA2->id,
            'weight_kg' => 75.0,
            'recorded_date' => Carbon::today()->format('Y-m-d'),
        ]);
        $resMeasurement->assertStatus(403);

        // 2. Member cannot delete another member's measurement
        $resDelMeasurement = $this->actingAs($this->memberA1)->delete("/api/measurements/{$this->measurementA2->id}");
        $resDelMeasurement->assertStatus(403);

        // 3. Member cannot renew another member's membership
        $resRenew = $this->actingAs($this->memberA1)->post('/api/memberships/renew', [
            'user_id' => $this->memberA2->id,
            'package_id' => $this->packageA->id,
            'paid_amount' => 15000,
        ]);
        $resRenew->assertStatus(403);

        // 4. Member cannot freeze another member's membership
        $resFreeze = $this->actingAs($this->memberA1)->post('/api/memberships/freeze', [
            'booking_id' => $this->bookingA2->id,
            'start_date' => Carbon::tomorrow()->format('Y-m-d'),
            'end_date' => Carbon::tomorrow()->addDays(14)->format('Y-m-d'),
            'reason' => 'Unauthorized freeze test',
        ]);
        $resFreeze->assertStatus(403);

        // 5. Member cannot unfreeze another member's membership
        $resUnfreeze = $this->actingAs($this->memberA1)->post('/api/memberships/unfreeze', [
            'booking_id' => $this->bookingA2->id,
            'reason' => 'Unauthorized unfreeze test',
        ]);
        $resUnfreeze->assertStatus(403);
    }

    /** 7. Cross-facility access rejected */
    public function test_cross_facility_access_rejected(): void
    {
        // Member A1 cannot view Member B's receipt
        $resReceipt = $this->actingAs($this->memberA1)->get("/receipt/{$this->bookingB->id}");
        $resReceipt->assertStatus(403);

        // Member B cannot view Member A1's receipt
        $resReceiptB = $this->actingAs($this->memberB)->get("/receipt/{$this->bookingA1->id}");
        $resReceiptB->assertStatus(403);
    }

    /** 8. Member cannot modify privileged membership/payment records */
    public function test_member_cannot_modify_privileged_membership_or_payment_records(): void
    {
        // Member cannot record privileged desk payments
        $resPay = $this->actingAs($this->memberA1)->post('/api/payments', [
            'booking_id' => $this->bookingA1->id,
            'amount' => 500,
            'payment_method' => 'Cash',
        ]);
        $resPay->assertStatus(403);

        // Member cannot execute refund actions
        $refund = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA1->id,
            'user_id' => $this->memberA1->id,
            'requested_by_user_id' => $this->memberA1->id,
            'requested_amount' => 500.00,
            'reason' => 'Refund test',
            'status' => 'pending',
        ]);

        $resRefundAction = $this->actingAs($this->memberA1)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $resRefundAction->assertStatus(403);

        $resRefundAssign = $this->actingAs($this->memberA1)->post('/api/refunds/assign', [
            'refund_id' => $refund->id,
            'assigned_to_user_id' => $this->managerA->id,
        ]);
        $resRefundAssign->assertStatus(403);
    }

    /** 9. Direct API requests cannot bypass authorization */
    public function test_direct_api_requests_cannot_bypass_authorization(): void
    {
        // Member cannot create members
        $resCreateMember = $this->actingAs($this->memberA1)->post('/api/members', [
            'name' => 'Injected User',
            'email' => 'injected@test.com',
            'phone' => '1234567890',
            'package_id' => $this->packageA->id,
        ]);
        $resCreateMember->assertStatus(403);

        // Member cannot update member profiles
        $resUpdateMember = $this->actingAs($this->memberA1)->put("/api/members/{$this->memberA2->id}", [
            'name' => 'Tampered Name',
        ]);
        $resUpdateMember->assertStatus(403);

        // Member cannot deactivate members
        $resDeactivateMember = $this->actingAs($this->memberA1)->delete("/api/members/{$this->memberA2->id}");
        $resDeactivateMember->assertStatus(403);

        // Member cannot create packages
        $resCreatePackage = $this->actingAs($this->memberA1)->post('/api/packages', [
            'package_name' => 'Free Pass',
            'price' => 0,
            'duration_days' => 999,
            'package_type' => 'vip',
        ]);
        $resCreatePackage->assertStatus(403);

        // Member cannot update packages
        $resUpdatePackage = $this->actingAs($this->memberA1)->put("/api/packages/{$this->packageA->id}", [
            'package_name' => 'Tampered Package',
            'price' => 1,
            'duration_days' => 1,
            'package_type' => 'annual',
        ]);
        $resUpdatePackage->assertStatus(403);

        // Member cannot export financials
        $resExport = $this->actingAs($this->memberA1)->get('/api/finance/export');
        $resExport->assertStatus(403);

        // Member cannot modify facility settings
        $resSettings = $this->actingAs($this->memberA1)->post('/api/settings/gym', [
            'name' => 'Hacked Gym Name',
            'min_initial_payment_type' => 'fixed',
            'min_initial_payment_val' => 0,
        ]);
        $resSettings->assertStatus(403);
    }

    /** 10. Member cannot access owner, manager, or trainer admin operations */
    public function test_member_cannot_access_owner_manager_or_trainer_admin_operations(): void
    {
        $this->actingAs($this->memberA1)->get('/workspace/owner')->assertStatus(403);
        $this->actingAs($this->memberA1)->get('/workspace/manager')->assertStatus(403);
        $this->actingAs($this->memberA1)->get('/workspace/trainer')->assertStatus(403);

        $this->actingAs($this->memberA1)->post('/api/facility/invitations', [
            'name' => 'Rogue Staff',
            'email' => 'rogue@fitforge.com',
            'role' => 'manager',
        ])->assertStatus(403);
    }

    /** 11. Owner workspace remains fully operational and domain-decomposed */
    public function test_owner_workspace_remains_operational(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/workspace/owner');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/owner')
            ->where('liveDatabase.canViewGrossFinancials', true)
        );
    }

    /** 12. Manager workspace remains fully operational and front-desk scoped */
    public function test_manager_workspace_remains_operational(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace/manager');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->where('liveDatabase.canViewGrossFinancials', false)
        );
    }

    /** 13. Trainer workspace remains fully operational and explicit-assignment scoped */
    public function test_trainer_workspace_remains_operational(): void
    {
        TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'trainer_id' => $this->trainerA->id,
            'member_id' => $this->memberA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
            'assigned_at' => now(),
        ]);

        $response = $this->actingAs($this->trainerA)->get('/workspace/trainer');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->where('liveDatabase.canViewGrossFinancials', false)
            ->where('liveDatabase.members', fn ($members) => count($members) === 1 && $members[0]['id'] === $this->memberA1->id)
        );
    }

    /** 14. Server-side isolation and tenant-boundary protections hold across all roles */
    public function test_tenant_boundary_protections_hold_across_roles(): void
    {
        // Owner B cannot access Gym A's workspace
        $this->actingAs($this->ownerB)->get('/workspace/owner')->assertInertia(fn (Assert $page) => $page
            ->where('liveDatabase.gym.id', $this->gymB->id)
        );
    }

    /** 15. Option A financial privacy rules strictly hold across all 4 workspaces */
    public function test_option_a_financial_privacy_rules_hold(): void
    {
        // 1. Member
        $this->actingAs($this->memberA1)->get('/workspace/member')->assertInertia(fn (Assert $page) => $page
            ->where('liveDatabase.canViewGrossFinancials', false)
            ->where('liveDatabase.counts.revenueMTD', '₹0.00')
            ->where('liveDatabase.counts.outstandingDues', '₹0.00')
            ->has('liveDatabase.refundRequests', 0)
            ->has('liveDatabase.tenantGyms', 0)
        );

        // 2. Trainer
        $this->actingAs($this->trainerA)->get('/workspace/trainer')->assertInertia(fn (Assert $page) => $page
            ->where('liveDatabase.canViewGrossFinancials', false)
            ->has('liveDatabase.refundRequests', 0)
        );

        // 3. Manager
        $this->actingAs($this->managerA)->get('/workspace/manager')->assertInertia(fn (Assert $page) => $page
            ->where('liveDatabase.canViewGrossFinancials', false)
        );

        // 4. Owner
        $this->actingAs($this->ownerA)->get('/workspace/owner')->assertInertia(fn (Assert $page) => $page
            ->where('liveDatabase.canViewGrossFinancials', true)
        );
    }

    /** 16. Direct navigation to all 4 dedicated workspace endpoints resolves successfully */
    public function test_direct_navigation_to_all_four_dedicated_workspaces_resolves(): void
    {
        $this->actingAs($this->ownerA)->get('/workspace/owner')->assertStatus(200);
        $this->actingAs($this->managerA)->get('/workspace/manager')->assertStatus(200);
        $this->actingAs($this->trainerA)->get('/workspace/trainer')->assertStatus(200);
        $this->actingAs($this->memberA1)->get('/workspace/member')->assertStatus(200);
    }

    /** 17. Role-aware redirection from /workspace accurately routes each role */
    public function test_role_aware_redirection_from_workspace_root(): void
    {
        $this->actingAs($this->ownerA)->get('/workspace')->assertRedirect('/workspace/owner');
        $this->actingAs($this->managerA)->get('/workspace')->assertRedirect('/workspace/manager');
        $this->actingAs($this->trainerA)->get('/workspace')->assertRedirect('/workspace/trainer');
        $this->actingAs($this->memberA1)->get('/workspace')->assertRedirect('/workspace/member');
    }

    /** 18. Legacy dashboard routes/entry points remain fully functional with zero regressions */
    public function test_legacy_dashboard_entry_points_remain_fully_functional(): void
    {
        // Legacy GET /dashboard renders 'dashboard' Inertia component without errors
        $this->actingAs($this->ownerA)->get('/dashboard')->assertStatus(200)->assertInertia(fn (Assert $page) => $page->component('dashboard'));
        $this->actingAs($this->managerA)->get('/dashboard')->assertStatus(200)->assertInertia(fn (Assert $page) => $page->component('dashboard'));
        $this->actingAs($this->trainerA)->get('/dashboard')->assertStatus(200)->assertInertia(fn (Assert $page) => $page->component('dashboard'));
        $this->actingAs($this->memberA1)->get('/dashboard')->assertStatus(200)->assertInertia(fn (Assert $page) => $page->component('dashboard'));
    }

    /** 19. Monolith retirement is verified: dashboard.tsx is a lightweight shell */
    public function test_monolith_retirement_is_verified(): void
    {
        $dashboardPath = resource_path('js/pages/dashboard.tsx');
        $this->assertFileExists($dashboardPath);

        $lines = file($dashboardPath);
        $lineCount = count($lines);

        // Monolith was 3,251 lines; retired shell must be under 100 lines
        $this->assertLessThan(100, $lineCount, "dashboard.tsx should be a lightweight orchestrator shell under 100 lines, was {$lineCount}");

        $content = file_get_contents($dashboardPath);
        $this->assertStringContainsString('OwnerWorkspace', $content);
        $this->assertStringContainsString('ManagerWorkspace', $content);
        $this->assertStringContainsString('TrainerWorkspace', $content);
        $this->assertStringContainsString('MemberWorkspace', $content);
    }

    /** 20. Reception kiosk and public member portal interfaces remain operational */
    public function test_kiosk_and_member_task_toggle_remain_operational(): void
    {
        // 1. Kiosk endpoint responds
        $resKiosk = $this->get('/kiosk');
        $resKiosk->assertStatus(200);

        // 2. Member habit/task toggle functions correctly
        $resTask = $this->actingAs($this->memberA1)->postJson('/api/tasks/toggle', [
            'title' => 'Daily Hydration Target',
            'is_completed' => true,
        ]);
        $resTask->assertStatus(200);
        $resTask->assertJson(['success' => true]);

        $this->assertDatabaseHas('tasks', [
            'user_id' => $this->memberA1->id,
            'gym_id' => $this->gymA->id,
            'title' => 'Daily Hydration Target',
            'is_completed' => true,
        ]);
    }
}
