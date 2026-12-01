# FitForge — Phase 1 Step 1.6: Staff Invitations & Access Delegation
## Architecture Research, Security Analysis & Implementation Plan (Final Corrections)

**Document Reference:** `docs/architecture/PHASE_1_STEP_1_6_ARCHITECTURE_AND_IMPLEMENTATION_PLAN.md`  
**Execution Date:** November 20, 2026  
**Revision:** 4.2 (Form-Feed Inconsistency Resolution & Persisted Canonical Value Confirmation)  
**Author / Architect:** Senior Laravel Security Architect, Multi-Tenant IAM Specialist, Spatie RBAC Engineer & Independent Security Auditor  
**Planning Status:** COMPLETE & IMPLEMENTATION-READY (READ-ONLY ARCHITECTURE SPECIFICATION)  
**Execution Authorization Status:** PENDING USER REVIEW & EXPLICIT STAGE AUTHORIZATION  

---

## Revision History

| Version | Date | Author / Role | Changes / Trigger | Authorization Status |
| :--- | :--- | :--- | :--- | :--- |
| **1.0** | 2026-11-20 | Principal Laravel SaaS Architect | Initial architectural research, threat model, database design, and staged implementation plan for Step 1.6. | Read-Only Planning Complete |
| **2.0** | 2026-11-20 | Principal Laravel IAM Architect & Independent Security Auditor | Security review revision addressing 6 initial findings (derived email registration, GET/POST separation, generated column concurrency, status reconciliation, staff removal, foreign keys). | Read-Only Revision Complete |
| **3.0** | 2026-11-20 | Principal Laravel Security Architect & IAM Specialist | Architecture corrections: transaction-safe expiry commit, canonical role mapper (`manager` -> `gym_manager`), MySQL InnoDB concurrency test specification, and full URL logging protection. | Read-Only Specification Complete |
| **4.0** | 2026-11-20 | Senior Laravel Security Architect | Final security corrections: nullable `rejected_at`, approval separation, pending staff middleware routing, and pessimistic lock expiry. | Read-Only Specification Complete |
| **4.1** | 2026-11-20 | Senior Laravel Security Architect | Email normalization policy: internal whitespace rejection preventing identity mutation. | Read-Only Specification Complete |
| **4.2** | 2026-11-20 | Senior Laravel Security Architect | **Form-Feed Inconsistency Resolution & Persisted Canonical Value Confirmation:**<br/>1. Removed form-feed (`\f` / `\x0C`) from permitted surrounding whitespace. Explicitly defined permitted surrounding whitespace as spaces (`0x20`), horizontal tabs (`\t` / `0x09`), newlines (`\n` / `0x0A`), and carriage returns (`\r` / `0x0D`). Form-feeds anywhere in the input are strictly rejected (422).<br/>2. Updated test matrix to verify form-feed rejection and surrounding whitespace trimming.<br/>3. Explicitly confirmed that the normalized canonical email string (`$canonical`), never raw input, is persisted to `facility_invitations.email`.<br/>4. Confirmed that the generated database uniqueness column (`pending_email`) operates on that persisted canonical value. | **READ-ONLY SPECIFICATION ONLY**<br/>*(Implementation NOT Authorized)* |

> [!IMPORTANT]
> **Strict Read-Only Execution Notice:**  
> This revision is a **read-only architectural specification and security correction only**. In strict compliance with project boundaries, **zero application code, migrations, seeders, routes, or tests have been created or modified**. No Git staging or commits have occurred. Execution remains completely halted pending explicit stage authorization.

---

## 1. Executive Summary

FitForge is evolving into a commercial multi-tenant gym-management SaaS platform. Following the successful implementation and independent verification of Phase 1 Step 1.3 (*Role Normalization & Context-Aware Authorization Engine*), Step 1.4 (*Global Identity & Multi-Facility Registration Pipeline*), Step 1.4-A (*Identity Security Gap Closure*), and Step 1.5 (*Active Facility Context Switching & Session Security*), the platform provides robust multi-facility user sessions, session fixation defense, and fail-closed tenant boundaries.

This document establishes the authoritative, implementation-ready architectural plan for **Phase 1 Step 1.6: Staff Invitations & Access Delegation**.

Step 1.6 introduces the mechanism for facility owners and authorized facility managers to delegate operational access to gym employees (managers, fitness trainers, and front-desk floor staff) across independent facilities without compromising global identity integrity, cross-tenant isolation, or established RBAC boundaries.

This revised specification incorporates all required architectural refinements:
1. **Nullable `rejected_at` Tracking in Database & Eloquent Model**
2. **Canonical Email Normalization Policy (Permitted Surrounding Whitespace: Spaces, Tabs, Newlines, Carriage Returns; Form-Feed & Internal Whitespace Strictly Rejected; Persisted Canonical Value Guaranteed)**
3. **Strict Separation of Global Account Approval vs Facility Membership Approval**
4. **Resolved Pending-Staff Middleware Routing & Route Shielding**
5. **Pessimistic Row-Lock Expiry & Concurrent Acceptance Workflow**
6. **Authoritative Canonical Role Mapping Specification**
7. **Comprehensive Token-Bearing URL Logging Protection**

---

## 2. Scope and Authorization Boundary

### 2.1 Authorized Planning Scope
1. **Facility-Scoped Staff Invitations:** Designing a secure invitation system allowing authorized facility owners and managers to invite staff into a specific gym facility.
2. **Cryptographic Token Architecture:** Formulating 256-bit cryptographic entropy, single-use, hashed invitation tokens with time-bound expiration, URL logging protection, and instant invalidation upon acceptance or revocation.
3. **Dual Identity Acceptance Workflows:** Designing secure acceptance pipelines for both **New Users** (account creation + email verification + restricted "Under Review" state) and **Existing Users** (credential verification + facility membership attachment + session context update).
4. **Hierarchical Role Delegation:** Establishing strict role-assignment boundaries preventing privilege escalation (e.g., managers cannot delegate ownership or create peers with equal/higher authority than themselves).
5. **Multi-Team Spatie RBAC Integration:** Synchronizing invitation acceptance directly with Spatie Laravel-Permission team context (`team_id = gym_id`) using the authoritative role mapping specification.
6. **Continuous Mid-Session Guard Integration:** Ensuring new staff memberships integrate seamlessly with Step 1.5's `EnsureActiveMembership` middleware and `POST /api/facility/switch` context switching.
7. **Audit Logging & Accountability:** Designing immutable event logging for all invitation lifecycles via `PlatformAuditService` and `audit_logs`.

### 2.2 Strict Prohibitions (Read-Only Planning Constraints)
- **NO** application source-code modifications.
- **NO** migrations or database schema changes.
- **NO** route, controller, model, middleware, or frontend implementation.
- **NO** Composer or NPM dependency installation or removal.
- **NO** test creation or modification.
- **NO** database records or seeders changed.
- **NO** Git staging, commits, resets, or destructive operations.
- **DO NOT** begin Stage 1.6-A implementation without explicit, separate authorization.

---

## 3. Existing Codebase Architecture Discovery & Verified Baseline

### 3.1 Runtime Stack & Verified Baseline
- **Laravel Framework:** `13.42.0` on PHP `8.4.1`
- **Frontend Stack:** React `19.2`, Inertia React `3.0`, Tailwind CSS `v4`
- **Database Engine:** MySQL 8.0+ (production/development); SQLite `:memory:` (automated feature test suite)
- **Authorization Package:** `spatie/laravel-permission` (`v6.16.0`) with `teams = true` configured in `config/permission.php`
- **Authentication Engine:** Laravel Fortify (`v1.23.0`) with Passkey and 2FA support
- **Full Application Regression Baseline:** **369 passed, 0 failed, 1,847 assertions** in 13.4s (`php artisan test --parallel`).
- **Baseline Patch SHA256:** `f078d37c9e80231c7a051410bfac580654093e64aebc42dc6b49accfe29cc4f2` (Verified exact match).

