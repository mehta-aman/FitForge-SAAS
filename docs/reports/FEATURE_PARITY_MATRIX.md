# FitForge: Feature Parity Matrix

**Document Reference:** `docs/FEATURE_PARITY_MATRIX.md`  
**Classification:** Authoritative Parity Tracking Matrix across Codebase A and Codebase B  
**Author:** Lead Software Architect & Security Engineer  
**Date:** November 11, 2026  
**Status:** In Progress (Phase 1 Baseline Complete)  

---

## 1. Feature Parity Tracking Standard

This matrix serves as the authoritative gate check for the FitForge SaaS transformation. No module will be marked complete until all its cataloged features show `Complete` status with passing automated tests.

---

## 2. Complete Parity Tracking Table

| Feature ID | Existing Implementation | Original Functionality | Planned FitForge Destination | Behavior Preserved | Planned Improvements | Data Migration | Verification Tests | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **GYM-001** | Codebase A: `tblgyms`<br>Codebase B: `gyms` | Gym identity, name, slug, address, business hours | `app/Modules/Tenancy/Models/Gym.php` | **Yes** | Dynamic CSS variables for branding, subdomain routing | Required (`tblgyms`) | Pest: Tenant resolution & slug uniqueness | *Planned (Phase 3)* |
| **MEM-001** | Codebase A: `registration.php`<br>Codebase B: `register.blade.php` | Member account creation, biometrics, goals | `app/Modules/Members/Controllers/MemberRegistrationController.php` | **Yes** | Multi-step React wizard, mobile-first squircle cards | Required (`tbluser`) | Pest: `RegistrationTest.php` | *In Progress (Phase 1 Auth Base)* |
| **MEM-002** | Codebase A: `login.php` | Dual auto-detection portal login (Staff vs Member) | `app/Modules/Identity/Controllers/AuthenticatedSessionController.php` | **Yes** | Multi-tenant team authentication, rate limiting | Required (`tbladmin`, `tbluser`) | Pest: `AuthenticationTest.php` | *In Progress (Phase 1 Auth Base)* |
| **MEM-003** | Codebase B: `OwnerStaffController.php` | Staff registration approval queue (Pending/Approved) | `app/Modules/Workforce/Controllers/StaffApprovalController.php` | **Yes** | Toast notifications, audit logging on approval | Required (`users`) | Pest: Staff approval gating & 403 test | *Planned (Phase 3)* |
| **MEMB-001** | Codebase A: `tbladdpackage` | Tiered membership plans (1–12 mo, pricing) | `app/Modules/Memberships/Models/MembershipPlan.php` | **Yes** | Tenant-specific pricing, duration enums | Required (`tbladdpackage`) | Pest: Plan CRUD & tenant scope test | *Planned (Phase 4)* |
| **MEMB-002** | Codebase A: `membership_engine.php` | Member pass lifecycle (Active, Scheduled, Frozen) | `app/Modules/Memberships/Services/MembershipLifecycleEngine.php` | **Yes** | Event-driven architecture, automated expiration jobs | Required (`tbl_memberships`) | Pest: Early renewal queue & freeze test | *Planned (Phase 6)* |
| **FIN-001** | Codebase A: `receipt.php` | Itemized invoice receipts, payment ledger, dues | `app/Modules/Finance/Models/PaymentTransaction.php` | **Yes** | PDF export, modern printable invoice component | Required (`tblpayment`) | Pest: IDOR denial & receipt query test | *Planned (Phase 6)* |
| **FIN-002** | Codebase A: `refunds.php` | Restricted refund workflow (Manager submits -> Owner approves) | `app/Modules/Finance/Services/RefundWorkflowService.php` | **Yes** | Immutable audit logs, strict Owner Policy gate | Required (`tblrefund_requests`) | Pest: Manager 403 direct refund test | *Planned (Phase 6)* |
| **ATT-001** | Codebase A: `scan.php`<br>Codebase B: `attendance/scan` | In-app camera QR check-in & kiosk self-checkin | `app/Modules/Operations/Controllers/AttendanceScanController.php` | **Yes** | Atomic Redis lock (prevents double scan), sound feedback | Required (`tbl_attendance`) | Pest: QR token verification & cooldown | *Planned (Phase 5)* |
| **ATT-002** | Codebase A: `attendance.php` | Printable branded Gym QR poster for front desk | `app/Modules/Operations/Services/QrPosterService.php` | **Yes** | High-res vector SVG download, dynamic QR support | Not required | Pest: Token encoding verification | *Planned (Phase 5)* |
| **LOF-001** | Codebase A: `lost-found.php` | Lost & found reporting, member gallery, claim release | `app/Modules/Operations/Models/LostFoundItem.php` | **Yes** | React image carousel, claim release verification | Required (`tbl_lost_found`) | Pest: Upload validation & claim log test | *Planned (Phase 5)* |
| **FIT-001** | Codebase B: `exercises`, `ExerciseSeeder.php` | Exercise library, muscle groups, equipment, video links | `app/Modules/Fitness/Models/Exercise.php` | **Yes** | Infinite scroll grid, muscle filter chips, video modals | Required (`exercises`) | Pest: Exercise tenant fallback test | *Planned (Phase 7)* |
| **FIT-002** | Codebase A: `tbl_workout_plans`<br>Codebase B: `workouts` | Daily/weekly workout routines (splits, sets, reps, rest) | `app/Modules/Fitness/Controllers/WorkoutRoutineController.php` | **Yes** | Drag-and-drop React routine builder | Required (`workouts`) | Pest: Multi-day split builder test | *Planned (Phase 7)* |
| **PROG-001** | Codebase A: `tbl_member_measurements`<br>Codebase B: `measurements` | Body measurements (weight, muscle mass, waist, chest) | `app/Modules/Fitness/Models/Measurement.php` | **Yes** | Interactive biometric trend charts (ApexCharts) | Required (`measurements`) | Pest: Chronological trend query test | *Planned (Phase 7)* |
| **PROG-002** | Codebase B: `streaks`, `goals` | Habit streaks, fitness goals, and workout reminders | `app/Modules/Fitness/Models/Streak.php` | **Yes** | Gamified badge milestones, push notifications | Required (`streaks`) | Pest: Attendance streak increment test | *Planned (Phase 7)* |
| **NEW-001** | *New SaaS Feature* | Multi-tenant subdomain router (`{slug}.fitforge.app`) | `app/Core/Tenancy/Middleware/ResolveTenant.php` | **N/A** | Automatic tenant context, fail-closed isolation | Not required | Pest: Cross-tenant data isolation test | *Planned (Phase 3)* |
| **NEW-002** | *New SaaS Feature* | Platform Super Admin (Tenant management & MRR) | `app/Modules/Platform/Controllers/SuperAdminController.php` | **N/A** | Cross-tenant metrics, gym suspension/activation | Not required | Pest: Super admin auth gate test | *Planned (Phase 8)* |
| **NEW-003** | *New SaaS Feature* | SaaS Subscription Billing for Gyms (Razorpay / Stripe) | `app/Modules/Billing/Services/SubscriptionBillingService.php` | **N/A** | Automated webhook reconciliation, tier enforcement | Not required | Pest: Webhook signature verification | *Planned (Phase 8)* |
| **NEW-004** | *New SaaS Feature* | AI-Powered Fitness & Nutrition Coach | `app/Modules/AiCoach/Services/AiFitnessCoachService.php` | **N/A** | Context-aware routines based on member biometrics | Not required | Pest: Mock AI response contract test | *Planned (Phase 7)* |

---

## 3. Parity Progress Summary

```
Total Tracked Features: 19
├── Operational & Core Gym Features: 15 (100% cataloged from Codebase A & B)
├── New SaaS Platform Features:        4 (Tenancy, Super Admin, B2B Billing, AI Coach)
├── Status:
│   ├── Phase 1 Baseline Auth:  2 In Progress (Breeze / Fortify baseline installed)
│   ├── Scheduled for Phases:  17 Planned
│   └── Retired / Omitted:      0 (Strict Zero-Omission Invariant)
```
