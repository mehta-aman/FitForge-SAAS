# COMPREHENSIVE SOURCE-TO-TARGET TRACEABILITY MATRIX
## End-to-End Architectural Crosswalk from Legacy PHP / Laravel to Modern FitForge SaaS

- **Document ID:** `FITFORGE-BLUEPRINT-03`
- **Assessment Scope:** Complete Traceability of Codebase A, Codebase B, and Target FitForge Monolith
- **Target Stack:** Laravel 12/13 Modular Monolith + React 19 Inertia SPA
- **Status:** READ-ONLY TRACEABILITY COMPLETE

---

## 1. Codebase A (PHP 8.4) to FitForge Target Architecture

### 1.1 Admin Scripts Mapping

| Legacy Script | Legacy Tables | Target Laravel Route | Target Controller & Action | Form Request / Validation | Target Service Layer | Target React / Inertia View | Option A Policy / Permission | Target DB Tables |
|---|---|---|---|---|---|---|---|---|
| `admin/index.php` | `tbluser`, `tblbooking`, `tblpayment`, `tbl_attendance` | `GET /admin/dashboard` | `DashboardController@index` | None | `DashboardMetricsService` | `resources/js/pages/dashboard.tsx` | `view_dashboard` (Revenue card: `gym_owner` only) | `users`, `bookings`, `payments`, `attendances` |
| `admin/login.php` | `tbladmin`, `tbl_login_attempts` | `GET /login`, `POST /login` | `AuthenticatedSessionController@store` | `LoginRequest` | Fortify Auth Pipeline | `resources/js/pages/auth/login.tsx` | Public | `users`, `gym_user` |
| `admin/logout.php` | `tbladmin` | `POST /logout` | `AuthenticatedSessionController@destroy` | None | Fortify Auth Pipeline | Redirect to `/` | Authenticated | `sessions` |
| `admin/members.php` | `tbluser`, `tbl_memberships` | `GET /admin/members` | `DashboardController@index` (`#members`) | None | `MemberService` | `resources/js/pages/dashboard.tsx` (`#members`) | `view_members` | `users`, `member_profiles`, `bookings` |
| `admin/member-create.php` | `tbluser`, `tblbooking`, `tblpayment` | `POST /admin/members` | `DashboardController@storeMember` | `StoreMemberRequest` | `FastEnrollmentService` | `dashboard.tsx` (Enroll Modal) | `manage_members` | `users`, `member_profiles`, `gym_user`, `bookings`, `payments` |
| `admin/member-profile.php` | `tbluser`, `tbl_memberships`, `tbl_membership_freezes`, `tbl_member_measurements` | `GET /admin/members/{user}` | `DashboardController@showMember` | None | `MembershipLifecycleService` | `dashboard.tsx` (Slide-out Member Sheet) | `view_member_profile` | `users`, `member_profiles`, `bookings`, `measurements` |
| `admin/memberships.php` | `tbl_memberships`, `tblbooking` | `GET /admin/memberships` | `DashboardController@index` (`#passes`) | None | `MembershipLifecycleService` | `dashboard.tsx` (`#memberships`) | `manage_plans` | `bookings`, `packages` |
| `admin/plans.php` | `tblpackage`, `tbladdpackage` | `GET /admin/plans` | `DashboardController@index` (`#packages`) | None | `PackageService` | `dashboard.tsx` (`#packages`) | `manage_plans` | `packages`, `categories` |
| `admin/plan-edit.php` | `tbladdpackage`, `tblpackage` | `POST /admin/plans`, `PUT /admin/plans/{pkg}` | `DashboardController@storePackage`, `updatePackage` | `StorePackageRequest` | `PackageService` | `dashboard.tsx` (Plan Modal) | `manage_plans` | `packages` |
| `admin/categories.php` | `tblcategory` | `GET /admin/categories`, `POST /admin/categories` | `CategoryController@index`, `store` | `StoreCategoryRequest` | `CategoryService` | `dashboard.tsx` (`#categories`) | `manage_categories` | `categories` |
| `admin/add-category.php` | `tblcategory` | *Unified into `POST /admin/categories`* | `CategoryController@store` | `StoreCategoryRequest` | `CategoryService` | Modal in `dashboard.tsx` | `manage_categories` | `categories` |
| `admin/add-package.php` | `tblpackage` | *Unified into `POST /admin/plans`* | `DashboardController@storePackage` | `StorePackageRequest` | `PackageService` | Modal in `dashboard.tsx` | `manage_plans` | `packages` |
| `admin/add-post.php` | `tbladdpackage` | *Unified into `POST /admin/plans`* | `DashboardController@storePackage` | `StorePackageRequest` | `PackageService` | Modal in `dashboard.tsx` | `manage_plans` | `packages` |
| `admin/manage-post.php` | `tbladdpackage` | `GET /admin/plans` | `DashboardController@index` | None | `PackageService` | `dashboard.tsx` (`#packages`) | `manage_plans` | `packages` |
| `admin/edit-post.php` | `tbladdpackage` | `PUT /admin/plans/{pkg}` | `DashboardController@updatePackage` | `StorePackageRequest` | `PackageService` | `dashboard.tsx` | `manage_plans` | `packages` |
| `admin/ajaxfile.php` | `tblpackage` | `GET /api/categories/{id}/packages` | `CategoryController@getPackages` | None | `PackageService` | Reactive State in React | Authenticated | `packages` |
| `admin/bookings.php` | `tblbooking` | `GET /admin/bookings` | `DashboardController@index` (`#ledger`) | None | `PaymentLedgerService` | `dashboard.tsx` (`#ledger`) | `gym_owner` Only (Option A Shield) | `bookings`, `payments` |
| `admin/booking-history.php` | `tblbooking`, `tblpayment` | `GET /admin/bookings/history` | `DashboardController@bookingHistory` | None | `PaymentLedgerService` | `dashboard.tsx` | `gym_owner` Only (Option A Shield) | `bookings`, `payments` |
| `admin/new-bookings.php` | `tblbooking` (unpaid) | `GET /admin/bookings?status=unpaid` | `DashboardController@index` | None | `PaymentLedgerService` | Filter tab in `dashboard.tsx` | `gym_owner` Only | `bookings` |
| `admin/partial-payment-bookings.php` | `tblbooking` (partial) | `GET /admin/bookings?status=partial` | `DashboardController@index` | None | `PaymentLedgerService` | Filter tab in `dashboard.tsx` | `gym_owner` Only | `bookings` |
| `admin/full-payment-bookings.php` | `tblbooking` (paid) | `GET /admin/bookings?status=paid` | `DashboardController@index` | None | `PaymentLedgerService` | Filter tab in `dashboard.tsx` | `gym_owner` Only | `bookings` |
| `admin/booking-history-details.php` | `tblbooking`, `tblpayment` | `POST /admin/bookings/{booking}/payments` | `FinancialController@recordPayment` | `RecordPaymentRequest` | `FinancialService` (Balance Invariant Engine) | `dashboard.tsx` (Payment Drawer) | `manage_bookings` (Owner or Authorized Staff) | `payments`, `bookings`, `audit_logs` |
| `admin/receipt.php` | `tblbooking`, `tblpayment` | `GET /receipt/{booking}/pdf` | `ReceiptController@downloadPdf` | None | `ReceiptService` (Dompdf Engine) | `resources/views/pdf/receipt.blade.php` | Option A Access Check (`ReceiptPolicy`) | `bookings`, `payments`, `gyms` |
| `admin/refunds.php` | `tbl_refund_requests`, `tblpayment` | `GET /admin/refunds`, `POST /admin/refunds/request`, `POST /admin/refunds/{id}/execute` | `RefundController@index`, `request`, `execute` | `RefundActionRequest` | `RefundService` | `dashboard.tsx` (`#refunds`) | Two-Step: Staff `request`, Owner `execute` (Option A) | `refund_requests`, `payments`, `bookings` |
| `admin/attendance.php` | `tbl_attendance`, `tbluser` | `GET /admin/attendance`, `POST /admin/attendance/manual` | `AttendanceController@index`, `manualCheckin` | `ManualCheckinRequest` | `AccessEligibilityService` | `dashboard.tsx` (`#attendance`) | `manage_attendance` | `attendances`, `users` |
| `admin/gym-qr.php` | `tblgyms`, `tbl_settings` | `GET /admin/attendance/poster` | `AttendanceController@poster` | None | `PosterGeneratorService` | Printable Blade View | `manage_attendance` | `gyms` |
| `admin/lost-found.php` | `tbl_lost_found` | `GET /admin/lost-found`, `POST /admin/lost-found/{item}/release` | `LostAndFoundController@index`, `release` | `ReleaseItemRequest` | `LostAndFoundService` | `dashboard.tsx` (`#lost-found`) | `manage_lost_found` | `lost_and_found` |
| `admin/staff.php` | `tbladmin`, `tbl_roles` | `GET /admin/staff`, `POST /admin/staff` | `StaffController@index`, `store` | `StoreStaffRequest` | `StaffHierarchyService` | `dashboard.tsx` (`#staff`) | `gym_owner` Only | `users`, `employee_profiles`, `model_has_roles` |
| `admin/trainers.php` | `tbl_trainers`, `tbl_member_trainers` | `GET /admin/trainers`, `POST /admin/trainers/assign` | `TrainerController@index`, `assign` | `AssignTrainerRequest` | `TrainerAssignmentService` | `dashboard.tsx` (`#trainers`) | `manage_staff` | `users`, `employee_profiles`, `member_profiles` |
| `admin/reports.php` | Various | `GET /admin/reports` | `ReportsController@index` | None | `ReportingService` | `dashboard.tsx` (`#reports`) | `gym_owner` Only | Various |
| `admin/report-booking.php` | `tblbooking`, `tblpayment` | `GET /admin/reports/bookings` | `ReportsController@bookings` | `DateRangeReportRequest` | `FinancialReportingService` | `dashboard.tsx` | `gym_owner` Only (Option A Shield) | `bookings`, `payments` |
| `admin/report-registration.php` | `tbluser` | `GET /admin/reports/registrations` | `ReportsController@registrations` | `DateRangeReportRequest` | `MemberReportingService` | `dashboard.tsx` | Staff Session | `users` |
| `admin/report-dues.php` | `tblbooking`, `tblpayment` | `GET /admin/reports/dues` | `ReportsController@dues` | None | `DuesReconciliationService` | `dashboard.tsx` | `gym_owner` Only (Option A Shield) | `bookings`, `payments` |
| `admin/report-expirations.php` | `tbl_memberships` | `GET /admin/reports/expirations` | `ReportsController@expirations` | `ExpirationFilterRequest` | `MembershipLifecycleService` | `dashboard.tsx` | Staff Session | `bookings` |
| `admin/settings.php` | `tbl_settings` | `GET /admin/settings`, `PATCH /admin/settings` | `SettingsController@index`, `update` | `UpdateGymSettingsRequest` | `TenantSettingsService` | `dashboard.tsx` (`#settings`) | `gym_owner` Only | `gyms`, `audit_logs` |
| `admin/theme-settings.php` | `tbl_settings` | `PATCH /admin/settings/theme` | `SettingsController@updateTheme` | `ThemeSettingsRequest` | `TenantSettingsService` | `dashboard.tsx` | `gym_owner` Only | `gyms` |
| `admin/website-branding.php` | `tbl_settings` | `POST /admin/settings/branding` | `SettingsController@updateBranding` | `BrandingUploadRequest` | `StorageService` | `dashboard.tsx` | `gym_owner` Only | `gyms` |
| `admin/website-content.php` | `tbl_settings`, `tbl_website_features` | `PATCH /admin/settings/content` | `SettingsController@updateContent` | `WebsiteContentRequest` | `TenantSettingsService` | `dashboard.tsx` | `gym_owner` Only | `gyms` |
| `admin/notifications-hub.php` | Various | `GET /admin/notifications` | `NotificationController@index` | None | `InternalNotificationService` | Slide-over drawer in `dashboard.tsx` | Staff Session | `notifications` |
| `admin/profile.php` | `tbladmin` | `GET /settings/profile`, `PATCH /settings/profile` | `ProfileController@edit`, `update` | `ProfileUpdateRequest` | Profile Pipeline | `resources/js/pages/settings/profile.tsx` | Authenticated | `users` |
| `admin/change-password.php` | `tbladmin` | `PUT /settings/password` | `PasswordController@update` | `PasswordUpdateRequest` | Fortify Pipeline | `resources/js/pages/settings/password.tsx` | Authenticated | `users` |
| `admin/register.php` | `tbladmin` | `POST /admin/register` | `StaffRegistrationController@store` | `StaffRegisterRequest` | `StaffHierarchyService` | Modal in login | Public | `users`, `employee_profiles` |
| `admin/view.php` | `tbluser`, `tblbooking` | *Unified into Inertia Modals* | Component State | None | None | React Modal Dialogs | Staff Session | `users`, `bookings` |

