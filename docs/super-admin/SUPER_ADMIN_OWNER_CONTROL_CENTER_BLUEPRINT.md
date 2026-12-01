# FitForge — Super Admin Owner Control Center: Master Architectural Blueprint
**Document ID:** `FITFORGE-SUPER-ADMIN-CONTROL-CENTER-BLUEPRINT`  
**Classification:** Enterprise SaaS Product Blueprint & Technical Architecture  
**Author:** Principal SaaS Product Architect, Senior Laravel Engineer & Multi-Tenant Security Specialist  
**Date:** November 30, 2026  
**Status:** Approved Master Technical Blueprint (Pre-Implementation Architecture)  
**Parent Document:** `docs/super-admin/SUPER_ADMIN_OWNER_CONTROL_CENTER_AUDIT.md`  

---

## 1. Executive Vision: The SaaS Owner's Cockpit

FitForge Super Admin is not a secondary gym management application, nor a global fitness trainer portal, nor an athlete record browser. It is the **Executive Owner Control Center for FitForge itself**.

The SaaS Owner operates a commercial B2B platform that licenses gym management software to athletic clubs, boutique studios, and multi-location gym chains. The Super Admin console is engineered to execute four fundamental operational pillars:
1. **Tenant Organization Governance:** Onboarding, reviewing, approving, activating, suspending, and monitoring gym customer organizations.
2. **Commercial SaaS Monetization (Level 1 Billing):** Defining subscription plans, managing pricing, processing recurring B2B SaaS invoices, verifying manual and online payments, and analyzing ARR/MRR.
3. **Master Exercise Catalog Authority:** Centrally curating, categorizing, and publishing the global master exercise library utilized by all gyms.
4. **Platform Security & Data Inventory Governance:** Auditing platform telemetry, managing platform administrators, and monitoring tenant storage and data lifecycle without violating member privacy.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        FITFORGE TWO-TIER COMMERCIAL SAAS BOUNDARY                      │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│   LEVEL 1: FitForge Platform (B2B SaaS Revenue) — SUPER ADMIN DOMAIN                   │
│   FitForge charges Gym Owners recurring subscriptions:                                │
│   • Starter Club (₹3,999 / mo) ─ 1 Facility, Up to 200 members                        │
│   • Pro Athletic Club (₹7,999 / mo) ─ 1 Facility, Up to 750 members, Kiosk, Biometrics │
│   • Enterprise Network (₹14,999 / mo) ─ Multi-Facility, Unlimited, Apex SSL Domains  │
│   ► Governed by Super Admin via SaasPlan, SaasSubscription, SaasInvoice, SaasPayment.  │
│                                                                                        │
│   ══════════════════════════════════════════════════════════════════════════════════   │
│   STRICT ZERO-TRUST SECURITY BOUNDARY: Super Admin Has ZERO Access to Level 2 Data     │
│   ══════════════════════════════════════════════════════════════════════════════════   │
│                                                                                        │
│   LEVEL 2: Gym Facility Operations (B2C Tenant Revenue) — TENANT WORKSPACE DOMAIN      │
│   Gym Owners charge Members for fitness services:                                      │
│   • Memberships, Bookings, Dues Collections, Athlete Attendances                       │
│   • Biometric Measurements, Workout Plans, Kinematic Sets, Private Coaching Notes     │
│   ► Governed strictly by Gym Owner, Manager & Coach. STRICTLY OFF-LIMITS to Super Admin │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Mandatory Data Access Boundaries & Zero-Trust Architecture

### 2.1. What Super Admin CAN Access
- **Gym Organization Records:** Gym ID, UUID, legal name, slug, custom domain, logo, contact email, phone, physical address, city, state, postal code, registration timestamp, operational status (`active`, `pending`, `suspended`, `cancelled`, `archived`).
- **Owner Account Reference:** Owner user ID, legal name, corporate email, phone, verification status.
- **Tenant Data Inventory (Aggregate Only):** Total members count, active members count, inactive members count, pending applications count, archived members count, monthly member growth rate, storage space consumed (MB), data retention status.
- **SaaS Commercial History:** Subscription plan tier, billing cycle (monthly/annual), subscription start date, renewal date, grace period, invoice history, SaaS payment references, transaction IDs, payment verification proofs.
- **Entitlement Governance:** Enabled feature flags, add-on modules, branch quotas, AI coaching quotas, storage limits.
- **Platform Telemetry & Audit Logs:** System uptime, API error rates, support tickets, immutable administrative audit trail.

