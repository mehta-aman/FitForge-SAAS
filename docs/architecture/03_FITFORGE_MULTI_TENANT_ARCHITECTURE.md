# FitForge Master Architecture — Multi-Tenant Architecture & Data Isolation
**Document ID:** `ARCH-03-TEN`  
**Classification:** Enterprise Tenancy & Isolation Specification  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Tenancy Stack:** Single Database / Logical Partitioning via `gym_id` / `App\Traits\BelongsToTenant` / `gym_user` Pivot  

---

## 1. Tenancy Model & Canonical Tenant Identifier

FitForge operates as a **Single-Database, Shared-Schema Multi-Tenant SaaS** platform. Tenancy is partitioned logically using a canonical tenant foreign key: `gym_id`.

```mermaid
flowchart TD
    subgraph GlobalPlatform["Global Platform Level (fitforge.test)"]
        SuperAdminUser["User (Super Admin)"]
        SaasPlans["SaaS Pricing Plans & Subscriptions"]
        GymsTable["gyms (Tenant Master Records)"]
        UsersTable["users (Global Human Identities)"]
    end

    subgraph TenantIsolation["Tenant Partitioning (gym_id Anchor)"]
        GymUserPivot["gym_user Pivot\n(gym_id, user_id, role, status)"]
        
        subgraph TenantEntities["Tenant-Scoped Entities (gym_id FK)"]
            Profiles["member_profiles / employee_profiles"]
            Commerce["packages / bookings / payments / refund_requests"]
            Operations["attendances / membership_freezes / lost_and_found"]
            Fitness["workouts / measurements / goals / streaks"]
        end
    end

    GymsTable -->|gym_id| GymUserPivot
    UsersTable -->|user_id| GymUserPivot
    GymsTable -->|gym_id| TenantEntities
```

### 1.1. Schema-Backed Tenant Identifier: `gym_id`
The `gym_id` column is the authoritative tenant foreign key across all 17 tenant-owned tables:
1. `gym_user` (`gym_id`, `user_id`, `role`, `status`)
2. `member_profiles` (`gym_id`, `user_id`)
3. `employee_profiles` (`gym_id`, `user_id`)
4. `categories` (`gym_id`)
5. `packages` (`gym_id`)
6. `bookings` (`gym_id`, `user_id`, `package_id`)
7. `payments` (`gym_id`, `booking_id`, `user_id`)
8. `refund_requests` (`gym_id`, `booking_id`, `user_id`)
9. `membership_freezes` (`gym_id`, `booking_id`, `user_id`)
10. `attendances` (`gym_id`, `user_id`)
11. `lost_and_found` (`gym_id`)
12. `workouts` (`gym_id`, `user_id`)
13. `measurements` (`gym_id`, `user_id`)
14. `goals` (`gym_id`, `user_id`)
15. `tasks` (`gym_id`, `user_id`)
16. `reminders` (`gym_id`, `user_id`)
17. `streaks` (`gym_id`, `user_id`)

`User` is a **global identity**. A single user can belong to multiple gyms simultaneously via the `gym_user` table. The `users.gym_id` column serves strictly as a default or primary facility pointer for single-gym users.

---

## 2. Fail-Closed Tenant Isolation Engine

### 2.1. Defect in Existing `App\Traits\BelongsToTenant`
The existing trait at `app/Traits/BelongsToTenant.php` contains a dangerous fail-open implementation:
```php
// CURRENT IMPLEMENTATION (VULNERABLE TO FAIL-OPEN)
static::addGlobalScope('tenant', function (Builder $builder) {
    $context = app(TenantContext::class);
    if ($context->hasTenant()) { // <--- IF FALSE, RETURNS UNRESTRICTED GLOBAL DATA!
        $builder->where($builder->getModel()->getTable() . '.gym_id', $context->getTenantId());
    }
});
```
Furthermore, the existing `creating` hook:
```php
static::creating(function (Model $model) {
    $context = app(TenantContext::class);
    if ($context->hasTenant() && empty($model->gym_id)) {
        $model->gym_id = $context->getTenantId();
    }
});
```
does **not** validate explicitly supplied `gym_id` values. If a malicious or buggy request supplies `$model->gym_id = 999`, it is saved without validation!

