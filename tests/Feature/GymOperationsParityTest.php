<?php

use App\Models\Attendance;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\LostAndFound;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->owner = User::create([
        'name' => 'Aman Mehta',
        'email' => 'owner@fitforge.com',
        'password' => bcrypt('password'),
        'role' => 'owner',
        'status' => 'active',
        'email_verified_at' => now(),
    ]);

    $this->gym = Gym::create([
        'owner_id' => $this->owner->id,
        'name' => 'FitForge Flagship',
        'slug' => 'fitforge-flagship',
        'address' => 'Mangalwad Square, Chittorgarh Road, Rajasthan',
        'phone' => '+91 9983665673',
        'email' => 'flagship@fitforge.com',
        'settings' => [
            'currency' => 'INR',
            'currency_symbol' => '₹',
            'initial_payment_min_percent' => 50,
            'initial_payment_policy' => [
                'type' => 'percentage',
                'value' => 50,
            ],
        ],
        'status' => 'active',
    ]);

    $this->package = Package::create([
        'gym_id' => $this->gym->id,
        'package_name' => 'Gold Annual Pass',
        'package_type' => 'annual',
        'duration_days' => 365,
        'price' => 12000.00,
        'status' => 'active',
    ]);

    $this->member = User::create([
        'name' => 'Rahul Verma',
        'email' => 'rahul@example.com',
        'password' => bcrypt('password'),
        'role' => 'member',
        'status' => 'active',
        'email_verified_at' => now(),
    ]);

    $this->memberProfile = MemberProfile::create([
        'user_id' => $this->member->id,
        'gym_id' => $this->gym->id,
        'member_code' => 'FF-1001',
        'status' => 'active',
        'gender' => 'male',
        'date_of_birth' => '1995-05-15',
        'qr_checkin_token' => 'QR-TOKEN-1001',
    ]);

    $this->manager = User::create([
        'name' => 'Staff Manager',
        'email' => 'manager@fitforge.com',
        'password' => bcrypt('password'),
        'role' => 'manager',
        'status' => 'active',
        'email_verified_at' => now(),
    ]);

    $this->otherMember = User::create([
        'name' => 'Priya Sharma',
        'email' => 'priya@example.com',
        'password' => bcrypt('password'),
        'role' => 'member',
        'status' => 'active',
        'email_verified_at' => now(),
    ]);

    MemberProfile::create([
        'user_id' => $this->otherMember->id,
        'gym_id' => $this->gym->id,
        'member_code' => 'FF-1002',
        'status' => 'active',
        'gender' => 'female',
        'qr_checkin_token' => 'QR-TOKEN-1002',
    ]);
});

test('check-in records attendance and detects zero dues for fully paid membership', function () {
    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-0001',
        'start_date' => Carbon::now()->subDays(5),
        'expire_date' => Carbon::now()->addDays(360),
        'total_amount' => 12000.00,
        'paid_amount' => 12000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
        'status' => 'active',
    ]);

    $response = $this->postJson('/api/check-in', [
        'member_code' => 'FF-1001',
        'method' => 'kiosk',
    ]);

    $response->assertStatus(200);
    $response->assertJson([
        'success' => true,
        'action' => 'checked_in',
        'has_dues' => false,
        'dues_amount' => 0,
    ]);

    $this->assertDatabaseHas('attendances', [
        'user_id' => $this->member->id,
        'gym_id' => $this->gym->id,
        'status' => 'active_on_floor',
    ]);
});

test('check-in flags outstanding balance dues if member has balance > 0', function () {
    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-0002',
        'start_date' => Carbon::now()->subDays(5),
        'expire_date' => Carbon::now()->addDays(360),
        'total_amount' => 12000.00,
        'paid_amount' => 6000.00,
        'balance_due' => 6000.00,
        'payment_status' => 'partial',
        'status' => 'active',
    ]);

    $response = $this->postJson('/api/check-in', [
        'member_code' => 'FF-1001',
        'method' => 'qr_scan',
    ]);

    $response->assertStatus(200);
    $response->assertJson([
        'success' => true,
        'action' => 'checked_in',
        'has_dues' => true,
        'dues_amount' => 6000.00,
    ]);
});

