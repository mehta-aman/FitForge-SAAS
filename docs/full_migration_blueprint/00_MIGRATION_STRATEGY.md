# FITFORGE SAAS MASTER MIGRATION STRATEGY & ARCHITECTURAL FOUNDATIONS
## Modernizing Procedural Legacy Gym Management & Fitness Tracking into an Enterprise Multi-Tenant SaaS Platform

- **Document ID:** `FITFORGE-BLUEPRINT-00`
- **Specification Status:** STRICTLY READ-ONLY ASSESSMENT & CONVERSION BLUEPRINT
- **Target Platform:** Laravel 12 / 13 Modular Monolith + React 19 (Inertia.js / TypeScript / Tailwind CSS)
- **Primary Source A:** `~/Downloads/GYM-Management-System-using-PHP/gym` (Procedural PHP 8.4, MySQL `gymdb`, 26 tables)
- **Primary Source B:** `~/Desktop/web_d/fitforge` (Laravel 12 Fitness Tracker, MySQL `fitforlife`, 16 tables)
- **Target Working Directory:** `~/Desktop/FitForge` (MySQL `fitforge_dev`, 32 tables)
- **Accepted Foundation Commit:** `189a181` (Phase 4 Core Gym & Membership Lifecycle Engine — Independently Audited and Accepted)
- **Execution Policy:** Zero Functional Loss — Zero Historical Record Loss — Option A Financial Shield Invariant

---

## 1. Executive Mission & Strategic Principles

### 1.1 The Core Mission
The objective of this migration programme is to achieve the **complete, flawless conversion of two separate legacy applications** into a single, cohesive, enterprise-grade Multi-Tenant B2B SaaS platform known as **FitForge SaaS**:
1. **Source Codebase A (`GYM-Management-System-using-PHP`)**: A full operational gym management system featuring public package showcases, member registration, booking history, payment collections, attendance check-in stations, printable vector QR posters, biometric measurements, workout split presets, 300+ exercise catalog, community lost & found, 4-tier staff hierarchy, and dynamic RBAC with per-user permission overrides.
2. **Source Codebase B (`web_d/fitforge`)**: A specialized personal fitness tracking system featuring day-specific workout planning, exercise builders with video and equipment attributes, detailed biometric condition logs, goal setting, habit streaks, reminders, and daily fitness tasks.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 THE CONVERGENCE MODEL                                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│   SOURCE A: Gym Management System            SOURCE B: Fitness Tracking System         │
│   (PHP 8.4 Procedural, MySQL gymdb)          (Laravel 12, MySQL fitforlife)            │
│   - Memberships, Passes & Renewals           - Workouts, Exercises & Sets              │
│   - Cashflow, Deposits & Refunds             - Body Condition, Trends & History        │
│   - Attendance QR & Vector Posters           - Goals, Streaks, Reminders & Tasks       │
│   - Lost & Found Incident Desk               - Unit Preferences (Metric / Imperial)    │
│   - Staff Hierarchy & RBAC Overrides         - Workout Logs & RPE Tracking             │
│                           │                                  │                         │
│                           └─────────────────┬────────────────┘                         │
│                                             │                                          │
│                                             ▼                                          │
│                           FITFORGE MULTI-TENANT SAAS MONOLITH                          │
│                           (Laravel 12/13 + React 19 Inertia SPA)                       │
│                           - Commercial Platform Homepage (fitforge.app)                │
│                           - Super Admin Tenant Provisioning Queue                      │
│                           - Branded Public Gym Portals ({slug}.fitforge.app)           │
│                           - Glassmorphic Member Mobile PWA & Digital Pass              │
│                           - Option A Shielded Owner & Staff Operations Hub             │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Non-Negotiable Architectural Principles
1. **Zero Functional Degradation:** No feature, form field, validation rule, mathematical formula, or report existing in either legacy application may be eliminated, simplified, mocked, or bypassed.
2. **True End-to-End Operational Parity:** A feature is considered migrated **only** when its complete user journey is fully operational—from UI input, through Form Request validation and Domain Service orchestration, to transactional database mutation, audit logging, and reactive frontend presentation.
3. **Option A Financial Security Invariant:** General financial visibility (total revenue, cashflow ledgers, balance due reports, financial summaries, and invoice exports) belongs **exclusively** to the `gym_owner` role. Managers have strictly scoped, case-specific review access to assigned refunds, with zero access to overall revenue numbers.
4. **Idempotent Mathematical Rules:**
   - **Rule A (Hold / Freeze Math):** Freeze extensions round partial days up using ceiling rounding (`ceil($seconds / 86400)`), enforce a minimum 1-day extension floor (`max(1, ...)`), and calculate new expiry dates strictly relative to the original expiration date.
   - **Rule B (Early Renewal Chaining):** Renewals executed prior to expiration preserve all remaining active days by chaining the renewal's `start_date` to `original_expiry_date + 1 day`.
   - **Rule C (Minimum Initial Payment Gate):** Passes enrolled with partial deposits below the gym's policy threshold remain restricted; door access is denied until cumulative net payments satisfy the threshold.
   - **Ledger Invariant:** Every financial transaction must satisfy:
     $$\text{paid\_amount} + \text{balance\_due} \equiv \text{total\_amount}$$