### 2.2. Target Fail-Closed Architecture: `StrictBelongsToTenant`
The corrected design enforces three mandatory guarantees:
1. **No Implicit Unrestricted Queries:** If an Eloquent query executes on a tenant model while no tenant is bound and no explicit authorized bypass is active, the query immediately aborts with a `MissingTenantContextException`.
2. **Creation Validation:** Automatically assigns `$context->getTenantId()`.
3. **Mismatched ID Rejection:** If `$model->gym_id` is explicitly supplied and does NOT match `$context->getTenantId()`, execution aborts with a `TenantMismatchException`.

```php
namespace App\Traits;

use App\Exceptions\MissingTenantContextException;
use App\Exceptions\TenantMismatchException;
use App\Services\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

trait StrictBelongsToTenant
{
    protected static function bootStrictBelongsToTenant(): void
    {
        static::addGlobalScope('tenant', function (Builder $builder) {
            $context = app(TenantContext::class);

            if ($context->isBypassed()) {
                return;
            }

            if (!$context->hasTenant()) {
                throw new MissingTenantContextException(
                    "Attempted to query tenant-scoped model [" . static::class . "] without active tenant context."
                );
            }

            $builder->where($builder->getModel()->getTable() . '.gym_id', $context->getTenantId());
        });

        static::creating(function (Model $model) {
            $context = app(TenantContext::class);

            if ($context->isBypassed()) {
                return;
            }

            if (!$context->hasTenant()) {
                throw new MissingTenantContextException(
                    "Cannot persist tenant-scoped model [" . static::class . "] without active tenant context."
                );
            }

            $activeGymId = $context->getTenantId();

            if (!empty($model->gym_id) && (int) $model->gym_id !== $activeGymId) {
                throw new TenantMismatchException(
                    "Supplied gym_id [{$model->gym_id}] does not match active tenant [{$activeGymId}]."
                );
            }

            $model->gym_id = $activeGymId;
        });
    }
}
```

---

## 3. Dedicated, Auditable Platform-Level Tenant Bypass

Platform-level operations (e.g., Super Admin cross-tenant analytics or nightly billing sweepers) must NEVER use ad-hoc `withoutGlobalScope('tenant')` calls scattered across controllers.

All cross-tenant access must flow through a dedicated, audited bypass mechanism on `TenantContext`:

```php
// In App\Services\TenantContext:
public function bypassTenantScope(string $justification, callable $callback): mixed
{
    // 1. Verify caller has platform authorization
    $user = auth()->user();
    if ($user && !$user->isSuperAdmin()) {
        throw new \Illuminate\Auth\Access\AuthorizationException(
            "Unauthorized attempt to bypass tenant scoping."
        );
    }

    $previousBypass = $this->isBypassed;
    $this->isBypassed = true;

    try {
        // 2. Audit log the bypass event
        \Log::info("Platform tenant scope bypass activated", [
            'user_id' => $user?->id,
            'reason' => $justification,
            'timestamp' => now()->toIso8601String(),
        ]);

        return $callback();
    } finally {
        $this->isBypassed = $previousBypass;
    }
}
```

---

## 4. Context Resetting & Worker Lifecycle Hygiene

Because Laravel handles HTTP requests and CLI queue workers using persistent PHP processes, tenant state MUST be strictly reset:

### 4.1. HTTP Request Lifecycle Reset
In `ResolveTenant.php` and `HandleInertiaRequests.php`, the middleware terminates by clearing request attributes and calling `TenantContext::reset()`.

### 4.2. Queue Worker Reuse Hygiene
In long-running queue workers (`php artisan queue:work`), PHP memory persists between jobs. A worker executing a job for Gym A must not retain Gym A's context when executing an unrelated job for Gym B:

