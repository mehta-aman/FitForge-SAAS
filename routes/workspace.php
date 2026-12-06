<?php

declare(strict_types=1);

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FacilityContextController;
use App\Http\Controllers\FacilityStaffController;
use App\Http\Controllers\GymConfigurationController;
use App\Http\Controllers\GymMemberController;
use App\Http\Controllers\MemberGymController;
use App\Http\Controllers\MemberHabitController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\SuperAdmin\GymController as SuperAdminGymController;
use App\Http\Controllers\SupportTicketController;
use App\Http\Controllers\TrainerAssignmentController;
use App\Http\Controllers\WorkspaceController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Authenticated Tenant Workspace & Operational API Routes
|--------------------------------------------------------------------------
|
| Loaded by routes/web.php inside the standard web/tenant middleware stack.
| Covers role workspaces, official receipts, facility context switching,
| member & staff management, POS finance, fitness tracking, and support.
|
*/

Route::middleware(['auth'])->group(function () {
    // ----------------------------------------------------------------------
    // Role Workspace Dispatchers & Views
    // ----------------------------------------------------------------------
    Route::get('dashboard', [WorkspaceController::class, 'dashboard'])->name('dashboard');
    Route::get('workspace', [WorkspaceController::class, 'dispatchWorkspace'])->name('workspace.dispatch');
    Route::get('workspaces', [WorkspaceController::class, 'dispatchWorkspace'])->name('workspaces.dispatch');

    Route::get('workspace/owner', [WorkspaceController::class, 'owner'])->name('workspace.owner');
    Route::get('workspace/manager', [WorkspaceController::class, 'manager'])->name('workspace.manager');
    Route::get('workspace/trainer', [WorkspaceController::class, 'trainer'])->name('workspace.trainer');
    Route::get('workspace/member', [WorkspaceController::class, 'member'])->name('workspace.member');

    // Plural workspace aliases preserved for navigation & bookmark compatibility
    Route::get('workspaces/owner', [WorkspaceController::class, 'owner'])->name('workspaces.owner');
    Route::get('workspaces/manager', [WorkspaceController::class, 'manager'])->name('workspaces.manager');
    Route::get('workspaces/trainer', [WorkspaceController::class, 'trainer'])->name('workspaces.trainer');
    Route::get('workspaces/member', [WorkspaceController::class, 'member'])->name('workspaces.member');

    // ----------------------------------------------------------------------
    // Official Receipts & Support Impersonation Exit
    // ----------------------------------------------------------------------
    Route::get('receipt/{booking}', [DashboardController::class, 'showReceipt'])->name('receipt.show');
    Route::get('receipt/{booking}/pdf', [DashboardController::class, 'downloadReceiptPdf'])->name('receipt.pdf');

    // Must remain accessible to any authenticated session holding an impersonation token
    Route::post('super-admin/exit-impersonation', [SuperAdminGymController::class, 'exitImpersonation'])->name('super-admin.exit-impersonation');
    Route::post('api/super-admin/exit-impersonation', [SuperAdminGymController::class, 'exitImpersonation'])->name('api.super-admin.exit-impersonation');

    // ----------------------------------------------------------------------
    // Facility Context, Staff Roster & Invitations
    // ----------------------------------------------------------------------
    Route::post('api/facility/switch', [FacilityContextController::class, 'switch'])->name('api.facility.switch');

    Route::get('api/facility/staff', [FacilityStaffController::class, 'indexStaff'])->name('api.facility.staff.index');
    Route::put('api/facility/staff/{user}', [FacilityStaffController::class, 'updateStaff'])->name('api.facility.staff.update');
    Route::delete('api/facility/staff/{user}', [FacilityStaffController::class, 'destroyStaff'])->name('api.facility.staff.destroy');
    Route::post('api/facility/staff/{user}/approve', [FacilityStaffController::class, 'approveStaff'])->name('api.facility.staff.approve');
    Route::post('staff/{user}/approve', [FacilityStaffController::class, 'approveStaff'])->name('staff.approve');

    Route::get('api/facility/invitations', [FacilityStaffController::class, 'indexInvitations'])->name('api.facility.invitations.index');
    Route::post('api/facility/invitations', [FacilityStaffController::class, 'storeInvitation'])->name('api.facility.invitations.store');
    Route::post('api/facility/invitations/{uuid}/resend', [FacilityStaffController::class, 'resendInvitation'])->name('api.facility.invitations.resend');
    Route::delete('api/facility/invitations/{uuid}', [FacilityStaffController::class, 'destroyInvitation'])->name('api.facility.invitations.destroy');

    // ----------------------------------------------------------------------
    // Trainer-Member Assignments
    // ----------------------------------------------------------------------
    Route::get('api/facility/trainer-assignments', [TrainerAssignmentController::class, 'index'])->name('api.facility.trainer-assignments.index');
    Route::post('api/facility/trainer-assignments', [TrainerAssignmentController::class, 'store'])->name('api.facility.trainer-assignments.store');
    Route::delete('api/facility/trainer-assignments/{member}', [TrainerAssignmentController::class, 'destroy'])->name('api.facility.trainer-assignments.destroy');

    // ----------------------------------------------------------------------
    // Member Management & Gym Configuration
    // ----------------------------------------------------------------------
    Route::get('api/members', [GymMemberController::class, 'index'])->name('api.members.index');
    Route::get('api/members/{user}', [GymMemberController::class, 'show'])->name('api.members.show');
    Route::post('api/members', [GymMemberController::class, 'store'])->name('api.members.store');
    Route::put('api/members/{user}', [GymMemberController::class, 'update'])->name('api.members.update');
    Route::delete('api/members/{user}', [GymMemberController::class, 'destroy'])->name('api.members.destroy');
    Route::post('api/members/{user}/approve', [GymMemberController::class, 'approve'])->name('api.members.approve');
    Route::post('api/members/{user}/reject', [GymMemberController::class, 'reject'])->name('api.members.reject');
    Route::match(['post', 'patch'], 'api/members/{user}/status', [GymMemberController::class, 'updateStatus'])->name('api.members.status');
    Route::post('api/members/{user}/trainer', [GymMemberController::class, 'assignTrainer'])->name('api.members.trainer.assign');
    Route::delete('api/members/{user}/trainer', [GymMemberController::class, 'removeTrainer'])->name('api.members.trainer.remove');

    Route::get('api/settings/gym', [GymConfigurationController::class, 'show'])->name('api.settings.gym.show');
    Route::post('api/settings/gym', [GymConfigurationController::class, 'update'])->name('api.settings.gym.update');
    Route::post('api/settings/gym/membership-policy', [GymConfigurationController::class, 'updateMembershipPolicy'])->name('api.settings.gym.membership-policy');

    // ----------------------------------------------------------------------
    // POS Finance, Refunds, Packages & Membership Lifecycle
    // ----------------------------------------------------------------------
    Route::post('api/payments', [DashboardController::class, 'recordPayment'])->name('api.payments.store');
    Route::get('api/finance/export', [DashboardController::class, 'exportFinanceCsv'])->name('api.finance.export');
    Route::post('api/refunds/action', [DashboardController::class, 'handleRefund'])->name('api.refunds.action');
    Route::post('api/refunds/request', [DashboardController::class, 'storeRefundRequest'])->name('api.refunds.request');
    Route::post('api/refunds/assign', [DashboardController::class, 'assignRefund'])->name('api.refunds.assign');

    Route::post('api/memberships/renew', [DashboardController::class, 'renewMembership'])->name('api.memberships.renew');
    Route::post('api/memberships/freeze', [DashboardController::class, 'freezeMembership'])->name('api.memberships.freeze');
    Route::post('api/memberships/unfreeze', [DashboardController::class, 'unfreezeMembership'])->name('api.memberships.unfreeze');

    Route::post('api/packages', [DashboardController::class, 'storePackage'])->name('api.packages.store');
    Route::put('api/packages/{package}', [DashboardController::class, 'updatePackage'])->name('api.packages.update');
    Route::delete('api/packages/{package}', [DashboardController::class, 'destroyPackage'])->name('api.packages.destroy');

    // ----------------------------------------------------------------------
    // Athlete / Member Discovery & Join Requests
    // ----------------------------------------------------------------------
    Route::get('api/member/gym-directory', [MemberGymController::class, 'directory'])->name('api.member.gym-directory');
    Route::get('api/member/my-gym-data', [MemberGymController::class, 'myGymData'])->name('api.member.my-gym-data');
    Route::post('api/member/gyms/{gym}/request-join', [MemberGymController::class, 'requestJoin'])->name('api.member.gyms.request-join');
    Route::post('api/member/gyms/{gym}/cancel-request', [MemberGymController::class, 'cancelRequest'])->name('api.member.gyms.cancel-request');

    // ----------------------------------------------------------------------
    // Operations, Biometrics, Workouts & Training Splits
    // ----------------------------------------------------------------------
    Route::post('api/lost-found', [DashboardController::class, 'storeLostFoundItem'])->name('api.lostfound.store');
    Route::post('api/lost-found/{item}/claim', [DashboardController::class, 'claimLostFoundItem'])->name('api.lostfound.claim');

    Route::post('api/measurements', [DashboardController::class, 'storeMeasurement'])->name('api.measurements.store');
    Route::delete('api/measurements/{measurement}', [DashboardController::class, 'destroyMeasurement'])->name('api.measurements.destroy');

    Route::post('api/workouts/log-set', [DashboardController::class, 'logWorkoutSet'])->name('api.workouts.log-set');
    Route::post('api/tasks/toggle', [DashboardController::class, 'toggleTask'])->name('api.tasks.toggle');
    Route::post('api/member/habits', [MemberHabitController::class, 'store'])->name('api.member.habits.store');
    Route::put('api/member/habits/{habit}', [MemberHabitController::class, 'update'])->name('api.member.habits.update');
    Route::delete('api/member/habits/{habit}', [MemberHabitController::class, 'destroy'])->name('api.member.habits.destroy');
    Route::get('api/workouts/splits', [DashboardController::class, 'getWorkoutSplits'])->name('api.workouts.splits.index');
    Route::post('api/workouts/splits', [DashboardController::class, 'storeWorkoutSplit'])->name('api.workouts.splits.store');
    Route::delete('api/workouts/splits/{split}', [DashboardController::class, 'destroyWorkoutSplit'])->name('api.workouts.splits.destroy');
    Route::post('api/member/active-split', [DashboardController::class, 'setMemberActiveSplit'])->name('api.member.active-split');
    Route::patch('api/user/birthdate', [ProfileController::class, 'updateBirthdate'])->name('api.user.birthdate.update');
    Route::post('api/user/dismiss-greeting', [ProfileController::class, 'dismissGreeting'])->name('api.user.greeting.dismiss');

    // ----------------------------------------------------------------------
    // Platform Support Tickets (Tenant-Scoped)
    // ----------------------------------------------------------------------
    Route::get('api/support/tickets', [SupportTicketController::class, 'index'])->name('api.support.tickets.index');
    Route::post('api/support/tickets', [SupportTicketController::class, 'store'])->name('api.support.tickets.store');
    Route::get('api/support/tickets/{ticket}', [SupportTicketController::class, 'show'])->name('api.support.tickets.show');
    Route::post('api/support/tickets/{ticket}/reply', [SupportTicketController::class, 'reply'])->name('api.support.tickets.reply');
    Route::post('api/support/tickets/{ticket}/status', [SupportTicketController::class, 'updateStatus'])->name('api.support.tickets.status');
    Route::post('api/support/tickets/{ticket}/assign', [SupportTicketController::class, 'assign'])->name('api.support.tickets.assign');
});
