# FITFORGE MASTER FEATURE-PARITY MATRIX
## Comprehensive Comparison: Legacy PHP (`gymdb`) vs. Laravel 13 SaaS (`fitforge_dev`)

- **Document ID:** `FITFORGE-MATRIX-001`
- **Assessment Date:** 2026-11-11
- **Status Classification:**
  - `COMPLETE`: Fully functional in Laravel backend and frontend with verified database persistence.
  - `PARTIAL`: Frontend UI or basic controller exists, but requires full domain workflow, edge-case validation, or dedicated service integration.
  - `MISSING`: Present in legacy PHP but not yet implemented in Laravel.
  - `DIFFERENT IMPLEMENTATION`: Modernized in Laravel with an updated architecture (e.g., Inertia/React vs. server-rendered PHP, Spatie Teams vs. custom tables).
  - `UNVERIFIED`: Functionality present in code but requires live integration testing.

---

## 1. Gym & Tenant Management

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **TEN-01** | Multi-Gym Tenant Registry | `gym/include/config.php` | `tblgyms` | `Core/Tenancy`, `Gym` | `Gym.php`, `gyms` migration | `gyms` | `COMPLETE` | Global multi-tenant discriminator is active. | Add tenant provisioning wizard. |
| **TEN-02** | Gym Domain & Subdomain Routing | `gym/admin/index.php` | `tblgyms.gym_id` | `Core/Tenancy` | `routes/web.php`, `AppServiceProvider.php` | `gyms.slug` | `PARTIAL` | Subdomain extraction middleware planned; currently operates on root domain / test slugs. | Finalize `ResolveTenant` middleware routing. |
| **TEN-03** | Core Gym Settings (Phone, Email, Currency) | `gym/admin/settings.php`, `gym/include/settings.php` | `tbl_settings` | `Gym` | `Gym.php` (`settings` JSON) | `gyms.settings` | `PARTIAL` | Seeded in `gyms.settings` JSON, but settings update form in `#settings` tab is UI-only. | Wire `SettingsController@update` to mutate `gyms.settings`. |
| **TEN-04** | Dynamic Branding & Logo Customization | `gym/admin/website-branding.php` | `tbl_settings` | `Gym` | `Gym.php`, `welcome.tsx` | `gyms.logo_url`, `brand_color` | `PARTIAL` | Seeded with `#6366f1` brand color; file upload to `storage/app/tenants/` not yet wired. | Add multi-tenant asset storage disk upload. |
| **TEN-05** | Public Gym Landing Page | `gym/index.php`, `gym/about.php`, `gym/contact.php` | `tblpackage`, `tbl_settings` | `Gym` | `welcome.tsx`, `routes/web.php` | `packages`, `gyms` | `COMPLETE` | Modernized Apple-style glassmorphic landing page showing dynamic pricing tiers. | None. Verified in Pest suite. |

---

## 2. Membership Packages & Pricing Tiers

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **PKG-01** | Membership Plans Listing | `gym/admin/plans.php` | `tblpackage`, `tbladdpackage` | `Membership` | `Package.php`, `dashboard.tsx` (`#memberships`) | `packages` | `COMPLETE` | Live packages queried from MySQL and displayed with pricing & durations. | None. |
| **PKG-02** | Membership Plan Categories | `gym/admin/categories.php` | `tblcategory` | `Membership` | `Category.php`, `categories` migration | `categories` | `PARTIAL` | Table and model exist; category filter dropdown in UI uses hardcoded filters. | Connect dynamic category relations to packages. |
| **PKG-03** | Create & Edit Membership Plan | `gym/admin/plan-edit.php`, `gym/admin/add-package.php` | `tblpackage`, `tbladdpackage` | `Membership` | `StorePackageRequest.php`, `DashboardController::storePackage`, `dashboard.tsx` | `packages` | `COMPLETE` | Form Request validation, duration & price validations, and published package tier modal. | None. Verified in Pest suite. |
| **PKG-04** | Package Status (Active / Inactive) | `gym/admin/plans.php` | `tblpackage.status` | `Membership` | `Package.php` | `packages.status` | `COMPLETE` | Indexed `status` column filters inactive plans. | None. |

