# FitForge — Super Admin Owner Control Center: Comprehensive System Audit
**Document ID:** `FITFORGE-SUPER-ADMIN-CONTROL-CENTER-AUDIT`  
**Classification:** Enterprise SaaS Architecture & Security Audit  
**Author:** Principal SaaS Product Architect & Security Specialist  
**Date:** November 30, 2026  
**Status:** Stage 1 Read-Only Audit (Implementation strictly on hold pending review)  

---

## Executive Summary

FitForge is an Enterprise Multi-Tenant Gym Management Software-as-a-Service (B2B SaaS) platform. In this architecture, the **Super Admin represents the owner, executive operator, and platform administrator of FitForge itself**. The Super Admin console is designed to oversee customer gym organizations, govern tenant data inventories, manage commercial SaaS subscription tiers, process platform revenues, maintain a centralized master exercise library, and enforce platform security.

However, an exhaustive audit of the existing codebase reveals a **critical conceptual and architectural misalignment**:
> **Core Finding:** The current Super Admin console frequently operates as an all-powerful global gym manager and trainer rather than a SaaS platform operator. It provides direct screens, endpoints, and search tools that expose individual gym members' private fitness profiles, emergency contact details, attendance check-in timestamps, and membership pass ledgers.

This audit establishes the baseline facts across all 80+ existing routes, 15 backend controllers, 49 frontend components, database schemas, and automated test suites, identifying exact compliance gaps, security vulnerabilities, redundant code, and the required architectural remediation.

---

## 1. Existing Functionality Audit (Ground-Truth Inventory)

### 1.1. Route & Controller Architecture
The existing Super Admin routes are registered in `routes/web.php` under the route group prefix `super-admin` with middleware `['auth', 'super_admin']`. The backend controllers reside in `app/Http/Controllers/SuperAdmin/`:

| Controller | Primary Responsibilities | Existing Route Count | Current Health & Assessment |
| :--- | :--- | :---: | :--- |
| `DashboardController` | Platform KPIs, activity streams, telemetry | 4 routes | Functional, but displays gym-level floor attendance (`liveAthletesOnFloor`) instead of pure SaaS business KPIs. |
| `GymController` | Tenant directory, detail view, approval/rejection, suspend/reactivate, QR rotation, impersonation | 14 routes | Rich feature set; contains a 15-tab detail workspace, but Tab 6 queries individual athlete records and Tab 7 displays tenant gym packages. |
| `MemberController` | Cross-facility athlete directory, detailed athlete view, cross-facility membership ledger | 4 routes | **CRITICAL VIOLATION**: Exposes individual athlete fitness goals, emergency contacts, check-in histories, and payment dues. |
| `StaffController` | Cross-facility employee directory and role management | 2 routes | Functional directory of gym managers and trainers; lacks aggregated workforce metrics. |
| `PackageController` | Gym membership package catalog management | 2 routes | **MISALIGNED**: Treats tenant packages (B2C gym offerings) as platform-level admin items. |
| `ExerciseController` | Master platform exercise catalog | 4 routes | Functional CRUD with `gym_id = null`, but buried under `/super-admin/platform/exercises` rather than a top-level library. |
| `SaasPlanController` | SaaS pricing plan CRUD (`saas_plans`) | 3 routes | Clean implementation; supports monthly/quarterly/annual pricing, trial days, feature JSON, and limits. |
| `SaasSubscriptionController`| Gym tenant subscription contracts (`saas_subscriptions`) | 3 routes | Clean assignment engine; supports trial extension, plan reassignment, and status tracking. |
| `SaasBillingController` | B2B SaaS invoices, payment recording, and collections | 10 routes | Solid foundation; operates strictly on `saas_invoices` and `saas_payments`. Preserves Option A financial isolation. |
| `DataExplorerController` | Universal search, CSV exports, retention, and archives | 6 routes | **VIOLATION**: Search leaks member names and emails across all gyms. CSV exports for gyms and audit logs work well. |
| `SecurityAuditController` | Audit logs, platform admins, MFA/roles, system health | 9 routes | Well-structured; logs security events through `PlatformAuditService`. |
| `PlatformSettingController`| Branding, custom domains, AI config, feature flags, announcements | 11 routes | Functional; manages platform-wide key-value settings and cached feature flags. |
| `SupportTicketController` | Customer support ticket triage and thread responses | 5 routes | Scoped to gym tenants and platform support staff. |

