<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FacilityStaffController;
use App\Http\Controllers\GymRegistrationController;
use App\Http\Controllers\KioskController;
use App\Http\Controllers\WorkspaceController;
use App\Http\Controllers\InvitationAcceptanceController;
use App\Http\Controllers\PublicGymPortalController;
use App\Http\Controllers\RootDomainDispatcherController;
use App\Http\Controllers\SuperAdminController;
use App\Http\Controllers\SuperAdmin\DashboardController as SuperAdminDashboardController;
use App\Http\Controllers\SuperAdmin\GymController as SuperAdminGymController;
use App\Http\Controllers\SuperAdmin\MemberController as SuperAdminMemberController;
use App\Http\Controllers\SuperAdmin\StaffController as SuperAdminStaffController;
use App\Http\Controllers\SuperAdmin\PackageController as SuperAdminPackageController;
use App\Http\Controllers\SuperAdmin\SaasPlanController as SuperAdminSaasPlanController;
use App\Http\Controllers\SuperAdmin\SaasSubscriptionController as SuperAdminSaasSubscriptionController;
use App\Http\Controllers\SuperAdmin\SaasBillingController as SuperAdminSaasBillingController;
use App\Http\Controllers\SuperAdmin\DataExplorerController as SuperAdminDataExplorerController;
use App\Http\Controllers\SuperAdmin\ExerciseController as SuperAdminExerciseController;
use App\Http\Controllers\SuperAdmin\PlatformSettingController as SuperAdminPlatformSettingController;
use App\Http\Controllers\SuperAdmin\SupportTicketController as SuperAdminSupportTicketController;
use App\Http\Controllers\SuperAdmin\SecurityAuditController as SuperAdminSecurityAuditController;
use Illuminate\Support\Facades\Route;

// Smart Root Domain Dispatcher (Subdomain -> Gym Member Portal, Apex/Root -> SaaS Platform)
Route::get('/', [RootDomainDispatcherController::class, 'index'])->name('home');

// Multi-Tenant Turnstile & Attendance Kiosk System
Route::get('kiosk/demo', [KioskController::class, 'show'])->defaults('gymSlug', 'demo')->name('kiosk.demo');
Route::get('kiosk/{gym_slug}', [KioskController::class, 'show'])->name('kiosk.gym');
Route::get('kiosk', [KioskController::class, 'show'])->name('kiosk');

Route::inertia('design-system', 'design-system')->name('design-system');

// Step 7: Public Dedicated Gym Portal & Self-Registration ({slug}.fitforge.app / /gym/{slug})
Route::get('gym/{slug}', [PublicGymPortalController::class, 'show'])->name('gym.portal');
Route::post('gym/{slug}/join', [PublicGymPortalController::class, 'join'])->name('gym.join');
Route::post('gym/{slug}/request-access', [PublicGymPortalController::class, 'requestAccess'])->name('gym.request-access');

// Subdomain Direct Portal Actions ({subdomain}.fitforge.com/join & /request-access)
Route::post('join', [PublicGymPortalController::class, 'joinSubdomain'])->name('gym.subdomain.join');
Route::post('request-access', [PublicGymPortalController::class, 'requestAccessSubdomain'])->name('gym.subdomain.request-access');

// Step 5: Gym Onboarding & Registration Wizard
Route::get('register-gym', [GymRegistrationController::class, 'create'])->name('register-gym');
Route::post('register-gym', [GymRegistrationController::class, 'store'])->name('register-gym.store');
Route::get('register-gym/confirmation', [GymRegistrationController::class, 'success'])->name('register-gym.success');
Route::get('api/gyms/check-slug', [GymRegistrationController::class, 'checkSlug'])->name('api.gyms.check-slug');

// Step 1.6-C: Staff Invitations & Dual-Identity Acceptance Pipeline
Route::get('invitations/{token}', [InvitationAcceptanceController::class, 'show'])
    ->middleware(['throttle:invitation-view'])
    ->name('invitations.view');
