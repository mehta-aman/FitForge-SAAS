<?php

use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\User;
use App\Models\WorkoutSplit;
use App\Models\WorkoutSplitDay;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');

    // Tenant A (Central Club)
    $this->gymA = Gym::where('slug', 'central')->first();
    $this->ownerA = User::where('email', 'admin@gmail.com')->first();
    $this->memberA = User::where('email', 'member@fitforge.com')->first();

    // Tenant B (Titan Fitness Club)
    $this->ownerB = User::factory()->create([
        'name' => 'Titan Owner',
        'email' => 'owner@titanfitness.com',
        'role' => 'owner',
        'status' => 'active',
    ]);

    $this->gymB = Gym::create([
        'name' => 'Titan Fitness Club',
        'slug' => 'titan',
        'owner_id' => $this->ownerB->id,
        'brand_color' => '#3b82f6',
        'currency_symbol' => '$',
        'status' => 'active',
    ]);

    $this->ownerB->update(['gym_id' => $this->gymB->id]);
    $this->ownerB->gyms()->attach($this->gymB->id);

    $this->memberB = User::factory()->create([
        'name' => 'Titan Member',
        'email' => 'athlete@titanfitness.com',
        'role' => 'member',
        'gym_id' => $this->gymB->id,
        'status' => 'active',
    ]);
    $this->memberB->gyms()->attach($this->gymB->id);
});

test('gym starter splits are seeded in MySQL and strictly tenant isolated', function () {
    // Calling dashboard for Gym A seeds starter splits for Gym A
    $this->actingAs($this->ownerA)->get('/dashboard');
    $splitsA = WorkoutSplit::withoutTenant()->where('gym_id', $this->gymA->id)->get();
    expect($splitsA->count())->toBeGreaterThanOrEqual(5);

    // Splits for Gym B should not exist yet
    $splitsBBefore = WorkoutSplit::withoutTenant()->where('gym_id', $this->gymB->id)->get();
    expect($splitsBBefore->count())->toBe(0);

    // Calling dashboard for Gym B seeds starter splits exclusively for Gym B
    $this->actingAs($this->ownerB)->get('/dashboard');
    $splitsBAfter = WorkoutSplit::withoutTenant()->where('gym_id', $this->gymB->id)->get();
    expect($splitsBAfter->count())->toBeGreaterThanOrEqual(5);

    // Verify gym_id foreign keys are distinct
    foreach ($splitsA as $split) {
        expect($split->gym_id)->toBe($this->gymA->id);
    }
    foreach ($splitsBAfter as $split) {
        expect($split->gym_id)->toBe($this->gymB->id);
    }
});

test('owner can create custom workout split with 7 days and it is persisted to MySQL', function () {
    $sevenDays = [
        ['dayName' => 'Monday', 'isRest' => false, 'title' => 'Heavy Chest & Delts', 'targetMuscles' => 'Chest', 'duration' => '60 mins', 'intensity' => 'High', 'exercises' => ['Bench Press 4x8', 'Incline DB Press 3x10']],
        ['dayName' => 'Tuesday', 'isRest' => false, 'title' => 'Back & Core', 'targetMuscles' => 'Back', 'duration' => '60 mins', 'intensity' => 'High', 'exercises' => ['Deadlift 4x6', 'Pullups 4x10']],
        ['dayName' => 'Wednesday', 'isRest' => true, 'title' => 'Active Rest', 'targetMuscles' => 'Mobility', 'duration' => '30 mins', 'intensity' => 'Low', 'exercises' => ['Foam Rolling']],
        ['dayName' => 'Thursday', 'isRest' => false, 'title' => 'Leg Annihilation', 'targetMuscles' => 'Quads/Hams', 'duration' => '70 mins', 'intensity' => 'Extreme', 'exercises' => ['Squats 5x5', 'Leg Press 4x12']],
        ['dayName' => 'Friday', 'isRest' => false, 'title' => 'Shoulders & Arms', 'targetMuscles' => 'Arms', 'duration' => '50 mins', 'intensity' => 'High', 'exercises' => ['Overhead Press 4x8', 'Barbell Curls 4x12']],
        ['dayName' => 'Saturday', 'isRest' => false, 'title' => 'Conditioning', 'targetMuscles' => 'Cardio', 'duration' => '40 mins', 'intensity' => 'Moderate', 'exercises' => ['Kettlebell Swings 5x20']],
        ['dayName' => 'Sunday', 'isRest' => true, 'title' => 'Deep CNS Rest', 'targetMuscles' => 'Full Body', 'duration' => '0 mins', 'intensity' => 'Rest', 'exercises' => ['Hydration & Sleep']],
    ];

    $response = $this->actingAs($this->ownerA)->postJson('/api/workouts/splits', [
        'name' => 'Spartan Power Protocol',
        'slug' => 'spartan_power',
        'tagline' => 'High-frequency strength protocol',
        'description' => 'Tested protocol for maximum compound strength.',
        'difficulty' => 'Advanced',
        'frequency' => '5 Training Days • 2 Rest Days',
        'is_featured' => true,
        'days' => $sevenDays,
    ]);

    $response->assertStatus(200);
    $response->assertJsonPath('success', true);

    // Verify persistence in MySQL database
    $createdSplit = WorkoutSplit::withoutTenant()->where('slug', 'spartan_power')->where('gym_id', $this->gymA->id)->first();
    expect($createdSplit)->not->toBeNull();
    expect($createdSplit->name)->toBe('Spartan Power Protocol');
    expect($createdSplit->gym_id)->toBe($this->gymA->id);

    $days = WorkoutSplitDay::withoutTenant()->where('workout_split_id', $createdSplit->id)->get();
    expect($days->count())->toBe(7);
    expect($days->firstWhere('day_name', 'Monday')->title)->toBe('Heavy Chest & Delts');
});