5. **Single-Database Scoped Multi-Tenancy:** Hardened tenant isolation enforced at the database level with foreign key `gym_id`, global Eloquent query scopes (`TenantScope`), automated tenant attribute binding (`BelongsToTenant`), and session/subdomain context resolution (`TenantContext`).

---

## 2. Target SaaS System Architecture

### 2.1 Multi-Tenant Domain & Routing Topology
FitForge SaaS serves three distinct audience layers through a unified routing topology:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              DOMAIN RESOLUTION TOPOLOGY                                │
├──────────────────────────────────┬─────────────────────────────────────────────────────┤
│ Domain / URL Path                │ Target Audience & Functional Scope                  │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ fitforge.app/                    │ Commercial SaaS Platform Homepage                   │
│ fitforge.app/pricing             │ SaaS B2B Subscription Tiers ($49 / $99 / $199)      │
│ fitforge.app/register-gym        │ Gym Owner Self-Registration Application Wizard       │
│ fitforge.app/super-admin/*       │ Platform Super Admin Approval Queue & Tenant Admin   │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ {slug}.fitforge.app/             │ Public Branded Gym Portal (or fitforge.app/gym/{slug})│
│ {slug}.fitforge.app/plans        │ Public Package & Pricing Transparency Grid          │
│ {slug}.fitforge.app/coaches      │ Certified Coach Roster & Facility Amenities         │
│ {slug}.fitforge.app/register     │ Member Self-Registration Scoped to Tenant           │
│ {slug}.fitforge.app/login        │ Unified Dual-Role Authentication (Admin & Member)   │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ {slug}.fitforge.app/member/*     │ Glassmorphic Member PWA Portal                      │
│ - /dashboard                     │ Active Pass QR, Today's Workout, Biometrics Card    │
│ - /workouts                      │ 7-Day Routine Split, Exercise Details, Set Logger   │
│ - /biometrics                    │ Measurements, Trendlines, BMR/TDEE Nutrition Calc   │
│ - /checkin/scan                  │ In-App HTML5 Camera Scanner for Poster QR           │
│ - /receipts                      │ Printable PDF Invoices, Balance Dues & History      │
│ - /lost-found                    │ Community Incident Reporting & Claim Form           │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ {slug}.fitforge.app/admin/*      │ Staff & Owner Operations Control Center             │
│ - /dashboard                     │ Executive KPI Metrics & Live Attendance Stream      │
│ - /members                       │ Member CRUD, Biometrics Sheet & Pass Assignment     │
│ - /plans                         │ Category & Package Management, Public Visibility    │
│ - /bookings                      │ Transaction Ledger, Partial Deposits, Rule C Gate   │
│ - /refunds                       │ Two-Step Refund Approval Workflow (Option A)        │
│ - /attendance                    │ Daily Log Roster, Kiosk Mode, Vector QR Poster Gen  │
│ - /staff                         │ Staff Hierarchy, Coach Approvals, Client Assignment │
│ - /reports                       │ Dues Aging, Expirations (7/14/30d), Registration Log│
│ - /settings                      │ Spatie RBAC Matrix, Overrides, Brand Color & Logo   │
└──────────────────────────────────┴─────────────────────────────────────────────────────┘
```

### 2.2 Domain-Driven Modular Monolith Boundaries
The application is structured into clearly partitioned modules within `app/Modules/` and `app/Services/`:
- **Core / Tenancy:** `TenantContext`, `ResolveTenant` middleware, `BelongsToTenant` trait, `TenantScope`, `Gym` model.
- **Identity & Access:** `User`, `MemberProfile`, `EmployeeProfile`, Spatie RBAC with multi-tenant team bindings (`team_id = gym_id`), per-user permission overrides.
- **Memberships & Lifecycle:** `Package`, `Category`, `Booking`, `MembershipFreeze`, `MembershipLifecycleService`, `ProcessMembershipFreezes` console command.
- **Finance & Billing:** `Payment`, `RefundRequest`, `PaymentLedgerService`, `ReceiptService` (Dompdf), Option A security policies.
- **Attendance & Operations:** `Attendance`, `AccessEligibilityService` (10 status codes), QR token rotating generator, HTML5 scanner, Kiosk Station.
- **Fitness & Routines:** `Workout`, `Exercise`, `WorkoutExercise`, 300+ Exercise Catalog, Preset Splits (PPL, Upper/Lower, Full Body).
- **Biometrics & Nutrition:** `Measurement`, `ProgressLog`, `FitnessMetricsService` (Mifflin-St Jeor BMR, TDEE, WHtR, WHR).
- **Incident Management:** `LostAndFound`, claim verification workflow, image uploads.
- **Platform Management:** `SuperAdminController`, gym onboarding wizard, automated provisioning.

---

## 3. Option A — Mandatory Financial Security Invariant

The project enforces **Option A: Restricted Manager Financial Access** as an immutable security boundary.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        OPTION A FINANCIAL SECURITY BOUNDARY                            │
├────────────────────────────────────┬───────────────────────────────────────────────────┤
│ Capability / Area                  │ Gym Owner          │ Operations Manager           │
├────────────────────────────────────┼────────────────────┼──────────────────────────────┤
│ Total Revenue & Cashflow Widgets   │ ALLOWED (Full)     │ FORBIDDEN (Hidden from UI)   │
│ Historical Financial Ledger        │ ALLOWED (Full)     │ FORBIDDEN (403 Forbidden)    │
│ Financial Reports & Dues Aging     │ ALLOWED (Full)     │ FORBIDDEN (403 Forbidden)    │
│ Full Payment Ledger Export (CSV)   │ ALLOWED (Full)     │ FORBIDDEN (403 Forbidden)    │
│ General Payment Receipts List      │ ALLOWED (Full)     │ FORBIDDEN (403 Forbidden)    │
│ Individual Pass PDF Receipt        │ ALLOWED (All)      │ ALLOWED (Only Assigned Cases)│
│ Submit Refund Request              │ ALLOWED (Instant)  │ ALLOWED (Requires Review)    │
│ Review & Execute Refund            │ ALLOWED (Execute)  │ FORBIDDEN (Review Only)      │
│ Collect Partial Front-Desk Deposit │ ALLOWED            │ ALLOWED                      │
└────────────────────────────────────┴────────────────────┴──────────────────────────────┘
```

Managers are operational leaders responsible for member onboarding, daily attendance, class schedules, and customer service. They do not own facility equity and are strictly shielded from aggregate financial accounting.

---

## 4. Multi-Tenant Database Design & Foreign Key Architecture

All tenant-scoped tables implement strict foreign key constraints referencing `gyms(id)` with cascading operations where appropriate:

```mermaid
erDiagram
    gyms ||--o{ users : "provisions"
    gyms ||--o{ categories : "classifies"
    gyms ||--o{ packages : "offers"
    gyms ||--o{ bookings : "sells"
    gyms ||--o{ payments : "collects"
    gyms ||--o{ attendances : "logs"
    gyms ||--o{ lost_and_found : "safeguards"
    gyms ||--o{ workouts : "assigns"
    gyms ||--o{ measurements : "tracks"

    users ||--o{ bookings : "holds"
    users ||--o{ attendances : "checks_in"
    users ||--o{ measurements : "records"
    users ||--o{ workouts : "executes"
    users ||--o| member_profiles : "possesses"
    users ||--o| employee_profiles : "possesses"

    packages ||--o{ bookings : "instantiates"
    bookings ||--o{ payments : "reconciles"
    bookings ||--o{ membership_freezes : "freezes"
    bookings ||--o{ refund_requests : "disputes"
```

### Tenant Isolation Enforcement
1. **Model Booting:** The `BelongsToTenant` trait hooks into Eloquent's `creating` lifecycle event, automatically stamping `gym_id` from `TenantContext::getTenantId()`.
2. **Query Scoping:** `TenantScope` appends `WHERE gym_id = ?` to every `SELECT`, `UPDATE`, and `DELETE` statement executed by Eloquent.
3. **Route Binding Security:** Implicit route model binding automatically verifies that the requested entity's `gym_id` matches the current active tenant context. Attempting to access an entity belonging to another gym triggers an immediate `404 Not Found` or `403 Forbidden`.

---

## 5. Scope Boundaries of this Reassessment

This migration blueprint is authored under **strict read-only constraints**:
- **Application source code remains untouched** during this reassessment.
- **No migrations or database modifications** are applied to `gymdb`, `fitforlife`, or `fitforge_dev`.
- **Phase 5 implementation is officially paused** until this comprehensive blueprint is reviewed and explicitly authorized.
- The 13 required blueprint artifacts provide the complete engineering foundation for all subsequent migration waves.