test('subsequent scan within 30-second cooldown triggers already checked in warning', function () {
    Carbon::setTestNow('2026-11-11 10:00:00');

    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-0003',
        'start_date' => Carbon::now()->subDays(2),
        'expire_date' => Carbon::now()->addDays(363),
        'total_amount' => 12000.00,
        'paid_amount' => 12000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
        'status' => 'active',
    ]);

    // Initial check in
    $this->postJson('/api/check-in', ['member_code' => 'FF-1001']);

    // Scan again 10 seconds later
    Carbon::setTestNow('2026-11-11 10:00:10');

    $response = $this->postJson('/api/check-in', ['member_code' => 'FF-1001']);

    $response->assertStatus(200);
    $response->assertJson([
        'success' => true,
        'action' => 'already_checked_in',
    ]);

    Carbon::setTestNow();
});

test('second scan after workout checks member out and calculates duration in minutes', function () {
    Carbon::setTestNow('2026-11-11 10:00:00');

    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-0004',
        'start_date' => Carbon::now()->subDays(2),
        'expire_date' => Carbon::now()->addDays(363),
        'total_amount' => 12000.00,
        'paid_amount' => 12000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
        'status' => 'active',
    ]);

    // Check in at 10:00 AM
    $this->postJson('/api/check-in', ['member_code' => 'FF-1001']);

    // Fast-forward 52 minutes (10:52 AM)
    Carbon::setTestNow('2026-11-11 10:52:00');

    $response = $this->postJson('/api/check-in', ['member_code' => 'FF-1001']);

    $response->assertStatus(200);
    $response->assertJson([
        'success' => true,
        'action' => 'checked_out',
        'session_duration_minutes' => 52,
    ]);

    $this->assertDatabaseHas('attendances', [
        'user_id' => $this->member->id,
        'status' => 'completed',
    ]);

    Carbon::setTestNow();
});

test('manual staff checkout endpoint completes active attendance', function () {
    $attendance = Attendance::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'check_in_time' => Carbon::now()->subMinutes(40),
        'status' => 'active_on_floor',
    ]);

    $response = $this->postJson('/api/check-out', [
        'attendance_id' => $attendance->id,
    ]);

    $response->assertStatus(200);
    $response->assertJson([
        'success' => true,
        'duration_minutes' => 40,
    ]);

    $attendance->refresh();
    expect($attendance->status)->toBe('completed')
        ->and($attendance->check_out_time)->not->toBeNull();
});

test('receipt endpoint allows owner and owning member, but forbids unauthorized members', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-TAX-001',
        'start_date' => Carbon::now()->subDays(1),
        'expire_date' => Carbon::now()->addDays(364),
        'total_amount' => 12000.00,
        'paid_amount' => 6000.00,
        'balance_due' => 6000.00,
        'payment_status' => 'partial',
        'status' => 'active',
    ]);

    Payment::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $booking->id,
        'user_id' => $this->member->id,
        'amount' => 6000.00,
        'payment_method' => 'UPI',
        'receipt_no' => 'REC-2026-0001',
        'payment_date' => Carbon::now(),
    ]);

    // 1. Owner can access JSON receipt data
    $ownerResponse = $this->actingAs($this->owner)
        ->getJson("/receipt/{$booking->id}");
    $ownerResponse->assertStatus(200);
    $ownerResponse->assertJsonPath('receiptNo', 'REC-2026-0001');
    $ownerResponse->assertJsonPath('gym.gstin', '08AAAAF9983K1Z5');
    $ownerResponse->assertJsonPath('financials.balanceDue', 6000);

    // 2. Owning member can access their own receipt
    $memberResponse = $this->actingAs($this->member)
        ->getJson("/receipt/{$booking->id}");
    $memberResponse->assertStatus(200);
    $memberResponse->assertJsonPath('receiptNo', 'REC-2026-0001');

    // 3. Another member is forbidden under Option A
    $otherResponse = $this->actingAs($this->otherMember)
        ->getJson("/receipt/{$booking->id}");
    $otherResponse->assertStatus(403);
});