---

### 1.2 Public & Member Scripts Mapping

| Legacy Script | Legacy Tables | Target Laravel Route | Target Controller & Action | Form Request / Validation | Target Service Layer | Target React / Inertia View | Access Policy |
|---|---|---|---|---|---|---|---|
| `gym/index.php` | `tbladdpackage` | `GET /` (or `GET /gyms/{slug}`) | `PublicGymPortalController@index` | None | `PublicPortalService` | `resources/js/pages/gym/portal.tsx` | Public |
| `gym/login.php` | `tbluser`, `tbladmin` | `GET /login`, `POST /login` | `AuthenticatedSessionController` | `LoginRequest` | Breeze/Sanctum | `resources/js/pages/auth/login.tsx` | Public |
| `gym/registration.php` | `tbluser` | `GET /register`, `POST /register` | `RegisteredUserController` | `RegisterMemberRequest` | Fortify / MemberPipeline | `resources/js/pages/auth/register.tsx` | Public |
| `gym/user-dashboard.php` | `tbl_memberships`, `tbl_workout_plans` | `GET /member/dashboard` | `MemberPortalController@dashboard` | None | `MemberExperienceService` | `resources/js/pages/member/dashboard.tsx` | Member Session |
| `gym/profile.php` | `tbluser`, `tbl_member_measurements` | `GET /member/profile`, `POST /member/biometrics` | `MemberPortalController@profile`, `storeBiometrics` | `BiometricLogRequest` | `FitnessMetricsService` | `resources/js/pages/member/profile.tsx` | Member Session |
| `gym/checkin.php` | `tblgyms`, `tbl_attendance` | `POST /api/checkin/qr` | `AttendanceController@processQrCheckin` | `QrCheckinRequest` | `AccessEligibilityService` | `resources/js/pages/kiosk.tsx` | Member / Scanner |
| `gym/scan.php` | `tbl_attendance` | `GET /member/checkin/scan` | `MemberPortalController@scan` | None | `html5-qrcode` Wrapper | `resources/js/pages/member/scanner.tsx` | Member Session |
| `gym/Booking-History.php`| `tblbooking`, `tblpayment` | `GET /member/bookings` | `MemberPortalController@bookings` | None | `PaymentLedgerService` | `resources/js/pages/member/bookings.tsx` | Member Session |
| `gym/booking-details.php`| `tblbooking`, `tblpayment` | `GET /member/bookings/{id}` | `MemberPortalController@bookingDetails` | None | `PaymentLedgerService` | `resources/js/pages/member/booking-details.tsx` | Member Session |
| `gym/receipt.php` | `tblbooking`, `tblpayment` | `GET /receipt/{booking}/pdf` | `ReceiptController@downloadPdf` | None | `ReceiptService` | `resources/views/pdf/receipt.blade.php` | Member / Owner |
| `gym/lost-found.php` | `tbl_lost_found` | `GET /member/lost-found`, `POST /member/lost-found` | `LostAndFoundPortalController` | `StoreIncidentRequest` | `LostAndFoundService` | `resources/js/pages/member/lost-found.tsx` | Member Session |
| `gym/changepassword.php` | `tbluser` | `PUT /settings/password` | `PasswordController@update` | `PasswordUpdateRequest` | Fortify | `resources/js/pages/settings/password.tsx` | Member Session |
| `gym/about.php` | None | `GET /about` (or `{slug}/about`) | `PublicGymPortalController@about` | None | None | Section in `portal.tsx` | Public |
| `gym/contact.php` | None | `GET /contact`, `POST /contact` | `PublicGymPortalController@contact` | `ContactFormRequest` | `MailService` | Section in `portal.tsx` | Public |
| `gym/logout.php` | None | `POST /logout` | `AuthenticatedSessionController@destroy` | None | Session Destroy | Redirect | Member Session |

