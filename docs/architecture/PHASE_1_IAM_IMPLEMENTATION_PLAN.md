# FitForge — Phase 1: IAM Implementation Plan

**Document Reference:** `docs/architecture/PHASE_1_IAM_IMPLEMENTATION_PLAN.md`  
**Execution Timestamp:** 2026-11-19T22:56:00+05:30  
**Role:** Principal Laravel Architect, Senior Identity & Access Management Engineer, Multi-Tenant SaaS Security Architect & Technical Auditor  
**Authorization Scope:** Phase 1, Step 1.1 ONLY — Step-by-Step Implementation Planning (No code modifications under this authorization)  
**Status:** **READY FOR INDEPENDENT HUMAN AUTHORIZATION**

---

## 1. Plan Overview & Architectural Philosophy

This document outlines the execution roadmap for **Phase 1: Identity & Access Management (IAM)**. The plan decomposes the target architecture defined in `docs/architecture/PHASE_1_IAM_ARCHITECTURE_ASSESSMENT.md` into discrete, dependency-aware, and independently reviewable steps.

### Core Governance Rules:
1. **Separately Authorizable Steps:** No step may be executed without explicit user authorization for that specific step number.
2. **Zero Destabilization of Phase 0:** Every step must maintain 100% pass rates across all 114 Phase 0 security tests and all 303 application feature tests.
3. **Fail-Closed & Deny-by-Default:** All newly introduced endpoints, middleware, and services must default to fail-closed authorization.
4. **Preservation of Baseline:** The 56 tracked baseline modifications and 63 untracked files must remain preserved without arbitrary Git resets.
5. **VULN-01 Remediation:** The unauthenticated `/quick-login/{role}` backdoor is prioritized for immediate remediation in Step 1.2 before functional IAM enhancements commence.

---

## 2. Sequence of Implementation Steps

```mermaid
flowchart TD
    S12["Step 1.2: VULN-01 Remediation & Seeder Alignment"] --> S13["Step 1.3: Context-Aware Role Resolution Engine"]
    S13 --> S14["Step 1.4: Global Identity & Multi-Facility Registration"]
    S14 --> S15["Step 1.5: Active Facility Switcher & Session Security"]
    S15 --> S16["Step 1.6: Staff Invitation & Onboarding Lifecycle"]
    S16 --> S17["Step 1.7: Automated IAM Security & Regression Suite"]
    S17 --> S18["Step 1.8: Final Phase 1 Handover & Phase 2 Readiness"]
```

---

## 3. Detailed Step-by-Step Implementation Specifications

### Step 1.2: VULN-01 Production Blocker Remediation & Seeder Alignment

#### Objective
Eliminate the pre-production security vulnerability in `/quick-login/{role}` by wrapping it in an environment guard, and align `DatabaseSeeder.php` with the Option A financial policy.

#### Files & Components Affected
- `routes/web.php` [lines 44–65]
- `database/seeders/DatabaseSeeder.php` [lines 249–253]

#### Dependencies
- None. Prerequisite for all subsequent Phase 1 steps.