### 2.2. What Super Admin MUST NEVER Access (Hard Backend Boundary)
The Super Admin is strictly prohibited from viewing, querying, previewing, searching, exporting, or receiving via Inertia props any of the following tenant-level records:
- Individual member fitness profiles, workout routines, workout splits, or sets.
- Biometric measurements (weight, body fat %, chest/waist/hip measurements, BMI, BMR, TDEE).
- Medical history, physical limitations, or rehabilitation notes.
- Personal trainer coaching notes and private athlete-trainer communications.
- Member turnstile check-in and check-out attendance timestamps.
- Individual gym member dues, payments, balances, or member receipts.
- Member personal identity documents or emergency contact information.

### 2.3. Server-Side Enforcement Architecture
Hiding UI components is not an authorization boundary. The restriction is enforced via three backend layers:
1. **`SuperAdminReadService`:** All Super Admin controllers must fetch tenant information through dedicated read-model methods that return aggregate counts (e.g., `COUNT(*) WHERE gym_id = ?`) rather than hydrating `User` or `MemberProfile` models.
2. **Response-Level Serialization Guards:** Any query touching the `users` table from a Super Admin context must explicitly project only `['id', 'name', 'email', 'role', 'status', 'created_at']` for owners and staff, completely omitting `MemberProfile`, `attendances`, `measurements`, `bookings`, and `progressLogs` relations.
3. **Negative Authorization Pest PHP Tests:** Automated feature tests verify that every Super Admin endpoint rejects or filters athlete-level queries with HTTP 403 or sanitized responses.

---

## 3. Master Information Architecture & 12-Section Sidebar

The Super Admin navigation in `resources/js/layouts/super-admin/super-admin-sidebar.tsx` is organized into **12 clean, un-nested operational sections**:

```mermaid
flowchart TD
    SA["Super Admin Control Center"] --> S01["01. Overview\n(/super-admin/dashboard)"]
    SA --> S02["02. Gym Management\n(/super-admin/gyms)"]
    SA --> S03["03. Data Management\n(/super-admin/data)"]
    SA --> S04["04. Exercise Library\n(/super-admin/exercises)"]
    SA --> S05["05. SaaS Plans\n(/super-admin/saas/plans)"]
    SA --> S06["06. Subscriptions\n(/super-admin/saas/subscriptions)"]
    SA --> S07["07. Finance & Revenue\n(/super-admin/finance)"]
    SA --> S08["08. Customers & Support\n(/super-admin/support)"]
    SA --> S09["09. Product Analytics\n(/super-admin/analytics)"]
    SA --> S10["10. Platform Administrators\n(/super-admin/administrators)"]
    SA --> S11["11. Security & Audit\n(/super-admin/security)"]
    SA --> S12["12. Platform Settings\n(/super-admin/settings)"]

    S02 --> S02A["Gym Applications\n(/super-admin/applications)"]
    S02 --> S02B["Gym Directory\n(/super-admin/gyms)"]
    S02 --> S02C["Gym Owners\n(/super-admin/owners)"]
```

---

## 4. Detailed Specification of the 12 Core Sections

### 01. Overview (`/super-admin/dashboard`)
The primary executive command center for the FitForge SaaS business.
- **Business KPIs (Database-Backed Only, Never Hardcoded):**
  - Total Registered Gyms (`Gym::count()`).
  - Active Facilities (`Gym::where('status', 'active')->count()`).
  - Trial Facilities (`SaasSubscription::where('status', 'trialing')->count()`).
  - Suspended Facilities (`Gym::where('status', 'suspended')->count()`).
  - Cancelled Facilities (`SaasSubscription::where('status', 'cancelled')->count()`).
  - Total Gym Owners (`User::where('role', 'owner')->count()`).
  - Total Gym Members Aggregate (`User::where('role', 'member')->count()`).
  - Active Subscriptions (`SaasSubscription::where('status', 'active')->count()`).
  - Monthly Recurring Revenue (MRR) (`sum of active subscriptions' monthly equivalent`).
  - Annual Recurring Revenue (ARR) (`MRR * 12`).
  - Pending SaaS Payments (`SaasPayment::where('status', 'pending')->count()`).
  - Overdue SaaS Invoices (`SaasInvoice::where('status', 'unpaid')->where('due_date', '<', now())->count()`).
- **Interactive Visual Telemetry:**
  - Gym Registration Velocity (Monthly cumulative bar chart).
  - Monthly SaaS Revenue Trend (12-month area chart).
  - Subscription Plan Distribution (Donut chart: Starter vs Pro vs Enterprise).
  - Trial-to-Paid Conversion Rate (Funnel KPI).
  - Platform Churn Rate (Percentage metric).