### 1.2. Frontend Component & Layout Architecture
The Super Admin frontend components are organized under `resources/js/layouts/super-admin/` and `resources/js/pages/super-admin/`:
- **Shell Layout:** `super-admin-layout.tsx`, `super-admin-header.tsx`, `super-admin-sidebar.tsx`.
- **Theme Support:** Supports dark mode and light mode, but contains remnants of legacy amber/gold styling (`variant="gold"`, `text-brand-gold`, `border-amber-400`) instead of the approved FitForge Racing Red (`#F01824`, `brand-red`) Stage 2 visual system.
- **Sidebar Structure:** Contains 4 groups with 14 items, but lacks dedicated top-level destinations for *Exercise Library*, *Data Management*, *Finance & Revenue*, and *Customers & Support*.
- **Page Inventory:** 49 individual React/Inertia page files exist in `resources/js/pages/super-admin/`. While visually complete, many pages duplicate functionality across `data/`, `platform/`, and `security/`.

### 1.3. Automated Test Coverage Baseline
The existing test suite provides comprehensive regression coverage for legacy and current Super Admin functionality:
- `tests/Feature/UnifiedDashboardStage8SuperAdminParityTest.php` (10 / 10 assertions passing).
- `tests/Feature/SuperAdminAndAccountSettingsTest.php` (11 / 11 assertions passing).
- `tests/Feature/SuperAdminSupportSessionTest.php` (12 / 12 assertions passing).
- `tests/Feature/GymRegistrationAndSuperAdminTest.php` (8 / 8 assertions passing).
- **Global Test Baseline:** 855 / 855 tests passing across the entire repository (4,741 assertions).

---

## 2. Critical Data Access Violations & Security Risks

The primary objective of the Super Admin redesign is enforcing strict data access boundaries: **Super Admin must manage gyms as business accounts, not spy on individual gym members.**

### 2.1. Identified Data Leakage Points in Current Codebase

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        CRITICAL DATA LEAKAGE AUDIT (GROUND TRUTH)                      │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│   1. App\Http\Controllers\SuperAdmin\MemberController::show                            │
│      • Exposes: emergency_contact_name, emergency_contact_phone, fitness_goals         │
│      • Exposes: User attendances (check_in_time, check_out_time, method)               │
│      • Exposes: Bookings (total_amount, balance_due, package_name)                     │
│      • RISK: Extreme violation of athlete privacy and medical/fitness confidentiality. │
│                                                                                        │
│   2. App\Http\Controllers\SuperAdmin\MemberController::index                           │
│      • Exposes: PII (name, email, phone) of individual gym members across all gyms     │
│      • RISK: Super Admin can harvest athlete contact information without consent.      │
│                                                                                        │
│   3. App\Http\Controllers\SuperAdmin\MemberController::memberships                     │
│      • Exposes: Individual member booking IDs, user names, payment balances            │
│      • RISK: Confuses gym-level pass sales with platform SaaS revenue.                  │
│                                                                                        │
│   4. App\Http\Controllers\SuperAdmin\DataExplorerController::index                     │
│      • Code: User::where('role', 'member')->where('name', 'like', "%{$term}%")         │
│      • RISK: Global search exposes private athlete records across all facilities.      │
│                                                                                        │
│   5. App\Http\Controllers\SuperAdmin\GymController::show (Tab 6: Members)              │
│      • Code: Queries individual User records for gym_id and serializes to Inertia      │
│      • RISK: Exposes member roster inside gym administration view.                     │
│                                                                                        │
│   6. App\Http\Controllers\SuperAdmin\DashboardController::index                        │
│      • Code: Attendance::withoutTenant()->where('status', 'active_on_floor')->count()  │
│      • RISK: Mixes operational gym check-ins into SaaS platform executive overview.    │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 2.2. The Strict Super Admin Data Boundary
To achieve compliance with the mandate:
1. **Permitted Information:** Gym organization profile, owner account contact, aggregate member counts (total, active, inactive, pending, archived), registration growth velocity, data storage consumption, and SaaS billing history.
2. **Strictly Prohibited Information:** Member fitness profiles, medical information, biometrics (weight, body fat %, measurements, BMI, BMR/TDEE), workout logs, workout routines, exercise performance history, personal coaching notes, attendance logs, member payment receipts, emergency contacts, and private communications.
3. **Backend Enforcement:** Server-side read models must filter responses. Negative authorization tests must be written to assert HTTP 403 on any attempt to query athlete-level operational data from Super Admin endpoints.

---

## 3. Redundant, Missing & Misaligned Functionality

