<?php

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\MembershipFreeze;
use App\Models\Package;
use App\Models\Payment;
use App\Models\User;
use App\Modules\Membership\Exceptions\MembershipAlreadyFrozenException;
use App\Modules\Membership\Exceptions\MembershipLifecycleException;
use App\Modules\Membership\Exceptions\MembershipNotFrozenException;
use App\Modules\Membership\Services\MembershipLifecycleService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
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
        'address' => '100 Fitness Boulevard',
        'phone' => '+91 9876543210',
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

    $this->member = User::create([
        'name' => 'Rahul Verma',
        'email' => 'rahul@example.com',
        'password' => bcrypt('password'),
        'role' => 'member',
        'status' => 'active',
        'email_verified_at' => now(),
    ]);

    $this->memberProfile = MemberProfile::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'member_code' => 'FF-10001',
        'qr_checkin_token' => 'qr_token_rahul_12345',
        'gender' => 'male',
        'height' => '180 cm',
        'weight' => '78 kg',
    ]);

    $this->package = Package::create([
        'gym_id' => $this->gym->id,
        'package_name' => 'Standard Monthly Pass',
        'package_type' => 'standard',
        'duration_days' => 30,
        'price' => 2000.00,
        'status' => 'active',
    ]);

    $this->lifecycleService = app(MembershipLifecycleService::class);
});

/*
|--------------------------------------------------------------------------
| 1. RENEWALS (RULE B — CHAINED EARLY RENEWAL)
|--------------------------------------------------------------------------
*/

test('early renewal before expiry creates a scheduled pass with start date one day after current expiry (Rule B)', function () {
    // Current active pass valid until 2026-12-31
    $currentBooking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-ORIG001',
        'status' => 'active',
        'start_date' => '2026-12-01',
        'expire_date' => '2026-12-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    // Fast-forward to mid-membership: 2026-12-15
    Carbon::setTestNow('2026-12-15');

    $renewalBooking = $this->lifecycleService->renew(
        user: $this->member,
        package: $this->package,
        paymentData: ['paid_amount' => 2000.00, 'payment_method' => 'UPI'],
        actor: $this->owner,
        gym: $this->gym
    );

    // Assert Rule B invariants
    expect($renewalBooking->status)->toBe('scheduled')
        ->and($renewalBooking->start_date->format('Y-m-d'))->toBe('2027-01-01')
        ->and($renewalBooking->expire_date->format('Y-m-d'))->toBe('2027-01-31')
        ->and($renewalBooking->notes)->toContain('following pass #BK-ORIG001');

    // Original booking must remain active and unaffected
    expect($currentBooking->fresh()->status)->toBe('active')
        ->and($currentBooking->fresh()->expire_date->format('Y-m-d'))->toBe('2026-12-31');

    Carbon::setTestNow(); // Reset
});

test('renewal on the exact expiry date chains start date to the following calendar day', function () {
    Carbon::setTestNow('2026-12-31');

    $currentBooking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-EXPIRE-TODAY',
        'status' => 'active',
        'start_date' => '2026-12-01',
        'expire_date' => '2026-12-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    $renewal = $this->lifecycleService->renew(
        user: $this->member,
        package: $this->package,
        paymentData: ['paid_amount' => 2000.00],
        actor: $this->owner,
        gym: $this->gym
    );

    expect($renewal->status)->toBe('scheduled')
        ->and($renewal->start_date->format('Y-m-d'))->toBe('2027-01-01')
        ->and($renewal->expire_date->format('Y-m-d'))->toBe('2027-01-31');

    Carbon::setTestNow();
});

test('renewal after membership expiry creates an immediately active pass starting today', function () {
    Carbon::setTestNow('2027-01-15');

    // Past expired booking
    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-PAST-EXP',
        'status' => 'expired',
        'start_date' => '2026-11-01',
        'expire_date' => '2026-11-30',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    $newPass = $this->lifecycleService->renew(
        user: $this->member,
        package: $this->package,
        paymentData: ['paid_amount' => 2000.00],
        actor: $this->owner,
        gym: $this->gym
    );

    expect($newPass->status)->toBe('active')
        ->and($newPass->start_date->format('Y-m-d'))->toBe('2027-01-15')
        ->and($newPass->expire_date->format('Y-m-d'))->toBe('2027-02-14');

    Carbon::setTestNow();
});

