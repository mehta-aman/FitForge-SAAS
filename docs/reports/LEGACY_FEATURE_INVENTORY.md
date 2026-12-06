# FitForge: Legacy Feature Inventory (Complete Discovered Catalog)

**Document Reference:** `docs/LEGACY_FEATURE_INVENTORY.md`  
**Classification:** Authoritative Parity Catalog across Codebase A and Codebase B  
**Author:** Lead Software Architect & Security Engineer  
**Date:** November 11, 2026  
**Status:** Baseline Complete (Zero-Omission Invariant)  

---

## 1. Feature Identification & Taxonomy

All existing features from:
- **Codebase A (Operational Gym System):** `~/Downloads/GYM-Management-System-using-PHP` (`gymdb` schema)
- **Codebase B (Fitness Tracker):** `~/Desktop/web_d/fitforge` (`fitforlife` schema)

have been audited, cataloged, and assigned immutable Feature IDs.

---

### Module 1: Tenancy & Gym Management (`GYM-xxx`)

#### GYM-001: Gym Profile & Branding Configuration
- **Original Project:** Codebase A (`tblgyms`, `gym/include/settings.php`) & Codebase B (`gyms`, `Gym.php`)
- **Description:** Configuration of gym identity, name, slug, tagline, logo, favicon, address, business hours, and currency symbol.
- **Business Rules:** Slug must be globally unique; primary color and currency default to INR / ₹ if unset.
- **Database Tables:** `tblgyms` (`gym_name`, `slug`, `logo`, `currency_symbol`, `status`), `gyms` (`name`, `timings`, `dynamic_qr_enabled`).
- **Routes / Endpoints:** Codebase A: `gym/admin/settings.php`; Codebase B: `owner/settings`.
- **Permissions:** Restricted strictly to `gym_owner` and `platform_super_admin`.
- **Classification:** **MERGE & IMPROVE** (Unify into `Tenancy` module with tenant CSS variables).
- **Target FitForge Module:** `app/Modules/Tenancy/Models/Gym.php`.
- **Verification Method:** Pest test verifying tenant branding injection and slug uniqueness.

---

### Module 2: Member Lifecycle & Access (`MEM-xxx`)

#### MEM-001: Member Registration & Onboarding
- **Original Project:** Codebase A (`gym/registration.php`) & Codebase B (`resources/views/auth/register.blade.php`)
- **Description:** Prospective gym members register accounts providing name, email, phone, gender, DOB, height, target weight, fitness goal.
- **Business Rules:** Email unique within tenant (`gym_id, email`); member status defaults to active; password hashed with modern Bcrypt.
- **Database Tables:** `tbluser` (`fname`, `lname`, `email`, `mobile`, `dob`, `gender`, `height`, `fitness_goal`), `users`.
- **Permissions:** Public / Unauthenticated visitor.
- **Classification:** **IMPROVE** (React/TypeScript onboarding wizard with mobile-first layout).
- **Target FitForge Module:** `app/Modules/Members/Controllers/MemberRegistrationController.php`.
- **Verification Method:** `tests/Feature/Auth/RegistrationTest.php`.

#### MEM-002: Unified Dual-Portal Authentication
- **Original Project:** Codebase A (`gym/login.php`)
- **Description:** Single login portal with dual auto-detection: automatically checks staff vs member credentials and routes to appropriate control center.
- **Business Rules:** Redirects `gym_owner` to executive dashboard, `floor_staff` to scanner, `member` to routine dashboard.
- **Database Tables:** `tbladmin`, `tbluser`, `tbl_login_attempts`.
- **Permissions:** Public visitor.
- **Classification:** **PRESERVE & IMPROVE** (Fortify / Breeze unified session router).
- **Target FitForge Module:** `app/Modules/Identity/Controllers/AuthenticatedSessionController.php`.
- **Verification Method:** Pest test verifying role-directed post-login redirects.

#### MEM-003: Staff Registration & Approval Queue
- **Original Project:** Codebase B (`app/Http/Controllers/OwnerStaffController.php`, `EnsureApproved.php`)
- **Description:** Staff members apply for specific roles (`manager`, `trainer`, `floor_trainer`); access is quarantined until owner approves.
- **Business Rules:** Pending staff redirected to `awaiting-approval`; rejected staff sessions destroyed.
- **Database Tables:** `users` (`role`, `approval_status`, `requested_role`, `approved_by`, `approved_at`).
- **Permissions:** Owner-only for approval action.
- **Classification:** **PRESERVE** (Maintain existing approved/pending/rejected state machine).
- **Target FitForge Module:** `app/Modules/Workforce/Controllers/StaffApprovalController.php`.
- **Verification Method:** Pest test verifying approval gating and middleware rejection.

---

### Module 3: Memberships, Passes & Lifecycle (`MEMB-xxx`)