### 3.2 Verified Canonical Role System & `normalizeRole()`
In [app/Models/User.php](file:///Users/amanmehta/Desktop/FitForge/app/Models/User.php#L358-L377), roles are normalized to canonical lowercase strings:
```php
public static function normalizeRole(?string $role): ?string
{
    if ($role === null) return null;
    $trimmed = str_replace('-', '_', strtolower(trim($role)));
    return match ($trimmed) {
        'owner', 'gym_owner' => 'owner',
        'manager', 'gym_manager' => 'manager',
        'trainer', 'coach', 'fitness_coach' => 'trainer',
        'floor_staff', 'staff' => 'floor_staff',
        'member', 'athlete', 'gym_member' => 'member',
        'super_admin', 'superadmin', 'platform_super_admin' => 'super_admin',
        default => $trimmed,
    };
}
```
In [database/seeders/DatabaseSeeder.php](file:///Users/amanmehta/Desktop/FitForge/database/seeders/DatabaseSeeder.php#L228-L235), Spatie roles are provisioned per team (`team_id = gym_id`): `gym_owner`, `gym_manager`, `trainer`, `floor_staff`, `member`.

### 3.3 Verified Global Identity & Account Status (`User`)
- **Email Normalization Mutator:** Protected by `setEmailAttribute($value)` enforcing `strtolower(trim((string) $value))` on [User.php#L135-L138](file:///Users/amanmehta/Desktop/FitForge/app/Models/User.php#L135-L138).
- **Global Status Column (`users.status`):** `enum('active', 'suspended', 'banned')`, default `'active'` (defined in [2026_11_11_120000_add_role_and_phone_to_users_table.php](file:///Users/amanmehta/Desktop/FitForge/database/migrations/2026_11_11_120000_add_role_and_phone_to_users_table.php)).
- **Global Approval Column (`users.approval_status`):** `enum('pending', 'approved', 'rejected')`, default `'approved'` (defined in [2026_11_11_183604_add_tenant_and_saas_fields_to_gyms_and_users.php](file:///Users/amanmehta/Desktop/FitForge/database/migrations/2026_11_11_183604_add_tenant_and_saas_fields_to_gyms_and_users.php)).
- **Available Facilities Discovery:** `User::availableFacilities()` returns all active gyms where the user holds direct ownership or an approved membership (`gym_user.status === 'approved'`), exposing `{id, name, slug, brand_color, role, is_owner}`.

### 3.4 Verified Facility Tenant Model (`Gym`)
- Represents independent gym facilities ([app/Models/Gym.php](file:///Users/amanmehta/Desktop/FitForge/app/Models/Gym.php)).
- Contains `owner_id` (foreign key to `users`), `status` (`enum('active', 'pending', 'suspended')`), `slug` (unique alpha-dash string), and operational settings JSON.
- Direct facility ownership is evaluated via `$gym->owner_id === $user->id` or `$user->ownedGyms()->where('gyms.id', $gym->id)->exists()`.

### 3.5 Verified Membership Pivot Table (`gym_user`)
- Defined in [database/migrations/2026_11_11_120002_create_gym_user_table.php](file:///Users/amanmehta/Desktop/FitForge/database/migrations/2026_11_11_120002_create_gym_user_table.php):
  - `gym_id`: `foreignId` -> `gyms.id` (cascade delete)
  - `user_id`: `foreignId` -> `users.id` (cascade delete)
  - `role`: `string(50)` (default: `'member'`)
  - `status`: `enum('pending', 'approved', 'suspended', 'inactive')` (default: `'approved'`)
  - `joined_at`: `timestamp`
  - `approved_by_user_id`: `foreignId` -> `users.id` (nullable, set null)
- **Constraints & Composite Indexes:**
  - `UNIQUE (gym_id, user_id)` — Guarantees a user holds at most one membership record per gym.
  - `INDEX (gym_id, status)` — Accelerates facility roster queries.
  - `INDEX (user_id, status)` — Accelerates multi-facility lookups (`gym_user_user_id_status_index` added in Step 1.4-A).

### 3.6 Verified Employee Profile Model (`EmployeeProfile`)
- Defined in [database/migrations/2026_11_11_120003_create_member_and_employee_profiles_table.php](file:///Users/amanmehta/Desktop/FitForge/database/migrations/2026_11_11_120003_create_member_and_employee_profiles_table.php):
  - `gym_id`: `foreignId` -> `gyms.id` (cascade delete)
  - `user_id`: `foreignId` -> `users.id` (cascade delete)
  - `job_title`: `string(100)`
  - `specialization`: `string(255)` (nullable)
  - `bio`: `text` (nullable)
  - `hourly_rate`: `decimal(10, 2)` (nullable)
  - `commission_rate`: `decimal(5, 2)` (nullable)
  - `hire_date`: `date` (nullable)
  - `UNIQUE (gym_id, user_id)`

### 3.7 Verified Spatie Team Context & Cache Invalidation Mechanics
In [app/Services/TenantContext.php](file:///Users/amanmehta/Desktop/FitForge/app/Services/TenantContext.php#L20-L27) and [app/Models/User.php](file:///Users/amanmehta/Desktop/FitForge/app/Models/User.php#L510-L519):
- Calling `setTenant(?Gym $tenant)` synchronizes Spatie team ID:
  ```php
  setPermissionsTeamId($tenant?->id);
  app(\Spatie\Permission\PermissionRegistrar::class)->forgetCachedPermissions();
  $this->flushAuthUserPermissionsCache();
  ```
- `User::syncSpatieTeamContext()` tracks `activeSpatieTeamId`. When the active team ID changes or is reset, it immediately unsets the in-memory `$user->relations['roles']` and `$user->relations['permissions']`.

### 3.8 Verified Continuous Guard Integration (`EnsureActiveMembership`, Step 1.5)
In [app/Http/Middleware/EnsureActiveMembership.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Middleware/EnsureActiveMembership.php):
- Evaluates on every authenticated request within a tenant context.
- **Neutral Route Whitelist:** Step 1.5 provides an explicit bypass list for platform-wide neutral routes (`super-admin/*`, `logout`, `settings*`, `api/facility/switch`).
- **Required Refinement for Pending Staff:**
  The neutral whitelist includes `application-under-review`.
  When a staff member's facility membership is `pending` (`gym_user.status === 'pending'`) or their global account is `pending` (`User.approval_status === 'pending'`):
  - Any request targeting operational routes (`/dashboard`, `/api/*`, `/finance/*`) is intercepted:
    - API requests fail closed with `403 Forbidden` (`{"success": false, "message": "Your staff membership is pending approval."}`).
    - Web browser requests are redirected to `/application-under-review`.
  - The whitelisted `/application-under-review` route serves the restricted status screen without exposing operational data or triggering circular redirects.

---

## 4. Authoritative Canonical Role Mapping Specification

### 4.1 Role Discrepancy & Analysis
A critical finding from codebase inspection is that **canonical application role names are NOT identical to seeded Spatie team role names**:
- In `gym_user` table: the pivot stores normalized canonical strings: `'manager'`, `'trainer'`, `'floor_staff'`.
- In Spatie `roles` table: [DatabaseSeeder.php#L231-L235](file:///Users/amanmehta/Desktop/FitForge/database/seeders/DatabaseSeeder.php#L231-L235) provisions Spatie team roles using:
  - `gym_owner` (not `owner`)
  - `gym_manager` (not `manager`)
  - `trainer`
  - `floor_staff`
  - `member`

Attempting to execute `$user->assignRole('manager')` in a tenant team where only `gym_manager` exists causes Spatie to throw an unhandled `RoleDoesNotExist` exception.

### 4.2 Authoritative Mapping Matrix

| Invitation Role (`facility_invitations.role`) | Canonical App Role (`gym_user.role`) | Seeded Spatie Role Name (`roles.name`) | Normalized Role (`User::normalizeRole()`) | Permitted in Staff Invitations? |
| :--- | :--- | :--- | :--- | :---: |
| `manager` | `'manager'` | `'gym_manager'` | `'manager'` | **YES** |
| `trainer` | `'trainer'` | `'trainer'` | `'trainer'` | **YES** |
| `floor_staff` | `'floor_staff'` | `'floor_staff'` | `'floor_staff'` | **YES** |
| `owner` | `'owner'` | `'gym_owner'` | `'owner'` | **STRICTLY PROHIBITED (422)** |
| `super_admin` | `'super_admin'` | `'super_admin'` | `'super_admin'` | **STRICTLY PROHIBITED (422)** |
| `member` | `'member'` | `'member'` | `'member'` | **STRICTLY PROHIBITED (422)** |

### 4.3 Mapping Service Implementation
All role conversions between invitation payloads, pivot storage, and Spatie team role assignment must pass through an authoritative mapper in `app/Services/InvitationTokenService.php`:

```php
namespace App\Services;

class InvitationTokenService
{
    /**
     * Map invitation role to canonical gym_user pivot role.
     */
    public static function mapToCanonicalRole(string $role): string
    {
        return match (strtolower(trim($role))) {
            'manager', 'gym_manager' => 'manager',
            'trainer', 'coach', 'fitness_coach' => 'trainer',
            'floor_staff', 'staff' => 'floor_staff',
            default => throw new \InvalidArgumentException("Invalid staff invitation role: {$role}"),
        };
    }

    /**
     * Map invitation role to Spatie team role name.
     */
    public static function mapToSpatieRole(string $role): string
    {
        return match (strtolower(trim($role))) {
            'manager', 'gym_manager' => 'gym_manager',
            'trainer', 'coach', 'fitness_coach' => 'trainer',
            'floor_staff', 'staff' => 'floor_staff',
            default => throw new \InvalidArgumentException("Invalid staff invitation role: {$role}"),
        };
    }
}
```

---

## 5. Invitation Security Architecture & Lifecycle Engine

### 5.1 Cryptographic Token Architecture
- **Entropy Generation:** Plaintext tokens are generated using cryptographically secure pseudorandom bytes:
  ```php
  $plainTextToken = bin2hex(random_bytes(32)); // 64 hexadecimal characters, 256 bits of entropy
  ```
- **One-Way Hashing:** The database **NEVER** stores plaintext tokens. Only the raw SHA-256 hash is persisted:
  ```php
  $tokenHash = hash('sha256', $plainTextToken); // 64 hex characters
  ```
- **Lookup Execution:** When an incoming token arrives, it is hashed via `hash('sha256', $token)` and queried via indexed lookup. No plaintext token is ever exposed in database dumps or query logs.

### 5.2 Token-Bearing URL Logging Protection
Plaintext tokens embedded in URL paths (`/invitations/{token}`) present an exposure risk if written to operational logs. The architecture establishes defense-in-depth logging controls across the entire infrastructure:

1. **Laravel Request Logging & Exception Redaction:**
   In `bootstrap/app.php` and custom logging formatters, request URIs containing the 64-character token are sanitized prior to logging:
   ```php
   // Redacts /invitations/[64-char-hex] to /invitations/[REDACTED_TOKEN]
   $sanitizedUri = preg_replace('#/invitations/[a-f0-9]{64}#i', '/invitations/[REDACTED_TOKEN]', $request->getRequestUri());
   ```
   Exception stack traces and debug dumps must filter the `token` parameter from route parameters.
2. **Reverse Proxy & Web Server Access Logs (Nginx / Cloudflare):**
   - Web server access logs must be configured to mask or exclude token strings on `/invitations/` endpoints.
   - Recommended Nginx map directive for access logging:
     ```nginx
     map $request_uri $sanitized_request_uri {
         ~^(/invitations/)[a-f0-9]{64}(.*)$ $1[REDACTED_TOKEN]$2;
         default $request_uri;
     }
     ```
3. **Application Performance Monitoring (APM) & Error Trackers:**
   APM integrations (Sentry, Datadog, New Relic) must be configured with URI scrubbing rules to redact tokens from transaction names and breadcrumb URLs.
4. **Browser Leakage Defense:**
   - `Referrer-Policy: no-referrer` header strips the entire URL from outgoing requests when loading assets or clicking external links.
   - `Cache-Control: no-store, no-cache, must-revalidate, max-age=0, private` guarantees the token-bearing URL and page content are never stored on disk or shared proxy caches.
   - Zero external trackers or third-party analytics scripts on invitation pages.

### 5.3 Complete Finite State Machine

```mermaid
stateDiagram-v2
    [*] --> pending: Owner/Manager creates invitation
    pending --> accepted: Invitee completes POST acceptance
    pending --> revoked: Inviter or Owner revokes invitation
    pending --> expired: Expiration threshold reached (72 hours)
    pending --> rejected: Invitee explicitly POST declines
    accepted --> [*]: Immutable terminal state
    revoked --> [*]: Immutable terminal state
    expired --> [*]: Immutable terminal state
    rejected --> [*]: Immutable terminal state
```

### 5.4 Clarified Expiry Workflow & Concurrency Safety
A critical defect in naive transaction handling is updating an invitation record to `status = 'expired'` and then calling `abort(410, ...)`. In Laravel, `abort()` throws an `HttpException`, which triggers a transaction rollback, wiping out the status update and leaving the invitation stuck in `pending`!

To ensure transaction-safe expiry without rollback, while handling concurrent race conditions between acceptance and expiry:

```mermaid
sequenceDiagram
    autonumber
    actor Client as Invitee / Client Request
    participant DB as Database Transaction & Lock
    participant Audit as PlatformAuditService

    Client->>DB: Acquire lock: FacilityInvitation::where('token_hash', $hash)->lockForUpdate()
    alt Record Status is NOT pending
        DB-->>Client: Release lock & return terminal status (409 if accepted, 410 if revoked/rejected/expired)
    else Record is pending BUT now() > expires_at
        DB->>DB: Update status = 'expired', updated_at = now()
        DB->>Audit: Record 'staff.invitation.expired'
        DB->>DB: COMMIT TRANSACTION (Lock released, status permanently persisted)
        DB-->>Client: Return HTTP 410 Gone (Render expired view or JSON 410)
    else Record is pending AND unexpired (Acceptance Flow)
        DB->>DB: Execute atomic acceptance & provisioning
        DB->>DB: Update status = 'accepted', accepted_at = now()
        DB->>DB: COMMIT TRANSACTION
        DB-->>Client: Return Success / Redirect to /application-under-review
    end
```

#### Step-by-Step Expiry Protocol:
1. **Pessimistic Lock Acquisition:** The invitation is queried under exclusive row lock:
   ```php
   $invitation = FacilityInvitation::where('token_hash', $tokenHash)->lockForUpdate()->first();
   ```
2. **Status & Expiry Evaluation Under Lock:**
   - If `status !== 'pending'`, return terminal response (409 Conflict if already accepted; 410 Gone if already revoked/rejected/expired).
   - If `status === 'pending'` and `now()->isAfter($invitation->expires_at)`:
     - Update record: `status = 'expired'`.
     - Record structured audit log: `staff.invitation.expired`.
     - **Commit the transaction immediately.**
     - **Only AFTER successful commit**, return HTTP `410 Gone`.
3. **Concurrent Acceptance and Expiry Race Safety:**
   - If the **acceptance request** acquires the lock first: It re-checks `now()->isAfter(expires_at)`. If valid, it provisions access, marks `'accepted'`, and commits. If expired, it transitions to `'expired'`, commits, and returns 410.
   - If the **expiry request** acquires the lock first: It marks `'expired'`, commits, and returns 410. A simultaneous acceptance request waiting on the lock then awakens, inspects `status`, sees it is `'expired'`, and immediately aborts with 410 without executing provisioning or writing partial records.

### 5.5 Token Rotation & Safe Resend Protocol
- **Applicability:** Only invitations with status `'pending'` can be resent.
- **Instant Invalidation of Previous Link:** Resending an invitation generates a brand-new 256-bit token, updates `token_hash = hash('sha256', $newToken)`, resets `expires_at = now()->addHours(72)`, and dispatches a fresh email.
- Any previously clicked email links are rendered instantly invalid (`404` / `410`).

### 5.6 Inviter Attribution & Foreign Key Safety
- **Foreign Key Definition:**
  ```php
  $table->foreignId('invited_by_user_id')->nullable()->constrained('users')->onDelete('set null');
  $table->foreignId('accepted_by_user_id')->nullable()->constrained('users')->onDelete('set null');
  $table->foreignId('revoked_by_user_id')->nullable()->constrained('users')->onDelete('set null');
  ```
- **Cascade Prevention:** `onDelete('set null')` is mandatory. Under no circumstances may an invitation record be cascaded-deleted if the inviter's user account is deleted.
- **Permanent Audit Attribution Snapshots:** The `facility_invitations` table records `inviter_email_snapshot` and `inviter_name_snapshot` string columns, guaranteeing permanent compliance history even if the user record is purged.

---

## 6. Strict HTTP GET / POST Separation & Pre-Fetch Protection

### 6.1 Strictly Read-Only GET
- **Zero State Mutation:** `GET /invitations/{token}` is **strictly read-only**.
- **Email Pre-Fetch Safety:** Automated email security gateways (Microsoft Defender Safe Links, Proofpoint) and browser pre-fetchers execute GET requests on all links in inbound emails.
- Under no circumstances will a GET request:
  - Accept an invitation.
  - Decline an invitation.
  - Create a user account.
  - Attach a `gym_user` pivot record.
  - Consume, invalidate, or mutate a token.
- **GET Response Payload:** Renders a clean Inertia view presenting gym branding, designated role, read-only email, and contextual action forms (Register & Accept, Login & Accept, or Decline).

### 6.2 Browser Security Headers
The GET response strictly enforces:
```http
Referrer-Policy: no-referrer
Cache-Control: no-store, no-cache, must-revalidate, max-age=0, private
Pragma: no-cache
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
```

### 6.3 POST `/invitations/{token}/accept`: Independent Revalidation & Pessimistic Lock
- **Explicit Action:** Requires a CSRF-protected POST request.
- **Validation Pipeline:** Independently executes under an exclusive database lock (`lockForUpdate()`):
  1. Re-validates token hash exists.
  2. Re-validates `status === 'pending'`.
  3. Re-validates `now() <= expires_at`.
  4. Re-validates target gym `status === 'active'`.
  5. Re-validates recipient identity (authenticated email match or valid new registration).

### 6.4 POST `/invitations/{token}/decline`: Explicit CSRF-Protected Decline Workflow
- Explicitly transitions status from `pending` to `rejected`, records `rejected_at = now()`, audits `staff.invitation.declined`, and renders confirmation without altering user accounts or passwords.

### 6.5 Dedicated Route Rate Limiting
- `throttle:invitation-view`: Max 10 requests per minute per IP for GET `/invitations/{token}`.
- `throttle:invitation-action`: Max 5 requests per minute per IP for POST `/invitations/{token}/accept` and `/decline`.

---

## 7. Canonical Email Normalization & Identity Approval Separation

### 7.1 Authoritative Email Normalization Policy
To prevent email collision, identity spoofing, bypasses, or duplicate accounts across the application and database, FitForge establishes **one authoritative email normalization policy**:

```php
namespace App\Services;

use Illuminate\Validation\ValidationException;

class InvitationTokenService
{
    /**
     * Authoritative Email Normalization Policy.
     * 
     * 1. Trims permitted surrounding whitespace strictly: standard spaces (' ', 0x20),
     *    horizontal tabs ('\t', 0x09), newlines ('\n', 0x0A), and carriage returns ('\r', 0x0D).
     * 2. Form-feed ('\f', 0x0C) is EXCLUDED from permitted whitespace. Form-feeds anywhere
     *    in the input are strictly rejected.
     * 3. Strictly REJECTS any internal whitespace instead of silently stripping it, preventing
     *    an invalid input from mutating into another user's valid identity.
     * 4. Converts to canonical lowercase.
     * 5. Enforces strict RFC email validation.
     * 6. Returns the normalized canonical value to be persisted directly to the database.
     */
    public static function normalizeEmail(?string $email): ?string
    {
        if ($email === null) {
            return null;
        }

        $raw = (string) $email;

        // 1. Form-feed ('\f' / \x0C) is strictly prohibited anywhere in input
        if (str_contains($raw, "\f") || str_contains($raw, "\x0C")) {
            throw ValidationException::withMessages([
                'email' => 'The email address contains invalid control characters (form-feed).',
            ]);
        }

        // 2. Trim strictly permitted surrounding whitespace (spaces, tabs, newlines, carriage returns)
        $trimmed = trim($raw, " \t\n\r");

        // 3. Reject ANY internal whitespace (spaces, tabs, newlines, carriage returns, vertical tabs)
        if (preg_match('/\s/', $trimmed)) {
            throw ValidationException::withMessages([
                'email' => 'The email address must not contain internal whitespace.',
            ]);
        }

        // 4. Canonical lowercase conversion
        $canonical = strtolower($trimmed);

        // 5. RFC email format validation
        if (!filter_var($canonical, FILTER_VALIDATE_EMAIL)) {
            throw ValidationException::withMessages([
                'email' => 'The email address must be a valid RFC-compliant email address.',
            ]);
        }

        return $canonical;
    }
}
```

#### Persisted Canonical Value Guarantee:
- **Canonical Persistence:** When creating or updating invitations (`FacilityStaffController` and `FacilityInvitation::boot()`), the application **always persists the normalized canonical email string (`$canonical`), never the raw input**.
  ```php
  $invitation->email = InvitationTokenService::normalizeEmail($request->email);
  ```
  Raw user input containing permitted surrounding whitespace is discarded immediately after canonical conversion.

#### Database Uniqueness Column Operation:
In the migration, the stored generated column operates directly on that persisted canonical value:
```sql
pending_email VARCHAR(255) GENERATED ALWAYS AS (
    CASE WHEN status = 'pending' THEN LOWER(TRIM(email)) ELSE NULL END
) STORED;

CREATE UNIQUE INDEX facility_invitations_gym_pending_email_unique 
ON facility_invitations (gym_id, pending_email);
```
- Because `facility_invitations.email` stores the already-canonical, trimmed, lowercase email, the generated column `LOWER(TRIM(email))` evaluates to the exact same canonical string as PHP's `InvitationTokenService::normalizeEmail()`.
- **Identity Mutation Defense:** An invalid input containing internal whitespace (e.g., `sta ff@example.com`, `staff @example.com`, `staff\texample@domain.com`) or form-feed control characters (`\f`) is rejected upfront with a `422 Unprocessable Entity` validation exception. It is **never** silently stripped or mutated into `staff@example.com`. This guarantees that distinct invalid inputs cannot silently become another user's valid email identity.

### 7.2 Strict Separation of Global Account Approval vs Facility Membership Approval
FitForge enforces an explicit boundary between **Global Platform Account Approval** and **Facility Membership Approval**:

```mermaid
flowchart TD
    subgraph GlobalLayer["1. Global Platform Identity Layer (Super Admin Authority)"]
        GA["User.status = 'active'<br/>User.approval_status = 'approved'"]
        GP["User.approval_status = 'pending'<br/>(Restricted to Under Review)"]
        GR["User.approval_status = 'rejected'<br/>User.status = 'suspended'<br/>(Blocked Completely)"]
    end

    subgraph FacilityLayer["2. Facility Membership Layer (Facility Owner Authority)"]
        FA["gym_user.status = 'approved'<br/>(Facility Affiliation Granted)"]
        FP["gym_user.status = 'pending'<br/>(Facility Onboarding Pending)"]
        FI["gym_user.status = 'inactive'<br/>(Facility Access Revoked)"]
    end

    subgraph OperationalDecision["3. Runtime Operational Access (User::currentRole())"]
        OP_ALLOW["OPERATIONAL ACCESS GRANTED<br/>(Manager / Trainer / Floor Staff)"]
        OP_DENY["FAIL CLOSED (null / 403 Forbidden)<br/>No Operational Data or Actions"]
    end

    GA -->|AND| FA --> OP_ALLOW
    GP --> OP_DENY
    GR --> OP_DENY
    FP --> OP_DENY
    FI --> OP_DENY
```

#### Core Principles:
1. **Global Approval Pending = No Operational Access:**
   If `User.approval_status === 'pending'`, the user has **ZERO** operational access anywhere on FitForge, regardless of any facility membership status.
2. **Facility Membership Pending = No Operational Access:**
   If `gym_user.status === 'pending'`, the user has **ZERO** operational access within that facility, even if their global account is approved.
3. **Both Must Be Approved:**
   Operational access requires **BOTH** `User.approval_status === 'approved'` AND `gym_user.status === 'approved'`. If either is pending, suspended, or inactive, `User::currentRole()` evaluates to `null` and `EnsureActiveMembership` denies access.
4. **Facility Owners Cannot Override Global Approval:**
   A facility owner has exclusive authority over `gym_user.status` for their facility, but **ZERO authority** over `users.approval_status`. When an owner approves a pending staff application (`POST /api/facility/staff/{user}/approve`), it transitions only `gym_user.status = 'approved'`. It **cannot** modify or override `users.approval_status`. Only a Platform Super Admin can grant global platform approval.

### 7.3 Resolved Pending-Staff Middleware Routing & Route Shielding
To resolve any contradiction between Step 1.5's `EnsureActiveMembership` and the Step 1.6 staff onboarding flow:

1. **Neutral Whitelist Addition:**
   In [app/Http/Middleware/EnsureActiveMembership.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Middleware/EnsureActiveMembership.php), `application-under-review` is added to the safe neutral bypass list alongside `logout`, `settings*`, and `api/facility/switch`.
2. **Strict Operational Shielding:**
   When an authenticated staff member with `gym_user.status === 'pending'` or `User.approval_status === 'pending'` requests any operational route:
   - **API / JSON Requests (`/api/*`):** Immediately rejected with `403 Forbidden`:
     ```json
     {"success": false, "message": "Your staff membership is pending approval."}
     ```
   - **Web Browser Requests (`/dashboard`, `/finance/*`, `/roster/*`):** Redirected to `route('application.under-review')`.
3. **Safe "Application Under Review" Experience:**
   The route `GET /application-under-review` renders `resources/js/pages/auth/application-under-review.tsx`, displaying facility branding and review status. It connects to **zero operational APIs** and renders **zero business metrics, member directories, or financial data**.

---

## 8. Concurrency Control, Atomic Acceptance & Database-Enforced Deduplication

### 8.1 Database-Enforced Normalized Email Uniqueness (MySQL & SQLite)
In MySQL 8.0+ and SQLite 3.38+:
```sql
pending_email VARCHAR(255) GENERATED ALWAYS AS (
    CASE WHEN status = 'pending' THEN LOWER(TRIM(email)) ELSE NULL END
) STORED;

CREATE UNIQUE INDEX facility_invitations_gym_pending_email_unique 
ON facility_invitations (gym_id, pending_email);
```
- In SQL standards, multiple `NULL` values do not collide in unique indexes.
- When `status = 'pending'`, `pending_email` equals the canonical lowercase trimmed email. The unique constraint guarantees at most one pending invitation per gym and email.
- When an invitation transitions to `accepted`, `revoked`, `expired`, or `rejected`, `pending_email` becomes `NULL`, automatically permitting subsequent invitations.

### 8.2 Real Database Concurrency Verification: SQLite vs MySQL
- **SQLite Limitation Acknowledged:** In SQLite `:memory:`, file/database locking applies; `lockForUpdate()` is syntax-compatible but does not execute true row-level locks like MySQL InnoDB.
- **Verification Strategy:**
  - SQLite feature tests verify business logic, state transitions, unique constraint enforcement, and rollback behavior.
  - True multi-threaded row locking (`SELECT ... FOR UPDATE`) is verified via a dedicated MySQL 8.0 concurrency test suite (`tests/Feature/MysqlStaffInvitationConcurrencyTest.php`) using concurrent background processes against a real MySQL database.

### 8.3 Atomic All-or-Nothing Transaction Pipeline
Inside the acceptance transaction:
1. Lock acquired on `FacilityInvitation` and `Gym`.
2. User resolved or created with derived email.
3. `gym_user` upserted with `status = 'pending'` (new user) or `'approved'` (pre-approved existing user).
4. `EmployeeProfile` upserted with job title and hire date.
5. Spatie team role assigned using `InvitationTokenService::mapToSpatieRole($invitation->role)`.
6. Invitation marked `status = 'accepted'`.
7. Structured audit log recorded.
If any step throws, the entire transaction rolls back cleanly with zero partial access.

---

## 9. Staff Lifecycle Management: Immediate Role-Change Enforcement

### 9.1 Complete Authorization Matrix: Staff Operations

| Action | Facility Owner | Facility Manager | Trainer / Floor Staff | Super Admin (Support Session) | Super Admin (No Session) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Invite Manager** | **ALLOWED** | **DENIED (403)** | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |
| **Invite Trainer** | **ALLOWED** | **ALLOWED** | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |
| **Invite Floor Staff** | **ALLOWED** | **ALLOWED** | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |
| **Revoke Any Pending Invite** | **ALLOWED** | **DENIED (403)** | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |
| **Revoke Own Pending Invite** | **ALLOWED** | **ALLOWED** | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |
| **Resend Pending Invite** | **ALLOWED** | **ALLOWED** *(Own only)* | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |
| **Modify Staff Role** | **ALLOWED** | **DENIED (403)** | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |
| **Deactivate / Remove Staff** | **ALLOWED** | **DENIED (403)** | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |
| **Approve Pending Staff** | **ALLOWED** | **DENIED (403)** | **DENIED (403)** | **ALLOWED** *(Audited)* | **DENIED (403)** |

### 9.2 Role Modification Mechanics: Spatie Role Swap & Permissions Cache Flush
When a facility owner updates a staff member's role (`PUT /api/facility/staff/{user}`):
1. Update `gym_user.role = $newCanonicalRole`.
2. Update Spatie team role:
   ```php
   setPermissionsTeamId($gym->id);
   $staffUser->removeRole($oldSpatieRole);
   $staffUser->assignRole($newSpatieRole);
   ```
3. Purge Spatie cached permissions globally:
   ```php
   app(\Spatie\Permission\PermissionRegistrar::class)->forgetCachedPermissions();
   ```
4. Flush authenticated relations: `$staffUser->unsetRelation('roles'); $staffUser->unsetRelation('permissions');`.

### 9.3 Next-Request Enforcement Engine
- `EnsureActiveMembership` middleware verifies that the user holds an active membership (`gym_user.status === 'approved'`) and that the gym is active. **It does NOT inspect the role string itself**.
- **Role Changes are Enforced Dynamically by `User::currentRole()`:**
  On every HTTP request, `User::currentRole()` queries `gym_user` directly:
  ```php
  $membership = DB::table('gym_user')
      ->where('gym_id', $activeGym->id)
      ->where('user_id', $this->id)
      ->first(['role', 'status']);
  return static::normalizeRole($membership->role);
  ```
  Because `gym_user.role` was updated in the database and Spatie permissions cache was purged, **the demoted staff member's elevated permissions cease immediately on their next HTTP request**.

### 9.4 Immediate Session Ejection for Revoked Staff
When an employee's staff membership is deactivated (`DELETE /api/facility/staff/{user}`):
1. `gym_user.status` transitions to `'inactive'`.
2. Spatie team roles are detached.
3. On the deactivated user's **exact next HTTP request**, `EnsureActiveMembership` checks `gym_user.status`:
   ```php
   if ($membership->status !== 'approved') {
       $request->session()->forget('active_gym_id');
       $this->tenantContext->reset();
       return response()->json(['message' => 'Your membership at this facility is inactive.'], 403);
   }
   ```
4. The user is immediately ejected from the facility context.

### 9.5 Immutable Ownership Protection & Final Owner Invariant
- Gym ownership is anchored to `gyms.owner_id`. Staff management APIs **CANNOT** transfer ownership.
- The facility owner **CANNOT** be demoted or removed via staff management. Attempting to demote or deactivate the user matching `gym.owner_id` aborts immediately with `403 Forbidden`.

### 9.6 Non-Destructive Reversible Removal Protocol
- Removing staff never deletes the `users` row or the `employee_profiles` row. Historical payroll, shift logs, and audit logs are 100% preserved.
- Removal transitions `gym_user.status = 'inactive'`, allowing future reinstatement if desired.

---

## 10. Proposed Database Architecture & Schema Specifications

### 10.1 Proposed Migration: `create_facility_invitations_table`
```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('facility_invitations', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            
            // Inviter attribution: set null on user deletion to preserve audit history
            $table->foreignId('invited_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->string('inviter_name_snapshot', 255)->nullable();
            $table->string('inviter_email_snapshot', 255)->nullable();

            $table->string('email', 255); // Persisted normalized canonical value
            $table->string('role', 50); // Canonical: 'manager', 'trainer', 'floor_staff'
            $table->string('token_hash', 64)->unique(); // SHA-256 hash of 256-bit token
            $table->enum('status', ['pending', 'accepted', 'expired', 'revoked', 'rejected'])->default('pending');
            $table->timestamp('expires_at');
            
            // Acceptance tracking
            $table->timestamp('accepted_at')->nullable();
            $table->foreignId('accepted_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            
            // Revocation tracking
            $table->timestamp('revoked_at')->nullable();
            $table->foreignId('revoked_by_user_id')->nullable()->constrained('users')->onDelete('set null');

            // Rejection tracking
            $table->timestamp('rejected_at')->nullable();

            // Metadata: designation, job_title, specialization, commission notes
            $table->json('metadata')->nullable();
            $table->timestamps();

            // Generated column for database-level pending uniqueness
            // Operates on the persisted canonical email value
            $table->string('pending_email', 255)
                ->nullable()
                ->storedAs("CASE WHEN status = 'pending' THEN LOWER(TRIM(email)) ELSE NULL END");

            // Constraints & Indexes
            $table->unique(['gym_id', 'pending_email'], 'facility_invitations_gym_pending_email_unique');
            $table->index(['gym_id', 'status'], 'facility_invitations_gym_status_index');
            $table->index(['email', 'status'], 'facility_invitations_email_status_index');
            $table->index('expires_at', 'facility_invitations_expires_at_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('facility_invitations');
    }
};
```

### 10.2 Eloquent Model Specification (`FacilityInvitation`)
```php
namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class FacilityInvitation extends Model
{
    use HasFactory;

    protected $fillable = [
        'uuid',
        'gym_id',
        'invited_by_user_id',
        'inviter_name_snapshot',
        'inviter_email_snapshot',
        'email',
        'role',
        'token_hash',
        'status',
        'expires_at',
        'accepted_at',
        'accepted_by_user_id',
        'revoked_at',
        'revoked_by_user_id',
        'rejected_at',
        'metadata',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'accepted_at' => 'datetime',
        'revoked_at' => 'datetime',
        'rejected_at' => 'datetime',
        'metadata' => 'array',
    ];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
            if ($model->email) {
                // Ensure only normalized canonical value is persisted
                $model->email = \App\Services\InvitationTokenService::normalizeEmail($model->email);
            }
        });
    }

    public function isExpired(): bool
    {
        return now()->isAfter($this->expires_at);
    }

    public function isPending(): bool
    {
        return $this->status === 'pending' && !$this->isExpired();
    }

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class);
    }

    public function invitedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by_user_id');
    }

    public function acceptedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'accepted_by_user_id');
    }

    public function revokedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revoked_by_user_id');
    }
}
```

---

## 11. API and Routing Specification

### 11.1 Proposed API Endpoints

| Method | URI | Middleware | Action / Purpose | Authorization Guard |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/facility/invitations` | `web, auth, active_membership` | List active facility invitations | `isOwner() \|\| isManager()` |
| `POST` | `/api/facility/invitations` | `web, auth, active_membership` | Create & dispatch staff invitation | `isOwner() \|\| isManager()` (role-scoped) |
| `POST` | `/api/facility/invitations/{uuid}/resend` | `web, auth, active_membership` | Rotate token & resend invitation | `isOwner() \|\| (isManager() && own)` |
| `DELETE` | `/api/facility/invitations/{uuid}` | `web, auth, active_membership` | Revoke pending invitation | `isOwner() \|\| (isManager() && own)` |
| `GET` | `/invitations/{token}` | `web, throttle:invitation-view` | View invitation details (Read-only) | Public (Strictly read-only) |
| `POST` | `/invitations/{token}/accept` | `web, throttle:invitation-action` | Accept invitation & provision access | Public / Auth (Verified email match) |
| `POST` | `/invitations/{token}/decline` | `web, throttle:invitation-action` | Explicitly decline invitation | Public / Auth |
| `GET` | `/api/facility/staff` | `web, auth, active_membership` | List active facility staff roster | `isOwner() \|\| isManager()` |
| `PUT` | `/api/facility/staff/{user}` | `web, auth, active_membership` | Update staff role or job title | `isOwner()` only |
| `DELETE` | `/api/facility/staff/{user}` | `web, auth, active_membership` | Deactivate staff membership | `isOwner()` only |
| `POST` | `/api/facility/staff/{user}/approve` | `web, auth, active_membership` | Approve pending staff application | `isOwner()` only |
| `GET` | `/application-under-review` | `web, auth` | Restricted screen for pending staff | `auth` (Pending staff) |

---

## 12. Notification & Queue Architecture

### 12.1 Notification Class: `StaffInvitationNotification`
- **Queue Configuration:** Implements `ShouldQueue` for asynchronous processing.
- **Commit Guard:** Dispatched via `DB::afterCommit()`.
- **Payload:** Gym name and brand color, inviter name, assigned role, secure acceptance URL (`/invitations/{$token}`), 72-hour expiry notice, and security decline notice.

---

## 13. Audit Logging & Security Accountability

### 13.1 Structured Action Registry
All events recorded in `audit_logs` via `PlatformAuditService`:
- `staff.invitation.created`: Issued with UUID, email, role, gym ID.
- `staff.invitation.resent`: Token rotated and resent.
- `staff.invitation.revoked`: Cancelled by authorized inviter/owner.
- `staff.invitation.accepted`: Accepted by user.
- `staff.invitation.declined`: Explicitly declined (records `rejected_at`).
- `staff.invitation.expired`: Evaluated and committed as expired.
- `staff.role.updated`: Staff role modified by owner.
- `staff.membership.deactivated`: Staff deactivated.
- `staff.application.approved`: Pending staff approved by owner.

*Zero Secret Exposure Guarantee:* Plaintext tokens and passwords are never recorded.

---

## 14. Threat Model & Adversarial Analysis

| Threat ID | Threat Category | Attack Vector | Security Defense Specified |
| :--- | :--- | :--- | :--- |
| **THREAT-1.6-01** | Privilege Escalation | Manager invites peer as `owner` or `manager`. | Policy strictly denies: managers can only invite `trainer` or `floor_staff` (403). |
| **THREAT-1.6-02** | Cross-Tenant Injection | Attacker submits another gym's ID in payload. | Gym ID is resolved strictly from `TenantContext` session. Payload gym ID ignored. |
| **THREAT-1.6-03** | Token Enumeration | Attacker guesses 64-char token. | 256-bit entropy ($2^{256}$ keyspace) + route rate limiting (10 attempts/min). |
| **THREAT-1.6-04** | Database Leakage | Database backup compromised. | Only `SHA-256(token)` stored; plaintext token exists only in transit. |
| **THREAT-1.6-05** | Token Replay | Concurrent acceptance requests. | Pessimistic locking (`lockForUpdate()`) serializes requests; subsequent attempts encounter terminal state (409). |
| **THREAT-1.6-06** | Email Substitution | Logged-in user B accepts invite sent to user A. | Controller enforces `auth()->user()->email === $invitation->email`; fails closed (403). |
| **THREAT-1.6-07** | Pre-Fetch Invalidation | Email scanner pre-fetches GET link. | GET route is strictly read-only and never mutates state. |
| **THREAT-1.6-08** | URL Referrer Leakage | Invitee follows link to external asset. | `Referrer-Policy: no-referrer` header strips token from outgoing requests. |
| **THREAT-1.6-09** | Log Exposure of Token | Plaintext token logged in server/APM logs. | Token redaction filters in Laravel logger, reverse proxy, and APM. |
| **THREAT-1.6-10** | Stale Permissions | Demoted Manager retains elevated permissions. | Spatie cache purge (`forgetCachedPermissions()`) and dynamic `User::currentRole()` re-query. |
| **THREAT-1.6-11** | Suspended Gym Access | User accepts invite into suspended gym. | Acceptance guard verifies `gym.status === 'active'`; aborts with 403. |
| **THREAT-1.6-12** | Suspended User Access | Suspended global user accepts staff invite. | `User.status` evaluated; must be `'active'`, otherwise aborts with 403. |
| **THREAT-1.6-13** | Global Approval Bypass | Pending user gains operational access via invite. | Staff registration leaves `approval_status = 'pending'`, strictly constrained to `/application-under-review`. |
| **THREAT-1.6-14** | Duplicate Race | Simultaneous invitations to same email. | Stored generated column `UNIQUE (gym_id, pending_email)` strictly prevents duplicate rows. |
| **THREAT-1.6-15** | Final Owner Demotion | Admin demotes gym owner. | Owner protection guard aborts with 403 if target matches `gym.owner_id`. |
| **THREAT-1.6-16** | Expiry Rollback Antipattern | Expiry update rolled back by `abort(410)`. | Isolated expiry transaction commits before returning HTTP 410. |
| **THREAT-1.6-17** | Email Identity Mutation | Whitespace or control chars in invalid email mutate identity. | Normalization strictly rejects internal whitespace and form-feeds (`\f`) with 422; persists only canonical value. |

---

## 15. Frontend Integration Plan

1. **Sidebar Navigation ([resources/js/components/app-sidebar.tsx](file:///Users/amanmehta/Desktop/FitForge/resources/js/components/app-sidebar.tsx)):** Add `"Staff Team"` navigation link under `"Facility & Administration"` visible to `owner` and `manager` roles.
2. **Staff Roster Table ([resources/js/pages/dashboard.tsx](file:///Users/amanmehta/Desktop/FitForge/resources/js/pages/dashboard.tsx)):** Displays staff members, role badges, job titles, and owner actions (Edit Role, Deactivate, Approve Pending).
3. **Pending Invitations Sheet:** Displays outstanding invitations with Resend and Revoke buttons.
4. **Invite Staff Modal:** Clean dialog with email input, role select (`Manager`, `Trainer`, `Floor Staff`), and optional designation notes.
5. **Application Under Review Screen (`resources/js/pages/auth/application-under-review.tsx`):** Clean status page for pending staff users containing facility branding and application status notice.

---

## 16. Staged Implementation Plan with Mandatory Approval Checkpoints

Step 1.6 will be executed in **5 distinct, independently verifiable stages**. In accordance with strict development boundaries, **each stage requires formal user approval before the next stage can commence**:

```mermaid
flowchart TD
    P1["Stage 1.6-A: Database & Domain Model<br/>(Migration, Model, Relations, Constraints)"]
    CP1{"Checkpoint 1.6-A<br/>User Approval"}
    P2["Stage 1.6-B: Token Engine & Authorization Policies<br/>(Crypto Token, Role Mapper, Policy Gates)"]
    CP2{"Checkpoint 1.6-B<br/>User Approval"}
    P3["Stage 1.6-C: Email Dispatch & Acceptance Pipeline<br/>(Strict GET/POST, Dual Acceptance, Under Review)"]
    CP3{"Checkpoint 1.6-C<br/>User Approval"}
    P4["Stage 1.6-D: Management APIs & Dashboard UI<br/>(Staff CRUD, Roster, Under Review Page)"]
    CP4{"Checkpoint 1.6-D<br/>User Approval"}
    P5["Stage 1.6-E: Adversarial Testing & Certification<br/>(37 Feature Tests, MySQL Concurrency)"]
    CP5{"Final Step 1.6<br/>Certification"}

    P1 --> CP1 --> P2 --> CP2 --> P3 --> CP3 --> P4 --> CP4 --> P5 --> CP5
```

### Stage 1.6-A: Database Schema & Domain Model
- **Deliverables:**
  - Migration: `database/migrations/2026_11_20_000002_create_facility_invitations_table.php` (including `rejected_at` nullable timestamp, generated column `pending_email` with `LOWER(TRIM(email))`, and unique constraint).
  - Eloquent model: `app/Models/FacilityInvitation.php` with relations, scopes, `rejected_at` datetime cast, and canonical email normalization persistence in boot hook.
- **Stage Acceptance Criteria:** Migration runs cleanly forward and rolls back with zero side-effects. Unique constraint operates on persisted canonical value and prevents duplicate pending invitations.
- **Checkpoint 1.6-A:** Present migration and model to user; await explicit approval to proceed to Stage 1.6-B.

### Stage 1.6-B: Cryptographic Token Engine & Authorization Policies
- **Deliverables:**
  - Service: `app/Services/InvitationTokenService.php` (256-bit generation, SHA-256 hashing, authoritative `normalizeEmail` with form-feed and internal whitespace rejection, canonical role mapper, isolated expiry transaction).
  - Policy: `app/Policies/FacilityInvitationPolicy.php` enforcing owner/manager hierarchical role delegation matrix.
- **Stage Acceptance Criteria:** Token service never exposes plaintext tokens. Role mapper maps `manager` to `gym_manager` and rejects `owner`/`super_admin`. `normalizeEmail` rejects internal whitespace and form-feeds with 422.
- **Checkpoint 1.6-B:** Present service and policy tests; await explicit approval to proceed to Stage 1.6-C.

### Stage 1.6-C: Email Dispatch & Dual Acceptance Pipeline
- **Deliverables:**
  - Notification: `app/Notifications/StaffInvitationNotification.php` (queued markdown email).
  - Controller: `app/Http/Controllers/InvitationAcceptanceController.php` with strict GET/POST separation, URL logging protection, transaction-safe expiry, pessimistic row locking, and atomic provisioning.
  - Routes: Register GET `/invitations/{token}`, POST `/invitations/{token}/accept`, and POST `/invitations/{token}/decline`.
- **Stage Acceptance Criteria:** GET endpoint is read-only. New user registration derives email from invitation, persists canonical email, and provisions account into restricted "Under Review" state.
- **Checkpoint 1.6-C:** Present acceptance pipeline; await explicit approval to proceed to Stage 1.6-D.

### Stage 1.6-D: Facility Staff Management APIs & Dashboard UI
- **Deliverables:**
  - Controller: `app/Http/Controllers/FacilityStaffController.php` (listing, creation, revocation, resend, role modification, deactivation, staff approval).
  - UI Components: Staff roster tab in `resources/js/pages/dashboard.tsx`, `resources/js/components/app-sidebar.tsx`, and `resources/js/pages/auth/application-under-review.tsx`.
- **Stage Acceptance Criteria:** Only owners can modify roles or deactivate staff. Final owner demotion is blocked. Self-removal is blocked. Pending staff strictly contained to `/application-under-review`.
- **Checkpoint 1.6-D:** Present staff management APIs and UI; await explicit approval to proceed to Stage 1.6-E.

### Stage 1.6-E: Adversarial Testing Suite & Final Certification
- **Deliverables:**
  - Feature test suite: `tests/Feature/Step16StaffInvitationsAndAccessDelegationTest.php` (37 test scenarios).
  - Dedicated MySQL concurrency test suite: `tests/Feature/MysqlStaffInvitationConcurrencyTest.php`.
  - Implementation report: `docs/architecture/PHASE_1_STEP_1_6_IMPLEMENTATION_REPORT.md`.
- **Stage Acceptance Criteria:** All 37 feature tests pass. MySQL concurrency test confirms InnoDB row locking. Regression suite (369+ tests) passes with zero regressions. Baseline patch SHA256 matches exact baseline.
- **Final Step 1.6 Certification:** Complete and submit implementation report to user.

---

## 17. Expanded Adversarial Test Suite Specification

The test suite will implement **37 comprehensive test scenarios**:

1. `test_facility_owner_can_create_staff_invitation_with_valid_roles`
2. `test_facility_manager_can_invite_trainer_and_floor_staff`
3. `test_facility_manager_cannot_invite_manager_or_owner`
4. `test_ordinary_staff_and_members_cannot_create_invitations`
5. `test_invitation_creation_rejects_arbitrary_or_owner_roles`
6. `test_invitation_token_is_stored_as_sha256_hash_never_plaintext`
7. `test_single_active_invitation_per_email_per_facility_is_enforced_by_database_constraint`
8. `test_email_normalization_trims_surrounding_spaces_and_converts_to_canonical_lowercase`
9. `test_email_normalization_trims_surrounding_tabs_newlines_and_carriage_returns`
10. `test_email_normalization_strictly_rejects_form_feed_characters_anywhere_in_input`
11. `test_email_normalization_strictly_rejects_internal_whitespace_with_validation_exception`
12. `test_distinct_invalid_email_inputs_cannot_silently_mutate_into_another_users_identity`
13. `test_normalized_canonical_email_is_persisted_in_invitation_record_not_raw_input`
14. `test_owner_cannot_invite_user_who_is_already_active_member`
15. `test_owner_cannot_invite_user_who_is_suspended_at_facility`
16. `test_invitation_can_be_resent_with_new_token_hash_and_extended_expiration`
17. `test_resending_invitation_immediately_invalidates_previous_token`
18. `test_invitation_can_be_revoked_by_inviter_or_owner`
19. `test_revoked_invitation_cannot_be_accepted`
20. `test_invitation_can_be_declined_and_sets_rejected_at_timestamp`
21. `test_expired_invitation_commits_expired_status_before_returning_410`
22. `test_get_acceptance_route_is_strictly_read_only_and_does_not_mutate_state`
23. `test_get_acceptance_route_includes_no_referrer_and_no_store_headers`
24. `test_new_user_can_accept_invitation_with_derived_email`
25. `test_new_user_registration_rejects_substituted_client_email`
26. `test_new_user_is_created_with_pending_approval_status_and_restricted_to_under_review`
27. `test_pending_staff_member_is_denied_access_to_operational_routes_and_apis`
28. `test_pending_staff_member_can_access_application_under_review_screen`
29. `test_facility_owner_can_approve_pending_staff_membership_but_cannot_override_global_approval`
30. `test_existing_authenticated_user_can_accept_invitation_matching_their_email`
31. `test_authenticated_user_cannot_accept_invitation_intended_for_different_email`
32. `test_simultaneous_acceptance_requests_are_serialized_by_pessimistic_lock`
33. `test_failed_acceptance_transaction_rolls_back_cleanly_leaving_zero_records`
34. `test_suspended_global_account_cannot_accept_invitation`
35. `test_owner_can_modify_staff_role_and_spatie_team_role_is_synchronized`
36. `test_canonical_role_mapping_correctly_maps_manager_to_gym_manager_spatie_role`
37. `test_mysql_concurrency_race_condition_under_simultaneous_acceptance_and_expiry`

---

## 18. Backward Compatibility, Data Preservation & Operational Risks

- **Zero Breaking Schema Changes:** Pre-existing tables (`users`, `gyms`, `gym_user`, `employee_profiles`) are not altered destructively.
- **Data Preservation Guarantee:** Existing memberships and employee records will not be modified or deleted.
- **Rollback Safety:** `facility_invitations` table can be dropped via `migrate:rollback` with zero cascading impact on operational tables.
- **Operational Risks & Mitigations:**
  - *Risk:* Email delivery delays due to external SMTP issues.  
    *Mitigation:* Async queue processing (`ShouldQueue`) and 72-hour invitation window.
  - *Risk:* Accidental manager-level invitation spam.  
    *Mitigation:* Database-level pending uniqueness constraint and rate limiters.

---

## 19. Implementation Readiness Assessment & Outstanding Decisions

```
========================================================================================
                      STEP 1.6 FINAL READINESS ASSESSMENT (v4.2)                        
========================================================================================
  [X] READY FOR STAGE-BY-STAGE IMPLEMENTATION AUTHORIZATION                             
                                                                                        
  Architecture Blueprint:           FINAL REVISED (All findings & corrections applied)  
  Nullable rejected_at:             INCLUDED IN MIGRATION & ELOQUENT CASTS              
  Email Normalization:              CANONICAL (Permitted trim, internal & form-feed rej)
  Canonical Persisted Guarantee:    EXPLICIT (Only canonical email stored, raw discarded)
  Database Uniqueness Alignment:    PARITY (Generated column operates on canonical value)
  Approval Separation:              GLOBAL APPROVAL vs FACILITY APPROVAL DECOUPLED      
  Pending Staff Routing:            UNDER REVIEW ROUTE WHITELISTED, DASHBOARD SHIELDED  
  Safe Expiry Workflow:             LOCK -> COMMIT STATUS -> RETURN 410                 
  Canonical Role Mapping:           AUTHORITATIVE (manager -> gym_manager)              
  Immediate Role Enforcement:       EXACT MECHANICS SPECIFIED (Dynamic re-query)        
  Database Uniqueness:              STORED GENERATED LOWER(TRIM(email)) (MySQL/SQLite)  
  Concurrency Verification:         REAL MySQL 8.0 INNODB TEST SUITE SPECIFIED          
  URL Logging Protection:           COMPREHENSIVE (Laravel, Nginx, APM, Headers)        
  Staged Phasing:                   5 STAGES WITH MANDATORY APPROVAL CHECKPOINTS        
  Adversarial Test Suite:           37 COMPREHENSIVE AUTOMATED TEST CASES SPECIFIED     
========================================================================================
```

### Outstanding Architectural Decisions / Unresolved Risks
1. **Configurable Invitation Window:** The default TTL is set to 72 hours. Recommended to keep in `config/auth.php` (`config('auth.invitation_timeout', 259200)`), deferring per-facility custom TTLs to a future operational phase.
2. **Notification on Decline:** Declining an invitation transitions status to `rejected`, records `rejected_at`, and audits the event, but does not dispatch an automated email to the inviter to prevent mailbox flooding. Status is displayed directly in the pending invitations sheet.

---

## 20. Explicit Authorization Requirements for Implementation

In strict compliance with project execution boundaries:
- **NO implementation of Step 1.6 has commenced.**
- **NO application code, migrations, routes, seeders, or tests have been created or modified.**
- **Work remains completely HALTED.**

Implementation will only proceed upon receipt of explicit user authorization to begin **Stage 1.6-A (Database & Domain Model)**.
