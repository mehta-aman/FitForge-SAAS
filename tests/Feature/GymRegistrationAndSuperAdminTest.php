<?php

use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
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

test('prospective gym owner can upload facility logo and color palette during registration', function () {
    Storage::fake('public');

    $logo = UploadedFile::fake()->image('brand-logo.png', 256, 256);

    $response = $this->post('/register-gym', [
        'name' => 'Apex Brand Studio',
        'slug' => 'apex-brand-studio',
        'currency_symbol' => '₹',
        'owner_name' => 'Riya Kapoor',
        'owner_email' => 'riya@apexbrand.test',
        'password' => 'Test@1234',
        'password_confirmation' => 'Test@1234',
        'brand_color' => '#0EA5E9',
        'secondary_color' => '#0F172A',
        'logo' => $logo,
    ]);

    $response->assertRedirect('/register-gym/confirmation?slug=apex-brand-studio');

    $gym = Gym::where('slug', 'apex-brand-studio')->first();
    expect($gym)->not->toBeNull();
    expect($gym->brand_color)->toBe('#0EA5E9');
    expect($gym->logo_url)->toStartWith('/storage/gyms/'.$gym->id.'/branding/logo_');
    expect($gym->settings['brand_palette'] ?? null)->toBe([
        'primary' => '#0EA5E9',
        'secondary' => '#0F172A',
    ]);

    $storedPath = ltrim(str_replace('/storage/', '', (string) $gym->logo_url), '/');
    Storage::disk('public')->assertExists($storedPath);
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

test('slug availability check validates available, taken, reserved, and invalid slugs', function () {
    // 1. Available slug
    $res = $this->getJson('/api/gyms/check-slug?slug=iron-haven');
    $res->assertOk()
        ->assertJson(['available' => true, 'slug' => 'iron-haven']);

    // 2. Taken slug (already registered)
    $res = $this->getJson('/api/gyms/check-slug?slug=central');
    $res->assertOk()
        ->assertJson(['available' => false, 'slug' => 'central']);

    // 3. Reserved platform keyword
    $res = $this->getJson('/api/gyms/check-slug?slug=admin');
    $res->assertOk()
        ->assertJson(['available' => false, 'slug' => 'admin']);

    // 4. Invalid format
    $res = $this->getJson('/api/gyms/check-slug?slug=bad_slug!');
    $res->assertOk()
        ->assertJson(['available' => false]);
});

test('approving gym provisions turnkey packages, workouts, and rotating qr token', function () {
    $owner = User::factory()->create([
        'name' => 'Nexus Owner',
        'email' => 'nexus.owner@test.com',
        'role' => 'owner',
        'approval_status' => 'pending',
    ]);

    $gym = Gym::create([
        'name' => 'Nexus Strength Lab',
        'slug' => 'nexus-lab',
        'owner_id' => $owner->id,
        'status' => 'pending',
        'currency_symbol' => '₹',
    ]);

    $res = $this->actingAs($this->superAdmin)->post("/api/super-admin/gyms/{$gym->id}/approve");
    $res->assertSessionHas('status');

    $gym->refresh();
    expect($gym->status)->toBe('active');
    expect($gym->qr_token)->not->toBeEmpty();

    // Check packages seeded for new tenant
    $packages = Package::withoutTenant()->where('gym_id', $gym->id)->get();
    expect($packages->count())->toBeGreaterThanOrEqual(3);
    expect($packages->pluck('package_name'))->toContain('Basic Monthly Floor Pass', 'Quarterly Transformation Pass', 'Elite Annual VIP Membership');
});

test('super admin can switch tenant context on dashboard via audited support session', function () {
    $altGym = Gym::create([
        'name' => 'Secondary Arena',
        'slug' => 'secondary-arena',
        'owner_id' => $this->superAdmin->id,
        'status' => 'active',
    ]);

    $this->superAdmin->grantSuperAdminImpersonatePermission();
    $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$altGym->id}/impersonate", [
        'reason' => 'Auditing secondary arena operational status',
    ]);

    $res = $this->actingAs($this->superAdmin)->get('/dashboard');
    $res->assertOk();
    $res->assertInertia(fn (AssertableInertia $page) => $page
        ->where('liveDatabase.gym.id', $altGym->id)
        ->where('liveDatabase.gym.name', 'Secondary Arena')
    );
});