#### MEMB-001: Tiered Membership Package Catalog
- **Original Project:** Codebase A (`tbladdpackage`, `tblpackage`, `tblcategory`, `gym/admin/memberships.php`)
- **Description:** Catalog of fitness plans classified by categories (Basic, Premium, Elite) with configurable duration (1–12 months) and pricing.
- **Business Rules:** Gym-specific pricing; inactive packages cannot be booked by members.
- **Database Tables:** `tbladdpackage` (`titlename`, `PackageDuratiobn`, `Price`, `category`, `status`).
- **Permissions:** `gym_owner` or `gym_manager` with `manage_packages` permission.
- **Classification:** **IMPROVE** (Eloquent `MembershipPlan` with duration casts and active scopes).
- **Target FitForge Module:** `app/Modules/Memberships/Models/MembershipPlan.php`.
- **Verification Method:** Pest feature test for plan CRUD and tenant scoping.

#### MEMB-002: Member Pass State Machine (Active, Scheduled, Frozen, Expired)
- **Original Project:** Codebase A (`gym/include/membership_engine.php`, `tbl_memberships`, `tbl_membership_freezes`)
- **Description:** Automated state machine managing pass lifecycle: active pass, early renewal queued as scheduled, freeze duration extension, expiration fallback.
- **Business Rules:** Early renewal starts only when current active pass ends; freeze extends pass expiry date by approved days.
- **Database Tables:** `tbl_memberships` (`user_id`, `plan_id`, `start_date`, `end_date`, `status`, `freeze_reason`).
- **Permissions:** Server-side engine + Staff manual freeze action.
- **Classification:** **PRESERVE & IMPROVE** (Encapsulate in `MembershipLifecycleEngine` domain service).
- **Target FitForge Module:** `app/Modules/Memberships/Services/MembershipLifecycleEngine.php`.
- **Verification Method:** Pest test covering early renewals, freezes, and midnight expiration job.

---

### Module 4: Finance, Cash Flow & Refunds (`FIN-xxx`)

#### FIN-001: Itemized Invoices & Transaction Receipts
- **Original Project:** Codebase A (`tblpayment`, `tblbooking`, `gym/receipt.php`, `gym/booking-details.php`)
- **Description:** Generates printable/downloadable itemized receipts with booking reference, payment method (Cash, UPI, Card), partial balance dues, and member details.
- **Business Rules:** Members can only view receipts belonging to their own account; amounts immutable once logged.
- **Database Tables:** `tblpayment`, `tblbooking` (`bookingID`, `package_id`, `paymentType`, `price`).
- **Permissions:** Member (own receipt), Staff/Owner (gym-wide receipts).
- **Classification:** **IMPROVE** (React printable component + async PDF generator).
- **Target FitForge Module:** `app/Modules/Finance/Models/PaymentTransaction.php`.
- **Verification Method:** Pest test asserting IDOR denial when Member A accesses Member B's receipt.

#### FIN-002: Restricted Manager Refund Workflow (Owner-Only Approval)
- **Original Project:** Codebase A (`tblrefund_requests`, `gym/admin/refunds.php`, `gym/admin/booking-history-details.php`)
- **Description:** Managers cannot execute direct payouts. They submit a refund request with justification notes; Gym Owner reviews, approves, and executes payout.
- **Business Rules:** Direct payout execution strictly denied to managers; full audit trail recorded in `tbl_policy_audit_log`.
- **Database Tables:** `tblrefund_requests` (`payment_id`, `requested_by`, `approved_by`, `status`, `refund_amount`, `reason`).
- **Permissions:** Manager submits; Owner approves and executes.
- **Classification:** **PRESERVE STRICTLY** (Owner-only financial security boundary).
- **Target FitForge Module:** `app/Modules/Finance/Services/RefundWorkflowService.php`.
- **Verification Method:** Pest test asserting 403 Forbidden when manager attempts direct refund execution.

---

### Module 5: Attendance & QR Check-In (`ATT-xxx`)

#### ATT-001: In-App Camera QR Scanner & Kiosk Check-In
- **Original Project:** Codebase A (`gym/scan.php`, `gym/checkin.php`) & Codebase B (`AttendanceController.php`, `attendance/scan.blade.php`)
- **Description:** Member scans gym QR poster using in-app camera or self-check-in station; system verifies token and records check-in.
- **Business Rules:** Enforces 10-minute cooldown to prevent duplicate double-tap check-ins; validates active membership pass status.
- **Database Tables:** `tbl_attendance`, `attendances` (`user_id`, `gym_id`, `date`, `check_in_time`).
- **Permissions:** Member (own camera), Staff (kiosk mode).
- **Classification:** **MERGE & IMPROVE** (HTML5 QR Scanner React component + atomic Redis lock).
- **Target FitForge Module:** `app/Modules/Operations/Controllers/AttendanceScanController.php`.
- **Verification Method:** Pest test for token validation, duplicate prevention, and pass status check.

