# FitForge — Phase 1 Step 1.3: Role Compatibility Matrix & Authorization Blueprint

**Document Version:** 1.0.0  
**Phase:** Phase 1 — Commercial SaaS IAM Architecture  
**Step:** Step 1.3 — Role Normalization & Context-Aware Authorization Engine  
**Classification:** Core Multi-Tenant IAM Specification  
**Environment:** Laravel 13.42.0 | PHP 8.4.1 | Spatie Laravel-Permission (Teams Enabled) | SQLite / MySQL

---

## 1. Executive Summary

FitForge is transitioning from a single-facility gym management tool into an enterprise-grade multi-tenant SaaS platform. Prior to Step 1.3, user authorization relied heavily on scalar values (`users.role`) and un-scoped role checks, creating a critical multi-tenant vulnerability: a user assigned `owner` in one gym retained `owner` privileges globally, allowing horizontal privilege escalation across tenant boundaries.

Step 1.3 establishes a **context-aware role resolution and authorization engine**. Role identity is decoupled from static scalar columns and bound strictly to the active facility context (`TenantContext` and `gym_user`). Legacy and colloquial role names (`gym_owner`, `gym_manager`, `coach`, `staff`, `athlete`, `superadmin`) are normalized to canonical business roles while maintaining 100% backward compatibility.

---

## 2. Canonical Business Roles & Legacy Alias Mapping

The FitForge platform establishes six canonical business roles. All incoming role identifiers—whether from legacy database seeders, API requests, session tokens, or UI route parameters—are deterministically normalized using `User::normalizeRole(?string $role)`.

| Canonical Business Role | Scope / Layer | Legacy & Colloquial Aliases | Normalization Rules | Description & Authority |
| :--- | :--- | :--- | :--- | :--- |
| `owner` | Facility Tenant | `gym_owner`, `gym-owner`, `GYM_OWNER` | Trimmed, lowercase, hyphen-to-underscore replacement | Facility Owner. Complete administrative and financial authority over their active facility. Only role authorized to approve/reject/execute refunds. |
| `manager` | Facility Tenant | `gym_manager`, `gym-manager`, `GYM_MANAGER` | Trimmed, lowercase, hyphen-to-underscore replacement | Facility Manager. Operational control over members, attendance, classes, packages, and assigned refund case reviews. Cannot approve/process refunds (Option A). |
| `trainer` | Facility Tenant | `coach`, `fitness_coach`, `COACH` | Trimmed, lowercase, hyphen-to-underscore replacement | Fitness Trainer / Coach. Conducts classes, logs workouts, tracks member biometrics and physical measurements. |
| `floor_staff` | Facility Tenant | `staff`, `floor-staff`, `FLOOR_STAFF` | Trimmed, lowercase, hyphen-to-underscore replacement | Front Desk / Floor Staff. Handles check-ins, kiosk assistance, towel/amenity tracking, and basic front desk workflows. |
| `member` | Facility Tenant | `athlete`, `gym_member`, `ATHLETE` | Trimmed, lowercase, hyphen-to-underscore replacement | Gym Athlete / Customer. Self-manages personal workout logs, wellness habits, bookings, profile, and emergency contacts. |
| `super_admin` | Global Platform | `superadmin`, `platform_super_admin`, `super-admin` | Trimmed, lowercase, hyphen-to-underscore replacement | Platform Super Administrator. Global administrative oversight over SaaS platform, subscriptions, and tenant onboarding. Requires audited support session for facility actions. |

---

## 3. Context-Aware Role Resolution Priority Chain

When resolving a user's role via `User::currentRole()`, the engine evaluates the following strict deterministic priority chain:

```mermaid
flowchart TD
    Start["User::currentRole() Invoked"] --> SuperAdminCheck{"Is Platform Super Admin?<br/>(isSuperAdmin())"}
    SuperAdminCheck -- Yes --> ReturnSuperAdmin["Return 'super_admin'<br/>(Global Platform Scope)"]
    SuperAdminCheck -- No --> ActiveTenantCheck{"Is TenantContext bound?<br/>($activeGym !== null)"}
    
    ActiveTenantCheck -- No --> FailClosedNoContext["Fail Closed: Return null<br/>(No Ambient Facility Context)"]
    ActiveTenantCheck -- Yes --> DirectOwnership{"Does user own this gym?<br/>($activeGym->owner_id === $user->id)"}
    
    DirectOwnership -- Yes --> ReturnOwner["Return 'owner'<br/>(Direct Facility Ownership)"]
    DirectOwnership -- No --> PivotCheck{"Does record exist in gym_user<br/>for ($activeGym->id, $user->id)?"}
    
    PivotCheck -- Yes --> StatusCheck{"gym_user.status === 'approved'?"}
    StatusCheck -- Yes --> NormalizePivotRole["Normalize gym_user.role<br/>Return Canonical Role"]
    StatusCheck -- No --> FailClosedStatus["Fail Closed: Return null<br/>(Pending / Suspended Membership)"]
    
    PivotCheck -- No --> SpatieTeamCheck{"Spatie role exists for<br/>team_id = $activeGym->id?"}
    SpatieTeamCheck -- Yes --> ReturnSpatieRole["Return Normalized Spatie Role<br/>(Mapped for Active Team)"]
    SpatieTeamCheck -- No --> CrossTenantGuard{"User belongs to OTHER gyms<br/>in gym_user or users.gym_id?"}
    
    CrossTenantGuard -- Yes --> FailClosedCrossTenant["Fail Closed: Return null<br/>(Cross-Tenant IDOR Block)"]
    CrossTenantGuard -- No --> LegacySingleGymCheck{"Gym::count() === 1?<br/>(Legacy Test Environment)"}
    
    LegacySingleGymCheck -- Yes --> LegacyFallback["Fallback to normalized users.role<br/>(Backward Compatibility)"]
    LegacySingleGymCheck -- No --> FailClosedFinal["Fail Closed: Return null"]
```

