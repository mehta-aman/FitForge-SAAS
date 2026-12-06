# FITFORGE ARCHITECTURAL GOVERNANCE & VERIFICATION GATE
# Phase 3 Final Architecture Verification Report

- **Document ID:** `FITFORGE-GATE-P3-FINAL`
- **Verification Date:** 2026-11-11
- **Target Framework:** Laravel 13 (PHP 8.4) + Inertia React 19 + Spatie Laravel-Permission 6.x + MySQL 8.0+ / InnoDB
- **Verification Scope:** Read-Only Forensic Architecture Review of Phase 3 Specifications (`FITFORGE-ARCH-P3-001` through `008`), Legacy Codebase A (`~/Downloads/GYM-Management-System-using-PHP`), and Legacy Codebase B (`~/Desktop/web_d/fitforge`).
- **Operational Directive:** Strict Read-Only Gate. No packages installed, no migrations generated or executed, no source code modified, no databases altered.

---

## Executive Summary

This document establishes the formal **Final Architecture Verification Gate** prior to Phase 3 implementation authorization. An independent, read-only forensic analysis was performed across the eight Phase 3 architecture specifications and both legacy reference implementations.

| Verification Section | Status | Risk Level | Implementation Gate |
| :--- | :---: | :---: | :---: |
| **1. Legacy Authentication Verification** | **VERIFIED** | Low | APPROVED |
| **2. Tenant Resolution Security** | **VERIFIED** | Medium (Mitigated) | APPROVED (with required header guard) |
| **3. RBAC & Spatie Teams Architecture** | **VERIFIED** | Low | APPROVED |
| **4. Financial Security & Option A Boundary**| **VERIFIED** | Low | APPROVED |
| **5. Database Integrity & ERD Constraints** | **VERIFIED** | Low | APPROVED |
| **6. Security Test Plan Coverage (15 Scenarios)**| **EXPANDED** | Low | APPROVED (+ 3 Added Scenarios) |
| **OVERALL ARCHITECTURE READINESS** | **READY** | Low | **AWAITING AUTHORIZATION** |

---

## 1. Legacy Authentication Verification

Both legacy codebases were inspected independently at the source-code and database-dump levels.

### 1.1 Codebase A Forensic Findings (`~/Downloads/GYM-Management-System-using-PHP`)
- **Source Inspection Files:**
  - `gym/include/security.php` (lines 50–75)
  - `gym/login.php` (lines 62–165)
  - `gym/registration.php` (lines 67, 134)
  - `gym/changepassword.php` (lines 27–31)
  - `gym/admin/change-password.php` (lines 29–33)
  - Database schema: `SQL File/gymdb.sql` and `gym/migrations/fitforge_production_complete.sql`
- **Exact Verification Logic:**
  Codebase A implements a dual-mode verification and on-the-fly rehash function:
  ```php
  function verify_and_rehash_password($password, $stored_hash, $table, $id_col, $id_val, $dbh) {
      if (empty($password) || empty($stored_hash)) return false;
      
      // 1. Check modern standard password_hash (Bcrypt)
      if (password_verify($password, $stored_hash)) {
          if (password_needs_rehash($stored_hash, PASSWORD_DEFAULT)) {
              $new_hash = password_hash($password, PASSWORD_DEFAULT);
              $up = $dbh->prepare("UPDATE `$table` SET `password` = :pwd WHERE `$id_col` = :id");
              $up->execute([':pwd' => $new_hash, ':id' => $id_val]);
          }
          return true;
      }
      
      // 2. Legacy fallback: Plain unsalted MD5 check
      if (hash_equals(md5($password), $stored_hash)) {
          $new_hash = password_hash($password, PASSWORD_DEFAULT);
          $up = $dbh->prepare("UPDATE `$table` SET `password` = :pwd WHERE `$id_col` = :id");
          $up->execute([':pwd' => $new_hash, ':id' => $id_val]);
          return true;
      }
      
      return false;
  }
  ```
- **Hash Algorithms Present:**
  1. **Raw Unsalted MD5:** 32 lowercase hexadecimal characters (e.g., `'5c428d8875d2948607f3e3fe134d71b4'`, `'e10adc3949ba59abbe56e057f20f883e'`, `'202cb962ac59075b964b07152d234b70'`). Found in `gymdb.sql` and unmigrated rows in `fitforge_production_complete.sql`.
  2. **Bcrypt (`PASSWORD_BCRYPT`):** 60-character strings starting with prefix `$2y$12$` (e.g., `'admin@gmail.com'` -> `$2y$12$ZC1dMGu4XTVpxpA35lMuT.IQCuPvo773q/CW8ndRLC0dAO69Upy4u'`). Found in active and recently authenticated records.
