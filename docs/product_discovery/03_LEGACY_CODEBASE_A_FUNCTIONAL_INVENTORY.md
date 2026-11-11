# FITFORGE PRODUCT DISCOVERY
# 03. Legacy Codebase A: Functional & Operational Inventory

- **Document ID:** `FITFORGE-DISC-003`
- **Classification:** Forensic Functional Inventory — Operational Gym Management System
- **Repository Location:** `/Users/amanmehta/Downloads/GYM-Management-System-using-PHP`
- **Database Engine:** MySQL 9.3.0 / InnoDB (`gymdb`) — 26 Relational Tables
- **Runtime Stack:** Procedural PHP 8.4 + PDO + Custom Apple iOS Glassmorphism Engine
- **Discovery Date:** 2026-11-11
- **Status:** Complete Read-Only Source Audit

---

## 1. Executive Summary & Architecture Baseline

Codebase A is an operational gym management platform designed for multi-tier gym management. Originally derived from a procedural PHP system, it underwent significant evolution during prior development cycles:
1. **iOS Glassmorphism UI Engine:** Completely overhauled with `backdrop-filter: blur(28px)`, 28px continuous squircle curvature, and dynamic mesh gradients (`gym/css/ios-glass.css`, `gym/admin/css/ios-admin-glass.css`).
2. **28-Permission Granular RBAC:** Complete role-based access control with individual employee permission overrides (`tbl_permissions`, `tbl_admin_permissions`).
3. **Cash Flow & Restricted Refunds:** Itemized transaction ledgers (`tblpayment`), partial dues calculation, and a multi-step refund governance workflow (`tblrefund_requests`).
4. **Automated Membership Lifecycle:** Pass state engine (`Active`, `Scheduled`, `Frozen`, `Expired`) with freeze extension arithmetic (`tbl_memberships`, `tbl_membership_freezes`).
5. **Contactless Attendance & Kiosk:** Front-desk poster generator, in-app HTML5 camera QR scanner (`gym/scan.php`), kiosk station, and duplicate double-tap check-in cooldowns (`tbl_attendance`).
6. **Lost & Found Incident System:** Complete gallery, photo sanitization, and release tracking (`tbl_lost_found`).

---

## 2. Complete Database Schema Taxonomy (26 Tables)

