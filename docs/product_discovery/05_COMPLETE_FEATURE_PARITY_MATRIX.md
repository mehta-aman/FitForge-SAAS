# FITFORGE PRODUCT DISCOVERY
# 05. Complete Feature Parity Matrix

- **Document ID:** `FITFORGE-DISC-005`
- **Classification:** Exhaustive Traceability Matrix across Codebase A, Codebase B, and FitForge SaaS
- **Discovery Date:** 2026-11-11
- **Governing Rule:** Zero-Omission Invariant. Every discovered capability is mapped to an architectural destination.

---

## 1. Classification Definitions

- **PRESERVE:** Existing functional logic must be retained without modification to business rules.
- **IMPROVE:** Existing functional behavior is upgraded to modern standards (React 19, TypeScript, async jobs) while preserving core purpose.
- **MERGE:** Overlapping or complementary features from Codebase A and Codebase B are consolidated into a unified domain engine.
- **NEW:** Capability specified by the new commercial SaaS architecture (e.g. multi-tenant routing, platform super-admin).
- **REPLACE:** Procedural or insecure legacy pattern replaced by an approved architectural alternative (e.g. Spatie Teams replacing procedural flags).
- **UNRESOLVED:** Ambiguities or conflicting business rules requiring owner sign-off.

---

## 2. Complete Parity Mapping Matrix (37 Features)

### 2.1 Tenancy & Gym Administration (`GYM-xxx`)

| ID | Feature & Original Source | Original Location & Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **GYM-001** | Gym Identity & Branding<br>*(Codebase A & B)* | `tblgyms`, `gym/admin/settings.php`<br>`Gym.php`<br>Configures gym name, slug, logo, currency, address. | `app/Modules/Tenancy/Models/Gym.php`<br>`TenancySettingsController.php` | Gym Settings (`/admin/settings`)<br>**Gym Owner** | `gyms` table, filesystem storage. | Slug is unique; dynamically injects tenant branding & CSS variables. | **MERGE & IMPROVE** |
| **GYM-002** | Business Hours & Operations<br>*(Codebase A & B)* | `gym/about.php`, `gyms.timings`<br>Public opening/closing hours per day. | `app/Modules/GymManagement/Models/BusinessHour.php` | Facility Profile (`/admin/facility`)<br>**Gym Owner, Manager** | `business_hours` table. | Displays daily operating hours on public landing page. | **MERGE** |

---

### 2.2 Member Lifecycle & Access (`MEM-xxx`)

| ID | Feature & Original Source | Original Location & Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **MEM-001** | Member Registration<br>*(Codebase A & B)* | `gym/registration.php`<br>`register.blade.php`<br>Public registration for gym members. | `app/Modules/Members/Controllers/MemberRegistrationController.php` | Branded Register (`/register`)<br>**Public Visitor** | `users`, `gym_user`, `member_profiles`. | Multi-step React wizard; provisions `member_profiles` and active pass. | **MERGE & IMPROVE** |
| **MEM-002** | Dual-Portal Auth & Auto-Routing<br>*(Codebase A)* | `gym/login.php`<br>Checks `tbladmin` then `tbluser`, auto-redirecting by role. | `app/Modules/Identity/Controllers/AuthenticatedSessionController.php` | Unified Login (`/login`)<br>**All Roles** | `users`, Spatie roles, `LegacyHashUserProvider`. | Owner -> `/admin`, Manager -> `/admin`, Coach -> `/coach`, Member -> `/portal`. | **PRESERVE & IMPROVE** |
| **MEM-003** | Staff Approval Queue<br>*(Codebase B)* | `OwnerStaffController.php`<br>`EnsureApproved.php`<br>Staff applicants quarantined as `pending`. | `app/Modules/Workforce/Controllers/StaffApprovalController.php` | Staff Approval Queue (`/admin/workforce/approvals`)<br>**Gym Owner** | `gym_user.status = 'pending'`, notifications. | Pending staff blocked from admin console until owner approves; rejection destroys session. | **PRESERVE** |
| **MEM-004** | Member Directory & Search<br>*(Codebase A & B)* | `gym/admin/booking-history.php`<br>`UserController@index`<br>Filterable member lists. | `app/Modules/Members/Controllers/MemberDirectoryController.php` | Member Directory (`/admin/members`)<br>**Owner, Manager, Staff** | `member_profiles`, `gym_user`, `DataTable.tsx`. | Search by name, email, member code; filter by active/frozen/expired pass. | **IMPROVE** |
| **MEM-005** | Biometric & Emergency Profile<br>*(Codebase A & B)* | `gym/profile.php`<br>`users` profile columns<br>Medical notes, emergency contacts. | `app/Modules/Members/Models/MemberProfile.php` | Member Profile (`/portal/profile`)<br>**Member (own), Coach, Owner** | `member_profiles` table, tenant-scoped. | Medical conditions isolated per gym; emergency contact phone validated. | **MERGE & IMPROVE** |

