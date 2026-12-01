<?php

use App\Models\Gym;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');
    app(TenantContext::class)->reset();

    // Set app['env'] away from 'testing' so PreventRequestForgery::runningUnitTests() returns false
    // and genuinely executes CSRF token validation against incoming requests.
    $this->app['env'] = 'production';

    $this->owner = User::create([
        'name' => 'Facility Owner',
        'email' => 'owner_' . uniqid() . '@fitforge.test',
        'password' => bcrypt('password'),
        'role' => 'owner',
        'status' => 'active',
        'email_verified_at' => now(),
    ]);

    $this->gym = Gym::create([
        'owner_id' => $this->owner->id,
        'name' => 'Iron Fortress Gym',
        'slug' => 'iron-fortress-' . uniqid(),
        'status' => 'active',
    ]);
});

afterEach(function () {
    $this->app['env'] = 'testing';
});

test('session-authenticated member mutation endpoint rejects POST missing CSRF token with HTTP 419', function () {
    // Explicitly enforce middleware in test environment to exercise ValidateCsrfTokens
    $response = $this->withMiddleware()
        ->actingAs($this->owner)
        ->post(route('api.members.store'), [
            'name' => 'Attacker Member',
            'email' => 'attacker@test.com',
            'phone' => '+91 99999 88888',
        ]);

    $response->assertStatus(419);
});

test('session-authenticated package mutation endpoint rejects POST missing CSRF token with HTTP 419', function () {
    $response = $this->withMiddleware()
        ->actingAs($this->owner)
        ->post(route('api.packages.store'), [
            'package_name' => 'Exploit Tier',
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 100,
        ]);

    $response->assertStatus(419);
});

test('session-authenticated payment mutation endpoint rejects POST missing CSRF token with HTTP 419', function () {
    $response = $this->withMiddleware()
        ->actingAs($this->owner)
        ->post(route('api.payments.store'), [
            'booking_id' => 1,
            'amount' => 500,
            'payment_method' => 'Cash',
        ]);

    $response->assertStatus(419);
});

test('session-authenticated refund action endpoint rejects POST missing CSRF token with HTTP 419', function () {
    $response = $this->withMiddleware()
        ->actingAs($this->owner)
        ->post(route('api.refunds.action'), [
            'refund_id' => 1,
            'action' => 'approve',
        ]);

    $response->assertStatus(419);
});

test('session-authenticated membership freeze endpoint rejects POST missing CSRF token with HTTP 419', function () {
    $response = $this->withMiddleware()
        ->actingAs($this->owner)
        ->post(route('api.memberships.freeze'), [
            'booking_id' => 1,
            'freeze_days' => 7,
        ]);

    $response->assertStatus(419);
});

test('facility settings update endpoint rejects POST missing CSRF token with HTTP 419', function () {
    $response = $this->withMiddleware()
        ->actingAs($this->owner)
        ->post(route('api.settings.gym.update'), [
            'name' => 'Hacked Facility Name',
        ]);

    $response->assertStatus(419);
});

test('reception kiosk check-in endpoint rejects POST missing CSRF token with HTTP 419', function () {
    $response = $this->withMiddleware()
        ->post(route('api.checkin'), [
            'member_code' => 'MEM-12345',
            'method' => 'kiosk',
        ]);

    $response->assertStatus(419);
});

test('reception kiosk check-out endpoint rejects POST missing CSRF token with HTTP 419', function () {
    $response = $this->withMiddleware()
        ->post(route('api.checkout'), [
            'member_code' => 'MEM-12345',
        ]);

    $response->assertStatus(419);
});

test('mutation request with invalid or mismatched CSRF token is rejected with HTTP 419', function () {
    $validSessionToken = 'actual-session-token-12345';
    $tamperedHeaderToken = 'forged-attacker-token-99999';

    $response = $this->withMiddleware()
        ->withSession(['_token' => $validSessionToken])
        ->withHeader('X-CSRF-TOKEN', $tamperedHeaderToken)
        ->actingAs($this->owner)
        ->post(route('api.members.store'), [
            'name' => 'Unauthorized Member',
        ]);

    $response->assertStatus(419);
});

test('mutation request with matching valid CSRF token passes CSRF middleware validation', function () {
    $token = 'valid-verified-csrf-token-abcdef123456';

    $response = $this->withMiddleware()
        ->withSession(['_token' => $token])
        ->withHeader('X-CSRF-TOKEN', $token)
        ->actingAs($this->owner)
        ->post(route('api.packages.store'), [
            'package_name' => 'Valid Gold Tier',
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 2500,
        ]);

    // Request was accepted by CSRF middleware (HTTP 302 redirect or 200, strictly NOT 419)
    expect($response->status())->not->toBe(419)
        ->and(in_array($response->status(), [200, 302], true))->toBeTrue();
});

test('reception kiosk check-in with matching valid CSRF token passes CSRF middleware validation', function () {
    $token = 'kiosk-valid-token-789xyz';

    $response = $this->withMiddleware()
        ->withSession(['_token' => $token])
        ->withHeader('X-CSRF-TOKEN', $token)
        ->post(route('api.checkin'), [
            'member_code' => 'NON-EXISTENT-CODE',
            'method' => 'kiosk',
        ]);

    // CSRF passed; response proceeds to controller (returns 404 for non-existent member, strictly NOT 419)
    expect($response->status())->toBe(404)
        ->and($response->status())->not->toBe(419);
});

test('no wildcard CSRF exemptions exist for unverified api or webhook paths', function () {
    // Register a route under api/ to verify that the former wildcard api/* exemption is completely gone
    \Illuminate\Support\Facades\Route::post('/api/external-probe', fn () => response('OK'))
        ->middleware('web');

    $response = $this->withMiddleware()
        ->post('/api/external-probe', ['data' => 'test']);

    // With blanket exemption removed and empty exception list, CSRF validation executes and returns 419
    $response->assertStatus(419);
});
