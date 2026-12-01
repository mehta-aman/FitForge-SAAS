<?php

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use App\Services\AccessEligibilityService;
use App\Services\PaymentLedgerService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');
    $this->gym = Gym::where('slug', 'central')->first();
    $this->member = User::where('email', 'member@fitforge.com')->first();
    $this->eligibilityService = app(AccessEligibilityService::class);
    $this->ledgerService = app(PaymentLedgerService::class);
    app(\App\Services\TenantContext::class)->setTenant($this->gym);
});

test('eligibility returns USER_NOT_FOUND for non-existent user id', function () {
    $result = $this->eligibilityService->evaluate(999999, $this->gym);
    expect($result['eligible'])->toBeFalse();
    expect($result['code'])->toBe('USER_NOT_FOUND');
});

test('eligibility returns ACCOUNT_INACTIVE for suspended user', function () {
    $this->member->update(['status' => 'suspended']);
    $result = $this->eligibilityService->evaluate($this->member, $this->gym);
    expect($result['eligible'])->toBeFalse();
    expect($result['code'])->toBe('ACCOUNT_INACTIVE');
});

test('eligibility returns NO_MEMBERSHIP when member has zero passes', function () {
    // Delete all bookings for member
    Booking::where('user_id', $this->member->id)->delete();
    $result = $this->eligibilityService->evaluate($this->member, $this->gym);
    expect($result['eligible'])->toBeFalse();
    expect($result['code'])->toBe('NO_MEMBERSHIP');
});

test('eligibility returns MEMBERSHIP_SCHEDULED for future scheduled pass', function () {
    Booking::where('user_id', $this->member->id)->delete();
    $pkg = Package::first();

    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $pkg->id,
        'booking_number' => 'BKG-SCHED-01',
        'status' => 'scheduled',
        'start_date' => Carbon::tomorrow()->format('Y-m-d'),
        'expire_date' => Carbon::tomorrow()->addMonths(1)->format('Y-m-d'),
        'total_amount' => 1000,
        'paid_amount' => 1000,
        'balance_due' => 0,
        'payment_status' => 'full',
    ]);

    $result = $this->eligibilityService->evaluate($this->member, $this->gym);
    expect($result['eligible'])->toBeFalse();
    expect($result['code'])->toBe('MEMBERSHIP_SCHEDULED');
});

test('eligibility returns MEMBERSHIP_FROZEN when pass is on hold', function () {
    $booking = Booking::where('user_id', $this->member->id)->first();
    $booking->update(['status' => 'frozen']);

    $result = $this->eligibilityService->evaluate($this->member, $this->gym);
    expect($result['eligible'])->toBeFalse();
    expect($result['code'])->toBe('MEMBERSHIP_FROZEN');
});

test('eligibility returns MEMBERSHIP_EXPIRED when pass has passed expiry date', function () {
    $booking = Booking::where('user_id', $this->member->id)->first();
    $booking->update([
        'status' => 'expired',
        'expire_date' => Carbon::yesterday()->format('Y-m-d'),
    ]);

    $result = $this->eligibilityService->evaluate($this->member, $this->gym);
    expect($result['eligible'])->toBeFalse();
    expect($result['code'])->toBe('MEMBERSHIP_EXPIRED');
});

test('eligibility returns PAYMENT_REQUIRED when paid amount is zero', function () {
    $booking = Booking::where('user_id', $this->member->id)->first();
    $booking->update([
        'status' => 'active',
        'start_date' => Carbon::today()->format('Y-m-d'),
        'expire_date' => Carbon::today()->addDays(30)->format('Y-m-d'),
        'total_amount' => 2000,
        'paid_amount' => 0,
        'balance_due' => 2000,
        'payment_status' => 'unpaid',
    ]);

    $result = $this->eligibilityService->evaluate($this->member, $this->gym);
    expect($result['eligible'])->toBeFalse();
    expect($result['code'])->toBe('PAYMENT_REQUIRED');
});

test('eligibility returns INITIAL_THRESHOLD_UNMET when paid amount is below threshold', function () {
    // Policy is 30% on Central Club: 30% of 2000 is 600
    $booking = Booking::where('user_id', $this->member->id)->first();
    $booking->update([
        'status' => 'active',
        'start_date' => Carbon::today()->format('Y-m-d'),
        'expire_date' => Carbon::today()->addDays(30)->format('Y-m-d'),
        'total_amount' => 2000,
        'paid_amount' => 400, // below 600
        'balance_due' => 1600,
        'payment_status' => 'partial',
    ]);

    $result = $this->eligibilityService->evaluate($this->member, $this->gym);
    expect($result['eligible'])->toBeFalse();
    expect($result['code'])->toBe('INITIAL_THRESHOLD_UNMET');
});

test('eligibility returns ACCESS_GRANTED when active and meeting threshold', function () {
    // Policy is 30% on Central Club: 30% of 2000 is 600. Paid 1000 satisfies it.
    $booking = Booking::where('user_id', $this->member->id)->first();
    $booking->update([
        'status' => 'active',
        'start_date' => Carbon::today()->format('Y-m-d'),
        'expire_date' => Carbon::today()->addDays(30)->format('Y-m-d'),
        'total_amount' => 2000,
        'paid_amount' => 1000,
        'balance_due' => 1000,
        'payment_status' => 'partial',
    ]);

    $result = $this->eligibilityService->evaluate($this->member, $this->gym);
    expect($result['eligible'])->toBeTrue();
    expect($result['code'])->toBe('ACCESS_GRANTED');
    expect($result['dues'])->toBe(1000.0);
});

test('payment ledger service calculates net paid and outstanding dues accurately', function () {
    $booking = Booking::where('user_id', $this->member->id)->first();
    $booking->update([
        'total_amount' => 5000,
        'paid_amount' => 3000,
        'balance_due' => 2000,
    ]);

    expect($this->ledgerService->getNetPaid($booking))->toBe(3000.0);
    expect($this->ledgerService->getOutstandingDues($booking))->toBe(2000.0);
});