### 3.1. Redundant Functionality (To Be Retired or Replaced)
1. **`super-admin/members/` (Direct Member Viewer):** The three pages (`index.tsx`, `show.tsx`, `memberships.tsx`) treat the platform owner as a gym front-desk clerk. These must be replaced with the aggregate **Tenant Data Inventory** under `/super-admin/data`.
2. **`super-admin/packages/` (Tenant Package Editor):** Editing gym membership packages (e.g., "Monthly Bronze", "Annual VIP") belongs strictly to the Gym Owner/Manager in their own workspace. Super Admin should only manage **FitForge SaaS Plans** (`saas_plans`).
3. **Parallel Gym Routes:** Historical migrations left both `/super-admin/gyms` and `/super-admin/data/gyms`. While route aliases maintain backward compatibility, the canonical destination must remain `/super-admin/gyms`.
4. **Duplicate Search in Data Explorer:** `DataExplorerController::index` searches gyms, members, staff, packages, and invoices in one messy query. This must be refactored into a structured **Tenant Data Governance Hub**.

### 3.2. Missing Functionality (To Be Implemented)
1. **Gym Applications Lifecycle Management (`/super-admin/applications`):**
   - Current state: Pending gyms are simply filtered by `status = 'pending'` on the `gyms` table.
   - Missing: Formal multi-state application pipeline (Draft, Submitted, Under Review, Awaiting Payment, Payment Submitted, Payment Verification, Approved, Rejected, Cancelled).
   - Missing: Independent payment verification workflow for manual bank transfer/UPI receipts.
   - Missing: Quoted pricing snapshot (locking in public plan prices at submission time).
2. **Top-Level Central Exercise Library (`/super-admin/exercises`):**
   - Current state: Buried as a sub-item under platform settings (`/super-admin/platform/exercises`).
   - Missing: Library overview dashboard with muscle group/equipment taxonomy breakdowns, difficulty classification, movement pattern tags, demonstration media, and search/filter indexing.
3. **Tenant Data Governance Hub (`/super-admin/data`):**
   - Missing: Tenant storage consumption monitoring, retention policy schedules, and GDPR deletion review impact assessments.
4. **SaaS Revenue & Cohort Analytics:**
   - Missing: Visual subscription churn tracking, plan distribution charts, and trial-to-paid conversion rate metrics.

---

## 4. Current Exercise Library Status & Schema Assessment

### 4.1. Current Database Schema (`exercises` Table)
```sql
CREATE TABLE `exercises` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `gym_id` bigint unsigned DEFAULT NULL,          -- NULL = Master Global Platform Library
  `name` varchar(150) NOT NULL,
  `category` varchar(100) DEFAULT NULL,
  `muscle_group` varchar(100) NOT NULL,
  `equipment` varchar(100) DEFAULT NULL,
  `instructions` text,
  `video_url` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `exercises_gym_id_index` (`gym_id`)
);
```

### 4.2. Schema Assessment & Required Additive Evolution
The existing `exercises` table successfully supports the distinction between global exercises (`gym_id IS NULL`) and tenant-custom exercises (`gym_id IS NOT NULL`). Over 430 master exercises are seeded via `MasterExerciseCatalogSeeder.php`.

To support the full specification without breaking existing foreign key constraints in `workout_exercises`:
- **Additive Fields Needed:**
  - `slug` (`varchar(180) UNIQUE NULLABLE`)
  - `difficulty_level` (`enum('beginner','intermediate','advanced','elite') DEFAULT 'intermediate'`)
  - `movement_pattern` (`varchar(80) NULLABLE` — e.g., Squat, Hinge, Push, Pull, Lunge, Carry)
  - `secondary_muscles` (`json NULLABLE` — array of secondary muscle strings)
  - `thumbnail_url` (`varchar(500) NULLABLE`)
  - `safety_notes` (`text NULLABLE`)
  - `is_published` (`boolean DEFAULT TRUE`)
  - `status` (`enum('published','draft','archived') DEFAULT 'published'`)
- **Foreign Key Invariant:** All existing athlete workout logs reference `exercise_id` through `workout_exercises`. **Under no circumstances may exercises be hard-deleted if they are linked to workout records.** Archiving an exercise (`status = 'archived'`) preserves all historical workout splits while hiding it from future routine pickers.

---

## 5. Public Gym Registration & Activation Workflow Audit

### 5.1. Current Registration Flow (`GymRegistrationController.php`)
1. Public form at `/register-gym` collects gym name, slug, phone, email, currency, owner credentials, and deposit policy.
2. Creates `User` with `role = 'owner'` and `approval_status = 'pending'`.
3. Creates `Gym` with `status = 'pending'`.
4. Creates `gym_user` pivot record with `status = 'pending'`.
5. Redirects to `/register-gym/success?slug={slug}`.