```mermaid
sequenceDiagram
    autonumber
    participant Worker as CLI Queue Worker
    participant Middleware as SetTenantContextJobMiddleware
    participant Context as TenantContext
    participant Spatie as Spatie PermissionRegistrar
    participant Job as Job Handler

    Worker->>Middleware: Execute Job for gym_id = 14
    Middleware->>Context: setTenant(Gym::find(14))
    Middleware->>Spatie: setPermissionsTeamId(14)
    Middleware->>Job: handle()
    Note over Job: Queries run safely scoped to gym_id = 14
    Job-->>Middleware: Job Finished / Threw Exception
    Middleware->>Context: reset() (Sets tenant = null)
    Middleware->>Spatie: setPermissionsTeamId(null)
    Note over Worker: Worker process is completely sterile for next job
```

---

## 5. Secure Super Admin Tenant Impersonation

Super Admins can access a tenant gym workspace strictly for authorized support and diagnostics.

### 5.1. Secure Session Exchange (Anti-URL Credential Leakage)
Passing signed tokens or authentication secrets in URL parameters (`?token=xyz`) is **strictly prohibited** because tokens leak into browser history, web server access logs, and proxy headers.

Impersonation uses a **secure server-side session exchange**:
1. Super Admin clicks "Access Tenant Console" in `SuperAdminController`.
2. Backend validates `EnsureSuperAdmin` middleware.
3. Backend records audit log: `audit_logs` record with `event = 'superadmin.impersonate_start'`, `user_id = admin.id`, `gym_id = target.id`.
4. Backend stores session flags:
   - `session(['impersonating_superadmin_id' => $admin->id])`
   - `session(['impersonated_gym_id' => $gym->id])`
   - `session(['impersonation_expires_at' => now()->addMinutes(30)])`
5. Super Admin is redirected to `{slug}.fitforge.test/dashboard`.
6. `ResolveTenant` middleware recognizes the session override and sets `TenantContext`.
7. `HandleInertiaRequests` injects a mandatory, prominent red banner: `is_impersonating: true`.
8. Critical destructive operations (deleting gym, modifying owner bank credentials) are hard-blocked during impersonation sessions.
9. Clicking "Exit Impersonation" invalidates the session keys and redirects back to `/super-admin/gyms`.

---

## 6. Limitations of Global Scopes & Defense in Depth

Global query scopes are an essential isolation mechanism, but they have inherent architectural limitations:
1. **Raw Database Queries:** Global scopes do **not** apply to `DB::table('payments')->get()` or raw SQL queries (`DB::select(...)`).
2. **Direct Relationships:** Certain relationship queries (e.g. `hasManyThrough` or complex subqueries) can bypass scopes if not carefully constructed.
3. **Third-Party Drivers:** Low-level database utilities bypass Eloquent entirely.

**Defense-in-Depth Requirement:** Global scopes must **never** be the sole security barrier. Every mutating request must pass through an explicit Laravel Policy (`$this->authorize()`) that independently validates `$model->gym_id === $tenantContext->getTenantId()`.

---

## 7. Mandatory Architecture Governance Sections

### 7.1. Verified Current Implementation
- `App\Traits\BelongsToTenant` applied on 17 models using `gym_id`.
- `TenantContext` singleton manages active gym and calls `setPermissionsTeamId($tenant->id)`.
- `ResolveTenant` middleware extracts tenant from route slug, custom domain, subdomain, headers, or authenticated user.
- Super Admin impersonation currently uses session flags (`impersonated_gym_id`).

### 7.2. Proposed Target Architecture
- Upgrade `BelongsToTenant` to `StrictBelongsToTenant` (fail-closed, mismatch-rejection).
- Restrict cross-tenant queries to `TenantContext::bypassTenantScope()`.
- Implement `TenantAwareJob` middleware to guarantee worker context hygiene.

### 7.3. Unverified Assumptions
- That custom domains will be verified via CNAME DNS checks before activation.

### 7.4. Decisions Requiring Approval
- **ADR-02:** Formal approval of fail-closed `StrictBelongsToTenant` error handling strategy.
- **ADR-08:** Formal approval of session-based impersonation exchange.

### 7.5. Dependencies and Risks
- **Risk:** Existing unit tests that instantiate tenant models without setting `TenantContext` will throw `MissingTenantContextException`.
- **Mitigation:** Provide a `Tests\Concerns\InteractsWithTenants` trait with `actingAsTenant($gym)` for all test suites.
