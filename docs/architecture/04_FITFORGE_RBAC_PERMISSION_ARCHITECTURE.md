# FitForge Master Architecture — RBAC & Permission Architecture
**Document ID:** `ARCH-04-RBAC`  
**Classification:** Enterprise RBAC & Security Specification  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Authorization Stack:** Spatie Laravel-Permission 6.0 (`teams => true`) / Laravel Fortify / Inertia 3 Auth Sharing  

---

## 1. Role Hierarchy & Approved Business Rules

FitForge defines a capability-driven Role-Based Access Control (RBAC) architecture separating Platform Governance from Tenant Operations.

```mermaid
flowchart TD
    subgraph PlatformGov["Platform Governance Scope (fitforge.test)"]
        SuperAdmin["super_admin\nPlatform Governance & SaaS Billing\nAudited Tenant Support Session Only\nNO Default Unrestricted Private Data Access"]
    end

    subgraph TenantOps["Tenant Operations Scope ({slug}.fitforge.test)"]
        Owner["owner / gym_owner\nFull Business & Commercial Authority\nFinancial Ledger, Reports, Dues, Refund Approvals"]
        
        Manager["manager / gym_manager\nOperations, Shifts, Member Rosters\nReview Assigned Refunds ONLY\nNO Payment Ledger, Gross Financials, or Reports"]
        
        FloorStaff["floor_staff / staff\nFront-Desk Check-In, Walk-in Onboarding\nCollect POS Payments (payments.collect_pos)\nNO General Reports or Refund Approval Authority"]
        
        Trainer["trainer\nAssigned Clients Only, Workout Plans\nMeasurements, Coaching Notes\nNO General Financial or Admin Authority"]
    end

    subgraph EndUserScope["End Consumer & Public Scope"]
        Member["member\nPersonal Profile, Active Bookings\nOwn Receipts/Payments, Workouts, Goals"]
        Guest["guest (Unauthenticated Client State)\nPublic Portal, Packages, Registration\nNOT a Persisted Authenticated Database Role"]
    end

    SuperAdmin -.->|Audited Session Override| TenantOps
    Owner --> Manager
    Manager --> FloorStaff
    Manager --> Trainer
    FloorStaff --> Member
    Trainer --> Member
```

---

## 2. The Seven Canonical Roles & Approved Boundaries

| Role Key | Spatie Role Name | Operational Scope | Canonical Business & Authority Boundary |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `super_admin` | Platform | Platform governance and SaaS administration. Exceptional tenant support through authorized, audited, time-limited access. **No unrestricted default access to private tenant information.** |
| **Owner** | `gym_owner` | Tenant (`team_id`) | Full business authority within their gym. General financial visibility, payment ledger, gross financial reports, pricing packages, and refund authority. |
| **Manager** | `gym_manager` | Tenant (`team_id`) | Operational permissions according to explicitly granted capabilities. Only explicitly assigned and authorized refund workflows (`refunds.review_assigned`). **No general payment ledger, gross financial visibility, or financial reports.** |
| **Floor Staff** | `floor_staff` | Tenant (`team_id`) | Front-desk operations, member onboarding, check-in, and POS payment collection (`payments.collect_pos`). **No general financial reporting or refund approval.** |
| **Trainer** | `trainer` | Tenant (`team_id`) | **Assigned-member access only.** Fitness information limited to legitimate coaching requirements (routines, measurements, workout logs). |
| **Member** | `member` | Tenant (`team_id`) | Access to their own profile, active membership bookings, payments/receipts, personal workouts, measurements, and progress. |
| **Guest** | *None (Unauthenticated)* | Public | Public gym portal exploration and new gym/member registration capabilities only. **Do not treat an unauthenticated guest as an ordinary persisted authenticated database role.** |

---

## 3. Strict Financial & Refund Capability Taxonomy

To prevent privilege creep, FitForge strictly isolates financial and refund permissions. **No single permission implicitly grants another.**