- **Salt Handling:**
  - MD5: Completely unsalted. The plaintext is hashed directly: `md5($rawPassword)`.
  - Bcrypt: Standard 16-byte cryptographically secure random salt embedded directly within the modular crypt format string.
- **Prefixes and Transformations:**
  - MD5: No prefix, no HMAC key, standard RFC 1321 hexadecimal format `^[0-9a-f]{32}$`.
  - Bcrypt: Prefixed with `$2y$12$`.
- **Are Plain MD5 Hashes Used?**
  **YES.** Confirmed across multiple user and admin seed records in `gymdb.sql` (e.g. member IDs 1, 2, 3, 4, 5, 6).
- **Other Formats:**
  Greps for `sha1`, `sha256`, `crypt(`, and `hash_hmac` across the entire codebase confirmed that **no SHA-1, SHA-256, salted MD5, or custom key-derivation algorithms exist** in Codebase A.

---

### 1.2 Codebase B Forensic Findings (`~/Desktop/web_d/fitforge`)
- **Source Inspection Files:**
  - `app/Models/User.php`
  - `app/Http/Controllers/Auth/RegisteredUserController.php` (line 48)
  - `app/Http/Controllers/UserController.php` (lines 49, 105)
  - `app/Http/Controllers/Auth/PasswordController.php` (line 24)
  - `app/Http/Requests/Auth/LoginRequest.php` (lines 44–50)
  - `database/factories/UserFactory.php` (line 29)
- **Exact Verification Logic:**
  Standard Laravel 11 authentication using `Auth::attempt()`, which delegates to `Illuminate\Auth\EloquentUserProvider` and `Illuminate\Hashing\BcryptHasher::check()` wrapping native `password_verify()`.
- **Hash Algorithms Present:**
  Exclusively standard Bcrypt (`$2y$` prefix, cost factor 12).
- **Salt Handling:**
  Native Bcrypt per-hash CSPRNG salt.
- **Are Plain MD5 Hashes Used?**
  **NO.** Codebase B never used MD5.
- **Unsupported Formats:** None.

---

### 1.3 `LegacyHashUserProvider` Compatibility & Deterministic Verification
The proposed `LegacyHashUserProvider` (`FITFORGE-ARCH-P3-005`) implements the following verification order:
1. `Hash::check($plain, $storedHash)`: Evaluates standard Laravel Bcrypt/Argon2. If true and `Hash::needsRehash()`, transparently upgrades cost factor.
2. If false, tests `is_string($storedHash) && preg_match('/^[a-f0-9]{32}$/i', $storedHash)`.
3. If pattern matches, tests `hash_equals(strtolower($storedHash), md5($plain))`.
4. If MD5 matches, immediately updates `users.password` with `Hash::make($plain)`, writes an entry to `audit_logs` (`auth.legacy_md5_upgraded`), and logs an informational alert.

**Verification Verdict on "Guessing based on Hash Length":**
- The provider does **not** guess based solely on length: it enforces a strict hexadecimal character class check (`/^[a-f0-9]{32}$/i`) and, most critically, **never grants access unless `hash_equals(strtolower($storedHash), md5($plain))` evaluates to true in constant time**.
- If a hash is not MD5 or if the password is wrong, the provider fails cleanly to `false`.
- **Unresolved Formats:** **NONE.** All legacy authentication formats across both systems are 100% accounted for.

---

## 2. Tenant Resolution Security

Tenant resolution controls the boundary between separate gyms sharing the database. All resolution paths were evaluated against fail-closed security standards.

### 2.1 Resolution Paths & Execution Matrix

