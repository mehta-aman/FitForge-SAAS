# FitForge SaaS: Complete System Architecture, Project Flow & Master AI Engineering Prompt

> **Master Engineering Specification & AI Training Blueprint**  
> **Source Base:** FitForge Operational Gym Management System (PHP 8.4) & FitForge Fitness Tracking System (Laravel 12)  
> **Target Stack:** Laravel 12/13 (Modular Backend & Multi-Tenant API) + React 19 (Inertia.js / TypeScript / Tailwind CSS 4)  
> **Architecture Pattern:** Multi-Tenant Modular Monolith with Subdomain & Custom Path Resolution  
> **Artifact Path:** `fitforge_saas_master_specification.md`  

---

## 1. System Transformation Architecture

```mermaid
flowchart TD
    subgraph PlatformLayer["1. SaaS Platform Layer (fitforge.app)"]
        Landing["SaaS Homepage & Feature Tour"] -->|"Click 'Register Gym'"| GymReg["Gym Registration Wizard"]
        GymReg -->|"Pending Status"| SuperAdmin["Super Admin Approval Queue"]
        SuperAdmin -->|"Approve & Provision"| Provisioned["Tenant Provisioned & Slug Active"]
    end

    subgraph TenantPublicLayer["2. Public Gym Portal ({slug}.fitforge.app)"]
        Provisioned --> PublicGym["Public Gym Portal"]
        PublicGym --> PublicPlans["Public Plans & Pricing Grid"]
        PublicGym --> PublicCoaches["Certified Coaches & Facilities"]
        PublicPlans --> MemberReg["Member Registration & Plan Booking"]
    end

    subgraph MemberExperience["3. Member Glass Portal (iOS Glass UI)"]
        MemberReg --> Checkout["Online Checkout or Desk Cash"]
        Checkout --> MemberPass["Active Digital Pass & QR"]
        MemberPass --> DailyWorkouts["Today's Workout Routine (Day-Specific)"]
        MemberPass --> Biometrics["Biometrics & Body Progress"]
        MemberPass --> CameraScan["In-App QR Attendance Scanner"]
    end

    subgraph OperationsHub["4. Gym Owner & Staff Control Center"]
        MemberPass --> AttStation["Front Desk Kiosk & Attendance Logs"]
        Checkout --> PaymentLedger["Payment Ledger & Balance Dues"]
        PaymentLedger --> RestrictedRefunds["Two-Step Refund Approval Workflow"]
        SuperAdmin -.-> SpatieRBAC["Spatie RBAC with Owner Financial Shield"]
    end
```

---

## 2. Complete Codebase Audit: Features & Existing Business Engines

| Domain Engine | Existing PHP Implementation | Target Laravel + React 19 Architecture |
| :--- | :--- | :--- |
| **Pass Lifecycle State Machine** | `gym/include/membership_engine.php`<br>Enforces 5 states: `active`, `scheduled`, `frozen`, `cancelled`, `expired`. Calculates days remaining and expiry date rollbacks. | `App\Modules\Membership\Services\MembershipLifecycleService`<br>State pattern with scheduled daily artisan reconciliation command (`membership:process-freezes`). |
| **Server-Side Access Eligibility** | `evaluate_gym_access_eligibility()` in `membership_engine.php`<br>Verifies account active status, current date validity, frozen gate, and minimum initial deposit policy. | `App\Services\AccessEligibilityService`<br>Returns strict eligibility boolean, specific error codes, and outstanding balance summary. |
| **Initial Payment Policy Engine** | `get_initial_payment_policy()` & `calculate_required_initial_payment()`<br>Dynamic percentage or fixed deposit thresholds (e.g. 50% down-payment before facility entry). | `App\Modules\Finance\Services\FinancialService`<br>Cached tenant settings repository with policy audit trail (`audit_logs`). |
| **QR Attendance & Scanner** | `gym/checkin.php` & `gym/scan.php`<br>Validates rotating `qr_token`, 10-second anti-double-scan cooldown, checkout duration tracker. | React Camera Scanner (`AttendanceScanner.tsx`) + Kiosk Station (`KioskCheckin.tsx`) backed by atomic DB locks. |
| **Granular RBAC & Financial Shield** | `gym/admin/include/rbac.php`<br>4 roles (`owner`, `manager`, `trainer`, `floor_staff`), 28 permissions, user-level overrides. Mandates non-owners cannot see revenue or execute refunds. | Spatie Laravel Permission with Multi-Tenant Teams (`team_id = gym_id`) + Laravel Policies (`FinancialPolicy`, `RefundPolicy`). |
| **Case-by-Case Refund Workflow** | `gym/admin/refunds.php`<br>Staff or Manager requests refund with reason -> Gym Owner reviews and authorizes -> Database transaction updates refunded amount and pass status. | `App\Modules\Finance\Services\FinancialService`<br>Queue-driven notification, Owner authorization UI, and automatic ledger reconciliation. |
| **Apple iOS Glassmorphism UI** | `gym/css/ios-glass.css`, `user-dashboard.php`<br>28px squircles, frosted blur backdrops, day-specific workout cards, and status badges. | Tailwind CSS 4 design tokens with custom glass utility classes (`glass-card`, `glass-input`, `glass-modal`). |
| **Community Lost & Found** | `gym/lost-found.php` & `gym/admin/lost-found.php`<br>Image upload validation, login-gated item gallery, claim request verification, front-desk release ledger. | React Lost & Found Portal (`LostAndFoundHub.tsx`) with image previews and claim modal. |
| **Biometrics & Workouts (Desktop)** | `fitforge` (Desktop Codebase B)<br>Relational workouts, exercises, muscle groups, sets, reps, weight, body fat %, streaks, reminders. | Retained Eloquent models: `Workout`, `Exercise`, `WorkoutExercise`, `Measurement`. |

