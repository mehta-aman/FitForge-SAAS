# FITFORGE — COMPLETE SUPER ADMIN CONSOLE REBUILD
## Master Architectural Specification & Implementation Plan
**Document Version:** 1.0.0-PROD  
**Author:** Principal SaaS Architect & Engineering Lead  
**Target:** FitForge Multi-Tenant Gym & Fitness Studio Management Platform  
**Status:** Pending Explicit User Approval (READ-ONLY GATE)  

---

## 1. Executive Summary & Objective

The objective of this initiative is to re-engineer the FitForge **Platform Super Admin** from an ad-hoc single-page tabbed interface into an enterprise-grade, dedicated SaaS Operations & Tenant Governance Console. 

The FitForge Super Admin is the central platform operator commanding:
- Hundreds of independent multi-tenant gyms, studios, and fitness facilities.
- Multi-tier B2B SaaS subscription billing, plans, invoices, and revenue accounting.
- Centralized cross-tenant directory access (owners, managers, trainers, athletes, staff).
- Centralized package, membership, and workout catalog governance.
- Audited, time-limited, and attributable support impersonation.
- Global system health, feature flags, AI engine management, and immutable audit telemetry.

### Core Architectural Mandates:
1. **Rebuild without Duplication**: Reuse verified domain logic, models, services (`FinancialService`, `ReceiptService`, `MembershipLifecycleService`, `WorkoutRoutineService`) and database relationships. Never create duplicate member or payment tables.
2. **Strict Financial Separation**: Maintain an absolute accounting partition between:
   - **FitForge SaaS Revenue**: Fees collected by FitForge from gyms for software licensing.
   - **Tenant Business Revenue**: Fees collected by gyms from their member athletes for memberships.
3. **Zero Security Compromise**: Eliminate email-based role resolution, eliminate developer password shortcuts, enforce dedicated Super Admin authorization middleware, and require cryptographic session attribution during support impersonation.

---

## 2. Pre-Implementation Inspection Audit Findings

A rigorous read-only inspection of all 18 codebase elements was performed. Here is the verified baseline:

### 2.1 Existing Codebase Inventory & State

| # | Inspection Item | Current Implementation State | Audit Evaluation |
|---|---|---|---|
| **1** | **Modular Architecture (`app/Modules/`)** | Domain services exist in `Finance`, `Biometrics`, `Fitness`, `Memberships`. Other directories (`Platform`, `Tenancy`, `Identity`, etc.) are empty blueprint skeletons. | **Partially Implemented**. Active services are high quality; platform domain requires structured service encapsulation. |
| **2** | **Existing `SuperAdminController`** | Single controller in `app/Http/Controllers/SuperAdminController.php` (1,065 lines) managing 19 actions. | **Monolithic**. Needs decomposition into domain-driven controllers under `App\Http\Controllers\SuperAdmin\*`. |
| **3** | **Existing React Pages** | Monolithic `resources/js/pages/super-admin/gyms.tsx` (1,941 lines) with 5 tabs (`tenants`, `billing`, `exercises`, `audit`, `system`). | **Inadequate for Enterprise**. Lacks dedicated layouts, independent sidebar, sub-page routing, and 28+ required administrative screens. |
| **4** | **Routing (`routes/web.php` & `routes/api.php`)** | `routes/api.php` does not exist; all API endpoints are in `routes/web.php` under `api/super-admin/*`. | **Security Gap**. Protected only by generic `auth` middleware; relies on manual in-controller `abort(403)` checks. |
| **5** | **User Model & Role Resolution** | Dynamic accessor `getRoleAttribute` and `isSuperAdmin()` in `User.php` sniff email substrings (`str_contains($this->email, 'superadmin')`). | **Critical Vulnerability**. External registrants with "superadmin" in email gain administrative capabilities. |
| **6** | **Spatie Permission Configuration** | `config/permission.php` has `'teams' => true` with `team_foreign_key = 'team_id'`. Tenant roles are scoped to `team_id = $gym->id`. | **Solid Base**. Global platform roles can be mapped with `team_id = null`. |
| **7** | **Tenant Identification & Middleware** | `ResolveTenant.php` resolves domain/subdomain/header context into `TenantContext.php`. `BelongsToTenant` trait scopes Eloquent queries. | **Robust**. Needs strict audit logging on cross-tenant overrides. |
| **8** | **Gym & Tenant Models** | `Gym.php` contains UUID, slug, custom domain, branding, QR token, currency, and JSON `settings`. | **Authoritative**. SaaS subscription data currently improperly serialized in `settings` JSON. |
| **9** | **Member & Staff Models** | `User.php`, `MemberProfile.php`, `EmployeeProfile.php`, `gym_user` pivot. | **Authoritative & Verified**. Clean Eloquent relationships. |
| **10** | **Package & Membership Models** | `Package.php`, `Booking.php`, `MembershipFreeze.php`. | **Authoritative & Verified**. Lifecycle logic governed by `MembershipLifecycleService`. |
| **11** | **SaaS Subscription & Billing Models** | No dedicated tables. SaaS plans, subscriptions, and payment logs are serialized as JSON arrays inside `gyms.settings`. | **Major Structural Deficit**. Requires first-class tables: `saas_plans`, `saas_subscriptions`, `saas_invoices`, `saas_payments`. |
| **12** | **Payment & Invoice Models** | `Payment.php` and `RefundRequest.php` represent tenant gym member payments. | **Authoritative for Tenant Gyms**. FitForge SaaS B2B payments must NOT be stored in `payments`. |
| **13** | **Audit Logging** | `AuditLog.php` table tracks `gym_id`, `user_id`, `action`, `old_values`, `new_values`, `ip_address`. | **Working but Incomplete**. Missing `impersonated_by_id`, `actor_role`, and immutability guards. |
| **14** | **Authentication & Fortify** | Fortify configured with passkeys and 2FA. `AppServiceProvider` contains backdoor password array (`$allowedTestPasswords`). | **Critical Security Flaw**. Backdoor password array must be completely deleted. |
| **15** | **Migrations & Database Schema** | 16 migrations cleanly executed in PostgreSQL/MySQL. | **Clean**. All additive migrations will respect foreign keys. |
| **16** | **UI Design System** | Tailwind CSS v4, Lucide icons, Radix UI primitives, `GlassCard`, `SquircleButton`, `KpiWidget`, `DataTable`, `StatusBadge`, `ModalSheet`. | **Production-Ready**. Ready to be leveraged for the new dedicated Super Admin layout. |
| **17** | **Automated Tests** | 181 Pest tests currently pass 100% (979 assertions in 19.2s). | **Healthy Baseline**. New tests will verify all rebuilt modules without regressing existing tests. |
| **18** | **Git Working Tree** | Uncommitted working tree changes exist for habits, biometrics, and universal design system v2. | **Must be Preserved**. All rebuild work will be additive and non-destructive. |

