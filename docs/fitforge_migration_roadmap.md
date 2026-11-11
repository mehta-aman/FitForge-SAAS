# FITFORGE MIGRATION ROADMAP & PHASE SPECIFICATION
## Phased Implementation Plan: Bringing 100% Verified Legacy PHP Functionality into Laravel 13

- **Document ID:** `FITFORGE-ROADMAP-001`
- **Assessment Date:** 2026-11-11
- **Architecture:** Laravel 13 Modular Monolith + React 19 + Inertia 3.0 + MySQL `fitforge_dev`

---

## 1. Ordered Migration Phase Timeline

```mermaid
flowchart TD
    P3["Phase 3: Identity & Tenancy Baseline (COMPLETED)"] --> P4["Phase 4: Core Gym & Membership Lifecycle Engine"]
    P4 --> P5["Phase 5: Financial Systems, Invoicing & Option A Refunds"]
    P5 --> P6["Phase 6: Attendance Kiosk, QR Hardware & Live Stream"]
    P6 --> P7["Phase 7: Workforce, Granular Overrides & Coach Assignment"]
    P7 --> P8["Phase 8: Fitness Engine, Presets & Biometric Progress"]
    P8 --> P9["Phase 9: Front Desk, Lost & Found, and Reports Hub"]
    P9 --> P10["Phase 10: Production Verification & Zero-Downtime Migration"]
```

---

## 2. Phase-by-Phase Technical Specifications

### Phase 4: Core Gym & Membership Lifecycle Engine
- **Objectives:** Implement early renewals, medical/vacation freeze extensions, and automated unfreeze cron jobs.
- **Source PHP References:** `gym/include/membership_engine.php`, `gym/admin/memberships.php`, `gym/admin/plans.php`.
- **Existing Laravel Implementation to Preserve:** `Booking.php`, `Package.php`, `MembershipFreeze.php`, `dashboard.tsx` (`#memberships`).
- **Missing Functionality to Implement:**
  1. `MembershipRenewalService`: Calculates chained start/end dates preserving remaining active days.
  2. `FreezeMembershipService`: Validates maximum freeze days policy and recalculates pass expiry upon unfreezing.
  3. `membership:process-freezes` Artisan command to automatically unfreeze passes whose `end_date <= today`.
- **Database Schema Changes:** None required (tables already created in Phase 3).
- **Security Implications:** Member cannot self-freeze beyond gym policy limits without staff override.
- **Pest Tests:** `MembershipLifecycleTest.php` (12 assertions).
- **Acceptance Criteria:** A frozen pass extends the member's expiry date by the exact number of frozen days upon unfreezing.

---

### Phase 5: Financial Systems, Invoicing & Option A Refunds
- **Objectives:** Implement printable PDF receipt generator, initial payment threshold policy enforcement, and complete Option A refund disbursement.
- **Source PHP References:** `gym/admin/receipt.php`, `gym/receipt.php`, `gym/admin/refunds.php`, `gym/admin/booking-history-details.php`.
- **Existing Laravel Implementation to Preserve:** `Payment.php`, `RefundRequest.php`, `DashboardController::recordPayment`, `DashboardController::handleRefund`.
- **Missing Functionality to Implement:**
  1. `ReceiptGeneratorService`: Produces printable HTML/PDF invoices with tax breakup, receipt numbers (`REC-YYYY-XXXX`), and QR verification.
  2. Server-side validation enforcing `initial_payment_min_percent` in `RecordPaymentRequest`.
  3. Automatic deduction of approved refund amounts from booking refundable balances.
- **Security Implications:** Enforce immutable Option A boundary: Managers can never access gross revenue ledgers or club dues reports.
- **Pest Tests:** `OptionAFinancialPolicyTest.php`, `ReceiptGenerationTest.php` (18 assertions).
- **Acceptance Criteria:** Manager attempting to view `/admin/financial/ledger` receives HTTP 403; Owner can disburse refunds and generate receipts.

---

