<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Step24RTrainerAssignmentSecurityTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gymA;
    private Gym $gymB;

    private User $ownerA;
    private User $managerA;
    private User $trainerA1;
    private User $trainerA2;
    private User $floorStaffA;
    private User $memberA1;
    private User $memberA2;
    private User $memberA3;

    private User $ownerB;
    private User $trainerB;
    private User $memberB;

    private Package $packageA;
    private Exercise $exerciseA;
    private Workout $historicalWorkoutA;
    private WorkoutExercise $weA;
    private Measurement $historicalMeasurementA;
    private \App\Models\RefundRequest $refundA;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym A Setup
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@step24r.fitforge',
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
        ]);
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->ownerA->id, 'role' => 'owner', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->managerA = User::factory()->create([
            'email' => 'manager.a@step24r.fitforge',
            'name' => 'Manager Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->managerA->id, 'role' => 'manager', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->trainerA1 = User::factory()->create([
            'email' => 'trainer.a1@step24r.fitforge',
            'name' => 'Trainer Alpha 1',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->trainerA1->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->trainerA2 = User::factory()->create([
            'email' => 'trainer.a2@step24r.fitforge',
            'name' => 'Trainer Alpha 2',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->trainerA2->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->floorStaffA = User::factory()->create([
            'email' => 'floorstaff.a@step24r.fitforge',
            'name' => 'Floor Staff Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'floor_staff',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->floorStaffA->id, 'role' => 'floor_staff', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Members in Gym A
        $this->memberA1 = User::factory()->create([
            'email' => 'member.a1@step24r.fitforge',
            'name' => 'Member Alpha 1',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->memberA1->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);
        MemberProfile::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'member_code' => 'FF-R101',
            'qr_checkin_token' => 'TOKEN-R101',
            'height' => '178 cm',
            'weight' => '80 kg',
        ]);

        $this->memberA2 = User::factory()->create([
            'email' => 'member.a2@step24r.fitforge',
            'name' => 'Member Alpha 2',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->memberA2->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);
        MemberProfile::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'member_code' => 'FF-R102',
            'qr_checkin_token' => 'TOKEN-R102',
            'height' => '172 cm',
            'weight' => '70 kg',
        ]);

        $this->memberA3 = User::factory()->create([
            'email' => 'member.a3@step24r.fitforge',
            'name' => 'Member Alpha 3 (Unassigned)',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->memberA3->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);
        MemberProfile::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA3->id,
            'member_code' => 'FF-R103',
            'qr_checkin_token' => 'TOKEN-R103',
            'height' => '185 cm',
            'weight' => '90 kg',
        ]);

        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Monthly Coaching Pro',
            'term' => 'monthly',
            'term_days' => 30,
            'price' => 4000.00,
            'status' => 'active',
        ]);

        $booking = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-R101',
            'status' => 'active',
            'start_date' => Carbon::now()->subDays(2)->format('Y-m-d'),
            'expire_date' => Carbon::now()->addDays(28)->format('Y-m-d'),
            'total_amount' => 4000.00,
            'paid_amount' => 4000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);

        Payment::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'booking_id' => $booking->id,
            'receipt_no' => 'RCPT-R101',
            'amount' => 4000.00,
            'payment_method' => 'Card',
            'payment_date' => Carbon::now()->subDays(2),
        ]);

        $this->refundA = \App\Models\RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $booking->id,
            'user_id' => $this->memberA1->id,
            'requested_by_user_id' => $this->ownerA->id,
            'assigned_to_user_id' => $this->managerA->id,
            'requested_amount' => 1000.00,
            'reason' => 'Audit refund test',
            'status' => 'pending',
        ]);

        $this->exerciseA = Exercise::create([
            'gym_id' => $this->gymA->id,
            'name' => 'Barbell Bench Press',
            'muscle_group' => 'Chest',
            'category' => 'Compound',
            'equipment' => 'Barbell',
        ]);

        // Historical Activity Setup (Member A3 has a historical workout created by Trainer A1, but NO explicit assignment)
        $this->historicalWorkoutA = Workout::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA3->id,
            'creator_id' => $this->trainerA1->id,
            'name' => 'Historical Push Routine',
            'difficulty' => 'intermediate',
        ]);
        $this->weA = WorkoutExercise::create([
            'workout_id' => $this->historicalWorkoutA->id,
            'exercise_id' => $this->exerciseA->id,
            'sets' => 3,
            'reps' => 10,
        ]);

        // Historical Activity Setup (Member A3 has a historical measurement logged by Trainer A1, but NO explicit assignment)
        $this->historicalMeasurementA = Measurement::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA3->id,
            'recorded_by_user_id' => $this->trainerA1->id,
            'weight_kg' => 90.0,
            'height_cm' => 185.0,
            'body_fat_percentage' => 18.0,
            'recorded_date' => Carbon::now()->subMonths(2)->format('Y-m-d'),
            'notes' => 'Old measurement recorded months ago.',
        ]);

        // 2. Gym B Setup (Cross-facility isolation)
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@step24r.fitforge',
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
            'currency_symbol' => '$',
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->ownerB->id, 'role' => 'owner', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->trainerB = User::factory()->create([
            'email' => 'trainer.b@step24r.fitforge',
            'name' => 'Trainer Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymB->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->trainerB->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->memberB = User::factory()->create([
            'email' => 'member.b@step24r.fitforge',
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
    | 1. OWNER CAN ASSIGN AN ELIGIBLE TRAINER TO A MEMBER
    |--------------------------------------------------------------------------
    */

    public function test_owner_can_assign_eligible_trainer_to_member(): void
    {
        $response = $this->actingAs($this->ownerA)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
        ]);

        $response->assertOk();
        $response->assertJson([
            'success' => true,
        ]);

        $this->assertDatabaseHas('trainer_member_assignments', [
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 2. AUTHORIZED MANAGER CAN ASSIGN AN ELIGIBLE TRAINER
    |--------------------------------------------------------------------------
    */

    public function test_authorized_manager_can_assign_eligible_trainer(): void
    {
        $response = $this->actingAs($this->managerA)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA2->id,
            'trainer_id' => $this->trainerA1->id,
        ]);

        $response->assertOk();
        $response->assertJson([
            'success' => true,
        ]);

        $this->assertDatabaseHas('trainer_member_assignments', [
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA2->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->managerA->id,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 3. TRAINER CANNOT ASSIGN THEMSELVES OR OTHERS
    |--------------------------------------------------------------------------
    */

    public function test_trainer_cannot_assign_themselves(): void
    {
        $response = $this->actingAs($this->trainerA1)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA3->id,
            'trainer_id' => $this->trainerA1->id,
        ]);

        $response->assertForbidden();
        $this->assertDatabaseMissing('trainer_member_assignments', [
            'member_id' => $this->memberA3->id,
            'trainer_id' => $this->trainerA1->id,
        ]);
    }

    public function test_trainer_cannot_assign_others(): void
    {
        $response = $this->actingAs($this->trainerA1)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA3->id,
            'trainer_id' => $this->trainerA2->id,
        ]);

        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 4. TRAINER CANNOT ACCESS AN UNASSIGNED MEMBER
    |--------------------------------------------------------------------------
    */

    public function test_trainer_cannot_access_unassigned_member(): void
    {
        // Member A3 is unassigned
        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();

        $props = $response->viewData('page')['props'];
        $memberIds = collect($props['liveDatabase']['members'])->pluck('id')->all();

        $this->assertNotContains($this->memberA3->id, $memberIds);

        // Direct measurement creation attempt is rejected
        $createResp = $this->actingAs($this->trainerA1)->post('/api/measurements', [
            'user_id' => $this->memberA3->id,
            'weight_kg' => 91.0,
            'recorded_date' => now()->format('Y-m-d'),
        ]);
        $createResp->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 5. HISTORICAL WORKOUT DOES NOT GRANT ACCESS
    |--------------------------------------------------------------------------
    */

    public function test_historical_workout_does_not_grant_access(): void
    {
        // Member A3 has a historical workout created by Trainer A1 ($this->historicalWorkoutA)
        $this->assertEquals($this->trainerA1->id, $this->historicalWorkoutA->creator_id);
        $this->assertEquals($this->memberA3->id, $this->historicalWorkoutA->user_id);

        // Assert member A3 is NOT explicitly assigned
        $this->assertDatabaseMissing('trainer_member_assignments', [
            'member_id' => $this->memberA3->id,
            'trainer_id' => $this->trainerA1->id,
        ]);

        // Trainer A1 loads workspace: Member A3 must NOT be present
        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();
        $memberIds = collect($response->viewData('page')['props']['liveDatabase']['members'])->pluck('id')->all();
        $this->assertNotContains($this->memberA3->id, $memberIds, 'Historical workout must not leak unassigned member.');

        // Trainer A1 must NOT see Member A3's workout
        $workoutIds = collect($response->viewData('page')['props']['liveDatabase']['workouts'])->pluck('id')->all();
        $this->assertNotContains($this->historicalWorkoutA->id, $workoutIds, 'Historical workout of unassigned member must not be returned.');

        // Direct logging against unassigned athlete's workout is rejected
        $logResp = $this->actingAs($this->trainerA1)->postJson('/api/workouts/log-set', [
            'workout_exercise_id' => $this->weA->id,
            'weight_kg' => 100.0,
            'reps' => 8,
        ]);
        $logResp->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 6. HISTORICAL MEASUREMENT DOES NOT GRANT ACCESS
    |--------------------------------------------------------------------------
    */

    public function test_historical_measurement_does_not_grant_access(): void
    {
        // Member A3 has a historical measurement recorded by Trainer A1
        $this->assertEquals($this->trainerA1->id, $this->historicalMeasurementA->recorded_by_user_id);
        $this->assertEquals($this->memberA3->id, $this->historicalMeasurementA->user_id);

        // Assert Member A3 is NOT explicitly assigned
        $this->assertDatabaseMissing('trainer_member_assignments', [
            'member_id' => $this->memberA3->id,
            'trainer_id' => $this->trainerA1->id,
        ]);

        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();

        // Measurements payload must NOT contain historical measurement
        $measurementIds = collect($response->viewData('page')['props']['liveDatabase']['measurements'])->pluck('id')->all();
        $this->assertNotContains($this->historicalMeasurementA->id, $measurementIds, 'Historical measurement must not be visible without explicit assignment.');

        // Direct deletion of historical measurement must be rejected
        $delResp = $this->actingAs($this->trainerA1)->delete("/api/measurements/{$this->historicalMeasurementA->id}");
        $delResp->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 7. ASSIGNED TRAINER CAN ACCESS THE ASSIGNED MEMBER
    |--------------------------------------------------------------------------
    */

    public function test_assigned_trainer_can_access_assigned_member(): void
    {
        // Explicitly assign Member A1 to Trainer A1
        TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);

        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();

        $memberIds = collect($response->viewData('page')['props']['liveDatabase']['members'])->pluck('id')->all();
        $this->assertContains($this->memberA1->id, $memberIds);

        // Assigned trainer can store measurement for assigned athlete
        $storeResp = $this->actingAs($this->trainerA1)->post('/api/measurements', [
            'user_id' => $this->memberA1->id,
            'weight_kg' => 81.0,
            'recorded_date' => now()->format('Y-m-d'),
            'notes' => 'Authorized coaching weigh-in.',
        ]);
        $storeResp->assertRedirect();
        $this->assertDatabaseHas('measurements', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'recorded_by_user_id' => $this->trainerA1->id,
            'weight_kg' => 81.0,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 8. UNASSIGNMENT IMMEDIATELY REVOKES ACCESS
    |--------------------------------------------------------------------------
    */

    public function test_unassignment_immediately_revokes_access(): void
    {
        // Assign Member A1 to Trainer A1
        TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);

        // Unassign via API by Owner
        $unassignResp = $this->actingAs($this->ownerA)->deleteJson("/api/facility/trainer-assignments/{$this->memberA1->id}");
        $unassignResp->assertOk();

        $this->assertDatabaseMissing('trainer_member_assignments', [
            'member_id' => $this->memberA1->id,
        ]);

        // Trainer A1 immediately loses access in workspace
        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();
        $memberIds = collect($response->viewData('page')['props']['liveDatabase']['members'])->pluck('id')->all();
        $this->assertNotContains($this->memberA1->id, $memberIds, 'Unassigned member must disappear immediately.');

        // Direct API request is immediately rejected
        $createResp = $this->actingAs($this->trainerA1)->post('/api/measurements', [
            'user_id' => $this->memberA1->id,
            'weight_kg' => 82.0,
            'recorded_date' => now()->format('Y-m-d'),
        ]);
        $createResp->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 9. REASSIGNMENT REVOKES THE PREVIOUS TRAINER'S ACCESS
    |--------------------------------------------------------------------------
    */

    public function test_reassignment_revokes_previous_trainers_access(): void
    {
        // 1. Initial assignment to Trainer A1
        TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);

        // 2. Reassign to Trainer A2 by Manager A
        $reassignResp = $this->actingAs($this->managerA)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA2->id,
        ]);
        $reassignResp->assertOk();

        // Exactly 1 assignment exists
        $this->assertEquals(1, TrainerMemberAssignment::where('gym_id', $this->gymA->id)->where('member_id', $this->memberA1->id)->count());
        $this->assertDatabaseHas('trainer_member_assignments', [
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA2->id,
        ]);
        $this->assertDatabaseMissing('trainer_member_assignments', [
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
        ]);

        // 3. Trainer A1 has immediately lost access
        $respA1 = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $respA1->assertOk();
        $membersA1 = collect($respA1->viewData('page')['props']['liveDatabase']['members'])->pluck('id')->all();
        $this->assertNotContains($this->memberA1->id, $membersA1);

        $attemptResp = $this->actingAs($this->trainerA1)->post('/api/measurements', [
            'user_id' => $this->memberA1->id,
            'weight_kg' => 82.0,
            'recorded_date' => now()->format('Y-m-d'),
        ]);
        $attemptResp->assertForbidden();

        // 4. Trainer A2 now has authorized access
        $respA2 = $this->actingAs($this->trainerA2)->get('/workspace/trainer');
        $respA2->assertOk();
        $membersA2 = collect($respA2->viewData('page')['props']['liveDatabase']['members'])->pluck('id')->all();
        $this->assertContains($this->memberA1->id, $membersA2);
    }

    /*
    |--------------------------------------------------------------------------
    | 10. ANOTHER TRAINER CANNOT ACCESS THE MEMBER
    |--------------------------------------------------------------------------
    */

    public function test_another_trainer_cannot_access_member(): void
    {
        // Member A1 assigned strictly to Trainer A1
        TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);

        // Trainer A2 attempts access
        $response = $this->actingAs($this->trainerA2)->get('/workspace/trainer');
        $response->assertOk();

        $memberIds = collect($response->viewData('page')['props']['liveDatabase']['members'])->pluck('id')->all();
        $this->assertNotContains($this->memberA1->id, $memberIds);

        $createResp = $this->actingAs($this->trainerA2)->post('/api/measurements', [
            'user_id' => $this->memberA1->id,
            'weight_kg' => 83.0,
            'recorded_date' => now()->format('Y-m-d'),
        ]);
        $createResp->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 11. CROSS-FACILITY ASSIGNMENTS AND ACCESS ARE REJECTED
    |--------------------------------------------------------------------------
    */

    public function test_cross_facility_assignments_and_access_are_rejected(): void
    {
        // 1. Owner A attempts to assign cross-facility Member B to Trainer A1
        $resp1 = $this->actingAs($this->ownerA)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberB->id,
            'trainer_id' => $this->trainerA1->id,
        ]);
        $resp1->assertForbidden();

        // 2. Owner A attempts to assign Member A1 to cross-facility Trainer B
        $resp2 = $this->actingAs($this->ownerA)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerB->id,
        ]);
        $resp2->assertForbidden();

        // 3. Trainer B attempts to record measurement for Member A1
        $resp3 = $this->actingAs($this->trainerB)->post('/api/measurements', [
            'user_id' => $this->memberA1->id,
            'weight_kg' => 80.0,
            'recorded_date' => now()->format('Y-m-d'),
        ]);
        $resp3->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 12. FORGED TRAINER, MEMBER, AND FACILITY IDENTIFIERS ARE REJECTED
    |--------------------------------------------------------------------------
    */

    public function test_forged_identifiers_are_rejected(): void
    {
        // Non-existent member ID
        $resp1 = $this->actingAs($this->ownerA)->postJson('/api/facility/trainer-assignments', [
            'member_id' => 999999,
            'trainer_id' => $this->trainerA1->id,
        ]);
        $resp1->assertStatus(422);

        // Non-existent trainer ID
        $resp2 = $this->actingAs($this->ownerA)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA1->id,
            'trainer_id' => 999999,
        ]);
        $resp2->assertStatus(422);

        // Floor staff attempting assignment
        $resp3 = $this->actingAs($this->floorStaffA)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
        ]);
        $resp3->assertForbidden();

        // Member attempting assignment
        $resp4 = $this->actingAs($this->memberA1)->postJson('/api/facility/trainer-assignments', [
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
        ]);
        $resp4->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 13. DIRECT API REQUESTS CANNOT BYPASS ASSIGNMENT CHECKS
    |--------------------------------------------------------------------------
    */

    public function test_direct_api_requests_cannot_bypass_assignment_checks(): void
    {
        // Member A3 is unassigned
        $this->assertDatabaseMissing('trainer_member_assignments', [
            'member_id' => $this->memberA3->id,
            'trainer_id' => $this->trainerA1->id,
        ]);

        // Attempt direct measurement creation
        $resp1 = $this->actingAs($this->trainerA1)->post('/api/measurements', [
            'user_id' => $this->memberA3->id,
            'weight_kg' => 90.0,
            'recorded_date' => now()->format('Y-m-d'),
        ]);
        $resp1->assertForbidden();

        // Attempt direct measurement deletion
        $resp2 = $this->actingAs($this->trainerA1)->delete("/api/measurements/{$this->historicalMeasurementA->id}");
        $resp2->assertForbidden();

        // Attempt direct workout set logging
        $resp3 = $this->actingAs($this->trainerA1)->postJson('/api/workouts/log-set', [
            'workout_exercise_id' => $this->weA->id,
            'weight_kg' => 90.0,
            'reps' => 10,
        ]);
        $resp3->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 14. OWNER AND MANAGER ACCESS REMAINS FUNCTIONAL
    |--------------------------------------------------------------------------
    */

    public function test_owner_and_manager_access_remains_functional(): void
    {
        // Owner A access
        $ownerResp = $this->actingAs($this->ownerA)->get('/workspace/owner');
        $ownerResp->assertOk();
        $ownerResp->assertInertia(fn (Assert $page) => $page->component('workspaces/owner'));

        // Manager A access
        $managerResp = $this->actingAs($this->managerA)->get('/workspace/manager');
        $managerResp->assertOk();
        $managerResp->assertInertia(fn (Assert $page) => $page->component('workspaces/manager'));

        // Owner can record measurement for any member in their facility
        $ownerStore = $this->actingAs($this->ownerA)->post('/api/measurements', [
            'user_id' => $this->memberA3->id,
            'weight_kg' => 88.0,
            'recorded_date' => now()->format('Y-m-d'),
            'notes' => 'Owner facility audit weigh-in.',
        ]);
        $ownerStore->assertRedirect();
        $this->assertDatabaseHas('measurements', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA3->id,
            'weight_kg' => 88.0,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 15. FINANCIAL DATA REMAINS RESTRICTED AND IS NOT EXPOSED THROUGH PLACEHOLDER VALUES
    |--------------------------------------------------------------------------
    */

    public function test_financial_data_remains_restricted_and_is_not_exposed_through_placeholder_values(): void
    {
        // Assign Member A1 to Trainer A1
        TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);

        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();

        $props = $response->viewData('page')['props'];
        $this->assertFalse($props['liveDatabase']['canViewGrossFinancials']);

        // Check member record
        $members = $props['liveDatabase']['members'];
        $this->assertNotEmpty($members);

        foreach ($members as $m) {
            $this->assertArrayNotHasKey('paidAmount', $m, 'paidAmount must be omitted, not replaced with placeholder.');
            $this->assertArrayNotHasKey('totalAmount', $m, 'totalAmount must be omitted, not replaced with placeholder.');
            $this->assertArrayNotHasKey('balanceDue', $m, 'balanceDue must be omitted, not replaced with placeholder.');
        }

        // Direct financial API attempts return 403
        $this->actingAs($this->trainerA1)->get('/api/finance/export?format=csv')->assertForbidden();
        $this->actingAs($this->trainerA1)->post('/api/refunds/action', ['refund_id' => $this->refundA->id, 'action' => 'approve'])->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 16. EXISTING WORKOUT AND MEASUREMENT RECORDS REMAIN INTACT
    |--------------------------------------------------------------------------
    */

    public function test_existing_workout_and_measurement_records_remain_intact(): void
    {
        // Assert that the historical workout and measurement records created in setUp still exist untouched
        $this->assertDatabaseHas('workouts', [
            'id' => $this->historicalWorkoutA->id,
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA3->id,
            'creator_id' => $this->trainerA1->id,
            'name' => 'Historical Push Routine',
        ]);

        $this->assertDatabaseHas('measurements', [
            'id' => $this->historicalMeasurementA->id,
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA3->id,
            'recorded_by_user_id' => $this->trainerA1->id,
            'weight_kg' => 90.0,
        ]);
    }
}