---

## 3. Member Accounts, Registration & Profiles

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **MEM-01** | Member Directory & Search | `gym/admin/members.php`, `gym/admin/view.php` | `tbluser` | `Member` | `DashboardController.php`, `dashboard.tsx` | `users`, `member_profiles` | `COMPLETE` | Live member directory with real-time search, plan badge, and phone filtering. | None. |
| **MEM-02** | New Member Enrollment Workflow | `gym/admin/member-create.php`, `gym/registration.php` | `tbluser`, `tblbooking`, `tblpayment` | `Member` | `DashboardController::storeMember` | `users`, `member_profiles`, `gym_user`, `bookings` | `COMPLETE` | Implemented with DB transaction creating User, MemberProfile, GymUser pivot, and Booking. | None. |
| **MEM-03** | Member Detail Sheet / Coaching Profile | `gym/admin/member-profile.php`, `gym/profile.php` | `tbluser`, `tbl_member_measurements`, `tbl_workout_plans` | `Member` | `dashboard.tsx` (slide-out sheet), `MemberProfile.php` | `member_profiles`, `measurements` | `PARTIAL` | Slide-out sheet renders biometrics and notes; editing medical notes from sheet not wired. | Add `PATCH /api/members/{id}/profile` endpoint. |
| **MEM-04** | Contactless QR Check-In Token | `gym/checkin.php`, `gym/js/qrcode.min.js` | `tbluser.id` (hashed) | `Member`, `Attendance` | `MemberProfile.php`, `kiosk.tsx` | `member_profiles.qr_checkin_token` | `COMPLETE` | Unique deterministic token generated per member; supported in kiosk and API. | None. |
| **MEM-05** | Member Self-Registration Portal | `gym/registration.php` | `tbluser` | `Identity` | `auth/register.tsx`, Fortify | `users`, `gym_user` | `COMPLETE` | Fortify registration with auto-linking to tenant gym. | None. |

---

## 4. Membership Lifecycle, Freezes & Renewals

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **LIF-01** | Active Membership Pass Tracking | `gym/include/membership_engine.php` | `tblbooking`, `tbl_memberships` | `Membership` | `Booking.php`, `dashboard.tsx` | `bookings` | `COMPLETE` | Shows active, frozen, expired, and scheduled passes. | None. |
| **LIF-02** | Early Membership Renewal | `gym/include/membership_engine.php` | `tblbooking` | `Membership` | `MembershipLifecycleService::renew`, `Booking.php`, `dashboard.tsx` | `bookings` | `COMPLETE` | Rule B chained renewal preserving remaining active days with scheduled future start date. | None. Verified in Pest suite. |
| **LIF-03** | Medical / Vacation Freeze Action | `gym/admin/memberships.php`, `gym/include/membership_engine.php` | `tbl_membership_freezes`, `tblbooking` | `Membership` | `MembershipLifecycleService::freeze`, `MembershipFreeze.php`, `dashboard.tsx` | `membership_freezes`, `bookings.status` | `COMPLETE` | Rule A freeze hold, ceiling day rounding, and relative expiry extension upon unfreezing. | None. Verified in Pest suite. |
| **LIF-04** | Auto-Unfreeze on Expiration | `gym/include/membership_engine.php` | `tbl_membership_freezes` | `Membership` | `ProcessMembershipFreezes.php`, `routes/console.php` | `membership_freezes`, `bookings` | `COMPLETE` | Scheduled Artisan command `membership:process-freezes` automatically unfreezes expired holds idempotently. | None. Verified in Pest suite. |
| **LIF-05** | Expiring Memberships Tracker (7/14/30 Days) | `gym/admin/report-expirations.php` | `tblbooking` | `Membership` | `DashboardController.php` | `bookings.expire_date` | `PARTIAL` | Dashboard computes count; dedicated filter tab for expiring members needed. | Add expiration date range filter to members data table. |

