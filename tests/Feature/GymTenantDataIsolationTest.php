<?php

use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');

    // Tenant A (Central Club)
    $this->gymA = Gym::where('slug', 'central')->first();
    $this->ownerA = User::where('email', 'admin@gmail.com')->first();
    $this->memberA = User::where('email', 'member@fitforge.com')->first();
    $this->packageA = Package::where('gym_id', $this->gymA->id)->first();
    $this->bookingA = Booking::where('gym_id', $this->gymA->id)->first();

    // Tenant B (Olympus Strength Club)
    $this->ownerB = User::factory()->create([
        'name' => 'Zeus Olympus',
        'email' => 'zeus@olympusgym.com',
        'role' => 'owner',
        'status' => 'active',
    ]);

    $this->gymB = Gym::create([
        'name' => 'Olympus Strength Club',
        'slug' => 'olympus',
        'owner_id' => $this->ownerB->id,
        'brand_color' => '#10b981',
        'currency_symbol' => '€',
        'min_initial_payment_type' => 'percentage',
        'min_initial_payment_val' => 50.0,
        'address' => '77 Athens Way, Sparta',
        'phone' => '+30 210 1234567',
        'email' => 'contact@olympusgym.com',
        'status' => 'active',
    ]);

    $this->ownerB->update(['gym_id' => $this->gymB->id]);
    $this->ownerB->gyms()->attach($this->gymB->id);

    // Member B belonging exclusively to Tenant B
    $this->memberB = User::factory()->create([
        'name' => 'Hercules Gymnast',
        'email' => 'hercules@olympusgym.com',
        'role' => 'member',
        'gym_id' => $this->gymB->id,
        'status' => 'active',
    ]);
    $this->memberB->gyms()->attach($this->gymB->id);

    $this->profileB = MemberProfile::create([
        'user_id' => $this->memberB->id,
        'gym_id' => $this->gymB->id,
        'member_code' => 'OLY-001',
        'qr_checkin_token' => 'OLY-QR-HERCULES',
        'height' => '190 cm',
        'weight' => '95 kg',
    ]);

    // Package Tier B belonging exclusively to Tenant B
    $this->packageB = Package::create([
        'gym_id' => $this->gymB->id,
        'package_name' => 'Olympian Gold',
        'package_type' => 'VIP',
        'price' => 500.00,
        'duration_days' => 180,
        'status' => 'active',
    ]);

    // Booking B & Payment B
    $this->bookingB = Booking::create([
        'gym_id' => $this->gymB->id,
        'user_id' => $this->memberB->id,
        'package_id' => $this->packageB->id,
        'booking_number' => 'OLY-BKG-001',
        'start_date' => now()->toDateString(),
        'expire_date' => now()->addDays(180)->toDateString(),
        'total_amount' => 500.00,
        'paid_amount' => 250.00,
        'balance_due' => 250.00,
        'status' => 'active',
        'payment_status' => 'partial',
    ]);

    $this->paymentB = Payment::create([
        'gym_id' => $this->gymB->id,
        'booking_id' => $this->bookingB->id,
        'user_id' => $this->memberB->id,
        'amount' => 250.00,
        'payment_date' => now(),
        'payment_method' => 'Card',
        'receipt_no' => 'OLY-REC-001',
    ]);

    $this->refundB = \App\Models\RefundRequest::create([
        'gym_id' => $this->gymB->id,
        'booking_id' => $this->bookingB->id,
        'user_id' => $this->memberB->id,
        'requested_amount' => 50.00,
        'refundable_balance' => 200.00,
        'reason' => 'Schedule adjustment',
        'requested_by_user_id' => $this->ownerB->id,
        'status' => 'approved',
    ]);
});

