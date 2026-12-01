# COMPLETE LEGACY SOURCE CODE INVENTORY & ENDPOINT REGISTRY
## Granular File-by-File Catalog of Codebase A (PHP 8.4) & Codebase B (Laravel 12)

- **Document ID:** `FITFORGE-BLUEPRINT-01`
- **Assessment Scope:** Exhaustive Inventory of Legacy Source A and Legacy Source B
- **Codebase A Path:** `/Users/amanmehta/Downloads/GYM-Management-System-using-PHP`
- **Codebase B Path:** `/Users/amanmehta/Desktop/web_d/fitforge`
- **Database Schemas:** `gymdb` (26 tables) & `fitforlife` (16 tables)
- **Status:** READ-ONLY AUDIT COMPLETE

---

## 1. Codebase A — Administrator Console Scripts (`gym/admin/`)

This directory contains the administrative, financial, operational, and staff console for gym staff.

| # | File Path | Primary Responsibility & Logic | HTTP Methods | Auth / RBAC Level | DB Tables Touched | Key Parameters & Form Fields |
|---|---|---|---|---|---|---|
| 1 | `gym/admin/index.php` | Control Center KPI dashboard: active members, daily attendance, month-to-date revenue, pending dues, expiring passes. | GET | Admin Session (`adminid`), `view_financials` for revenue card | `tbluser`, `tblbooking`, `tblpayment`, `tbl_attendance`, `tblpackage` | None (reads aggregated counts) |
| 2 | `gym/admin/login.php` | Staff authentication with bcrypt/MD5 fallback, session initialization, failed attempt throttling. | GET, POST | Public | `tbladmin`, `tbl_login_attempts` | `username`, `password`, `csrf_token` |
| 3 | `gym/admin/logout.php` | Session destruction, auth token revocation, audit logging. | GET | Authenticated | `tbladmin` | None |
| 4 | `gym/admin/members.php` | Member directory listing with search, membership status badge, phone, registration date. | GET | `view_members` | `tbluser`, `tbl_memberships`, `tbladdpackage` | `search`, `status_filter`, `page` |
| 5 | `gym/admin/member-create.php` | Rapid front-desk member onboarding: personal details, pass selection, initial payment deposit. | GET, POST | `manage_members` | `tbluser`, `tblbooking`, `tblpayment`, `tbl_memberships` | `fname`, `lname`, `email`, `mobile`, `gender`, `package_id`, `paid_amount`, `payment_method` |
| 6 | `gym/admin/member-profile.php` | Detailed coaching sheet: profile info, membership history, Rule A freeze/unfreeze actions, Rule B early renewal, biometric records. | GET, POST | `view_member_profile`, `manage_freezes` | `tbluser`, `tbl_memberships`, `tbl_membership_freezes`, `tbl_member_measurements`, `tblpayment` | `uid`, `action` (`freeze`, `unfreeze`, `renew`), `freeze_start`, `freeze_end`, `reason` |
| 7 | `gym/admin/memberships.php` | Active pass lifecycle management: status filtering, bulk freeze, manual expiry adjustment. | GET, POST | `manage_plans`, `manage_freezes` | `tbl_memberships`, `tbluser`, `tbladdpackage` | `status`, `member_id`, `action` |
| 8 | `gym/admin/plans.php` | Public & private membership package catalog: tier cards, pricing, duration, perks, active status toggle. | GET, POST | `manage_plans` | `tbladdpackage`, `tblcategory`, `tblpackage` | `toggle_status`, `package_id` |
| 9 | `gym/admin/plan-edit.php` | Detailed plan editor: package name, duration (months), base price, registration fee, discount, public toggle. | GET, POST | `manage_plans` | `tbladdpackage`, `tblcategory`, `tblpackage` | `id`, `titlename`, `category`, `packageduratiobn`, `price`, `reg_fee`, `discount`, `description` |
| 10 | `gym/admin/categories.php` | Plan category classifications (e.g., General Fitness, CrossFit, Personal Training). | GET, POST | `manage_categories` | `tblcategory` | `category_name`, `action` (`add`, `delete`) |
| 11 | `gym/admin/add-category.php` | Category creation endpoint (legacy redirect wrapper to `categories.php`). | GET, POST | `manage_categories` | `tblcategory` | `category` |
| 12 | `gym/admin/add-package.php` | Package type taxonomy (legacy package definition). | GET, POST | `manage_plans` | `tblpackage`, `tblcategory` | `category`, `packagename` |
| 13 | `gym/admin/add-post.php` | Legacy package creation wizard with category-to-type dynamic select. | GET, POST | `manage_plans` | `tbladdpackage` | `category`, `package`, `titlename`, `price`, `description` |
| 14 | `gym/admin/manage-post.php` | Legacy package listing and deletion table. | GET, POST | `manage_plans` | `tbladdpackage` | `del_id` |
| 15 | `gym/admin/edit-post.php` | Legacy plan update handler. | GET, POST | `manage_plans` | `tbladdpackage` | `post_id`, `price`, `description` |
| 16 | `gym/admin/ajaxfile.php` | Asynchronous AJAX endpoint returning packages filtered by category ID for dynamic selects. | POST | Staff Session | `tblpackage` | `category_id` |
| 17 | `gym/admin/bookings.php` | Transaction ledger overview with payment status breakdown (New, Partial, Full). | GET | `manage_bookings`, `financial.ledger` (Option A Owner) | `tblbooking`, `tbluser`, `tbladdpackage` | `filter`, `date_from`, `date_to` |
| 18 | `gym/admin/booking-history.php` | Comprehensive booking historical ledger with cross-table joins. | GET | `manage_bookings` (Option A Owner) | `tblbooking`, `tbluser`, `tbladdpackage`, `tblpayment` | `page`, `search` |
| 19 | `gym/admin/new-bookings.php` | Filtered ledger displaying unpaid bookings (`paymentType IS NULL`). | GET | `manage_bookings` | `tblbooking`, `tbluser` | None |
| 20 | `gym/admin/partial-payment-bookings.php` | Filtered ledger displaying partial payments with outstanding balances due. | GET | `manage_bookings` | `tblbooking`, `tblpayment`, `tbluser` | None |
| 21 | `gym/admin/full-payment-bookings.php` | Filtered ledger displaying 100% satisfied bookings. | GET | `manage_bookings` | `tblbooking`, `tblpayment`, `tbluser` | None |
| 22 | `gym/admin/booking-history-details.php` | Core payment recording action sheet: records partial/full installments, enforces balance invariant, calculates change. | GET, POST | `manage_bookings`, `financial.ledger` | `tblbooking`, `tblpayment`, `tbl_memberships` | `bookingid`, `payment`, `payment_type`, `payment_method`, `notes` |
| 23 | `gym/admin/receipt.php` | Formatted printable invoice receipt for staff display and browser print. | GET | Staff Session (Option A for general, Owner for all) | `tblbooking`, `tblpayment`, `tbluser`, `tbladdpackage` | `id` (booking ID) |
| 24 | `gym/admin/refunds.php` | Two-step refund workflow: Manager reviews requested refunds; Owner authorizes and executes disbursement with ledger deduction. | GET, POST | `refunds.view_assigned` (Manager), `refunds.approve` (Owner) | `tbl_refund_requests`, `tblpayment`, `tbl_memberships`, `tbl_policy_audit_log` | `action` (`request`, `approve`, `reject`), `refund_id`, `amount`, `reason` |
| 25 | `gym/admin/attendance.php` | Real-time attendance ledger, daily check-in logs, member search, manual check-in override. | GET, POST | `manage_attendance` | `tbl_attendance`, `tbluser`, `tbl_memberships` | `uid`, `manual_checkin`, `filter_date` |
| 26 | `gym/admin/gym-qr.php` | Printable vector/HTML reception poster generator with embedded secure gym QR token. | GET | Staff Session | `tblgyms`, `tbl_settings` | None |
| 27 | `gym/admin/lost-found.php` | Community incident operations: report found item at reception, review member claim proofs, release items to members. | GET, POST | `manage_lost_found` | `tbl_lost_found`, `tbluser` | `title`, `category`, `location_found`, `status`, `claim_id`, `action` (`release`, `archive`) |
| 28 | `gym/admin/staff.php` | Staff directory & hierarchy: onboarding staff accounts, approving pending coaches, assigning roles (`manager`, `trainer`, `floor_staff`). | GET, POST | `manage_staff` (Owner Only) | `tbladmin`, `tbl_roles`, `tbl_admin_permissions` | `name`, `email`, `role`, `status` (`approved`, `rejected`), `action` |
| 29 | `gym/admin/trainers.php` | Personal trainer management: coach bios, specialties, hourly rates, client assignment list. | GET, POST | `manage_staff` | `tbl_trainers`, `tbl_member_trainers`, `tbluser` | `trainer_id`, `user_id`, `action` (`assign`, `remove`) |
| 30 | `gym/admin/reports.php` | Centralized reporting landing hub with navigation to operational reports. | GET | Staff Session | Various | None |
| 31 | `gym/admin/report-booking.php` | Date-filtered booking and transaction volume generator with export capability. | GET, POST | `financial.reports` (Owner Only) | `tblbooking`, `tblpayment`, `tbladdpackage` | `from_date`, `to_date`, `export` |
| 32 | `gym/admin/report-registration.php` | Date-filtered member registration acquisition report. | GET, POST | Staff Session | `tbluser` | `from_date`, `to_date`, `export` |
| 33 | `gym/admin/report-dues.php` | Outstanding balance dues report with aging buckets and member contact numbers. | GET, POST | `financial.dues` (Owner Only) | `tblbooking`, `tblpayment`, `tbluser` | `min_due`, `aging_filter` |
| 34 | `gym/admin/report-expirations.php` | Membership pass expirations tracker filtered by 7, 14, and 30-day lookaheads. | GET, POST | Staff Session | `tbl_memberships`, `tbluser` | `range_days`, `status` |
| 35 | `gym/admin/settings.php` | Facility policy settings: minimum initial deposit policy (type & value), currency symbol, business hours, contact email. | GET, POST | `manage_settings` (Owner Only) | `tbl_settings`, `tbl_policy_audit_log` | `min_initial_payment_type`, `min_initial_payment_val`, `currency`, `gym_name` |
| 36 | `gym/admin/theme-settings.php` | Visual theme settings: primary brand color, dark/light mode preference, glassmorphic blur intensity. | GET, POST | `manage_settings` (Owner Only) | `tbl_settings` | `brand_color`, `glass_intensity` |
| 37 | `gym/admin/website-branding.php` | Public portal branding editor: logo image upload, hero banner upload, facility motto. | GET, POST | `manage_settings` (Owner Only) | `tbl_settings` | `logo`, `hero_image`, `tagline` |
| 38 | `gym/admin/website-content.php` | Public portal copy editor: about us text, feature amenity pills, trainer showcases, opening hours. | GET, POST | `manage_settings` (Owner Only) | `tbl_settings`, `tbl_website_features` | `about_text`, `features`, `opening_hours` |
| 39 | `gym/admin/notifications-hub.php` | Internal notification center: alerts for expiring passes, high dues, pending staff approvals, unverified claims. | GET | Staff Session | Various | `filter_type`, `mark_read` |
| 40 | `gym/admin/profile.php` | Staff user profile management: name, email, contact phone. | GET, POST | Authenticated Staff | `tbladmin` | `name`, `email`, `mobile` |
| 41 | `gym/admin/change-password.php` | Staff password update with current password verification. | GET, POST | Authenticated Staff | `tbladmin` | `old_password`, `new_password`, `confirm_password` |
| 42 | `gym/admin/register.php` | Staff self-registration endpoint (creates account in `pending` status awaiting Owner approval). | GET, POST | Public | `tbladmin` | `name`, `email`, `password`, `desired_role` |
| 43 | `gym/admin/view.php` | Quick modal view for member and booking details inspection. | GET | Staff Session | `tbluser`, `tblbooking` | `id`, `type` |