Route::post('invitations/{token}/accept', [InvitationAcceptanceController::class, 'accept'])
    ->middleware(['throttle:invitation-action'])
    ->name('invitations.accept');
Route::post('invitations/{token}/decline', [InvitationAcceptanceController::class, 'decline'])
    ->middleware(['throttle:invitation-action'])
    ->name('invitations.decline');

// Step 1.6-C: Restricted "Application Under Review" screen for pending staff
Route::get('application-under-review', [InvitationAcceptanceController::class, 'underReview'])
    ->middleware(['auth'])
    ->name('application.under-review');

// Direct quick login helper for development & testing (strictly restricted to local and testing environments)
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
        $user = \App\Models\User::where('email', $email)->first()
            ?? \App\Models\User::where('email', 'admin@gmail.com')->first();
        if ($user && ($user->status ?? 'active') === 'active' && ($user->approval_status ?? 'approved') === 'approved') {
            auth()->login($user);
        }
        if ($role === 'superadmin' || ($user && $user->isSuperAdmin())) {
            return redirect()->route('super-admin.dashboard');
        }
        return redirect()->route('dashboard');
    })->name('quick-login');
}

// Kiosk Fast Check-In API (with multi-tenant isolation, Rule C initial payment enforcement & dues alerts)
Route::post('api/kiosk/check-in', [KioskController::class, 'checkIn'])->name('api.kiosk.checkin.global');
Route::post('api/kiosk/{gym_slug}/check-in', [KioskController::class, 'checkIn'])->name('api.kiosk.checkin.gym');
Route::post('api/check-in', [KioskController::class, 'checkIn'])->name('api.checkin');
Route::post('api/check-out', [DashboardController::class, 'checkOut'])->name('api.checkout');