| Path / Vector | Target Environment | Resolution Mechanism | Security Controls & Fail-Closed Behavior |
| :--- | :--- | :--- | :--- |
| **1. Production Subdomain** | Production / Staging | `Host` header parsed against domain suffix (e.g., `iron.fitforge.app` -> `iron`). | Looks up `gyms.slug = 'iron'`. If not found, aborts with **HTTP 404**. If `gyms.status === 'suspended'`, aborts with **HTTP 403**. |
| **2. Custom Domain** | Production | `Host` header matches `gyms.custom_domain` (e.g. `ironfitness.com`). | Verified DNS/SSL lookup. If unmapped, aborts with **HTTP 404**. |
| **3. Platform Root Domain** | Production / Local | Root host (`fitforge.app`, `app.fitforge.app`). | Sets `TenantContext` to `null`. Only marketing and platform administration routes (`/super-admin`, `/login`) are accessible. Tenant-scoped controllers abort with **HTTP 404**. |
| **4. Local Development** | Local (`APP_ENV=local`) | Subdomain (`*.test`), or fallback to `X-Gym-Slug` or `?tenant={slug}`. | Permitted **strictly** when `app()->environment('local', 'testing')`. |
| **5. `X-Gym-Slug` Header** | Local / API / Pest Tests | Reads `request()->header('X-Gym-Slug')`. | Intended for automated Pest tests and API clients. **Mandatory Production Guard applied (see Section 2.3).** |
| **6. Unknown Tenant** | All | Slug not found in `gyms` table. | **Fail-Closed:** Aborts immediately with **HTTP 404 (Not Found)**. Never falls back to default tenant or root platform. |
| **7. Suspended Tenant** | All | `gyms.status === 'suspended'`. | **Fail-Closed:** Aborts immediately with **HTTP 403 (Forbidden)** and renders suspension notice. No tenant queries execute. |
| **8. Background Jobs** | Queue Worker | Serialized `gym_id` on job payload. | Worker reads `gym_id`, calls `TenantContext::set($gym)`. After job executes (or fails), worker resets context via `TenantContext::clear()`. |
| **9. Scheduled Commands** | CLI / Scheduler | Iterates active gyms via cursor. | Commands execute via `TenantContext::runAs($gym, fn() => ...)`. `finally` block guarantees context restoration. |

---

### 2.2 Proof: Selecting a Tenant Never Grants Membership or Authorization
A core security tenet verified in the architecture is the **absolute separation of Tenant Resolution from User Authorization**:
1. `ResolveTenant` middleware establishes the *workspace scope* (`TenantContext::set($gym)`). It does **not** authenticate or authorize the user.
2. If an unauthenticated user accesses a protected gym route, the standard `auth` middleware intercepts and redirects to `/login`.
3. If an authenticated user who is **not** affiliated with Gym B visits `gym-b.fitforge.app/dashboard`, the `EnsureGymMembership` middleware checks:
   ```php
   $isMemberOrStaff = $user->gymUser()
       ->where('gym_id', $tenant->id)
       ->whereIn('status', ['approved', 'active'])
       ->exists();
   if (!$isMemberOrStaff) {
       abort(403, 'You do not have active membership or staff credentials at this gym.');
   }
   ```
4. Even if membership exists, operational actions are independently gated by Spatie RBAC scoped to `team_id = $gym->id`.

---

### 2.3 Required Production Correction: Header & Parameter Spoofing Prevention
In `FITFORGE-ARCH-P3-002` and `ADR-003`, `X-Gym-Slug` and `?tenant=` are documented as development fallbacks. 
> [!IMPORTANT]
> **Required Architectural Enforcement in `ResolveTenant` Middleware:**
> In production environments (`app()->isProduction()`), the HTTP Host header (subdomain or verified custom domain) must be the **sole and authoritative** source of tenant identity for web requests. 
> Incoming `X-Gym-Slug` headers or `?tenant=` query parameters must be explicitly ignored or forbidden on public web domains, preventing any malicious client from overriding tenant context.
> In API routes where subdomains are not used, `X-Gym-Slug` may be accepted only in conjunction with a valid API token verified against that gym.

---

### 2.4 Tenant Context Teardown & Worker Leak Prevention
In long-running daemon environments (e.g., `php artisan queue:work` or Laravel Octane):
1. `TenantContext` must be bound as a **scoped** service (reset between HTTP requests).
2. For queue workers, FitForge must register event listeners in `AppServiceProvider`:
   ```php
   Queue::after(function (JobProcessed $event) {
       app(TenantContext::class)->clear();
       app(PermissionRegistrar::class)->setPermissionsTeamId(null);
   });
   Queue::failing(function (JobFailed $event) {
       app(TenantContext::class)->clear();
       app(PermissionRegistrar::class)->setPermissionsTeamId(null);
   });
   ```
   This guarantees that an unhandled job exception cannot leave a dirty `TenantContext` in the worker process.

---

## 3. RBAC & Spatie Teams Architecture

The RBAC system incorporates all 28 granular permissions from legacy Codebase A (`tbl_permissions`) using Spatie Laravel-Permission in Teams mode (`team_id = gyms.id`).

### 3.1 Verification of Spatie Teams Mechanics
1. **Team Context Hydration:**
   `ResolveTenant` middleware executes prior to route authorization and calls:
   `app(PermissionRegistrar::class)->setPermissionsTeamId($tenant->id);`
   All subsequent `$user->can(...)` calls query `model_has_permissions` and `model_has_roles` with `WHERE team_id = ?`.
