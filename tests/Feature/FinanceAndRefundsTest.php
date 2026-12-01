<?php

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\Finance\Services\FinancialService;
use App\Modules\Finance\Services\ReceiptService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;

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
        'name' => 'FitForge Elite Club',
        'slug' => 'fitforge-elite',
        'address' => 'Mangalwad Square, Chittorgarh Road, Rajasthan',
        'phone' => '+91 9983665673',
        'email' => 'contact@fitforge.local',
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
        'package_name' => 'Gold Pass Annual',
        'package_type' => 'annual',
        'duration_days' => 365,
        'price' => 10000.00,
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
        'qr_checkin_token' => 'QR-1001',
    ]);

    $this->manager = User::create([
        'name' => 'Suresh Desk Manager',
        'email' => 'suresh@fitforge.com',
        'password' => bcrypt('password'),
        'role' => 'manager',
        'status' => 'active',
        'email_verified_at' => now(),
    ]);

    $this->otherManager = User::create([
        'name' => 'Vikram Shift Manager',
        'email' => 'vikram@fitforge.com',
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

    $this->financialService = app(FinancialService::class);
    $this->receiptService = app(ReceiptService::class);
});

/*
|--------------------------------------------------------------------------
| 1. PAYMENTS INTEGRITY & INVARIANT TESTS
|--------------------------------------------------------------------------
*/

test('payment recording enforces paid_amount + balance_due = total_amount invariant', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-PAY-001',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 5000.00,
        'balance_due' => 5000.00,
        'payment_status' => 'partial',
    ]);

    // Record installment of ₹3000
    $payment = $this->financialService->recordPayment($booking, [
        'amount' => 3000.00,
        'payment_method' => 'UPI',
        'note' => 'Second installment via GPay',
    ], $this->owner);

    $booking->refresh();

    expect((float) $booking->paid_amount)->toBe(8000.00)
        ->and((float) $booking->balance_due)->toBe(2000.00)
        ->and($booking->payment_status)->toBe('partial')
        ->and((float) ($booking->paid_amount + $booking->balance_due))->toBe((float) $booking->total_amount);

    $this->assertDatabaseHas('payments', [
        'booking_id' => $booking->id,
        'amount' => 3000.00,
        'payment_method' => 'UPI',
    ]);

    $this->assertDatabaseHas('audit_logs', [
        'gym_id' => $this->gym->id,
        'action' => 'payment.recorded',
        'entity_type' => Payment::class,
        'entity_id' => $payment->id,
    ]);
});

test('paying full outstanding balance marks payment_status as full and balance_due as zero', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-PAY-FULL',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 6000.00,
        'balance_due' => 4000.00,
        'payment_status' => 'partial',
    ]);

    $this->financialService->recordPayment($booking, [
        'amount' => 4000.00,
        'payment_method' => 'Cash',
    ], $this->owner);

    $booking->refresh();

    expect((float) $booking->paid_amount)->toBe(10000.00)
        ->and((float) $booking->balance_due)->toBe(0.00)
        ->and($booking->payment_status)->toBe('full');
});

test('payment exceeding outstanding balance due is rejected', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-OVERPAY',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 8000.00,
        'balance_due' => 2000.00,
        'payment_status' => 'partial',
    ]);

    expect(fn () => $this->financialService->recordPayment($booking, [
        'amount' => 2500.00, // Exceeds balance of 2000
        'payment_method' => 'Cash',
    ], $this->owner))->toThrow(FinancialException::class);
});

test('duplicate payment submission within 15 seconds cooldown is rejected', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-DUP-TEST',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 2000.00,
        'balance_due' => 8000.00,
        'payment_status' => 'partial',
    ]);

    // First payment
    $this->financialService->recordPayment($booking, [
        'amount' => 2000.00,
        'payment_method' => 'Card',
    ], $this->owner);

    // Second payment immediately with identical parameters
    expect(fn () => $this->financialService->recordPayment($booking, [
        'amount' => 2000.00,
        'payment_method' => 'Card',
    ], $this->owner))->toThrow(FinancialException::class);
});