---

## 3. Security Remediation Plan (Release-Blocking)

Before or in tandem with the module rollout, the following 7 security vulnerabilities must be remediated:

```mermaid
flowchart TD
    V1[Vulnerability 1: Email Sniffing] -->|Fix| R1[Strict Database Role & Spatie platform_super_admin Check]
    V2[Vulnerability 2: Backdoor Passwords in AppServiceProvider] -->|Fix| R2[Completely Remove Hardcoded Test Passwords]
    V3[Vulnerability 3: Unguarded Routes] -->|Fix| R3[Dedicated EnsureSuperAdmin Middleware Group]
    V4[Vulnerability 4: isOwner Inherits SuperAdmin] -->|Fix| R4[Decouple Platform Operator from Tenant Gym Owner]
    V5[Vulnerability 5: Direct ?switch_gym Query] -->|Fix| R5[Require Explicit Session Context + Audit Logging]
    V6[Vulnerability 6: Impersonation Actor Confusion] -->|Fix| R6[Preserve Real Actor ID + impersonated_by_id in Logs]
    V7[Vulnerability 7: Unvalidated CSRF on api/*] -->|Fix| R7[Require Session/CSRF on Super Admin Web Endpoints]
```

1. **Eliminate Email-Based Privilege Escalation**:
   - In `app/Models/User.php`: Remove all `str_contains($this->email, 'superadmin')` and `admin@fitforge` fallbacks.
   - User roles must strictly evaluate the database column `users.role === 'super_admin'` and global Spatie roles (`team_id IS NULL`).
2. **Remove Password Bypass in `AppServiceProvider`**:
   - Delete lines 45–67 in `app/Providers/AppServiceProvider.php`.
   - Fortify authentication must strictly verify real Argon2id/Bcrypt hashes via `Hash::check()`.
3. **Dedicated Super Admin Middleware**:
   - Create `App\Http\Middleware\EnsureSuperAdmin.php`.
   - Apply to all `/super-admin/*` routes and API endpoints. Reject unauthenticated or unauthorized users with a strict HTTP 403.
4. **Decouple Owner Privileges**:
   - Refactor `isOwner()` in `User.php` to return `true` only if the user owns a gym or has the tenant-level `gym_owner` role.
   - Cross-tenant super admin operations will pass through explicit platform policies, not simulated ownership.
5. **Secure Impersonation & Audit Attribution**:
   - Store `impersonating_superadmin_id` securely in session.
   - When an impersonated action occurs, the `AuditLog` will capture both `user_id` (the target tenant user) and `impersonated_by_id` (the Super Admin), along with mandatory reason tracking.
6. **Eliminate Unguarded `?switch_gym=`**:
   - Deprecate automatic query-string switching in `DashboardController.php`.
   - Require explicit platform context switching with audit trail logging.

---

## 4. Target Architecture & Module Structure

We will adopt a clean **Modular Monolith** structure for platform-level operations under `app/Modules/Platform/` and `App\Http\Controllers\SuperAdmin\*`:

```
app/
├── Http/
│   ├── Controllers/
│   │   └── SuperAdmin/
│   │       ├── DashboardController.php         # Platform overview & analytics
│   │       ├── GymController.php               # Gym directory, lifecycle & details
│   │       ├── MemberController.php            # Cross-tenant member directory & detail
│   │       ├── StaffController.php             # Cross-tenant staff & trainer directory
│   │       ├── SaasPlanController.php          # SaaS plan tier CRUD & entitlement limits
│   │       ├── SaasSubscriptionController.php  # Tenant subscription lifecycles & trials
│   │       ├── SaasBillingController.php       # B2B payment recording, invoices, refunds
│   │       ├── PackageController.php           # Global gym membership package oversight
│   │       ├── DataExplorerController.php      # Central multi-entity search & data tools
│   │       ├── ExerciseController.php          # Global master exercise catalog
│   │       ├── PlatformSettingController.php   # Feature flags, broadcasts, AI engine
│   │       ├── SupportTicketController.php     # Tenant support ticket system
│   │       └── SecurityAuditController.php     # RBAC, audit trail, backup & health
│   └── Middleware/
│       ├── EnsureSuperAdmin.php                # Platform authorization gate
│       └── AuditSuperAdminAction.php           # Automatic request telemetry
├── Models/
│   ├── SaasPlan.php                            # SaaS subscription tiers
│   ├── SaasSubscription.php                    # Gym subscription contracts
│   ├── SaasInvoice.php                         # Formal B2B SaaS invoices
│   ├── SaasPayment.php                         # B2B financial payments to FitForge
│   ├── SupportTicket.php                       # Tenant customer operations
│   ├── SupportTicketReply.php                  # Support thread messages
│   └── PlatformSetting.php                     # Global key-value configs
└── Services/
    ├── SaasBillingService.php                  # MRR/ARR, invoices, payment verification
    ├── TenantLifecycleService.php              # Turnkey gym provisioning & Spatie team seeding
    ├── ImpersonationService.php                # Cryptographic session & actor tracking
    └── PlatformAuditService.php                # Immutable audit ledger writes
```