#### ATT-002: Printable Common Gym QR Poster
- **Original Project:** Codebase A (`gym/admin/attendance.php`)
- **Description:** Generates printable high-resolution poster with gym branding and static QR code for front-desk wall mounting.
- **Business Rules:** Encodes gym's unique `qr_token` with anti-tamper hash.
- **Permissions:** `gym_owner`, `gym_manager`.
- **Classification:** **PRESERVE** (Vector SVG / HTML printable poster).
- **Target FitForge Module:** `app/Modules/Operations/Services/QrPosterService.php`.
- **Verification Method:** Pest test verifying token match against gym record.

---

### Module 6: Lost & Found Portal (`LOF-xxx`)

#### LOF-001: Lost & Found Reporting, Gallery & Claim Release
- **Original Project:** Codebase A (`tbl_lost_found`, `gym/lost-found.php`, `gym/admin/lost-found.php`)
- **Description:** Members report lost/found items with photo uploads; gallery requires member login; staff marks claims and records collector ID.
- **Business Rules:** Photo upload sanitized (randomized filename, MIME check); status transitions: `reported` -> `claimed` -> `disposed`.
- **Database Tables:** `tbl_lost_found` (`item_name`, `category`, `image_path`, `status`, `claimed_by`, `found_date`).
- **Permissions:** Member reports and views gallery; Staff updates status.
- **Classification:** **PRESERVE & IMPROVE** (Port to modern Inertia React gallery).
- **Target FitForge Module:** `app/Modules/Operations/Models/LostFoundItem.php`.
- **Verification Method:** Pest test verifying file upload sanitization and claim workflow.

---

### Module 7: Fitness, Workouts & Biometrics (`FIT-xxx` & `PROG-xxx`)

#### FIT-001: Exercise Library & Categorization
- **Original Project:** Codebase B (`app/Models/Exercise.php`, `ExerciseController.php`, `ExerciseSeeder.php`)
- **Description:** Catalog of predefined and user/gym custom exercises categorized by muscle groups (Chest, Back, Legs, Core, etc.) and difficulty.
- **Business Rules:** Global exercises accessible to all gyms; custom gym exercises scoped to `gym_id`.
- **Database Tables:** `exercises` (`name`, `muscle_group`, `secondary_muscle_group`, `difficulty`, `video_url`).
- **Permissions:** Read: all authenticated users; Create custom: staff/owner.
- **Classification:** **PRESERVE & IMPROVE** (Paginated React grid with muscle filter chips).
- **Target FitForge Module:** `app/Modules/Fitness/Models/Exercise.php`.
- **Verification Method:** Pest test verifying tenant scoping and global fallback.

#### FIT-002: Workout Routine Builder & Day Schedules
- **Original Project:** Codebase A (`tbl_workout_plans`, `gym/user-dashboard.php`) & Codebase B (`workouts`, `workout_exercises`, `WorkoutController.php`)
- **Description:** Daily and weekly workout splits; assign exercises with target sets, reps, weight, and rest intervals.
- **Business Rules:** Members can follow preset routines or build custom splits; dashboard highlights today's active schedule.
- **Database Tables:** `tbl_workout_presets`, `workouts`, `workout_exercises` (`sets`, `reps`, `rest_time`).
- **Permissions:** Member (own workouts), Coach (assigned members).
- **Classification:** **MERGE & IMPROVE** (Interactive drag-and-drop React builder).
- **Target FitForge Module:** `app/Modules/Fitness/Controllers/WorkoutRoutineController.php`.
- **Verification Method:** Pest test verifying multi-day split creation and routine items.

#### PROG-001: Biometrics, Measurements & Body Condition Tracking
- **Original Project:** Codebase A (`tbl_member_measurements`) & Codebase B (`measurements`, `body_condition`, `MeasurementController.php`)
- **Description:** Historical tracking of weight, body fat %, muscle mass, chest, waist, hips, and progress photo logs.
- **Business Rules:** Never overwrites historical entries; stores historical logs with timestamps for trend charting.
- **Database Tables:** `tbl_member_measurements`, `measurements` (`weight`, `muscle_mass`, `waist`, `chest`, `date`).
- **Permissions:** Member (own data), Assigned Coach.
- **Classification:** **PRESERVE & IMPROVE** (ApexCharts / Chart.js React biometric trend graphs).
- **Target FitForge Module:** `app/Modules/Fitness/Models/Measurement.php`.
- **Verification Method:** Pest test verifying chronological biometric persistence and trend queries.

#### PROG-002: Habit Streaks, Goals & Workout Reminders
- **Original Project:** Codebase B (`goals`, `streaks`, `reminders`, `StreakController.php`, `GoalController.php`)
- **Description:** Member streak counting for consecutive gym visits, fitness goal target dates, and automated email/push workout reminders.
- **Business Rules:** Streak increments on valid check-in; resets if gap > 2 days without approved rest day.
- **Database Tables:** `streaks`, `goals`, `reminders`.
- **Permissions:** Member.
- **Classification:** **PRESERVE** (Port from Codebase B).
- **Target FitForge Module:** `app/Modules/Fitness/Models/Streak.php`.
- **Verification Method:** Pest test verifying streak increment on attendance scan.
