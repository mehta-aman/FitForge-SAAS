<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GymRegistrationController;
use App\Http\Controllers\PublicGymPortalController;
use App\Http\Controllers\SuperAdminController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::inertia('kiosk', 'kiosk')->name('kiosk');
Route::inertia('design-system', 'design-system')->name('design-system');

// Step 7: Public Dedicated Gym Portal & Self-Registration ({slug}.fitforge.app / /gym/{slug})
Route::get('gym/{slug}', [PublicGymPortalController::class, 'show'])->name('gym.portal');
Route::post('gym/{slug}/join', [PublicGymPortalController::class, 'join'])->name('gym.join');

// Step 5: Gym Onboarding & Registration Wizard
Route::get('register-gym', [GymRegistrationController::class, 'create'])->name('register-gym');
Route::post('register-gym', [GymRegistrationController::class, 'store'])->name('register-gym.store');
Route::get('register-gym/confirmation', [GymRegistrationController::class, 'success'])->name('register-gym.success');

// Direct quick login helper for development & testing
Route::get('quick-login/{role}', function (string $role) {
    $emailMap = [
        'owner' => 'amanmehta519@gmail.com',
        'admin' => 'admin@gmail.com',
        'mehta' => 'amanmehta2305@gmail.com',
        'manager' => 'manager@fitforge.com',
        'trainer' => 'trainer@fitforge.com',
        'staff' => 'staff@fitforge.com',
        'member' => 'member@fitforge.com',
        'superadmin' => 'superadmin@fitforge.com',
    ];
    $email = $emailMap[$role] ?? 'amanmehta519@gmail.com';
    $user = \App\Models\User::where('email', $email)->first()
        ?? \App\Models\User::where('email', 'admin@gmail.com')->first();
    if ($user) {
        auth()->login($user);
    }
    return redirect()->route('dashboard');
})->name('quick-login');

// Kiosk Fast Check-In API (with Rule C initial payment enforcement & dues alerts)
Route::post('api/check-in', [DashboardController::class, 'checkIn'])->name('api.checkin');
Route::post('api/check-out', [DashboardController::class, 'checkOut'])->name('api.checkout');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('receipt/{booking}', [DashboardController::class, 'showReceipt'])->name('receipt.show');
    Route::get('receipt/{booking}/pdf', [DashboardController::class, 'downloadReceiptPdf'])->name('receipt.pdf');

    // Step 6: Super Admin Tenant Governance & Provisioning
    Route::get('super-admin/gyms', [SuperAdminController::class, 'index'])->name('super-admin.gyms');
    Route::post('api/super-admin/gyms/{gym}/approve', [SuperAdminController::class, 'approve'])->name('api.super-admin.gyms.approve');
    Route::post('api/super-admin/gyms/{gym}/reject', [SuperAdminController::class, 'reject'])->name('api.super-admin.gyms.reject');

    Route::post('api/members', [DashboardController::class, 'storeMember'])->name('api.members.store');
    Route::post('api/payments', [DashboardController::class, 'recordPayment'])->name('api.payments.store');
    Route::post('api/refunds/action', [DashboardController::class, 'handleRefund'])->name('api.refunds.action');
    Route::post('api/refunds/request', [DashboardController::class, 'storeRefundRequest'])->name('api.refunds.request');
    Route::post('api/refunds/assign', [DashboardController::class, 'assignRefund'])->name('api.refunds.assign');

    // Phase 4: Membership Lifecycle Endpoints (Renew, Freeze, Unfreeze, Packages)
    Route::post('api/memberships/renew', [DashboardController::class, 'renewMembership'])->name('api.memberships.renew');
    Route::post('api/memberships/freeze', [DashboardController::class, 'freezeMembership'])->name('api.memberships.freeze');
    Route::post('api/memberships/unfreeze', [DashboardController::class, 'unfreezeMembership'])->name('api.memberships.unfreeze');
    Route::post('api/packages', [DashboardController::class, 'storePackage'])->name('api.packages.store');

    // Lost & Found Hub (Parity with lost-found.php)
    Route::post('api/lost-found', [DashboardController::class, 'storeLostFoundItem'])->name('api.lostfound.store');
    Route::post('api/lost-found/{item}/claim', [DashboardController::class, 'claimLostFoundItem'])->name('api.lostfound.claim');

    // Health & Measurements Ledger (Parity with profile.php)
    Route::post('api/measurements', [DashboardController::class, 'storeMeasurement'])->name('api.measurements.store');
    Route::delete('api/measurements/{measurement}', [DashboardController::class, 'destroyMeasurement'])->name('api.measurements.destroy');
});

require __DIR__.'/settings.php';
