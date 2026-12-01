# FitForge — Phase 3 Step 3.2 Completion Report
## Tenant & SaaS Billing Separation

**Document Reference:** `docs/architecture/PHASE_3_STEP_3_2_TENANT_AND_SAAS_BILLING_SEPARATION_REPORT.md`  
**Classification:** Phase 3 Modular Monolith Architecture & Billing Security Boundary  
**Execution Mode:** FAST IMPLEMENTATION / LIFECYCLE CONSISTENCY CERTIFIED  
**Author:** Lead Software Architect  
**Status:** Complete & Fully Certified  
**Date:** November 28, 2026  

---

## 1. Executive Summary

Phase 3 Step 3.2 has established a strict architectural, behavioral, and authorization boundary between:

1. **Platform SaaS Billing** — financial transactions, subscription lifecycles, and B2B invoices between the FitForge SaaS platform and gym businesses.
2. **Gym Operational Finance** — independent internal accounting, point-of-sale counter payments, membership pass dues, and restricted refund workflows conducted inside each gym facility.

Following the final lifecycle consistency audit, **`suspended`** has been formally established as the canonical status across models, services, contracts, and controllers, with full backward compatibility preserved for legacy **`paused`** records via an explicit normalization mapping and additive migration.

All 20 mandatory adversarial security scenarios and lifecycle consistency tests pass with zero errors. The canonical `App\Models` namespace, all existing database records, multi-tenant isolation, Option A financial protections, and the Step 3.1 anti-collision receipt engine remain 100% preserved.

---

## 2. Architectural Boundaries & Domain Separation

### 2.1 Entity & Database Segregation

| Domain | Entity / Model | Database Table | Scoping Behavior | Authorization Rule |
| :--- | :--- | :--- | :--- | :--- |
| **Platform SaaS Billing** | `SaasPlan` | `saas_plans` | Global Platform (Non-tenanted) | Platform Super Admin only |
| **Platform SaaS Billing** | `SaasSubscription` | `saas_subscriptions` | Global Platform (Non-tenanted) | Platform Super Admin (Manage); Gym Owner (View own) |
| **Platform SaaS Billing** | `SaasInvoice` | `saas_invoices` | Global Platform (Non-tenanted) | Platform Super Admin (Manage); Gym Owner (View own) |
| **Platform SaaS Billing** | `SaasPayment` | `saas_payments` | Global Platform (Non-tenanted) | Platform Super Admin (Manage); Gym Owner (View own) |
| **Gym Operational Finance** | `Package` | `packages` | Tenant-Scoped (`StrictBelongsToTenant`) | Gym Owner & Staff; Member (active) |
| **Gym Operational Finance** | `Booking` | `bookings` | Tenant-Scoped (`StrictBelongsToTenant`) | Gym Owner & Staff; Member (own only) |
| **Gym Operational Finance** | `Payment` | `payments` | Tenant-Scoped (`StrictBelongsToTenant`) | Gym Owner (Full); Member (own receipt only) |
| **Gym Operational Finance** | `RefundRequest` | `refund_requests` | Tenant-Scoped (`StrictBelongsToTenant`) | Gym Owner (Approval/Payout); Manager (Assigned Review only) |

### 2.2 Domain Independence

- **Platform Commerce vs. Gym Commerce:** Gym operational finance services (`FinancialService`, `RecordPaymentAction`, `ReceiptService`) operate independently and are strictly prohibited by `DomainRegistry` from depending on `SaasBilling` internals.
- **Fail-Closed Tenancy Invariant:** Platform SaaS billing entities do not inherit `BelongsToTenant` or `StrictBelongsToTenant`. Super Admin operations on platform billing execute cleanly without requiring an active gym tenant context. Conversely, operational financial models fail closed if queried without an active facility context.

---

## 3. Authorization Matrix & Security Enforcement

Server-side enforcement is mediated by `App\Modules\SaasBilling\Policies\SaasBillingPolicy` and `App\Modules\SaasBilling\Services\SaasBillingService`:

| Capability | Super Admin | Gym Owner | Manager | Trainer | Member |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Manage SaaS Plans** | **Yes** | 403 Forbidden | 403 Forbidden | 403 Forbidden | 403 Forbidden |
| **Manage SaaS Subscriptions** | **Yes** | 403 Forbidden | 403 Forbidden | 403 Forbidden | 403 Forbidden |
| **Manage Platform Invoices/Payments** | **Yes** | 403 Forbidden | 403 Forbidden | 403 Forbidden | 403 Forbidden |
| **View Own Gym SaaS Subscription** | **Yes** (Support/Platform) | **Yes** (Own gym only) | 403 Forbidden | 403 Forbidden | 403 Forbidden |
| **View Own Gym SaaS Invoices & Payments** | **Yes** (Support/Platform) | **Yes** (Own gym only) | 403 Forbidden | 403 Forbidden | 403 Forbidden |
| **View Own Gym Operational Finance** | Support restrictions apply | **Yes** | Restricted (Assigned refunds only) | 403 Forbidden | Own receipts only |
| **Record Gym Operational Payments** | No by default | Authorized counter POS | No general access | 403 Forbidden | 403 Forbidden |
| **Approve Operational Refunds** | No by default | **Yes** (Owner-only) | 403 Forbidden | 403 Forbidden | 403 Forbidden |
| **Review Assigned Refund Cases** | No by default | **Yes** | **Yes** (Assigned cases only) | 403 Forbidden | 403 Forbidden |

### Option A Financial Protections Preserved
- **Managers:** Can only access explicitly assigned refund reviews (`refund_requests.assigned_to_user_id === user.id`). Cannot approve refunds, reject refunds, access revenue ledgers, or export CSV accounting reports.
- **Trainers:** Possess zero access to financial ledgers, receipts, or pricing data.
- **Members:** Possess access strictly to their own payment receipts; cross-member receipt inspection triggers `403 Forbidden`.

---

## 4. SaaS Subscription Lifecycle Management & Canonical Status Model

State transitions are governed by `App\Modules\SaasBilling\Services\SaasSubscriptionLifecycleService`:

### 4.1 Canonical Status Alignment
Following architectural verification, the canonical subscription statuses are:
1. `trialing` (alias: `trial`)
2. `active`
3. `past_due`
4. `suspended` (**Canonical status**, aligned with `Gym::status` and `User::status`)
5. `cancelled`
6. `expired`

### 4.2 Backward Compatibility Decision
- **Alias Mapping:** The legacy status `paused` is explicitly mapped to canonical `suspended` via `SaasSubscriptionLifecycleService::normalizeState()`. Any incoming requests or forms submitting `paused` are seamlessly normalized to `suspended`.
- **Database Migration:** Created additive migration `database/migrations/2026_11_28_000001_align_saas_subscription_status_to_suspended.php` to align existing `paused` records to `suspended`.
- **Model Helpers:** Extended `App\Models\SaasSubscription` with `isSuspended()` (recognizing both `suspended` and legacy `paused`), `isActive()`, `isTrialing()`, `isPastDue()`, `isCancelled()`, and `isExpired()`.

### 4.3 Transition Rules (DAG) & Authorization
- **Super Admin Only:** All lifecycle transitions and trial extensions are restricted strictly to Platform Super Administrators.
- **DAG Matrix:**
  - `trialing` $\rightarrow$ `['active', 'past_due', 'suspended', 'cancelled', 'expired']`
  - `active` $\rightarrow$ `['past_due', 'suspended', 'cancelled', 'expired']`
  - `past_due` $\rightarrow$ `['active', 'suspended', 'cancelled', 'expired']`
  - `suspended` $\rightarrow$ `['active', 'cancelled', 'expired']`
  - `cancelled` $\rightarrow$ `['active']` (Reactivation)
  - `expired` $\rightarrow$ `['active', 'cancelled']` (Renewal)
- **Data Preservation Guarantee:** Subscription transitions, expirations, or suspensions **never** cascade-delete or truncate gym operational data. Members, bookings, workouts, and attendance records remain permanently preserved in the tenant database.

---