// Authenticated user routes (Gym owners, staff, members, etc.)
Route::middleware(['auth'])->group(function () {
    // Phase 2.1: Canonical Dispatcher Route (Redirects to active role workspace)
    Route::get('dashboard', [WorkspaceController::class, 'dashboard'])->name('dashboard');
    Route::get('workspace', [WorkspaceController::class, 'dispatchWorkspace'])->name('workspace.dispatch');
    Route::get('workspaces', [WorkspaceController::class, 'dispatchWorkspace'])->name('workspaces.dispatch');

    // Phase 2.1: Dedicated Role Workspaces
    Route::get('workspace/owner', [WorkspaceController::class, 'owner'])->name('workspace.owner');
    Route::get('workspace/manager', [WorkspaceController::class, 'manager'])->name('workspace.manager');
    Route::get('workspace/trainer', [WorkspaceController::class, 'trainer'])->name('workspace.trainer');
    Route::get('workspace/member', [WorkspaceController::class, 'member'])->name('workspace.member');

    // URL aliases for navigation compatibility
    Route::get('workspaces/owner', [WorkspaceController::class, 'owner'])->name('workspaces.owner');
    Route::get('workspaces/manager', [WorkspaceController::class, 'manager'])->name('workspaces.manager');
    Route::get('workspaces/trainer', [WorkspaceController::class, 'trainer'])->name('workspaces.trainer');
    Route::get('workspaces/member', [WorkspaceController::class, 'member'])->name('workspaces.member');

    Route::get('receipt/{booking}', [DashboardController::class, 'showReceipt'])->name('receipt.show');
    Route::get('receipt/{booking}/pdf', [DashboardController::class, 'downloadReceiptPdf'])->name('receipt.pdf');

    // Exit Impersonation (Available to any authenticated user holding an impersonation session)
    Route::post('super-admin/exit-impersonation', [SuperAdminGymController::class, 'exitImpersonation'])->name('super-admin.exit-impersonation');
    Route::post('api/super-admin/exit-impersonation', [SuperAdminGymController::class, 'exitImpersonation'])->name('api.super-admin.exit-impersonation');

    // Step 1.6-D: Facility Staff Management & Invitations APIs
    Route::get('api/facility/staff', [FacilityStaffController::class, 'indexStaff'])->name('api.facility.staff.index');
    Route::put('api/facility/staff/{user}', [FacilityStaffController::class, 'updateStaff'])->name('api.facility.staff.update');
    Route::delete('api/facility/staff/{user}', [FacilityStaffController::class, 'destroyStaff'])->name('api.facility.staff.destroy');
    Route::post('api/facility/staff/{user}/approve', [FacilityStaffController::class, 'approveStaff'])->name('api.facility.staff.approve');
    Route::post('staff/{user}/approve', [FacilityStaffController::class, 'approveStaff'])->name('staff.approve');

    Route::get('api/facility/invitations', [FacilityStaffController::class, 'indexInvitations'])->name('api.facility.invitations.index');
    Route::post('api/facility/invitations', [FacilityStaffController::class, 'storeInvitation'])->name('api.facility.invitations.store');
    Route::post('api/facility/invitations/{uuid}/resend', [FacilityStaffController::class, 'resendInvitation'])->name('api.facility.invitations.resend');
    Route::delete('api/facility/invitations/{uuid}', [FacilityStaffController::class, 'destroyInvitation'])->name('api.facility.invitations.destroy');

    // Tenant / Facility Management APIs
    Route::post('api/facility/switch', [\App\Http\Controllers\FacilityContextController::class, 'switch'])->name('api.facility.switch');

    // Step 2.4-R: Explicit Trainer-Member Assignment Security APIs
    Route::get('api/facility/trainer-assignments', [\App\Http\Controllers\TrainerAssignmentController::class, 'index'])->name('api.facility.trainer-assignments.index');
    Route::post('api/facility/trainer-assignments', [\App\Http\Controllers\TrainerAssignmentController::class, 'store'])->name('api.facility.trainer-assignments.store');
    Route::delete('api/facility/trainer-assignments/{member}', [\App\Http\Controllers\TrainerAssignmentController::class, 'destroy'])->name('api.facility.trainer-assignments.destroy');

    // Milestone 4.2: Complete Member Management APIs
    Route::get('api/members', [\App\Http\Controllers\GymMemberController::class, 'index'])->name('api.members.index');
    Route::get('api/members/{user}', [\App\Http\Controllers\GymMemberController::class, 'show'])->name('api.members.show');
    Route::post('api/members', [\App\Http\Controllers\GymMemberController::class, 'store'])->name('api.members.store');
    Route::put('api/members/{user}', [\App\Http\Controllers\GymMemberController::class, 'update'])->name('api.members.update');
    Route::delete('api/members/{user}', [\App\Http\Controllers\GymMemberController::class, 'destroy'])->name('api.members.destroy');
    Route::post('api/members/{user}/approve', [\App\Http\Controllers\GymMemberController::class, 'approve'])->name('api.members.approve');
    Route::post('api/members/{user}/reject', [\App\Http\Controllers\GymMemberController::class, 'reject'])->name('api.members.reject');
    Route::match(['post', 'patch'], 'api/members/{user}/status', [\App\Http\Controllers\GymMemberController::class, 'updateStatus'])->name('api.members.status');
    Route::post('api/members/{user}/trainer', [\App\Http\Controllers\GymMemberController::class, 'assignTrainer'])->name('api.members.trainer.assign');
    Route::delete('api/members/{user}/trainer', [\App\Http\Controllers\GymMemberController::class, 'removeTrainer'])->name('api.members.trainer.remove');
    Route::get('api/settings/gym', [\App\Http\Controllers\GymConfigurationController::class, 'show'])->name('api.settings.gym.show');
    Route::post('api/settings/gym', [\App\Http\Controllers\GymConfigurationController::class, 'update'])->name('api.settings.gym.update');
    Route::post('api/settings/gym/membership-policy', [\App\Http\Controllers\GymConfigurationController::class, 'updateMembershipPolicy'])->name('api.settings.gym.membership-policy');
    Route::post('api/payments', [DashboardController::class, 'recordPayment'])->name('api.payments.store');
    Route::get('api/finance/export', [DashboardController::class, 'exportFinanceCsv'])->name('api.finance.export');
    Route::post('api/refunds/action', [DashboardController::class, 'handleRefund'])->name('api.refunds.action');
    Route::post('api/refunds/request', [DashboardController::class, 'storeRefundRequest'])->name('api.refunds.request');
    Route::post('api/refunds/assign', [DashboardController::class, 'assignRefund'])->name('api.refunds.assign');

    // Phase 4: Membership Lifecycle Endpoints (Renew, Freeze, Unfreeze, Packages)
    Route::post('api/memberships/renew', [DashboardController::class, 'renewMembership'])->name('api.memberships.renew');
    Route::post('api/memberships/freeze', [DashboardController::class, 'freezeMembership'])->name('api.memberships.freeze');
    Route::post('api/memberships/unfreeze', [DashboardController::class, 'unfreezeMembership'])->name('api.memberships.unfreeze');
    Route::post('api/packages', [DashboardController::class, 'storePackage'])->name('api.packages.store');
    Route::put('api/packages/{package}', [DashboardController::class, 'updatePackage'])->name('api.packages.update');
    Route::delete('api/packages/{package}', [DashboardController::class, 'destroyPackage'])->name('api.packages.destroy');

    // Athlete / Member "My Gym" Discovery & Join Request Endpoints
    Route::get('api/member/gym-directory', [\App\Http\Controllers\MemberGymController::class, 'directory'])->name('api.member.gym-directory');
    Route::get('api/member/my-gym-data', [\App\Http\Controllers\MemberGymController::class, 'myGymData'])->name('api.member.my-gym-data');
    Route::post('api/member/gyms/{gym}/request-join', [\App\Http\Controllers\MemberGymController::class, 'requestJoin'])->name('api.member.gyms.request-join');
    Route::post('api/member/gyms/{gym}/cancel-request', [\App\Http\Controllers\MemberGymController::class, 'cancelRequest'])->name('api.member.gyms.cancel-request');

    // Lost & Found Hub (Parity with lost-found.php)
    Route::post('api/lost-found', [DashboardController::class, 'storeLostFoundItem'])->name('api.lostfound.store');
    Route::post('api/lost-found/{item}/claim', [DashboardController::class, 'claimLostFoundItem'])->name('api.lostfound.claim');

    // Health & Measurements Ledger (Parity with profile.php)
    Route::post('api/measurements', [DashboardController::class, 'storeMeasurement'])->name('api.measurements.store');
    Route::delete('api/measurements/{measurement}', [DashboardController::class, 'destroyMeasurement'])->name('api.measurements.destroy');

    // Milestone 4: Workout Routine, Set Logging & Habit Endpoints
    Route::post('api/workouts/log-set', [DashboardController::class, 'logWorkoutSet'])->name('api.workouts.log-set');
    Route::post('api/tasks/toggle', [DashboardController::class, 'toggleTask'])->name('api.tasks.toggle');
    Route::get('api/workouts/splits', [DashboardController::class, 'getWorkoutSplits'])->name('api.workouts.splits.index');
    Route::post('api/workouts/splits', [DashboardController::class, 'storeWorkoutSplit'])->name('api.workouts.splits.store');
    Route::delete('api/workouts/splits/{split}', [DashboardController::class, 'destroyWorkoutSplit'])->name('api.workouts.splits.destroy');
    Route::post('api/member/active-split', [DashboardController::class, 'setMemberActiveSplit'])->name('api.member.active-split');

    // Platform Support Tickets (Tenant / Gym scoped)
    Route::get('api/support/tickets', [\App\Http\Controllers\SupportTicketController::class, 'index'])->name('api.support.tickets.index');
    Route::post('api/support/tickets', [\App\Http\Controllers\SupportTicketController::class, 'store'])->name('api.support.tickets.store');
    Route::get('api/support/tickets/{ticket}', [\App\Http\Controllers\SupportTicketController::class, 'show'])->name('api.support.tickets.show');
    Route::post('api/support/tickets/{ticket}/reply', [\App\Http\Controllers\SupportTicketController::class, 'reply'])->name('api.support.tickets.reply');
    Route::post('api/support/tickets/{ticket}/status', [\App\Http\Controllers\SupportTicketController::class, 'updateStatus'])->name('api.support.tickets.status');
    Route::post('api/support/tickets/{ticket}/assign', [\App\Http\Controllers\SupportTicketController::class, 'assign'])->name('api.support.tickets.assign');
});