- **Executive Action Stream:**
  - Quick action buttons: *Add Gym*, *Review Applications*, *Create SaaS Plan*, *Record B2B Payment*.
  - Critical alerts: Expiring subscriptions within 7 days, failed SaaS webhooks, overdue invoices, pending manual payment verifications.

---

### 02. Gym Management (`/super-admin/gyms`)
The central directory for all customer organizations using FitForge.

#### A. Central Gym Directory
- **Columns:**
  1. Gym Name & Logo (`name`, `logo_url`, `slug`).
  2. Gym ID (`#ID`).
  3. Owner Account (`owner.name`, `owner.email`).
  4. Primary Location (`city`, `state`).
  5. Registration Date (`created_at`).
  6. Active SaaS Plan (`saasSubscription.plan.name`).
  7. Subscription Status (`saasSubscription.status`).
  8. Gym Status Badge (`active`, `pending`, `suspended`, `cancelled`).
  9. Total Members Count (`members_count` — aggregate scalar).
  10. Last Activity (`last_active_at`).
  11. Actions Menu (`View Workspace`, `Edit`, `Suspend`, `Impersonate`).
- **Filters:** All, Active, Pending Approval, Trial, Suspended, Cancelled, Subscription Expired, Payment Overdue.

#### B. Individual Gym Detail Workspace (13 Tabs)
When clicking into any gym (`/super-admin/gyms/{gym}`), a dedicated multi-tab workspace loads:
1. **Overview:** Facility profile summary, status badge, active plan widget, emergency actions.
2. **Organization Profile:** Legal name, slug, phone, email, physical address, city, state, postal code, timezone, currency symbol, operational hours.
3. **Owner & Administrators:** Verified gym owner account, administrator assignments, contact details.
4. **Staff Account Summary:** Aggregated staff headcount by role (Managers, Trainers, Front Desk). No individual personal notes.
5. **Member Inventory (Tenant Aggregate Only):**
   - Scalar stats: Total Members, Active Passes, Inactive/Expired Passes, Pending Approvals.
   - Monthly member registration velocity curve.
   - Storage space consumed by member records.
   - **Zero individual athlete records, zero workout data, zero biometrics.**