---

### 2.3 Memberships & Pass State Machine (`MEMB-xxx`)

| ID | Feature & Original Source | Original Location & Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **MEMB-001** | Tiered Membership Packages<br>*(Codebase A)* | `tbladdpackage`, `gym/admin/memberships.php`<br>Pricing, durations (1–12 mo), categories. | `app/Modules/Memberships/Models/MembershipPlan.php` | Plan Manager (`/admin/memberships/plans`)<br>**Owner, Manager** | `membership_plans` table. | Inactive plans hidden from public booking; tenant-scoped pricing. | **IMPROVE** |
| **MEMB-002** | Package Categories<br>*(Codebase A)* | `tblcategory`, `admin/add-category.php`<br>Categorizes packages (Basic, VIP, Elite). | `app/Modules/Memberships/Models/PlanCategory.php` | Categories (`/admin/memberships/categories`)<br>**Owner, Manager** | `plan_categories` table. | CRUD for plan categories; prevents deletion if active plans are linked. | **PRESERVE** |
| **MEMB-003** | Pass State Machine<br>*(Codebase A)* | `gym/include/membership_engine.php`<br>Manages `active`, `scheduled`, `frozen`, `expired`. | `app/Modules/Memberships/Services/MembershipLifecycleEngine.php` | Active Pass Widget (`/portal/pass`)<br>**System, Owner, Member** | `member_passes`, scheduled cron jobs. | Early renewals queued as `scheduled`; automatically activates when prior pass expires. | **PRESERVE & IMPROVE** |
| **MEMB-004** | Membership Freezes<br>*(Codebase A)* | `tbl_membership_freezes`<br>Medical/travel freeze extends pass expiry. | `app/Modules/Memberships/Services/MembershipFreezeService.php` | Freeze Modal Sheet (`ModalSheet.tsx`)<br>**Manager, Owner** | `membership_freezes`, audit logs. | Unfreezing shifts pass `end_date` forward by exact number of frozen days. | **PRESERVE** |

---

### 2.4 Financial Platform & Cash Flow (`FIN-xxx`)