// Dedicated FitForge Super Admin Platform Console (Protected by EnsureSuperAdmin)
Route::middleware(['auth', 'super_admin'])->prefix('super-admin')->name('super-admin.')->group(function () {
    // A. Overview
    Route::get('/', [SuperAdminDashboardController::class, 'index'])->name('root');
    Route::get('dashboard', [SuperAdminDashboardController::class, 'index'])->name('dashboard');
    Route::get('analytics', [SuperAdminDashboardController::class, 'analytics'])->name('analytics');
    Route::get('activities', [SuperAdminDashboardController::class, 'activities'])->name('activities');

    // B. Business Management
    Route::get('gyms', [SuperAdminGymController::class, 'index'])->name('gyms');
    Route::post('gyms', [SuperAdminGymController::class, 'store'])->name('gyms.store');
    Route::get('gyms/pending', [SuperAdminGymController::class, 'pending'])->name('gyms.pending');
    Route::get('gyms/{gym}', [SuperAdminGymController::class, 'show'])->name('gyms.show');
    Route::put('gyms/{gym}', [SuperAdminGymController::class, 'update'])->name('gyms.update');
    Route::post('gyms/{gym}/approve', [SuperAdminGymController::class, 'approve'])->name('gyms.approve');
    Route::post('gyms/{gym}/reject', [SuperAdminGymController::class, 'reject'])->name('gyms.reject');
    Route::post('gyms/{gym}/suspend', [SuperAdminGymController::class, 'suspend'])->name('gyms.suspend');
    Route::post('gyms/{gym}/reactivate', [SuperAdminGymController::class, 'reactivate'])->name('gyms.reactivate');
    Route::post('gyms/{gym}/regenerate-qr', [SuperAdminGymController::class, 'regenerateQr'])->name('gyms.regenerate-qr');
    Route::post('gyms/{gym}/impersonate', [SuperAdminGymController::class, 'impersonate'])->name('gyms.impersonate');

    // Gym Applications Lifecycle Management
    Route::get('applications', [\App\Http\Controllers\SuperAdmin\GymApplicationController::class, 'index'])->name('applications.index');
    Route::get('applications/{application}', [\App\Http\Controllers\SuperAdmin\GymApplicationController::class, 'show'])->name('applications.show');
    Route::post('applications/{application}/verify-payment', [\App\Http\Controllers\SuperAdmin\GymApplicationController::class, 'verifyPayment'])->name('applications.verify-payment');
    Route::post('applications/{application}/approve', [\App\Http\Controllers\SuperAdmin\GymApplicationController::class, 'approve'])->name('applications.approve');
    Route::post('applications/{application}/reject', [\App\Http\Controllers\SuperAdmin\GymApplicationController::class, 'reject'])->name('applications.reject');

    Route::get('owners', [SuperAdminGymController::class, 'owners'])->name('owners');
    Route::get('administrators', [SuperAdminGymController::class, 'administrators'])->name('administrators');

    Route::get('staff', [SuperAdminStaffController::class, 'index'])->name('staff');
    Route::put('staff/{user}', [SuperAdminStaffController::class, 'update'])->name('staff.update');

    Route::get('members', [SuperAdminMemberController::class, 'index'])->name('members');
    Route::get('members/{user}', [SuperAdminMemberController::class, 'show'])->name('members.show');
    Route::put('members/{user}', [SuperAdminMemberController::class, 'update'])->name('members.update');
    Route::get('memberships', [SuperAdminMemberController::class, 'memberships'])->name('memberships');

    Route::get('packages', [SuperAdminPackageController::class, 'index'])->name('packages');
    Route::put('packages/{package}', [SuperAdminPackageController::class, 'update'])->name('packages.update');

    // C. SaaS Management
    Route::get('saas', [SuperAdminSaasSubscriptionController::class, 'dashboard'])->name('saas');
    Route::get('saas/plans', [SuperAdminSaasPlanController::class, 'index'])->name('saas.plans');
    Route::post('saas/plans', [SuperAdminSaasPlanController::class, 'store'])->name('saas.plans.store');
    Route::put('saas/plans/{plan}', [SuperAdminSaasPlanController::class, 'update'])->name('saas.plans.update');
    Route::get('saas/subscriptions', [SuperAdminSaasSubscriptionController::class, 'index'])->name('saas.subscriptions');
    Route::get('saas/assignments', [SuperAdminSaasSubscriptionController::class, 'index'])->name('saas.assignments');
    Route::get('saas/trials', [SuperAdminSaasSubscriptionController::class, 'index'])->name('saas.trials');
    Route::get('saas/discounts', [SuperAdminSaasPlanController::class, 'index'])->name('saas.discounts');
    Route::get('saas/enterprise', [SuperAdminSaasPlanController::class, 'index'])->name('saas.enterprise');
    Route::get('saas/entitlements', [SuperAdminSaasPlanController::class, 'entitlements'])->name('saas.entitlements');
    Route::post('saas/subscriptions/assign', [SuperAdminSaasSubscriptionController::class, 'assign'])->name('saas.subscriptions.assign');
    Route::post('saas/subscriptions/{subscription}/extend-trial', [SuperAdminSaasSubscriptionController::class, 'extendTrial'])->name('saas.subscriptions.extend-trial');

    // D. Finance Management
    Route::get('finance', [SuperAdminSaasBillingController::class, 'dashboard'])->name('finance');
    Route::get('finance/payments', [SuperAdminSaasBillingController::class, 'payments'])->name('finance.payments');
    Route::post('finance/payments', [SuperAdminSaasBillingController::class, 'recordPayment'])->name('finance.payments.store');
    Route::get('finance/pending', [SuperAdminSaasBillingController::class, 'payments'])->name('finance.pending');
    Route::get('finance/overdue', [SuperAdminSaasBillingController::class, 'overdue'])->name('finance.overdue');
    Route::get('finance/verification', [SuperAdminSaasBillingController::class, 'payments'])->name('finance.verification');
    Route::get('finance/invoices', [SuperAdminSaasBillingController::class, 'invoices'])->name('finance.invoices');
    Route::get('finance/refunds', [SuperAdminSaasBillingController::class, 'refunds'])->name('finance.refunds');
    Route::get('finance/transactions', [SuperAdminSaasBillingController::class, 'payments'])->name('finance.transactions');
    Route::get('finance/reports', [SuperAdminSaasBillingController::class, 'reports'])->name('finance.reports');
    Route::get('finance/tax', [SuperAdminSaasBillingController::class, 'reports'])->name('finance.tax');

    // E. Central Data Management
    Route::get('data', [SuperAdminDataExplorerController::class, 'index'])->name('data');
    Route::get('data/explorer', [SuperAdminDataExplorerController::class, 'index'])->name('data.explorer');
    Route::get('data/gyms', [SuperAdminGymController::class, 'index'])->name('data.gyms');
    Route::get('data/members', [SuperAdminMemberController::class, 'index'])->name('data.members');
    Route::get('data/staff', [SuperAdminStaffController::class, 'index'])->name('data.staff');
    Route::get('data/export', [SuperAdminDataExplorerController::class, 'exportView'])->name('data.export');
    Route::get('data/export/gyms', [SuperAdminDataExplorerController::class, 'exportGymsCsv'])->name('data.export.gyms');
    Route::get('data/export/audit-logs', [SuperAdminDataExplorerController::class, 'exportAuditLogsCsv'])->name('data.export.audit-logs');
    Route::get('data/archived', [SuperAdminDataExplorerController::class, 'archived'])->name('data.archived');
    Route::get('data/retention', [SuperAdminDataExplorerController::class, 'retention'])->name('data.retention');

    // Central Master Exercise Library (Top-Level Platform Resource)
    Route::get('exercises', [SuperAdminExerciseController::class, 'index'])->name('exercises.index');
    Route::post('exercises', [SuperAdminExerciseController::class, 'store'])->name('exercises.store');
    Route::put('exercises/{exercise}', [SuperAdminExerciseController::class, 'update'])->name('exercises.update');
    Route::delete('exercises/{exercise}', [SuperAdminExerciseController::class, 'destroy'])->name('exercises.destroy');

    // F. Platform Management
    Route::get('platform/exercises', [SuperAdminExerciseController::class, 'index'])->name('platform.exercises');
    Route::post('platform/exercises', [SuperAdminExerciseController::class, 'store'])->name('platform.exercises.store');
    Route::put('platform/exercises/{exercise}', [SuperAdminExerciseController::class, 'update'])->name('platform.exercises.update');
    Route::delete('platform/exercises/{exercise}', [SuperAdminExerciseController::class, 'destroy'])->name('platform.exercises.destroy');
    Route::get('platform/feature-flags', [SuperAdminPlatformSettingController::class, 'featureFlags'])->name('platform.feature-flags');
    Route::post('platform/feature-flags', [SuperAdminPlatformSettingController::class, 'updateFeatureFlags'])->name('platform.feature-flags.update');
    Route::get('platform/announcements', [SuperAdminPlatformSettingController::class, 'announcements'])->name('platform.announcements');
    Route::post('platform/announcements', [SuperAdminPlatformSettingController::class, 'updateAnnouncement'])->name('platform.announcements.update');
    Route::get('platform/ai', [SuperAdminPlatformSettingController::class, 'aiManagement'])->name('platform.ai');
    Route::post('platform/ai', [SuperAdminPlatformSettingController::class, 'updateAiSettings'])->name('platform.ai.update');
    Route::get('platform/notifications', [SuperAdminPlatformSettingController::class, 'notifications'])->name('platform.notifications');
    Route::post('platform/notifications', [SuperAdminPlatformSettingController::class, 'updateNotificationTemplate'])->name('platform.notifications.update');
    Route::get('platform/domains', [SuperAdminPlatformSettingController::class, 'domains'])->name('platform.domains');
    Route::get('platform/branding', [SuperAdminPlatformSettingController::class, 'branding'])->name('platform.branding');
    Route::post('platform/branding', [SuperAdminPlatformSettingController::class, 'updateBranding'])->name('platform.branding.update');
    Route::get('platform/integrations', [SuperAdminPlatformSettingController::class, 'integrations'])->name('platform.integrations');
    Route::post('platform/integrations', [SuperAdminPlatformSettingController::class, 'updateIntegrations'])->name('platform.integrations.update');

    // G. Customer Operations
    Route::get('customer/tickets', [SuperAdminSupportTicketController::class, 'index'])->name('customer.tickets');
    Route::get('customer/tickets/{ticket}', [SuperAdminSupportTicketController::class, 'show'])->name('customer.tickets.show');
    Route::post('customer/tickets/{ticket}/reply', [SuperAdminSupportTicketController::class, 'reply'])->name('customer.tickets.reply');
    Route::post('customer/tickets/{ticket}/status', [SuperAdminSupportTicketController::class, 'updateStatus'])->name('customer.tickets.status');
    Route::post('customer/tickets/{ticket}/assign', [SuperAdminSupportTicketController::class, 'assign'])->name('customer.tickets.assign');
    Route::get('customer/communication', [SuperAdminSupportTicketController::class, 'communication'])->name('customer.communication');
    Route::get('customer/disputes', [SuperAdminSupportTicketController::class, 'disputes'])->name('customer.disputes');
    Route::get('customer/analytics', [SuperAdminSupportTicketController::class, 'analytics'])->name('customer.analytics');

    // H. Security & System
    Route::get('security/administrators', [SuperAdminSecurityAuditController::class, 'administrators'])->name('security.administrators');
    Route::post('security/administrators', [SuperAdminSecurityAuditController::class, 'storeAdministrator'])->name('security.administrators.store');
    Route::post('security/administrators/{user}/toggle', [SuperAdminSecurityAuditController::class, 'toggleAdministratorStatus'])->name('security.administrators.toggle');
    Route::get('security/roles', [SuperAdminSecurityAuditController::class, 'roles'])->name('security.roles');
    Route::get('security/logins', [SuperAdminSecurityAuditController::class, 'logins'])->name('security.logins');
    Route::get('security/monitoring', [SuperAdminSecurityAuditController::class, 'monitoring'])->name('security.monitoring');
    Route::get('security/audit-logs', [SuperAdminSecurityAuditController::class, 'auditLogs'])->name('security.audit-logs');
    Route::get('security/backups', [SuperAdminSecurityAuditController::class, 'backups'])->name('security.backups');
    Route::get('security/health', [SuperAdminSecurityAuditController::class, 'health'])->name('security.health');
    Route::get('security/settings', [SuperAdminSecurityAuditController::class, 'settings'])->name('security.settings');
    Route::post('security/settings', [SuperAdminSecurityAuditController::class, 'updateSettings'])->name('security.settings.update');
});

