<?php

use App\Models\Gym;
use App\Models\ProgressLog;
use App\Models\Streak;
use App\Models\Task;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Models\Exercise;
use App\Modules\Biometrics\Services\FitnessMetricsService;
use App\Modules\Fitness\Services\WorkoutRoutineService;
use App\Services\StreakService;
use Database\Seeders\MasterExerciseCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->owner = User::create([
        'name' => 'Vikram Malhotra',
        'email' => 'owner@fitforge.com',
        'password' => bcrypt('password'),
        'role' => 'owner',
    ]);

    $this->gym = Gym::create([
        'name' => 'FitForge Central Arena',
        'slug' => 'central-arena',
        'owner_id' => $this->owner->id,
        'status' => 'active',
    ]);

    $this->member = User::create([
        'gym_id' => $this->gym->id,
        'name' => 'Sarah Connor',
        'email' => 'sarah@fitforge.com',
        'password' => bcrypt('password'),
        'role' => 'member',
    ]);

    // Seed preset catalog
    $this->seed(MasterExerciseCatalogSeeder::class);
});

test('workout routine service resolves today routine and preset summaries', function () {
    $routineService = app(WorkoutRoutineService::class);
    $routine = $routineService->getTodayRoutine($this->member, $this->gym, 'ppl');

    expect($routine)->toHaveKeys(['isRestDay', 'dayOfWeek', 'workout', 'exercises']);
    expect($routine['workout'])->not->toBeNull();
    expect($routine['exercises'])->toBeArray();

    $summaries = $routineService->getPresetSummaries();
    expect($summaries)->toHaveCount(4);
    expect(array_column($summaries, 'slug'))->toContain('ppl', 'upper_lower', 'arnold', 'full_body');
});

test('member can log an exercise set and auto increment their activity streak', function () {
    $workoutExercise = WorkoutExercise::first();
    expect($workoutExercise)->not->toBeNull();

    $response = $this->actingAs($this->member)->postJson('/api/workouts/log-set', [
        'workout_exercise_id' => $workoutExercise->id,
        'weight_kg' => 80.0,
        'reps' => 10,
        'rest_seconds' => 90,
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'data' => [
                'volume' => 800.0,
                'todayVolume' => 800.0,
                'currentStreak' => 1,
            ],
        ]);

    $this->assertDatabaseHas('progress_logs', [
        'user_id' => $this->member->id,
        'workout_exercise_id' => $workoutExercise->id,
        'value' => 800.0,
    ]);

    $this->assertDatabaseHas('streaks', [
        'user_id' => $this->member->id,
        'current_streak' => 1,
    ]);
});

test('member can toggle daily wellness habit checklist', function () {
    $task = Task::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'title' => 'Hit 3.0 Liters Hydration Goal',
        'is_completed' => false,
        'task_date' => Carbon::today(),
    ]);

    $response = $this->actingAs($this->member)->postJson('/api/tasks/toggle', [
        'task_id' => $task->id,
        'is_completed' => true,
    ]);

    $response->assertOk()
        ->assertJson([
            'success' => true,
            'task' => [
                'id' => $task->id,
                'is_completed' => true,
            ],
        ]);

    expect($task->fresh()->is_completed)->toBeTrue();
});

test('fitness metrics service calculates mifflin st jeor bmr, tdee, macros, and bmi accurately', function () {
    $metrics = app(FitnessMetricsService::class);

    // 80kg male, 180cm, 25 years old
    $bmr = $metrics->calculateBmr(80.0, 180.0, 25, 'male');
    expect($bmr)->toBe(1805.0);

    // Moderate activity level (1.55 multiplier)
    $tdee = $metrics->calculateTdee($bmr, 'moderate');
    expect($tdee)->toBe(2798.0);

    // Macros for muscle gain
    $macros = $metrics->calculateMacros($tdee, 80.0, 'muscle_gain');
    expect($macros['proteinGrams'])->toBe(176); // 80 * 2.2
    expect($macros['calories'])->toBe(2798);
    expect($macros['proteinPct'] + $macros['fatPct'] + $macros['carbPct'])->toBeGreaterThanOrEqual(99);

    // BMI
    $bmiInfo = $metrics->calculateBmi(80.0, 180.0);
    expect($bmiInfo['bmi'])->toBe(24.7);
    expect($bmiInfo['category'])->toBe('Normal / Athletic');
});

test('dashboard provides live member glass portal props with real workout, streak, and nutrition', function () {
    $response = $this->actingAs($this->member)->get('/dashboard');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->has('liveDatabase.dayWorkout')
        ->has('liveDatabase.presetSplits')
        ->has('liveDatabase.memberStreak')
        ->has('liveDatabase.memberNutrition')
        ->has('liveDatabase.memberTasks')
        ->where('liveDatabase.memberNutrition.bmiCategory', 'Normal / Athletic')
    );
});