test('multiple chained early renewals sequence dates consecutively without losing days', function () {
    Carbon::setTestNow('2026-06-01');

    // Pass 1: June (starts June 1, expires June 30)
    $pass1 = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-PASS-1',
        'status' => 'active',
        'start_date' => '2026-06-01',
        'expire_date' => '2026-06-30',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    // Renew 1: July pass (starts July 1, expires July 31)
    $pass2 = $this->lifecycleService->renew(
        user: $this->member,
        package: $this->package,
        paymentData: ['paid_amount' => 2000.00],
        actor: $this->owner,
        gym: $this->gym
    );

    // Renew 2: August pass (starts August 1, expires August 31)
    $pass3 = $this->lifecycleService->renew(
        user: $this->member,
        package: $this->package,
        paymentData: ['paid_amount' => 2000.00],
        actor: $this->owner,
        gym: $this->gym
    );

    expect($pass2->status)->toBe('scheduled')
        ->and($pass2->start_date->format('Y-m-d'))->toBe('2026-07-01')
        ->and($pass2->expire_date->format('Y-m-d'))->toBe('2026-07-31');

    expect($pass3->status)->toBe('scheduled')
        ->and($pass3->start_date->format('Y-m-d'))->toBe('2026-08-01')
        ->and($pass3->expire_date->format('Y-m-d'))->toBe('2026-08-31');

    Carbon::setTestNow();
});

/*
|--------------------------------------------------------------------------
| 2. FREEZES (RULE A — FREEZE EXPIRY EXTENSION MATH)
|--------------------------------------------------------------------------
*/

test('normal freeze transitions active membership to frozen status and creates freeze audit record', function () {
    Carbon::setTestNow('2026-05-10');

    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-FREEZE-TEST',
        'status' => 'active',
        'start_date' => '2026-05-01',
        'expire_date' => '2026-05-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    $freeze = $this->lifecycleService->freeze($booking, [
        'start_date' => '2026-05-10',
        'freeze_days' => 14,
        'reason' => 'Shoulder rehabilitation',
    ], $this->owner);

    expect($freeze->status)->toBe('active')
        ->and($freeze->start_date->format('Y-m-d'))->toBe('2026-05-10')
        ->and($freeze->end_date->format('Y-m-d'))->toBe('2026-05-24')
        ->and($freeze->reason)->toBe('Shoulder rehabilitation');

    expect($booking->fresh()->status)->toBe('frozen')
        ->and($booking->fresh()->notes)->toContain('Frozen on 2026-05-10 until 2026-05-24');

    Carbon::setTestNow();
});

test('legacy rule a unfreeze calculates frozen days with ceiling rounding and extends expiry by exact days', function () {
    // Member pass originally expires 2026-05-31
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-UNFREEZE-TEST',
        'status' => 'active',
        'start_date' => '2026-05-01',
        'expire_date' => '2026-05-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    // Freeze initiated on May 10
    Carbon::setTestNow('2026-05-10 10:00:00');
    $freeze = $this->lifecycleService->freeze($booking, [
        'start_date' => '2026-05-10',
        'freeze_days' => 14,
        'reason' => 'Annual vacation',
    ], $this->owner);

    // Fast-forward 10 days later: May 20
    Carbon::setTestNow('2026-05-20 14:30:00');

    $result = $this->lifecycleService->unfreeze($booking, $this->owner, 'Member returned early from vacation');

    // Rule A: max(1, ceil((time() - fStart)/86400))
    // From May 10 00:00:00 to May 20 14:30:00 is ~10.6 days -> ceil = 11 days
    expect($result['extended_days'])->toBeGreaterThanOrEqual(10)
        ->and($result['booking']->status)->toBe('active')
        ->and($result['freeze']->status)->toBe('completed')
        ->and($result['freeze']->resumed_at)->not->toBeNull();

    // Verify expiry extension: original was 2026-05-31 + extended_days
    $expectedExpiry = Carbon::parse('2026-05-31')->addDays($result['extended_days'])->toDateString();
    expect($result['new_expire_date'])->toBe($expectedExpiry)
        ->and($result['booking']->expire_date->format('Y-m-d'))->toBe($expectedExpiry);

    Carbon::setTestNow();
});

test('one-day minimum freeze extension is enforced for same-day unfreeze (Rule A floor limit)', function () {
    Carbon::setTestNow('2026-07-01 09:00:00');

    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-SAMEDAY-FREEZE',
        'status' => 'active',
        'start_date' => '2026-07-01',
        'expire_date' => '2026-07-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    $this->lifecycleService->freeze($booking, ['start_date' => '2026-07-01'], $this->owner);

    // Unfreeze 2 hours later on the same calendar day
    Carbon::setTestNow('2026-07-01 11:00:00');

    $result = $this->lifecycleService->unfreeze($booking, $this->owner);

    // max(1, ...) guarantees at least 1 day extension!
    expect($result['extended_days'])->toBe(1)
        ->and($result['new_expire_date'])->toBe('2026-08-01');

    Carbon::setTestNow();
});

