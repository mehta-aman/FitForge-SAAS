<?php

use App\Http\Controllers\DashboardController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::inertia('kiosk', 'kiosk')->name('kiosk');
Route::inertia('design-system', 'design-system')->name('design-system');

// Kiosk Fast Check-In API
Route::post('api/check-in', [DashboardController::class, 'checkIn'])->name('api.checkin');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::post('api/members', [DashboardController::class, 'storeMember'])->name('api.members.store');
    Route::post('api/payments', [DashboardController::class, 'recordPayment'])->name('api.payments.store');
    Route::post('api/refunds/action', [DashboardController::class, 'handleRefund'])->name('api.refunds.action');
});

require __DIR__.'/settings.php';