### Phase 6: Attendance Kiosk, QR Hardware & Live Headcount
- **Objectives:** Connect physical USB barcode scanners, audio chime feedback, and auto-checkout queue jobs.
- **Source PHP References:** `gym/checkin.php`, `gym/scan.php`, `gym/admin/gym-qr.php`.
- **Existing Laravel Implementation to Preserve:** `kiosk.tsx`, `DashboardController::checkIn`, `Attendance.php`.
- **Missing Functionality to Implement:**
  1. Video stream hook in `kiosk.tsx` for physical USB/built-in webcams using `@zxing/library`.
  2. `attendance:auto-checkout` scheduled job: Marks members checked-out after `kiosk_auto_checkout_hours` (default 2 hours).
  3. Printable Gym QR Poster download route (`/api/gym/qr-poster/download`).
- **Pest Tests:** `AttendanceKioskApiTest.php` (10 assertions).
- **Acceptance Criteria:** Fast QR check-in succeeds in <100ms and updates floor headcount in real time.

---

### Phase 7: Workforce, Granular Overrides & Coach Assignment
- **Objectives:** Complete individual employee permission override UI modal and coach-to-client assignment roster.
- **Source PHP References:** `gym/admin/staff.php`, `gym/admin/trainers.php`, `tbl_member_trainers`.
- **Existing Laravel Implementation to Preserve:** Spatie Teams configuration, `EmployeeProfile.php`.
- **Missing Functionality to Implement:**
  1. `StaffPermissionsModal.tsx`: Categorized 28-permission list with 3-way dropdown overrides (Role Default, Explicit Grant, Explicit Deny).
  2. `ClientCoachAssignmentService`: Assigns members to trainers for workout and nutrition monitoring.
- **Security Implications:** Owner-only financial permissions remain locked and non-overridable even in the individual staff editor.
- **Pest Tests:** `StaffOverridesSecurityTest.php` (15 assertions).
- **Acceptance Criteria:** Overriding a permission for a front-desk staff member updates their access immediately without elevating their financial visibility.

---

### Phase 8: Fitness Engine, Workout Presets & Biometrics
- **Objectives:** Seed full 100+ exercise catalog from Codebase A and implement progress tracking charts.
- **Source PHP References:** `gym/include/exercise_catalog.php`, `gym/include/workout_presets.php`, `gym/include/fitness_metrics.php`.
- **Existing Laravel Implementation to Preserve:** `Workout.php`, `Exercise.php`, `Measurement.php`, `dashboard.tsx` (`#fitness`).
- **Missing Functionality to Implement:**
  1. Complete exercise library seeder importing all 100+ movements with muscle groups and instructions.
  2. Interactive measurement chart plotting weight, body fat %, and waist circumference history over time.
  3. BMI & body composition calculation helper in TypeScript.
- **Pest Tests:** `FitnessWorkoutProgressTest.php` (12 assertions).
- **Acceptance Criteria:** Member can view their assigned routine, check off completed sets, and review biometrics trend charts.

---

### Phase 9: Front Desk, Lost & Found, and Reports Hub
- **Objectives:** Complete lost and found claim verification drawer and CSV export engine for administrative reports.
- **Source PHP References:** `gym/admin/lost-found.php`, `gym/admin/reports.php`, `gym/admin/report-dues.php`, `gym/admin/report-expirations.php`.
- **Existing Laravel Implementation to Preserve:** `LostAndFound.php`, `lost_and_found` table, `dashboard.tsx`.
- **Missing Functionality to Implement:**
  1. Claim verification modal: records `claimed_by_name`, verification ID, and timestamp.
  2. `ExportController`: Streams CSV exports for dues reports, membership expirations, and attendance logs.
- **Pest Tests:** `ReportsAndExportTest.php` (8 assertions).
- **Acceptance Criteria:** Owner can download a CSV dues report with matching balances.

---

### Phase 10: Production Verification & Zero-Downtime Data Migration
- **Objectives:** Execute automated historical ETL script importing legacy members, bookings, and payments from `gymdb` into `fitforge_dev`.
- **Dependencies:** Completion of Phases 4 through 9.
- **Verification:** Run comprehensive 100+ assertion Pest test suite; verify zero revenue discrepancies and zero broken foreign keys.