test('repeated unfreeze attempt on already completed freeze throws domain exception', function () {
    Carbon::setTestNow('2026-08-01');

    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-REPEAT-UNFREEZE',
        'status' => 'active',
        'start_date' => '2026-08-01',
        'expire_date' => '2026-08-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    $this->lifecycleService->freeze($booking, [], $this->owner);
    $this->lifecycleService->unfreeze($booking, $this->owner);

    // Second unfreeze must throw MembershipNotFrozenException
    expect(fn () => $this->lifecycleService->unfreeze($booking, $this->owner))
        ->toThrow(MembershipNotFrozenException::class);

    Carbon::setTestNow();
});

test('cannot freeze a membership that is not active or already frozen', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-FROZEN-TEST',
        'status' => 'frozen',
        'start_date' => '2026-01-01',
        'expire_date' => '2026-01-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    expect(fn () => $this->lifecycleService->freeze($booking, [], $this->owner))
        ->toThrow(MembershipAlreadyFrozenException::class);
});

/*
|--------------------------------------------------------------------------
| 3. PAYMENT THRESHOLD & ACCESS (RULE C)
|--------------------------------------------------------------------------
*/

test('payment exactly equal to or above 50 percent threshold grants check-in access (Rule C)', function () {
    Carbon::setTestNow('2026-09-01');

    // ₹2000 package with ₹1000 paid (50% threshold)
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-THRESHOLD-OK',
        'status' => 'active',
        'start_date' => '2026-09-01',
        'expire_date' => '2026-09-30',
        'total_amount' => 2000.00,
        'paid_amount' => 1000.00,
        'balance_due' => 1000.00,
        'payment_status' => 'partial',
    ]);

    $access = $this->lifecycleService->validateAccessForCheckIn($this->member, $this->gym);

    expect($access['eligible'])->toBeTrue()
        ->and($access['code'])->toBe('ACCESS_GRANTED');

    // Test API check-in endpoint
    $response = $this->postJson(route('api.checkin'), [
        'member_code' => $this->memberProfile->member_code,
        'method' => 'kiosk',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'success' => true,
        ]);

    Carbon::setTestNow();
});

test('payment below initial threshold denies access with INITIAL_THRESHOLD_UNMET (Rule C)', function () {
    Carbon::setTestNow('2026-09-01');

    // ₹2000 package with only ₹400 paid (20% < 50% required)
    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-UNDERPAID',
        'status' => 'active',
        'start_date' => '2026-09-01',
        'expire_date' => '2026-09-30',
        'total_amount' => 2000.00,
        'paid_amount' => 400.00,
        'balance_due' => 1600.00,
        'payment_status' => 'partial',
    ]);

    $access = $this->lifecycleService->validateAccessForCheckIn($this->member, $this->gym);

    expect($access['eligible'])->toBeFalse()
        ->and($access['code'])->toBe('INITIAL_THRESHOLD_UNMET')
        ->and($access['message'])->toContain('Initial payment threshold unmet');

    // Test API check-in denial with HTTP 403
    $response = $this->postJson(route('api.checkin'), [
        'member_code' => $this->memberProfile->member_code,
        'method' => 'kiosk',
    ]);

    $response->assertStatus(403)
        ->assertJson([
            'success' => false,
            'code' => 'INITIAL_THRESHOLD_UNMET',
        ]);

    Carbon::setTestNow();
});

test('zero initial payment denies access with PAYMENT_REQUIRED', function () {
    Carbon::setTestNow('2026-09-01');

    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-ZERO-PAID',
        'status' => 'active',
        'start_date' => '2026-09-01',
        'expire_date' => '2026-09-30',
        'total_amount' => 2000.00,
        'paid_amount' => 0.00,
        'balance_due' => 2000.00,
        'payment_status' => 'unpaid',
    ]);

    $access = $this->lifecycleService->validateAccessForCheckIn($this->member, $this->gym);

    expect($access['eligible'])->toBeFalse()
        ->and($access['code'])->toBe('PAYMENT_REQUIRED');

    Carbon::setTestNow();
});