---

## 5. Database Schema Architecture (Additive & Non-Destructive)

To maintain absolute data integrity, all schema additions will be executed through strictly additive Laravel migrations with proper indexing and foreign keys:

### 5.1 `saas_plans` (FitForge Platform Subscription Tiers)
```sql
CREATE TABLE saas_plans (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,            -- 'starter', 'pro', 'enterprise'
    description TEXT,
    price_monthly DECIMAL(10, 2) NOT NULL,
    price_quarterly DECIMAL(10, 2),
    price_yearly DECIMAL(10, 2),
    setup_fee DECIMAL(10, 2) DEFAULT 0.00,
    trial_days INT DEFAULT 14,
    currency VARCHAR(10) DEFAULT 'INR',
    max_members INT DEFAULT 250,                 -- NULL = Unlimited
    max_staff INT DEFAULT 10,
    max_branches INT DEFAULT 1,
    storage_limit_mb INT DEFAULT 5120,
    has_ai_coach BOOLEAN DEFAULT false,
    has_custom_domain BOOLEAN DEFAULT false,
    has_webrtc_kiosk BOOLEAN DEFAULT true,
    has_api_access BOOLEAN DEFAULT false,
    features_json JSONB,
    status VARCHAR(30) DEFAULT 'active',         -- 'active', 'archived'
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
CREATE INDEX idx_saas_plans_code_status ON saas_plans(code, status);
```

### 5.2 `saas_subscriptions` (Gym Contracts with FitForge)
```sql
CREATE TABLE saas_subscriptions (
    id BIGSERIAL PRIMARY KEY,
    gym_id BIGINT NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
    saas_plan_id BIGINT NOT NULL REFERENCES saas_plans(id) ON DELETE RESTRICT,
    subscription_code VARCHAR(80) UNIQUE NOT NULL, -- 'SUB-2026-XXXX'
    billing_interval VARCHAR(20) DEFAULT 'monthly', -- 'monthly', 'quarterly', 'yearly'
    status VARCHAR(30) DEFAULT 'active',            -- 'trialing', 'active', 'past_due', 'paused', 'cancelled'
    starts_at DATE NOT NULL,
    current_period_starts_at DATE NOT NULL,
    current_period_ends_at DATE NOT NULL,
    trial_ends_at DATE,
    grace_period_ends_at DATE,
    custom_monthly_price DECIMAL(10, 2),
    assigned_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
CREATE INDEX idx_saas_subs_gym_status ON saas_subscriptions(gym_id, status);
CREATE INDEX idx_saas_subs_expiry ON saas_subscriptions(current_period_ends_at);
```

### 5.3 `saas_invoices` (FitForge B2B Receivables)
```sql
CREATE TABLE saas_invoices (
    id BIGSERIAL PRIMARY KEY,
    invoice_number VARCHAR(60) UNIQUE NOT NULL,     -- 'INV-FF-2026-0001'
    gym_id BIGINT NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
    saas_subscription_id BIGINT REFERENCES saas_subscriptions(id) ON DELETE SET NULL,
    billing_period_start DATE NOT NULL,
    billing_period_end DATE NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    discount_amount DECIMAL(10, 2) DEFAULT 0.00,
    tax_amount DECIMAL(10, 2) DEFAULT 0.00,
    total_amount DECIMAL(10, 2) NOT NULL,
    paid_amount DECIMAL(10, 2) DEFAULT 0.00,
    due_date DATE NOT NULL,
    status VARCHAR(30) DEFAULT 'unpaid',            -- 'draft', 'unpaid', 'paid', 'partially_paid', 'overdue', 'void'
    notes TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
CREATE INDEX idx_saas_inv_gym_status ON saas_invoices(gym_id, status);
CREATE INDEX idx_saas_inv_due_date ON saas_invoices(due_date);
```

### 5.4 `saas_payments` (Immutable Ledger of B2B Platform Cashflow)
```sql
CREATE TABLE saas_payments (
    id BIGSERIAL PRIMARY KEY,
    payment_reference VARCHAR(80) UNIQUE NOT NULL,   -- 'PAY-FF-2026-XXXX'
    gym_id BIGINT NOT NULL REFERENCES gyms(id) ON DELETE RESTRICT,
    saas_invoice_id BIGINT REFERENCES saas_invoices(id) ON DELETE SET NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,             -- 'Bank Transfer', 'Stripe', 'Razorpay', 'Cash', 'UPI'
    transaction_id VARCHAR(150),
    payment_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(30) DEFAULT 'verified',           -- 'pending_verification', 'verified', 'rejected', 'refunded'
    proof_attachment_url VARCHAR(500),
    recorded_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    verified_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
CREATE INDEX idx_saas_pay_gym_date ON saas_payments(gym_id, payment_date);
CREATE INDEX idx_saas_pay_status ON saas_payments(status);
```