| # | Table Name | Primary Purpose | Key Columns & Foreign Keys |
| :-: | :--- | :--- | :--- |
| **1** | `tbladmin` | Staff accounts & roles | `id`, `name`, `email`, `password`, `role` (`owner`, `manager`, `trainer`, `floor_staff`), `status` (`approved`, `pending`, `rejected`), `trainer_id`, `gym_id`. |
| **2** | `tbluser` | Member profiles & biometrics | `id`, `fname`, `lname`, `email`, `mobile`, `password`, `dob`, `gender`, `height`, `current_weight`, `target_weight`, `fitness_goal`, `activity_level`, `unit_preference`, `emergency_contact`, `status`, `gym_id`. |
| **3** | `tblgyms` | Gym tenant branding | `id`, `gym_name`, `slug`, `tagline`, `logo`, `favicon`, `currency_symbol`, `address`, `phone`, `email`, `status`. |
| **4** | `tblcategory` | Package classifications | `id`, `category_name`, `status`, `created_date`. |
| **5** | `tblpackage` | Package duration types | `id`, `PackageName`, `created_date`. |
| **6** | `tbladdpackage` | Tiered pricing catalog | `id`, `titlename`, `category`, `PackageType`, `PackageDuratiobn` (months), `Price`, `uploadresult` (image), `Description`, `status`, `gym_id`. |
| **7** | `tblbooking` | Member booking records | `id`, `package_id`, `userid`, `bookingdate`, `paymentType` (`Full Payment`, `Partial Payment`, NULL), `price`, `status`, `gym_id`. |
| **8** | `tblpayment` | Individual payment transactions | `id`, `bookingID`, `paymentType`, `payment` (amount), `payment_method` (`Cash`, `Card`, `UPI`), `reference_number`, `notes`, `payment_date`, `collected_by_admin_id`, `gym_id`. |
| **9** | `tblrefund_requests` | Refund application queue | `id`, `payment_id`, `booking_id`, `requested_by`, `approved_by`, `status` (`pending`, `approved`, `rejected`), `refund_amount`, `reason`, `rejection_reason`, `created_at`, `updated_at`, `gym_id`. |
| **10**| `tbl_attendance` | Member check-in logs | `id`, `user_id`, `checkin_time`, `checkout_time`, `checkin_method` (`qr_scan`, `manual`, `kiosk`), `notes`, `gym_id`. |
| **11**| `tbl_lost_found` | Lost & found claims | `id`, `item_type` (`lost`, `found`), `item_name`, `category`, `description`, `location_found`, `date_occurred`, `image_path`, `status` (`reported`, `handed_to_desk`, `claimed`, `returned`, `disposed`), `reported_by_id`, `claimed_by_id`, `released_by_admin_id`, `gym_id`. |
| **12**| `tbl_member_measurements`| Biometrics history | `id`, `user_id`, `weight`, `body_fat`, `muscle_mass`, `chest`, `waist`, `hips`, `biceps`, `date_measured`, `notes`, `gym_id`. |
| **13**| `tbl_memberships` | Active pass state machine | `id`, `user_id`, `plan_id`, `start_date`, `end_date`, `status` (`active`, `scheduled`, `frozen`, `expired`, `cancelled`), `freeze_reason`, `freeze_start`, `freeze_end`, `gym_id`. |
| **14**| `tbl_membership_freezes` | Membership freeze logs | `id`, `membership_id`, `start_date`, `end_date`, `days_extended`, `reason`, `approved_by`, `created_at`, `gym_id`. |
| **15**| `tbl_workout_plans` | Member routine assignments | `id`, `user_id`, `day_of_week`, `workout_title`, `exercises` (JSON/text), `trainer_id`, `gym_id`. |
| **16**| `tbl_workout_presets` | Gym routine templates | `id`, `preset_name`, `category`, `difficulty`, `split_days`, `exercises` (JSON), `created_by`, `gym_id`. |
| **17**| `tbl_trainers` | Coach profiles & specialties | `id`, `admin_id`, `specialization`, `bio`, `hourly_rate`, `gym_id`. |
| **18**| `tbl_member_trainers` | Coach-to-member bindings | `id`, `user_id`, `trainer_id`, `start_date`, `status`, `gym_id`. |
| **19**| `tbl_permissions` | 28 granular permissions | `id`, `permission_key`, `category`, `label`, `description`, `is_owner_only`. |
| **20**| `tbl_roles` | System roles catalog | `id`, `role_key`, `role_name`, `description`. |
| **21**| `tbl_role_permissions` | Default role permissions | `id`, `role_key`, `permission_key`. |
| **22**| `tbl_admin_permissions` | Custom per-staff overrides | `id`, `admin_id`, `permission_key`, `is_granted` (`0` or `1`), `updated_at`. |
| **23**| `tbl_settings` | Gym key-value settings | `id`, `setting_key`, `setting_value`, `gym_id`. |
| **24**| `tbl_policy_audit_log` | Financial & policy changes | `id`, `setting_key`, `old_value`, `new_value`, `changed_by_admin_id`, `ip_address`, `created_at`, `gym_id`. |
| **25**| `tbl_login_attempts` | Brute-force protection | `id`, `ip_address`, `email`, `attempt_time`, `is_successful`. |
| **26**| `tbl_notifications` | Push & in-app alerts | `id`, `user_id`, `title`, `message`, `is_read`, `created_at`. |

---

## 3. Detailed Functional Modules & Implementation References

### 3.1 Authentication & Dual-Portal Routing
- **Source Scripts:** `gym/login.php`, `gym/include/security.php`, `gym/admin/login.php`.
- **Behavioral Logic:**
  - A unified login form accepts email and password.
  - Automatically queries `tbladmin` first; if matched and role is staff, checks `tbladmin.status === 'approved'`. If pending, displays approval wait notice; if approved, initializes staff session (`$_SESSION['adminid']`, `$_SESSION['role']`) and redirects to `gym/admin/index.php`.
  - If not found in `tbladmin`, queries `tbluser`. If matched, establishes member session (`$_SESSION['uid']`) and redirects to `gym/user-dashboard.php`.
  - Implements **Zero-Downtime Rehash**: checks `password_verify()` first; if false, checks `hash_equals(md5($password), $hash)`. If matched, transparently upgrades the stored hash to modern Bcrypt (`PASSWORD_DEFAULT`).

