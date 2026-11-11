<?php

use App\Models\Gym;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');
    $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first();
    $this->member = User::where('email', 'member@fitforge.com')->first();
});

test('prospective gym owner can view registration wizard at /register-gym', function () {
    $response = $this->get('/register-gym');
    $response->assertStatus(200);
});

test('prospective gym owner can submit gym application and receives pending status', function () {
    $response = $this->post('/register-gym', [
        'name' => 'Titan Iron Fitness',
        'slug' => 'titan-iron',
        'currency_symbol' => '$',
        'gym_phone' => '+1 555-0199',
        'gym_email' => 'contact@titaniron.com',
        'address' => '400 Muscle Beach Blvd, Venice, CA',
        'owner_name' => 'Marcus Vance',
        'owner_email' => 'marcus@titaniron.com',
        'password' => 'Test@123',
        'password_confirmation' => 'Test@123',
        'owner_phone' => '+1 555-0122',
        'brand_color' => '#f59e0b',
        'min_initial_payment_type' => 'percentage',
        'min_initial_payment_val' => 40,
    ]);

    $response->assertRedirect('/register-gym/confirmation?slug=titan-iron');

    $gym = Gym::where('slug', 'titan-iron')->first();
    expect($gym)->not->toBeNull();
    expect($gym->status)->toBe('pending');
    expect($gym->currency_symbol)->toBe('$');
    expect((float) $gym->min_initial_payment_val)->toBe(40.0);
    expect($gym->owner)->not->toBeNull();
    expect($gym->owner->approval_status)->toBe('pending');
    expect($gym->owner->role)->toBe('owner');
});

test('duplicate slug or email is rejected during gym registration', function () {
    // Attempt to register with existing slug 'central'
    $response = $this->post('/register-gym', [
        'name' => 'Another Central',
        'slug' => 'central',
        'currency_symbol' => '₹',
        'owner_name' => 'John Doe',
        'owner_email' => 'unique.owner@example.com',
        'password' => 'Test@123',
        'password_confirmation' => 'Test@123',
    ]);

    $response->assertSessionHasErrors(['slug']);
});

test('non super admin is denied access to /super-admin/gyms with 403 forbidden', function () {
    $response = $this->actingAs($this->member)->get('/super-admin/gyms');
    $response->assertStatus(403);
});

test('super admin can view pending gyms queue at /super-admin/gyms', function () {
    // Create a pending gym
    $owner = User::factory()->create(['role' => 'owner', 'approval_status' => 'pending']);
    Gym::create([
        'name' => 'Pending Alpha Club',
        'slug' => 'alpha-club',
        'owner_id' => $owner->id,
        'status' => 'pending',
    ]);

    $response = $this->actingAs($this->superAdmin)->get('/super-admin/gyms');
    $response->assertStatus(200);
});

test('super admin can approve pending gym which provisions tenant and seeds spatie roles', function () {
    $owner = User::factory()->create([
        'name' => 'Apex Owner',
        'email' => 'owner@apex.test',
        'role' => 'owner',
        'approval_status' => 'pending',
    ]);

    $gym = Gym::create([
        'name' => 'Apex Athletic',
        'slug' => 'apex',
        'owner_id' => $owner->id,
        'status' => 'pending',
    ]);

    $response = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$gym->id}/approve");
    $response->assertSessionHas('status');

    $gym->refresh();
    $owner->refresh();

    expect($gym->status)->toBe('active');
    expect($owner->approval_status)->toBe('approved');

    // Spatie role gym_owner must exist for team $gym->id
    setPermissionsTeamId($gym->id);
    $role = Role::where('team_id', $gym->id)->where('name', 'gym_owner')->first();
    expect($role)->not->toBeNull();
    expect($owner->hasRole('gym_owner'))->toBeTrue();
});

test('super admin can reject gym application with reason', function () {
    $owner = User::factory()->create(['role' => 'owner', 'approval_status' => 'pending']);
    $gym = Gym::create([
        'name' => 'Fake Gym',
        'slug' => 'fake-gym',
        'owner_id' => $owner->id,
        'status' => 'pending',
    ]);

    $response = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$gym->id}/reject", [
        'reason' => 'Invalid facility credentials',
    ]);

    $response->assertSessionHas('status');

    $gym->refresh();
    $owner->refresh();

    expect($gym->status)->toBe('suspended');
    expect($owner->approval_status)->toBe('rejected');
});