---

## 2. Codebase A — Public & Member Portal Scripts (`gym/`)

| # | File Path | Primary Responsibility & Logic | HTTP Methods | Auth Level | Key DB Operations |
|---|---|---|---|---|---|
| 1 | `gym/index.php` | Public gym landing page: hero slider, interactive pricing cards, facility amenities, member testimonials, instant booking trigger. | GET, POST | Public / Member | `SELECT tbladdpackage`, `INSERT tblbooking` |
| 2 | `gym/login.php` | Unified dual authentication portal auto-detecting admin vs member credentials with redirect intent saving. | GET, POST | Public | `SELECT tbluser`, `SELECT tbladmin` |
| 3 | `gym/registration.php` | Member self-registration form with client-side validation and password hashing. | GET, POST | Public | `SELECT tbluser` (dupe check), `INSERT tbluser` |
| 4 | `gym/user-dashboard.php` | Apple-inspired iOS glass member dashboard: active pass QR card, today's workout split, attendance count, dues alert banner. | GET | Member (`uid`) | `SELECT tbl_memberships`, `SELECT tbl_workout_plans`, `SELECT tbl_attendance` |
| 5 | `gym/profile.php` | Member profile editor: personal measurements, fitness metrics (BMI/BMR), workout preset selector, password change. | GET, POST | Member (`uid`) | `SELECT/UPDATE tbluser`, `INSERT tbl_member_measurements`, `INSERT tbl_workout_plans` |
| 6 | `gym/checkin.php` | Contactless check-in gateway: verifies gym QR token or member pass QR, evaluates access eligibility rules 1-10. | GET, POST | Member / Public | `SELECT tblgyms`, `evaluate_gym_access_eligibility()`, `INSERT tbl_attendance` |
| 7 | `gym/scan.php` | Mobile in-app camera scanner powered by `html5-qrcode` to scan gym reception poster. | GET | Member (`uid`) | `SELECT tbl_attendance` (today's status) |
| 8 | `gym/Booking-History.php` | Member pass subscription history timeline with active/expired badges and receipt links. | GET | Member (`uid`) | `SELECT tblbooking`, `tbladdpackage`, `tblpayment` |
| 9 | `gym/booking-details.php` | Itemized booking receipt with payment installment history, refund deductions, and remaining balance due. | GET | Member (`uid`) | `SELECT tblbooking`, `SELECT tblpayment` |
| 10 | `gym/receipt.php` | Clean printable member receipt with tax breakdown and verification signature. | GET | Member (`uid`) | `SELECT tblbooking`, `tblpayment` |
| 11 | `gym/lost-found.php` | Member community incident board: report lost item with photo upload, browse found items, submit claim proof. | GET, POST | Member (`uid`) | `SELECT/INSERT tbl_lost_found`, `UPDATE tbl_lost_found` (claim) |
| 12 | `gym/changepassword.php` | Member password update portal. | GET, POST | Member (`uid`) | `UPDATE tbluser` |
| 13 | `gym/about.php` | Gym history, mission statement, coaching team, facility tour. | GET | Public | None |
| 14 | `gym/contact.php` | Gym contact channels, Google Maps embed, inquiry contact form. | GET, POST | Public | None |
| 15 | `gym/logout.php` | Member session destruction. | GET | Member | `session_destroy()` |

---

## 3. Codebase A — Domain Includes & Engines (`gym/include/`)

1. **`membership_engine.php` (Core Business Rules):**
   - `get_initial_payment_policy(PDO $dbh, int $gymId)`: Reads gym deposit policy (`percentage` or `fixed`).
   - `calculate_net_payable(float $price, float $regFee, float $discount)`: Applies formula $\max(0, (\text{price} + \text{regFee}) - \text{discount})$.
   - `calculate_required_initial_payment(float $netPayable, array $policy)`: Evaluates required deposit.
   - `get_membership_net_paid(int $membershipId, PDO $dbh)`: Calculates cumulative net payments minus refunds.
   - `find_current_membership(int $userId, PDO $dbh, int $gymId)`: Identifies active or frozen pass valid today.
   - `evaluate_gym_access_eligibility(int $userId, PDO $dbh, int $gymId)`: Central access control algorithm with 10 status codes (`USER_NOT_FOUND`, `ACCOUNT_INACTIVE`, `MEMBERSHIP_SCHEDULED`, `NO_MEMBERSHIP`, `MEMBERSHIP_FROZEN`, `MEMBERSHIP_CANCELLED`, `MEMBERSHIP_EXPIRED`, `PAYMENT_REQUIRED`, `INITIAL_THRESHOLD_UNMET`, `ACCESS_GRANTED`).
   - `reconcile_membership_financials(int $membershipId, PDO $dbh)`: Reconciles `paid_amount`, `balance_due`, and `payment_status`.
2. **`fitness_metrics.php` (Mathematical Fitness & Nutrition Models):**
   - Pure reproducible equations: BMI evaluation, BMR via Mifflin–St Jeor equation ($\text{BMR} = 10 \times \text{wt} + 6.25 \times \text{ht} - 5 \times \text{age} + s$), TDEE with activity multipliers (1.2 to 1.9), goal-based caloric adjustments ($\pm 500$ kcal), macronutrient breakdown (protein, carbs, fat), Waist-to-Height Ratio (WHtR), Waist-to-Hip Ratio (WHR), and full Metric $\leftrightarrow$ Imperial conversions.
3. **`exercise_catalog.php` (Comprehensive Exercise Database):**
   - Master catalog of **300+ categorized exercises** spanning Barbell, Dumbbell, Cable, Machine, Bodyweight, and Kettlebell equipment types, each specifying targeted muscle group, primary category, difficulty, recommended set/rep schemes, and anatomical form cues.
4. **`workout_presets.php` (Training Split Presets):**
   - Complete multi-day training splits: Push/Pull/Legs (PPL 3-day), Upper/Lower Power Split (4-day), Full Body Hypertrophy (3-day), and Arnold Golden Era Split (6-day).
5. **`lost_found_helper.php` (Incident Desk Utilities):**
   - Category metadata (electronics, bottles, gym gear, apparel, keys/wallets, jewelry, other), status badge generators, claim lifecycle handlers.
6. **`admin/include/rbac.php` (Role-Based Access Control & Option A Security):**
   - 4-Tier staff hierarchy (`owner`, `manager`, `trainer`, `floor_staff`).
   - `OWNER_ONLY_FINANCIAL_PERMISSIONS` constant enforcing strict financial boundary.
   - Per-user explicit permission grant/deny overrides table (`tbl_admin_permissions`).
7. **`security.php` (Session & Request Hardening):**
   - CSRF token validation, session regeneration, rate limiting against brute-force attacks.

---

## 4. Codebase B — Laravel 12 Fitness Tracker Models & Controllers (`fitforge/`)

### 4.1 Eloquent Models
1. **`User.php`:** Authentication, role attributes (`admin`, `trainer`, `user`), profile attributes, relationships to workouts, measurements, goals, streaks, reminders, and attendances.
2. **`Gym.php`:** Facility model with `qr_token`, address, and contact attributes.
3. **`Workout.php`:** Workout container linking to `user_id`, `title`, `notes`, and `workout_exercises`.
4. **`Exercise.php`:** Exercise entity with `name`, `category`, `muscle_group`, `secondary_muscle_group`, `equipment`, `difficulty`, `instructions`, `video_url`, `is_active`.
5. **`WorkoutExercise.php`:** Pivot linking `workout_id` and `exercise_id` with `order_index`, `sets`, `reps`, `rest_time`, `target_weight`.
6. **`Measurement.php`:** Body measurement record: `weight`, `height`, `waist_circumference`, `hip_circumference`, `chest_circumference`, `shoulder_circumference`, `thigh_circumference`, `muscle_mass`, `date`.
7. **`ProgressLog.php`:** Time-series progress entry: `type` (weight, reps, calories, volume), `value`, `log_date`.
8. **`Goal.php`:** Target fitness milestone: `title`, `target_value`, `target_date`, `is_completed`.
9. **`Streak.php`:** Habit consistency tracker: `current_streak`, `longest_streak`, `last_activity_date`.
10. **`Reminder.php`:** Scheduled workout alert: `title`, `reminder_time`, `is_active`.
11. **`Task.php`:** Daily fitness checklist item: `title`, `is_completed`.
12. **`Attendance.php`:** Check-in log: `gym_id`, `user_id`, `date`, `time_in`, `time_out`, `method`.

### 4.2 Controllers & HTTP Endpoints
- **`WorkoutController`:** Full CRUD for custom user workouts with JSON exercise attachment payload.
- **`ExerciseController`:** Public read-only catalog browsing and admin-only exercise creation/editing.
- **`WorkoutExerciseController`:** Exercise set, rep, and weight mutations.
- **`WorkoutLogController`:** Real-time workout execution session logging.
- **`MeasurementController`:** Measurement creation, historical pagination, and latest record retrieval.
- **`ProgressLogController`:** Monthly grouped metrics, chart dataset aggregation (calories, weight lifted, reps).
- **`BodyConditionController`:** Dedicated body condition hub displaying latest biometrics, paginated history, and progress charts.
- **`GoalController`, `StreakController`, `ReminderController`, `TaskController`:** Resource controllers managing member fitness habits.
- **`AttendanceController`:** In-app QR camera check-in, reception desk live roster, manual staff check-in, rotating QR token generator.
- **`OwnerStaffController`:** Owner-only staff approval, rejection, role assignment, and access revocation.