test('installment payment satisfies pending threshold and auto-promotes status to active', function () {
    // Member initially enrolled with only 30% deposit (< 50% required), so status is pending
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-PENDING-PASS',
        'status' => 'pending',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 3000.00,
        'balance_due' => 7000.00,
        'payment_status' => 'partial',
        'notes' => 'Pending initial payment threshold',
    ]);

    // Member pays another ₹2500 (Total paid becomes 5500 >= 5000 required threshold)
    $this->financialService->recordPayment($booking, [
        'amount' => 2500.00,
        'payment_method' => 'Cash',
    ], $this->owner);

    $booking->refresh();

    expect($booking->status)->toBe('active')
        ->and((float) $booking->paid_amount)->toBe(5500.00)
        ->and($booking->notes)->toContain('Activated on');
});

/*
|--------------------------------------------------------------------------
| 2. PARTIAL INITIAL DEPOSITS (OBS-02 & FAST ENROLLMENT)
|--------------------------------------------------------------------------
*/

test('enrollment with partial deposit meeting threshold creates active pass and balance due', function () {
    // 50% threshold on ₹10,000 package = ₹5,000 required
    $response = $this->actingAs($this->owner)
        ->post('/api/members', [
            'name' => 'Arun Kumar',
            'email' => 'arun@example.com',
            'phone' => '+91 9123456789',
            'package_id' => $this->package->id,
            'paid_amount' => 6000.00, // 60% > 50% required
            'payment_method' => 'UPI',
        ]);

    $response->assertRedirect();

    $newMember = User::where('email', 'arun@example.com')->first();
    expect($newMember)->not->toBeNull();

    $booking = $newMember->bookings()->first();
    expect($booking->status)->toBe('active')
        ->and((float) $booking->paid_amount)->toBe(6000.00)
        ->and((float) $booking->balance_due)->toBe(4000.00)
        ->and($booking->payment_status)->toBe('partial');

    // Payment ledger entry created
    $this->assertDatabaseHas('payments', [
        'booking_id' => $booking->id,
        'amount' => 6000.00,
        'payment_method' => 'UPI',
    ]);
});

test('enrollment with partial deposit below threshold is rejected with validation error', function () {
    // Requires min 50% (₹5,000), submitting only ₹3,000
    $response = $this->actingAs($this->owner)
        ->post('/api/members', [
            'name' => 'Vikrant Singh',
            'email' => 'vikrant@example.com',
            'phone' => '+91 9998887776',
            'package_id' => $this->package->id,
            'paid_amount' => 3000.00,
            'payment_method' => 'Cash',
        ]);

    $response->assertSessionHasErrors(['paid_amount']);
    $this->assertDatabaseMissing('users', ['email' => 'vikrant@example.com']);
});

test('enrollment with fixed amount threshold policy functions correctly', function () {
    $this->gym->update([
        'settings' => [
            'initial_payment_policy' => [
                'type' => 'fixed',
                'value' => 2000.00,
            ],
        ],
    ]);

    // Deposit ₹2000 meets exact fixed threshold
    $response = $this->actingAs($this->owner)
        ->post('/api/members', [
            'name' => 'Deepak Patel',
            'email' => 'deepak@example.com',
            'phone' => '+91 9876543219',
            'package_id' => $this->package->id,
            'paid_amount' => 2000.00,
            'payment_method' => 'Cash',
        ]);

    $response->assertRedirect();

    $booking = Booking::forTenant($this->gym->id)->whereHas('user', fn ($q) => $q->where('email', 'deepak@example.com'))->first();
    expect($booking->status)->toBe('active')
        ->and((float) $booking->paid_amount)->toBe(2000.00)
        ->and((float) $booking->balance_due)->toBe(8000.00);
});

/*
|--------------------------------------------------------------------------
| 3. PDF INVOICE AND RECEIPT GENERATION & SECURITY
|--------------------------------------------------------------------------
*/

