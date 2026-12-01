# REVISED END-TO-END IMPLEMENTATION ROADMAP & WAVE STRATEGY
## Sequenced Multi-Tenant Migration Blueprint Organized by Complete End-to-End Business Capabilities

- **Document ID:** `FITFORGE-BLUEPRINT-09`
- **Assessment Scope:** Sequenced Migration Waves Replacing Fragmented Phase Planning
- **Status:** READ-ONLY ROADMAP BLUEPRINT COMPLETE

---

## 1. Wave Architecture Philosophy

Previous phases partitioned work along technical layers or isolated UI screens. This revised roadmap organizes all remaining work into **cohesive, end-to-end functional waves**. 

Each wave delivers a complete, independently testable business domain—incorporating database migrations, domain services, security policies, Form Requests, React 19 Inertia interfaces, and automated Pest regression suites.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        FITFORGE SAAS IMPLEMENTATION WAVES                              │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│   [Wave 0: Multi-Tenant Foundation & Schema Hardening] ───────────────────► COMPLETE  │
│                                                                                        │
│   [Wave 1: Commercial SaaS Showcase & Tenant Provisioning Queue] ────────► NEXT UP    │
│                                                                                        │
│   [Wave 2: Public Gym Portal, Pricing Grid & Member Self-Enrollment] ────► WAVE 2     │
│                                                                                        │
│   [Wave 3: Facility Access, In-App QR Scanner & Reception Kiosk] ────────► WAVE 3     │
│                                                                                        │
│   [Wave 4: 300+ Exercise Catalog, Routine Builder & Preset Splits] ──────► WAVE 4     │
│                                                                                        │
│   [Wave 5: Biometrics, Body Condition, Nutrition & Habit Engine] ────────► WAVE 5     │
│                                                                                        │
│   [Wave 6: Financial Operations, Dompdf Invoicing & Option A Refunds] ───► WAVE 6     │
│                                                                                        │
│   [Wave 7: Staff Hierarchy, RBAC Matrix Overrides & Lost-Found Hub] ─────► WAVE 7     │
│                                                                                        │
│   [Wave 8: Historical Data Cutover, Shadow Verification & Production] ───► WAVE 8     │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Wave-by-Wave Execution Specifications

### Wave 0: Multi-Tenant Foundation & Schema Hardening (Prerequisite Foundation)
- **Status:** **FOUNDATION ACCEPTED (Commit `189a181`)**
- **Delivered Capabilities:**
  - Multi-tenant tenant context (`TenantContext`), `ResolveTenant` middleware, and `BelongsToTenant` query scope.
  - Core membership engine (`MembershipLifecycleService`) enforcing Rule A freeze ceiling math, Rule B renewal chaining, and Rule C initial payment gating.
  - Scheduled console command `membership:process-freezes` with full idempotency.
  - Automated test baseline: 72 tests passing with zero regressions.

---

### Wave 1: Commercial SaaS Showcase & Tenant Provisioning Lifecycle
- **Prerequisites:** Wave 0 accepted.
- **Business Objective:** Enable prospective gym owners to discover FitForge, calculate ROI, register their facilities, and allow platform Super Admins to evaluate and provision active tenants.
- **Backend Deliverables:**
  - `app/Http/Controllers/GymRegistrationController.php`: Handles multi-step registration wizard.
  - `app/Http/Controllers/SuperAdminController.php`: Approval queue, reject action with reason, and tenant provisioning pipeline.
  - `app/Jobs/ProvisionTenantJob.php`: Automated database provisioning (generating rotating 64-char `qr_token`, seeding Spatie team roles, creating owner credentials).
- **Frontend Deliverables:**
  - `resources/js/pages/welcome.tsx`: Modernized commercial SaaS marketing homepage with interactive ROI calculator and feature showcases.
  - `resources/js/pages/auth/register-gym.tsx`: Apple-glass gym registration form with live subdomain slug availability check.
  - `resources/js/pages/super-admin/gyms.tsx`: Super Admin approval dashboard with status filters.