| ID | Feature & Original Source | Original Location & Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **FIN-001** | Payment & Installment Collection<br>*(Codebase A)* | `tblpayment`, `booking-history-details.php`<br>Collects Cash, Card, UPI partial/full payments. | `app/Modules/Finance/Controllers/PaymentController.php` | Payment Modal Sheet (`/admin/finance/collect`)<br>**Gym Owner Only** | `payment_transactions`, `bookings`. | Updates dues in real-time; auto-transitions booking to `Full Payment` when dues = 0. | **PRESERVE & IMPROVE** |
| **FIN-002** | Dues & Receivables Tracking<br>*(Codebase A)* | `gym/admin/booking-history.php`<br>Calculates unpaid receivables and dues totals. | `app/Modules/Finance/Services/DuesCalculationService.php` | Dues Ledger (`/admin/finance/dues`)<br>**Gym Owner Only** | `payment_transactions`, `bookings`. | Strictly hidden from managers (Option A); renders receivables aging table. | **PRESERVE** |
| **FIN-003** | Itemized Invoices & Receipts<br>*(Codebase A)* | `gym/receipt.php`, `booking-details.php`<br>Printable receipt with tax & payment history. | `app/Modules/Finance/Services/ReceiptGenerationService.php` | Receipt View (`/portal/receipts/{id}`)<br>**Owner, Member (own receipt)** | `payment_transactions`, DomPDF. | IDOR protected; members can only view own receipts; includes gym branding. | **IMPROVE** |
| **FIN-004** | Restricted Refund Workflow<br>*(Codebase A)* | `tblrefund_requests`, `gym/admin/refunds.php`<br>Manager requests; Owner reviews and disburses. | `app/Modules/Finance/Services/RefundWorkflowService.php` | Refund Hub (`/admin/finance/refunds`)<br>**Manager (submit), Owner (approve)** | `refund_requests`, `OptionAFinancialSecurity`. | Direct payout strictly denied to managers; audit log stamps approver and refund reason. | **PRESERVE STRICTLY** |
| **FIN-005** | Date-Range Financial Reports<br>*(Codebase A)* | `gym/admin/report-booking.php`<br>Filters gross collections by start and end date. | `app/Modules/Finance/Services/FinancialReportingService.php` | Revenue Reports (`/admin/finance/reports`)<br>**Gym Owner Only** | `payment_transactions`, CSV export. | Generates daily/monthly revenue aggregates and CSV export; blocked to non-owners. | **IMPROVE** |

---

### 2.5 Attendance & QR Check-In (`ATT-xxx`)

| ID | Feature & Original Source | Original Location & Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **ATT-001** | In-App HTML5 QR Scanner<br>*(Codebase A & B)* | `gym/scan.php`<br>`attendance/scan.blade.php`<br>Camera-based member check-in. | `app/Modules/AttendanceAndOperations/Controllers/AttendanceScanController.php` | Mobile Scanner (`/portal/scan`)<br>**Member** | HTML5 camera API, Redis rate limit. | Validates active pass; displays green confirmation; enqueues attendance record. | **MERGE & IMPROVE** |
| **ATT-002** | Front-Desk Kiosk Station<br>*(Codebase A)* | `gym/checkin.php`<br>Full-screen reception kiosk for manual or card scan. | `app/Modules/AttendanceAndOperations/Controllers/KioskController.php` | Reception Kiosk (`/kiosk`)<br>**Floor Staff / Kiosk** | `member_profiles.member_code`. | Full-screen glass kiosk; audio chime on check-in; displays remaining pass days. | **IMPROVE** |
| **ATT-003** | Printable Gym Wall QR Poster<br>*(Codebase A)* | `gym/admin/attendance.php`<br>Generates high-res printable poster with QR. | `app/Modules/AttendanceAndOperations/Services/QrPosterService.php` | Poster Generator (`/admin/attendance/poster`)<br>**Owner, Manager** | `gyms.uuid`, Vector SVG generator. | Generates vector printable SVG with gym logo and encoded tenant QR token. | **PRESERVE** |
| **ATT-004** | Cooldown & Anti-Double-Tap<br>*(Codebase A)* | `gym/checkin.php`<br>Prevents duplicate scans within 10 minutes. | `app/Modules/AttendanceAndOperations/Services/AttendanceSecurityService.php` | Background Middleware / Service<br>**System** | Redis atomic lock, `attendances`. | Second scan within 10 mins returns "Already checked in at [time]"; no duplicate row. | **PRESERVE** |

---

### 2.6 Lost & Found Portal (`LOF-xxx`)