#### Implementation Specification
1. **VULN-01 Environment Check:**
   Wrap the `/quick-login/{role}` route definition in [routes/web.php](file:///Users/amanmehta/Desktop/FitForge/routes/web.php#L44-L65):
   ```php
   if (app()->environment('local', 'testing')) {
       Route::get('quick-login/{role}', function (string $role) {
           // existing helper logic preserved for test suites and local dev
       })->name('quick-login');
   }
   ```
2. **Seeder Option A Alignment:**
   In [database/seeders/DatabaseSeeder.php](file:///Users/amanmehta/Desktop/FitForge/database/seeders/DatabaseSeeder.php#L249-L253), remove `refunds.approve`, `refunds.reject`, and `refunds.process` from the `gym_manager` permission sync. Replace with `refunds.view_assigned` and `refunds.request`.

#### Security Considerations
- Prevents remote unauthorized account compromise in staging and production environments.
- Enforces defense-in-depth alignment between Spatie permissions and Option A service-layer guards.

#### Data Migration Requirements
- None.

#### Tests Required
- `tests/Feature/Phase0SecurityHardeningTest.php` (verify quick-login behavior in testing).
- Add test verifying that quick-login returns 404 in simulated production environment (`$this->app->detectEnvironment(fn () => 'production')`).

#### Acceptance Criteria
- Quick-login remains accessible in `local` and `testing` environments.
- Quick-login returns HTTP 404 in `production`.
- `DatabaseSeeder` does not assign refund approval/execution permissions to managers.
- All 303 feature tests pass.

#### Rollback & Preservation
- Revert changes to `routes/web.php` and `database/seeders/DatabaseSeeder.php`.

---

### Step 1.3: Role Normalization & Context-Aware Authorization Engine

#### Objective
Normalize Spatie role names to canonical standards (`owner`, `manager`, `trainer`, `floor_staff`, `member`), and decouple authorization checks from the global scalar `users.role` by introducing tenant-context-aware role resolution.

#### Files & Components Affected
- `app/Models/User.php`
- `app/Http/Controllers/DashboardController.php`
- `database/seeders/DatabaseSeeder.php`
- `app/Http/Controllers/SuperAdmin/GymController.php`

#### Dependencies
- Step 1.2 completed.

#### Implementation Specification
1. **Canonical Spatie Role Provisioning:**
   Ensure Spatie team roles are provisioned with clean canonical names (`owner`, `manager`, `trainer`, `floor_staff`, `member`). Retain backward-compatible alias mappings for legacy role names (`gym_owner` -> `owner`, `gym_manager` -> `manager`).
2. **Dynamic Context-Aware Role Resolution in `User.php`:**
   Implement `currentRole(): string` on `User.php`:
   - Checks if user is `super_admin` globally.
   - If `TenantContext::hasTenant()`, queries `gym_user` for the active `gym_id` and returns `gym_user.role`.
   - Falls back to `$this->attributes['role'] ?? 'member'`.
3. **Refactor User Convenience Helpers:**
   Update `isOwner()`, `isManager()`, `isTrainer()`, `isStaff()`, `isMember()`:
   ```php
   public function isOwner(): bool
   {
       return $this->currentRole() === 'owner' || $this->hasRole('owner') || $this->hasRole('gym_owner');
   }
   ```
4. **Scoping Controller Role Checks:**
   In [app/Http/Controllers/DashboardController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/DashboardController.php#L400-L405), refactor queries that filter managers/staff to inspect `gym_user.role` for the active gym rather than filtering on `users.role`.

#### Security Considerations
- Completely eliminates cross-tenant privilege escalation where an Owner of Gym A receives Owner permissions when acting in Gym B.

#### Data Migration Requirements
- Database migration to ensure Spatie roles table contains both canonical names (`owner`, `manager`) and legacy aliases (`gym_owner`, `gym_manager`) for existing gyms.

#### Tests Required
- Multi-role isolation tests: verify user with `owner` at Gym A and `member` at Gym B evaluates to `isOwner() === false` and `isMember() === true` in Gym B context.

#### Acceptance Criteria
- `User::currentRole()` accurately reflects the role assigned in the active gym's `gym_user` record.
- Cross-tenant role bleed is completely eliminated.
- All existing tests pass.

#### Rollback & Preservation
- Revert additions to `User.php` and controller role checks.

---

### Step 1.4: Global Identity & Multi-Facility Registration Pipeline

#### Objective
Enable a single human user (one email identity in `users`) to belong to multiple gym facilities without encountering validation errors, while enforcing active account status checks during authentication.

#### Files & Components Affected
- `app/Http/Controllers/PublicGymPortalController.php` (`join`)
- `app/Http/Controllers/DashboardController.php` (`storeMember`)
- `app/Http/Controllers/GymRegistrationController.php` (`store`)
- `app/Providers/AppServiceProvider.php` (`configureFlexibleAuthentication`)
- `app/Concerns/ProfileValidationRules.php`

#### Dependencies
- Step 1.3 completed.

#### Implementation Specification
1. **Public Gym Portal Multi-Facility Enrollment:**
   In [app/Http/Controllers/PublicGymPortalController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/PublicGymPortalController.php#L110-L160):
   - Check if a user with the submitted email already exists:
     - If user exists and is unauthenticated: require password verification or send secure magic verification link to prevent account takeover.
     - If user exists and authenticated: link user to new gym by inserting `gym_user` (`gym_id`, `user_id`, `role = 'member'`, `status = 'approved'`).
     - If user does not exist: create global `User`, `MemberProfile`, and `gym_user`.
   - Prevent duplicate `gym_user` enrollment for the same facility.
2. **Reception Member Registration (`storeMember`):**
   In [app/Http/Controllers/DashboardController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/DashboardController.php#L1220-L1250):
   - Replace `'email' => 'required|email|unique:users,email'` with validation that permits existing global users if they are not already members of this gym:
     - If user exists globally: create `gym_user` record and `MemberProfile` for this gym.
     - If user is already an approved member of this gym: return validation error `"Member is already registered at this facility."`.
3. **Account Status Check in Fortify Authentication:**
   In [app/Providers/AppServiceProvider.php](file:///Users/amanmehta/Desktop/FitForge/app/Providers/AppServiceProvider.php#L109-L118):
   - Add status guard: reject login if `$user->status !== 'active'`.
   - Log failed login attempt via `PlatformAuditService`.

#### Security Considerations
- Prevents account takeover: an unauthenticated visitor cannot claim an existing email address at a new gym without verifying credentials.
- Suspended global accounts cannot log in to any facility.

#### Data Migration Requirements
- Add composite index on `gym_user(['user_id', 'status'])` if not already present.

#### Tests Required
- Feature test: Existing member of Gym A joins Gym B via public portal -> succeeds, creates booking and `gym_user`, retains single `users` row.
- Feature test: Unauthenticated user attempting to enroll with existing email without password fails.
- Feature test: Suspended user attempts login -> rejected with 403.

#### Acceptance Criteria
- Multi-gym membership functions seamlessly for a single email address.
- Account status enforcement stops suspended users at the authentication gateway.
- Zero regressions on single-gym onboarding flows.

#### Rollback & Preservation
- Revert controller validation rules and authenticator logic.

---

### Step 1.5: Active Facility Context Switcher & Session Security

#### Objective
Provide a secure, deterministic active-facility selection and switching mechanism for multi-gym users, with strict session isolation and Spatie team context synchronization.

#### Files & Components Affected
- `app/Http/Controllers/DashboardController.php`
- `app/Http/Middleware/ResolveTenant.php`
- `app/Http/Middleware/HandleInertiaRequests.php`
- `routes/web.php`
- New Middleware: `app/Http/Middleware/EnsureActiveMembership.php`

#### Dependencies
- Step 1.4 completed.

#### Implementation Specification
1. **Facility Switch Endpoint:**
   Create `POST /api/facility/switch`:
   - Validates `gym_id` parameter.
   - Enforces that authenticated user has an active, approved membership in `gym_user`:
     `gym_user.where('gym_id', $gymId)->where('user_id', $user->id)->where('status', 'approved')->exists()`.
   - Updates session: `session()->put('active_gym_id', $targetGym->id)`.
   - Calls `TenantContext::setTenant($targetGym)`.
   - Flushes Spatie user permissions cache.
   - Regenerates session ID (`request()->session()->regenerate()`).
   - Returns redirect back to `/dashboard`.
2. **`EnsureActiveMembership` Middleware:**
   - Intercepts authenticated tenant-facing routes (`/dashboard`, `/receipt/*`, `/api/*`).
   - Ensures user has an active, approved `gym_user` record for the active tenant.
   - If membership is `'pending'`, redirects to `/application-under-review`.
   - If membership is `'suspended'` or non-existent, aborts with HTTP 403.
3. **Update `ResolveTenant` Middleware:**
   - In [app/Http/Middleware/ResolveTenant.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Middleware/ResolveTenant.php#L160-L190), check `session('active_gym_id')` first when resolving authenticated user context.
4. **Inertia Shared Data:**
   - In [app/Http/Middleware/HandleInertiaRequests.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Middleware/HandleInertiaRequests.php), share `auth.memberships` (list of approved gyms for current user) and `auth.currentGymId`.

#### Security Considerations
- Switching facilities regenerates session IDs to prevent session fixation.
- Client cannot switch to a gym where they lack approved membership.

#### Data Migration Requirements
- None.

#### Tests Required
- Feature test: User switches active facility -> `TenantContext` and Spatie team context update immediately.
- Feature test: User attempts switching to unauthorized gym -> receives HTTP 403.
- Feature test: Switching gyms clears and refreshes cached permissions.

#### Acceptance Criteria
- Multi-gym users can switch facilities deterministically.
- `ResolveTenant` cleanly binds the session-selected facility.
- Unauthorized facility access is blocked fail-closed.

#### Rollback & Preservation
- Remove facility switch route and `EnsureActiveMembership` middleware.

---

### Step 1.6: Staff Invitation, Application & Review Workflow

#### Objective
Implement an end-to-end staff onboarding workflow allowing facility owners to invite staff via secure signed email tokens, and establish a restricted "Application Under Review" screen for pending staff.

#### Files & Components Affected
- New Migration: `database/migrations/xxxx_create_gym_staff_invitations_table.php`
- New Model: `app/Models/GymStaffInvitation.php`
- `app/Http/Controllers/DashboardController.php` (or new `StaffManagementController.php`)
- `app/Http/Middleware/EnsureActiveMembership.php`
- `routes/web.php`
- New Inertia Page: `resources/js/pages/auth/application-under-review.tsx`

#### Dependencies
- Step 1.5 completed.

#### Implementation Specification
1. **Database Migration:**
   Create `gym_staff_invitations` table:
   - `id`, `gym_id`, `invited_by_user_id`, `email`, `role`, `token` (sha256 hash), `status`, `expires_at`, `accepted_at`, `timestamps`.
2. **Staff Invitation Endpoints (Owner-Only):**
   - `GET /api/staff/invitations`: List pending invitations for active gym.
   - `POST /api/staff/invitations`: Create invitation (validates email, role in `['manager', 'trainer', 'floor_staff']`). Generates random 64-char token, stores hash, sets 72-hour expiry.
   - `DELETE /api/staff/invitations/{invitation}`: Revoke invitation.
3. **Staff Acceptance Flow:**
   - `GET /staff/invitation/{token}`: Validates token hash and expiry; renders acceptance view.
   - `POST /staff/invitation/{token}/accept`:
     - If new user: provisions global `User` with password.
     - Inserts `gym_user` with `status = 'pending'`, `role = invitation->role`.
     - Marks invitation `'accepted'`.
     - Logs user in and redirects to `/application-under-review`.
4. **Restricted "Under Review" Experience:**
   - Route `GET /application-under-review`: Renders clean status screen showing pending application details.
   - `EnsureActiveMembership` redirects any user with `gym_user.status === 'pending'` away from operational routes to `/application-under-review`.
5. **Owner Staff Approval:**
   - `POST /api/staff/{user}/approve`: Facility Owner approves pending staff -> sets `gym_user.status = 'approved'`, assigns Spatie team role.
   - `POST /api/staff/{user}/reject`: Sets `gym_user.status = 'rejected'`.

#### Security Considerations
- Invitation tokens are cryptographically hashed in database (SHA256) to prevent exposure during database read leaks.
- Pending staff cannot view member directories, attendance logs, or financial data.

#### Data Migration Requirements
- Run migration for `gym_staff_invitations`.

#### Tests Required
- Feature test: Owner creates staff invitation -> email/token generated.
- Feature test: Staff accepts invitation -> account created with `status = 'pending'`.
- Feature test: Pending staff attempts operational dashboard -> redirected to `/application-under-review`.
- Feature test: Owner approves staff -> staff gains operational access for their specific role.

#### Acceptance Criteria
- Turnkey staff invitation, acceptance, and review pipeline operational.
- Pending staff strictly contained to review screen.
- Owner retains exclusive authority to invite and approve staff.

#### Rollback & Preservation
- Rollback migration for `gym_staff_invitations` and revert route additions.

---

### Step 1.7: Automated IAM Security & Regression Test Suite

#### Objective
Author comprehensive automated security test suites validating all IAM capabilities, and verify 100% pass rates across all Phase 0 and Phase 1 test suites.

#### Files & Components Affected
- New Test: `tests/Feature/GlobalIdentityAndMultiGymTest.php`
- New Test: `tests/Feature/CrossGymRoleIsolationTest.php`
- New Test: `tests/Feature/StaffInvitationAndReviewTest.php`
- New Test: `tests/Feature/ActiveFacilitySwitcherTest.php`
- `tests/Feature/Phase0SecurityHardeningTest.php`

#### Dependencies
- Steps 1.2 through 1.6 completed.

#### Implementation Specification
1. **Test Coverage Matrix:**
   - Global identity uniqueness & multi-gym enrollment.
   - Cross-gym role isolation (Owner at Gym A, Member at Gym B).
   - Staff invitation, token hashing, expiration, acceptance, and restricted review view.
   - Facility switcher session security and permission cache invalidation.
   - Suspended account denial at login and facility switch.
   - Option A financial permission preservation (Manager refund-review restrictions).
   - Super Admin support session preservation.
2. **Execution & Regression Run:**
   - Execute parallel test runner: `php artisan test --parallel`.
   - Verify zero failures, zero deprecations, zero leaks.

#### Security Considerations
- Comprehensive negative test assertions for every authorization boundary.

#### Data Migration Requirements
- None.

#### Tests Required
- Execution of complete test suite (expected 340+ tests).

#### Acceptance Criteria
- All newly added IAM tests pass with 100% success rate.
- All 114 Phase 0 security tests pass.
- All 303 baseline feature tests pass.
- Total assertions exceed 1,600 with zero failures.

#### Rollback & Preservation
- Not applicable.

---

### Step 1.8: Final Phase 1 Handover & Phase 2 Readiness Audit

#### Objective
Perform an independent, read-only final security audit of the implemented IAM architecture, verify baseline integrity, and compile the official handover documentation for Phase 2.

#### Files & Components Affected
- Create: `docs/architecture/PHASE_1_FINAL_SECURITY_AUDIT_REPORT.md`
- Create: `docs/architecture/PHASE_1_HANDOVER_AND_PHASE_2_READINESS.md`

#### Dependencies
- Steps 1.2 through 1.7 completed.

#### Implementation Specification
1. Verify git status and baseline patch checksum against `storage/phase0_baseline_manifest.json`.
2. Inspect all Phase 1 implementations against acceptance criteria.
3. Document verified IAM architecture, security boundaries, and known limitations.
4. Issue final readiness verdict for Phase 2 (Gym Onboarding, Billing & Subscription Management).

#### Security Considerations
- Strictly read-only audit.

#### Data Migration Requirements
- None.

#### Acceptance Criteria
- Handover documents created in `docs/architecture/`.
- All Phase 1 criteria verified.
- Explicit STOP and await human authorization for Phase 2.

---

**Implementation Plan Prepared By:**  
*Principal Laravel Architect, Senior IAM Engineer & Multi-Tenant SaaS Security Specialist*  
**Date:** November 19, 2026
