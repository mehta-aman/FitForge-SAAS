# FITFORGE ARCHITECTURE SPECIFICATION
## Phase 3 — Granular RBAC, Permission Catalog & Financial Security Boundary

- **Document ID:** `FITFORGE-ARCH-P3-003`
- **Module:** `Core/Identity` & `Modules/Finance`
- **Status:** Architecture Proposal / Ready for Implementation Authorization
- **Target Framework:** Laravel 13 (PHP 8.4) + Spatie Laravel-Permission 6.x (Teams Mode)

---

## 1. Executive RBAC Overview

FitForge implements multi-tenant Role-Based Access Control using **Spatie Laravel-Permission** operating in **Teams Mode** (`permission.teams = true`), where `team_id` corresponds to `gyms.id`.

### The Core Invariant: Option A Financial Access Boundary
Legacy Codebase A proved that operational managers and front desk staff must **never** possess unsupervised or gym-wide access to financial figures, gross revenue ledgers, or arbitrary cash collections.
- **Gym Owner:** Holds immutable, full financial authority.
- **Operations Manager:** Has operational management authority (members, plans, categories, freezes) and **case-by-case assigned refund reviews**, but is strictly barred from viewing gym-wide gross revenue, financial dashboards, dues totals, or unrestricted payment ledgers.
- **Fitness Coach & Floor Staff:** Hold zero financial capabilities.

---

## 2. Complete Catalog of 28 Granular Legacy Permissions

All 28 permissions from Codebase A (`tbl_permissions`) are formally incorporated into FitForge:

| # | Permission Key | Category | Owner Only? | Description & Scope |
| :---: | :--- | :---: | :---: | :--- |
| **1** | `financial.dashboard` | Financial | **YES** | Access gross collection totals, dues widgets, and monthly revenue growth trend charts. |
| **2** | `financial.reports` | Financial | **YES** | Generate and view gym-wide payment reports, date-range collections, and accounting exports. |
| **3** | `financial.ledger` | Financial | **YES** | Browse global member payment transactions, booking histories, and payment receipts. |
| **4** | `financial.dues` | Financial | **YES** | View club-wide member payment balances, pending receivables, and overdue payments. |
| **5** | `financial.receipts_general` | Financial | **YES** | Access, view, and download billing receipts across arbitrary members in the gym. |
| **6** | `financial.exports` | Financial | **YES** | Export payment records and accounting ledgers to CSV, Excel, or PDF. |
| **7** | `view_financials` | Financial | **YES** | Legacy alias for accessing general financial records and revenue dashboards. |
| **8** | `manage_bookings` | Financial | **YES** | Access admin bookings hub, view member booking details, and record general payments. |
| **9** | `payments.record` | Financial | **YES** | Collect and log cash, card, and UPI installment payments on member bookings. |
| **10** | `manage_settings` | Administration | **YES** | Configure core gym settings, branding, colors, logos, subdomains, and global preferences. |
| **11** | `manage_staff` | Administration | **YES** | Approve staff applicants, adjust roles, and configure employee permission overrides. |
| **12** | `manage_plans` | Memberships | NO | Create, update, and manage membership pricing tiers, packages, and duration options. |
| **13** | `manage_categories` | Memberships | NO | Create and modify plan categories and workout routine categories. |
| **14** | `manage_members` | Memberships | NO | Register new members, edit contact information, and update member profiles. |
| **15** | `view_members` | Memberships | NO | Look up member contact info, active passes, and basic account details. |
| **16** | `manage_freezes` | Memberships | NO | Put memberships on medical/vacation freeze and unfreeze with automatic expiry extension. |
| **17** | `manage_financial_policies` | Memberships | NO | Configure gym-wide initial minimum payment thresholds and early renewal grace periods. |
| **18** | `refunds.view_assigned` | Refunds | NO | View pending refund applications submitted within the gym or assigned to the manager. |
| **19** | `refunds.request` | Refunds | NO | Submit a refund request on behalf of a member for owner/manager review. |
| **20** | `refunds.approve` | Refunds | NO | Approve submitted refund requests under approved gym refund policy. |
| **21** | `refunds.reject` | Refunds | NO | Reject refund requests with documented operational rationale. |
| **22** | `refunds.process` | Refunds | NO | Execute and disburse authorized refunds and update membership refundable balance. |
| **23** | `view_member_profile` | Operations | NO | View member health profile, measurements, training history, and emergency details. |
| **24** | `manage_routines` | Operations | NO | Assign and update workout presets and exercise programs for members. |
| **25** | `manage_measurements` | Operations | NO | Record and track member weight, waist, body fat, and body circumferences. |
| **26** | `manage_attendance` | Attendance | NO | Perform manual desk check-ins and check-outs for gym members. |
| **27** | `view_attendance` | Attendance | NO | View floor headcount, live check-in logs, and daily attendance statistics. |
| **28** | `view_qr_poster` | Attendance | NO | Access and print the gym fast QR attendance station poster. |

---

## 3. Role-to-Permission Default Matrix