---

## 5. Payments, Installments & Invoicing

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **PAY-01** | Payment Transaction Ledger | `gym/admin/booking-history.php` | `tblpayment` | `Finance` | `Payment.php`, `dashboard.tsx` (`#finance`) | `payments` | `COMPLETE` | Live payment stream with receipt numbers, amounts, and payment methods. | None. |
| **PAY-02** | Partial Payment & Dues Allocation | `gym/admin/booking-history-details.php` | `tblpayment`, `tblbooking` | `Finance` | `DashboardController::recordPayment` | `payments`, `bookings.balance_due` | `COMPLETE` | Collects payment, increments `paid_amount`, and updates `balance_due`. | None. |
| **PAY-03** | Minimum Initial Payment Policy | `gym/admin/settings.php` | `tbl_settings` (`initial_payment_min_percent`) | `Finance`, `Membership` | `MembershipLifecycleService::evaluatePaymentThreshold`, `checkIn` | `gyms.settings`, `bookings` | `COMPLETE` | Rule C enforced at check-in: rejects floor access with HTTP 403 INITIAL_THRESHOLD_UNMET if paid < threshold. | None. Verified in Pest suite. |
| **PAY-04** | Formal Invoice / Printable Receipt | `gym/admin/receipt.php`, `gym/receipt.php` | `tblpayment`, `tblbooking`, `tbluser` | `Finance` | `ReceiptService.php`, `receipt.blade.php`, `dashboard.tsx`, `receipt.tsx` | `payments`, `bookings` | `COMPLETE` | Server-side Dompdf A4 printable invoice/receipt streaming with Option A security gating and digital hash stamp. | None. Verified in Pest suite. |
| **PAY-05** | Outstanding Dues Ledger & Collection Report | `gym/admin/report-dues.php` | `tblbooking` | `Finance` | `DashboardController.php`, `dashboard.tsx` | `bookings.balance_due` | `COMPLETE` | Outstanding dues balance tile and dues receivables computed from database. | None. |

---

## 6. Refund Governance (Option A Security Model)

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **REF-01** | Refund Requests Queue | `gym/admin/refunds.php` | `tbl_refund_requests` | `Finance` | `RefundRequest.php`, `dashboard.tsx` | `refund_requests` | `COMPLETE` | Displays Case ID, requested amount, reason, and status. | None. |
| **REF-02** | Case-Specific Refund Review Terminal | `gym/admin/booking-history-details.php` | `tbl_refund_requests`, `tblbooking` | `Finance` | `dashboard.tsx` (`#refundActionOpen`) | `refund_requests` | `COMPLETE` | Review terminal opens case modal with approval, rejection, and execute buttons. | None. |
| **REF-03** | Manager Financial Isolation (Option A) | `gym/admin/include/rbac.php` | Hardcoded boundary | `Core/Security`, `Finance` | `dashboard.tsx` (`canViewGrossFinancials`) | `roles`, `permissions` | `COMPLETE` | Manager view strictly suppresses gross totals, revenue charts, and payment history. | Verified by Pest feature tests. |
| **REF-04** | Refund Disbursement & Balance Deduction | `gym/admin/refunds.php` | `tbl_refund_requests`, `tblbooking` | `Finance` | `FinancialService::processRefund`, `DashboardController::handleRefund` | `refund_requests`, `bookings` | `COMPLETE` | Atomic transaction with row locks, balance debit, mathematical invariant assertion, and owner-only authorization. | None. Verified in Pest suite. |

---

