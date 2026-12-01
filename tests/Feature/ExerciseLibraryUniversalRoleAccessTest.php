<?php

use App\Models\Exercise;
use App\Models\Gym;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');

    // 1. Setup Gym and Roles
    $this->owner = User::where('email', 'owner@fitforge.com')->first()
        ?? User::factory()->create([
            'email' => 'owner@fitforge.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

    $this->gym = Gym::first() ?? Gym::create([
        'name' => 'Metro Flex Alpha',
        'slug' => 'metro-flex-alpha',
        'status' => 'active',
        'owner_id' => $this->owner->id,
    ]);

    $this->owner->update(['gym_id' => $this->gym->id]);

    $this->manager = User::where('email', 'manager@fitforge.com')->first()
        ?? User::factory()->create([
            'email' => 'manager@fitforge.com',
            'role' => 'manager',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gym->id,
        ]);

    $this->trainer = User::where('email', 'trainer@fitforge.com')->first()
        ?? User::factory()->create([
            'email' => 'trainer@fitforge.com',
            'role' => 'trainer',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gym->id,
        ]);

    $this->member = User::where('email', 'member@fitforge.com')->first()
        ?? User::factory()->create([
            'email' => 'member@fitforge.com',
            'role' => 'member',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gym->id,
        ]);

    $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first()
        ?? User::factory()->create([
            'email' => 'superadmin@fitforge.com',
            'role' => 'super_admin',
            'status' => 'active',
            'gym_id' => null,
        ]);

    // Ensure pivot entries exist
    foreach ([$this->owner, $this->manager, $this->trainer, $this->member] as $user) {
        DB::table('gym_user')->updateOrInsert(
            ['gym_id' => $this->gym->id, 'user_id' => $user->id],
            ['role' => $user->role, 'status' => 'approved', 'updated_at' => now()]
        );
    }
});

test('gym owner can access dedicated exercise library tab with all exercises', function () {
    $response = $this->actingAs($this->owner)->get('/workspace/owner?tab=exercises');
    $response->assertStatus(200);

    $response->assertInertia(fn ($page) => $page
        ->component('workspaces/owner')
        ->has('liveDatabase.exercises')
        ->where('activeRole', 'owner')
    );

    $exercisesCount = count($response->original->getData()['page']['props']['liveDatabase']['exercises'] ?? []);
    expect($exercisesCount)->toBeGreaterThanOrEqual(350);
});

test('facility manager can access dedicated exercise library tab with all exercises', function () {
    $response = $this->actingAs($this->manager)->get('/workspace/manager?tab=exercises');
    $response->assertStatus(200);

    $response->assertInertia(fn ($page) => $page
        ->component('workspaces/manager')
        ->has('liveDatabase.exercises')
        ->where('activeRole', 'manager')
    );

    $exercisesCount = count($response->original->getData()['page']['props']['liveDatabase']['exercises'] ?? []);
    expect($exercisesCount)->toBeGreaterThanOrEqual(350);
});

test('coach trainer can access dedicated exercise library tab with all exercises', function () {
    $response = $this->actingAs($this->trainer)->get('/workspace/trainer?tab=exercises');
    $response->assertStatus(200);

    $response->assertInertia(fn ($page) => $page
        ->component('workspaces/trainer')
        ->has('liveDatabase.exercises')
        ->where('activeRole', 'trainer')
    );

    $exercisesCount = count($response->original->getData()['page']['props']['liveDatabase']['exercises'] ?? []);
    expect($exercisesCount)->toBeGreaterThanOrEqual(350);
});

test('gym member athlete can access dedicated exercise library tab with all exercises', function () {
    $response = $this->actingAs($this->member)->get('/workspace/member?tab=exercises');
    $response->assertStatus(200);

    $response->assertInertia(fn ($page) => $page
        ->component('workspaces/member')
        ->has('liveDatabase.exercises')
        ->where('activeRole', 'member')
    );

    $exercisesCount = count($response->original->getData()['page']['props']['liveDatabase']['exercises'] ?? []);
    expect($exercisesCount)->toBeGreaterThanOrEqual(350);
});

test('super admin has master access to the central exercise library', function () {
    $response = $this->actingAs($this->superAdmin)->get('/super-admin/exercises');
    $response->assertStatus(200);

    $response->assertInertia(fn ($page) => $page
        ->component('super-admin/platform/exercises')
        ->has('exercises.data')
        ->has('stats')
        ->has('muscle_groups')
        ->has('equipment_list')
        ->has('categories')
    );

    $totalExercises = $response->original->getData()['page']['props']['stats']['total_exercises'] ?? 0;
    expect($totalExercises)->toBeGreaterThanOrEqual(350);
});