| Permission Key | Platform Admin | Gym Owner | Operations Manager | Fitness Coach | Floor Staff | Member |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Tenancy Scope (`team_id`)** | `NULL` | `gym_id` | `gym_id` | `gym_id` | `gym_id` | `gym_id` |
| `financial.dashboard` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `financial.reports` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `financial.ledger` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `financial.dues` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `financial.receipts_general` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `financial.exports` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `view_financials` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `manage_bookings` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `payments.record` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `manage_settings` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `manage_staff` | *(Global)* |  | ❌ | ❌ | ❌ | ❌ |
| `manage_plans` |  |  |  | ❌ | ❌ | ❌ |
| `manage_categories` |  |  |  | ❌ | ❌ | ❌ |
| `manage_members` |  |  |  | ❌ |  | ❌ |
| `view_members` |  |  |  |  |  | ❌ |
| `manage_freezes` |  |  |  | ❌ | ❌ | ❌ |
| `manage_financial_policies` |  |  |  | ❌ | ❌ | ❌ |
| `refunds.view_assigned` |  |  |  | ❌ | ❌ | ❌ |
| `refunds.request` |  |  |  |  |  | ❌ |
| `refunds.approve` |  |  |  | ❌ | ❌ | ❌ |
| `refunds.reject` |  |  |  | ❌ | ❌ | ❌ |
| `refunds.process` |  |  |  | ❌ | ❌ | ❌ |
| `view_member_profile` |  |  |  |  | ❌ | *(Self)* |
| `manage_routines` |  |  |  |  | ❌ | ❌ |
| `manage_measurements` |  |  |  |  | ❌ | ❌ |
| `manage_attendance` |  |  |  |  |  | ❌ |
| `view_attendance` |  |  |  |  |  | ❌ |
| `view_qr_poster` |  |  |  |  |  | ❌ |

---

## 4. Spatie Teams Architecture Configuration

### `config/permission.php`
```php
return [
    'models' => [
        'permission' => Spatie\Permission\Models\Permission::class,
        'role' => Spatie\Permission\Models\Role::class,
    ],
    'table_names' => [
        'roles' => 'roles',
        'permissions' => 'permissions',
        'model_has_permissions' => 'model_has_permissions',
        'model_has_roles' => 'model_has_roles',
        'role_has_permissions' => 'role_has_permissions',
    ],
    'column_names' => [
        'team_foreign_key' => 'team_id',
    ],
    'teams' => true, // Enables Multi-Tenant Spatie RBAC
    'display_permission_in_exception' => true,
    'cache' => [
        'expiration_time' => \DateInterval::createFromDateString('24 hours'),
        'key' => 'spatie.permission.cache',
    ],
];
```

### Team Context Hydration in Middleware
When a request enters via `ResolveTenant`, the middleware sets the active Spatie team:

```php
// In ResolveTenant Middleware:
if ($tenant) {
    app(\Spatie\Permission\PermissionRegistrar::class)->setPermissionsTeamId($tenant->id);
} else {
    app(\Spatie\Permission\PermissionRegistrar::class)->setPermissionsTeamId(null);
}
```

---

## 5. Server-Side Enforcement of Financial Boundary

To guarantee that non-owner accounts can never be maliciously or mistakenly granted financial capabilities, a custom `Gate::before` callback and `OptionASecurityPolicy` is registered in `AuthServiceProvider`:

```php
namespace App\Core\Identity\Policies;

use App\Models\User;
use App\Core\Tenancy\TenantContext;

class OptionAFinancialSecurity
{
    public const OWNER_ONLY_PERMISSIONS = [
        'financial.dashboard',
        'financial.reports',
        'financial.ledger',
        'financial.dues',
        'financial.receipts_general',
        'financial.exports',
        'view_financials',
        'manage_bookings',
        'payments.record',
        'manage_settings',
        'manage_staff',
    ];

    public static function enforce(User $user, string $ability): ?bool
    {
        $tenant = app(TenantContext::class)->get();

        // 1. Platform Super Admin can inspect platform financials
        if ($tenant === null && $user->hasRole('platform_super_admin')) {
            return true;
        }

        // 2. Strict Boundary: If ability is financial and user is not tenant owner -> REJECT
        if (in_array($ability, self::OWNER_ONLY_PERMISSIONS, true)) {
            if ($tenant && $tenant->owner_id === $user->id) {
                return true;
            }
            // Immutable Option A boundary: Even if permission was assigned in DB, DENY!
            return false;
        }

        return null; // Fall through to standard Spatie check
    }
}
```

---

## 6. Individual Employee Overrides

FitForge maintains legacy support for explicit individual employee overrides (`is_granted = 1` vs `is_granted = 0`):
- Modeled via Spatie's `model_has_permissions` table (direct user permission) with `team_id = gym.id`.
- **Precedence Rule:**
  1. If permission is in `OWNER_ONLY_PERMISSIONS` and user is not owner: **DENY** (hardcoded server-side).
  2. If permission is explicitly revoked via direct user permission: **DENY**.
  3. If permission is explicitly granted via direct user permission: **GRANT**.
  4. Otherwise: Evaluate role default permissions via `role_has_permissions`.