| ID | Feature & Original Source | Original Location & Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **LOF-001** | Lost & Found Reporting<br>*(Codebase A)* | `gym/lost-found.php`<br>Report lost or found item with sanitized photo. | `app/Modules/AttendanceAndOperations/Controllers/LostFoundController.php` | Report Form (`/portal/lost-found/report`)<br>**Member, Staff** | `lost_found_items`, Image upload validator. | Sanitizes photo (MIME validation, 5MB limit, UUID filename); stores location. | **IMPROVE** |
| **LOF-002** | Member Gallery & Claim Release<br>*(Codebase A)* | `gym/lost-found.php`, `admin/lost-found.php`<br>Browse gallery; staff executes verified release. | `app/Modules/AttendanceAndOperations/Controllers/LostFoundAdminController.php` | Lost & Found Hub (`/admin/lost-found`)<br>**Staff, Member (gallery)** | `lost_found_items` table. | Gallery requires login; release stamps staff ID, claim date, and claimant identity. | **IMPROVE** |

---

### 2.7 Fitness, Workouts & Biometrics (`FIT-xxx` & `PROG-xxx`)

| ID | Feature & Original Source | Original Location & Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **FIT-001** | Exercise Catalog & Taxonomy<br>*(Codebase B)* | `exercises`, `ExerciseSeeder.php`<br>Predefined library with muscle groups & demos. | `app/Modules/Fitness/Models/Exercise.php` | Exercise Catalog (`/fitness/exercises`)<br>**All Authenticated Roles** | `exercises` table (pre-seeded). | Categorized by Chest, Back, Legs, etc.; custom gym exercises scoped to `gym_id`. | **PRESERVE & IMPROVE** |
| **FIT-002** | Routine Builder & Multi-Day Splits<br>*(Codebase B)* | `workouts`, `workout_exercises`<br>Drag-and-drop daily splits with sets/reps. | `app/Modules/Fitness/Controllers/WorkoutRoutineController.php` | Routine Builder (`/fitness/routines/builder`)<br>**Coach, Member** | `workouts`, `workout_exercises`. | Interactive sequencing; configures sets, target reps, target weight, and rest time. | **IMPROVE** |
| **FIT-003** | Active Workout Tracker & Timer<br>*(Codebase B)* | `WorkoutLogController.php`<br>Live workout execution with rest timers. | `app/Modules/Fitness/Controllers/ActiveWorkoutController.php` | Workout Tracker (`/portal/workout/active`)<br>**Member** | `workout_logs`, React state timer. | Checking set logs actual weight/reps; triggers automatic countdown rest timer. | **IMPROVE** |
| **FIT-004** | Gym Preset Routine Templates<br>*(Codebase A & B)* | `tbl_workout_presets`<br>`workouts.is_template`<br>Standardized routines for members. | `app/Modules/Fitness/Models/RoutinePreset.php` | Routine Presets (`/admin/fitness/presets`)<br>**Coach, Owner** | `routine_presets` table. | Coaches assign preset routines to members; members can clone templates. | **MERGE** |
| **PROG-001**| Biometrics & Historical Logging<br>*(Codebase A & B)* | `tbl_member_measurements`<br>`measurements`<br>Weight, body fat %, muscle mass, circumferences. | `app/Modules/Fitness/Models/BiometricLog.php` | Biometric Dashboard (`/portal/biometrics`)<br>**Member, Assigned Coach** | `biometric_logs`, ApexCharts. | Never overwrites logs; renders interactive trend graphs for weight and body fat. | **MERGE & IMPROVE** |
| **PROG-002**| Body Condition & Health Notes<br>*(Codebase B)* | `body_conditions`<br>Tracks medical notes, injuries, and restrictions. | `app/Modules/Fitness/Models/BodyCondition.php` | Health Notes Tab (`/portal/profile/health`)<br>**Member, Coach** | `body_conditions` table. | Scoped to member; alerts coach when assigning exercises conflicting with injuries. | **PRESERVE** |
| **PROG-003**| Habit Streaks & Goal Targets<br>*(Codebase B)* | `streaks`, `goals`<br>Consecutive visit streaks and fitness goals. | `app/Modules/Fitness/Models/Streak.php`<br>`Goal.php` | Consistency Widget (`/portal/dashboard`)<br>**Member** | `streaks`, `goals`. | Increments streak on valid check-in; allows up to 2 rest days before resetting. | **PRESERVE** |
| **PROG-004**| Workout Reminders<br>*(Codebase B)* | `reminders`, `ReminderController.php`<br>Scheduled notifications for workout days. | `app/Modules/Fitness/Models/Reminder.php` | Reminder Preferences (`/portal/settings/alerts`)<br>**Member** | Laravel Notifications queue. | Sends daily email or push reminder at scheduled time on active split days. | **PRESERVE** |

