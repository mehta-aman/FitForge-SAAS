<?php

use App\Models\Exercise;
use App\Models\Gym;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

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

test('master catalog includes exact free-exercise-db start and end photos alongside pilates, yoga, and cardio', function () {
    expect(Exercise::where('category', 'Pilates')->count())->toBeGreaterThanOrEqual(15);
    expect(Exercise::where('category', 'Yoga & Mobility')->count())->toBeGreaterThanOrEqual(20);
    expect(Exercise::where('category', 'Cardio & Conditioning')->count())->toBeGreaterThanOrEqual(15);

    $bench = Exercise::where('name', 'Barbell Bench Press - Medium Grip')->first();
    expect($bench)->not->toBeNull();
    expect($bench->thumbnail_url)->toBe('/images/exercises/fedb/Barbell_Bench_Press_-_Medium_Grip/0.jpg');
    expect(file_exists(public_path('images/exercises/fedb/Barbell_Bench_Press_-_Medium_Grip/0.jpg')))->toBeTrue();
    expect(file_exists(public_path('images/exercises/fedb/Barbell_Bench_Press_-_Medium_Grip/1.jpg')))->toBeTrue();

    $childPose = Exercise::where('name', "Child's Pose (Balasana)")->first();
    expect($childPose)->not->toBeNull();
    expect($childPose->thumbnail_url)->toBe('/images/exercises/fedb/Childs_Pose/0.jpg');

    $pilates = Exercise::where('name', 'Pilates Teaser (Full V-Sit)')->first();
    expect($pilates)->not->toBeNull();
    expect($pilates->thumbnail_url)->toBeNull();
    expect($pilates->instructions)->not->toBeEmpty();
});

test('super admin can upload demonstration model images when creating and updating master exercises', function () {
    Storage::fake('public');

    $upload = UploadedFile::fake()->image('kettlebell-demo.png', 480, 270);

    $storeResponse = $this->actingAs($this->superAdmin)->post('/super-admin/exercises', [
        'name' => 'Single-Arm Kettlebell Clean',
        'category' => 'Functional & HIIT',
        'muscle_group' => 'Full Body',
        'equipment' => 'Kettlebell',
        'difficulty_level' => 'intermediate',
        'movement_pattern' => 'Ballistic Hip Hinge',
        'instructions' => 'Hinge back and pull the kettlebell smoothly into the rack position.',
        'thumbnail' => $upload,
        'status' => 'published',
    ]);

    $storeResponse->assertRedirect('/super-admin/exercises');

    $exercise = Exercise::where('name', 'Single-Arm Kettlebell Clean')->first();
    expect($exercise)->not->toBeNull();
    expect($exercise->thumbnail_url)->toStartWith('/storage/exercises/thumbnails/');

    $storedPath = ltrim(str_replace('/storage/', '', (string) $exercise->thumbnail_url), '/');
    Storage::disk('public')->assertExists($storedPath);

    $replacement = UploadedFile::fake()->image('kettlebell-demo-v2.png', 480, 270);
    $updateResponse = $this->actingAs($this->superAdmin)->post("/super-admin/exercises/{$exercise->id}", [
        '_method' => 'put',
        'name' => 'Single-Arm Kettlebell Clean',
        'category' => 'Functional & HIIT',
        'muscle_group' => 'Full Body',
        'equipment' => 'Kettlebell',
        'difficulty_level' => 'advanced',
        'thumbnail' => $replacement,
        'status' => 'published',
    ]);

    $updateResponse->assertRedirect('/super-admin/exercises');
    $exercise->refresh();
    expect($exercise->difficulty_level)->toBe('advanced');
    $newPath = ltrim(str_replace('/storage/', '', (string) $exercise->thumbnail_url), '/');
    expect($newPath)->not->toBe($storedPath);
    Storage::disk('public')->assertExists($newPath);
});