### 5.2. Missing Commercial Connective Tissue
- **No Plan Selection During Registration:** Applicants are not prompted to select a SaaS plan tier (Starter, Pro, Enterprise) or billing cycle (Monthly vs Annual).
- **No Payment Gateway Order Generation:** There is no Razorpay order creation or manual UPI/bank transfer upload flow prior to application submission.
- **No Locked Price Quoting:** If plan pricing changes on the platform, previously submitted applications have no stored price snapshot.
- **No Transactional Entitlement Grant:** When Super Admin approves a gym in `GymController::approve`, it assigns a subscription but does not create an invoice, record the payment transaction, or calculate feature entitlement limits.

---

## 6. Required Backend Architecture Changes

```mermaid
flowchart TD
    subgraph SuperAdminBoundary["Super Admin Authorization & Read Boundary"]
        SAC["Super Admin Controllers"] --> SAS["SuperAdminReadService"]
        SAS --> |Aggregate Metrics Only| DB[(MySQL Database)]
        SAS -.-> |STRICTLY BLOCKED| PrivData["Member Fitness, Medical & Biometrics"]
    end

    subgraph DomainServices["Dedicated Platform Domain Services"]
        AppFlow["GymApplicationService\n(Multi-State Registration & Review)"]
        Activation["GymActivationService\n(13-Step Transactional Onboarding)"]
        ExerciseLib["CentralExerciseCatalogService\n(Taxonomy, Media, Entitlements)"]
        DataGov["TenantDataGovernanceService\n(Inventory, Storage, Retention, GDPR)"]
    end

    SAC --> AppFlow
    SAC --> Activation
    SAC --> ExerciseLib
    SAC --> DataGov
```

1. **`SuperAdminReadService`:** A central read-model service that enforces data minimization. It computes tenant member counts (`COUNT(*) WHERE gym_id = ?`) without ever returning individual `User` or `MemberProfile` records to Super Admin page props.
2. **`GymApplicationService`:** Manages the full state machine for prospective gym applications (Draft, Submitted, Under Review, Awaiting Payment, Payment Verification, Approved, Rejected).
3. **`GymActivationService`:** Executes the 13-step atomic transactional onboarding workflow upon approval (Tenant activation, owner approval, subscription provisioning, invoice generation, payment linking, Spatie RBAC setup, and audit logging).
4. **`CentralExerciseCatalogService`:** Manages master exercise definitions, taxonomy classification (14 muscle groups, 11 equipment types), and search indexing.
5. **`TenantDataGovernanceService`:** Computes per-tenant data volume, record inventory summaries, retention schedules, and sanitized CSV exports.

---

## 7. Required Frontend Architecture Changes

### 7.1. New 12-Section Navigation Taxonomy
The sidebar in `resources/js/layouts/super-admin/super-admin-sidebar.tsx` must be refactored into 12 clear, organized, un-nested operational destinations:

1. **Overview** (`/super-admin/dashboard`) — Executive SaaS KPIs (MRR, ARR, active gyms, churn, revenue trends).
2. **Gym Management** (`/super-admin/gyms`) — Centralized tenant directory with status filters; includes sub-navigation for *Gym Applications* (`/super-admin/applications`) and *Gym Owners* (`/super-admin/owners`).
3. **Data Management** (`/super-admin/data`) — Tenant data inventory, storage usage, retention, and GDPR governance.
4. **Exercise Library** (`/super-admin/exercises`) — Central global exercise catalog, taxonomy, and media manager.
5. **SaaS Plans** (`/super-admin/saas/plans`) — Plan definitions, pricing tiers, limits, and feature entitlements.
6. **Subscriptions** (`/super-admin/saas/subscriptions`) — Active subscription contracts, renewals, trial extensions.
7. **Finance & Revenue** (`/super-admin/finance`) — FitForge platform B2B financial overview, invoices, and payments.
8. **Customers & Support** (`/super-admin/customer/tickets`) — Customer support desk, ticket assignment, and resolutions.
9. **Product Analytics** (`/super-admin/analytics`) — Gym registration velocity, plan distribution, platform usage trends.
10. **Platform Administrators** (`/super-admin/security/administrators`) — Super Admin accounts, administrative roles, and MFA.
11. **Security & Audit** (`/super-admin/security/audit-logs`) — Platform-wide immutable audit trail and security telemetry.
12. **Platform Settings** (`/super-admin/security/settings`) — Global platform configuration, feature flags, branding, and domains.

