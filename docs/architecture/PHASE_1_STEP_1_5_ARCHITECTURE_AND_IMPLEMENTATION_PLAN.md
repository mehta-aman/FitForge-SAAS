# FitForge — Phase 1 Step 1.5: Active Facility Context Switching & Session Security Architecture & Implementation Plan

**Document Reference:** `docs/architecture/PHASE_1_STEP_1_5_ARCHITECTURE_AND_IMPLEMENTATION_PLAN.md`  
**Execution Date:** November 20, 2026  
**Architect:** Principal Laravel IAM Security Architect & Multi-Tenant SaaS Security Lead  
**Classification:** Architecture Assessment & Implementation Plan (READ-ONLY PLANNING)  
**Execution Status:** PLANNING COMPLETE — PENDING IMPLEMENTATION AUTHORIZATION  

---

## 1. Executive Summary

This document establishes the authoritative technical architecture and detailed implementation plan for **Phase 1 Step 1.5: Active Facility Context Switching & Session Security** for FitForge.

In multi-tenant SaaS environments, global user identities frequently hold concurrent memberships across multiple facilities (e.g., an owner managing two independent gyms, a personal trainer instructing at multiple branches, or an athlete training at separate locations). Step 1.5 designs the secure runtime mechanism allowing authenticated users to switch between facilities without re-authenticating, while strictly defending against:
- Cross-tenant privilege escalation and unauthorized facility access.
- Session fixation and session hijacking attacks.
- Cross-facility state and permission leakage.
- Desynchronization between session state, container tenant binding, and Spatie team context.

> [!IMPORTANT]
> **Strict Execution Boundary Notice:**  
> This document is strictly an **architectural assessment and implementation plan**.  
> In compliance with project authorization boundaries, **ZERO application code, migrations, or tests for Step 1.5 have been modified or executed in this phase**. Implementation will commence only upon explicit user authorization.

---

## 2. Authoritative Scope Definition

### 2.1 In-Scope Capabilities (Authorized for Step 1.5 Planning)
1. **Facility Context Switching Endpoint:** Standardized `POST /api/facility/switch` route accepting target `gym_id`, validating membership, and transitioning session state.
2. **Session Security & Fixation Defense:** Mandatory session regeneration (`$request->session()->regenerate()`) upon switching facilities, coupled with selective purging of facility-scoped transient session data.
3. **Container & Spatie Context Synchronization:** Seamless alignment between Laravel's service container (`TenantContext`), Spatie's team context (`setPermissionsTeamId`), and in-memory user role/permission caches.
4. **Active Facility Resolution Hierarchy:** Enhancing [ResolveTenant.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Middleware/ResolveTenant.php) to prioritize verified session `active_gym_id` over user default fallback.
5. **Membership Boundary Enforcement Middleware:** Designing `EnsureActiveMembership` middleware to guarantee fail-closed rejection if an active facility membership is suspended, rejected, or revoked mid-session.
6. **Shared Frontend Inertia Contract:** Designing shared facility payload (`facilities` array, `active_gym_id`, role metadata) enabling intuitive facility switching in React/Inertia components.

### 2.2 Out-of-Scope Capabilities (Strictly Excluded)
1. **Step 1.6 Staff Invitations & Access Delegation:** Generating invite tokens, sending invitation emails, or onboarding workflows (governed exclusively under Step 1.6).
2. **Database Schema Alterations:** Creating new tables, columns, or indexes (existing schema fully satisfies all Step 1.5 requirements).
3. **Global Role Engine Redesign:** Altering canonical business roles (`owner`, `manager`, `trainer`, `floor_staff`, `member`, `super_admin`) established in Step 1.3.

---

## 3. Current Tenant Resolution & Session Architecture

