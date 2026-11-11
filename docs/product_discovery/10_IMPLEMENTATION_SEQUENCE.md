# FITFORGE PRODUCT DISCOVERY
# 10. Master Module-by-Module Implementation Sequence

- **Document ID:** `FITFORGE-DISC-010`
- **Classification:** Implementation Dependency Graph & Phase-by-Phase Execution Roadmap
- **Discovery Date:** 2026-11-11
- **Governing Standard:** Dependency-Driven Modular Monolith Development with Continuous Automated Testing

---

## 1. Master Dependency Flowchart

```mermaid
flowchart TD
    P1["Phase 1: Foundation & Baseline<br>(COMPLETED)"] --> P2["Phase 2: iOS Glass Design System<br>(COMPLETED - 43 Tests)"]
    P2 --> P3["Phase 3: Identity & Multi-Tenancy Engine<br>(IN PROGRESS - Step 1 Complete)"]
    
    P3 --> P4["Phase 4: Gym Facility & Tiered Memberships"]
    P4 --> P5["Phase 5: Operations, QR Attendance & Lost & Found"]
    P4 --> P6["Phase 6: Financial Platform & Restricted Refunds"]
    P3 --> P7["Phase 7: Fitness Engine, Workouts & Biometrics"]
    
    P6 --> P8["Phase 8: Platform Super Admin & SaaS Billing"]
    P7 --> P8
```

---

## 2. Phase-by-Phase Implementation Specifications

### Phase 3: Global Identity & Multi-Tenant Foundation (CURRENT ACTIVE PHASE)
- **Primary Objective:** Establish tenant boundary isolation, bifurcated identity plane, Spatie Teams RBAC with all 28 legacy permissions, and legacy MD5 password compatibility.
- **Execution Steps:**
  - **Step 1 (COMPLETED):** Install `spatie/laravel-permission:^6.0` (version 6.25.0) and configure multi-tenant teams mode (`team_foreign_key = team_id`).
  - **Step 2 (NEXT STEP):** Database Schema Migrations (`gyms`, `gym_user`, `member_profiles`, `employee_profiles`, `create_permission_tables`, `audit_logs`).
  - **Step 3:** Core Tenancy Engine (`TenantContext`, `TenantScope`, `BelongsToTenant`, `ResolveTenant` middleware, `MissingTenantContextException`).
  - **Step 4:** Core Identity & Auth Bridge (`User` model updates, `LegacyHashUserProvider`, `OptionAFinancialSecurity` via `Gate::before`).
  - **Step 5:** Multi-Tenant RBAC Seeder (All 28 permissions across 6 categories, default system roles).
  - **Step 6:** Automated Pest Security Suite (18 security scenarios covering IDOR, header spoofing, Option A boundary, MD5 rehash).
  - **Step 7:** Automated Verification & Checkpoint.
- **Verification Gate:** Pest test suite expands from 43 to 61+ passing tests.

---

### Phase 4: Gym Facility Profile & Tiered Memberships
- **Primary Objective:** Port gym profile settings and membership package catalog from Codebase A into modular Eloquent entities.
- **Key Modules & Deliverables:**
  - `app/Modules/GymManagement/`: Facility details, business hours (`business_hours`), emergency announcements.
  - `app/Modules/Memberships/`: Tiered package catalog (`membership_plans`), category management (`plan_categories`), duration enums (1–12 months).
  - Pass State Machine Foundation: `member_passes` table tracking `active`, `scheduled`, `frozen`, and `expired` lifecycles.
- **UI Deliverables:**
  - Owner & Manager Plan Manager Screen (`/admin/memberships`).
  - Public Gym Landing Page Package Booking Cards (`/`).

---

### Phase 5: Operations, Contactless QR Attendance & Lost & Found
- **Primary Objective:** Consolidate front-desk attendance operations and incident management from Codebase A and B.
- **Key Modules & Deliverables:**
  - `app/Modules/AttendanceAndOperations/`:
    - Mobile HTML5 Camera Scanner (`/portal/scan`) with 10-minute duplicate check-in lock.
    - Reception Contactless Kiosk (`/kiosk`) with audio chime and Member Code entry.
    - Branded Printable QR Poster Generator (`QrPosterService`).
    - Lost & Found Portal (`/portal/lost-found` and `/admin/lost-found`): Photo upload sanitization, member gallery, and claim release workflow.
- **UI Deliverables:**
  - Full-screen reception kiosk mode.
  - Lost & found image carousel and claim modal.

---

### Phase 6: Financial Platform, Receipts & Restricted Refund Workflow
- **Primary Objective:** Replicate Codebase A's cash flow, itemized receipts, dues tracking, and strict Option A refund governance.
- **Key Modules & Deliverables:**
  - `app/Modules/Finance/`:
    - Transaction Ledger (`payment_transactions`) for Cash, Card, UPI installment logging.
    - Dues Calculation Engine: Dynamic outstanding balance receivables.
    - Itemized Receipt Generator: DomPDF downloadable invoices with gym branding.
    - Option A Restricted Refund Workflow (`RefundWorkflowService`): Manager submission queue -> Owner review, approval, and disbursal.
- **UI Deliverables:**
  - Owner-Only Financial Dashboard & Dues Aging Ledger.
  - Manager Assigned Refund Submission Queue.
  - Member Receipt Download Portal (`/portal/receipts`).

---

### Phase 7: Fitness Engine, Workouts, Biometrics & AI Coach
- **Primary Objective:** Integrate Codebase B's Hevy-inspired athletic tracking and biometric analysis.
- **Key Modules & Deliverables:**
  - `app/Modules/Fitness/`:
    - Seeded Exercise Catalog: 80+ exercises with muscle groups, equipment, and difficulty (`exercises`).
    - Drag-and-Drop Routine Builder (`workouts`, `workout_exercises`).
    - Active Workout Tracker with live rest countdown timers and total volume calculation (`workout_logs`).
    - Biometrics & Body Condition Tracking: Historical weight, body fat %, muscle mass, and circumferences (`biometric_logs`, `body_conditions`).
    - Habit Streaks & Milestone Goals (`streaks`, `goals`, `reminders`).
  - `app/Modules/AiCoach/`: Modular AI coaching prototype producing tailored workout split recommendations based on biometrics and injury history.
- **UI Deliverables:**
  - Athlete Mobile-First Today Schedule & Active Tracker.
  - Coach Workout Routine Builder (`/coach/workouts/builder`).
  - Interactive Biometric Trend Graphs (ApexCharts).

---

### Phase 8: Platform Super Admin & B2B SaaS Subscription Billing
- **Primary Objective:** Build the global commercial SaaS layer for multi-gym management and subscription revenue.
- **Key Modules & Deliverables:**
  - `app/Modules/Platform/`: Super Admin Dashboard, cross-tenant metrics, tenant provisioning, gym suspension, and audited tenant entry.
  - `app/Modules/Billing/`: Automated SaaS subscription billing (Stripe / Razorpay webhooks) charging gym operators based on tier limits (Starter, Pro, Enterprise).
- **UI Deliverables:**
  - Platform Super Admin Control Center (`/super-admin`).