test('gym owner dashboard provides strictly isolated tenant data for their gym', function () {
    $response = $this->actingAs($this->ownerB)->get('/dashboard');
    $response->assertStatus(200);

    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('liveDatabase.gym.id', $this->gymB->id)
        ->where('liveDatabase.currencySymbol', '€')
        ->where('liveDatabase.counts.totalMembers', 1)
        ->where('liveDatabase.counts.revenueMTD', '€250.00')
        ->where('liveDatabase.counts.outstandingDues', '€250.00')
        ->where('liveDatabase.counts.authorizedRefunds', '€50.00')
        ->has('liveDatabase.members', 1)
        ->where('liveDatabase.members.0.id', $this->memberB->id)
        ->where('liveDatabase.members.0.name', 'Hercules Gymnast')
        ->has('liveDatabase.packages', 1)
        ->where('liveDatabase.packages.0.id', $this->packageB->id)
        ->where('liveDatabase.packages.0.package_name', 'Olympian Gold')
        ->has('liveDatabase.payments', 1)
        ->where('liveDatabase.payments.0.receiptNo', 'OLY-REC-001')
        ->etc()
    );
});

test('gym a owner dashboard does not leak gym b records', function () {
    $response = $this->actingAs($this->ownerA)->get('/dashboard');
    $response->assertStatus(200);

    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('liveDatabase.gym.id', $this->gymA->id)
        ->where('liveDatabase.currencySymbol', '₹')
        // Ensure no Gym B member exists in Gym A's member list
        ->where('liveDatabase.members', fn ($members) => !collect($members)->contains('email', 'hercules@olympusgym.com'))
        // Ensure no Gym B package exists in Gym A's package list
        ->where('liveDatabase.packages', fn ($packages) => !collect($packages)->contains('package_name', 'Olympian Gold'))
        // Ensure no Gym B payment exists in Gym A's payment list
        ->where('liveDatabase.payments', fn ($payments) => !collect($payments)->contains('receiptNo', 'OLY-REC-001'))
        ->etc()
    );
});

test('cross-tenant member profile update is strictly rejected with 403 forbidden', function () {
    $response = $this->actingAs($this->ownerB)->put("/api/members/{$this->memberA->id}", [
        'name' => 'Hacked Member Name',
        'phone' => '+1 000-0000',
    ]);

    $response->assertStatus(403);

    // Verify database was untouched
    $this->memberA->refresh();
    expect($this->memberA->name)->not->toBe('Hacked Member Name');
});

test('cross-tenant member deactivation is strictly rejected with 403 forbidden', function () {
    $response = $this->actingAs($this->ownerB)->delete("/api/members/{$this->memberA->id}");

    $response->assertStatus(403);

    // Verify member A remains active
    $this->memberA->refresh();
    expect($this->memberA->status)->toBe('active');
});

test('cross-tenant package update is strictly rejected with 403 forbidden', function () {
    $response = $this->actingAs($this->ownerB)->put("/api/packages/{$this->packageA->id}", [
        'package_name' => 'Subverted Tier',
        'price' => 1.0,
        'duration_days' => 999,
        'package_type' => 'Floor',
    ]);

    $response->assertStatus(403);

    $this->packageA->refresh();
    expect($this->packageA->package_name)->not->toBe('Subverted Tier');
});

test('cross-tenant package deactivation is strictly rejected with 403 forbidden', function () {
    $response = $this->actingAs($this->ownerB)->delete("/api/packages/{$this->packageA->id}");

    $response->assertStatus(403);

    $this->packageA->refresh();
    expect($this->packageA->status)->toBe('active');
});

test('cross-tenant payment recording is strictly rejected', function () {
    // Attempting to record payment against Gym A's booking
    $response = $this->actingAs($this->ownerB)->post('/api/finance/payments', [
        'booking_id' => $this->bookingA->id,
        'amount' => 100,
        'payment_method' => 'Cash',
    ]);

    // ModelNotFoundException converts to 404
    $response->assertStatus(404);
});

test('cross-tenant refund request is strictly rejected', function () {
    // Attempting to request refund for Gym A's booking
    $response = $this->actingAs($this->ownerB)->post('/api/finance/refunds', [
        'booking_id' => $this->bookingA->id,
        'requested_amount' => 50,
        'reason' => 'Cross-tenant illegal refund attempt',
    ]);

    $response->assertStatus(404);
});