6. **SaaS Subscription:** Active SaaS plan details, subscription code, billing interval (monthly/annual), start date, renewal date, grace period, upgrade/downgrade controls.
7. **SaaS Invoices:** FitForge platform invoices billed to this gym (invoice #, billing period, total amount, paid amount, due date, payment status, PDF download).
8. **SaaS Payments:** Ledger of verified SaaS subscription payments, gateway transaction references, and uploaded manual payment receipts.
9. **Features & Entitlements:** Plan-based feature entitlements checklist (AI coach, WebRTC kiosk station, Spatie RBAC, custom domain, API access) with administrative overrides.
10. **Storage & Usage:** Database record counts, asset storage utilization (logos, attachments) against the plan's storage quota.
11. **Branding & Domains:** Custom cloud subdomain (`{slug}.fitforge.com`), apex domain SSL configuration, primary brand color preview.
12. **Activity History:** Immutable audit trail of all platform-level actions performed on this gym (suspensions, plan upgrades, QR rotations, support sessions).
13. **Data Management:** Data retention status, tenant export requests, archive tenant trigger, deletion request workflow.

---

### 03. Central Data Management System (`/super-admin/data`)
Enables the SaaS owner to govern and inspect tenant data assets without viewing private member content.
- **Tenant Data Inventory:** Complete table of all gyms showing record volumes across categories: Organization profile, Staff accounts, Member records (count only), Membership packages (count only), Exercise catalog links, Audit records.
- **Data Governance Operations:**
  - *Tenant Data Export:* Triggers an asynchronous job generating a sanitized JSON/CSV archive containing organization settings, staff directory, and aggregate metrics. **Private member fitness profiles, workout logs, biometrics, and member payments are strictly excluded.**
  - *Tenant Archiving:* Puts inactive or cancelled gyms into a cold storage state, revoking user login access while preserving financial records.
  - *Data Retention Policies:* Configurable retention schedules (e.g., purge audit logs after 7 years, purge inactive member records after 2 years).
  - *Tenant Deletion Workflow:* Two-step confirmation process with cryptographic password verification, audit logging, and soft-delete retention.
- **Data Governance Audit Log:** Dedicated ledger recording every data export, archive, restore, or retention execution.

---

### 04. Central Exercise Library (`/super-admin/exercises`)
Promoted to a top-level primary section. FitForge provides a centralized master exercise catalog of 430+ kinematic movements available globally to all gym tenants.
- **Exercise Library Dashboard:**
  - Metric counters: Total Exercises, Published Movements, Draft Exercises, Archived Movements, Muscle Groups, Equipment Types, Added This Month.
- **Comprehensive Taxonomy Engine:**
  - **14 Muscle Groups:** Chest, Back, Shoulders, Biceps, Triceps, Forearms, Quads, Hamstrings, Glutes, Calves, Core/Abs, Cardio, Full Body, Mobility/Stretching.
  - **11 Equipment Classifications:** Barbell, Dumbbell, Cable, Machine, Smith Machine, Kettlebell, Resistance Band, Bodyweight, Bench, Cardio Machine, Other/Specialty.
  - **Movement Patterns:** Horizontal Push, Vertical Push, Horizontal Pull, Vertical Pull, Squat, Hip Hinge, Lunge, Carry, Rotation, Isolation.
  - **Difficulty Levels:** Beginner, Intermediate, Advanced, Elite.
- **Master Exercise Directory Table:**
  - Columns: Thumbnail, Exercise Name, ID, Primary Muscle, Secondary Muscles, Equipment, Category, Difficulty, Publication Status, Updated Date, Actions.
  - Multi-parameter filtering by muscle group, equipment, category, difficulty, and publication status.
- **Exercise Editor & Media Preview:**
  - Supports detailed coaching instructions, video demonstration URL, thumbnail image upload, movement pattern, safety cues, and exercise variations.
- **Architecture Invariants:**
  - Global exercises have `gym_id IS NULL`. Tenant-specific custom exercises have `gym_id = {id}`.
  - Archiving an exercise (`status = 'archived'`) preserves all existing `workout_exercises.exercise_id` foreign keys, ensuring historical workout logs never break.

---

### 05. SaaS Plans (`/super-admin/saas/plans`)
Complete control over FitForge's commercial B2B product offerings.
- **Plan Management Capabilities:**
  - Create, edit, duplicate, activate, and deactivate subscription tiers.
  - Configurable pricing: Monthly price (₹), Quarterly price (₹), Annual price (₹), Setup fee (₹).
  - Trial configuration: Trial duration in days.
  - Operational limits: Max members, Max staff accounts, Max branch locations, Storage limit (MB).
  - Feature entitlement flags: `has_ai_coach`, `has_custom_domain`, `has_webrtc_kiosk`, `has_api_access`, `features_json`.
  - Sort order and public display visibility toggle.
- **Plan Comparison View:** Real-time matrix comparing limits and entitlements across Starter, Pro, and Enterprise tiers.

---

### 06. Subscriptions (`/super-admin/saas/subscriptions`)
Manages all active, trialing, past due, and expired gym subscription contracts.
- **Subscription Directory:**
  - Columns: Gym Name, Subscription Code, Plan Tier, Billing Cycle (Monthly/Annual), Start Date, Current Period Ends At, Trial Expiry, Grace Period, Contract Status, Payment Status, Actions.
  - Filters: Active, Trialing, Past Due, Grace Period, Suspended, Expired, Cancelled.
- **Subscription Actions:**
  - *Assign/Switch Plan:* Upgrade or downgrade a gym's tier with immediate or next-period effective date.
  - *Extend Trial:* Add complimentary trial days with an audited reason.
  - *Suspend Subscription:* Pauses gym access due to non-payment or compliance hold.
  - *Reactivate Subscription:* Restores full platform access upon payment receipt.
  - *Cancel Contract:* Initiates graceful contract termination.

---

### 07. Finance & Revenue (`/super-admin/finance`)
Dedicated financial center for FitForge's B2B SaaS revenue (completely separate from gym-level member payments).
- **Financial Telemetry Dashboard:**
  - Total Lifetime SaaS Revenue (`sum of verified SaasPayment`).
  - Monthly Recurring Revenue (MRR) and Annual Recurring Revenue (ARR).
  - Outstanding Dues from Unpaid Invoices.
  - Recent B2B SaaS Payment Transactions.
  - Failed Payment Alerts.
- **SaaS Invoices Sub-Module (`/super-admin/finance/invoices`):**
  - Master list of all platform invoices with invoice numbers, billing periods, subtotal, tax/GST, discount, and status (`paid`, `unpaid`, `overdue`, `cancelled`).
  - Invoice detail modal with line-item breakdown and digital receipt PDF generation.
- **SaaS Payments Sub-Module (`/super-admin/finance/payments`):**
  - Record manual offline payments (Bank Transfer, Cheque, Cash, UPI) with UTR/transaction reference, payment date, billing period extension, and audit notes.
  - Online payment verification queue for gateway transactions.
- **Tax & Compliance:** GST calculation and downloadable quarterly financial reconciliation reports.

---

### 08. Customers & Support (`/super-admin/support`)
Enterprise support ticket management desk.
- **Ticket Queue:**
  - Columns: Ticket #, Gym Name, Creator Name, Subject, Category (Billing, Technical, Account, Feature Request), Priority (Low, Medium, High, Urgent), Status (Open, In Progress, Waiting on Customer, Resolved, Closed), Assigned Agent, Created At.
- **Ticket Conversation Workspace:**
  - Real-time conversation thread between gym owner and platform support team.
  - Internal administrative notes (visible only to Super Admins).
  - Ticket reassignment and status progression controls.
  - Escalation workflows with resolution timestamp logging.

---

### 09. Product Analytics (`/super-admin/analytics`)
Macro-level platform intelligence and growth telemetry.
- **Growth Metrics:** Monthly gym signups, net tenant additions, plan tier distribution trends.
- **Retention & Churn:** Cohort retention rates, trial conversion velocity, subscription cancellation reasons.
- **Platform Feature Utilization:** Aggregate kiosk check-in volume, total workouts logged across platform, storage consumption curves.

---

### 10. Platform Administrators (`/super-admin/administrators`)
Governance over who can access the FitForge Super Admin console.
- **Administrator Directory:**
  - List of platform super admins, security admins, billing admins, and support agents.
  - Email, role, MFA status, last login timestamp, account status (`active`, `suspended`).
- **Security Controls:**
  - Create new platform administrator with granular role assignments.
  - Toggle account activation or enforce password resets.
  - Enforce mandatory Multi-Factor Authentication (MFA / TOTP).

---

### 11. Security & Audit (`/super-admin/security`)
Platform defense, session auditing, and regulatory compliance.
- **Global Audit Trail (`/super-admin/security/audit-logs`):**
  - Searchable, filterable ledger of every administrative action.
  - Captured attributes: Timestamp, Actor, Actor Role, Impersonator ID, Gym ID, Action Type, Entity Target, Old Values (JSON), New Values (JSON), IP Address, User Agent, Justification Reason.
- **Support Impersonation Sessions:**
  - Mandatory justification prompt before entering a gym owner's portal.
  - Strict 30-minute time boundary with persistent warning banner.
  - Hard restriction: All tenant destructive operations and payment mutations remain blocked during impersonation.
  - Immediate exit button returning to `/super-admin/gyms`.
- **Active Sessions & Login Security:** Active sessions list, force-logout controls, failed login attempt alerts.

---

### 12. Platform Settings (`/super-admin/settings`)
Global infrastructure and platform-wide configurations.
- **Platform Branding:** FitForge logo, favicon, portal title, support email, legal copyright.
- **Feature Flags Engine:** Toggle global platform features (`enable_ai_coaching`, `kiosk_webrtc_scanner`, `financial_shield`, `subdomain_enforcement`, `maintenance_mode`).
- **Domain & Subdomain Management:** Root domain settings, apex domain CNAME resolution, SSL certificate validation status.
- **Payment Gateway Configuration:** Razorpay API keys (Key ID, Secret, Webhook Secret) and currency configuration.
- **System Announcements:** Broadcast banner displayed across all gym owner workspaces for scheduled maintenance or feature releases.

---

## 5. Additional Module: Public Registration, Application Review & Subscription Activation

This module connects the public marketing site directly to the Super Admin control center, providing an end-to-end commercial onboarding pipeline.

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Prospective Gym Owner
    participant Web as Public Website (/register-gym)
    participant Gateway as Payment Gateway (Razorpay/UPI)
    participant Admin as Super Admin (/super-admin/applications)
    participant Engine as GymActivationService

    Owner->>Web: 1. Fill Gym & Owner Profile
    Owner->>Web: 2. Select SaaS Plan & Billing Interval
    Web->>Gateway: 3. Create Gateway Order / Prepare UPI Instructions
    Owner->>Gateway: 4. Submit Payment (Online Card/UPI or Manual Transfer)
    Gateway-->>Web: 5. Payment Recorded (Pending Verification)
    Web-->>Owner: 6. Application Submitted (Tracking UUID Issued)
    Web->>Admin: 7. Application Appears in "Gym Applications" Queue
    Admin->>Admin: 8. Verify Payment Reference & Proof
    Admin->>Engine: 9. Approve Application
    Engine->>Engine: 10. Atomic Transaction: Create Gym, Activate Owner, Provision SaasSubscription, Generate SaasInvoice, Link SaasPayment, Setup Spatie RBAC
    Engine-->>Owner: 11. Send Activation Welcome Email & Login Link
    Engine-->>Admin: 12. Log Immutable Audit Record
```

### 5.1. Public Gym Registration Workflow (`/register-gym`)
1. **Step 1: Gym Organization Information:** Legal name, desired subdomain slug (`{slug}.fitforge.com` with real-time uniqueness check), gym phone, support email, physical address, city, state, country, postal code.
2. **Step 2: Owner Account Information:** Owner full name, corporate email address (with global identity check), phone number, secure password.
3. **Step 3: SaaS Plan Selection & Pricing Snapshot:**
   - Display the 3 public tiers: Starter Club (₹3,999/mo), Pro Athletic Club (₹7,999/mo), Enterprise Network (₹14,999/mo).
   - Selection of Billing Cycle: Monthly vs Annual (with 20% discount).
   - **Price Locking Invariant:** The application stores a permanent pricing snapshot (`quoted_price`, `saas_plan_id`, `billing_cycle`). If platform prices change in the future, the applicant's submitted price remains locked.
4. **Step 4: Payment Submission:**
   - *Option A (Online Gateway):* Razorpay checkout order generation. Webhook verifies signature idempotently and records payment.
   - *Option B (Manual Bank Transfer / UPI):* Displays FitForge official bank account details and UPI QR code. The applicant enters the UTR / transaction reference number and uploads a receipt image/PDF.
5. **Step 5: Confirmation & Tracking:**
   - Application record created with status `Submitted` and payment status `Verification Required`.
   - Applicant receives confirmation tracking page (`/application-status/{uuid}`).

### 5.2. Gym Applications Management (`/super-admin/applications`)
A dedicated operational section in Super Admin for triaging prospective gyms.
- **Application Statuses:** `Draft`, `Submitted`, `Under Review`, `Awaiting Payment`, `Payment Submitted`, `Payment Verification`, `Approved`, `Rejected`, `Cancelled`.
- **Payment Statuses (Independent):** `Unpaid`, `Pending`, `Submitted`, `Verification Required`, `Paid`, `Failed`, `Partially Refunded`, `Refunded`.
- **Application Review Detail Screen:**
  - Application ID & submission date.
  - Complete gym organization & owner profile.
  - Selected SaaS plan tier and quoted price snapshot.
  - Payment proof inspection viewer (uploaded receipt image/PDF, UTR reference, gateway transaction ID).
  - Administrator review notes and audit history.
- **Super Admin Review Actions:**
  - *Verify Payment:* Confirms manual bank transfer or UPI receipt authenticity.
  - *Approve & Activate:* Triggers the 13-step atomic transactional onboarding engine.
  - *Reject Application:* Rejects the submission with a formal, logged reason and email notification.
  - *Request Additional Information:* Sends an email requesting document re-upload or clarification.

### 5.3. Controlled 13-Step Transactional Gym Activation Engine
Activation is executed within an atomic database transaction (`DB::transaction`):
1. **Eligibility Check:** Validate application state is `Payment Verification` or `Approved` with payment confirmed.
2. **Payment Confirmation:** Ensure payment status is `Paid` or an authorized administrative bypass reason is recorded.
3. **Plan Validation:** Validate that the requested `SaasPlan` exists and is active.
4. **Tenant Creation / Activation:** Create or transition the `Gym` model to `status = 'active'`, assigning a secure kiosk QR token.
5. **Owner Account Linking:** Transition the owner `User` account to `approval_status = 'approved'` and assign `gym_id`.
6. **Pivot Authorization:** Insert/update `gym_user` record with `role = 'owner'` and `status = 'approved'`.
7. **SaaS Subscription Provisioning:** Create active `SaasSubscription` record with start date, period end date, and plan ID.
8. **SaaS Invoice Generation:** Create `SaasInvoice` record reflecting the quoted price, marked as `status = 'paid'`.
9. **SaaS Payment Association:** Create/link `SaasPayment` record to the invoice with transaction reference and verified timestamp.
10. **Plan Entitlements Assignment:** Populate gym settings with plan entitlements (`features_json`, member limits, storage limits).
11. **Spatie RBAC Team Provisioning:** Create tenant-scoped roles (`gym_owner`, `gym_manager`, `gym_trainer`) in Spatie RBAC.
12. **Owner Activation Notification:** Dispatch welcome email with login credentials and personalized subdomain link.
13. **Immutable Audit Record:** Record `tenant.activated` event in `audit_logs` capturing verifying admin ID, gym ID, and plan code.

---

## 6. Comprehensive Page, Route & API Specification

| Section # | Sidebar Title | URL Route | Controller & Action | Inertia Component | Primary Purpose |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **01** | Overview | `/super-admin/dashboard` | `DashboardController@index` | `super-admin/dashboard` | Executive SaaS business KPIs, ARR/MRR telemetry, alerts stream. |
| **02** | Gym Management | `/super-admin/gyms` | `GymController@index` | `super-admin/gyms/index` | Centralized gym organization directory with status filters. |
| **02-A**| Gym Applications | `/super-admin/applications` | `GymApplicationController@index` | `super-admin/applications/index` | Prospective gym review queue and manual payment verification. |
| **02-B**| Application Detail | `/super-admin/applications/{app}` | `GymApplicationController@show` | `super-admin/applications/show` | Review application, inspect payment proof, approve/reject. |
| **02-C**| Gym Workspace | `/super-admin/gyms/{gym}` | `GymController@show` | `super-admin/gyms/show` | 13-tab individual gym management workspace. |
| **02-D**| Gym Owners | `/super-admin/owners` | `GymController@owners` | `super-admin/gyms/owners` | Directory of verified organization account owners. |
| **03** | Data Management | `/super-admin/data` | `DataGovernanceController@index` | `super-admin/data/index` | Tenant data inventory, storage usage, retention, and GDPR. |
| **04** | Exercise Library | `/super-admin/exercises` | `CentralExerciseController@index` | `super-admin/exercises/index` | Central master exercise catalog, taxonomy, and media manager. |
| **04-A**| Exercise Detail | `/super-admin/exercises/{ex}` | `CentralExerciseController@show` | `super-admin/exercises/show` | Exercise editor, movement pattern, safety cues, variations. |
| **05** | SaaS Plans | `/super-admin/saas/plans` | `SaasPlanController@index` | `super-admin/saas/plans` | Product pricing tiers, member limits, feature entitlements. |
| **06** | Subscriptions | `/super-admin/saas/subscriptions` | `SaasSubscriptionController@index` | `super-admin/saas/subscriptions` | Active gym contracts, billing intervals, renewal calendar. |
| **07** | Finance & Revenue | `/super-admin/finance` | `SaasBillingController@dashboard` | `super-admin/finance/dashboard` | SaaS revenue overview, MRR/ARR charts, financial health. |
| **07-A**| SaaS Invoices | `/super-admin/finance/invoices` | `SaasBillingController@invoices` | `super-admin/finance/invoices` | B2B invoice directory, payment status, PDF tax invoices. |
| **07-B**| SaaS Payments | `/super-admin/finance/payments` | `SaasBillingController@payments` | `super-admin/finance/payments` | Payment transaction ledger, manual payment recording. |
| **08** | Customers & Support | `/super-admin/support` | `SupportTicketController@index` | `super-admin/customer/tickets` | Tenant support ticket desk, thread response, resolution. |
| **09** | Product Analytics | `/super-admin/analytics` | `DashboardController@analytics` | `super-admin/analytics` | Platform usage analytics, gym growth velocity, churn. |
| **10** | Platform Admins | `/super-admin/administrators` | `SecurityAuditController@administrators` | `super-admin/security/administrators` | Super Admin user accounts, role delegations, MFA status. |
| **11** | Security & Audit | `/super-admin/security` | `SecurityAuditController@auditLogs` | `super-admin/security/audit-logs` | Immutable platform audit trail, session security, logins. |
| **12** | Platform Settings | `/super-admin/settings` | `PlatformSettingController@settings` | `super-admin/security/settings` | Platform branding, feature flags, domains, announcements. |

---

## 7. Database Migration & Schema Design (Strictly Additive)

### 7.1. New `gym_applications` Table
```sql
CREATE TABLE `gym_applications` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `uuid` char(36) NOT NULL UNIQUE,
  `gym_name` varchar(150) NOT NULL,
  `slug` varchar(60) NOT NULL UNIQUE,
  `business_type` varchar(60) DEFAULT 'fitness_club',
  `owner_name` varchar(150) NOT NULL,
  `owner_email` varchar(255) NOT NULL,
  `owner_phone` varchar(30) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `country` varchar(100) DEFAULT 'India',
  `postal_code` varchar(20) DEFAULT NULL,
  `saas_plan_id` bigint unsigned NOT NULL,
  `billing_cycle` enum('monthly','quarterly','annual') NOT NULL DEFAULT 'monthly',
  `quoted_price` decimal(10,2) NOT NULL,
  `currency` varchar(10) NOT NULL DEFAULT 'INR',
  `application_status` enum('draft','submitted','under_review','awaiting_payment','payment_submitted','payment_verification','approved','rejected','cancelled') NOT NULL DEFAULT 'submitted',
  `payment_status` enum('unpaid','pending','submitted','verification_required','paid','failed','partially_refunded','refunded') NOT NULL DEFAULT 'verification_required',
  `payment_method` varchar(50) DEFAULT 'bank_transfer',
  `transaction_reference` varchar(150) DEFAULT NULL,
  `proof_attachment_url` varchar(500) DEFAULT NULL,
  `admin_notes` text DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `verified_by_user_id` bigint unsigned DEFAULT NULL,
  `created_gym_id` bigint unsigned DEFAULT NULL,
  `created_owner_id` bigint unsigned DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `gym_applications_saas_plan_id_foreign` (`saas_plan_id`),
  KEY `gym_applications_status_index` (`application_status`, `payment_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 7.2. Additive Fields for `exercises` Table
```sql
ALTER TABLE `exercises`
  ADD COLUMN `slug` varchar(180) DEFAULT NULL AFTER `name`,
  ADD COLUMN `difficulty_level` enum('beginner','intermediate','advanced','elite') DEFAULT 'intermediate' AFTER `equipment`,
  ADD COLUMN `movement_pattern` varchar(80) DEFAULT NULL AFTER `difficulty_level`,
  ADD COLUMN `secondary_muscles` json DEFAULT NULL AFTER `muscle_group`,
  ADD COLUMN `thumbnail_url` varchar(500) DEFAULT NULL AFTER `video_url`,
  ADD COLUMN `safety_notes` text DEFAULT NULL AFTER `instructions`,
  ADD COLUMN `is_published` tinyint(1) NOT NULL DEFAULT 1 AFTER `safety_notes`,
  ADD COLUMN `status` enum('published','draft','archived') NOT NULL DEFAULT 'published' AFTER `is_published`,
  ADD UNIQUE KEY `exercises_slug_unique` (`slug`);
```

---

## 8. Implementation Verification & Acceptance Test Plan

Before marking the implementation complete, the following gates must be satisfied:
1. **Data Access Boundary Gate:**
   - Execute negative authorization tests confirming Super Admin cannot access `/api/members/{id}`, `/api/workouts/{id}`, `/api/measurements`, `/api/attendances`, or receipt payment records.
   - Assert `SuperAdminReadService` returns scalar aggregate counts only.
2. **Exercise Library Parity Gate:**
   - Verify all 430+ seeded exercises remain intact and referenced by workouts without foreign key violations.
   - Test exercise creation with `gym_id = null`, update, publish/unpublish, and archive.
3. **Application & Activation Pipeline Gate:**
   - Submit a test application via `/register-gym` with plan selection and manual UPI reference.
   - Verify application appears in `/super-admin/applications` with `payment_verification`.
   - Execute Super Admin approval and assert the 13-step activation completes atomically.
4. **Option A Financial Integrity Gate:**
   - Verify B2B SaaS revenue metrics (`SaasPayment`, `SaasInvoice`) remain strictly isolated from gym member dues.
5. **Universal Design System Gate:**
   - Verify 100% adherence to Stage 2 Racing Red tokens (`#F01824`, `brand-red`, `<SquircleButton>`, `<PageHeader>`).
   - Eliminate all legacy `brand-gold` and `variant="gold"` remnants.
6. **Regression Gate:**
   - Full automated test suite passes **100% green** (`php artisan test`).
   - Clean frontend production build passes (`npm run build`).

---

## 9. Conclusion & Staged Execution Protocol

This blueprint establishes a rock-solid, production-grade architectural specification that resolves every identified audit defect while expanding FitForge's commercial capabilities. 

**Execution Constraint:** In strict adherence to your instructions, **no implementation code, migrations, database records, routes, or permissions have been altered**. 

Both authoritative documents are now persisted:
- **Audit:** [SUPER_ADMIN_OWNER_CONTROL_CENTER_AUDIT.md](file:///Users/amanmehta/Desktop/FitForge/docs/super-admin/SUPER_ADMIN_OWNER_CONTROL_CENTER_AUDIT.md)
- **Blueprint:** [SUPER_ADMIN_OWNER_CONTROL_CENTER_BLUEPRINT.md](file:///Users/amanmehta/Desktop/FitForge/docs/super-admin/SUPER_ADMIN_OWNER_CONTROL_CENTER_BLUEPRINT.md)

We are stopped here and awaiting your explicit authorization to begin Phase 1 implementation.