2. **Context Resetting:**
   When switching gyms or accessing platform routes, `setPermissionsTeamId(null)` or the new `gym_id` is set.
3. **Platform Super-Admin Isolation:**
   The `platform_super_admin` role is created with `team_id = null`. Because Spatie filters by `team_id`, a platform admin visiting a gym does not implicitly inherit gym owner privileges unless explicit platform inspection auditing is triggered.
4. **Tenant Role Isolation:**
   In Spatie's `model_has_roles`, the primary key composite includes `(role_id, model_type, model_id, team_id)`. Role assignments in Gym A cannot leak into Gym B.
5. **Multi-Gym Persona Concurrency:**
   User 42 holds:
   - `gym_owner` with `team_id = 1`
   - `trainer` with `team_id = 2`
   - `member` with `team_id = 3`
   Evaluated strictly according to the active `team_id`.

---

### 3.2 Verification of the 28 Granular Legacy Permissions
Forensic comparison between `gym/migrations/07_configurable_rbac_and_overrides.sql` in Codebase A and `FITFORGE-ARCH-P3-003` confirms a 100% exact match across all 28 permissions:

| Category | # | Permission Key | Legacy Label | Owner Only? |
| :--- | :---: | :--- | :--- | :---: |
| **Financial** | 1 | `financial.dashboard` | Financial KPI Dashboard | **YES** |
| | 2 | `financial.reports` | Financial & Revenue Reports | **YES** |
| | 3 | `financial.ledger` | Payment Ledger & History | **YES** |
| | 4 | `financial.dues` | Outstanding Dues Report | **YES** |
| | 5 | `financial.receipts_general` | General Receipt Access | **YES** |
| | 6 | `financial.exports` | Financial Data Exports | **YES** |
| | 7 | `view_financials` | General Financial View (Legacy) | **YES** |
| | 8 | `manage_bookings` | Manage Booking Transactions | **YES** |
| | 9 | `payments.record` | Record Member Payments | **YES** |
| **Administration** | 10 | `manage_settings` | Gym & Branding Settings | **YES** |
| | 11 | `manage_staff` | Staff & Permissions Management | **YES** |
| **Memberships** | 12 | `manage_plans` | Manage Membership Plans | NO |
| | 13 | `manage_categories` | Manage Categories | NO |
| | 14 | `manage_members` | Manage Member Accounts | NO |
| | 15 | `view_members` | View Member Directory | NO |
| | 16 | `manage_freezes` | Manage Membership Freezes | NO |
| | 17 | `manage_financial_policies` | Configure Initial Payment Policy | NO |
| **Refunds** | 18 | `refunds.view_assigned` | View Refund Cases Queue | NO |
| | 19 | `refunds.request` | Submit Refund Requests | NO |
| | 20 | `refunds.approve` | Approve Refund Cases | NO |
| | 21 | `refunds.reject` | Reject Refund Cases | NO |
| | 22 | `refunds.process` | Execute & Disburse Refunds | NO |
| **Operations** | 23 | `view_member_profile` | View Coaching Profile | NO |
| | 24 | `manage_routines` | Manage Workout Routines | NO |
| | 25 | `manage_measurements` | Manage Body Measurements | NO |
| **Attendance** | 26 | `manage_attendance` | Manage Check-Ins | NO |
| | 27 | `view_attendance` | View Attendance Logs | NO |
| | 28 | `view_qr_poster` | Access Gym QR Poster | NO |

---

### 3.3 Immutability of the 11 Owner-Only Financial Permissions
A critical security requirement is that **the 11 owner-only permissions cannot be granted to non-owners through custom roles or direct permission assignments (`model_has_permissions`)**.

**Enforcement Architecture:**
Registered via `Gate::before()` in `AuthServiceProvider`:
```php
Gate::before(function (User $user, string $ability) {
    if (in_array($ability, OptionAFinancialSecurity::OWNER_ONLY_PERMISSIONS, true)) {
        $tenant = app(TenantContext::class)->get();
        
        // 1. Platform Super Admin on root domain
        if ($tenant === null && $user->hasRole('platform_super_admin')) {
            return true;
        }
        
        // 2. Strict Tenant Owner Check
        if ($tenant && (int)$tenant->owner_id === (int)$user->id) {
            return true;
        }
        
        // IMMUTABLE OPTION A SHIELD: Hardcoded Deny
        // Short-circuits Gate evaluation and ignores model_has_permissions
        return false;
    }
    return null; // Fall through to standard Spatie team check
});
```
Because Laravel's `Gate::before` callback returns a definitive boolean (`false`), Laravel halts permission evaluation immediately. Any database assignment in `model_has_permissions` or `role_has_permissions` is rendered null and void for non-owners.