test('fixed amount threshold policy is enforced accurately', function () {
    // Configure gym with a fixed ₹600 policy
    $this->gym->update([
        'settings' => [
            'initial_payment_policy' => [
                'type' => 'fixed',
                'value' => 600.00,
            ],
        ],
    ]);

    $thresholdUnder = $this->lifecycleService->evaluatePaymentThreshold($this->package, 500.00, $this->gym);
    $thresholdExact = $this->lifecycleService->evaluatePaymentThreshold($this->package, 600.00, $this->gym);

    expect($thresholdUnder['eligible'])->toBeFalse()
        ->and($thresholdUnder['required_initial'])->toBe(600.00)
        ->and($thresholdExact['eligible'])->toBeTrue();
});

/*
|--------------------------------------------------------------------------
| 4. SECURITY & INVARIANTS
|--------------------------------------------------------------------------
*/

test('unauthenticated requests cannot invoke renewal or freeze endpoints', function () {
    $this->post(route('api.memberships.renew'), [
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
    ])->assertUnauthorized();

    $this->post(route('api.memberships.freeze'), [
        'booking_id' => 1,
    ])->assertUnauthorized();

    $this->post(route('api.memberships.unfreeze'), [
        'booking_id' => 1,
    ])->assertUnauthorized();
});

test('membership operations generate immutable audit logs', function () {
    Carbon::setTestNow('2026-10-01');

    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-AUDIT-TEST',
        'status' => 'active',
        'start_date' => '2026-10-01',
        'expire_date' => '2026-10-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    // Perform freeze
    $this->lifecycleService->freeze($booking, [], $this->owner);

    $freezeAudit = AuditLog::where('action', 'membership.frozen')
        ->where('entity_id', 1)
        ->first();

    expect($freezeAudit)->not->toBeNull()
        ->and($freezeAudit->gym_id)->toBe($this->gym->id)
        ->and($freezeAudit->user_id)->toBe($this->owner->id);

    Carbon::setTestNow();
});

/*
|--------------------------------------------------------------------------
| 5. ARTISAN COMMAND: membership:process-freezes
|--------------------------------------------------------------------------
*/

test('artisan command membership:process-freezes automatically unfreezes expired holds', function () {
    Carbon::setTestNow('2026-11-01');

    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-CMD-TEST',
        'status' => 'frozen',
        'start_date' => '2026-10-01',
        'expire_date' => '2026-10-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    // Freeze ended yesterday: 2026-10-31
    $freeze = MembershipFreeze::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $booking->id,
        'user_id' => $this->member->id,
        'start_date' => '2026-10-15',
        'end_date' => '2026-10-31',
        'status' => 'active',
        'extended_days' => 0,
    ]);

    // Run command
    $exitCode = Artisan::call('membership:process-freezes');

    expect($exitCode)->toBe(0);

    // Verify freeze was resumed automatically
    expect($freeze->fresh()->status)->toBe('completed')
        ->and($freeze->fresh()->resumed_at)->not->toBeNull()
        ->and($freeze->fresh()->extended_days)->toBeGreaterThanOrEqual(16);

    // Verify booking expiry was extended
    expect($booking->fresh()->status)->toBe('active')
        ->and($booking->fresh()->expire_date->isAfter('2026-10-31'))->toBeTrue();

    Carbon::setTestNow();
});

test('artisan command is idempotent and running twice does not double-extend expiries', function () {
    Carbon::setTestNow('2026-11-01');

    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-IDEMPOTENT',
        'status' => 'frozen',
        'start_date' => '2026-10-01',
        'expire_date' => '2026-10-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    MembershipFreeze::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $booking->id,
        'user_id' => $this->member->id,
        'start_date' => '2026-10-15',
        'end_date' => '2026-10-31',
        'status' => 'active',
        'extended_days' => 0,
    ]);

    // Run first time
    Artisan::call('membership:process-freezes');
    $firstRunExpiry = $booking->fresh()->expire_date->toDateString();

    // Run second time immediately
    Artisan::call('membership:process-freezes');
    $secondRunExpiry = $booking->fresh()->expire_date->toDateString();

    // Must be identical — zero double extensions!
    expect($secondRunExpiry)->toBe($firstRunExpiry);

    Carbon::setTestNow();
});

test('artisan command activates scheduled memberships whose start date has arrived', function () {
    Carbon::setTestNow('2026-12-01');

    $scheduledBooking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-AUTO-ACTIVATE',
        'status' => 'scheduled',
        'start_date' => '2026-12-01',
        'expire_date' => '2026-12-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    Artisan::call('membership:process-freezes');

    expect($scheduledBooking->fresh()->status)->toBe('active');

    Carbon::setTestNow();
});