test('owner can update their own gym facility settings without affecting other gyms', function () {
    $response = $this->actingAs($this->ownerB)->post('/api/settings/gym', [
        'name' => 'Olympus Elite Training Compound',
        'brand_color' => '#3b82f6',
        'currency_symbol' => '€',
        'phone' => '+30 210 9999999',
        'email' => 'elite@olympusgym.com',
        'address' => '100 Olympus Summit, Greece',
        'min_initial_payment_type' => 'percentage',
        'min_initial_payment_val' => 60,
        'custom_domain' => 'olympus-elite.com',
    ]);

    $response->assertRedirect();

    $this->gymB->refresh();
    expect($this->gymB->name)->toBe('Olympus Elite Training Compound');
    expect($this->gymB->brand_color)->toBe('#3b82f6');
    expect((float) $this->gymB->min_initial_payment_val)->toBe(60.0);
    expect($this->gymB->custom_domain)->toBe('olympus-elite.com');

    // Assert Gym A is completely unaffected
    $this->gymA->refresh();
    expect($this->gymA->name)->toBe('FitForge Central Club');
    expect($this->gymA->brand_color)->toBe('#6366f1');
    expect($this->gymA->currency_symbol)->toBe('₹');
    expect((float) $this->gymA->min_initial_payment_val)->toBe(30.0);
});

test('owner can export finance csv containing strictly their own gym transactions', function () {
    $response = $this->actingAs($this->ownerB)->get('/api/finance/export');

    $response->assertStatus(200);
    $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

    // Retrieve streamed content
    ob_start();
    $response->sendContent();
    $csvContent = ob_get_clean();

    // Verify Gym B transaction is present
    expect($csvContent)->toContain('OLY-REC-001');
    expect($csvContent)->toContain('Hercules Gymnast');
    expect($csvContent)->toContain('250.00');
    expect($csvContent)->toContain('€');

    // Verify Gym A transactions are NOT present
    expect($csvContent)->not->toContain('FF-REC-');
    expect($csvContent)->not->toContain('Atul Sharma');
});

test('owner can successfully update their own member', function () {
    $response = $this->actingAs($this->ownerB)->put("/api/members/{$this->memberB->id}", [
        'name' => 'Hercules The Champion',
        'phone' => '+30 690 1234567',
        'gender' => 'male',
        'height' => '195 cm',
        'weight' => '100 kg',
        'emergency_name' => 'Zeus Senior',
        'emergency_phone' => '+30 690 7654321',
        'medical_notes' => 'Invulnerable',
    ]);

    $response->assertRedirect();

    $this->memberB->refresh();
    $this->profileB->refresh();

    expect($this->memberB->name)->toBe('Hercules The Champion');
    expect($this->memberB->phone)->toBe('+30 690 1234567');
    expect($this->profileB->height)->toBe('195 cm');
    expect($this->profileB->weight)->toBe('100 kg');
    expect($this->profileB->emergency_contact_name)->toBe('Zeus Senior');
});

test('owner can successfully deactivate their own member', function () {
    $response = $this->actingAs($this->ownerB)->delete("/api/members/{$this->memberB->id}");

    $response->assertRedirect();

    $this->memberB->refresh();
    $this->bookingB->refresh();

    expect($this->memberB->status)->toBe('inactive');
    expect($this->bookingB->status)->toBe('expired');
});

test('owner can successfully update and deactivate their own package tier', function () {
    // 1. Update package tier
    $response = $this->actingAs($this->ownerB)->put("/api/packages/{$this->packageB->id}", [
        'package_name' => 'Olympian Diamond Platinum',
        'price' => 750.00,
        'duration_days' => 365,
        'package_type' => 'Elite',
        'description' => 'Unlimited all-access to Olympus',
    ]);

    $response->assertRedirect();

    $this->packageB->refresh();
    expect($this->packageB->package_name)->toBe('Olympian Diamond Platinum');
    expect((float) $this->packageB->price)->toBe(750.0);
    expect($this->packageB->duration_days)->toBe(365);

    // 2. Deactivate package tier
    $deleteResponse = $this->actingAs($this->ownerB)->delete("/api/packages/{$this->packageB->id}");
    $deleteResponse->assertRedirect();

    $this->packageB->refresh();
    expect($this->packageB->status)->toBe('inactive');
});