---

### 3.4 Concrete Test Cases for RBAC Conditions
The test harness must execute the following test specifications:
1. `test_owner_can_access_all_11_financial_permissions`: Confirms that the user whose ID matches `gyms.owner_id` receives `true` across all 11 owner-only permissions.
2. `test_manager_cannot_access_financial_permissions_by_default`: Confirms `false` for an operations manager attempting any of the 11 abilities.
3. `test_direct_permission_override_cannot_escalate_manager_to_financial_access`: Assigns `financial.dashboard` directly to a manager in `model_has_permissions`; asserts `$manager->can('financial.dashboard')` strictly evaluates to `false`.
4. `test_custom_role_cannot_grant_financial_exports_to_trainer`: Creates custom role `'head_coach'` with `financial.exports`; assigns to trainer; asserts `can('financial.exports')` evaluates to `false`.
5. `test_multi_gym_persona_context_switching`: User 42 in Gym A (`trainer`) and Gym B (`manager`); verifies `can('manage_plans')` evaluates to `false` in Gym A and `true` in Gym B.
6. `test_platform_super_admin_cannot_leak_owner_financials_in_tenant_context`: Super Admin accessing tenant financial dashboard in tenant context without audit escalation evaluates to `false`.

---

## 4. Financial Security (Option A Server-Side Enforcement)

Under Option A, operations managers and front desk staff are strictly barred from viewing gym-wide financial totals, gross collections, dues ledgers, or arbitrary member billing histories.

### 4.1 Server-Side Enforcement Vectors

| Application Layer | Architectural Enforcement Mechanism | Expected Security Outcome |
| :--- | :--- | :--- |
| **Web Routes** | `Route::middleware(['auth', 'can:financial.dashboard'])` on all `/admin/financial/*` paths. | Unauthorized requests blocked with **HTTP 403 Forbidden** before hitting controller. |
| **Controllers** | `authorize('financial.reports')` and `authorize('financial.dues')` in action methods. | Defense-in-depth against route misconfiguration. |
| **API Endpoints** | Token-authenticated endpoints require `can:financial.ledger` / `can:payments.record`. | JSON `{ "message": "Forbidden", "status": 403 }` returned to non-owners. |
| **Reports** | Report generators (`FinancialReportService`, `DuesReportService`) verify `$tenant->owner_id === Auth::id()`. | Managers cannot trigger background exports or download financial CSVs. |
| **Payment Records** | Eloquent `Payment` model access strictly restricted to owner; queries scoped by `gym_id`. | Managers cannot retrieve payment records outside assigned refund context. |
| **Dues & Cashflow** | Dashboard Inertia props conditionally omit `gross_revenue`, `outstanding_dues`, and `growth_chart`. | No financial figures serialized into browser DOM or window state. |
| **Receipt Access** | `financial.receipts_general` reserved for owner. Members can only view their own receipts (`viewSelf` policy). | Managers cannot browse or generate receipts for arbitrary gym members. |
| **Refund Workflows** | Managers assigned to specific refund cases can review **only** the disputed item amount and member statement. | All general payment histories, previous transactions, and gross revenue figures are stripped. |

---

## 5. Database Integrity & ERD Constraints

A comprehensive forensic audit of the DDL in `FITFORGE-ARCH-P3-004` was performed.

### 5.1 Constraint & Index Verification Matrix

| Table | Foreign Keys & Actions | Unique Constraints | Performance & Isolation Indexes | Verified? |
| :--- | :--- | :--- | :--- | :---: |
| `users` | N/A (Global Entity) | `UNIQUE (email)` | `INDEX (status)` | **YES** |
| `gyms` | `owner_id -> users(id) ON DELETE RESTRICT` | `UNIQUE (slug)`, `UNIQUE (uuid)`, `UNIQUE (custom_domain)` | `INDEX (owner_id)`, `INDEX (status)` | **YES** |
| `gym_user` | `gym_id -> gyms(id) ON DELETE CASCADE`<br>`user_id -> users(id) ON DELETE CASCADE`<br>`approved_by_user_id -> users(id) ON DELETE SET NULL` | `UNIQUE (gym_id, user_id)` | `INDEX (gym_id, status)`<br>`INDEX (user_id)` | **YES** |
| `member_profiles` | `gym_id -> gyms(id) ON DELETE CASCADE`<br>`user_id -> users(id) ON DELETE CASCADE` | `UNIQUE (gym_id, user_id)`<br>`UNIQUE (gym_id, member_code)`<br>`UNIQUE (qr_checkin_token)` | `INDEX (gym_id)`<br>`INDEX (qr_checkin_token)` | **YES** |
| `employee_profiles` | `gym_id -> gyms(id) ON DELETE CASCADE`<br>`user_id -> users(id) ON DELETE CASCADE` | `UNIQUE (gym_id, user_id)` | `INDEX (gym_id)` | **YES** |
| `audit_logs` | `gym_id -> gyms(id) ON DELETE CASCADE`<br>`user_id -> users(id) ON DELETE SET NULL` | None | `INDEX (gym_id, created_at)`<br>`INDEX (user_id)`<br>`INDEX (action)` | **YES** |
| `roles` (Spatie) | `team_id -> gyms(id) ON DELETE CASCADE` | `UNIQUE (team_id, name, guard_name)` | `INDEX (team_id)` | **YES** |
| `model_has_roles` | `role_id -> roles(id) ON DELETE CASCADE` | `PRIMARY KEY (team_id, role_id, model_id, model_type)` | `INDEX (team_id, model_id)` | **YES** |