---

### 2.8 Workforce & Spatie RBAC (`WORK-xxx`)

| ID | Feature & Original Source | Original Location & Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **WORK-001**| Coach & Trainer Profiles<br>*(Codebase A)* | `tbl_trainers`, `gym/admin/manage-trainers.php`<br>Staff qualifications, hourly rates, bio. | `app/Modules/Workforce/Models/EmployeeProfile.php` | Staff Directory (`/admin/workforce/staff`)<br>**Gym Owner** | `employee_profiles` table. | Tracks job title, certifications, pay rate, commission; isolated from member profile. | **IMPROVE** |
| **WORK-002**| Coach-to-Member Assignment<br>*(Codebase A)* | `tbl_member_trainers`<br>Assigns coach to member for routine building. | `app/Modules/Workforce/Models/CoachAssignment.php` | Client Assignments (`/admin/workforce/clients`)<br>**Owner, Manager, Coach** | `coach_assignments` table. | Coach sees only assigned clients in client directory; can edit their workout split. | **PRESERVE** |
| **WORK-003**| 28-Permission Spatie RBAC<br>*(Codebase A)* | `tbl_permissions`, `tbl_admin_permissions`<br>Granular permission overrides per employee. | `App\Core\Identity\Policies\OptionAFinancialSecurity`<br>Spatie Teams (`team_id = gym.id`) | Permissions Editor (`/admin/workforce/rbac`)<br>**Gym Owner Only** | Spatie tables, `Gate::before`. | 11 owner-only permissions cannot be granted to staff; custom toggles per user. | **REPLACE & PRESERVE** |

---

### 2.9 New Commercial SaaS Platform Features (`NEW-xxx`)

| ID | Feature & Origin | Planned Behavior | Target FitForge Destination | Target Screen & Role | Dependencies & Data | Acceptance Criteria | Class |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **NEW-001** | Subdomain Tenancy Router<br>*(SaaS Architecture)* | Resolves `{slug}.fitforge.app` to specific gym; fail-closed on invalid slug. | `App\Core\Tenancy\Middleware\ResolveTenant` | Central Routing Pipeline<br>**All Incoming HTTP** | `gyms` table, Redis cache. | Invalid slug returns 404; suspended gym returns 403; binds Spatie team ID. | **NEW** |
| **NEW-002** | Platform Super Admin<br>*(SaaS Architecture)* | Cross-tenant oversight, gym provisioning, platform-wide MRR analytics. | `app/Modules/Platform/Controllers/SuperAdminController.php` | Platform Control Center (`/super-admin`)<br>**Platform Super Admin** | `platform_admins`, `audit_logs`. | Accessible only on root domain; logs audit entry upon entering any tenant. | **NEW** |
| **NEW-003** | B2B SaaS Subscription Billing<br>*(SaaS Architecture)* | Manages recurring SaaS subscription fees charged to gym owners. | `app/Modules/Billing/Services/SubscriptionBillingService.php` | Platform Billing (`/super-admin/billing`)<br>**Platform Super Admin, Owner** | Razorpay / Stripe webhooks. | Automated subscription billing; auto-suspends gym tenant upon failed renewals. | **NEW** |
| **NEW-004** | AI Fitness & Nutrition Coach<br>*(SaaS Architecture)* | Context-aware workout & macro suggestions based on member biometrics. | `app/Modules/AiCoach/Services/AiFitnessCoachService.php` | AI Coach Chatbot (`/portal/coach/ai`)<br>**Member, Coach** | Member biometrics, LLM API contract. | Generates tailored split suggestions adhering to member injury restrictions. | **NEW** |