### 7.2. Modernized 13-Tab Individual Gym Detail Workspace
In `resources/js/pages/super-admin/gyms/show.tsx`, replace the current 15 tabs with the approved 13-tab architecture:
1. `overview` — Facility high-level summary, status badges, quick actions.
2. `profile` — Organization contact details, address, currency, operational hours.
3. `owner` — Verified owner account credentials and administrative contacts.
4. `staff` — Aggregated staff headcount, roles, and coaching coverage.
5. `members` — **Restricted Member Inventory** (Aggregate counts, active/inactive split, growth charts; ZERO personal or fitness data).
6. `subscription` — Active SaaS plan, billing cycle, renewal date, upgrade controls.
7. `invoices` — FitForge platform B2B invoices issued to this facility.
8. `payments` — SaaS payment transaction ledger and payment proofs.
9. `entitlements` — Enabled feature flags, add-ons, and plan overrides.
10. `storage` — Storage consumption (images, media, records) and quota limit.
11. `branding` — Custom subdomain, apex domain SSL status, logo, brand colors.
12. `activity` — Audited platform actions and administrative change history.
13. `data` — Tenant data governance, retention policy, and export requests.

---

## 8. Database Impact & Migration Strategy

All required database evolutions are **strictly additive and non-destructive**:
1. **`gym_applications` Table:**
   - Dedicated table to decouple application lifecycle from active tenant records:
   - Columns: `id`, `uuid`, `gym_name`, `slug`, `business_type`, `owner_name`, `owner_email`, `owner_phone`, `address`, `city`, `state`, `postal_code`, `saas_plan_id`, `billing_cycle`, `quoted_price`, `currency`, `application_status`, `payment_status`, `payment_method`, `transaction_reference`, `proof_url`, `admin_notes`, `rejection_reason`, `approved_at`, `created_at`, `updated_at`.
2. **`exercises` Table Evolution:**
   - Add nullable fields: `slug`, `difficulty_level`, `movement_pattern`, `secondary_muscles`, `thumbnail_url`, `safety_notes`, `is_published`, `status`.
3. **Zero Data Loss Guarantee:**
   - No existing tables, columns, or foreign keys will be dropped.
   - All existing 10 Super Admin parity endpoints and support session security tests will remain fully functional.

---

## 9. Recommended Implementation Sequence

```mermaid
flowchart LR
    S1["Phase 1\nSecurity & Boundary Enforcement\n(Retire Member Leaks & Data Minimization)"] --> S2["Phase 2\nNavigation & Shell Alignment\n(12-Section Sidebar & Stage 2 Tokens)"]
    S2 --> S3["Phase 3\nGym Workspace & Applications\n(13-Tab Detail View & Applications Queue)"]
    S3 --> S4["Phase 4\nCentral Exercise Library\n(Top-Level Catalog & Taxonomy)"]
    S4 --> S5["Phase 5\nData Management & Finance Polish\n(Tenant Inventory & SaaS Revenue)"]
    S5 --> S6["Phase 6\nVerification & Security Testing\n(Negative Authorization Tests & 100% Green)"]
```

1. **Step 1: Security & Boundary Enforcement**
   - Refactor `SuperAdmin\MemberController` and `DataExplorerController` to remove athlete fitness/PII leakage.
   - Implement `SuperAdminReadService` for aggregate tenant inventories.
   - Add automated negative authorization feature tests.
2. **Step 2: Super Admin Shell & Navigation Rebuild**
   - Update `super-admin-sidebar.tsx` to the 12 clean top-level operational sections.
   - Migrate all lingering amber/gold tokens to Stage 2 Racing Red (`#F01824`).
3. **Step 3: Gym Applications & 13-Tab Detail Workspace**
   - Build `/super-admin/applications` for multi-state application review and payment verification.
   - Refactor `super-admin/gyms/show.tsx` to the 13 authorized tabs.
4. **Step 4: Central Exercise Library Rebuild**
   - Mount `/super-admin/exercises` as a top-level section.
   - Add Exercise Library Dashboard, taxonomy filters, and media demonstration previews.
5. **Step 5: Tenant Data Management & Platform Finance**
   - Build `/super-admin/data` for tenant storage monitoring and data governance.
   - Polish `/super-admin/finance` for B2B SaaS MRR/ARR analytics.
6. **Step 6: Comprehensive Regression & Security Verification**
   - Run the complete 855+ test suite and verify 0 regressions.
   - Execute production frontend build (`npm run build`).

---

## 10. Audit Conclusion & Gate Sign-Off

The existing FitForge Super Admin foundation is exceptionally strong: the database models for multi-tenancy, SaaS billing, support sessions, and audit logging are already established. However, the application requires an architectural boundary overhaul to permanently eliminate member fitness/PII data leakage and elevate the console into an enterprise SaaS Owner Control Center.

**Status:** Stage 1 Audit Complete. All code changes remain strictly on hold. Proceeding to Stage 2 (Architecture & Page Blueprint).