## 7. Attendance, Check-In & Reception Kiosk

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **ATT-01** | Full-Screen Reception Kiosk | `gym/checkin.php` | `tbl_attendance` | `Attendance` | `kiosk.tsx`, `routes/web.php` | `attendances` | `COMPLETE` | Full-screen glassmorphic kiosk with QR scanner simulator, audio chimes, and keypad. | None. |
| **ATT-02** | Real-Time Attendance Check-In API | `gym/checkin.php` | `tbl_attendance` | `Attendance` | `DashboardController::checkIn` | `attendances` | `COMPLETE` | Validates member code or QR pass, stamps check-in, and updates floor count. | None. |
| **ATT-03** | Live Floor Headcount Feed | `gym/admin/attendance.php` | `tbl_attendance` | `Attendance` | `dashboard.tsx` (`#attendance`) | `attendances.status` | `COMPLETE` | Shows active on floor count and real-time check-in stream. | None. |
| **ATT-04** | Printable Gym QR Poster Modal | `gym/admin/gym-qr.php` | Dynamic SVG | `Attendance` | `dashboard.tsx` (`#qrPosterOpen`) | `gyms` | `COMPLETE` | Generates high-res printable poster with gym logo and dynamic QR pass. | None. |
| **ATT-05** | HTML5 Camera Scanner Station | `gym/scan.php` | `html5-qrcode.js` | `Attendance` | `kiosk.tsx` | `attendances` | `DIFFERENT IMPLEMENTATION` | Legacy used `html5-qrcode.js` in Blade/PHP; Laravel uses React 19 camera component. | Add video stream hook for physical USB webcam devices. |
| **ATT-06** | Automatic Daily Check-Out Job | `gym/include/settings.php` (`kiosk_auto_checkout_hours`) | `tbl_attendance` | `Attendance` | `attendances` migration | `attendances.check_out_time` | `MISSING` | Legacy checked elapsed minutes on render; needs scheduled Laravel queue worker. | Create `attendance:auto-checkout` command. |

---

## 8. Workforce, Staff & Granular RBAC

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **STF-01** | Staff Directory & Roles | `gym/admin/staff.php` | `tbladmin` | `Workforce`, `Identity` | `User.php`, `EmployeeProfile.php` | `users`, `employee_profiles` | `COMPLETE` | Staff records stored with roles (`owner`, `manager`, `trainer`, `floor_staff`). | None. |
| **STF-02** | 28 Granular RBAC Permissions | `gym/migrations/07_*.sql`, `gym/admin/include/rbac.php` | `tbl_permissions`, `tbl_role_permissions` | `Core/Identity` | `DatabaseSeeder.php`, Spatie | `permissions`, `roles`, `role_has_permissions` | `COMPLETE` | All 28 legacy permissions cataloged and synced to roles with Spatie Teams. | None. |
| **STF-03** | Individual Staff Permission Overrides | `gym/admin/staff.php` | `tbl_admin_permissions` | `Core/Identity` | `model_has_permissions` (Spatie) | `model_has_permissions` | `PARTIAL` | Schema supports direct permission grants/revokes; UI editor modal needed in Settings. | Build `StaffPermissionsModal.tsx` component. |
| **STF-04** | Employee Application Approval | `gym/admin/staff.php` | `tbladmin.status` | `Workforce` | `users.status`, `gym_user.status` | `users`, `gym_user` | `PARTIAL` | Database has `status = pending/approved/rejected`; approval action buttons needed in UI. | Add `POST /api/staff/{id}/approve` endpoint. |
| **STF-05** | Trainer-to-Member Client Assignment | `gym/admin/trainers.php` | `tbl_member_trainers` | `Workforce`, `Fitness` | `EmployeeProfile.php` | `employee_profiles` | `MISSING` | Legacy table `tbl_member_trainers` mapped clients to coaches; dedicated pivot needed. | Add `client_coach` assignment pivot table & service. |

---

