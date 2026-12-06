# FITFORGE ARCHITECTURE SPECIFICATION
## Phase 3 — Comprehensive Security & Multi-Tenancy Pest Test Plan

- **Document ID:** `FITFORGE-ARCH-P3-006`
- **Module:** `Core/Security` & `Tests/Feature`
- **Status:** Architecture Proposal / Ready for Implementation Authorization
- **Target Framework:** Pest 4.7+ / Laravel 13

---

## 1. Testing Philosophy & Automated Test Harness

In FitForge, multi-tenant security cannot rely on developer discipline or convention. Every isolation boundary, financial privilege restriction, and authentication fallback must be rigorously verified by automated Pest tests.

### Required Test Suite Structure
```
tests/Feature/
├── Tenancy/
│   ├── TenantResolutionTest.php          # Scenarios 1, 2, 3
│   ├── TenantIsolationIdorTest.php       # Scenario 4
│   ├── TenantContextJobTest.php          # Scenario 12
│   ├── TenantFileStorageTest.php         # Scenario 13
│   └── TenantPublicBrandingTest.php      # Scenario 15
├── Identity/
│   ├── MultiGymPersonaTest.php           # Scenario 5
│   └── LegacyHashAuthenticationTest.php  # Scenarios 9, 10, 11
├── Rbac/
│   ├── OptionAFinancialBoundaryTest.php  # Scenarios 6, 7, 8
│   └── PlatformSuperAdminTest.php        # Scenario 14
```

---

## 2. The 15 Mandatory Security Test Scenarios

### Scenario 1: Subdomain Tenant Resolution & Host Isolation
- **Type:** Positive & Negative Security Test
- **Description:** Verifies that a valid subdomain resolves the exact gym tenant, and that Gym A cannot view records from Gym B.
- **Assertion:**
  - `GET https://gym-a.fitforge.test/members` with Gym A user returns 200 and displays Gym A members.
  - Same request does not contain any Gym B members in the response JSON / Inertia props.

### Scenario 2: Fail-Closed on Missing or Invalid Tenant Context
- **Type:** Negative Security Test (Fail-Closed)
- **Description:** Verifies that accessing a tenant-scoped route without a tenant or with an invalid slug never falls back to platform or another tenant.
- **Assertion:**
  - `GET https://non-existent-gym.fitforge.test/dashboard` returns **HTTP 404 (Not Found)**.
  - Direct execution of tenant model queries without active `TenantContext` throws `MissingTenantContextException` or returns 0 records (`1 = 0`).

### Scenario 3: Suspended Gym Tenant Lockdown
- **Type:** Negative Security Test
- **Description:** Verifies that when a gym has `status = 'suspended'`, all routes under that tenant are immediately terminated.
- **Assertion:**
  - `GET https://suspended-gym.fitforge.test/dashboard` returns **HTTP 403 (Forbidden)** with a tenant suspension message.
  - API requests with `X-Gym-Slug: suspended-gym` return HTTP 403.

### Scenario 4: IDOR Prevention across Tenants via Global Scope
- **Type:** Negative Security Test (IDOR Vector)
- **Description:** An attacker authenticated at Gym A attempts to directly access `/api/members/{gym_b_member_id}`.
- **Assertion:**
  - Request returns **HTTP 404 (Not Found)** instead of 403 or 200, concealing the existence of the cross-tenant record.
  - Eloquent query explicitly includes `WHERE gym_id = ?`.

### Scenario 5: Multi-Gym Persona & Role Switching
- **Type:** Positive & Negative Security Test
- **Description:** User 42 is a `trainer` at Gym B and a regular `member` at Gym C.
- **Assertion:**
  - At `gym-b.fitforge.test`, User 42 has `can('manage_routines') === true`.
  - At `gym-c.fitforge.test`, User 42 has `can('manage_routines') === false` and `can('manage_attendance') === false`.
  - Switching gyms seamlessly re-binds Spatie team permissions.

### Scenario 6: Financial Boundary — Manager Prohibited from Gross Financials
- **Type:** Negative Security Test (Option A Boundary)
- **Description:** Operations Manager attempts to access the Financial KPI Dashboard or Gross Revenue Ledger.
- **Assertion:**
  - `GET /admin/financial/dashboard` by Operations Manager returns **HTTP 403 (Forbidden)**.
  - Inertia response props do not include revenue totals, gross receipts, or outstanding dues ledger.

### Scenario 7: Financial Boundary — Restricted Refund Case Review
- **Type:** Positive & Negative Security Test
- **Description:** Operations Manager can only review refund cases assigned to them, and cannot browse arbitrary member booking transaction ledgers.
- **Assertion:**
  - Manager accessing an authorized refund case ID returns **HTTP 200** with payment history stripped.
  - Manager attempting to browse arbitrary booking transactions returns **HTTP 403**.

