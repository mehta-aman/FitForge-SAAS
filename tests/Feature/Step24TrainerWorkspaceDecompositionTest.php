<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Step24TrainerWorkspaceDecompositionTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gymA;
    private Gym $gymB;

    private User $ownerA;
    private User $managerA;
    private User $trainerA1;
    private User $trainerA2;
    private User $memberA1;
    private User $memberA2;
    private User $memberA3;

    private User $ownerB;
    private User $trainerB;
    private User $memberB;

    private Package $packageA;
    private Exercise $exerciseA;
    private Workout $workoutA1;
    private WorkoutExercise $weA1;
    private Measurement $measurementA1;
    private Measurement $measurementA3;
    private \App\Models\RefundRequest $refundA;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym A Setup
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@trainer-test.fitforge',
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
            'email' => 'manager.a@trainer-test.fitforge',
            'name' => 'Manager Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->managerA->id, 'role' => 'manager', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Trainer Alpha 1
        $this->trainerA1 = User::factory()->create([
            'email' => 'trainer.a1@trainer-test.fitforge',
            'name' => 'Trainer Alpha 1',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->trainerA1->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Trainer Alpha 2
        $this->trainerA2 = User::factory()->create([
            'email' => 'trainer.a2@trainer-test.fitforge',
            'name' => 'Trainer Alpha 2',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->trainerA2->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Members in Gym A
        $this->memberA1 = User::factory()->create([
            'email' => 'member.a1@trainer-test.fitforge',
            'name' => 'Member Alpha 1 (Assigned via Workout)',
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
            'member_code' => 'FF-A101',
            'qr_checkin_token' => 'TOKEN-MEMBER-A1',
            'height' => '180 cm',
            'weight' => '82 kg',
        ]);

        $this->memberA2 = User::factory()->create([
            'email' => 'member.a2@trainer-test.fitforge',
            'name' => 'Member Alpha 2 (Assigned via Measurement)',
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
            'member_code' => 'FF-A102',
            'qr_checkin_token' => 'TOKEN-MEMBER-A2',
            'height' => '175 cm',
            'weight' => '75 kg',
        ]);

        $this->memberA3 = User::factory()->create([
            'email' => 'member.a3@trainer-test.fitforge',
            'name' => 'Member Alpha 3 (Assigned to Trainer A2)',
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
            'member_code' => 'FF-A103',
            'qr_checkin_token' => 'TOKEN-MEMBER-A3',
            'height' => '168 cm',
            'weight' => '65 kg',
        ]);

        // Packages & Bookings in Gym A
        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Pro Coaching Pass',
            'term' => 'monthly',
            'term_days' => 30,
            'price' => 3500.00,
            'status' => 'active',
        ]);

        $bookingA1 = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-A101',
            'status' => 'active',
            'start_date' => Carbon::now()->subDays(5)->format('Y-m-d'),
            'expire_date' => Carbon::now()->addDays(25)->format('Y-m-d'),
            'total_amount' => 3500.00,
            'paid_amount' => 3500.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);

        Payment::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'booking_id' => $bookingA1->id,
            'receipt_no' => 'RCPT-A101',
            'amount' => 3500.00,
            'payment_method' => 'Card',
            'payment_date' => Carbon::now()->subDays(5),
        ]);

        $this->refundA = \App\Models\RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA1->id,
            'user_id' => $this->memberA1->id,
            'requested_by_user_id' => $this->ownerA->id,
            'assigned_to_user_id' => $this->managerA->id,
            'requested_amount' => 500.00,
            'reason' => 'Audit refund',
            'status' => 'pending',
        ]);

        // Exercise catalog
        $this->exerciseA = Exercise::create([
            'gym_id' => $this->gymA->id,
            'name' => 'Incline Dumbbell Bench Press',
            'muscle_group' => 'Chest',
            'category' => 'Compound',
            'equipment' => 'Dumbbells',
            'instructions' => 'Retract scapulae and press up along clavicular head.',
        ]);

        // Workout linking memberA1 to trainerA1
        $this->workoutA1 = Workout::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'creator_id' => $this->trainerA1->id,
            'name' => 'Upper Body Hypertrophy Split',
            'difficulty' => 'intermediate',
            'goal' => 'Muscle Hypertrophy',
            'target_muscle' => 'Chest, Shoulders & Arms',
            'duration_minutes' => 60,
        ]);

        $this->weA1 = WorkoutExercise::create([
            'workout_id' => $this->workoutA1->id,
            'exercise_id' => $this->exerciseA->id,
            'sets' => 4,
            'reps' => 10,
            'rest_seconds' => 75,
            'order' => 1,
        ]);

        // Measurement linking memberA2 to trainerA1
        $this->measurementA1 = Measurement::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'recorded_by_user_id' => $this->trainerA1->id,
            'weight_kg' => 75.0,
            'height_cm' => 175.0,
            'body_fat_percentage' => 15.5,
            'recorded_date' => Carbon::now()->subDays(2)->format('Y-m-d'),
            'notes' => 'Baseline measurement recorded by Trainer A1.',
        ]);

        // Measurement linking memberA3 to trainerA2 (unassigned to trainerA1)
        $this->measurementA3 = Measurement::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA3->id,
            'recorded_by_user_id' => $this->trainerA2->id,
            'weight_kg' => 65.0,
            'height_cm' => 168.0,
            'body_fat_percentage' => 14.0,
            'recorded_date' => Carbon::now()->subDays(1)->format('Y-m-d'),
            'notes' => 'Baseline measurement recorded by Trainer A2.',
        ]);

        // Explicit Trainer Assignments (Step 2.4-R)
        \App\Models\TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);

        \App\Models\TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA2->id,
            'trainer_id' => $this->trainerA1->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);

        \App\Models\TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA3->id,
            'trainer_id' => $this->trainerA2->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);

        // 2. Gym B Setup (Multi-Tenant Isolation)
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@trainer-test.fitforge',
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
            'email' => 'trainer.b@trainer-test.fitforge',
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
            'email' => 'member.b@trainer-test.fitforge',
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
    | 1. WORKSPACE ROUTING & ACTIVE ROLE VERIFICATION
    |--------------------------------------------------------------------------
    */

    public function test_trainer_can_access_trainer_workspace_with_canonical_active_role(): void
    {
        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->where('activeRole', 'trainer')
            ->has('liveDatabase')
            ->has('currentGym')
        );
    }

    public function test_workspaces_trainer_url_alias_renders_decomposed_component(): void
    {
        $response = $this->actingAs($this->trainerA1)->get('/workspaces/trainer');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->where('activeRole', 'trainer')
        );
    }

    public function test_owner_and_manager_can_access_trainer_workspace(): void
    {
        $this->actingAs($this->ownerA)->get('/workspace/trainer')->assertOk();
        $this->actingAs($this->managerA)->get('/workspace/trainer')->assertOk();
    }

    public function test_member_cannot_access_trainer_workspace(): void
    {
        $this->actingAs($this->memberA1)->get('/workspace/trainer')->assertForbidden();
    }

    public function test_unauthenticated_user_cannot_access_trainer_workspace(): void
    {
        $this->get('/workspace/trainer')->assertRedirect('/login');
    }

    /*
    |--------------------------------------------------------------------------
    | 2. SERVER-SIDE TRAINER MEMBER ASSIGNMENT SCOPING & PRIVACY
    |--------------------------------------------------------------------------
    */

    public function test_trainer_sees_only_assigned_athletes_in_live_database(): void
    {
        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->has('liveDatabase.members', 2) // MemberA1 (via workout) and MemberA2 (via measurement)
            ->where('liveDatabase.members.0.id', fn ($id) => in_array($id, [$this->memberA1->id, $this->memberA2->id]))
            ->where('liveDatabase.members.1.id', fn ($id) => in_array($id, [$this->memberA1->id, $this->memberA2->id]))
        );
    }

    public function test_unassigned_members_and_other_trainers_members_are_strictly_excluded(): void
    {
        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();

        $props = $response->viewData('page')['props'];
        $members = collect($props['liveDatabase']['members']);
        $memberIds = $members->pluck('id')->all();

        // Must include assigned members
        $this->assertContains($this->memberA1->id, $memberIds);
        $this->assertContains($this->memberA2->id, $memberIds);

        // Must strictly exclude unassigned member A3 (assigned to Trainer A2)
        $this->assertNotContains($this->memberA3->id, $memberIds);

        // Must strictly exclude cross-tenant member B
        $this->assertNotContains($this->memberB->id, $memberIds);
    }

    public function test_trainer_with_no_assigned_members_receives_empty_collection(): void
    {
        // Create fresh trainer with no assignments
        $freshTrainer = User::factory()->create([
            'email' => 'fresh.trainer@trainer-test.fitforge',
            'name' => 'Fresh Trainer',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $freshTrainer->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $response = $this->actingAs($freshTrainer)->get('/workspace/trainer');
        $response->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->has('liveDatabase.members', 0)
        );
    }

    /*
    |--------------------------------------------------------------------------
    | 3. OPTION A FINANCIAL SHIELDING FOR TRAINERS
    |--------------------------------------------------------------------------
    */

    public function test_trainer_cannot_view_gross_financials_in_workspace_payload(): void
    {
        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->where('liveDatabase.canViewGrossFinancials', false)
            ->where('liveDatabase.counts.revenueMTD', '₹0.00')
            ->where('liveDatabase.counts.outstandingDues', '₹0.00')
            ->where('liveDatabase.counts.authorizedRefunds', '₹0.00')
            ->where('liveDatabase.counts.pendingRefunds', 0)
            ->has('liveDatabase.payments', 0)
        );
    }

    public function test_trainer_members_payload_has_shielded_financial_balances(): void
    {
        $response = $this->actingAs($this->trainerA1)->get('/workspace/trainer');
        $response->assertOk();

        $props = $response->viewData('page')['props'];
        $members = $props['liveDatabase']['members'];

        foreach ($members as $m) {
            $this->assertArrayNotHasKey('paidAmount', $m, 'Unauthorized financial field paidAmount must be omitted for trainer.');
            $this->assertArrayNotHasKey('totalAmount', $m, 'Unauthorized financial field totalAmount must be omitted for trainer.');
            $this->assertArrayNotHasKey('balanceDue', $m, 'Unauthorized financial field balanceDue must be omitted for trainer.');
        }
    }

    public function test_trainer_cannot_access_financial_export_endpoint(): void
    {
        $response = $this->actingAs($this->trainerA1)->get('/api/finance/export?format=csv');
        $response->assertForbidden();
    }

    public function test_trainer_cannot_approve_or_review_refunds(): void
    {
        $response = $this->actingAs($this->trainerA1)->post('/api/refunds/action', [
            'refund_id' => $this->refundA->id,
            'action' => 'approve',
        ]);
        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 4. OWNER SETTINGS & STAFF MANAGEMENT BARRIERS FOR TRAINERS
    |--------------------------------------------------------------------------
    */

    public function test_trainer_cannot_modify_gym_settings(): void
    {
        $response = $this->actingAs($this->trainerA1)->post('/api/settings/gym', [
            'name' => 'Compromised Facility Name',
        ]);
        $response->assertForbidden();
    }

    public function test_trainer_cannot_invite_staff(): void
    {
        $response = $this->actingAs($this->trainerA1)->postJson('/api/facility/invitations', [
            'email' => 'new.staff@trainer-test.fitforge',
            'role' => 'trainer',
        ]);
        $response->assertForbidden();
    }

    public function test_trainer_cannot_update_staff_role(): void
    {
        $response = $this->actingAs($this->trainerA1)->putJson("/api/facility/staff/{$this->trainerA2->id}", [
            'role' => 'manager',
        ]);
        $response->assertForbidden();
    }

    public function test_trainer_cannot_deactivate_staff(): void
    {
        $response = $this->actingAs($this->trainerA1)->deleteJson("/api/facility/staff/{$this->trainerA2->id}");
        $response->assertForbidden();
    }

    public function test_trainer_cannot_approve_staff_membership(): void
    {
        $response = $this->actingAs($this->trainerA1)->postJson("/api/facility/staff/{$this->trainerA2->id}/approve");
        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 5. MEMBER LIFECYCLE BARRIERS FOR TRAINERS
    |--------------------------------------------------------------------------
    */

    public function test_trainer_cannot_register_members(): void
    {
        $response = $this->actingAs($this->trainerA1)->post('/api/members', [
            'name' => 'Rogue Member',
            'email' => 'rogue@trainer-test.fitforge',
            'phone' => '+91 9999999999',
            'package_id' => $this->packageA->id,
            'payment_method' => 'Cash',
            'initial_paid_amount' => 3500.00,
        ]);
        $response->assertForbidden();
    }

    public function test_trainer_cannot_deactivate_members(): void
    {
        $response = $this->actingAs($this->trainerA1)->delete("/api/members/{$this->memberA1->id}");
        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 6. FITNESS ENGINE & MEASUREMENT ASSIGNMENT BOUNDARIES
    |--------------------------------------------------------------------------
    */

    public function test_trainer_can_record_measurement_for_assigned_athlete(): void
    {
        $response = $this->actingAs($this->trainerA1)->post('/api/measurements', [
            'user_id' => $this->memberA1->id,
            'weight_kg' => 81.5,
            'height_cm' => 180.0,
            'body_fat_percentage' => 14.8,
            'recorded_date' => Carbon::now()->format('Y-m-d'),
            'notes' => 'Progress measurement by Trainer Alpha 1.',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('measurements', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'recorded_by_user_id' => $this->trainerA1->id,
            'weight_kg' => 81.5,
        ]);
    }

    public function test_trainer_cannot_record_measurement_for_unassigned_athlete(): void
    {
        $response = $this->actingAs($this->trainerA1)->post('/api/measurements', [
            'user_id' => $this->memberA3->id, // Assigned to Trainer A2, not A1
            'weight_kg' => 64.0,
            'recorded_date' => Carbon::now()->format('Y-m-d'),
        ]);

        $response->assertForbidden();
    }

    public function test_trainer_cannot_record_measurement_for_cross_tenant_athlete(): void
    {
        $response = $this->actingAs($this->trainerA1)->post('/api/measurements', [
            'user_id' => $this->memberB->id, // Facility Beta athlete
            'weight_kg' => 70.0,
            'recorded_date' => Carbon::now()->format('Y-m-d'),
        ]);

        $response->assertForbidden();
    }

    public function test_trainer_can_delete_measurement_for_assigned_athlete(): void
    {
        $response = $this->actingAs($this->trainerA1)->delete("/api/measurements/{$this->measurementA1->id}");

        $response->assertRedirect();
        $this->assertDatabaseMissing('measurements', [
            'id' => $this->measurementA1->id,
        ]);
    }

    public function test_trainer_cannot_delete_measurement_for_unassigned_athlete(): void
    {
        $response = $this->actingAs($this->trainerA1)->delete("/api/measurements/{$this->measurementA3->id}");

        $response->assertForbidden();
        $this->assertDatabaseHas('measurements', [
            'id' => $this->measurementA3->id,
        ]);
    }

    public function test_trainer_can_log_workout_set(): void
    {
        $response = $this->actingAs($this->trainerA1)->postJson('/api/workouts/log-set', [
            'workout_exercise_id' => $this->weA1->id,
            'weight_kg' => 90.0,
            'reps' => 10,
            'rest_seconds' => 60,
        ]);

        $response->assertOk();
        $response->assertJson([
            'success' => true,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 7. WORKSPACE COEXISTENCE & UNTOUCHED DOMAINS
    |--------------------------------------------------------------------------
    */

    public function test_owner_and_manager_workspaces_remain_unaffected(): void
    {
        $ownerResp = $this->actingAs($this->ownerA)->get('/workspace/owner');
        $ownerResp->assertOk();
        $ownerResp->assertInertia(fn (Assert $page) => $page->component('workspaces/owner'));

        $managerResp = $this->actingAs($this->managerA)->get('/workspace/manager');
        $managerResp->assertOk();
        $managerResp->assertInertia(fn (Assert $page) => $page->component('workspaces/manager'));
    }
}