### 5.5 `support_tickets` & `support_ticket_replies` (Customer Operations)
```sql
CREATE TABLE support_tickets (
    id BIGSERIAL PRIMARY KEY,
    ticket_number VARCHAR(50) UNIQUE NOT NULL,       -- 'TKT-2026-0001'
    gym_id BIGINT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    creator_user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_to_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    subject VARCHAR(200) NOT NULL,
    category VARCHAR(60) NOT NULL,                   -- 'billing', 'technical', 'kiosk', 'account', 'feature'
    priority VARCHAR(20) DEFAULT 'normal',           -- 'low', 'normal', 'high', 'urgent'
    status VARCHAR(30) DEFAULT 'open',               -- 'open', 'in_progress', 'waiting_customer', 'resolved', 'closed'
    resolved_at TIMESTAMP,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
CREATE TABLE support_ticket_replies (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_internal_note BOOLEAN DEFAULT false,
    message TEXT NOT NULL,
    attachment_url VARCHAR(500),
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
```

### 5.6 Audit Trail Enhancement (Additive Columns)
```sql
ALTER TABLE audit_logs 
    ADD COLUMN IF NOT EXISTS actor_role VARCHAR(50),
    ADD COLUMN IF NOT EXISTS impersonated_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS reason TEXT;
```

---

## 6. Complete Navigation & Screen-by-Screen Specification

The Super Admin interface will use a **dedicated Super Admin layout** (`SuperAdminLayout`) with an independent, collapsible sidebar, global breadcrumbs, real-time platform notification center, tenant search bar, and platform administrator account controls.

```mermaid
flowchart LR
    SAL[SuperAdminLayout] --> G1[A. Overview]
    SAL --> G2[B. Business Management]
    SAL --> G3[C. SaaS Management]
    SAL --> G4[D. Finance Management]
    SAL --> G5[E. Central Data Management]
    SAL --> G6[F. Platform Management]
    SAL --> G7[G. Customer Operations]
    SAL --> G8[H. Security & System]
```

### Screen Inventory by Group:

#### A. Overview
1. **Platform Dashboard** (`/super-admin/dashboard`):
   - 15 live database KPI metric cards (Total Gyms, Active Clubs, Pending Queue, Suspended Clubs, Live Floor Athletes, Total Members, Total Staff, Active Subscriptions, MRR, ARR, Total SaaS Collected, Overdue Invoices, Upcoming Renewals, SLA Uptime, DB Health).
   - Monthly/Annual SaaS revenue trends, registration curve, plan distribution charts.
   - Quick action widgets: Pending registrations awaiting review, recent payments, urgent support tickets.
2. **Platform Analytics** (`/super-admin/analytics`):
   - Deep-dive time-series analytics (30d, 90d, 1y, Custom Range).
   - Tenant retention, churn rate, trial-to-paid conversion rates, kiosk utilization heatmaps.
3. **Recent Platform Activities** (`/super-admin/activities`):
   - Real-time event stream of cross-tenant actions, check-ins, registration submissions, and administrative events.

#### B. Business Management
4. **All Gyms & Studios** (`/super-admin/gyms`):
   - Enterprise data table with pagination, debounced search, filtering by status, plan, city, currency, date.
   - Columns: Gym ID, Facility Name, Slug, Custom Domain, Owner Name/Email, SaaS Tier, Athlete Count, Staff Count, Payment Status, Health, Actions.
   - Action menu: View Workspace, Edit Settings, Suspend, Reactivate, Rotate QR Token, 1-Click Impersonation.
5. **Pending Applications Queue** (`/super-admin/gyms/pending`):
   - Dedicated approval workstation. View registration form data, proposed pricing/rules.
   - 1-Click Approve (initiates turnkey provisioning transaction) or Reject (with formal reason and audit log).
6. **Gym Owners Directory** (`/super-admin/owners`):
   - Directory of all tenant owners, phone numbers, verified status, owned facilities, total athletes, and direct contact actions.
7. **Gym Administrators & Managers** (`/super-admin/administrators`):
   - Directory of operational gym managers across all facilities.
8. **Staff & Coaches Directory** (`/super-admin/staff`):
   - Central directory of floor staff, trainers, and coaches across all clubs with specialization, hourly rates, and hire dates.
9. **All Gym Members Directory** (`/super-admin/members`):
   - Global athlete directory across all tenants with search by name, email, phone, gym, barcode.
   - Respects sensitive health/measurement visibility controls.
10. **Global Membership Directory** (`/super-admin/memberships`):
    - Real-time directory of active, scheduled, expired, and frozen member passes across all facilities.
11. **Gym Package Oversight** (`/super-admin/packages`):
    - Central catalog of all membership packages created by tenant gyms with price, duration, active members, and category.
