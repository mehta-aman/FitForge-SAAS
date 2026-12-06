<?php

declare(strict_types=1);

use App\Http\Controllers\SuperAdmin\DashboardController as SuperAdminDashboardController;
use App\Http\Controllers\SuperAdmin\DataExplorerController as SuperAdminDataExplorerController;
use App\Http\Controllers\SuperAdmin\ExerciseController as SuperAdminExerciseController;
use App\Http\Controllers\SuperAdmin\GymApplicationController as SuperAdminGymApplicationController;
use App\Http\Controllers\SuperAdmin\GymController as SuperAdminGymController;
use App\Http\Controllers\SuperAdmin\MemberController as SuperAdminMemberController;
use App\Http\Controllers\SuperAdmin\PackageController as SuperAdminPackageController;
use App\Http\Controllers\SuperAdmin\PlatformSettingController as SuperAdminPlatformSettingController;
use App\Http\Controllers\SuperAdmin\SaasBillingController as SuperAdminSaasBillingController;
use App\Http\Controllers\SuperAdmin\SaasPlanController as SuperAdminSaasPlanController;
use App\Http\Controllers\SuperAdmin\SaasSubscriptionController as SuperAdminSaasSubscriptionController;
use App\Http\Controllers\SuperAdmin\SecurityAuditController as SuperAdminSecurityAuditController;
use App\Http\Controllers\SuperAdmin\StaffController as SuperAdminStaffController;
use App\Http\Controllers\SuperAdmin\SupportTicketController as SuperAdminSupportTicketController;
use App\Http\Controllers\SuperAdminController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Super Admin Platform Console & Legacy Compatibility API Routes
|--------------------------------------------------------------------------
|
| Loaded by routes/web.php. All /super-admin/* console routes require both
| authentication and the EnsureSuperAdmin ('super_admin') middleware.
|
*/

Route::middleware(['auth', 'super_admin'])->prefix('super-admin')->name('super-admin.')->group(function () {
    // Overview & Platform Telemetry
    Route::get('/', [SuperAdminDashboardController::class, 'index'])->name('root');
    Route::get('dashboard', [SuperAdminDashboardController::class, 'index'])->name('dashboard');
    Route::get('analytics', [SuperAdminDashboardController::class, 'analytics'])->name('analytics');
    Route::get('activities', [SuperAdminDashboardController::class, 'activities'])->name('activities');

    // Facility Lifecycle & Directory Management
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

    // Gym Onboarding Applications
    Route::get('applications', [SuperAdminGymApplicationController::class, 'index'])->name('applications.index');
    Route::get('applications/{application}', [SuperAdminGymApplicationController::class, 'show'])->name('applications.show');
    Route::post('applications/{application}/verify-payment', [SuperAdminGymApplicationController::class, 'verifyPayment'])->name('applications.verify-payment');
    Route::post('applications/{application}/approve', [SuperAdminGymApplicationController::class, 'approve'])->name('applications.approve');
    Route::post('applications/{application}/reject', [SuperAdminGymApplicationController::class, 'reject'])->name('applications.reject');

    // Cross-Tenant Users, Staff, Members & Packages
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

    // B2B SaaS Plans, Subscriptions & Entitlements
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

    // Platform SaaS Billing & Revenue Ledger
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

    // Central Data Explorer & Compliance Exports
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

    // Central Master Exercise Library
    Route::get('exercises', [SuperAdminExerciseController::class, 'index'])->name('exercises.index');
    Route::post('exercises', [SuperAdminExerciseController::class, 'store'])->name('exercises.store');
    Route::put('exercises/{exercise}', [SuperAdminExerciseController::class, 'update'])->name('exercises.update');
    Route::delete('exercises/{exercise}', [SuperAdminExerciseController::class, 'destroy'])->name('exercises.destroy');

    // Platform Configuration, Feature Flags & Branding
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

    // Customer Support Operations
    Route::get('customer/tickets', [SuperAdminSupportTicketController::class, 'index'])->name('customer.tickets');
    Route::get('customer/tickets/{ticket}', [SuperAdminSupportTicketController::class, 'show'])->name('customer.tickets.show');
    Route::post('customer/tickets/{ticket}/reply', [SuperAdminSupportTicketController::class, 'reply'])->name('customer.tickets.reply');
    Route::post('customer/tickets/{ticket}/status', [SuperAdminSupportTicketController::class, 'updateStatus'])->name('customer.tickets.status');
    Route::post('customer/tickets/{ticket}/assign', [SuperAdminSupportTicketController::class, 'assign'])->name('customer.tickets.assign');
    Route::get('customer/communication', [SuperAdminSupportTicketController::class, 'communication'])->name('customer.communication');
    Route::get('customer/disputes', [SuperAdminSupportTicketController::class, 'disputes'])->name('customer.disputes');
    Route::get('customer/analytics', [SuperAdminSupportTicketController::class, 'analytics'])->name('customer.analytics');

    // Security, RBAC, Audit Logs & System Health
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

// Backward-compatible legacy Super Admin API endpoints (authorization enforced inside SuperAdminController)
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