---

## 3. End-to-End SaaS Business Workflows

### 3.1 SaaS Platform Marketing & Gym Onboarding
1. **Public Showcase (`fitforge.app`):** Prospective gym owners discover software capabilities, view live demo modules, and inspect pricing tiers.
2. **Registration Application (`/register-gym`):** Gym owner submits gym name, desired slug (`ironforge`), owner email/password, contact phone, and currency symbol.
3. **Super Admin Review (`/super-admin/gyms`):** Platform Super Admin reviews pending facilities and approves the tenant.
4. **Automated Tenant Initialization:** System provisions the tenant subdomain (`ironforge.fitforge.app` or `/gym/ironforge`), generates a unique checkin QR token, seeds Spatie roles, and emails the owner login credentials.

### 3.2 Public Gym Portal & Pricing Transparency
1. **Branded Gym Portal (`{slug}.fitforge.app` or `/gym/{slug}`):** Accessible to anyone without logging in.
2. **Public Packages Grid:** Shows all active plans with base price, registration fee, discount, net payable, and included amenities.
3. **Trainers & Facilities Showcase:** Visitors inspect trainer credentials and gym facilities.
4. **Member Self-Registration:** Visitor clicks "Join Now" and creates an account scoped strictly to this gym.

### 3.3 Pass Booking, Payments & Member Experience
1. **Booking Request:** Member selects a package and chooses online payment (Stripe/Razorpay) or Pay-at-Front-Desk (Cash).
2. **Access Pass Issuance:** Upon meeting the minimum deposit policy, the pass is marked `active` and a dynamic member QR pass is generated.
3. **Daily Routine Dashboard:** Member dashboard shows today's assigned workout routine (e.g., Wednesday: Back & Biceps) with rep/set counters.
4. **Biometrics Hub:** Member logs weight and circumferences, viewing historical trendline charts.
5. **QR Door Check-In:** Member scans the printed gym reception poster via their smartphone camera; system checks eligibility in <300ms and logs attendance.

---

## 4. Multi-Tenant Database Schema Reference

```mermaid
erDiagram
    GYMS ||--o{ USERS : "contains"
    GYMS ||--o{ MEMBERSHIP_PLANS : "offers"
    GYMS ||--o{ MEMBERSHIPS : "manages"
    GYMS ||--o{ PAYMENTS : "collects"
    GYMS ||--o{ ATTENDANCE : "tracks"
    GYMS ||--o{ LOST_AND_FOUND : "safeguards"
    USERS ||--o{ MEMBERSHIPS : "holds"
    USERS ||--o{ ATTENDANCE : "logs"
    MEMBERSHIP_PLANS ||--o{ MEMBERSHIPS : "defines"
    MEMBERSHIPS ||--o{ PAYMENTS : "billed_by"
    PAYMENTS ||--o| REFUND_REQUESTS : "refunds"
```

### Essential Table Definitions
- `gyms`: `id`, `name`, `slug (UK)`, `custom_domain`, `owner_id`, `status`, `qr_token (UK)`, `logo_path`, `brand_color`, `currency_symbol`, `min_initial_payment_type`, `min_initial_payment_val`.
- `users`: `id`, `gym_id (FK)`, `name`, `email`, `password`, `role`, `approval_status`, `mobile`, `gender`, `birthdate`, `(gym_id, email) UNIQUE`.
- `membership_plans`: `id`, `gym_id (FK)`, `category_id`, `name`, `duration_months`, `price`, `registration_fee`, `discount`, `features (JSON)`, `is_public`.
- `memberships`: `id`, `gym_id (FK)`, `user_id (FK)`, `plan_id (FK)`, `status ('active','scheduled','frozen','cancelled','expired')`, `start_date`, `expiry_date`, `total_amount`, `paid_amount`, `payment_status`.
- `membership_freezes`: `id`, `gym_id (FK)`, `membership_id (FK)`, `frozen_by_user_id`, `start_date`, `resume_date`, `days_extended`, `reason`.
- `payments`: `id`, `gym_id (FK)`, `membership_id (FK)`, `user_id (FK)`, `amount`, `refunded_amount`, `payment_method`, `receipt_number (UK)`.
- `refund_requests`: `id`, `gym_id (FK)`, `membership_id (FK)`, `payment_id (FK)`, `requested_by_admin_id`, `authorized_by_admin_id`, `refund_amount`, `reason`, `status ('pending','approved','rejected','executed')`.
- `attendance`: `id`, `gym_id (FK)`, `user_id (FK)`, `check_in_time`, `check_out_time`, `check_in_method ('qr_scan','kiosk','manual_desk')`.
- `lost_and_found`: `id`, `gym_id (FK)`, `item_type ('lost','found')`, `title`, `category`, `location_found`, `image_path`, `status ('open','claimed','archived')`, `claimed_by_user_id`.

---

## 5. Master Step-by-Step Implementation Roadmap

- **Step 1:** Multi-tenant database migrations, composite indexes, and seeders.
- **Step 2:** TenantContext, ResolveTenant middleware, and BelongsToTenant global scope.
- **Step 3:** Unified User & Gym models with Spatie RBAC team bindings.
- **Step 4:** MembershipLifecycleService, AccessEligibilityService, and PaymentLedgerService.
- **Step 5:** Inertia React components for Platform Landing & Gym Registration Wizard.
- **Step 6:** Super Admin approval dashboard and tenant provisioning actions.
- **Step 7:** Public Gym Portal with dynamic package catalog and trainer profiles.
- **Step 8:** Member Glass Portal (Dashboard, Workouts, Biometrics, QR Scanner, Receipts).
- **Step 9:** Gym Admin Control Center (KPIs, Members, Attendance, Refunds, RBAC Matrix).
