# FITFORGE ARCHITECTURE SPECIFICATION
## Phase 3 — Step-by-Step Implementation Plan & Rollback Runbook

- **Document ID:** `FITFORGE-ARCH-P3-007`
- **Module:** `Core/Identity` & `Core/Tenancy`
- **Status:** Architecture Proposal / Ready for Implementation Authorization
- **Target Framework:** Laravel 13 (PHP 8.4) + Spatie Laravel-Permission 6.x + Pest 4.7+

---

## 1. Scope & Execution Strategy

Phase 3 establishes the foundation for multi-tenancy, global identity, RBAC security, and legacy password compatibility. 

### Phase 3 Scope Invariant:
- **IN SCOPE:**
  - Multi-tenant domain resolution (`ResolveTenant` middleware, `TenantContext` service).
  - Row-level tenant scoping (`BelongsToTenant` trait, `TenantScope`).
  - Database schema for `gyms`, `gym_user`, `member_profiles`, `employee_profiles`, Spatie RBAC tables, and `audit_logs`.
  - Spatie Laravel-Permission in Teams mode with all 28 legacy permissions.
  - Option A Financial Access Boundary enforcement.
  - Legacy MD5 transparent authentication bridge (`LegacyHashUserProvider`).
  - Automated Pest test suite for all 15 security scenarios.
- **OUT OF SCOPE (Deferred to Phase 4+):**
  - Business operations (payment gateway checkouts, Razorpay webhooks, attendance kiosk hardware, workout AI generation).
  - Bulk data migration of historical records from Codebase A / Codebase B.

---

## 2. Step-by-Step Implementation Order

```mermaid
flowchart TD
    S1["Step 1: Install spatie/laravel-permission"] --> S2["Step 2: Generate & Run Database Migrations"]
    S2 --> S3["Step 3: Implement Core Tenancy Engine"]
    S3 --> S4["Step 4: Implement Global Identity & Auth Bridge"]
    S4 --> S5["Step 5: Seed RBAC Roles & 28 Permissions"]
    S5 --> S6["Step 6: Write Comprehensive Pest Security Suite"]
    S6 --> S7["Step 7: Execute Pest Verification Suite & Audit"]
```

### Step 1: Package Dependencies
- Install Spatie Laravel-Permission:
  `composer require spatie/laravel-permission --no-interaction`
- Publish config and customize for Teams:
  `php artisan vendor:publish --provider="Spatie\Permission\PermissionServiceProvider"`
  Configure `'teams' => true` in `config/permission.php`.

### Step 2: Database Schema & Migrations
Create clean migrations in `database/migrations/`:
1. `2026_11_11_000001_create_gyms_table.php`:
   - `id`, `uuid`, `name`, `slug`, `custom_domain`, `owner_id`, `brand_color`, `status`, `settings`.
2. `2026_11_11_000002_create_gym_user_table.php`:
   - Pivot table for multi-gym affiliation, status, joined timestamp, approver.
3. `2026_11_11_000003_create_member_profiles_table.php`:
   - Scoped to `gym_id`, emergency contacts, biometrics, fitness goals, unique `qr_checkin_token`.
4. `2026_11_11_000004_create_employee_profiles_table.php`:
   - Scoped to `gym_id`, job title, certifications, hourly rate, commission.
5. `2026_11_11_000005_create_permission_tables.php` (Spatie with `team_id` enabled).
6. `2026_11_11_000006_create_audit_logs_table.php`:
   - Scoped to `gym_id`, user_id, action, entity, JSON diffs, IP, user-agent.

### Step 3: Core Tenancy Engine Implementation
- Location: `app/Core/Tenancy/`
  - `TenantContext.php` (Thread-safe scoped container singleton)
  - `Exceptions/MissingTenantContextException.php` (Fail-closed exception)
  - `Scopes/TenantScope.php` (Eloquent global scope appending `where gym_id = ?`)
  - `Traits/BelongsToTenant.php` (Model trait attaching scope and auto-stamping `gym_id`)
  - `Middleware/ResolveTenant.php` (Extracts subdomain, validates gym status, binds context and Spatie team)
- Register `ResolveTenant` middleware in `bootstrap/app.php` web middleware group.

### Step 4: Core Identity & Authentication Bridge
- Location: `app/Core/Identity/` & `app/Models/`
  - `User.php`: Update with Spatie `HasRoles` trait, relations to `gyms()`, `gymUser()`, `memberProfiles()`, `employeeProfiles()`.
  - `Auth/LegacyHashUserProvider.php`: Custom provider handling standard Bcrypt + legacy raw MD5 with transparent on-the-fly upgrade.
  - `Policies/OptionAFinancialSecurity.php`: Server-side gate intercepting financial permissions and reserving them strictly to `gym_owner`.
- Register provider in `AppServiceProvider` and configure `config/auth.php`.

### Step 5: Multi-Tenant RBAC Seeder
- Location: `database/seeders/RolesAndPermissionsSeeder.php`
  - Register all 28 granular permissions across the 6 categories.
  - Seed system roles: `platform_super_admin`, `gym_owner`, `gym_manager`, `trainer`, `floor_staff`, `member`.
  - Attach default role-to-permission mappings.

### Step 6: Pest Security & Integration Test Suite
- Location: `tests/Feature/Tenancy/`, `tests/Feature/Identity/`, `tests/Feature/Rbac/`
  - Implement all 15 scenarios specified in `docs/PHASE3_SECURITY_TEST_PLAN.md`.
  - Cover both positive flows and strict negative security attacks (IDOR, tampering, unauthorized financial access, MD5 upgrade).

### Step 7: Automated Verification
- Run `./vendor/bin/pest`.
- Verify all 15+ new tests pass, existing 43 Phase 2 tests continue to pass, and total assertion count exceeds 200.
- Execute Git commit with full atomic change history.

---

## 3. Rollback & Emergency Disaster Recovery Runbook

If any migration fails or an unexpected incompatibility arises during implementation:

### 1. Database Rollback
- Revert Phase 3 migrations safely:
  `php artisan migrate:rollback --step=6`
- Verify `fitforge_dev` is returned cleanly to its Phase 2 state (10 baseline tables).
- Verify `gymdb` and `fitforlife` remain completely untouched.

### 2. Composer Dependency Rollback
- If Spatie permission package causes conflicts:
  `composer remove spatie/laravel-permission`
  `composer install`

### 3. Git Working Tree Reset
- If code files need to be restored to clean Phase 2 state:
  `git checkout main`
  `git clean -fd`

### 4. Verification Check
- Run `./vendor/bin/pest` to verify Phase 2 baseline (43 tests passing).
- Run `npm run build` to confirm frontend asset compilation integrity.