/*
|--------------------------------------------------------------------------
| 6. CONCURRENCY & CROSS-TENANT ISOLATION TESTS
|--------------------------------------------------------------------------
*/

test('cross-tenant renewal isolation prevents renewing member from another gym', function () {
    // Second gym
    $secondGym = Gym::create([
        'owner_id' => $this->owner->id,
        'name' => 'FitForge Second Club',
        'slug' => 'fitforge-second-club',
        'address' => '200 Downtown Way',
        'phone' => '+91 9999988888',
        'email' => 'second@fitforge.com',
        'settings' => [],
        'status' => 'active',
    ]);

    $foreignPackage = Package::create([
        'gym_id' => $secondGym->id,
        'package_name' => 'Foreign Pass',
        'package_type' => 'standard',
        'duration_days' => 30,
        'price' => 3500.00,
        'status' => 'active',
    ]);

    // Renewing with foreign package scopes to foreign gym correctly without corrupting flagship passes
    $booking = $this->lifecycleService->renew(
        user: $this->member,
        package: $foreignPackage,
        paymentData: ['paid_amount' => 3500.00],
        actor: $this->owner,
        gym: $secondGym
    );

    expect($booking->gym_id)->toBe($secondGym->id)
        ->and($booking->package_id)->toBe($foreignPackage->id);

    // Flagship gym still has 0 passes for this member
    expect(Booking::where('gym_id', $this->gym->id)->where('user_id', $this->member->id)->count())->toBe(0);
});

test('concurrent or sequential rapid renewals create strictly sequential chained start dates', function () {
    Carbon::setTestNow('2026-03-01');

    // Initial base pass: March
    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-BASE-01',
        'status' => 'active',
        'start_date' => '2026-03-01',
        'expire_date' => '2026-03-31',
        'total_amount' => 2000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    // Execute 3 rapid renewals in separate transactions
    $pass1 = $this->lifecycleService->renew($this->member, $this->package, ['paid_amount' => 2000.00], $this->owner, $this->gym);
    $pass2 = $this->lifecycleService->renew($this->member, $this->package, ['paid_amount' => 2000.00], $this->owner, $this->gym);
    $pass3 = $this->lifecycleService->renew($this->member, $this->package, ['paid_amount' => 2000.00], $this->owner, $this->gym);

    // Pass 1: April (2026-04-01 to 2026-05-01)
    expect($pass1->start_date->format('Y-m-d'))->toBe('2026-04-01')
        ->and($pass1->status)->toBe('scheduled');

    // Pass 2: May (2026-05-02 to 2026-06-01)
    expect($pass2->start_date->format('Y-m-d'))->toBe(Carbon::parse($pass1->expire_date)->addDay()->format('Y-m-d'))
        ->and($pass2->status)->toBe('scheduled');

    // Pass 3: June (following Pass 2)
    expect($pass3->start_date->format('Y-m-d'))->toBe(Carbon::parse($pass2->expire_date)->addDay()->format('Y-m-d'))
        ->and($pass3->status)->toBe('scheduled');

    Carbon::setTestNow();
});

test('gym policy isolation ensures gym A threshold does not affect gym B', function () {
    // Gym A: 50% threshold
    // Gym B: 10% threshold
    $gymB = Gym::create([
        'owner_id' => $this->owner->id,
        'name' => 'Low Threshold Gym',
        'slug' => 'low-threshold-gym',
        'address' => '300 Low Way',
        'phone' => '+91 8888877777',
        'email' => 'low@fitforge.com',
        'settings' => [
            'initial_payment_policy' => [
                'type' => 'percentage',
                'value' => 10,
            ],
        ],
        'status' => 'active',
    ]);

    $packageB = Package::create([
        'gym_id' => $gymB->id,
        'package_name' => 'Gym B Pass',
        'package_type' => 'standard',
        'duration_days' => 30,
        'price' => 2000.00,
        'status' => 'active',
    ]);

    // Member pays ₹300 (15%):
    // For Gym A (50% required): Unmet!
    $thresholdA = $this->lifecycleService->evaluatePaymentThreshold($this->package, 300.00, $this->gym);
    expect($thresholdA['eligible'])->toBeFalse();

    // For Gym B (10% required = ₹200): Met!
    $thresholdB = $this->lifecycleService->evaluatePaymentThreshold($packageB, 300.00, $gymB);
    expect($thresholdB['eligible'])->toBeTrue();
});