### 3.2 Tiered Memberships, Pricing & Pass Lifecycles
- **Source Scripts:** `gym/admin/add-package.php`, `gym/admin/manage-post.php`, `gym/admin/memberships.php`, `gym/include/membership_engine.php`.
- **Behavioral Logic:**
  - Packages defined with Category (e.g., Strength, Cardio, CrossFit), Duration in months (1, 3, 6, 12), Price, Description, and photo banner.
  - Automated Pass State Machine:
    - **`active`:** Currently valid pass within start and end dates.
    - **`scheduled`:** Member purchases an early renewal while an active pass is running. The new pass start date is set to `active_pass.end_date + 1 day`.
    - **`frozen`:** Membership put on medical or travel freeze. `end_date` is extended by the number of frozen days upon unfreezing.
    - **`expired`:** Pass end date has passed; automatically downgraded.

### 3.3 Cash Flow, Partial Installments & Restricted Refunds
- **Source Scripts:** `gym/admin/booking-history.php`, `gym/admin/booking-history-details.php`, `gym/admin/refunds.php`, `gym/receipt.php`.
- **Behavioral Logic:**
  - **Payment Collection:** Admin opens "Take Action" on a booking. If booking status is unpaid or partial, admin logs installment amount, payment method (Cash, Card, UPI), and reference number.
  - **Dynamic Balance Calculation:** `Remaining Balance = Plan Price - SUM(tblpayment.payment)`. When remaining balance equals 0, booking automatically transitions to `Full Payment`.
  - **Option A Restricted Refund Workflow:**
    1. Operations Manager cannot disburse cash. Manager submits a refund request via `tblrefund_requests` documenting reason and amount.
    2. Only Gym Owner (`is_owner() === true`) sees the "Approve & Execute Refund" button.
    3. Upon owner execution, refund deduction is recorded in `tblpayment`, the pass is cancelled or prorated, and an immutable log is recorded in `tbl_policy_audit_log`.

### 3.4 Contactless QR Attendance Station & Scanner
- **Source Scripts:** `gym/scan.php`, `gym/checkin.php`, `gym/admin/attendance.php`.
- **Behavioral Logic:**
  - In-app camera scanner (`gym/scan.php`) utilizes HTML5 camera stream to decode gym poster QR code.
  - Submits decoded token via AJAX to `gym/checkin.php`.
  - Validates:
    1. Member has an `active` pass in `tbl_memberships`.
    2. Enforces **10-minute duplicate cooldown** against `tbl_attendance` to prevent accidental double scans.
  - Kiosk Check-In Station (`admin/attendance.php?kiosk=1`): Full-screen reception kiosk where members type their Member Code or flash their personal QR code.
  - Printable Poster Generator: Generates high-res printable poster with gym logo and anti-tamper QR code for front-desk wall mounting.

### 3.5 Staff Hierarchy & Granular RBAC
- **Source Scripts:** `gym/admin/staff.php`, `gym/admin/settings.php`, `gym/admin/include/rbac.php`.
- **Behavioral Logic:**
  - 4 Built-in Roles: `owner` (Full fiscal & administrative authority), `manager` (Operational management), `trainer` (Assigned clients & workouts), `floor_staff` (Desk check-ins).
  - 28 Granular Permissions in `tbl_permissions` categorized into: Financial (11 owner-only), Memberships (6), Refunds (5), Operations (3), Attendance (3).
  - Custom Per-Staff Overrides: In `admin/settings.php`, the owner can toggle individual permissions for any employee (`is_granted = 1` or `0`), stored in `tbl_admin_permissions`.

### 3.6 Lost & Found Management
- **Source Scripts:** `gym/lost-found.php`, `gym/admin/lost-found.php`.
- **Behavioral Logic:**
  - Member Portal: Members report misplaced items with descriptions, category, location, and optional photo upload. Gallery displays found items awaiting claim.
  - Photo Sanitization: Uploaded images are validated for MIME type (`image/jpeg`, `image/png`, `image/webp`), sanitized with unique UUID filenames, and restricted to 5MB.
  - Claim Release Workflow: Staff inspects claimant's identity, logs claim details, and marks status as `returned` with staff admin ID stamped in `released_by_admin_id`.
