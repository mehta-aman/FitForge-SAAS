<?php

namespace Tests\Feature;

use App\Exceptions\MissingTenantContextException;
use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Streak;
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
use App\Modules\Fitness\Contracts\FitnessServiceInterface;
use App\Modules\Fitness\Exceptions\UnauthorizedFitnessAccessException;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Phase3Step35FitnessBiometricsAttendanceAndCoachingTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;

    protected User $ownerA;
    protected User $managerA;
    protected User $trainerA;
    protected User $unassignedTrainerA;
    protected User $memberA;

    protected User $ownerB;
    protected User $managerB;
    protected User $trainerB;
    protected User $memberB;

    protected User $superAdmin;
    protected Package $packageA;
    protected Workout $workoutA;
    protected Exercise $exerciseBench;
    protected WorkoutExercise $workoutExerciseBench;

    protected FitnessServiceInterface $fitnessService;
    protected BiometricsServiceInterface $biometricsService;
    protected AttendanceServiceInterface $attendanceService;
    protected CoachingServiceInterface $coachingService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('db:seed');

        $this->fitnessService = app(FitnessServiceInterface::class);
        $this->biometricsService = app(BiometricsServiceInterface::class);
        $this->attendanceService = app(AttendanceServiceInterface::class);
        $this->coachingService = app(CoachingServiceInterface::class);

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

        $this->unassignedTrainerA = User::factory()->create([
            'email' => 'trainer.unassigned@test.fitforge',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->unassignedTrainerA->id,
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
            'member_code' => 'FF-99001',
            'qr_checkin_token' => 'QR-TOKEN-99001',
            'weight' => '78 kg',
            'height' => '178 cm',
            'fitness_goals' => 'Hypertrophy & Strength',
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
            'member_code' => 'FF-99002',
            'qr_checkin_token' => 'QR-TOKEN-99002',
        ]);

        // Setup active membership booking for Member A
        $this->packageA = Package::withoutTenant()->firstOrCreate(
            ['gym_id' => $this->gymA->id, 'package_name' => 'Central Gold VIP'],
            ['price' => 150.00, 'duration_days' => 30, 'is_active' => true]
        );

        Booking::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-TEST-99001',
            'start_date' => Carbon::now()->subDays(5)->toDateString(),
            'expire_date' => Carbon::now()->addDays(25)->toDateString(),
            'status' => 'active',
            'paid_amount' => 150.00,
            'balance_due' => 0.00,
            'total_amount' => 150.00,
            'payment_status' => 'full',
        ]);

        // Setup Member A Workout Routine
        $this->workoutA = Workout::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'creator_id' => $this->memberA->id,
            'name' => 'Custom Hypertrophy Push Day',
            'day_of_week' => Carbon::now()->englishDayOfWeek,
            'is_preset' => false,
            'difficulty' => 'intermediate',
            'goal' => 'Hypertrophy',
            'target_muscle' => 'Chest & Triceps',
            'duration_minutes' => 60,
        ]);

        $this->exerciseBench = Exercise::firstOrCreate([
            'name' => 'Barbell Bench Press',
            'category' => 'Chest',
            'muscle_group' => 'Pectorals',
        ]);

        $this->workoutExerciseBench = WorkoutExercise::create([
            'workout_id' => $this->workoutA->id,
            'exercise_id' => $this->exerciseBench->id,
            'sets' => 4,
            'reps' => 10,
            'rest_seconds' => 90,
            'order' => 1,
        ]);

        // Establish authorized assignment: Trainer A assigned to Member A
        TrainerMemberAssignment::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'trainer_id' => $this->trainerA->id,
            'member_id' => $this->memberA->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 1. FITNESS DOMAIN TESTS
    |--------------------------------------------------------------------------
    */

    public function test_01_owning_member_can_access_their_own_workouts(): void
    {
        $workouts = $this->fitnessService->getMemberWorkouts($this->memberA, $this->memberA, $this->gymA->id);

        $this->assertCount(1, $workouts);
        $this->assertEquals('Custom Hypertrophy Push Day', $workouts->first()->name);
    }

    public function test_02_unauthorized_member_cannot_access_another_members_workout(): void
    {
        $this->expectException(UnauthorizedFitnessAccessException::class);

        $this->fitnessService->getMemberWorkouts($this->memberB, $this->memberA, $this->gymA->id);
    }

    public function test_03_assigned_trainer_can_access_members_workout(): void
    {
        $workouts = $this->fitnessService->getMemberWorkouts($this->trainerA, $this->memberA, $this->gymA->id);

        $this->assertCount(1, $workouts);
        $this->assertEquals('Custom Hypertrophy Push Day', $workouts->first()->name);
    }

    public function test_04_unassigned_trainer_is_denied_access_to_members_workout(): void
    {
        $this->expectException(UnauthorizedFitnessAccessException::class);

        $this->fitnessService->getMemberWorkouts($this->unassignedTrainerA, $this->memberA, $this->gymA->id);
    }

    public function test_05_cross_gym_workout_access_is_denied(): void
    {
        $this->expectException(UnauthorizedFitnessAccessException::class);

        $this->fitnessService->getMemberWorkouts($this->trainerB, $this->memberA, $this->gymA->id);
    }

    public function test_06_workout_history_and_preset_summaries_are_preserved(): void
    {
        $summaries = $this->fitnessService->getPresetSummaries();

        $this->assertCount(4, $summaries);
        $slugs = array_column($summaries, 'slug');
        $this->assertContains('ppl', $slugs);
        $this->assertContains('upper_lower', $slugs);
        $this->assertContains('arnold', $slugs);
        $this->assertContains('full_body', $slugs);

        // Member today routine resolution
        $todayRoutine = $this->fitnessService->getTodayRoutine($this->memberA, $this->memberA, $this->gymA);
        $this->assertArrayHasKey('workout', $todayRoutine);
        $this->assertArrayHasKey('exercises', $todayRoutine);
    }

    /*
    |--------------------------------------------------------------------------
    | 2. BIOMETRICS DOMAIN TESTS
    |--------------------------------------------------------------------------
    */

    public function test_07_owning_member_can_record_and_access_their_measurements(): void
    {
        $measurement = $this->biometricsService->recordMeasurement($this->memberA, $this->memberA, [
            'weight_kg' => 79.5,
            'height_cm' => 178.0,
            'body_fat_percentage' => 14.5,
            'recorded_date' => now()->toDateString(),
            'notes' => 'Post workout morning weigh-in',
        ], $this->gymA->id);

        $this->assertDatabaseHas('measurements', [
            'id' => $measurement->id,
            'user_id' => $this->memberA->id,
            'weight_kg' => 79.5,
        ]);

        $latest = $this->biometricsService->getLatestMeasurement($this->memberA, $this->memberA, $this->gymA->id);
        $this->assertEquals(79.5, $latest->weight_kg);
    }

    public function test_08_unauthorized_member_cannot_access_or_record_another_members_measurements(): void
    {
        $this->expectException(UnauthorizedBiometricsAccessException::class);

        $this->biometricsService->recordMeasurement($this->memberB, $this->memberA, [
            'weight_kg' => 85.0,
            'recorded_date' => now()->toDateString(),
        ], $this->gymA->id);
    }

    public function test_09_assigned_trainer_can_access_and_record_measurements_for_assigned_athlete(): void
    {
        $measurement = $this->biometricsService->recordMeasurement($this->trainerA, $this->memberA, [
            'weight_kg' => 78.8,
            'height_cm' => 178.0,
            'body_fat_percentage' => 14.2,
            'recorded_date' => now()->toDateString(),
            'notes' => 'Recorded during personal training assessment',
        ], $this->gymA->id);

        $this->assertDatabaseHas('measurements', [
            'id' => $measurement->id,
            'user_id' => $this->memberA->id,
            'recorded_by_user_id' => $this->trainerA->id,
            'weight_kg' => 78.8,
        ]);

        $measurements = $this->biometricsService->getMemberMeasurements($this->trainerA, $this->memberA, $this->gymA->id);
        $this->assertNotEmpty($measurements);
    }

    public function test_10_unassigned_trainer_is_denied_access_to_athlete_measurements(): void
    {
        $this->expectException(UnauthorizedBiometricsAccessException::class);

        $this->biometricsService->recordMeasurement($this->unassignedTrainerA, $this->memberA, [
            'weight_kg' => 80.0,
            'recorded_date' => now()->toDateString(),
        ], $this->gymA->id);
    }

    public function test_11_cross_gym_biometric_access_is_denied(): void
    {
        $this->expectException(UnauthorizedBiometricsAccessException::class);

        $this->biometricsService->recordMeasurement($this->trainerB, $this->memberA, [
            'weight_kg' => 80.0,
            'recorded_date' => now()->toDateString(),
        ], $this->gymA->id);
    }

    public function test_12_biometric_calculations_mifflin_st_jeor_bmr_tdee_macros_and_bmi_are_preserved(): void
    {
        // 80kg male, 180cm, 25 years old
        $bmr = $this->biometricsService->calculateBmr(80.0, 180.0, 25, 'male');
        $this->assertEquals(1805.0, $bmr);

        // Moderate activity level
        $tdee = $this->biometricsService->calculateTdee($bmr, 'moderate');
        $this->assertEquals(2798.0, $tdee);

        // BMI
        $bmiInfo = $this->biometricsService->calculateBmi(80.0, 180.0);
        $this->assertEquals(24.7, $bmiInfo['bmi']);
        $this->assertEquals('Normal / Athletic', $bmiInfo['category']);

        // WHtR
        $whtr = $this->biometricsService->calculateWhtr(80.0, 180.0);
        $this->assertEquals(0.44, $whtr['whtr']);
        $this->assertEquals('Healthy / Athletic', $whtr['evaluation']);
    }

    /*
    |--------------------------------------------------------------------------
    | 3. ATTENDANCE DOMAIN TESTS
    |--------------------------------------------------------------------------
    */

    public function test_13_member_check_in_and_check_out_lifecycle_executes_cleanly(): void
    {
        // 1. Initial check-in
        $checkInResult = $this->attendanceService->checkIn('FF-99001', 'qr_scan', false, $this->gymA->id);

        $this->assertTrue($checkInResult['success']);
        $this->assertEquals('checked_in', $checkInResult['action']);
        $this->assertDatabaseHas('attendances', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'status' => 'active_on_floor',
        ]);

        // 2. Checkout (force checkout to bypass anti-double-tap cooldown in tests)
        $checkOutResult = $this->attendanceService->checkIn('FF-99001', 'qr_scan', true, $this->gymA->id);

        $this->assertTrue($checkOutResult['success']);
        $this->assertEquals('checked_out', $checkOutResult['action']);
        $this->assertDatabaseHas('attendances', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'status' => 'completed',
        ]);
    }

    public function test_14_member_cannot_access_another_members_attendance_history(): void
    {
        $this->expectException(UnauthorizedAttendanceAccessException::class);

        $this->attendanceService->getMemberAttendanceHistory($this->memberB, $this->memberA, $this->gymA->id);
    }

    public function test_15_trainer_cannot_view_unrestricted_gym_floor_attendance_logs(): void
    {
        $this->expectException(UnauthorizedAttendanceAccessException::class);

        $this->attendanceService->getAttendanceLogs($this->trainerA, $this->gymA->id);
    }

    public function test_16_cross_gym_attendance_access_is_denied(): void
    {
        $this->expectException(UnauthorizedAttendanceAccessException::class);

        $this->attendanceService->getMemberAttendanceHistory($this->managerB, $this->memberA, $this->gymA->id);
    }

    public function test_17_qr_token_and_member_code_reception_checkin_compatibility_preserved(): void
    {
        // Check-in using dedicated cryptographic QR token
        $result = $this->attendanceService->checkIn('QR-TOKEN-99001', 'kiosk', false, $this->gymA->id);

        $this->assertTrue($result['success']);
        $this->assertEquals('checked_in', $result['action']);
        $this->assertEquals($this->memberA->id, $result['member']['id']);
    }

    public function test_18_ineligible_member_check_in_is_rejected(): void
    {
        // Create an unapproved member with expired package
        $unapprovedMember = User::factory()->create([
            'email' => 'unapproved@test.fitforge',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'pending',
            'approval_status' => 'pending',
        ]);

        MemberProfile::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $unapprovedMember->id,
            'member_code' => 'FF-UNAPP-001',
            'qr_checkin_token' => 'QR-UNAPP-001',
        ]);

        $this->expectException(UnauthorizedAttendanceAccessException::class);

        $this->attendanceService->checkIn('FF-UNAPP-001', 'qr_scan', false, $this->gymA->id);
    }

    /*
    |--------------------------------------------------------------------------
    | 4. COACHING DOMAIN TESTS
    |--------------------------------------------------------------------------
    */

    public function test_19_assigned_trainer_can_access_coaching_summary_for_athlete(): void
    {
        $summary = $this->coachingService->getCoachingSummary($this->trainerA, $this->memberA, $this->gymA->id);

        $this->assertArrayHasKey('member', $summary);
        $this->assertEquals($this->memberA->name, $summary['member']['name']);
        $this->assertArrayHasKey('assigned_trainers', $summary);
        $this->assertArrayHasKey('workout_routines_count', $summary);
        $this->assertEquals(1, $summary['workout_routines_count']);
    }

    public function test_20_unassigned_trainer_is_denied_coaching_summary(): void
    {
        $this->expectException(UnauthorizedCoachingAccessException::class);

        $this->coachingService->getCoachingSummary($this->unassignedTrainerA, $this->memberA, $this->gymA->id);
    }

    public function test_21_trainer_cannot_self_assign_to_member(): void
    {
        $this->expectException(UnauthorizedCoachingAccessException::class);

        // Unassigned trainer attempts to assign themselves to Member A
        $this->coachingService->assignTrainer($this->unassignedTrainerA, $this->unassignedTrainerA, $this->memberA, $this->gymA->id);
    }

    public function test_22_cross_gym_trainer_assignment_is_rejected(): void
    {
        $this->expectException(UnauthorizedCoachingAccessException::class);

        // Manager A attempts to assign Trainer B (from Gym B) to Member A
        $this->coachingService->assignTrainer($this->managerA, $this->trainerB, $this->memberA, $this->gymA->id);
    }

    public function test_23_ai_coaching_context_builds_sanitized_least_privilege_dataset(): void
    {
        $context = $this->coachingService->buildAiCoachingContext($this->trainerA, $this->memberA, $this->gymA->id);

        $this->assertTrue($context['sanitization_verified']);
        $this->assertEquals($this->gymA->id, $context['facility_id']);
        $this->assertEquals($this->memberA->name, $context['athlete']['name']);
        $this->assertArrayHasKey('biometrics', $context);
        $this->assertArrayHasKey('workout', $context);
        $this->assertArrayHasKey('consistency', $context);
    }

    public function test_24_ai_coaching_context_strictly_excludes_passwords_tokens_and_financial_records(): void
    {
        $context = $this->coachingService->buildAiCoachingContext($this->trainerA, $this->memberA, $this->gymA->id);

        $jsonEncoded = json_encode($context);

        // Verify sensitive credentials never leak
        $this->assertStringNotContainsString('password', $jsonEncoded);
        $this->assertStringNotContainsString('remember_token', $jsonEncoded);
        $this->assertStringNotContainsString('two_factor_secret', $jsonEncoded);
        $this->assertStringNotContainsString('two_factor_recovery_codes', $jsonEncoded);

        // Verify financial / payment details never leak
        $this->assertStringNotContainsString('payment', strtolower($jsonEncoded));
        $this->assertStringNotContainsString('saas_subscription', strtolower($jsonEncoded));
        $this->assertStringNotContainsString('saas_invoice', strtolower($jsonEncoded));
        $this->assertStringNotContainsString('balance_due', strtolower($jsonEncoded));
        $this->assertStringNotContainsString('credit_card', strtolower($jsonEncoded));
    }

    public function test_25_unauthorized_user_is_denied_ai_coaching_context(): void
    {
        $this->expectException(UnauthorizedCoachingAccessException::class);

        $this->coachingService->buildAiCoachingContext($this->unassignedTrainerA, $this->memberA, $this->gymA->id);
    }

    /*
    |--------------------------------------------------------------------------
    | 5. CROSS-DOMAIN & ARCHITECTURAL TESTS
    |--------------------------------------------------------------------------
    */

    public function test_26_revoking_trainer_assignment_immediately_terminates_access(): void
    {
        // 1. Initial access is allowed
        $this->assertTrue($this->fitnessService->canAccessWorkout($this->trainerA, $this->workoutA));
        $this->assertTrue($this->biometricsService->canAccessBiometrics($this->trainerA, $this->memberA, $this->gymA->id));
        $this->assertTrue($this->coachingService->canAccessCoaching($this->trainerA, $this->memberA, $this->gymA->id));

        // 2. Owner revokes assignment
        $revoked = $this->coachingService->removeTrainerAssignment($this->ownerA, $this->memberA, $this->gymA->id);
        $this->assertTrue($revoked);

        // 3. Subsequent access is immediately denied across all domains
        $this->assertFalse($this->fitnessService->canAccessWorkout($this->trainerA, $this->workoutA));
        $this->assertFalse($this->biometricsService->canAccessBiometrics($this->trainerA, $this->memberA, $this->gymA->id));
        $this->assertFalse($this->coachingService->canAccessCoaching($this->trainerA, $this->memberA, $this->gymA->id));
    }

    public function test_27_domain_registry_dependency_rules_are_enforced_without_circularities(): void
    {
        // Allowed DAG relationships
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Fitness', 'Biometrics'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Coaching', 'Fitness'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Coaching', 'Biometrics'));
        $this->assertTrue(DomainRegistry::isDependencyAllowed('Attendance', 'Membership'));

        // Prohibited inverse / cross-domain relationships
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Biometrics', 'Coaching'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Fitness', 'Finance'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Attendance', 'Finance'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Coaching', 'Finance'));

        // Prohibited SaaS billing access
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Fitness', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Biometrics', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Attendance', 'SaasBilling'));
        $this->assertFalse(DomainRegistry::isDependencyAllowed('Coaching', 'SaasBilling'));
    }

    public function test_28_fail_closed_tenant_scoping_enforced_on_domain_models(): void
    {
        app(TenantContext::class)->reset();

        $this->expectException(MissingTenantContextException::class);
        Workout::first();
    }
}
