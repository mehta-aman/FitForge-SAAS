<?php

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');
    $this->gym = Gym::where('slug', 'central')->first();
    $this->pkg = Package::where('gym_id', $this->gym->id)->first();
});

test('visitor can view public gym portal with packages and coaches', function () {
    $response = $this->get("/gym/{$this->gym->slug}");
    $response->assertStatus(200);
});

test('visitor can self-register as a member with full payment and pass is immediately active', function () {
    $response = $this->post("/gym/{$this->gym->slug}/join", [
        'name' => 'Jordan Cross',
        'email' => 'jordan@example.com',
        'password' => 'Test@123',
        'password_confirmation' => 'Test@123',
        'phone' => '+91 9991122334',
        'gender' => 'Male',
        'package_id' => $this->pkg->id,
        'initial_deposit' => $this->pkg->price,
        'payment_method' => 'UPI',
    ]);

    $response->assertRedirect('/dashboard');

    $user = User::where('email', 'jordan@example.com')->first();
    expect($user)->not->toBeNull();
    expect($user->gym_id)->toBe($this->gym->id);
    expect($user->role)->toBe('member');

    $booking = Booking::withoutTenant()->where('user_id', $user->id)->first();
    expect($booking)->not->toBeNull();
    expect($booking->status)->toBe('active');
    expect((float) $booking->paid_amount)->toBe((float) $this->pkg->price);
    expect((float) $booking->balance_due)->toBe(0.0);
});

test('visitor can self-register with partial deposit meeting Rule C policy and pass is active', function () {
    // Policy is 30% on Central Club: 30% of price
    $reqDeposit = round((float) $this->pkg->price * 0.30, 2);

    $response = $this->post("/gym/{$this->gym->slug}/join", [
        'name' => 'Elena Rostova',
        'email' => 'elena.rostova@example.com',
        'password' => 'Test@123',
        'password_confirmation' => 'Test@123',
        'package_id' => $this->pkg->id,
        'initial_deposit' => $reqDeposit,
        'payment_method' => 'Card',
    ]);

    $response->assertRedirect('/dashboard');

    $user = User::where('email', 'elena.rostova@example.com')->first();
    $booking = Booking::withoutTenant()->where('user_id', $user->id)->first();

    expect($booking->status)->toBe('active');
    expect((float) $booking->paid_amount)->toBe($reqDeposit);
    expect((float) $booking->balance_due)->toBe(round((float) $this->pkg->price - $reqDeposit, 2));
});

test('visitor self-registering with deposit below Rule C policy is created with pending pass', function () {
    // Deposit less than 30%
    $underDeposit = 100.0;

    $response = $this->post("/gym/{$this->gym->slug}/join", [
        'name' => 'Kunal Roy',
        'email' => 'kunal.roy@example.com',
        'password' => 'Test@123',
        'password_confirmation' => 'Test@123',
        'package_id' => $this->pkg->id,
        'initial_deposit' => $underDeposit,
        'payment_method' => 'Cash',
    ]);

    $response->assertRedirect('/dashboard');

    $user = User::where('email', 'kunal.roy@example.com')->first();
    $booking = Booking::withoutTenant()->where('user_id', $user->id)->first();

    expect($booking->status)->toBe('pending');
    expect((float) $booking->paid_amount)->toBe($underDeposit);
});

test('duplicate email during self-registration is rejected', function () {
    $existing = User::first();

    $response = $this->post("/gym/{$this->gym->slug}/join", [
        'name' => 'Duplicate User',
        'email' => $existing->email,
        'password' => 'Test@123',
        'password_confirmation' => 'Test@123',
        'package_id' => $this->pkg->id,
        'initial_deposit' => 500,
        'payment_method' => 'Cash',
    ]);

    $response->assertSessionHasErrors(['email']);
});

test('invalid gym slug returns 404', function () {
    $response = $this->get('/gym/non-existent-gym-slug');
    $response->assertStatus(404);
});

test('public gym portal shares primary logo, secondary logo, and favicon urls', function () {
    $this->gym->update([
        'logo_url' => '/storage/gyms/test/logo.png',
        'secondary_logo_url' => '/storage/gyms/test/secondary.png',
        'favicon_url' => '/storage/gyms/test/favicon.ico',
    ]);

    $response = $this->get("/gym/{$this->gym->slug}");
    $response->assertStatus(200);
    $response->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
        ->component('gym/portal')
        ->where('gym.logo_url', '/storage/gyms/test/logo.png')
        ->where('gym.secondary_logo_url', '/storage/gyms/test/secondary.png')
        ->where('gym.favicon_url', '/storage/gyms/test/favicon.ico')
    );
});
