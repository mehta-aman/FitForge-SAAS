<?php

declare(strict_types=1);

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GymRegistrationController;
use App\Http\Controllers\InvitationAcceptanceController;
use App\Http\Controllers\KioskController;
use App\Http\Controllers\PublicGymPortalController;
use App\Http\Controllers\RootDomainDispatcherController;
use App\Models\User;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Web, Portal, Kiosk & Route Module Entrypoint
|--------------------------------------------------------------------------
|
| Defines unauthenticated platform entry routes (SaaS landing, gym portals,
| onboarding wizard, reception kiosk, and staff invitation acceptance),
| then loads modular route files for workspaces, Super Admin, and settings.
|
*/

// Smart Root Domain Dispatcher (tenant subdomain/custom domain -> Gym Portal, platform root -> SaaS Landing)
Route::get('/', [RootDomainDispatcherController::class, 'index'])->name('home');

// Multi-Tenant Turnstile & Reception Attendance Kiosk
Route::get('kiosk/demo', [KioskController::class, 'show'])->defaults('gymSlug', 'demo')->name('kiosk.demo');
Route::get('kiosk/scan/{qr_token}', [KioskController::class, 'showScanPage'])->middleware(['auth'])->name('kiosk.scan');
Route::get('kiosk/{gym_slug}', [KioskController::class, 'show'])->name('kiosk.gym');
Route::get('kiosk', [KioskController::class, 'show'])->name('kiosk');

Route::inertia('design-system', 'design-system')->name('design-system');

// Dedicated Public Gym Portals & Self-Enrollment (/gym/{slug} and subdomain root actions)
Route::get('gym/{slug}', [PublicGymPortalController::class, 'show'])->name('gym.portal');
Route::post('gym/{slug}/join', [PublicGymPortalController::class, 'join'])->name('gym.join');
Route::post('gym/{slug}/request-access', [PublicGymPortalController::class, 'requestAccess'])->name('gym.request-access');

Route::post('join', [PublicGymPortalController::class, 'joinSubdomain'])->name('gym.subdomain.join');
Route::post('request-access', [PublicGymPortalController::class, 'requestAccessSubdomain'])->name('gym.subdomain.request-access');

// B2B SaaS Gym Onboarding & Registration Wizard
Route::get('register-gym', [GymRegistrationController::class, 'create'])->name('register-gym');
Route::post('register-gym', [GymRegistrationController::class, 'store'])->name('register-gym.store');
Route::get('register-gym/confirmation', [GymRegistrationController::class, 'success'])->name('register-gym.success');
Route::get('api/gyms/check-slug', [GymRegistrationController::class, 'checkSlug'])->name('api.gyms.check-slug');

// Staff Invitations & Pending Approval Gate
Route::get('invitations/{token}', [InvitationAcceptanceController::class, 'show'])
    ->middleware(['throttle:invitation-view'])
    ->name('invitations.view');
Route::post('invitations/{token}/accept', [InvitationAcceptanceController::class, 'accept'])
    ->middleware(['throttle:invitation-action'])
    ->name('invitations.accept');
Route::post('invitations/{token}/decline', [InvitationAcceptanceController::class, 'decline'])
    ->middleware(['throttle:invitation-action'])
    ->name('invitations.decline');

Route::get('application-under-review', [InvitationAcceptanceController::class, 'underReview'])
    ->middleware(['auth'])
    ->name('application.under-review');

// Development & Testing Quick-Login Helper (never registered in production)
if (app()->environment(['local', 'testing'])) {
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
        $user = User::where('email', $email)->first()
            ?? User::where('email', 'admin@gmail.com')->first();

        if ($user && ($user->status ?? 'active') === 'active' && ($user->approval_status ?? 'approved') === 'approved') {
            auth()->login($user);
        }

        if ($role === 'superadmin' || ($user && $user->isSuperAdmin())) {
            return redirect()->route('super-admin.dashboard');
        }

        return redirect()->route('dashboard');
    })->name('quick-login');
}

// Kiosk Fast Check-In / Check-Out & Real-Time Sync APIs
Route::get('api/kiosk/{gym_slug}/live', [KioskController::class, 'live'])->name('api.kiosk.live');
Route::post('api/kiosk/scan-gym-qr', [KioskController::class, 'scanGymQr'])->middleware(['auth'])->name('api.kiosk.scan-gym-qr');
Route::post('api/kiosk/check-in', [KioskController::class, 'checkIn'])->name('api.kiosk.checkin.global');
Route::post('api/kiosk/{gym_slug}/check-in', [KioskController::class, 'checkIn'])->name('api.kiosk.checkin.gym');
Route::post('api/check-in', [KioskController::class, 'checkIn'])->name('api.checkin');
Route::post('api/check-out', [DashboardController::class, 'checkOut'])->name('api.checkout');

// Modular Route Surfaces
require __DIR__.'/workspace.php';
require __DIR__.'/super_admin.php';
require __DIR__.'/settings.php';