---

## 2. Codebase B (Laravel 12) to FitForge Target Architecture

| Codebase B Entity | Codebase B File | Target FitForge Module | Target Target File / Location | Convergence & Unification Notes |
|---|---|---|---|---|
| `User` Model | `app/Models/User.php` | `Identity` | `app/Models/User.php` | Merged with Codebase A `tbluser` and `tbladmin`. Bound to Spatie RBAC teams. |
| `Gym` Model | `app/Models/Gym.php` | `Core/Tenancy` | `app/Models/Gym.php` | Enhanced with multi-tenant SaaS provisioning, subdomain slug, and settings JSON. |
| `Workout` Model | `app/Models/Workout.php` | `Fitness` | `app/Models/Workout.php` | Tenant-scoped via `BelongsToTenant`. Preserves user custom routines and preset tags. |
| `Exercise` Model | `app/Models/Exercise.php` | `Fitness` | `app/Models/Exercise.php` | Populated with 300+ exercises from Codebase A catalog. Supports video URLs and form cues. |
| `WorkoutExercise` Model | `app/Models/WorkoutExercise.php`| `Fitness` | `app/Models/WorkoutExercise.php` | Pivot connecting workouts to exercises with ordering, sets, reps, rest seconds, and target kg. |
| `Measurement` Model | `app/Models/Measurement.php`| `Biometrics` | `app/Models/Measurement.php` | Merged with Codebase A `tbl_member_measurements`. Tracks circumference, body fat %, muscle mass. |
| `ProgressLog` Model | `app/Models/ProgressLog.php` | `Biometrics` | `app/Models/ProgressLog.php` | Time-series metrics engine. Powers monthly charts for weight, reps, calories, and volume. |
| `Goal` Model | `app/Models/Goal.php` | `Fitness` | `app/Models/Goal.php` | Member milestone target tracking. |
| `Streak` Model | `app/Models/Streak.php` | `Fitness` | `app/Models/Streak.php` | Habit tracking engine auto-incremented by check-ins and workout set logs. |
| `Reminder` Model | `app/Models/Reminder.php` | `Fitness` | `app/Models/Reminder.php` | Scheduled workout notifications. |
| `Task` Model | `app/Models/Task.php` | `Fitness` | `app/Models/Task.php` | Daily wellness task checklist items. |
| `Attendance` Model | `app/Models/Attendance.php` | `AttendanceAndOperations` | `app/Models/Attendance.php` | Unified with Codebase A `tbl_attendance`. Scoped to `gym_id`. Supports in-out durations. |
| `WorkoutController` | `app/Http/Controllers/WorkoutController.php` | `Fitness` | `app/Modules/Fitness/Controllers/WorkoutController.php` | Rebuilt as Inertia controller returning React workout split interfaces. |
| `ExerciseController` | `app/Http/Controllers/ExerciseController.php` | `Fitness` | `app/Modules/Fitness/Controllers/ExerciseController.php` | Browsing and searching 300+ catalog exercises. |
| `MeasurementController`| `app/Http/Controllers/MeasurementController.php`| `Biometrics` | `app/Modules/Biometrics/Controllers/MeasurementController.php`| Biometric measurement logging and chart serialization. |
| `ProgressLogController`| `app/Http/Controllers/ProgressLogController.php`| `Biometrics` | `app/Modules/Biometrics/Controllers/ProgressLogController.php`| Chart.js data pipeline grouping monthly progress totals. |
| `BodyConditionController`| `app/Http/Controllers/BodyConditionController.php`| `Biometrics` | `app/Modules/Biometrics/Controllers/BodyConditionController.php`| Comprehensive body condition dashboard component. |
| `AttendanceController` | `app/Http/Controllers/AttendanceController.php` | `AttendanceAndOperations` | `app/Modules/AttendanceAndOperations/Controllers/AttendanceController.php`| Merged QR check-in station, HTML5 camera scanner, and live roster. |
| `OwnerStaffController` | `app/Http/Controllers/OwnerStaffController.php` | `Workforce` | `app/Modules/Workforce/Controllers/StaffController.php` | Owner-only staff approval and role assignment. Bound to Spatie RBAC. |