12. **Individual Gym Workspace (17-Tab Deep-Dive)** (`/super-admin/gyms/{gym}`):
    - Dedicated management hub for a single facility containing:
      1. *Overview* (Facility KPIs, health, quick links).
      2. *Business Profile* (Legal name, address, phone, contact email, hours).
      3. *Owner Details* (Owner account, reset password, change ownership transfer).
      4. *Administrators* (Assigned gym managers).
      5. *Staff & Coaches* (Trainers and payroll rates).
      6. *Members* (Enrolled athletes in this gym).
      7. *Memberships* (Active pass contracts).
      8. *Membership Packages* (Gym's package pricing).
      9. *Gym Payments* (Tenant athlete payments).
      10. *SaaS Subscription* (FitForge SaaS plan, billing cycle, renewal dates).
      11. *Gym Settings* (Down payment rules, kiosk timeout, turnstile intervals).
      12. *Branding* (Logo URL, brand hex colors, portal themes).
      13. *Domains* (Subdomain slug, custom domain mapping status, SSL).
      14. *Storage* (File attachments, asset sizes).
      15. *Activity Logs* (Audit trail scoped to this gym).
      16. *Support History* (Tickets filed by this gym).
      17. *Data Management* (Export data, archive facility, process deletion).

#### C. SaaS Management
13. **SaaS Dashboard** (`/super-admin/saas`):
    - MRR/ARR gauges, plan breakdown, trial conversion metrics, upcoming renewals.
14. **SaaS Plans** (`/super-admin/saas/plans`):
    - Create, edit, clone, archive SaaS tiers. Set monthly/quarterly/annual pricing, member limits, staff limits, feature flags.
15. **Subscription Management** (`/super-admin/saas/subscriptions`):
    - Master list of all active, trialing, past-due, and paused gym SaaS contracts. Action modal to upgrade, downgrade, pause, resume.
16. **Plan Assignments & Upgrades** (`/super-admin/saas/assignments`):
    - Direct workflow to transition gyms across tiers with proration calculations.
17. **Trial Management** (`/super-admin/saas/trials`):
    - Gyms currently on trial. One-click trial extension, grace period application.
18. **Coupons & Promotional Discounts** (`/super-admin/saas/discounts`):
    - Promo codes, percent/flat discounts, duration rules for SaaS onboarding.
19. **Custom Enterprise Plans** (`/super-admin/saas/enterprise`):
    - Bespoke multi-facility contracts, SLA guarantees, dedicated account overrides.
20. **Feature Entitlements Engine** (`/super-admin/saas/entitlements`):
    - Central matrix mapping plans to feature capabilities (Kiosk Scanner, AI Coach, Financial Shield, API access).

#### D. Finance Management (FitForge SaaS B2B)
21. **Financial Dashboard** (`/super-admin/finance`):
    - Total FitForge collected SaaS revenue, today's cashflow, pending receivables, overdue payments, refund volume.
22. **All SaaS Payments** (`/super-admin/finance/payments`):
    - Master ledger of payments received from gyms. Filter by date, payment method, status.
23. **Pending Payments & Verification** (`/super-admin/finance/pending`):
    - Queue of wire transfers, checks, or offline payments awaiting Super Admin verification and receipt issuance.
24. **Overdue Payments & Reminders** (`/super-admin/finance/overdue`):
    - Delinquent accounts, days overdue, automated reminder dispatch, grace period settings.
25. **Invoices & Receipts** (`/super-admin/finance/invoices`):
    - Generated B2B tax invoices with downloadable PDF copies and payment status.
26. **Manual Payment Recording Modal/Action**:
    - Select gym, select invoice, record amount, select payment method (Bank, UPI, Card, Cash), upload proof, verify and apply.
27. **Refund Management** (`/super-admin/finance/refunds`):
    - Review and process SaaS subscription refund adjustments with immutable audit records.
28. **Revenue & Tax Reports** (`/super-admin/finance/reports`):
    - Exportable monthly/quarterly revenue breakdown, GST/tax reconciliation reports.

#### E. Central Data Management
29. **Global Data Explorer** (`/super-admin/data/explorer`):
    - Universal cross-entity search bar (search by Gym Name, Member Name, Invoice No, Transaction ID, Barcode, Phone).
30. **Gym & Tenant Data Management** (`/super-admin/data/gyms`):
    - Batch data operations, metadata correction, data migration tools.
31. **Member Data Management** (`/super-admin/data/members`):
    - Duplicate detection, profile correction requests, verified member merge wizard.
32. **Staff Data Management** (`/super-admin/data/staff`):
    - Staff role auditing, inactive staff cleanup.
33. **Data Export Workstation** (`/super-admin/data/export`):
    - Structured CSV/JSON exports with date filters, gym selection, and GDPR/compliance controls.
34. **Archived Records & Restorations** (`/super-admin/data/archived`):
    - Restore soft-deleted or archived tenant entities.
35. **Data Retention & Deletion Requests** (`/super-admin/data/compliance`):
    - Right-to-be-forgotten requests, automated data retention schedule execution.

#### F. Platform Management
36. **Global Exercise Library** (`/super-admin/platform/exercises`):
    - Catalog of platform master exercises (`gym_id IS NULL`). Add, edit, categorize, attach demo media cues, instructions.
37. **AI & Coach Management** (`/super-admin/platform/ai`):
    - AI provider settings (Gemini, OpenAI), token usage monitoring by gym, cost analytics, rate limits.
38. **Feature Flags Engine** (`/super-admin/platform/feature-flags`):
    - Dynamic toggle of platform capabilities (`kiosk_webrtc_scanner`, `financial_shield`, `biometric_calculator`, `hevy_workout_engine`, `subdomain_enforcement`).
39. **Platform Announcements** (`/super-admin/platform/broadcasts`):
    - Create, schedule, and dismiss banner announcements across all gym portals with severity types.
40. **Notification Templates** (`/super-admin/platform/notifications`):
    - System-wide email and SMS templates for gym onboarding, invoices, payment receipts, password resets.
41. **Domain & SSL Management** (`/super-admin/platform/domains`):
    - Subdomain routing status and custom domain DNS validation tracker.
42. **Branding Management** (`/super-admin/platform/branding`):
    - Platform logo, default themes, white-label assets.
43. **Integrations & API Management** (`/super-admin/platform/integrations`):
    - Payment gateway webhooks (Stripe, Razorpay), turnstile hardware endpoints, API keys.

#### G. Customer Operations
44. **Support Ticket Directory** (`/super-admin/support`):
    - Tickets filed by gym owners. Filter by status, priority, category.
45. **Ticket Detail & Reply Thread** (`/super-admin/support/{ticket}`):
    - Full ticket history, customer replies, internal administrator notes, file attachments, status resolution.
46. **Customer Communication Center** (`/super-admin/support/communication`):
    - Direct messaging/email dispatch to gym owners.
47. **Support Analytics** (`/super-admin/support/analytics`):
    - Mean time to resolution, ticket volume trends by category.

#### H. Security & System
48. **Platform Administrators & RBAC** (`/super-admin/security/administrators`):
    - Manage Super Admin operators. Assign granular roles (Platform Owner, Finance Manager, Operations Manager, Auditor). Protected against deleting the last Root Owner.
49. **Roles & Granular Permissions** (`/super-admin/security/roles`):
    - Spatie permissions manager for global platform roles (`team_id IS NULL`).
50. **Login & Session History** (`/super-admin/security/logins`):
    - Audit log of platform administrator and gym owner login events, IP addresses, user agents, failed attempts.
51. **Global Immutable Audit Logs** (`/super-admin/security/audit-logs`):
    - Complete cross-tenant audit trail with actor, target entity, before/after JSON diffs, and CSV streaming export.
52. **System Health & Telemetry** (`/super-admin/security/health`):
    - Database connectivity, PostgreSQL connection pool, Redis cache status, queue worker latency, storage disk usage.
53. **Backup & Recovery Management** (`/super-admin/security/backups`):
    - Database backup scheduler, snapshot status, recovery verification.
54. **Platform Settings** (`/super-admin/security/settings`):
    - Global system configurations, maintenance mode toggles, session timeouts.

---

## 7. Secure Impersonation Architecture

The current impersonation relies on direct `Auth::login($owner)` which overwrites the active authentication context and loses administrative attribution. We will upgrade this to a **Cryptographic Dual-Context Session**:

```mermaid
sequenceDiagram
    autonumber
    actor SA as Super Admin
    participant SAC as SuperAdminController
    participant IS as ImpersonationService
    participant Auth as Laravel Auth
    participant Audit as AuditLog

    SA->>SAC: POST /api/super-admin/gyms/{gym}/impersonate (with reason)
    SAC->>IS: startSession(superAdmin, gym, reason)
    IS->>Auth: Store superadmin_id, gym_id, session_token, reason in Session
    IS->>Auth: Auth::login($gymOwner)
    IS->>Audit: Log 'superadmin.impersonate_start' with actor=superadmin, target=gym
    SAC-->>SA: Redirect to /dashboard with Impersonation Banner Active

    loop Actions while impersonating
        SA->>Auth: Perform action (e.g. create member)
        Auth->>Audit: Log action with actor=owner AND impersonated_by=superadmin
    end

    SA->>SAC: POST /api/super-admin/exit-impersonation
    SAC->>IS: terminateSession()
    IS->>Auth: Auth::login($superAdmin)
    IS->>Audit: Log 'superadmin.impersonate_end'
    SAC-->>SA: Redirect back to /super-admin/gyms
```

### Safety Guarantees:
- **Impersonation Banner**: Persistent, fixed-top amber alert indicating: *"Viewing as [Owner Name] for [Gym Name]. All actions are logged under Super Admin [Admin Name]."* Includes instant "Exit Impersonation" squircle button.
- **Audit Attribution**: Any `AuditLog` entry created during an impersonation session automatically stores `impersonated_by_id = session('impersonating_superadmin_id')`.
- **Time-Limited Session**: Impersonation session auto-expires after 60 minutes of inactivity.

---

## 8. Detailed API & Route Architecture

All Super Admin web and API routes will be consolidated under a dedicated, secured route group in `routes/web.php` (or loaded from `routes/super_admin.php`):

```php
Route::middleware(['auth', \App\Http\Middleware\EnsureSuperAdmin::class])
    ->prefix('super-admin')
    ->name('super-admin.')
    ->group(function () {
        // A. Overview
        Route::get('dashboard', [SuperAdmin\DashboardController::class, 'index'])->name('dashboard');
        Route::get('analytics', [SuperAdmin\DashboardController::class, 'analytics'])->name('analytics');
        Route::get('activities', [SuperAdmin\DashboardController::class, 'activities'])->name('activities');

        // B. Business Management
        Route::get('gyms', [SuperAdmin\GymController::class, 'index'])->name('gyms');
        Route::get('gyms/pending', [SuperAdmin\GymController::class, 'pending'])->name('gyms.pending');
        Route::get('gyms/{gym}', [SuperAdmin\GymController::class, 'show'])->name('gyms.show');
        Route::post('gyms', [SuperAdmin\GymController::class, 'store'])->name('gyms.store');
        Route::put('gyms/{gym}', [SuperAdmin\GymController::class, 'update'])->name('gyms.update');
        Route::post('gyms/{gym}/approve', [SuperAdmin\GymController::class, 'approve'])->name('gyms.approve');
        Route::post('gyms/{gym}/reject', [SuperAdmin\GymController::class, 'reject'])->name('gyms.reject');
        Route::post('gyms/{gym}/suspend', [SuperAdmin\GymController::class, 'suspend'])->name('gyms.suspend');
        Route::post('gyms/{gym}/reactivate', [SuperAdmin\GymController::class, 'reactivate'])->name('gyms.reactivate');
        Route::post('gyms/{gym}/regenerate-qr', [SuperAdmin\GymController::class, 'regenerateQr'])->name('gyms.regenerate-qr');
        Route::post('gyms/{gym}/impersonate', [SuperAdmin\GymController::class, 'impersonate'])->name('gyms.impersonate');
        Route::post('exit-impersonation', [SuperAdmin\GymController::class, 'exitImpersonation'])->name('exit-impersonation');

        Route::get('owners', [SuperAdmin\GymController::class, 'owners'])->name('owners');
        Route::get('administrators', [SuperAdmin\GymController::class, 'administrators'])->name('administrators');
        Route::get('staff', [SuperAdmin\StaffController::class, 'index'])->name('staff');
        Route::get('members', [SuperAdmin\MemberController::class, 'index'])->name('members');
        Route::get('members/{user}', [SuperAdmin\MemberController::class, 'show'])->name('members.show');
        Route::put('members/{user}', [SuperAdmin\MemberController::class, 'update'])->name('members.update');
        Route::get('memberships', [SuperAdmin\MemberController::class, 'memberships'])->name('memberships');
        Route::get('packages', [SuperAdmin\PackageController::class, 'index'])->name('packages');

        // C. SaaS Management
        Route::get('saas', [SuperAdmin\SaasSubscriptionController::class, 'dashboard'])->name('saas.dashboard');
        Route::get('saas/plans', [SuperAdmin\SaasPlanController::class, 'index'])->name('saas.plans');
        Route::post('saas/plans', [SuperAdmin\SaasPlanController::class, 'store'])->name('saas.plans.store');
        Route::put('saas/plans/{plan}', [SuperAdmin\SaasPlanController::class, 'update'])->name('saas.plans.update');
        Route::get('saas/subscriptions', [SuperAdmin\SaasSubscriptionController::class, 'index'])->name('saas.subscriptions');
        Route::post('saas/subscriptions/{gym}/assign', [SuperAdmin\SaasSubscriptionController::class, 'assign'])->name('saas.subscriptions.assign');
        Route::post('saas/subscriptions/{gym}/extend-trial', [SuperAdmin\SaasSubscriptionController::class, 'extendTrial'])->name('saas.subscriptions.extend-trial');
        Route::get('saas/entitlements', [SuperAdmin\SaasPlanController::class, 'entitlements'])->name('saas.entitlements');

        // D. Finance Management
        Route::get('finance', [SuperAdmin\SaasBillingController::class, 'dashboard'])->name('finance.dashboard');
        Route::get('finance/payments', [SuperAdmin\SaasBillingController::class, 'payments'])->name('finance.payments');
        Route::post('finance/payments', [SuperAdmin\SaasBillingController::class, 'recordPayment'])->name('finance.payments.store');
        Route::post('finance/payments/{payment}/verify', [SuperAdmin\SaasBillingController::class, 'verifyPayment'])->name('finance.payments.verify');
        Route::get('finance/invoices', [SuperAdmin\SaasBillingController::class, 'invoices'])->name('finance.invoices');
        Route::get('finance/invoices/{invoice}/download', [SuperAdmin\SaasBillingController::class, 'downloadInvoice'])->name('finance.invoices.download');
        Route::get('finance/overdue', [SuperAdmin\SaasBillingController::class, 'overdue'])->name('finance.overdue');
        Route::get('finance/refunds', [SuperAdmin\SaasBillingController::class, 'refunds'])->name('finance.refunds');
        Route::get('finance/reports', [SuperAdmin\SaasBillingController::class, 'reports'])->name('finance.reports');

        // E. Central Data Management
        Route::get('data/explorer', [SuperAdmin\DataExplorerController::class, 'index'])->name('data.explorer');
        Route::get('data/export', [SuperAdmin\DataExplorerController::class, 'exportView'])->name('data.export');
        Route::get('data/export/gyms-csv', [SuperAdmin\DataExplorerController::class, 'exportGymsCsv'])->name('data.export.gyms');
        Route::get('data/export/audit-logs-csv', [SuperAdmin\DataExplorerController::class, 'exportAuditLogsCsv'])->name('data.export.audit-logs');

        // F. Platform Management
        Route::get('platform/exercises', [SuperAdmin\ExerciseController::class, 'index'])->name('platform.exercises');
        Route::post('platform/exercises', [SuperAdmin\ExerciseController::class, 'store'])->name('platform.exercises.store');
        Route::put('platform/exercises/{exercise}', [SuperAdmin\ExerciseController::class, 'update'])->name('platform.exercises.update');
        Route::delete('platform/exercises/{exercise}', [SuperAdmin\ExerciseController::class, 'destroy'])->name('platform.exercises.destroy');
        Route::get('platform/feature-flags', [SuperAdmin\PlatformSettingController::class, 'featureFlags'])->name('platform.feature-flags');
        Route::post('platform/feature-flags', [SuperAdmin\PlatformSettingController::class, 'updateFeatureFlags'])->name('platform.feature-flags.update');
        Route::get('platform/broadcasts', [SuperAdmin\PlatformSettingController::class, 'broadcasts'])->name('platform.broadcasts');
        Route::post('platform/broadcasts', [SuperAdmin\PlatformSettingController::class, 'updateBroadcast'])->name('platform.broadcasts.update');

        // G. Customer Operations
        Route::get('support', [SuperAdmin\SupportTicketController::class, 'index'])->name('support.index');
        Route::get('support/{ticket}', [SuperAdmin\SupportTicketController::class, 'show'])->name('support.show');
        Route::post('support/{ticket}/reply', [SuperAdmin\SupportTicketController::class, 'reply'])->name('support.reply');
        Route::put('support/{ticket}/status', [SuperAdmin\SupportTicketController::class, 'updateStatus'])->name('support.status');

        // H. Security & System
        Route::get('security/administrators', [SuperAdmin\SecurityAuditController::class, 'administrators'])->name('security.administrators');
        Route::get('security/audit-logs', [SuperAdmin\SecurityAuditController::class, 'auditLogs'])->name('security.audit-logs');
        Route::get('security/health', [SuperAdmin\SecurityAuditController::class, 'health'])->name('security.health');
    });
```

---

## 9. Phased Execution Roadmap

Execution will proceed in strict order across 9 structured phases upon your approval:

### Phase 1 — Security & Core Foundation
- Eliminate email-based Super Admin heuristic in `User.php`.
- Remove backdoor passwords from `AppServiceProvider.php`.
- Build `EnsureSuperAdmin.php` middleware and register middleware alias.
- Implement additive database migrations: `saas_plans`, `saas_subscriptions`, `saas_invoices`, `saas_payments`, `support_tickets`, and `audit_logs` columns.
- Build dedicated `SuperAdminLayout` in React with independent sidebar, header, breadcrumbs, search, and appearance toggle.

### Phase 2 — Platform Dashboard & Analytics
- Build `SuperAdmin\DashboardController` querying real database counts (no mock values).
- Create `/super-admin/dashboard` page with 15 KPI widgets, revenue trends, and registration curves.
- Build `/super-admin/analytics` and `/super-admin/activities`.

### Phase 3 — Gym & Tenant Governance
- Build `SuperAdmin\GymController` with debounced search, filtering, and pagination.
- Create `/super-admin/gyms` directory and `/super-admin/gyms/pending` queue.
- Build 17-tab Individual Gym Workspace `/super-admin/gyms/{gym}`.
- Wire up approval, rejection, suspension, reactivation, QR regeneration, and cryptographic impersonation with session retention.

### Phase 4 — SaaS Business & Subscription Engine
- Build `SuperAdmin\SaasPlanController` and `SuperAdmin\SaasSubscriptionController`.
- Create `/super-admin/saas/plans` and `/super-admin/saas/subscriptions`.
- Seed standard plans (Starter, Pro, Enterprise) into `saas_plans` and backfill active gyms into `saas_subscriptions`.
- Implement centralized `SaasEntitlementService`.

### Phase 5 — SaaS Finance & Receivables
- Build `SuperAdmin\SaasBillingController`.
- Create `/super-admin/finance/dashboard`, `/super-admin/finance/payments`, and `/super-admin/finance/invoices`.
- Build manual payment recording modal with verification and receipt generation.
- Implement overdue invoice tracking, reminders, and refund adjustments.

### Phase 6 — Central Data Management & Directory
- Build `SuperAdmin\MemberController`, `StaffController`, and `DataExplorerController`.
- Create `/super-admin/members`, `/super-admin/staff`, and `/super-admin/packages`.
- Build `/super-admin/data/explorer` universal search and CSV/JSON export workstations.

### Phase 7 — Platform Services & Customer Operations
- Rebuild `/super-admin/platform/exercises` with category filters and instruction cues.
- Build `/super-admin/platform/feature-flags` and `/super-admin/platform/broadcasts`.
- Build `/super-admin/support` and `/super-admin/support/{ticket}` support ticket desk.

### Phase 8 — Security, Health & System Telemetry
- Build `/super-admin/security/administrators` and `/super-admin/security/audit-logs`.
- Build `/super-admin/security/health` checking database, cache, storage, and queues.

### Phase 9 — Quality Assurance & Verification
- Execute complete automated test suite (Pest PHP).
- Verify zero regression across all 181 existing tests.
- Add comprehensive new tests for Super Admin authentication, tenant governance, SaaS billing, impersonation attribution, and data security.
- Produce final deliverables: `FITFORGE_SUPER_ADMIN_ARCHITECTURE.md`, `FITFORGE_SUPER_ADMIN_FEATURE_MATRIX.md`, `FITFORGE_SUPER_ADMIN_PERMISSION_MATRIX.md`, `FITFORGE_SUPER_ADMIN_DATABASE_DESIGN.md`, `FITFORGE_SUPER_ADMIN_SECURITY_REPORT.md`, `FITFORGE_SUPER_ADMIN_TEST_REPORT.md`, and `FITFORGE_SUPER_ADMIN_IMPLEMENTATION_REPORT.md`.

---

## 10. Rollback & Disaster Recovery Strategy

1. **Additive Migrations**: No existing tables (`gyms`, `users`, `bookings`, `payments`, `packages`, `attendances`) will be dropped, renamed, or modified destructively. All new tables (`saas_*`, `support_*`) are purely additive.
2. **Backward-Compatible Accessors**: Existing `settings['plan']` references in `Gym.php` will be kept as legacy accessors falling back to `saasSubscription->plan->code`, ensuring existing code continues to work without disruption.
3. **Database Backups**: Before running any migration, an automated database dump will be created in `storage/app/backups/`.
4. **Git Version Isolation**: All phase changes will be validated against the existing test suite (`php artisan test`) at every step. If any existing test fails, changes will be paused and resolved before proceeding.

---

## 11. Approval Request

> [!IMPORTANT]
> **READ-ONLY INSPECTION GATE**: In strict adherence to your instructions, no source files, database records, migrations, configurations, or application data have been altered.
>
> Please review this implementation plan and reply with **"Approved"** or provide any adjustments. Upon your explicit approval, I will immediately begin executing **Phase 1 (Security & Core Foundation)**.