---

## 4. Multi-Tenant Role Isolation Scenarios

The matrix below illustrates how the context-aware engine resolves roles for multi-gym users across different active contexts:

| User Scenario | Gym 1 Context | Gym 2 Context | Gym 3 Context (No Record) | No Active Context (`TenantContext::reset()`) |
| :--- | :--- | :--- | :--- | :--- |
| **User A:** Owner of Gym 1, Member of Gym 2 | Resolves to `owner`. Holds executive financial authority. | Resolves to `member`. Strictly denied owner/financial routes (HTTP 403). | Resolves to `null`. Blocked from facility operations (HTTP 403). | Resolves to `null`. All facility helper checks return `false`. |
| **User B:** Manager of Gym 1, Trainer of Gym 2 | Resolves to `manager`. Can review assigned refunds. | Resolves to `trainer`. Can record workouts/measurements. | Resolves to `null`. Blocked from facility operations (HTTP 403). | Resolves to `null`. All facility helper checks return `false`. |
| **User C:** Member of Gym 1 (Pending Status) | Resolves to `null`. Fails closed until approved. | Resolves to `null`. | Resolves to `null`. | Resolves to `null`. |
| **User D:** Member of Gym 2 (Suspended Status) | Resolves to `null`. | Resolves to `null`. Fails closed due to suspension. | Resolves to `null`. | Resolves to `null`. |
| **Super Admin User** | Resolves to `super_admin`. Requires active audited support session. | Resolves to `super_admin`. Requires active audited support session. | Resolves to `super_admin`. Requires active audited support session. | Resolves to `super_admin`. Platform scope preserved; ambient tenant routes blocked. |

---

## 5. Spatie Permission Team Integration

Spatie Laravel Permission is configured with `teams => true` using `gym_id` as the team identifier.

1. **Active Context Binding:** When `TenantContext::setTenant($gym)` is invoked, `setPermissionsTeamId($gym->id)` is automatically called.
2. **Context Teardown:** When `TenantContext::reset()` is invoked, `setPermissionsTeamId(null)` is automatically called.
3. **Alias Expansion in Role Checks:** When `$user->hasRole('owner')` is evaluated:
   - Requested role `'owner'` expands to `['owner', 'gym_owner']`.
   - Engine evaluates active facility role via `currentRole()` first. If user holds `'owner'`, it matches immediately.
   - Evaluates Spatie team roles strictly for `team_id = $gym->id`.
   - Avoids recursive array delegation inside Spatie by evaluating individual string checks.
4. **Collection Support in Permission Checks:** When Spatie's `$user->can('permission.name')` checks `$permission->roles` (which is passed as an `Eloquent Collection`), `User::hasRole` automatically flattens and normalizes the Collection, preventing permission lookup failures.

---

## 6. Financial Authorization Boundaries (Option A Enforcement)

Under the approved Option A financial governance policy (Step 0.7 & Step 1.2):

| Action | Canonical Owner | Canonical Manager | Trainer / Staff / Member | Super Admin |
| :--- | :--- | :--- | :--- | :--- |
| **View Financial Dashboard & Revenue Reports** | Authorized | Prohibited (HTTP 403) | Prohibited (HTTP 403) | Requires active support session |
| **Access Official Receipt PDFs** | Authorized | Prohibited (HTTP 403) | Prohibited (HTTP 403, except athlete's own receipt) | Requires active support session |
| **Assign Refund Case to Manager** | Authorized | Prohibited (HTTP 403) | Prohibited (HTTP 403) | Requires active support session |
| **Review Assigned Refund Details** | Authorized | Authorized (assigned cases only) | Prohibited (HTTP 403) | Requires active support session |
| **Approve Refund Request** | Authorized (Sole Authority) | Prohibited (HTTP 403) | Prohibited (HTTP 403) | Prohibited |
| **Reject Refund Request** | Authorized (Sole Authority) | Prohibited (HTTP 403) | Prohibited (HTTP 403) | Prohibited |
| **Execute / Process Ledger Payout** | Authorized (Sole Authority) | Prohibited (HTTP 403) | Prohibited (HTTP 403) | Prohibited |

---

## 7. Security Guarantees & Verification Summary

1. **Zero Cross-Tenant Privilege Leakage:** A user's privileges in Gym A cannot affect or escalate their permissions in Gym B.
2. **Fail-Closed Default:** If tenant context is unresolvable or membership status is not strictly `'approved'`, role resolution defaults to `null`, preventing unintended access.
3. **Super Admin Platform Isolation:** Super Admin identity is decoupled from facility tenancy; ambient tenant mutations without audited support sessions are strictly rejected.
4. **Zero Legacy Breaking Changes:** All existing single-tenant unit test fixtures, colloquial role aliases, and seeded accounts continue to function without modification.