// Backward compatibility API endpoints for existing test suites
Route::middleware(['auth'])->group(function () {
    Route::get('super-admin/gyms', [SuperAdminGymController::class, 'index'])->middleware(['super_admin'])->name('super-admin.gyms');
    Route::post('api/super-admin/gyms', [SuperAdminController::class, 'storeGym'])->name('api.super-admin.gyms.store');
    Route::post('api/super-admin/gyms/{gym}/approve', [SuperAdminController::class, 'approve'])->name('api.super-admin.gyms.approve');
    Route::post('api/super-admin/gyms/{gym}/reject', [SuperAdminController::class, 'reject'])->name('api.super-admin.gyms.reject');
    Route::post('api/super-admin/gyms/{gym}/suspend', [SuperAdminController::class, 'suspend'])->name('api.super-admin.gyms.suspend');
    Route::post('api/super-admin/gyms/{gym}/reactivate', [SuperAdminController::class, 'reactivate'])->name('api.super-admin.gyms.reactivate');
    Route::put('api/super-admin/gyms/{gym}', [SuperAdminController::class, 'updateGym'])->name('api.super-admin.gyms.update');
    Route::post('api/super-admin/gyms/{gym}/subscription', [SuperAdminController::class, 'updateSubscription'])->name('api.super-admin.gyms.subscription');
    Route::post('api/super-admin/gyms/{gym}/saas-payment', [SuperAdminController::class, 'recordSaasPayment'])->name('api.super-admin.gyms.saas-payment');
    Route::post('api/super-admin/gyms/{gym}/regenerate-qr', [SuperAdminController::class, 'regenerateQrToken'])->name('api.super-admin.gyms.regenerate-qr');
    Route::post('api/super-admin/gyms/{gym}/impersonate', [SuperAdminController::class, 'impersonate'])->name('api.super-admin.gyms.impersonate');
    Route::post('api/super-admin/broadcast', [SuperAdminController::class, 'broadcast'])->name('api.super-admin.broadcast');
    Route::post('api/super-admin/feature-flags', [SuperAdminController::class, 'updateFeatureFlags'])->name('api.super-admin.feature-flags');
    Route::get('api/super-admin/export/gyms', [SuperAdminController::class, 'exportGymsCsv'])->name('api.super-admin.export.gyms');
    Route::get('api/super-admin/export/audit-logs', [SuperAdminController::class, 'exportAuditLogsCsv'])->name('api.super-admin.export.audit-logs');
    Route::post('api/super-admin/master-exercises', [SuperAdminController::class, 'storeMasterExercise'])->name('api.super-admin.master-exercises.store');
    Route::put('api/super-admin/master-exercises/{exercise}', [SuperAdminController::class, 'updateMasterExercise'])->name('api.super-admin.master-exercises.update');
    Route::delete('api/super-admin/master-exercises/{exercise}', [SuperAdminController::class, 'destroyMasterExercise'])->name('api.super-admin.master-exercises.destroy');
});

require __DIR__.'/settings.php';