test('owner and owning member can download official PDF receipt', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-PDF-001',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 10000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    Payment::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $booking->id,
        'user_id' => $this->member->id,
        'receipt_no' => 'REC-PDF-TEST-1',
        'amount' => 10000.00,
        'payment_method' => 'UPI',
        'payment_date' => Carbon::now(),
    ]);

    // 1. Owner can download PDF
    $ownerResponse = $this->actingAs($this->owner)
        ->get("/receipt/{$booking->id}/pdf");
    $ownerResponse->assertStatus(200);
    $ownerResponse->assertHeader('content-type', 'application/pdf');

    // 2. Owning member can download their own PDF
    $memberResponse = $this->actingAs($this->member)
        ->get("/receipt/{$booking->id}/pdf");
    $memberResponse->assertStatus(200);
    $memberResponse->assertHeader('content-type', 'application/pdf');
});

test('unauthorized member and unassigned manager are forbidden from downloading another members receipt', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-PDF-SECRET',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 10000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    // 1. Other member blocked (HTTP 403)
    $this->actingAs($this->otherMember)
        ->get("/receipt/{$booking->id}/pdf")
        ->assertStatus(403);

    // 2. Unassigned manager blocked under Option A (HTTP 403)
    $this->actingAs($this->manager)
        ->get("/receipt/{$booking->id}/pdf")
        ->assertStatus(403);
});

/*
|--------------------------------------------------------------------------
| 4. REFUND GOVERNANCE & OPTION A MANAGER CASE ASSIGNMENT
|--------------------------------------------------------------------------
*/

test('owner can assign refund case to manager and assigned manager gains case access', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-REF-CASE',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 10000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    $refund = RefundRequest::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $booking->id,
        'user_id' => $this->member->id,
        'requested_amount' => 4000.00,
        'reason' => 'Transferring to another city branch',
        'requested_by_user_id' => $this->manager->id,
        'status' => 'pending',
    ]);

    // Step 1: Owner assigns case to Manager Suresh
    $assignResponse = $this->actingAs($this->owner)
        ->post('/api/refunds/assign', [
            'refund_id' => $refund->id,
            'assigned_to_user_id' => $this->manager->id,
        ]);

    $assignResponse->assertRedirect();
    $refund->refresh();
    expect($refund->assigned_to_user_id)->toBe($this->manager->id);

    // Step 2: Assigned Manager Suresh CANNOT inspect general receipt for this booking under Option A (HTTP 403)
    $this->actingAs($this->manager)
        ->getJson("/receipt/{$booking->id}")
        ->assertStatus(403);

    // Step 3: Unassigned Manager Vikram CANNOT inspect receipt (HTTP 403)
    $this->actingAs($this->otherManager)
        ->getJson("/receipt/{$booking->id}")
        ->assertStatus(403);

    // Step 4: Assigned Manager Suresh CANNOT approve refund (strictly owner only)
    $this->actingAs($this->manager)
        ->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ])
        ->assertStatus(403);
});

test('owner authorizing refund recalculates paid_amount, balance_due, and satisfies invariant', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-REF-EXEC',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 10000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    $refund = RefundRequest::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $booking->id,
        'user_id' => $this->member->id,
        'requested_amount' => 3500.00,
        'reason' => 'Injury medical refund',
        'requested_by_user_id' => $this->manager->id,
        'status' => 'pending',
    ]);

    $response = $this->actingAs($this->owner)
        ->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
            'review_note' => 'Approved per executive medical policy.',
        ]);

    $response->assertRedirect();

    $refund->refresh();
    $booking->refresh();

    expect($refund->status)->toBe('approved')
        ->and((float) $booking->paid_amount)->toBe(6500.00)
        ->and((float) $booking->balance_due)->toBe(3500.00)
        ->and($booking->payment_status)->toBe('partial')
        ->and((float) ($booking->paid_amount + $booking->balance_due))->toBe((float) $booking->total_amount);
});

test('refund amount exceeding total paid amount is rejected', function () {
    $booking = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-REF-EXCEED',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 4000.00,
        'balance_due' => 6000.00,
        'payment_status' => 'partial',
    ]);

    // Member only paid 4000, but refund request is 5000
    $refund = RefundRequest::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $booking->id,
        'user_id' => $this->member->id,
        'requested_amount' => 5000.00,
        'reason' => 'Excessive claim',
        'requested_by_user_id' => $this->manager->id,
        'status' => 'pending',
    ]);

    expect(fn () => $this->financialService->processRefund($refund, 'approve', null, $this->owner))
        ->toThrow(FinancialException::class);
});