### Scenario 8: Immutable Financial Boundary Against Staff Overrides
- **Type:** Negative Security Test (Privilege Escalation Prevention)
- **Description:** An attempt is made to grant `financial.dashboard` or `payments.record` to a Manager or Trainer via direct permission override.
- **Assertion:**
  - Hardcoded `OptionAFinancialSecurity::enforce()` intercepts the check and returns `false`.
  - Even with a row in `model_has_permissions`, `user->can('financial.dashboard')` evaluates to `false`.

### Scenario 9: Legacy Raw MD5 Authentication
- **Type:** Positive Compatibility Test
- **Description:** A legacy member record migrated from Codebase A with a 32-character MD5 password attempts to log in.
- **Assertion:**
  - Correct plain-text password authenticates successfully (`Auth::attempt() === true`).
  - Session is established.

### Scenario 10: Seamless On-the-Fly Bcrypt Password Upgrade
- **Type:** Positive Security Upgrade Test
- **Description:** Verifies that immediately after Scenario 9, the legacy user's stored password hash in the database is no longer MD5.
- **Assertion:**
  - Database row `users.password` starts with `$2y$` (Bcrypt prefix) and is 60 characters long.
  - An entry is inserted into `audit_logs` with action `auth.legacy_md5_upgraded`.
  - Subsequent login authenticates directly via Bcrypt without falling back to MD5.

### Scenario 11: Legacy MD5 Bad Password Rejection
- **Type:** Negative Security Test
- **Description:** A legacy user with an MD5 hash submits an incorrect plain-text password.
- **Assertion:**
  - `Auth::attempt()` returns `false`.
  - Stored hash is NOT modified in the database.
  - No session is created.

### Scenario 12: Queued Background Job Tenant Preservation
- **Type:** Positive Lifecycle Test
- **Description:** An asynchronous job (e.g. `GenerateMonthlyInvoicesJob`) is dispatched from Gym A.
- **Assertion:**
  - Job payload contains serialized `gym_id`.
  - When worker executes `handle()`, `TenantContext::id()` equals Gym A's ID.
  - After execution finishes, `TenantContext` is cleanly reset to `null`.

### Scenario 13: File Storage Isolation between Tenants
- **Type:** Negative Security Test
- **Description:** Gym A uploads an asset (`avatars/user1.png`). Gym B attempts to read or overwrite the file via storage API.
- **Assertion:**
  - File path is scoped to `tenants/{gym_a_uuid}/avatars/user1.png`.
  - Gym B cannot read or delete Gym A's file; returns `FileNotFoundException` or HTTP 404.

### Scenario 14: Platform Super Admin Cross-Tenant Audit Logging
- **Type:** Positive & Compliance Test
- **Description:** Global Platform Super Admin (`team_id = null`) enters a gym tenant for support/troubleshooting.
- **Assertion:**
  - Super Admin is granted access.
  - System generates a non-repudiable audit record in `audit_logs`: `action = 'platform_super_admin.tenant_inspection'`.

### Scenario 15: Public Routes & Tenant Safe Landing Page
- **Type:** Positive Isolation Test
- **Description:** Unauthenticated visitor visits `https://metro.fitforge.test/`.
- **Assertion:**
  - Landing page loads Metro Fitness branding, logo, and active membership plans.
  - No administrative routes, internal member lists, or staff endpoints are exposed.

---

## 3. Sample Pest Test Implementation Blueprint

```php
// tests/Feature/Rbac/OptionAFinancialBoundaryTest.php

use App\Models\User;
use App\Modules\Gym\Models\Gym;
use App\Core\Tenancy\TenantContext;

beforeEach(function () {
    $this->gym = Gym::factory()->create(['slug' => 'iron-gym']);
    app(TenantContext::class)->set($this->gym);

    $this->owner = User::factory()->create();
    $this->gym->update(['owner_id' => $this->owner->id]);
    $this->owner->assignRole('gym_owner');

    $this->manager = User::factory()->create();
    $this->manager->assignRole('gym_manager');
});

test('gym owner can access financial dashboard', function () {
    $response = $this->actingAs($this->owner)
        ->withHeaders(['Host' => 'iron-gym.fitforge.test'])
        ->get('/admin/financial/dashboard');

    $response->assertStatus(200);
});

test('operations manager cannot access financial dashboard (Option A boundary)', function () {
    $response = $this->actingAs($this->manager)
        ->withHeaders(['Host' => 'iron-gym.fitforge.test'])
        ->get('/admin/financial/dashboard');

    $response->assertStatus(403);
});

test('individual permission override cannot bypass owner-only financial boundary', function () {
    // Attempt to explicitly grant financial.dashboard to manager
    $this->manager->givePermissionTo('financial.dashboard');

    expect($this->manager->can('financial.dashboard'))->toBeFalse();

    $response = $this->actingAs($this->manager)
        ->withHeaders(['Host' => 'iron-gym.fitforge.test'])
        ->get('/admin/financial/dashboard');

    $response->assertStatus(403);
});
```