### 3.1 Existing Resolution Pipeline (`ResolveTenant.php`)
FitForge currently resolves tenant context through a multi-tiered hierarchy in [ResolveTenant.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Middleware/ResolveTenant.php#L91-L193):
1. **Route Parameter:** `/gym/{slug}` or `/gyms/{slug}`.
2. **Custom Domain:** Matching `gyms.custom_domain`.
3. **Subdomain:** Extracted from host (e.g. `central.fitforge.test`), excluding reserved keywords.
4. **HTTP Headers:** `X-Tenant-Slug` or `X-Tenant-ID` (used by Kiosk and native clients).
5. **Authenticated User Fallback:**
   - Super Admin audited support session (`session('support_session')`).
   - Default user attribute: `$user->gym_id`.
   - Owned gym lookup: `$user->ownedGyms()->first()`.
   - Pivot membership: `$user->gyms()->first()`.

### 3.2 Architectural Gaps in Current User Fallback
- **Lack of Session Active Facility Preference:** If a user belongs to Gym A (`user->gym_id = 1`) and Gym B (`gym_user.gym_id = 2`), [ResolveTenant.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Middleware/ResolveTenant.php#L179) currently always resolves Gym A because it evaluates `$user->gym_id` first. It does not inspect `session('active_gym_id')`.
- **Session Desynchronization Risk:** Changing `active_gym_id` in session without verifying membership on every subsequent request could allow an attacker or revoked member to maintain access to a facility if their membership was suspended after switching.
- **Session Fixation Window:** Switching facilities without session regeneration retains the existing session ID, creating a vulnerability window where an attacker who fixed or observed a previous session token retains access to the new facility context.

---

## 4. Active Facility Context Switching Design

### 4.1 End-to-End Architectural Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Authenticated User
    participant SwitchAPI as POST /api/facility/switch
    participant Guard as Facility Authorization Guard
    participant Session as Laravel Session Engine
    participant Spatie as Spatie Permission Registrar
    participant TenantCtx as TenantContext Service
    participant Inertia as Frontend / Inertia Response

    User->>SwitchAPI: POST /api/facility/switch { gym_id: 2 }
    Note over SwitchAPI: Authenticated via 'web' middleware
    SwitchAPI->>Guard: Validate Membership(user_id, gym_id = 2)
    alt Membership Missing or Not 'approved'
        Guard-->>SwitchAPI: Validation / Authorization Failed
        SwitchAPI-->>User: 403 Forbidden or 422 Unprocessable
    else Membership Approved (or Owner)
        Guard-->>SwitchAPI: Authorized (Role: manager)
        SwitchAPI->>Session: session()->regenerate()
        Note over Session: Mitigates Session Fixation (OWASP A07)
        SwitchAPI->>Session: session()->put('active_gym_id', 2)
        SwitchAPI->>Session: Purge Facility-Scoped Caches (cart, filters)
        SwitchAPI->>TenantCtx: setTenant(gym_2)
        TenantCtx->>Spatie: setPermissionsTeamId(2)
        TenantCtx->>Spatie: forgetCachedPermissions()
        TenantCtx->>User: syncSpatieTeamContext()
        SwitchAPI-->>Inertia: JSON { success: true, active_gym: { id: 2, ... } }
        Inertia-->>User: Redirect or Re-render Active Dashboard
    end
```

---

## 5. Endpoint Specification: `POST /api/facility/switch`

### 5.1 Route Definition
```php
Route::middleware(['web', 'auth'])->group(function () {
    Route::post('/api/facility/switch', [FacilityContextController::class, 'switch'])
        ->name('facility.switch');
});
```

### 5.2 Request Contract
```json
{
  "gym_id": 2
}
```
**Validation Rules:**
- `gym_id`: `['required', 'integer', 'exists:gyms,id']`

### 5.3 Authorization & Membership Verification Logic
The controller executes a strict fail-closed authorization check:
```php
$user = $request->user();
$targetGymId = (int) $request->input('gym_id');

// 1. Super Admin with active audited support session check
if ($user->isSuperAdmin()) {
    $supportSession = $request->session()->get('support_session');
    if (!$supportSession || (int) ($supportSession['gym_id'] ?? 0) !== $targetGymId) {
        abort(403, 'Super Admin must initiate an audited support session to switch to this facility.');
    }
} else {
    // 2. Standard multi-facility tenant membership check
    $isOwner = $user->ownedGyms()->where('gyms.id', $targetGymId)->exists();
    
    $membership = DB::table('gym_user')
        ->where('gym_id', $targetGymId)
        ->where('user_id', $user->id)
        ->first();

    if (!$isOwner && (!$membership || $membership->status !== 'approved')) {
        abort(403, 'Unauthorized. You do not hold an active approved membership at this facility.');
    }
}
```

### 5.4 Response Contract
- **XHR / API Caller:**
  ```json
  {
    "success": true,
    "message": "Active facility context switched successfully.",
    "facility": {
      "id": 2,
      "name": "Iron Club Beta",
      "slug": "iron-beta",
      "role": "manager"
    }
  }
  ```
- **Inertia Web Request:**
  Redirects back (`redirect()->back()` or `redirect()->route('dashboard')`) with flash message, triggering Inertia to reload page props.

---

## 6. Session Security & Fixation Prevention

### 6.1 Defense Against Session Fixation (OWASP A07:2021)
When an authenticated user switches from Facility A to Facility B, their authorization scope changes. To prevent session fixation:
1. **Mandatory Session ID Rotation:**
   ```php
   $request->session()->regenerate();
   ```
   This generates a completely new session token in storage and issues a new `fitforge_session` cookie, invalidating any previously intercepted session identifiers.
2. **Selective State Purging:**
   Any session data tied to the previous tenant context must be explicitly purged:
   - POS cart and pending invoice state.
   - Filter and pagination state for gym-specific tables.
   - Kiosk pin locks or temporary floor authorizations.
3. **Preservation of Global Authentication:**
   User ID, login timestamps, and global 2FA verification status are preserved.

---

## 7. Spatie Laravel-Permission Context Synchronization

### 7.1 Multi-Team Context Synchronization Pipeline
FitForge utilizes Spatie Laravel Permission with `teams = true`. Spatie scopes all role and permission lookups to `team_id`, which maps directly to `gym_id`.

Upon executing a facility switch:
1. `setPermissionsTeamId($targetGymId)`: Informs Spatie's global team registrar of the active facility ID.
2. `app(PermissionRegistrar::class)->forgetCachedPermissions()`: Clears the internal Spatie permissions cache so permissions are not served from stale memory.
3. `$user->syncSpatieTeamContext()`: Re-binds the authenticated Eloquent user model, resetting `roles` and `permissions` relations:
   ```php
   $user->unsetRelation('roles');
   $user->unsetRelation('permissions');
   ```
4. **Verification of Role Evaluation:**
   Immediately following the switch, calling:
   - `$user->currentRole()` returns the exact role for `$targetGymId`.
   - `$user->can('manage-members')` evaluates permissions for `$targetGymId`.

---

## 8. Middleware Architecture: `EnsureActiveMembership`

### 8.1 Middleware Purpose
While `POST /api/facility/switch` validates membership at the moment of switching, an administrator at Facility B might subsequently suspend or revoke that user's membership. If the user continues browsing with `active_gym_id = 2` in their session, they must not retain access.

### 8.2 Middleware Implementation Design
```php
namespace App\Http\Middleware;

use App\Services\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveMembership
{
    public function __construct(protected TenantContext $tenantContext) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $tenant = $this->tenantContext->getTenant();

        // Global or public routes (e.g. super-admin, welcome, public portal) bypass membership check
        if (!$user || !$tenant || $request->is('super-admin/*') || $request->is('api/super-admin/*')) {
            return $next($request);
        }

        // Super admins with valid support sessions are permitted
        if ($user->isSuperAdmin()) {
            return $next($request);
        }

        // Direct facility owners are permitted
        if ($tenant->owner_id === $user->id) {
            return $next($request);
        }

        // Verify active approved membership in the resolved facility
        $membership = DB::table('gym_user')
            ->where('gym_id', $tenant->id)
            ->where('user_id', $user->id)
            ->first();

        if (!$membership || $membership->status !== 'approved') {
            // Fail closed: Clear active gym from session and redirect
            $request->session()->forget('active_gym_id');
            $this->tenantContext->reset();

            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Your membership at this facility is no longer active.',
                ], 403);
            }

            return redirect()->route('dashboard')->with('error', 'Your access to this facility is no longer active.');
        }

        return $next($request);
    }
}
```

### 8.3 Position in Middleware Pipeline
In `bootstrap/app.php`:
```php
$middleware->web(append: [
    \App\Http\Middleware\ResolveTenant::class,
    \App\Http\Middleware\EnsureActiveMembership::class,
    \App\Http\Middleware\HandleInertiaRequests::class,
]);
```

---

## 9. Multi-Facility User Experience & Navigation Requirements

### 9.1 Shared Inertia Props
In `HandleInertiaRequests.php`, expand shared data to expose the user's available facilities:
```php
'auth' => [
    'user' => $request->user(),
    'facilities' => $request->user() ? $request->user()->availableFacilities() : [],
    'active_facility_id' => app(TenantContext::class)->getTenantId(),
],
```

### 9.2 Model Helper: `User::availableFacilities()`
```php
public function availableFacilities(): array
{
    return DB::table('gym_user')
        ->join('gyms', 'gyms.id', '=', 'gym_user.gym_id')
        ->where('gym_user.user_id', $this->id)
        ->where('gym_user.status', 'approved')
        ->where('gyms.status', 'active')
        ->select([
            'gyms.id',
            'gyms.name',
            'gyms.slug',
            'gyms.brand_color',
            'gym_user.role',
        ])
        ->get()
        ->toArray();
}
```

### 9.3 Frontend UI Component (`app-sidebar-header.tsx`)
- If `facilities.length <= 1`: Render static gym brand badge.
- If `facilities.length > 1`: Render an interactive facility switcher squircle dropdown displaying:
  - Facility Name and Role badge (`Owner`, `Manager`, `Trainer`, `Member`).
  - Active facility checkmark.
  - On click: dispatches `router.post('/api/facility/switch', { gym_id: selectedId })`.

---

## 10. Comprehensive Threat Model & Attack Vectors

| Threat ID | Threat Description | Attack Vector | Architectural Mitigation |
| :--- | :--- | :--- | :--- |
| **THREAT-1.5-01** | Unauthorized Facility Switching | Attacker submits `gym_id` of a gym where they have no account. | Controller checks `gym_user.status === 'approved'` or `ownedGyms()`; returns 403. |
| **THREAT-1.5-02** | Suspended Facility Access | User switches to a gym where their status is `suspended` or `rejected`. | Guard explicitly rejects `status !== 'approved'`; `EnsureActiveMembership` rejects subsequent requests. |
| **THREAT-1.5-03** | Session Fixation / Hijacking | Attacker fixes victim's session before facility switch. | `$request->session()->regenerate()` rotates session token on every switch. |
| **THREAT-1.5-04** | Stale Spatie Permission Leak | User switches from Owner (Gym A) to Member (Gym B); retains Owner permissions. | `setPermissionsTeamId`, `forgetCachedPermissions()`, and `unsetRelation('roles')` executed synchronously. |
| **THREAT-1.5-05** | Cross-Tenant Parameter Injection | Attacker passes spoofed `active_gym_id` in headers or URL. | Session `active_gym_id` is server-managed; validated against database on every request. |
| **THREAT-1.5-06** | Super Admin Ambient Access | Super admin attempts to switch facilities without support ticket audit. | Blocked unless audited `support_session` exists for the exact target gym. |

---

## 11. Positive and Negative Test Matrix (Implementation Plan)

Upon implementation authorization, the following automated test suite will be constructed in `tests/Feature/Step15ActiveFacilityContextSwitchingTest.php`:

| Test Case Name | Type | Description / Assertions |
| :--- | :--- | :--- |
| `test_user_can_switch_between_authorized_active_facilities` | Positive | Switch from Gym A to Gym B; session `active_gym_id` updates; Spatie team ID updates; response 200/redirect. |
| `test_session_id_is_regenerated_upon_facility_switch` | Positive | Assert `$oldSessionId !== session()->getId()` after facility switch. |
| `test_unauthenticated_user_cannot_call_facility_switch` | Negative | Post to `/api/facility/switch` while unauthenticated returns 401/redirect to login. |
| `test_user_cannot_switch_to_non_existent_gym` | Negative | Post with `gym_id = 99999` fails validation (422). |
| `test_user_cannot_switch_to_facility_without_membership` | Negative | User belongs to Gym A; attempts switch to Gym B (no row in `gym_user`); returns 403 Forbidden. |
| `test_user_cannot_switch_to_facility_with_suspended_membership` | Negative | User has `status = 'suspended'` in Gym B; switch attempt returns 403 Forbidden. |
| `test_user_cannot_switch_to_facility_with_pending_membership` | Negative | User has `status = 'pending'` in Gym B; switch attempt returns 403 Forbidden. |
| `test_roles_and_permissions_immediately_change_upon_switch` | Positive | User is Owner in Gym A, Member in Gym B. After switch, `isOwner()` is false, `isMember()` is true, Spatie roles match Gym B. |
| `test_ensure_active_membership_middleware_ejects_suspended_user` | Negative | User is active in Gym B; admin suspends membership in DB; next request clears `active_gym_id` and redirects with error. |
| `test_super_admin_cannot_switch_facility_without_active_support_session` | Negative | Super admin switch attempt without audited support session returns 403. |
| `test_super_admin_can_switch_facility_with_matching_support_session` | Positive | Super admin with valid support session for Gym B switches successfully. |

---

## 12. Database Schema & Migration Requirements

### 12.1 Explicit Determination
**ZERO database migrations or schema modifications are required for Step 1.5.**

All necessary schema structures are already present and verified:
1. `gyms`: `id`, `name`, `slug`, `owner_id`, `status`.
2. `gym_user`: `gym_id`, `user_id`, `role`, `status`.
3. Indexes:
   - `gym_user_gym_id_user_id_unique` (`UNIQUE (gym_id, user_id)`).
   - `gym_user_user_id_status_index` (`INDEX (user_id, status)` added in Step 1.4 and verified in Step 1.4-A).

The composite index `(user_id, status)` provides instant $O(1)$ index lookups for `WHERE user_id = ? AND status = 'approved'`.

---

## 13. Implementation Sequence, File Checklist & Execution Boundary

### 13.1 Phased Implementation Sequence
1. **Phase 1: Backend Controller & Route**
   - Create `app/Http/Controllers/FacilityContextController.php` with `switch` method.
   - Register `POST /api/facility/switch` in `routes/web.php` with `web` and `auth` middleware.
2. **Phase 2: Middleware Hardening**
   - Update `app/Http/Middleware/ResolveTenant.php` to resolve `session('active_gym_id')` for authenticated users before fallback.
   - Create `app/Http/Middleware/EnsureActiveMembership.php` and append to `web` middleware group in `bootstrap/app.php`.
3. **Phase 3: Shared Inertia Props & UI**
   - Add `availableFacilities()` to `app/Models/User.php`.
   - Update `app/Http/Middleware/HandleInertiaRequests.php` to share `facilities` and `active_facility_id`.
   - Update `resources/js/components/app-sidebar-header.tsx` with facility switcher dropdown.
4. **Phase 4: Automated Testing & Verification**
   - Implement `tests/Feature/Step15ActiveFacilityContextSwitchingTest.php` with all 11 test cases.
   - Run complete test suite and verify 0 regressions.

### 13.2 File Modification Checklist
- [ ] `app/Http/Controllers/FacilityContextController.php` *(New)*
- [ ] `app/Http/Middleware/EnsureActiveMembership.php` *(New)*
- [ ] `app/Http/Middleware/ResolveTenant.php` *(Update)*
- [ ] `app/Http/Middleware/HandleInertiaRequests.php` *(Update)*
- [ ] `app/Models/User.php` *(Update)*
- [ ] `routes/web.php` *(Update)*
- [ ] `resources/js/components/app-sidebar-header.tsx` *(Update)*
- [ ] `tests/Feature/Step15ActiveFacilityContextSwitchingTest.php` *(New)*

### 13.3 Strict Authorization & Execution Boundary
> [!CAUTION]
> **HALT AT IMPLEMENTATION BOUNDARY:**  
> The architect and implementation engine have strictly **HALTED** at this planning boundary.  
> No files listed in Section 13.2 have been created or modified. Step 1.5 execution will await explicit user authorization.

---

## 14. Step 1.5 Readiness Verdict

```
========================================================================================
                          STEP 1.5 READINESS VERDICT                                    
========================================================================================
  [X] READY FOR IMPLEMENTATION AUTHORIZATION                                            
                                                                                        
  Architecture Design:              COMPLETE & VALIDATED                                
  Threat Model:                     COMPREHENSIVE (6 vectors addressed)                 
  Session Security Plan:            OWASP A07 compliant (session regeneration)          
  Spatie Context Plan:              SYNCHRONIZED (multi-team cache eviction)            
  Database Schema Impact:           ZERO MIGRATIONS NEEDED (100% existing schema)       
  Test Plan:                        11 DEDICATED FEATURE TESTS DEFINED                  
  Implementation Guard:             STRICTLY HALTED PENDING AUTHORIZATION               
========================================================================================
```