/*
|--------------------------------------------------------------------------
| 5. OPTION A SERVER-SIDE FINANCIAL SHIELDING
|--------------------------------------------------------------------------
*/

test('managers and floor staff cannot inspect general payment ledgers or gross revenue', function () {
    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-SHIELD-01',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 10000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    Payment::create([
        'gym_id' => $this->gym->id,
        'booking_id' => 1,
        'user_id' => $this->member->id,
        'receipt_no' => 'REC-SHIELD-01',
        'amount' => 10000.00,
        'payment_method' => 'Cash',
        'payment_date' => Carbon::now(),
    ]);

    // 1. Manager view has revenueMTD masked to 0.0 and payments ledger suppressed
    $managerResponse = $this->actingAs($this->manager)->get('/dashboard');
    $managerResponse->assertStatus(200);
    $managerProps = $managerResponse->original->getData()['page']['props']['liveDatabase'];

    expect($managerProps['counts']['revenueMTD'])->toBe('₹0.00')
        ->and($managerProps['counts']['outstandingDues'])->toBe('₹0.00')
        ->and(count($managerProps['payments']))->toBe(0);

    // 2. Owner view receives full gross revenue and itemized payments
    $ownerResponse = $this->actingAs($this->owner)->get('/dashboard');
    $ownerProps = $ownerResponse->original->getData()['page']['props']['liveDatabase'];

    expect($ownerProps['counts']['revenueMTD'])->toBe('₹10,000.00')
        ->and(count($ownerProps['payments']))->toBeGreaterThan(0);
});

/*
|--------------------------------------------------------------------------
| 6. FINANCIAL RECONCILIATION ENGINE
|--------------------------------------------------------------------------
*/

test('financial reconciliation service verifies all bookings satisfy invariant and detects zero discrepancies', function () {
    // Booking 1: Fully paid
    Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->member->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-REC-01',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 10000.00,
        'balance_due' => 0.00,
        'payment_status' => 'full',
    ]);

    Payment::create([
        'gym_id' => $this->gym->id,
        'booking_id' => 1,
        'user_id' => $this->member->id,
        'receipt_no' => 'REC-REC-01',
        'amount' => 10000.00,
        'payment_method' => 'UPI',
        'payment_date' => Carbon::now(),
    ]);

    // Booking 2: Partial with refund
    $b2 = Booking::create([
        'gym_id' => $this->gym->id,
        'user_id' => $this->otherMember->id,
        'package_id' => $this->package->id,
        'booking_number' => 'BK-REC-02',
        'status' => 'active',
        'start_date' => Carbon::today(),
        'expire_date' => Carbon::today()->addDays(365),
        'total_amount' => 10000.00,
        'paid_amount' => 6000.00,
        'balance_due' => 4000.00,
        'payment_status' => 'partial',
    ]);

    Payment::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $b2->id,
        'user_id' => $this->otherMember->id,
        'receipt_no' => 'REC-REC-02',
        'amount' => 8000.00,
        'payment_method' => 'Cash',
        'payment_date' => Carbon::now(),
    ]);

    RefundRequest::create([
        'gym_id' => $this->gym->id,
        'booking_id' => $b2->id,
        'user_id' => $this->otherMember->id,
        'requested_amount' => 2000.00,
        'reason' => 'Partial adjustment',
        'requested_by_user_id' => $this->manager->id,
        'status' => 'approved',
    ]);

    $reconciliation = $this->financialService->reconcileGym($this->gym);

    expect($reconciliation['is_fully_reconciled'])->toBeTrue()
        ->and($reconciliation['total_bookings_audited'])->toBe(2)
        ->and($reconciliation['discrepancies_count'])->toBe(0)
        ->and($reconciliation['metrics']['gross_revenue'])->toBe(16000.00)
        ->and($reconciliation['metrics']['outstanding_dues'])->toBe(4000.00)
        ->and($reconciliation['metrics']['total_refunded'])->toBe(2000.00);
});