test('refund workflow: manager requests refund and owner executes adjustment', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-REF-001',
        'start_date' => Carbon::now()->subDays(3),
        'expire_date' => Carbon::now()->addDays(362),
        'total_amount' => 12000.00,
        'paid_amount' => 12000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
        'status' => 'active',
    ]);

    // Step 1: Manager submits refund request
    $requestResponse = $this->actingAs($this->manager)
        ->post('/api/refunds/request', [
            'booking_id' => $booking->id,
            'requested_amount' => 3000.00,
            'reason' => 'Relocating to another city, medical recommendation.',
        ]);

    $requestResponse->assertRedirect();
    $this->assertDatabaseHas('refund_requests', [
        'booking_id' => $booking->id,
        'requested_amount' => 3000.00,
        'status' => 'pending',
    ]);

    $refundRequest = RefundRequest::withoutTenant()->where('booking_id', $booking->id)->first();

    // Step 2: Manager tries to approve refund -> 403 Forbidden under Option A
    $unauthResponse = $this->actingAs($this->manager)
        ->post('/api/refunds/action', [
            'refund_id' => $refundRequest->id,
            'action' => 'approve',
            'review_note' => 'Unauthorized attempt by manager',
        ]);
    $unauthResponse->assertStatus(403);

    // Step 3: Owner authorizes refund -> updates booking ledger & audit log
    $authResponse = $this->actingAs($this->owner)
        ->post('/api/refunds/action', [
            'refund_id' => $refundRequest->id,
            'action' => 'approve',
            'review_note' => 'Authorized by gym owner per policy.',
        ]);

    $authResponse->assertRedirect();

    $refundRequest->refresh();
    expect($refundRequest->status)->toBe('approved');

    $booking->refresh();
    // Paid amount decreased by 3000, balance increased by 3000
    expect((float) $booking->paid_amount)->toBe(9000.00)
        ->and((float) $booking->balance_due)->toBe(3000.00)
        ->and($booking->payment_status)->toBe('partial');

    // Audit log recorded
    $this->assertDatabaseHas('audit_logs', [
        'gym_id' => $this->gym->id,
        'action' => 'refund.authorized',
        'entity_type' => RefundRequest::class,
        'entity_id' => $refundRequest->id,
    ]);
});

test('lost and found: staff can log item and mark as claimed', function () {
    $storeResponse = $this->actingAs($this->manager)
        ->post('/api/lost-found', [
            'item_name' => 'Nike Hydro Flask 1L',
            'category' => 'Bottle',
            'location_found' => 'Cardio Deck Treadmill 4',
            'found_date' => '2026-11-11',
            'description' => 'Black matte with FitForge sticker',
        ]);

    $storeResponse->assertRedirect();

    $item = LostAndFound::withoutTenant()->where('item_name', 'Nike Hydro Flask 1L')->first();
    expect($item)->not->toBeNull()
        ->and($item->status)->toBe('found');

    // Mark as claimed
    $claimResponse = $this->actingAs($this->owner)
        ->post("/api/lost-found/{$item->id}/claim", [
            'claimed_by_name' => 'Rahul Verma (FF-1001)',
        ]);

    $claimResponse->assertRedirect();

    $item->refresh();
    expect($item->status)->toBe('claimed')
        ->and($item->claimed_by_name)->toBe('Rahul Verma (FF-1001)');
});

test('member body measurements ledger: records biometrics and updates member profile', function () {
    $response = $this->actingAs($this->member)
        ->post('/api/measurements', [
            'user_id' => $this->member->id,
            'weight_kg' => 78.5,
            'height_cm' => 176.0,
            'body_fat_percentage' => 14.8,
            'chest_cm' => 102.0,
            'waist_cm' => 81.0,
            'hips_cm' => 96.0,
            'arms_cm' => 38.5,
            'thighs_cm' => 58.0,
            'recorded_date' => '2026-11-11',
            'notes' => 'Post-bulk check-in. Condition lean.',
        ]);

    $response->assertRedirect();

    $this->assertDatabaseHas('measurements', [
        'user_id' => $this->member->id,
        'weight_kg' => 78.5,
        'body_fat_percentage' => 14.8,
    ]);

    $this->memberProfile->refresh();
    expect($this->memberProfile->weight)->toBe('78.5 kg')
        ->and($this->memberProfile->height)->toBe('176 cm');

    $measurement = Measurement::withoutTenant()->where('user_id', $this->member->id)->first();

    // Member can delete their own measurement
    $deleteResponse = $this->actingAs($this->member)
        ->delete("/api/measurements/{$measurement->id}");

    $deleteResponse->assertRedirect();
    $this->assertDatabaseMissing('measurements', ['id' => $measurement->id]);
});