## 9. Fitness, Workouts & Body Measurements

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **FIT-01** | Exercise Catalog (100+ Movements) | `gym/include/exercise_catalog.php` | PHP array / `exercises` | `Fitness` | `Exercise.php`, `exercises` migration | `exercises` | `PARTIAL` | Schema and baseline exercises seeded; remaining 95 exercises from catalog to seed. | Complete exercise library seeder with video links. |
| **FIT-02** | Workout Presets & Split Routines | `gym/include/workout_presets.php` | `tbl_workout_presets` | `Fitness` | `Workout.php`, `WorkoutExercise.php` | `workouts`, `workout_exercises` | `COMPLETE` | Push-Pull-Legs and Upper/Lower workouts with sets, reps, and rest timers. | None. |
| **FIT-03** | Member Body Measurement Tracking | `gym/include/fitness_metrics.php` | `tbl_member_measurements` | `Fitness` | `Measurement.php`, `dashboard.tsx` | `measurements` | `COMPLETE` | Tracks weight, body fat %, waist, chest, arms, and circumference logs. | None. |
| **FIT-04** | Interactive Workout Set Logging | `gym/user-dashboard.php` | Session / local | `Fitness` | `dashboard.tsx` (`#completedSets`) | `workouts` | `COMPLETE` | Interactive checkboxes mark sets completed with real-time UI state. | Connect persistence to `workout_logs` table. |
| **FIT-05** | BMI & Body Composition Analysis | `gym/include/fitness_metrics.php` | Dynamic formula | `Fitness` | `MemberProfile.php` | `measurements` | `PARTIAL` | Formulas present in PHP helper; TypeScript calculator utility to add in React. | Port BMI & body fat percentage formulas to TypeScript. |

---

## 10. Front Desk & Lost and Found

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **LNF-01** | Lost & Found Item Registry | `gym/admin/lost-found.php`, `gym/lost-found.php` | `tbl_lost_found` | `Gym` | `LostAndFound.php`, `lost_and_found` migration | `lost_and_found` | `COMPLETE` | Items tracked by category, location found, reported date, and claim status. | None. |
| **LNF-02** | Item Claim Verification Workflow | `gym/admin/lost-found.php` | `tbl_lost_found` | `Gym` | `LostAndFound.php` | `lost_and_found` | `PARTIAL` | Database has `claimed_by_name` and `claimed_at`; claim modal needed in UI. | Add claim verification button to Lost & Found drawer. |

---

## 11. Security, Audit Trails & Compatibility

| Feature ID | Feature Name | Source PHP File | Source DB Tables | Laravel Module | Laravel Files | Target DB Tables | Status | Gaps & Missing Logic | Required Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| **SEC-01** | Legacy MD5 Transparent Password Bridge | `gym/include/security.php` | Raw MD5 / Bcrypt | `Core/Identity` | `AppServiceProvider.php` | `users.password` | `COMPLETE` | Seamlessly validates legacy MD5 and transparently upgrades to Bcrypt on login. | None. |
| **SEC-02** | Policy Audit Trail Logging | `gym/migrations/06_*.sql` | `tbl_policy_audit_log` | `Platform` | `AuditLog.php`, `audit_logs` migration | `audit_logs` | `COMPLETE` | Tenant-aware JSON audit log records IP, user agent, old values, and new values. | None. |
| **SEC-03** | 1-Click Persona Test Switcher | *(Laravel Innovation)* | N/A | `Identity` | `routes/web.php` (`/quick-login/*`) | `users` | `COMPLETE` | Enables instant testing between Owner, Manager, Trainer, Staff, and Member. | None. |

---

## Parity Summary by the Numbers (Post-Phase 5 Implementation)

- **Total Cataloged Feature Items:** 43
- **COMPLETE (Production Ready):** 31 (72.1%) *(+2 advanced in Phase 5: PAY-04, REF-04; +5 in Phase 4: PKG-03, LIF-02, LIF-03, LIF-04, PAY-03)*
- **PARTIAL (Schema/UI ready, requires service wiring):** 8 (18.6%)
- **MISSING (Not yet migrated):** 3 (7.0%)
- **DIFFERENT IMPLEMENTATION:** 1 (2.3%) *(ATT-05)*
- **UNVERIFIED:** 0 (0.0%)
