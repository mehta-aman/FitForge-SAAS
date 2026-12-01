# FitForge — Phase 1 Step 1.1: IAM Architecture Assessment

**Document Reference:** `docs/architecture/PHASE_1_IAM_ARCHITECTURE_ASSESSMENT.md`  
**Execution Timestamp:** 2026-11-19T22:55:00+05:30  
**Role:** Principal Laravel Architect, Senior Identity & Access Management Engineer, Multi-Tenant SaaS Security Architect & Technical Auditor  
**Authorization Scope:** Phase 1, Step 1.1 ONLY — Strictly READ-ONLY Repository Inspection, IAM Design & Planning  
**Status:** **ASSESSMENT & TARGET ARCHITECTURE COMPLETED**

---

## 1. Executive Summary

FitForge is transitioning from a hardened single-database multi-tenant gym platform into an enterprise-grade commercial multi-tenant SaaS solution. Following the successful completion of Phase 0 (Security Hardening) with a verdict of `CONDITIONAL PASS — NON-CRITICAL ITEMS REMAIN`, the platform possesses a robust fail-closed tenancy foundation (`BelongsToTenant`), audited Super Admin support sessions, hardened CSRF boundaries, and Option A financial authorization guards.

The objective of Phase 1 is to establish a secure, scalable, and multi-tenant-native **Identity & Access Management (IAM)** architecture.

### Core Architectural Findings:
1. **Global Identity vs Single-Facility Enrollment Disconnect:**  
   The application currently enforces global email uniqueness (`unique:users,email`) during all member registrations (`PublicGymPortalController::join`), staff/member additions (`DashboardController::storeMember`), and gym registrations (`GymRegistrationController::store`). As a result, an individual who holds an account at one facility cannot join a second facility, apply as a coach, or register a new gym using their primary email address.
2. **Scalar `users.role` vs Multi-Tenant Pivot Duality:**  
   The database contains a `gym_user` pivot table designed for many-to-many gym-user relationships. However, the `User` model and numerous controller authorization checks still rely heavily on the scalar column `users.role` and direct helpers (`$user->isOwner()`, `$user->isManager()`). If a user is registered as an Owner of Gym A, their scalar `users.role` is `'owner'`. If that same user joins Gym B as a member, checks inspecting `$currentUser->role` or `$user->isOwner()` evaluate to `true` globally, creating a severe cross-tenant privilege escalation vulnerability.
3. **Ambiguous Multi-Gym Resolution:**  
   In `DashboardController::resolveActiveGym()`, when a user is associated with multiple gyms via `gym_user`, the resolution falls back to `$currentUser->gyms()->first()`. There is currently no active facility switcher, no session-persisted active gym context, and no deterministic selection mechanism for multi-gym users.
4. **Staff Lifecycle Deficit:**  
   There is currently no facility-level staff invitation, onboarding, or application review pipeline. Facility owners have no endpoint to invite managers, trainers, or floor staff. Furthermore, pending staff members (`gym_user.status === 'pending'`) lack a restricted "Under Review" landing screen and would be exposed to operational screens if authenticated without defensive route shielding.
