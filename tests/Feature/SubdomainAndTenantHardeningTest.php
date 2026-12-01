<?php

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\Measurement;
use App\Models\Package;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');

    $this->gymA = Gym::where('slug', 'central')->first();
    $this->ownerA = User::where('email', 'admin@gmail.com')->first();
    $this->memberA = User::where('email', 'member@fitforge.com')->first();

    // Tenant B (Olympus Strength Club)
    $this->ownerB = User::factory()->create([
        'name' => 'Zeus Owner',
        'email' => 'zeus@olympus.test',
        'role' => 'owner',
        'status' => 'active',
    ]);

    $this->gymB = Gym::create([
        'name' => 'Olympus Strength Club',
        'slug' => 'olympus',
        'owner_id' => $this->ownerB->id,
        'brand_color' => '#10b981',
        'currency_symbol' => '€',
        'status' => 'active',
        'custom_domain' => 'olympus-strength.test',
    ]);

    $this->ownerB->update(['gym_id' => $this->gymB->id]);
    $this->ownerB->gyms()->attach($this->gymB->id);

    $this->memberB = User::factory()->create([
        'name' => 'Ares Athlete',
        'email' => 'ares@olympus.test',
        'role' => 'member',
        'gym_id' => $this->gymB->id,
        'status' => 'active',
    ]);
    $this->memberB->gyms()->attach($this->gymB->id);

    $this->packageB = Package::create([
        'gym_id' => $this->gymB->id,
        'package_name' => 'Olympus Elite',
        'price' => 299,
        'duration_days' => 60,
        'status' => 'active',
    ]);

    $this->context = app(TenantContext::class);
    $this->context->reset();
});

test('visiting apex root domain renders saas welcome screen for gym owners with saas plans', function () {
    $response = $this->get('http://fitforge.test/');
    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('welcome')
        ->has('saasPlans', 3)
        ->where('saasPlans.0.name', 'Starter Club')
        ->where('saasPlans.1.name', 'Pro Athletic Club')
        ->where('saasPlans.2.name', 'Enterprise Network')
    );
});

test('visiting apex root domain while authenticated as gym owner still renders saas welcome screen', function () {
    $response = $this->actingAs($this->ownerA)->get('http://fitforge.test/');
    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('welcome')
        ->has('saasPlans', 3)
    );
});

test('visiting tenant subdomain renders gym member portal with membership packages', function () {
    $response = $this->get('http://central.localhost/');
    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('gym/portal')
        ->where('gym.slug', 'central')
        ->where('gym.name', 'FitForge Central Club')
        ->has('packages')
    );
});

test('visiting tenant custom domain renders gym member portal', function () {
    $response = $this->get('http://olympus-strength.test/');
    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('gym/portal')
        ->where('gym.slug', 'olympus')
        ->where('gym.name', 'Olympus Strength Club')
        ->has('packages', 1)
        ->where('packages.0.name', 'Olympus Elite')
    );
});

test('member self-registration via subdomain POST /join succeeds and assigns correct tenant', function () {
    $response = $this->post('http://olympus.fitforge.test/join', [
        'name' => 'Achilles Runner',
        'email' => 'achilles@olympus.test',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'package_id' => $this->packageB->id,
        'initial_deposit' => 299,
        'payment_method' => 'Card',
    ]);

    $response->assertRedirect('/dashboard');

    $newMember = User::where('email', 'achilles@olympus.test')->first();
    expect($newMember)->not->toBeNull();
    expect($newMember->gym_id)->toBe($this->gymB->id);
    expect($newMember->bookings()->where('gym_id', $this->gymB->id)->count())->toBe(1);
});

test('measurement model is strictly isolated by tenant scope', function () {
    $m1 = Measurement::create([
        'gym_id' => $this->gymA->id,
        'user_id' => $this->memberA->id,
        'recorded_by_user_id' => $this->ownerA->id,
        'weight_kg' => 75.0,
        'recorded_date' => now()->toDateString(),
    ]);

    $m2 = Measurement::create([
        'gym_id' => $this->gymB->id,
        'user_id' => $this->memberB->id,
        'recorded_by_user_id' => $this->ownerB->id,
        'weight_kg' => 88.0,
        'recorded_date' => now()->toDateString(),
    ]);

    // Active Tenant A context
    $this->context->setTenant($this->gymA);
    $scopedMeasurementsA = Measurement::all();
    expect($scopedMeasurementsA->pluck('id'))->toContain($m1->id);
    expect($scopedMeasurementsA->pluck('id'))->not->toContain($m2->id);

    // Active Tenant B context
    $this->context->setTenant($this->gymB);
    $scopedMeasurementsB = Measurement::all();
    expect($scopedMeasurementsB->pluck('id'))->toContain($m2->id);
    expect($scopedMeasurementsB->pluck('id'))->not->toContain($m1->id);
});

test('cross-tenant measurement deletion is forbidden', function () {
    $measurementB = Measurement::create([
        'gym_id' => $this->gymB->id,
        'user_id' => $this->memberB->id,
        'recorded_by_user_id' => $this->ownerB->id,
        'weight_kg' => 90.0,
        'recorded_date' => now()->toDateString(),
    ]);

    // Owner A attempts to delete Gym B's measurement
    $response = $this->actingAs($this->ownerA)->delete("/api/measurements/{$measurementB->id}");
    $response->assertStatus(403);

    expect(Measurement::withoutTenant()->find($measurementB->id))->not->toBeNull();
});

test('custom exercises are strictly isolated per gym while global exercises remain shared', function () {
    // 1. Create a global exercise (gym_id is null)
    $globalExercise = Exercise::create([
        'gym_id' => null,
        'name' => 'Standard Push Up',
        'category' => 'Chest',
        'muscle_group' => 'Pectorals',
    ]);

    // 2. Create a custom exercise for Gym B
    $olympusExercise = Exercise::create([
        'gym_id' => $this->gymB->id,
        'name' => 'Olympus Spartan Deadlift',
        'category' => 'Back',
        'muscle_group' => 'Posterior Chain',
    ]);

    // Request dashboard as Owner A
    $responseA = $this->actingAs($this->ownerA)->get('/dashboard');
    $responseA->assertStatus(200);
    $responseA->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        // Global exercise is visible
        ->where('liveDatabase.exercises', fn ($exercises) => collect($exercises)->contains('name', 'Standard Push Up'))
        // Gym B custom exercise is NOT visible to Gym A
        ->where('liveDatabase.exercises', fn ($exercises) => !collect($exercises)->contains('name', 'Olympus Spartan Deadlift'))
        ->etc()
    );

    // Request dashboard as Owner B
    $responseB = $this->actingAs($this->ownerB)->get('/dashboard');
    $responseB->assertStatus(200);
    $responseB->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        // Both global and Gym B's custom exercise are visible
        ->where('liveDatabase.exercises', fn ($exercises) => collect($exercises)->contains('name', 'Standard Push Up'))
        ->where('liveDatabase.exercises', fn ($exercises) => collect($exercises)->contains('name', 'Olympus Spartan Deadlift'))
        ->etc()
    );
});