- **Acceptance Criteria:**
  - Prospective gym owner can submit application.
  - Super Admin can approve gym; approval automatically transitions gym to active, seeds Spatie roles, generates `qr_token`, and issues onboarding email.
  - Super Admin can reject gym with mandatory rejection note.

---

### Wave 2: Public Gym Portal, Pricing Transparency & Member Self-Enrollment
- **Prerequisites:** Wave 1 provisioned tenant.
- **Business Objective:** Give each gym a branded public portal showcasing membership tiers, certified coaches, and facilities; enable members to self-register and purchase passes.
- **Backend Deliverables:**
  - `app/Http/Controllers/PublicGymPortalController.php`: Public catalog and gym showcase.
  - `app/Http/Requests/RegisterMemberRequest.php`: Tenant-scoped member registration validation.
  - Webhook controller for online checkout verification (Stripe / Razorpay).
  - Fast-enrollment desk action supporting partial initial cash deposits.
- **Frontend Deliverables:**
  - `resources/js/pages/gym/portal.tsx`: Branded gym portal with interactive pricing cards, category tabs, and coach showcases.
  - `resources/js/pages/auth/register.tsx`: Tenant-scoped member account creation.
  - Fast enrollment modal in `resources/js/pages/dashboard.tsx` (`#members`).
- **Acceptance Criteria:**
  - Visitors can browse active plans grouped by category with duration badges and itemized pricing breakdown.
  - Member can register online and select pass.
  - Front desk can collect partial cash deposit; Rule C evaluates threshold and restricts pass status if deposit is below policy.

---

### Wave 3: Facility Access, In-App QR Scanner & Reception Kiosk
- **Prerequisites:** Wave 2 active passes.
- **Business Objective:** Provide contactless facility check-in via member camera scan of reception posters and front desk tablet kiosk mode.
- **Backend Deliverables:**
  - `app/Services/AccessEligibilityService.php`: Complete 10-status-code evaluation engine.
  - 10-minute duplicate check-in anti-double-tap cooldown defense.
  - `app/Http/Controllers/AttendanceController.php`: API check-in endpoints, poster SVG generator, and rotating security token handler.
- **Frontend Deliverables:**
  - `resources/js/pages/kiosk.tsx`: Fullscreen front desk kiosk scanner interface with audible audio feedback.
  - `resources/js/pages/member/scanner.tsx`: In-app camera scanner powered by `html5-qrcode`.
  - Printable Vector Reception Poster view in admin console.
- **Acceptance Criteria:**
  - Member camera successfully scans printed poster and logs attendance.
  - Front desk kiosk scans member pass QR and evaluates all 10 access status codes.
  - Scanning twice within 10 minutes returns an alert and does not duplicate attendance rows.

---

### Wave 4: 300+ Exercise Catalog, Routine Builder & Preset Splits
- **Prerequisites:** Wave 2 member accounts.
- **Business Objective:** Modernize Codebase B fitness tracking and Codebase A exercise catalog into an interactive member routine execution engine.
- **Backend Deliverables:**
  - Database seeder importing 300+ exercises with equipment, muscle groups, difficulty, sets, reps, and form cues.
  - `app/Modules/Fitness/Controllers/WorkoutController.php`: CRUD for member workout routines.
  - Preset generator cloning PPL, Upper/Lower, and Full Body templates.
- **Frontend Deliverables:**
  - `resources/js/pages/member/workouts.tsx`: Routine builder and split scheduler.
  - Day-of-week routine card on `member/dashboard.tsx` with one-click set checklist and rest timer ring.
  - Exercise Explorer component with search and muscle anatomy filters.
- **Acceptance Criteria:**
  - Member dashboard automatically displays today's assigned workout routine (e.g. Tuesday: Chest & Triceps).
  - Member can check off sets and log actual weight lifted during session.

---