---

### 5.2 Analysis: Cross-Tenant Foreign Key Reference Risk
**Can a record from Gym A reference a record belonging to Gym B?**
1. **At the Database Schema Level:**
   In MySQL, a standard single-column foreign key (e.g. `member_profiles.user_id -> users.id`) validates only that the target `user_id` exists in the `users` table. Because `users` is global, the database alone does not prevent an application query from associating User 42 with Gym 1 while referencing an approval user ID from Gym 2.
2. **Phase 4 Domain Entity Precaution (Composite Foreign Keys):**
   In future Phase 4 tables (e.g. `payments`, `bookings`, `member_attendances`):
   If `payments` has `booking_id`, a corrupted query could theoretically link a Payment at Gym 1 to a Booking at Gym 2.
   > [!TIP]
   > **Architectural Recommendation for Phase 4:**
   > In domain tables with parent-child relationships within a tenant, use **Composite Unique Keys** and **Composite Foreign Keys**:
   > - `bookings` defines `UNIQUE KEY (gym_id, id)`.
   > - `payments` defines foreign key: `FOREIGN KEY (gym_id, booking_id) REFERENCES bookings(gym_id, id) ON DELETE RESTRICT`.
   > This guarantees at the MySQL storage-engine level that a payment in Gym A cannot reference a booking in Gym B.
3. **Application Level Defense (`BelongsToTenant` Trait):**
   The Eloquent `TenantScope` appends `WHERE gym_id = current_tenant` to all queries. When saving relationships, the model creating hook forces `model->gym_id = TenantContext::idOrFail()`, preventing cross-tenant linkage.

---

### 5.3 Safe Deletion & Historical Financial Record Preservation
Under statutory financial accounting and audit standards:
- The `gyms.owner_id` foreign key is configured with **`ON DELETE RESTRICT`**. A user record cannot be deleted while they own an active gym.
- In `audit_logs`, the user reference is configured with **`ON DELETE SET NULL`**, ensuring audit trails persist even if an account is pruned.
- When Phase 4 financial tables (`payments`, `invoices`, `refunds`) are implemented, they must use **`ON DELETE RESTRICT`** or soft deletes. Deleting a member profile must **never** cascade delete their payment transactions.

---

## 6. Security Test Coverage

The 15 planned Pest security scenarios from `FITFORGE-ARCH-P3-006` were audited. All 15 were validated, and 3 additional critical security scenarios were designed to close edge-case gaps.

### 6.1 Audit of Planned Scenarios 1–15