---

## 3. Shared Feature Convergence & Deduplication

### 3.1 Unified User & Identity Architecture
- **Legacy State:** Codebase A had separate tables `tbluser` (members) and `tbladmin` (staff); Codebase B had a single `users` table with a string `role` column.
- **Target Convergence:** A single consolidated `users` table:
  - Scoped to `gym_id` with composite unique key `(gym_id, email)`.
  - Platform Super Admins have `gym_id = NULL`.
  - Roles managed via `spatie/laravel-permission` with team support (`team_id = gym_id`).
  - Extended attributes split cleanly into `member_profiles` and `employee_profiles`.

### 3.2 Unified Attendance Engine
- **Legacy State:** Codebase A had procedural queries in `checkin.php` evaluating 5 business policies; Codebase B had an Eloquent `AttendanceController` with a basic date check.
- **Target Convergence:** `AccessEligibilityService`:
  - Evaluates all 10 legacy status codes.
  - Enforces 10-minute duplicate check-in cooldown.
  - Supports dual check-in modes: in-app member camera scan of printed poster, and reception kiosk tablet scan of member digital pass.

### 3.3 Unified Workout & Exercise Engine
- **Legacy State:** Codebase A had a static 300+ exercise catalog and preset splits in PHP includes; Codebase B had database models `Exercise`, `Workout`, `WorkoutExercise` but an empty exercise database.
- **Target Convergence:**
  - Seed target `exercises` table with the full 300+ catalog from Codebase A.
  - Modernize preset templates (PPL, Upper/Lower, Full Body, Arnold Split) into one-click cloneable templates.
  - Day-of-week filtering to show "Today's Routine" directly on the member glass dashboard.