### Wave 5: Biometrics, Body Condition, Nutrition & Habit Engine
- **Prerequisites:** Wave 4 routine logging.
- **Business Objective:** Deliver complete physiological progress monitoring, body condition comparison, Mifflin-St Jeor metabolic nutrition math, and habit streak counters.
- **Backend Deliverables:**
  - `app/Modules/Biometrics/Services/FitnessMetricsService.php`: BMR, TDEE, macros, WHtR, WHR, metric/imperial conversions.
  - `app/Modules/Biometrics/Services/ProgressAnalyticsService.php`: Monthly time-series data aggregation.
  - Event listener auto-incrementing habit streaks upon attendance check-in.
- **Frontend Deliverables:**
  - `resources/js/pages/member/biometrics.tsx`: Biometrics hub with interactive Chart.js volume and weight trendlines.
  - Habit streak flame counter and daily fitness tasks checklist widget on member dashboard.
- **Acceptance Criteria:**
  - Biometric measurements store accurately and recompute BMR/TDEE and WHtR.
  - Streaks increment automatically on consecutive facility visits.

---

### Wave 6: Financial Operations, Dompdf Invoicing & Option A Refunds
- **Prerequisites:** Wave 2 bookings and payments.
- **Business Objective:** Enforce Option A financial security, itemized Dompdf tax invoice generation, balance dues aging reports, and two-step refund case governance.
- **Backend Deliverables:**
  - `app/Modules/Finance/Services/FinancialService.php`: Mathematical balance invariant assertion and 15-second debounce.
  - `app/Modules/Finance/Services/ReceiptService.php`: Barryvdh Dompdf receipt generator with SHA-256 digital hash.
  - `app/Modules/Finance/Services/RefundService.php`: Two-step refund workflow with manager review and owner-only execution.
  - Option A policy enforcement across all financial endpoints.
- **Frontend Deliverables:**
  - `resources/js/pages/receipt.tsx`: Interactive preview and PDF download action.
  - Refund management queue in `dashboard.tsx` (`#refunds`).
  - Dues aging report and cashflow ledger tabs (visible strictly to `gym_owner`).
- **Acceptance Criteria:**
  - Dompdf streams clean A4 PDF tax invoice with full payment breakdown.
  - Managers receive `403 Forbidden` if accessing revenue or executing refunds.
  - Refunds deduct balance accurately while asserting the financial invariant.

---

### Wave 7: Staff Hierarchy, RBAC Matrix Overrides & Lost-Found Hub
- **Prerequisites:** Wave 6 financial governance.
- **Business Objective:** Deliver 4-tier staff management, personal coach member assignment, per-user explicit permission overrides, and community lost & found operations.
- **Backend Deliverables:**
  - `app/Modules/Workforce/Controllers/StaffController.php`: Staff onboarding and role assignment.
  - `member_trainer` relationship linking coaches to members.
  - Dynamic permission override matrix with Option A protection.
  - `app/Modules/AttendanceAndOperations/Controllers/LostAndFoundController.php`: Photo-verified lost & found claims.
- **Frontend Deliverables:**
  - Staff directory tab and coach assignment modal in `dashboard.tsx`.
  - Permission matrix editor in `#settings`.
  - Lost & Found portal with claim verification modal.
- **Acceptance Criteria:**
  - Owner can assign coaches to members; coach dashboard filters to assigned clients.
  - Owner can explicitly override permissions per user.
  - Community members can report lost items and submit claim proof for staff release.

---

### Wave 8: Historical Data Cutover, Shadow Verification & Production
- **Prerequisites:** Waves 1 through 7 passed and certified.
- **Business Objective:** Execute full ETL migration of historical records from `gymdb` and `fitforlife`, conduct dual-entry shadow run, and achieve full production go-live.
- **Deliverables:**
  - Automated ETL Artisan command: `php artisan fitforge:migrate-legacy-data`.
  - Invariant validation audit script.
  - Production cutover and DNS switchover.