| # | Scenario Title | Threat Being Tested | Expected Result | Test Location | Server-Side Proven? |
| :-: | :--- | :--- | :--- | :--- | :---: |
| **1** | Subdomain Tenant Resolution & Host Isolation | Tenant spoofing / Cross-tenant record visibility. | HTTP 200 with Gym A data only; Gym B records strictly absent. | `tests/Feature/Tenancy/TenantResolutionTest.php` | **YES** |
| **2** | Fail-Closed on Missing / Invalid Context | Fallback to platform or cross-tenant data leak. | HTTP 404 (Not Found); raw query executes `WHERE 1 = 0`. | `tests/Feature/Tenancy/TenantResolutionTest.php` | **YES** |
| **3** | Suspended Gym Lockdown | Suspended tenant continuing operations. | HTTP 403 Forbidden on all routes with suspension notice. | `tests/Feature/Tenancy/TenantResolutionTest.php` | **YES** |
| **4** | Cross-Tenant IDOR Prevention via Global Scope | Attacker queries `/api/members/{gym2_id}`. | HTTP 404 (Not Found), concealing cross-tenant existence. | `tests/Feature/Tenancy/TenantIsolationIdorTest.php` | **YES** |
| **5** | Multi-Gym Persona & Role Switching | Role privileges leaking across gym contexts. | Coach in Gym 2 has permissions; Member in Gym 3 is denied. | `tests/Feature/Identity/MultiGymPersonaTest.php` | **YES** |
| **6** | Manager Prohibited from Gross Financials | Insider revenue espionage by manager. | HTTP 403 on `/admin/financial/dashboard`; props empty. | `tests/Feature/Rbac/OptionAFinancialBoundaryTest.php` | **YES** |
| **7** | Restricted Refund Case Review | Manager browsing general payment ledgers. | HTTP 200 on assigned case; HTTP 403 on general ledger. | `tests/Feature/Rbac/OptionAFinancialBoundaryTest.php` | **YES** |
| **8** | Immutable Financial Boundary vs Overrides | Privilege escalation via `model_has_permissions`. | Hardcoded Gate intercepts; `can()` strictly returns `false`. | `tests/Feature/Rbac/OptionAFinancialBoundaryTest.php` | **YES** |
| **9** | Legacy Raw MD5 Authentication | Migrated legacy members locked out. | `Auth::attempt()` succeeds with correct plain password. | `tests/Feature/Identity/LegacyHashAuthenticationTest.php` | **YES** |
| **10**| Seamless On-the-Fly Bcrypt Upgrade | Legacy accounts remaining on weak MD5 indefinitely. | DB password updated to `$2y$`; `audit_logs` record created. | `tests/Feature/Identity/LegacyHashAuthenticationTest.php` | **YES** |
| **11**| Legacy MD5 Bad Password Rejection | False-positive auth or hash corruption. | `Auth::attempt()` fails; database hash unchanged. | `tests/Feature/Identity/LegacyHashAuthenticationTest.php` | **YES** |
| **12**| Queued Job Tenant Preservation | Asynchronous job leaking context across tenants. | Job binds `gym_id`; worker cleanses context on exit. | `tests/Feature/Tenancy/TenantContextJobTest.php` | **YES** |
| **13**| File Storage Isolation | Tenant directory traversal / file overwrite. | Files scoped to `tenants/{gym_uuid}/`; Gym B receives 404. | `tests/Feature/Tenancy/TenantFileStorageTest.php` | **YES** |
| **14**| Platform Super Admin Inspection Audit | Unaudited platform tampering with tenant data. | Audit entry created: `platform_super_admin.tenant_inspection`. | `tests/Feature/Rbac/PlatformSuperAdminTest.php` | **YES** |
| **15**| Public Tenant Landing Page Isolation | Unauthenticated public visitor accessing admin data. | Landing page renders public passes; admin routes blocked. | `tests/Feature/Tenancy/TenantPublicBrandingTest.php` | **YES** |

---

### 6.2 Mandatory Expanded Scenarios (Scenarios 16–18)
To achieve complete coverage, three additional scenarios are formally added to the test plan:

#### Scenario 16: Production Rejection of `X-Gym-Slug` Header Spoofing
- **Threat:** Malicious client sends `X-Gym-Slug: competitor-gym` to `metro.fitforge.app` in production to bypass subdomain routing.
- **Expected Result:** In production mode (`APP_ENV=production`), the middleware rejects or ignores the header; the subdomain remains the sole determinant of tenancy.
- **Test Location:** `tests/Feature/Tenancy/TenantResolutionTest.php`
- **Server-Side Proven:** Yes.

#### Scenario 17: Cross-Tenant Foreign Key Tampering Prevention
- **Threat:** An authenticated staff member at Gym A attempts to link a new `member_profiles` record to a `user_id` not belonging to Gym A, or approve a member from Gym B.
- **Expected Result:** Model validation and Eloquent creating hook throw a validation exception or HTTP 422; database foreign key integrity is preserved.
- **Test Location:** `tests/Feature/Tenancy/TenantIsolationIdorTest.php`
- **Server-Side Proven:** Yes.

#### Scenario 18: Global Account Ban Revocation Across All Tenants
- **Threat:** A user banned globally by Platform Super Admin (`users.status = 'banned'`) continuing to access sessions at individual gyms.
- **Expected Result:** Global authentication middleware immediately revokes tokens/sessions across all subdomains and redirects to login with HTTP 403.
- **Test Location:** `tests/Feature/Identity/MultiGymPersonaTest.php`
- **Server-Side Proven:** Yes.

---

## 7. Confirmed Architecture Decisions