test('cross-tenant split isolation: gym B cannot view or delete gym A splits', function () {
    // Seed Gym A custom split
    $splitA = WorkoutSplit::withoutTenant()->create([
        'gym_id' => $this->gymA->id,
        'creator_id' => $this->ownerA->id,
        'name' => 'Secret Gym A Protocol',
        'slug' => 'secret_a_protocol',
        'is_facility_preset' => true,
        'is_active' => true,
    ]);

    // Gym B requests splits list
    $responseB = $this->actingAs($this->ownerB)->getJson('/api/workouts/splits');
    $responseB->assertStatus(200);
    $splitsB = $responseB->json('splits');

    // Ensure Gym A's secret protocol is NOT in Gym B's response
    $slugsInB = array_column($splitsB, 'slug');
    expect(in_array('secret_a_protocol', $slugsInB))->toBeFalse();

    // Gym B attempts to DELETE Gym A's split: Must fail with 404
    $deleteResponse = $this->actingAs($this->ownerB)->deleteJson("/api/workouts/splits/{$splitA->id}");
    $deleteResponse->assertStatus(404);

    // Split in Gym A still exists intact
    expect(WorkoutSplit::withoutTenant()->find($splitA->id))->not->toBeNull();
});

test('member can set active workout split and it updates MySQL member profile', function () {
    $response = $this->actingAs($this->memberA)->postJson('/api/member/active-split', [
        'split_slug' => 'upper_lower',
        'split_id' => null,
    ]);

    $response->assertStatus(200);
    $response->assertJsonPath('success', true);
    $response->assertJsonPath('active_split_slug', 'upper_lower');

    // Verify in database
    $profile = MemberProfile::withoutTenant()->where('user_id', $this->memberA->id)->first();
    expect($profile)->not->toBeNull();
    expect($profile->active_split_slug)->toBe('upper_lower');
});

test('member logs body measurement and it persists to MySQL with gym tenant isolation', function () {
    $response = $this->actingAs($this->memberA)->post('/api/measurements', [
        'weight_kg' => 82.5,
        'height_cm' => 180.0,
        'body_fat_percentage' => 14.5,
        'chest_cm' => 105.0,
        'waist_cm' => 83.0,
        'hips_cm' => 99.0,
        'arms_cm' => 39.0,
        'recorded_date' => '2026-12-01',
        'notes' => 'Bulk phase check-in',
    ]);

    $response->assertRedirect();

    // Verify measurement is in MySQL database with gym_id
    $measurement = Measurement::withoutTenant()->where('user_id', $this->memberA->id)->latest('id')->first();
    expect($measurement)->not->toBeNull();
    expect((float) $measurement->weight_kg)->toBe(82.5);
    expect((float) $measurement->body_fat_percentage)->toBe(14.5);
    expect($measurement->gym_id)->toBe($this->gymA->id);

    // Verify MemberProfile telemetry was synchronized
    $profile = MemberProfile::withoutTenant()->where('user_id', $this->memberA->id)->first();
    expect($profile->weight)->toContain('82.5');
    expect($profile->height)->toContain('180');
});
