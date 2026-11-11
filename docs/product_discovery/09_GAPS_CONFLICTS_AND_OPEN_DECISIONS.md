# FITFORGE PRODUCT DISCOVERY
# 09. Architectural Gaps, Conflicts & Open Decisions

- **Document ID:** `FITFORGE-DISC-009`
- **Classification:** Forensic Discrepancy Analysis & Conflict Resolution Register
- **Discovery Date:** 2026-11-11
- **Operating Principle:** Strict Source-of-Truth Hierarchy. Discrepancies are documented with clear risk evaluations and actionable recommendations.

---

## 1. Conflict Register & Technical Reconciliations

### Conflict 1: Global User Identity vs Monolithic Biometrics
- **Source References:**
  - Codebase A: `tbluser` (`gym/migrations/fitforge_production_complete.sql` lines 915–925)
  - Codebase B: `users` (`app/Models/User.php` lines 25–47)
  - FitForge SaaS: `docs/PHASE3_IDENTITY_ARCHITECTURE.md` (FITFORGE-ARCH-P3-001)
- **The Conflict:**
  In both legacy codebases, member biometrics (height, weight, body fat, fitness goals, medical notes) and employee payroll data (hourly rate, role, salary) are stored directly on the single `users` table under the assumption of single-tenant ownership.
