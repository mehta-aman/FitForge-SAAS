<?php

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');
    $this->gym = Gym::where('slug', 'fitforge-central')->first() ?? Gym::first();
});

test('root domain GET / renders B2B SaaS platform landing page with software tiers and no gym passes', function () {
    $response = $this->get('/');

    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('welcome')
        ->has('saasPlans', 3)
        ->where('saasPlans.0.id', 'starter')
        ->where('saasPlans.1.id', 'pro')
        ->where('saasPlans.2.id', 'enterprise')
        ->missing('packages') // Zero gym member floor passes on SaaS platform
    );
});

test('tenant direct route GET /gym/{slug} renders B2C gym portal with gym packages and amenities', function () {
    $response = $this->get("/gym/{$this->gym->slug}");

    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('gym/portal')
        ->has('gym')
        ->where('gym.slug', $this->gym->slug)
        ->has('packages')
        ->has('trainers')
        ->has('amenities')
        ->has('facilityHours')
        ->missing('saasPlans') // Zero SaaS software subscription tiers on member portal
    );
});

test('visiting root / via tenant subdomain {slug}.localhost dispatches automatically to tenant gym portal', function () {
    $response = $this->get("http://{$this->gym->slug}.localhost/");

    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('gym/portal')
        ->where('gym.slug', $this->gym->slug)
        ->missing('saasPlans')
    );
});

test('visiting root / with X-Tenant-Slug header dispatches automatically to tenant gym portal', function () {
    $response = $this->withHeaders([
        'X-Tenant-Slug' => $this->gym->slug,
    ])->get('/');

    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('gym/portal')
        ->where('gym.slug', $this->gym->slug)
        ->missing('saasPlans')
    );
});

test('prospective athlete can submit trial day pass inquiry at /gym/{slug}/request-access', function () {
    $response = $this->post("/gym/{$this->gym->slug}/request-access", [
        'name' => 'John Gymgoer',
        'email' => 'john.gymgoer@example.com',
        'phone' => '+91 98765 43210',
        'preferred_time' => 'Evening (6:00 PM - 8:00 PM)',
        'fitness_goal' => 'Hypertrophy & Strength Conditioning',
    ]);

    $response->assertSessionHasNoErrors();
    $response->assertRedirect();
    $response->assertSessionHas('status');
});

test('prospective athlete can self-enroll via /gym/{slug}/join and meeting Rule C activates pass', function () {
    $package = Package::withoutTenant()->where('gym_id', $this->gym->id)->first();
    expect($package)->not->toBeNull();

    // Set Rule C requirement (e.g. 50% min initial payment)
    $this->gym->update([
        'min_initial_payment_type' => 'percentage',
        'min_initial_payment_val' => 50,
    ]);

    $initialPayment = (float) $package->price; // 100% payment >= 50%

    $response = $this->post("/gym/{$this->gym->slug}/join", [
        'name' => 'Aarav Patel',
        'email' => 'aarav.patel@fitforge-athlete.com',
        'password' => 'AthletePass@2026',
        'password_confirmation' => 'AthletePass@2026',
        'phone' => '+91 99887 76655',
        'gender' => 'male',
        'birthdate' => '1998-05-20',
        'package_id' => $package->id,
        'initial_deposit' => $initialPayment,
        'payment_method' => 'UPI',
    ]);

    $response->assertRedirect(route('dashboard'));

    $user = User::where('email', 'aarav.patel@fitforge-athlete.com')->first();
    expect($user)->not->toBeNull();
    expect($user->gym_id)->toBe($this->gym->id);
    expect($user->approval_status)->toBe('approved');
    expect($user->hasRole('member'))->toBeTrue();

    $booking = Booking::withoutTenant()->where('user_id', $user->id)->first();
    expect($booking)->not->toBeNull();
    expect($booking->status)->toBe('active');
    expect((float) $booking->paid_amount)->toBe($initialPayment);
    expect((float) $booking->balance_due)->toBe(0.0);
});

test('prospective athlete self-enrolling below Rule C threshold has pending pass until dues cleared', function () {
    $package = Package::withoutTenant()->where('gym_id', $this->gym->id)->first();
    expect($package)->not->toBeNull();

    // Set Rule C requirement: 50% min deposit required
    $this->gym->update([
        'min_initial_payment_type' => 'percentage',
        'min_initial_payment_val' => 50,
    ]);

    $halfPrice = (float) $package->price * 0.25; // 25% < 50% threshold

    $response = $this->post("/gym/{$this->gym->slug}/join", [
        'name' => 'Karan Singh',
        'email' => 'karan.singh@fitforge-athlete.com',
        'password' => 'AthletePass@2026',
        'password_confirmation' => 'AthletePass@2026',
        'phone' => '+91 91234 56789',
        'gender' => 'male',
        'birthdate' => '1995-11-15',
        'package_id' => $package->id,
        'initial_deposit' => $halfPrice,
        'payment_method' => 'Cash',
    ]);

    $response->assertRedirect(route('dashboard'));

    $user = User::where('email', 'karan.singh@fitforge-athlete.com')->first();
    expect($user)->not->toBeNull();

    $booking = Booking::withoutTenant()->where('user_id', $user->id)->first();
    expect($booking)->not->toBeNull();
    expect($booking->status)->toBe('pending');
    expect((float) $booking->paid_amount)->toBe($halfPrice);
    expect((float) $booking->balance_due)->toBeGreaterThan(0.0);
});