## 5. Files Created and Modified

### Created Files
- `app/Modules/SaasBilling/Contracts/SaasBillingServiceInterface.php`
- `app/Modules/SaasBilling/Contracts/SaasSubscriptionLifecycleInterface.php`
- `app/Modules/SaasBilling/Exceptions/SaasBillingException.php`
- `app/Modules/SaasBilling/Exceptions/InvalidSubscriptionTransitionException.php`
- `app/Modules/SaasBilling/Policies/SaasBillingPolicy.php`
- `app/Modules/SaasBilling/Services/SaasBillingService.php`
- `app/Modules/SaasBilling/Services/SaasSubscriptionLifecycleService.php`
- `database/migrations/2026_11_28_000001_align_saas_subscription_status_to_suspended.php`
- `tests/Feature/Phase3Step32TenantAndSaasBillingSeparationTest.php`
- `docs/architecture/PHASE_3_STEP_3_2_TENANT_AND_SAAS_BILLING_SEPARATION_REPORT.md`

### Modified Files
- `app/Models/SaasSubscription.php` (Added status helper methods).
- `app/Http/Controllers/SuperAdminController.php` (Added `suspended` to status validation).
- `app/Http/Controllers/SuperAdmin/SaasSubscriptionController.php` (Added `suspended` to status validation).
- `resources/js/pages/super-admin/saas/subscriptions.tsx` (Added `suspended` filter and assignment options).
- `app/Providers/AppServiceProvider.php` (Registered container bindings and Gate policies for SaaS billing models).

---

## 6. Security Verification Results (20/20 Scenarios Passing)

| # | Adversarial Test Scenario | Result |
| :---: | :--- | :---: |
| 1 | Gym A cannot access Gym B's SaaS subscription | **PASSED** |
| 2 | Gym A cannot access Gym B's SaaS invoices | **PASSED** |
| 3 | Gym A cannot access Gym B's SaaS payments | **PASSED** |
| 4 | Gym Owner cannot modify platform SaaS plans | **PASSED** |
| 5 | Gym Owner cannot modify subscription status through unauthorized endpoints | **PASSED** |
| 6 | Manager cannot access platform SaaS billing | **PASSED** |
| 7 | Trainer cannot access platform SaaS billing | **PASSED** |
| 8 | Member cannot access platform SaaS billing | **PASSED** |
| 9 | Gym operational finance cannot bypass tenant scopes | **PASSED** |
| 10 | Manipulated `gym_id` cannot grant access to another gym's records | **PASSED** |
| 11 | Direct model relationships cannot leak another gym's financial records | **PASSED** |
| 12 | Platform billing remains accessible to Super Admin without active gym tenant context | **PASSED** |
| 13 | Super Admin support-session restrictions remain intact | **PASSED** |
| 14 | Support impersonation cannot perform prohibited financial mutations | **PASSED** |
| 15 | Owner financial access remains functional | **PASSED** |
| 16 | Manager assigned-refund-only access remains intact | **PASSED** |
| 17 | Manager cannot access general payments or financial reports | **PASSED** |
| 18 | Member receipt ownership checks remain intact | **PASSED** |
| 19 | Historical SaaS billing records remain accessible to legitimate owners | **PASSED** |
| 20 | Subscription lifecycle transitions reject unauthorized or invalid changes | **PASSED** |

---

## 7. Known Limitations & Unresolved Business Decisions

1. **Automated Gateway Webhooks:** In accordance with Step 3.2 execution boundaries, external payment gateway webhooks (e.g. Razorpay/Stripe automated dunning) are not introduced in this step. Platform payments are recorded via manual administrative reconciliation or existing B2B recording pipelines.
2. **Delinquency Grace Period Policy:** When a gym's SaaS subscription transitions to `past_due`, immediate blocking of gym members is avoided to prevent business disruption. Operational locking policies remain an administrative configuration decision.

---

## 8. Execution Status

Phase 3 Step 3.2 lifecycle consistency verification is **COMPLETE**.
In strict adherence to instructions, execution has halted. **Step 3.3 is NOT started.**