- **Architectural Impact:**
  In a multi-tenant SaaS where a human user (`user_id = 42`) trains as a member at Gym A and works as a personal coach at Gym B, placing biometrics on `users` causes data collisions and severe GDPR/privacy breaches (Gym B staff could view the coach's private medical history at Gym A).
- **Proposed Resolution (ADR-002 Confirmed):**
  Enforce strict three-tier identity separation:
  1. `users`: Global credentials (email, password, global status) only.
  2. `gym_user`: Pivot linking user to gym with tenant-specific status.
  3. `member_profiles` & `employee_profiles`: Scoped to `(gym_id, user_id)`.
  During data migration, legacy `tbluser` biometric columns map cleanly to `member_profiles`.

---

### Conflict 2: Staff Role & Permission Modeling
- **Source References:**
  - Codebase A: `tbladmin` role strings (`owner`, `manager`, `trainer`, `floor_staff`) + procedural `tbl_admin_permissions` overrides.
  - Codebase B: Hardcoded ENUM `role` on `users` table (`app/Models/User.php` lines 14–20).
  - FitForge SaaS: Spatie Laravel-Permission in Teams mode (`docs/PHASE3_RBAC_PERMISSION_CATALOG.md`).
- **The Conflict:**
  Codebase B relies on rigid model helper methods (`isOwner()`, `isStaff()`, `isAdmin()`) that cannot handle multi-gym personas. Codebase A uses procedural SQL queries without ORM integration.
- **Architectural Impact:**
  A user cannot hold different roles in different gyms if roles are a single ENUM column on the global `users` table.
- **Proposed Resolution (ADR-006 Confirmed):**
  Adopt Spatie Laravel-Permission in **Teams Mode** (`team_id = gyms.id`).
  All 28 legacy permissions from Codebase A are formally preserved.
  Owner-only financial boundaries are enforced server-side via `OptionAFinancialSecurity` inside `Gate::before`, preventing privilege escalation.

---

### Conflict 3: Workout Routine Schema Granularity
- **Source References:**
  - Codebase A: `tbl_workout_plans` (flat text/JSON in single column)
  - Codebase B: `workouts`, `workout_exercises`, `exercises` (`app/Models/Workout.php`)
- **The Conflict:**
  Codebase A stores exercises as unstructured text, preventing interactive set logging, rest timer triggers, or 1RM volume calculation. Codebase B implements a normalized, relational Hevy-style schema.
- **Architectural Impact:**
  Adopting Codebase A's schema would severely degrade the mobile workout tracking experience.
- **Proposed Resolution:**
  Standardize on Codebase B's relational workout schema:
  - `workouts` (Routines / Splits)
  - `workout_exercises` (Pivot with target sets, reps, target weight, rest timer seconds)
  - `workout_logs` (Completed exercise volume and actual performance logs)
  Gym preset templates from Codebase A will be migrated as template records (`is_template = true`).

---

### Conflict 4: Attendance Scanning Paradigms (Poster vs Kiosk)
- **Source References:**
  - Codebase A: Member scans Gym Wall Poster via in-app camera (`gym/scan.php`). Also includes reception kiosk (`gym/checkin.php`).
  - Codebase B: In-app camera scanner targeting dynamic QR flags (`attendance/scan.blade.php`).
  - FitForge SaaS: Mobile Digital Pass QR code (`docs/DESIGN_SYSTEM.md`).
- **The Conflict:**
  Two contrasting hardware/user workflows exist:
  - *Vector 1 (Member Phone Active):* Member uses phone camera to scan physical gym poster.
  - *Vector 2 (Reception Kiosk Active):* Reception kiosk camera scans member's digital phone pass.
- **Architectural Impact:**
  Choosing only one vector alienates either boutique gyms without reception tablets or enterprise clubs requiring turnstile/kiosk check-ins.
- **Proposed Resolution:**
  Support **both attendance vectors** natively:
  1. *Poster Vector:* Gym prints branded poster (`QrPosterService`). Members scan using in-app camera (`/portal/scan`).
  2. *Kiosk Vector:* Gym places iPad/tablet at front desk (`/kiosk`). Members flash digital wallet pass or input Member Code (`FF-XXXXX`).

---

### Conflict 5: Production `X-Gym-Slug` Header Spoofing Vulnerability
- **Source References:**
  - FitForge SaaS: `docs/PHASE3_TENANCY_ARCHITECTURE.md` Section 2.
- **The Conflict:**
  The tenancy documentation specifies `X-Gym-Slug` as a fallback resolution vector for API testing and local development.
- **Architectural Impact:**
  If an attacker sends `X-Gym-Slug: rival-gym` in production to `metro.fitforge.app`, a naive middleware check could allow cross-tenant spoofing.
- **Proposed Resolution (Mandatory Architectural Guard):**
  In `ResolveTenant` middleware, enforce that `X-Gym-Slug` and `?tenant=` are strictly ignored in production (`app()->isProduction()`) for web browser sessions. Subdomain is the sole authority.

---

## 2. Identified Functional Gaps & Future Roadmap Items

| Gap ID | Identified Requirement | Legacy Status | Proposed Resolution in FitForge | Scheduled Phase |
| :-: | :--- | :--- | :--- | :---: |
| **GAP-001** | B2B SaaS Subscription Billing | Absent in both Codebase A & B | Integrate Laravel Cashier (Stripe / Razorpay) in `app/Modules/Billing/` for platform gym subscriptions. | **Phase 8** |
| **GAP-002** | Context-Aware AI Fitness Coach | Conceptual in `FitForge.info` | Build modular `AiFitnessCoachService` in `app/Modules/AiCoach/` consuming member biometrics and workout logs. | **Phase 7** |
| **GAP-003** | Automated Custom Domain SSL Provisioning | Absent in both Codebase A & B | Implement CNAME verification and automated SSL termination via Caddy / Cloudflare for SaaS custom domains. | **Phase 8** |
| **GAP-004** | Nutrition & Macro Meal Logging | Conceptual in `FitForge.info` | Introduce `nutrition_goals` and `daily_meal_logs` in `app/Modules/Nutrition/` in Phase 7. | **Phase 7** |

---

## 3. Decisions Awaiting Project Owner Confirmation

1. **Brand Identity Standardization:**
   - Finding: "Fit4Each" was an early conceptual name with 0 references in source code or database schemas. "FitForge" is universally present across all active repositories.
   - *Recommendation:* Officially confirm product name as **FitForge**.
2. **Social Community Features:**
   - Finding: `FitForge.info/About project/roadmap.txt` outlines Hevy-inspired social features (Following, Workout Feed, Leaderboards).
   - *Recommendation:* Defer social community feed to post-SaaS launch (Phase 9+), keeping the primary focus on gym operations, billing, and member workout tracking.
