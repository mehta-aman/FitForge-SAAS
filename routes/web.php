<?php

use App\Http\Controllers\DashboardController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::inertia('kiosk', 'kiosk')->name('kiosk');
Route::inertia('design-system', 'design-system')->name('design-system');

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

// Kiosk Fast Check-In API (with Rule C initial payment enforcement)
Route::post('api/check-in', [DashboardController::class, 'checkIn'])->name('api.checkin');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::post('api/members', [DashboardController::class, 'storeMember'])->name('api.members.store');
    Route::post('api/payments', [DashboardController::class, 'recordPayment'])->name('api.payments.store');
    Route::post('api/refunds/action', [DashboardController::class, 'handleRefund'])->name('api.refunds.action');

    // Phase 4: Membership Lifecycle Endpoints (Renew, Freeze, Unfreeze, Packages)
    Route::post('api/memberships/renew', [DashboardController::class, 'renewMembership'])->name('api.memberships.renew');
    Route::post('api/memberships/freeze', [DashboardController::class, 'freezeMembership'])->name('api.memberships.freeze');
    Route::post('api/memberships/unfreeze', [DashboardController::class, 'unfreezeMembership'])->name('api.memberships.unfreeze');
    Route::post('api/packages', [DashboardController::class, 'storePackage'])->name('api.packages.store');
});

require __DIR__.'/settings.php';