5. **Pre-Production Blocker (VULN-01):**  
   The development helper route `/quick-login/{role}` in [routes/web.php](file:///Users/amanmehta/Desktop/FitForge/routes/web.php#L44-L65) permits unauthenticated credential-less login and lacks an environment guard (`app()->environment('local', 'testing')`). Under this Step 1.1 authorization boundary, this vulnerability is formally documented as an unresolved production blocker requiring dedicated remediation authorization in Step 1.2.

---

## 2. Verified Current Architecture

An exhaustive read-only inspection of the active codebase, configurations, database migrations, and service providers was conducted to establish the verified baseline.

### 2.1 Technology Stack & Versions
- **PHP Version:** 8.4.1 (cli)
- **Laravel Framework:** 13.42.0 (Laravel 12/13 LTS series)
- **Spatie Laravel Permission:** 6.25.0 (configured with `'teams' => true`, `'team_foreign_key' => 'team_id'`)
- **Laravel Fortify:** 1.x (configured with Registration, Password Reset, Email Verification, TOTP 2FA, and WebAuthn Passkeys)
- **Frontend Stack:** React 19.x, Inertia.js v2, TypeScript, Tailwind CSS v4

### 2.2 Identity & Tenancy Models

```
                                  +-------------------+
                                  |       User        |
                                  +-------------------+
                                  | id (PK)           |
                                  | name              |
                                  | email (UNIQUE)    |
                                  | password          |
                                  | role (SCALAR)     | <--- Scalar global role
                                  | gym_id (FK, NULL) | <--- Scalar primary gym
                                  | status            |
                                  | approval_status   |
                                  +---------+---------+
                                            |
                         +------------------+------------------+
                         | 1                                   | 1
                         v *                                   v *
               +-------------------+                 +-------------------+
               |     gym_user      |                 |       Gym         |
               +-------------------+                 +-------------------+
               | id (PK)           |                 | id (PK)           |
               | gym_id (FK)       |                 | uuid (UNIQUE)     |
               | user_id (FK)      |                 | name              |
               | role (VARCHAR 50) |                 | slug (UNIQUE)     |
               | status (ENUM)     |                 | owner_id (FK)     |
               | joined_at         |                 | custom_domain     |
               | approved_by       |                 | status            |
               +-------------------+                 | qr_token (UNIQUE) |
                         ^                           +---------+---------+
                         |                                     |
                         +-------------------------------------+
                                            1 : *
```

- **`User` Model (`app/Models/User.php`):**
  - Implements `MustVerifyEmail` and `PasskeyUser`.
  - Uses traits: `HasFactory`, `Notifiable`, `PasskeyAuthenticatable`, `TwoFactorAuthenticatable`, and Spatie `HasRoles`.
  - `gym()`: BelongsTo single `Gym` via `gym_id`.
  - `gyms()`: BelongsToMany `Gym` via `gym_user` with pivot columns `['role', 'status', 'joined_at']`.
  - `ownedGyms()`: HasMany `Gym` via `owner_id`.
  - `getRoleAttribute()`: Returns `$this->attributes['role'] ?? 'member'`.
  - `hasRole($roles, $guard)`: Checks active Spatie team ID; if null, temporarily sets team ID to `$this->gym_id` within a `try ... finally` block.
- **`Gym` Model (`app/Models/Gym.php`):**
  - Represents the tenant facility.
  - Automatically provisions UUID and QR token on creation.
  - Casts `settings` to array, `min_initial_payment_val` to decimal:2.
  - Relationships: `owner()` (BelongsTo `User`), `users()` (HasMany `User` via `users.gym_id`).
  - *Architectural Note:* `Gym` currently lacks an inverse `gymUsers()` or `belongsToMany(User::class, 'gym_user')` relationship.
- **Pivot Table `gym_user` (`database/migrations/2026_11_11_120002_create_gym_user_table.php`):**
  - Columns: `id`, `gym_id`, `user_id`, `role` (default `'member'`), `status` (`['pending', 'approved', 'suspended', 'inactive']`, default `'approved'`), `joined_at`, `approved_by_user_id`, `created_at`, `updated_at`.
  - Unique constraint on `['gym_id', 'user_id']`.
  - Composite index on `['gym_id', 'status']`.

### 2.3 Tenancy Engine & Resolution Pipeline
- **`TenantContext` (`app/Services/TenantContext.php`):**
  - Application singleton managing the active `Gym` instance.
  - Synchronizes Spatie team context: `setPermissionsTeamId($tenant?->id)` upon setting tenant; resets to `null` upon reset.
  - Flushes in-memory `$user->unsetRelation('roles')` and `$user->unsetRelation('permissions')` on context changes.
  - Provides execution sandboxes: `runInTenantContext(Gym $tenant, callable $callback)` and `runWithoutTenant(callable $callback)`.
- **`ResolveTenant` Middleware (`app/Http/Middleware/ResolveTenant.php`):**
  - Priority execution prepended before `SubstituteBindings`.
  - Resolution precedence:
    1. Route parameter `{slug}` or `{gym}` (skipping `/super-admin/*`).
    2. Custom domain match (`Gym::where('custom_domain', $host)`).
    3. Subdomain extraction (`Gym::where('slug', $subdomain)`).
    4. HTTP Headers: `X-Tenant-Slug`, `X-Tenant-ID`.
    5. Authenticated User fallback:
       - Super Admin: Checks active unexpired `support_session['gym_id']`. Returns `null` if no active support session.
       - Regular User: `$user->gym_id` -> `$user->ownedGyms()->first()` -> `$user->gyms()->first()`.
  - Terminates via `terminate()` to guarantee `TenantContext::reset()` and Spatie team teardown after HTTP response.

### 2.4 Authentication & Guards
- Single `web` guard using Eloquent `User` provider and database session driver.
- Laravel Fortify registered via `AppServiceProvider::configureFlexibleAuthentication()`:
  - Custom authenticator: `User::where('email', $email)->first()` and `Hash::check()`.
  - Note: Does not currently check `$user->status === 'active'`.
- Rate Limiting configured in `FortifyServiceProvider`:
  - `login`: 5 per minute by transliterated `email|ip`.
  - `two-factor`: 5 per minute by session `login.id`.
  - `passkeys`: 10 per minute by credential ID or session ID.

### 2.5 Role & Permission Matrix (Current State)
Spatie Permission configuration defines 28 granular permissions across the platform:
- **Financial (Owner-Only):** `financial.dashboard`, `financial.reports`, `financial.ledger`, `financial.dues`, `financial.receipts_general`, `financial.exports`, `view_financials`, `manage_bookings`, `payments.record`.
- **Administration:** `manage_settings`, `manage_staff`.
- **Memberships:** `manage_plans`, `manage_categories`, `manage_members`, `view_members`, `manage_freezes`, `manage_financial_policies`.
- **Refunds:** `refunds.view_assigned`, `refunds.request`, `refunds.approve`, `refunds.reject`, `refunds.process`.
- **Operations & Attendance:** `view_member_profile`, `manage_routines`, `manage_measurements`, `manage_attendance`, `view_attendance`, `view_qr_poster`.
- **Super Admin:** `super_admin.impersonate`.

In the current seeders (`DatabaseSeeder.php`), roles are created with `team_id = $gym->id`:
- `gym_owner`: Assigned all permissions.
- `gym_manager`: Assigned memberships, attendance, operational permissions, and assigned refund review permissions.
- `trainer`: Assigned coaching, routines, measurements, and attendance permissions.
- `floor_staff`: Assigned member viewing, attendance check-in, and routine viewing permissions.
- `member`: Base access to member profile and personal bookings.

---

## 3. Existing Security Controls (Phase 0 Baseline)

The target Phase 1 IAM architecture must build strictly on top of the security controls established during Phase 0:

| Security Control | Implementation Mechanism | Invariant / Boundary |
| :--- | :--- | :--- |
| **Fail-Closed Tenancy** | `BelongsToTenant` trait + `MissingTenantContextException` | Queries against 18 tenant models automatically append `where gym_id = ?`. Queries without active tenant context throw exceptions. |
| **Option A Financial Shield** | `FinancialService` + `ReceiptService` | Only Owners may approve/reject/execute refunds or inspect general financial receipts. Managers are limited to review notes on assigned cases. |
| **Super Admin Support Sessions** | `ValidateImpersonationSession` + `EnsureSuperAdmin` | 30-minute time-bound sessions with mandatory justification. Ambient access is blocked; all mutations to payments, refunds, settings, and credentials are prohibited. |
| **CSRF Enforcement** | `bootstrap/app.php` | Global CSRF validation across all web and session-authenticated API endpoints. Zero blanket exemptions. |
| **Financial Ledger Invariants** | `FinancialService` + DB Transactions | Row locks (`lockForUpdate()`) on `RefundRequest` and `Booking`. Invariant `paid_amount + balance_due == total_amount` enforced. Payments are immutable. |
| **Receipt Document Security** | `ReceiptService::authorizeReceiptAccess()` | Access strictly limited to Owning Member (`$user->id === $booking->user_id`), facility Owner (`ownsThisGym`), and Super Admin under active support session. |

---

## 4. Identified Gaps & Risks

### GAP-01: Global Email Uniqueness vs Multi-Facility Enrollment (CRITICAL)
- **Location:** `PublicGymPortalController::join` [L118], `DashboardController::storeMember` [L1227], `GymRegistrationController::store` [L41], `CreateNewUser` [L23].
- **Issue:** Validation rules enforce `'email' => 'unique:users,email'`.
- **Impact:** An existing user of Gym A cannot join Gym B, be hired as staff at Gym B, or register a new facility. Users are forced to use artificial or secondary email addresses.
- **Risk:** High. Fundamental impediment to commercial multi-tenant SaaS adoption.

### GAP-02: Scalar `users.role` Privilege Escalation Across Tenants (HIGH)
- **Location:** `User.php` (`isOwner`, `isManager`, `isStaff`, `isMember`), `DashboardController.php` (multiple direct checks on `$currentUser->role`).
- **Issue:** `users.role` is stored as a scalar column on `users`. If a user is an Owner at Gym 1 (`users.role = 'owner'`) and joins Gym 2 as a Member (`gym_user.role = 'member'`), `$user->isOwner()` evaluates to `true` even when Gym 2 is the active tenant!
- **Impact:** An owner of one facility could gain administrative or financial visibility when accessing another facility where they should only be a member.
- **Risk:** High. Cross-tenant authorization bypass.

### GAP-03: Ambiguous Active Gym Resolution for Multi-Gym Users (MEDIUM)
- **Location:** `DashboardController::resolveActiveGym()` [L124-129], `ResolveTenant.php` [L185-189].
- **Issue:** When a user belongs to multiple facilities, `resolveActiveGym()` falls back to `$currentUser->gyms()->first()`.
- **Impact:** The application unpredictably selects whichever gym record MySQL returns first. The user has no explicit, secure mechanism to switch active gym contexts or persist their active facility.
- **Risk:** Medium. Operational confusion and accidental data entry in the wrong gym context.

### GAP-04: Role Name Inconsistency & Dual Aliases (MEDIUM)
- **Location:** `DatabaseSeeder.php`, `User.php`, `SuperAdmin/GymController.php`.
- **Issue:** Spatie roles use prefixed names (`gym_owner`, `gym_manager`, `floor_staff`), while application code and `gym_user.role` use shorthand names (`owner`, `manager`, `staff`).
- **Impact:** Fragmented authorization logic; developers might check `$user->hasRole('owner')` which fails if Spatie only has `gym_owner`.
- **Risk:** Medium. Maintenance fragility and policy drift.

### GAP-05: Absence of Staff Invitation & Onboarding Lifecycle (HIGH)
- **Location:** Platform-wide.
- **Issue:** Facility owners have no workflow to invite trainers, managers, or floor staff.
- **Impact:** Staff must be manually provisioned via Super Admin or direct database seeders. Furthermore, pending staff records (`gym_user.status === 'pending'`) have no dedicated "Under Review" state and could access internal routes if authenticated.
- **Risk:** High. Incomplete SaaS operational lifecycle.

### GAP-06: Seeder Option A Permission Divergence (MEDIUM)
- **Location:** `DatabaseSeeder.php` [L250-252].
- **Issue:** The seeder assigns `refunds.approve`, `refunds.reject`, and `refunds.process` to the `gym_manager` role.
- **Impact:** Contradicts the hardened Option A policy enforced by `FinancialService` and `ReceiptService` where only Owners can approve/reject/process refunds.
- **Risk:** Medium. Inconsistent permission checks if controller checks Spatie permissions rather than Option A service guards.

### GAP-07: Inactive / Suspended Account Authentication Bypass (HIGH)
- **Location:** `AppServiceProvider::configureFlexibleAuthentication()` [L109-118].
- **Issue:** Fortify authenticator validates email and password hash, but never checks `$user->status === 'active'`.
- **Impact:** Suspended or deactivated users can successfully log in and establish valid sessions.
- **Risk:** High. Failure to enforce account deactivation boundaries.

### GAP-08: Development Helper Route Pre-Production Blocker (VULN-01)
- **Location:** `routes/web.php` [L44-65] (`/quick-login/{role}`).
- **Issue:** Route bypasses credentials and allows instant login as owner, manager, trainer, staff, member, or superadmin without an environment check.
- **Impact:** Severe risk if deployed to production.
- **Remediation Boundary:** Strictly recorded as an unresolved production blocker under Step 1.1; scheduled for isolated remediation under Step 1.2.

---

## 5. Target IAM Architecture

The target FitForge IAM architecture implements a **Four-Tiered Identity & Access Model**:

```
+-----------------------------------------------------------------------------------+
|                            TIER 1: GLOBAL IDENTITY                                |
|  - Entity: User                                                                   |
|  - Global Attributes: id, name, email (UNIQUE), password, phone, avatar_url       |
|  - Account Security: email_verified_at, two_factor_*, passkeys                    |
|  - Global Status: active, suspended, pending_verification                         |
+-----------------------------------------------------------------------------------+
                                          |
                                          | 1 : N
                                          v
+-----------------------------------------------------------------------------------+
|                        TIER 2: TENANT MEMBERSHIP PIVOT                            |
|  - Entity: GymUser (gym_user table)                                               |
|  - Scoped Attributes: gym_id, user_id, canonical_role, status, joined_at          |
|  - Allowed Roles: owner, manager, trainer, floor_staff, member                    |
|  - Membership Status: pending, approved, suspended, inactive                      |
+-----------------------------------------------------------------------------------+
                                          |
                                          | Synchronized with
                                          v
+-----------------------------------------------------------------------------------+
|                    TIER 3: DYNAMIC TENANT AUTHORIZATION                           |
|  - Engine: Spatie Laravel Permission (teams = true, team_foreign_key = team_id)   |
|  - Active Context: TenantContext singleton (team_id === gym_id)                   |
|  - Active Role: Derived strictly from active gym_user record                      |
|  - Server-Side Guards: Deny by default, Option A financial policies               |
+-----------------------------------------------------------------------------------+
                                          |
                                          | Supervised by
                                          v
+-----------------------------------------------------------------------------------+
|                        TIER 4: AUDITED SUPER ADMIN                                |
|  - Identity: Dedicated platform super_admin user                                  |
|  - Support Sessions: 30-minute time-bound, gym-bound, logged with justification   |
|  - Execution Sandbox: Read-only diagnostics, restricted mutation boundaries       |
+-----------------------------------------------------------------------------------+
```

### Key Architectural Tenets:
1. **One User, Many Memberships:** A user possesses exactly one global credential account (`users` table). That account may be linked to multiple gyms via `gym_user`.
2. **Context-Dependent Roles:** A user's role is not global; it is facility-specific. A user may be an `owner` at Gym 1, a `trainer` at Gym 2, and a `member` at Gym 3.
3. **Active Tenant Binding:** Authorization queries evaluate permissions strictly within the active tenant context (`TenantContext::getTenantId() === getPermissionsTeamId()`).
4. **Deny-by-Default Fallback:** If a user accesses a facility where they hold no active, approved `gym_user` record, access is strictly denied (HTTP 403), even if they are an Owner of another facility.
5. **Fail-Closed Account Status:** Global authentication rejects suspended global users. Facility-level routes reject suspended facility members.

---

## 6. Identity & Gym Membership Lifecycle

### 6.1 Gym Owner & Facility Lifecycle
```mermaid
stateDiagram-v2
    [*] --> ApplicationSubmitted: POST /register-gym
    ApplicationSubmitted --> PendingSuperAdminReview: Gym status = pending, Owner status = pending
    PendingSuperAdminReview --> Approved: Super Admin approves gym
    PendingSuperAdminReview --> Rejected: Super Admin rejects gym
    Approved --> ActiveFacility: Team roles provisioned, Owner gym_user = approved
    ActiveFacility --> Suspended: Non-payment or policy violation
    Suspended --> ActiveFacility: Re-activated by Super Admin
    ActiveFacility --> [*]: Facility Terminated
```

1. **Owner Application:** Prospective owner submits `/register-gym`.
   - If email is new: Creates global `User` (`approval_status = 'pending'`).
   - If email exists and authenticated: Reuses existing global `User`.
   - Creates `Gym` (`status = 'pending'`).
   - Creates `gym_user` record (`role = 'owner'`, `status = 'pending'`).
2. **Super Admin Provisioning:** Super Admin reviews application in console:
   - Sets `gym.status = 'active'`.
   - Sets `gym_user.status = 'approved'`.
   - Automatically provisions turnkey packages, branding tokens, and Spatie team roles.
   - Syncs all 28 permissions to the `owner` role for `team_id = gym.id`.

### 6.2 Member Onboarding & Cross-Facility Joining
```mermaid
stateDiagram-v2
    [*] --> Discovery: Public Portal /gym/{slug}
    Discovery --> Registration: Selects Package & Enrolls
    Registration --> NewAccountCreated: Email does not exist
    Registration --> ExistingAccountLinked: Email exists (Authenticated / Password verified)
    NewAccountCreated --> ActivePassIssued: Initial deposit >= required minimum
    ExistingAccountLinked --> ActivePassIssued: Initial deposit >= required minimum
    NewAccountCreated --> PendingDues: Initial deposit < required minimum
    ExistingAccountLinked --> PendingDues: Initial deposit < required minimum
    ActivePassIssued --> ActiveMember: gym_user status = approved
    PendingDues --> ActiveMember: Dues cleared at reception
```

- **New User:** Enrolls via portal -> creates `User`, `MemberProfile`, `gym_user` (`role = 'member'`, `status = 'approved'`), and Spatie role `member` for this team.
- **Existing User:** Authenticated user navigates to `/gym/{second-slug}/join` -> system recognizes global identity -> creates second `gym_user` record for `second-slug` (`role = 'member'`, `status = 'approved'`) -> user now belongs to both gyms.

### 6.3 Staff Invitation & Application Review Lifecycle
```mermaid
stateDiagram-v2
    [*] --> InvitationCreated: Owner creates staff invitation (email, role)
    InvitationCreated --> InvitationSent: Cryptographic signed token sent via email
    InvitationSent --> TokenAccepted: Staff clicks invitation link
    TokenAccepted --> AccountProvisioned: Staff sets password (or logs in)
    AccountProvisioned --> PendingReview: gym_user status = pending
    PendingReview --> RestrictedReviewScreen: Staff logs in (Cannot access floor operations)
    PendingReview --> OperationalAccess: Owner / Manager approves staff application
    OperationalAccess --> ActiveStaff: gym_user status = approved, Spatie team role assigned
    OperationalAccess --> Revoked: Staff terminated (gym_user status = inactive)
```

- **Restricted Staff Experience:** When a user with `gym_user.status === 'pending'` logs in, middleware intercepts operational routes and renders a dedicated Inertia view (`auth/application-under-review`), preventing access to member data, check-ins, or financials until approved by the facility owner.

---

## 7. Role & Permission Matrix

The canonical roles and permissions are defined strictly per tenant team (`team_id = gym.id`):

| Permission Name | Owner | Manager | Trainer | Floor Staff | Member | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`financial.dashboard`** |  Yes | No | No | No | No | Session Only |
| **`financial.reports`** |  Yes | No | No | No | No | Session Only |
| **`financial.ledger`** |  Yes | No | No | No | No | Session Only |
| **`financial.dues`** |  Yes | No | No | No | No | Session Only |
| **`financial.receipts_general`** |  Yes | No | No | No | No | Session Only |
| **`financial.exports`** |  Yes | No | No | No | No | Session Only |
| **`view_financials`** |  Yes | No | No | No | No | Session Only |
| **`manage_bookings`** |  Yes |  Yes | No | No | No | Session Only |
| **`payments.record`** |  Yes |  Yes | No | No | No | Prohibited in Session |
| **`manage_settings`** |  Yes | No | No | No | No | Prohibited in Session |
| **`manage_staff`** |  Yes | No | No | No | No | Prohibited in Session |
| **`manage_plans`** |  Yes |  Yes | No | No | No | Prohibited in Session |
| **`manage_categories`** |  Yes |  Yes | No | No | No | Session Only |
| **`manage_members`** |  Yes |  Yes | No |  Yes | No | Session Only |
| **`view_members`** |  Yes |  Yes |  Yes |  Yes | No | Session Only |
| **`manage_freezes`** |  Yes |  Yes | No | No | No | Session Only |
| **`manage_financial_policies`**|  Yes | No | No | No | No | Prohibited in Session |
| **`refunds.view_assigned`** |  Yes |  Yes (Assigned) | No | No | No | Session Only |
| **`refunds.request`** |  Yes |  Yes |  Yes |  Yes | No | Prohibited in Session |
| **`refunds.approve`** |  Yes | No (Option A) | No | No | No | Prohibited in Session |
| **`refunds.reject`** |  Yes | No (Option A) | No | No | No | Prohibited in Session |
| **`refunds.process`** |  Yes | No (Option A) | No | No | No | Prohibited in Session |
| **`view_member_profile`** |  Yes |  Yes |  Yes |  Yes | Own Only | Session Only |
| **`manage_routines`** |  Yes |  Yes |  Yes | No | Own Only | Session Only |
| **`manage_measurements`** |  Yes |  Yes |  Yes | No | Own Only | Session Only |
| **`manage_attendance`** |  Yes |  Yes |  Yes |  Yes | Own Only | Prohibited in Session |
| **`view_attendance`** |  Yes |  Yes |  Yes |  Yes | Own Only | Session Only |
| **`view_qr_poster`** |  Yes |  Yes |  Yes |  Yes | No | Session Only |
| **`super_admin.impersonate`** | No | No | No | No | No |  Yes (Platform Only) |

> [!IMPORTANT]
> **Option A Financial Integrity Rule:**
> Managers are strictly barred from `refunds.approve`, `refunds.reject`, `refunds.process`, `financial.receipts_general`, and `view_financials`. They possess only `refunds.view_assigned` to review evidence and submit notes on refund cases assigned to them by the Owner.

---

## 8. Authentication Lifecycle

### 8.1 Unified Authentication Flow
1. **Credential Validation:**
   - User posts to `/login` with `email` and `password`.
   - Custom Fortify validator locates user via global email (case-insensitive, trimmed).
   - Verifies password hash (`Hash::check`).
   - Verifies global status: if `$user->status !== 'active'`, aborts with HTTP 403 `"Your account is suspended. Please contact platform support."`.
2. **Two-Factor & Passkeys:**
   - If 2FA enabled: redirects to `/two-factor-challenge`.
   - If WebAuthn Passkey: validates cryptographic challenge via `passkeys/login`.
3. **Session Regeneration & Protection:**
   - `request()->session()->regenerate()` called to prevent session fixation.
4. **Facility Context Resolution:**
   - If login occurred on tenant subdomain (e.g. `central.fitforge.app/login`):
     - Validates that user holds a `gym_user` record for `central` with status `'approved'`.
     - Sets active session `active_gym_id = $centralGym->id`.
   - If login occurred on apex domain (`fitforge.app/login`):
     - If user is Super Admin: redirects to `/super-admin/dashboard`.
     - If user belongs to exactly one gym: binds `active_gym_id` and redirects to `/dashboard`.
     - If user belongs to multiple gyms: redirects to `/select-facility` (Facility Switcher).

### 8.2 Active Facility Switching & Context Isolation
When a multi-gym user selects a different facility via `POST /api/facility/switch`:
1. Validates that the target `gym_id` exists and is active.
2. Validates that authenticated user has a record in `gym_user` for this `gym_id` with `status === 'approved'`.
3. Updates session: `session()->put('active_gym_id', $targetGym->id)`.
4. Synchronizes `TenantContext::setTenant($targetGym)`.
5. Synchronizes Spatie team ID: `setPermissionsTeamId($targetGym->id)`.
6. Flushes cached user permissions: `$user->unsetRelation('roles')`, `$user->unsetRelation('permissions')`.
7. Regenerates session ID to prevent cross-context token manipulation.
8. Redirects to `/dashboard`.

---

## 9. Authorization Enforcement Strategy

Authorization enforcement is server-side, fail-closed, and layered across three defensive perimeters:

```
+-----------------------------------------------------------------------------------+
|                        PERIMETER 1: ROUTE & MIDDLEWARE                            |
|  - auth: Requires valid session authentication                                    |
|  - ResolveTenant: Binds active gym to TenantContext and Spatie team context      |
|  - EnsureActiveMembership: Verifies user is approved member of active gym         |
|  - ValidateImpersonationSession: Enforces 30-min TTL & Super Admin action blocks   |
|  - super_admin: Restricts /super-admin/* to platform super_admin role             |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        PERIMETER 2: ELOQUENT TENANT SCOPING                       |
|  - BelongsToTenant Trait: Enforces WHERE gym_id = TenantContext::getTenantId()    |
|  - MissingTenantContextException: Throws if tenant query attempted without context|
|  - Tenant Reassignment Guard: Blocks altering gym_id on existing records          |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        PERIMETER 3: POLICIES & DOMAIN GUARDS                      |
|  - Laravel Model Policies: authorize('update', $booking), authorize('approve', ..)|
|  - ReceiptService::authorizeReceiptAccess(): Option A strict document guard       |
|  - FinancialService::authorizeRefund(): Atomic row locks and invariant checks    |
+-----------------------------------------------------------------------------------+
```

### Dynamic Role Resolution on User Model:
To prevent the scalar `users.role` from causing cross-tenant privilege escalation, `User.php` will be updated to resolve roles dynamically from the active tenant context:

```php
public function currentRole(): string
{
    // 1. Super Admin always retains global platform authority
    if ($this->role === 'super_admin') {
        return 'super_admin';
    }

    $tenantContext = app(TenantContext::class);
    $activeGym = $tenantContext->getTenant();

    if ($activeGym) {
        // Resolve role strictly from the active gym_user pivot
        $pivotRole = DB::table('gym_user')
            ->where('gym_id', $activeGym->id)
            ->where('user_id', $this->id)
            ->where('status', 'approved')
            ->value('role');

        if ($pivotRole) {
            return $pivotRole;
        }
    }

    // Fallback to scalar attribute for backward compatibility
    return $this->attributes['role'] ?? 'member';
}
```

The convenience helpers (`isOwner()`, `isManager()`, etc.) will evaluate `$this->currentRole()` and active Spatie team roles rather than the global scalar `users.role`.

---

## 10. Super Admin Integration & Preservation

The target IAM architecture preserves 100% of the Phase 0 Super Admin security boundaries:

1. **Zero Ambient Access:** Super Admins have NO tenant context on tenant routes by default (`TenantContext::getTenant() === null`).
2. **Explicit Audited Support Sessions:**
   - Must be initiated via `POST /super-admin/gyms/{gym}/impersonate`.
   - Requires minimum 15-character justification.
   - Enforces strict 30-minute time-to-live (`expires_at`).
   - Authenticated Super Admin identity is preserved (`Auth::user()->id` remains the Super Admin).
3. **Restricted Operation Shield:**
   `ValidateImpersonationSession` continues to strictly block:
   - All HTTP DELETE requests.
   - Refund approval, rejection, processing, and manager assignment.
   - Payment recording and balance adjustments.
   - Facility banking and payment settings modifications.
   - Owner profile, password, 2FA, and passkey modifications.
   - Package pricing and creation modifications.
   - Staff roles and administrator toggles.
   - SaaS subscription and payment mutations.
   - Gym suspension and rejection.
4. **Audit Trail:** Every action, session initiation, session expiration, and blocked attempt is immutably logged to `PlatformAuditService` and `audit_logs` table.

---

## 11. Data Model & Migration Strategy

The migration strategy is strictly **forward-compatible and non-destructive**, preserving all existing records, test suites, and schema structures.

### Schema Additions:
1. **`gym_staff_invitations` Table (New):**
   - `id` (bigint, PK)
   - `gym_id` (foreignId -> `gyms`, cascade)
   - `invited_by_user_id` (foreignId -> `users`, cascade)
   - `email` (string 255)
   - `role` (string 50: `manager`, `trainer`, `floor_staff`)
   - `token` (string 64, unique, hashed)
   - `status` (`['pending', 'accepted', 'expired', 'revoked']`, default `'pending'`)
   - `expires_at` (timestamp)
   - `accepted_at` (timestamp, nullable)
   - `timestamps()`
   - Unique on `['gym_id', 'email', 'status']` for pending invitations.
2. **`gym_user` Table Enhancements:**
   - Existing table already has: `id`, `gym_id`, `user_id`, `role`, `status`, `joined_at`, `approved_by_user_id`.
   - Add composite index: `['user_id', 'status']` to optimize active gym lookups for multi-gym users.
3. **`User` Model Preservation:**
   - Keep `users.role` and `users.gym_id` columns intact to prevent breaking legacy baseline tests.
   - Treat `users.gym_id` as the user's "primary" or "home" facility.
   - Treat `users.role` as default fallback role when no active tenant context is bound.

---

## 12. Testing Strategy

A comprehensive automated testing pyramid will accompany the Phase 1 implementation:

```
                    +--------------------------------+
                    |   IAM Security Suites (L3)     |
                    |   - Multi-tenant IDOR tests    |
                    |   - Privilege escalation tests |
                    |   - Cross-gym role isolation   |
                    +--------------------------------+
                                   |
                    +--------------------------------+
                    |   Lifecycle Feature Tests (L2) |
                    |   - Multi-gym registration     |
                    |   - Staff invitation flow      |
                    |   - Context switcher tests     |
                    +--------------------------------+
                                   |
                    +--------------------------------+
                    |   Baseline Regression (L1)     |
                    |   - Phase 0 Security Hardening |
                    |   - 303 feature tests passing  |
                    +--------------------------------+
```

### Specific Test Cases:
1. **Global Identity Verification:**
   - Existing user at Gym A registers for Gym B -> succeeds without email collision -> creates `gym_user` record -> does not duplicate `users` row.
2. **Role Isolation Verification:**
   - User Alice is Owner at Gym A and Member at Gym B.
   - In Gym A context: `Alice->isOwner()` is true, can access financials, can view receipts.
   - In Gym B context: `Alice->isOwner()` is false, `Alice->isMember()` is true, receives 403 on financials, receives 403 on Gym B receipts.
3. **Staff Review Isolation:**
   - Pending staff member attempts to view member list or check-in kiosk -> redirected to `/application-under-review` -> receives 403 on operational APIs.
4. **Suspended Account Defense:**
   - User with `status = 'suspended'` attempts login -> rejected with 403.
   - User with `gym_user.status = 'suspended'` attempts to switch to that facility -> rejected with 403.
5. **Phase 0 Non-Regression Suite:**
   - All 114 Phase 0 security tests and all 303 existing feature tests must pass without regressions.

---

## 13. Implementation Sequence

Phase 1 is structured into discrete, dependency-aware, and separately authorizable steps:

```
+-----------------------------------------------------------------------------------+
| Step 1.2: VULN-01 Remediation & Seeder Alignment                                  |
|   - Wrap /quick-login in app()->environment('local', 'testing')                   |
|   - Align DatabaseSeeder manager permissions with Option A policy                 |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| Step 1.3: Context-Aware Role Resolution Engine                                    |
|   - Normalize Spatie roles to canonical names (owner, manager, etc.)              |
|   - Update User.php role getters/helpers to evaluate active gym_user context      |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| Step 1.4: Global Identity & Multi-Facility Registration Pipeline                  |
|   - Refactor PublicGymPortalController, GymRegistrationController, storeMember    |
|   - Enable existing global users to join/register multiple facilities             |
|   - Enforce active account status checks in Fortify login                         |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| Step 1.5: Active Facility Context Switcher & Session Security                     |
|   - Add active_gym_id session management & POST /api/facility/switch              |
|   - Implement EnsureActiveMembership middleware                                   |
|   - Update ResolveTenant to respect authenticated active_gym_id                   |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| Step 1.6: Staff Invitation & Onboarding Lifecycle                                 |
|   - Create gym_staff_invitations migration and models                             |
|   - Implement staff invitation generation, acceptance, and approval workflow      |
|   - Implement restricted "Application Under Review" screen for pending staff      |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| Step 1.7: Automated IAM Security & Regression Test Suite                          |
|   - Author comprehensive IAM feature test suites                                  |
|   - Run full regression verification across Phase 0 & Phase 1 suites              |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| Step 1.8: Final Phase 1 Handover & Phase 2 Readiness Audit                        |
|   - Independent audit report & baseline checksum verification                     |
|   - Deliver Phase 2 readiness declaration                                         |
+-----------------------------------------------------------------------------------+
```

---

## 14. Dependencies & Risks

| Dependency / Risk | Impact | Architectural Mitigation |
| :--- | :--- | :--- |
| **Backward Compatibility with Baseline Tests** | Legacy tests rely on `$user->role` and `$user->gym_id`. | Keep columns on `users` table; use them as defaults/fallbacks while prioritizing `gym_user` in active tenant context. |
| **Spatie Team Cache Invalidation** | Role switching between gyms could serve stale permissions from cache. | Call `unsetRelation('roles')`, `unsetRelation('permissions')`, and `app(PermissionRegistrar::class)->forgetCachedPermissions()` on context switch. |
| **Subdomain Cookie Sharing** | Session cookies must be scoped properly across subdomains without leaking across unrelated domains. | Set `SESSION_DOMAIN` appropriately in production (e.g. `.fitforge.app`); use strict token validation for mapped custom domains. |
| **Option A Boundary Erosion** | Adding staff permissions could accidentally open financial endpoints. | Financial endpoints remain guarded by `ReceiptService::authorizeReceiptAccess()` and `FinancialService` row locks, not solely by role names. |

---

## 15. Phase 1 Acceptance Criteria

1. **Global Identity:** A single human user can register once and belong to multiple gyms with different roles without database conflicts or validation errors.
2. **Context-Aware Scoping:** A user's privileges in Facility A never bleed into Facility B. An Owner of Gym A acting in Gym B is strictly constrained to their Gym B role (e.g. Member).
3. **Active Facility Switching:** Multi-gym users can seamlessly and securely switch active facility contexts; the switch refreshes Spatie team IDs and session tenant bindings.
4. **Staff Lifecycle:** Facility owners can invite staff via secure email tokens; pending staff are restricted from operational data until approved.
5. **VULN-01 Remediation:** The `/quick-login/{role}` backdoor is strictly blocked in production environments.
6. **Zero Phase 0 Regressions:** All 114 Phase 0 security tests and all 303 feature tests pass with 0 failures.

---

## 16. Explicit Out-of-Scope Items

To maintain a disciplined implementation boundary, the following items are explicitly **OUT OF SCOPE** for Phase 1:

1. **Third-Party OAuth / Social Login:** Sign in with Google, Apple, or GitHub (reserved for future identity expansions).
2. **SAML 2.0 / Enterprise SSO:** Okta, Azure AD, or corporate identity provider federation.
3. **Hardware Biometric Turnstile Drivers:** Direct TCP/IP socket connections to physical turnstile hardware (handled via contactless QR kiosk API).
4. **Payment Gateway Integration:** Direct Stripe Connect / Razorpay payment gateway merchant onboarding (scheduled for Phase 3 Billing & Payments).
5. **Mobile Native Applications:** React Native or iOS/Android native wrapper development.
6. **Custom Domain Automated SSL Certificate Provisioning:** Let's Encrypt automated challenge provisioning via Caddy / Traefik.

---

**Architectural Assessment Completed By:**  
*Principal Laravel Architect, Senior IAM Engineer & Multi-Tenant SaaS Security Specialist*  
**Date:** November 19, 2026