```mermaid
graph TD
    subgraph PaymentPermissions["Payment & Revenue Capabilities"]
        CollectPOS["payments.collect_pos\n(Collect Cash/Card at Desk)"]
        ViewLedger["payments.view_ledger\n(View Full Historical Ledger)"]
        ViewReports["financial.reports\n(Gross Revenue, P&L, MRR)"]
    end

    subgraph RefundCapabilities["Refund Workflow Capabilities"]
        ReqRefund["refunds.request\n(Submit Refund for Member)"]
        RevAssigned["refunds.review_assigned\n(Review Assigned Request Only)"]
        ApproveRefund["refunds.approve\n(Authorize Refund Disbursement)"]
        ExecRefund["refunds.execute\n(Execute Gateway/Cash Reversal)"]
    end

    CollectPOS -.->|DOES NOT GRANT| ViewLedger
    ViewLedger -.->|DOES NOT GRANT| ViewReports
    ReqRefund -.->|DOES NOT GRANT| RevAssigned
    RevAssigned -.->|DOES NOT GRANT| ApproveRefund
    ApproveRefund -.->|DOES NOT GRANT| ExecRefund
```

### 3.1. Granular Capability Catalog & Role Assignments

| Permission Name | Category | `super_admin` | `owner` | `manager` | `floor_staff` | `trainer` | `member` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `payments.collect_pos` | Finance | - | Granted | Granted | Granted | - | - |
| `payments.view_ledger` | Finance | - | Granted | **Denied** | **Denied** | - | - |
| `financial.reports` | Finance | - | Granted | **Denied** | **Denied** | - | - |
| `financial.dashboard` | Finance | - | Granted | **Denied** | **Denied** | - | - |
| `financial.exports` | Finance | - | Granted | **Denied** | **Denied** | - | - |
| `refunds.request` | Refunds | - | Granted | Granted | Granted | Granted | Granted (Own) |
| `refunds.review_assigned` | Refunds | - | Granted | Granted | **Denied** | - | - |
| `refunds.approve` | Refunds | - | Granted | **Denied** | **Denied** | - | - |
| `refunds.execute` | Refunds | - | Granted | **Denied** | **Denied** | - | - |
| `manage_members` | Operations | - | Granted | Granted | Granted | - | - |
| `view_members` | Operations | - | Granted | Granted | Granted | Assigned | - |
| `manage_attendance` | Attendance | - | Granted | Granted | Granted | - | - |
| `manage_routines` | Fitness | - | Granted | Granted | - | Assigned | Own |
| `manage_measurements` | Fitness | - | Granted | Granted | - | Assigned | Own |
| `manage_staff` | Governance | - | Granted | **Denied** | - | - | - |
| `manage_settings` | Governance | - | Granted | **Denied** | - | - | - |
| `saas.manage_plans` | Platform | Granted | - | - | - | - | - |
| `super_admin.impersonate`| Platform | Granted | - | - | - | - | - |

---

## 4. Laravel Policies & Gates Specification

Every business operation must pass through an explicit Laravel Policy class located in `app/Policies/`.

### 4.1. `PaymentPolicy` (`app/Policies/PaymentPolicy.php`)
```php
namespace App\Policies;

use App\Models\Payment;
use App\Models\User;
use App\Services\TenantContext;

class PaymentPolicy
{
    public function collectPos(User $user): bool
    {
        return $user->can('payments.collect_pos');
    }

    public function viewLedger(User $user): bool
    {
        // Strictly Owner only; Managers and Floor Staff are rejected
        return $user->can('payments.view_ledger');
    }

    public function view(User $user, Payment $payment): bool
    {
        // 1. Tenant boundary validation (Anti-IDOR)
        if ($payment->gym_id !== app(TenantContext::class)->getTenantId()) {
            return false;
        }

        // 2. Member can view their own payment receipts
        if ($user->id === $payment->user_id) {
            return true;
        }

        // 3. Staff/Manager can view if they collected it
        if ($payment->recorded_by_user_id === $user->id && $user->can('payments.collect_pos')) {
            return true;
        }

        // 4. Otherwise requires ledger viewing permission (Owner)
        return $user->can('payments.view_ledger');
    }
}
```