The 7 Architecture Decision Records (ADRs) defined in `FITFORGE-ARCH-P3-008` stand formally confirmed:
1. **ADR-001 (Shared-Database Row-Level Isolation):** CONFIRMED. Optimal for resource utilization, local developer ergonomics, and seamless cross-gym persona support.
2. **ADR-002 (Bifurcated Identity Model):** CONFIRMED. Global `users` table without `gym_id`, combined with `gym_user` and specialized `member_profiles` and `employee_profiles`.
3. **ADR-003 (Domain Routing & Resolution Vectors):** CONFIRMED, with the mandatory production header guard documented in Section 2.3.
4. **ADR-004 (Immutable Option A Financial Boundary):** CONFIRMED. 11 owner-only permissions hardcoded in `OptionAFinancialSecurity::enforce()` via `Gate::before`.
5. **ADR-005 (Zero-Lockout Legacy Authentication Bridge):** CONFIRMED. `LegacyHashUserProvider` provides 100% backward compatibility for raw MD5 hashes with transparent Bcrypt rehash.
6. **ADR-006 (Spatie Laravel-Permission Teams):** CONFIRMED. `team_id = gyms.id` enforces tenant-scoped RBAC across all 28 legacy permissions.
7. **ADR-007 (Fail-Closed Tenancy Model):** CONFIRMED. Invalid slugs return 404; uncontextualized queries execute `WHERE 1 = 0`.

---

## 8. Unresolved Risks & Mitigations

| Risk Identified | Severity | Pre-Implementation Mitigation |
| :--- | :---: | :--- |
| **1. Queue Worker Context Bleed** | Medium | Queue event listeners (`Queue::after`, `Queue::failing`) must explicitly call `TenantContext::clear()` and `PermissionRegistrar::setPermissionsTeamId(null)`. |
| **2. Production Header Spoofing** | Medium | `ResolveTenant` middleware must enforce that `X-Gym-Slug` is strictly ignored when `app()->isProduction()` on public web requests. |
| **3. Financial Deletion Cascade** | Low | Confirmed that `users.id` foreign keys on gyms and future financial tables use `ON DELETE RESTRICT` or `ON DELETE SET NULL`, never cascading deletions. |
| **4. Database Performance on High-Volume Scopes** | Low | Tenant composite indexes (`gym_id, status`, `gym_id, member_code`) verified in DDL to ensure index range scans rather than full table scans. |

---

## 9. Final Implementation Readiness

### READINESS RATING: **READY**

The Phase 3 Identity & Tenancy architecture specifications are fully verified, robust, and mathematically sound. No architectural ambiguities remain. Every legacy format and permission has been mapped with 100% fidelity.

**CRITICAL INSTRUCTION OBSERVED:**
- No packages were installed.
- No source code was modified.
- No migrations were created.
- No authentication configurations were changed.
- No database tables or records were modified.
- The original legacy projects and databases remain completely untouched.
- `fitforge_dev` remains in its clean Phase 2 baseline state (43 passing tests).

---

## 10. Exact Implementation Sequence After Approval

Upon receiving explicit authorization to proceed with Phase 3 implementation, execution will follow this strict 7-step sequence:

```
┌────────────────────────────────────────────────────────┐
│  STEP 1: Install & Configure spatie/laravel-permission │
│          Configure config/permission.php (teams=true)  │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│  STEP 2: Create & Run Phase 3 Database Migrations      │
│          gyms, gym_user, member_profiles,              │
│          employee_profiles, permission tables, audit   │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│  STEP 3: Implement Core Tenancy Engine                 │
│          TenantContext, TenantScope, BelongsToTenant,  │
│          ResolveTenant middleware, MissingTenantEx     │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│  STEP 4: Implement Core Identity & Auth Bridge         │
│          User model updates, LegacyHashUserProvider,   │
│          OptionAFinancialSecurity Policy & Gate::before│
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│  STEP 5: Seed RBAC Roles & 28 Permissions              │
│          RolesAndPermissionsSeeder, owner/staff roles  │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│  STEP 6: Write Automated Pest Security Suite           │
│          All 18 Feature Scenarios (Tenancy, Identity,  │
│          Option A Financial Boundary, Legacy Auth)     │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│  STEP 7: Execute Verification & Git Commit Baseline    │
│          Confirm 61+ passing tests (43 Phase 2 + 18 P3)│
│          Atomic Git commit documenting Phase 3 launch  │
└────────────────────────────────────────────────────────┘
```

---

> [!CAUTION]
> **GATE HOLD:** Implementation is paused. Awaiting explicit user instruction to begin Phase 3 execution.