### 4.2. `RefundPolicy` (`app/Policies/RefundPolicy.php`)
```php
namespace App\Policies;

use App\Models\RefundRequest;
use App\Models\User;
use App\Services\TenantContext;

class RefundPolicy
{
    public function request(User $user): bool
    {
        return $user->can('refunds.request');
    }

    public function reviewAssigned(User $user, RefundRequest $refund): bool
    {
        if ($refund->gym_id !== app(TenantContext::class)->getTenantId()) {
            return false;
        }

        // Manager can review ONLY if explicitly assigned
        return $refund->assigned_to_user_id === $user->id && $user->can('refunds.review_assigned');
    }

    public function approve(User $user, RefundRequest $refund): bool
    {
        if ($refund->gym_id !== app(TenantContext::class)->getTenantId()) {
            return false;
        }

        // Strictly Owner or explicitly delegated refund approval authority
        return $user->can('refunds.approve');
    }

    public function execute(User $user, RefundRequest $refund): bool
    {
        if ($refund->gym_id !== app(TenantContext::class)->getTenantId()) {
            return false;
        }

        return $user->can('refunds.execute') && $refund->status === 'approved';
    }
}
```

---

## 5. Spatie Team Context & Dual-Role Decoupling

### 5.1. Resolving the Dual-Role Conflict
A user can be a `gym_owner` at Gym A (`team_id = 1`) and a standard `member` at Gym B (`team_id = 2`).
- The static column `users.role` is deprecated for operational checks.
- When `ResolveTenant` runs, it invokes `setPermissionsTeamId($gym->id)`.
- Spatie automatically filters roles and permissions where `team_id === $gym->id`.

```php
// In app/Http/Middleware/HandleInertiaRequests.php:
'auth' => [
    'user' => $user ? [
        'id' => $user->id,
        'name' => $user->name,
        'email' => $user->email,
        'is_super_admin' => $user->isSuperAdmin(),
    ] : null,
    'roles' => $user && $currentGym ? $user->roles()->where('team_id', $currentGym->id)->pluck('name') : [],
    'permissions' => $user && $currentGym ? $user->getAllPermissions()->pluck('name') : [],
],
```

---

## 6. Mandatory Architecture Governance Sections

### 6.1. Verified Current Implementation
- Spatie Laravel-Permission 6.0 installed with `teams => true` in `config/permission.php`.
- `database/seeders/DatabaseSeeder.php` seeds 28 granular permissions and assigns team-scoped roles (`gym_owner`, `gym_manager`, `trainer`, `floor_staff`, `member`).
- Existing controllers currently evaluate `$user->role` inline strings rather than Spatie capabilities.

### 6.2. Proposed Target Architecture
- Create 11 policy classes in `app/Policies/` enforcing strict capability separation.
- Deprecate `$user->role` inline checks across all controllers in favor of `$this->authorize()`.
- Hydrate frontend with flat, team-scoped permission lists.

### 6.3. Unverified Assumptions
- That all existing gym tenants have valid team-scoped Spatie roles assigned in production databases.

### 6.4. Decisions Requiring Approval
- **ADR-05:** Approval to strictly forbid Managers from viewing payment ledgers or gross financial reports.
- **ADR-05:** Approval of the four-stage refund permission chain (`request`, `review_assigned`, `approve`, `execute`).

### 6.5. Dependencies and Risks
- **Risk:** If a controller is missed during policy migration, it may continue relying on obsolete `$user->role` checks.
- **Mitigation:** Automated static analysis with PHPStan / Larastan and unit test assertions for every endpoint.
