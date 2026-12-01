# DATABASE CROSSWALK, SCHEMA MAPPING & MULTI-TENANT ETL PLAN
## Complete Data Migration Blueprint from Legacy `gymdb` (26 Tables) and `fitforlife` (16 Tables) into `fitforge_dev`

- **Document ID:** `FITFORGE-BLUEPRINT-07`
- **Assessment Scope:** Complete Schema Crosswalk, ID Collision Resolution & Multi-Tenant ETL Pipeline
- **Source Database A:** MySQL `gymdb` (26 tables, character set `utf8mb4_unicode_ci`)
- **Source Database B:** MySQL `fitforlife` (16 tables, character set `utf8mb4_unicode_ci`)
- **Target Database:** MySQL `fitforge_dev` (32 tables, character set `utf8mb4_unicode_ci`)
- **Status:** READ-ONLY ETL BLUEPRINT COMPLETE

---

## 1. Schema Mapping & Table-by-Table Crosswalk

### 1.1 Source A: `gymdb` (26 Tables) to Target `fitforge_dev`

| # | Legacy `gymdb` Table | Target `fitforge_dev` Table | Target Module | Transformation & Mapping Logic |
|---|---|---|---|---|
| 1 | `tblgyms` | `gyms` | `Core/Tenancy` | Map facility name, contact email, phone, and rotating `qr_token`. Seed fallback tenant if legacy table is empty. |
| 2 | `tbluser` | `users` + `member_profiles` + `gym_user` | `Identity` | Split monolithic user row: core auth (`name`, `email`, `password`) goes to `users`; fitness/contact details (`mobile`, `gender`, `dob`, `qr_checkin_token`) go to `member_profiles`; tenant linkage goes to `gym_user` with `role = 'member'`. |
| 3 | `tbladmin` | `users` + `employee_profiles` + `gym_user` | `Workforce` | Split admin row: core auth goes to `users`; staff metadata (`role`, `status`, `phone`) goes to `employee_profiles`; role mapped to Spatie team role (`owner`, `manager`, `trainer`, `floor_staff`). |
| 4 | `tblcategory` | `categories` | `Membership` | Direct map: `category_name`, `status`, `created_at`. Scope with `gym_id`. |
| 5 | `tblpackage` | `packages` (type classification) | `Membership` | Unified into `packages`: package tier attributes and duration rules. |
| 6 | `tbladdpackage` | `packages` | `Membership` | Master package definitions: `titlename` $\rightarrow$ `name`, `Price` $\rightarrow$ `price`, `PackageDuratiobn` $\rightarrow$ `duration_months`, `registration_fee`, `discount`, `description`. |
| 7 | `tblbooking` | `bookings` | `Membership` | Map pass transactions: `bookingID` $\rightarrow$ `id`, `package_id` $\rightarrow$ `package_id`, `total_amount` $\rightarrow$ `total_amount`, `paid_amount` $\rightarrow$ `paid_amount`, `balance_due` $\rightarrow$ `balance_due`, `status` $\rightarrow$ `status`. |
| 8 | `tbl_memberships` | `bookings` (lifecycle extensions) | `Membership` | Harmonized with `bookings`: `start_date`, `expiry_date`, `freeze_count`, `payment_status`. |
| 9 | `tblpayment` | `payments` | `Finance` | Financial installments: `payment` $\rightarrow$ `amount`, `refunded_amount` $\rightarrow$ `refunded_amount`, `paymentType` $\rightarrow$ `payment_method`, `payment_date` $\rightarrow$ `created_at`. Generates sequential receipt numbers where missing. |
| 10 | `tbl_membership_freezes` | `membership_freezes` | `Membership` | Freeze holds: `membership_id` $\rightarrow$ `booking_id`, `freeze_start_date` $\rightarrow$ `start_date`, `freeze_end_date` $\rightarrow$ `resume_date`, `days_extended` $\rightarrow$ `extended_days`, `reason`. |
| 11 | `tbl_refund_requests` | `refund_requests` | `Finance` | Two-step refund cases: `payment_id`, `refund_amount`, `reason`, `status` (`pending`, `approved`, `rejected`, `executed`), `requested_by_user_id`, `authorized_by_user_id`. |
| 12 | `tbl_attendance` | `attendances` | `AttendanceAndOperations`| Check-in ledger: `user_id`, `check_in_time`, `check_out_time`, `method` (`qr_scan`, `kiosk`, `manual_desk`), `verified_by_user_id`. |
| 13 | `tbl_lost_found` | `lost_and_found` | `AttendanceAndOperations`| Incident records: `title`, `item_type` (`lost`, `found`), `category`, `location_found`, `image_path`, `status` (`open`, `claimed`, `returned`), `claimed_by_user_id`. |
| 14 | `tbl_member_measurements`| `measurements` | `Biometrics` | Biometric measurements: `weight_kg`, `chest_cm`, `waist_cm`, `hips_cm`, `recorded_date`. |
| 15 | `tbl_workout_plans` | `workouts` + `workout_exercises` | `Fitness` | Member workout splits: mapped into `workouts` container and `workout_exercises` child rows. |
| 16 | `tbl_workout_presets` | `workouts` (is_preset = true) | `Fitness` | Standardized splits: Push/Pull/Legs, Upper/Lower, Full Body. |
| 17 | `tbl_trainers` | `employee_profiles` (trainer bio) | `Workforce` | Trainer specialties, coaching biography, certifications. |
| 18 | `tbl_member_trainers` | `member_trainer` (pivot) | `Workforce` | Client-to-coach assignment records. |
| 19 | `tbl_roles` | `roles` (Spatie) | `Identity` | Mapped to Spatie roles (`owner`, `manager`, `trainer`, `floor_staff`). |
| 20 | `tbl_permissions` | `permissions` (Spatie) | `Identity` | Mapped to Spatie 28 granular permissions. |
| 21 | `tbl_role_permissions` | `role_has_permissions` | `Identity` | Mapped to Spatie role-permission relationships. |
| 22 | `tbl_admin_permissions`| `model_has_permissions` | `Identity` | Mapped to Spatie user explicit grant/deny overrides. |
| 23 | `tbl_settings` | `gyms.settings` (JSON) | `Core/Tenancy` | Migrated from key-value rows into structured JSON in `gyms.settings` and dedicated columns (`min_initial_payment_type`, `min_initial_payment_val`, `brand_color`, `currency_symbol`). |
| 24 | `tbl_website_features` | `gyms.settings->features` | `Core/Tenancy` | Stored as dynamic JSON array of amenity cards. |
| 25 | `tbl_policy_audit_log` | `audit_logs` | `Platform` | Unified audit trail: setting changes, policy updates, IP addresses. |
| 26 | `tbl_login_attempts` | `cache` / Rate Limiter | `Identity` | Modernized into Laravel's native rate limiter (`RateLimiter::hit`). |

---

### 1.2 Source B: `fitforlife` (16 Tables) to Target `fitforge_dev`

| # | Source B Table | Target `fitforge_dev` Table | Target Module | Transformation & Mapping Logic |
|---|---|---|---|---|
| 1 | `users` | `users` | `Identity` | Deduplicated by email; mapped to tenant `gym_id`. Unit preferences preserved. |
| 2 | `gyms` | `gyms` | `Core/Tenancy` | Reconciled with target gym record. |
| 3 | `workouts` | `workouts` | `Fitness` | Re-scoped to `gym_id`. Re-indexed against mapped `user_id`. |
| 4 | `exercises` | `exercises` | `Fitness` | Merged with 300+ master catalog. Preserves secondary muscle group, equipment, and difficulty attributes. |
| 5 | `workout_exercises` | `workout_exercises` | `Fitness` | Pivot connecting workouts to exercises with sets, reps, rest seconds, and target weights. |
| 6 | `measurements` | `measurements` | `Biometrics` | Extended measurement attributes (`shoulder_circumference`, `thigh_circumference`, `muscle_mass`). |
| 7 | `progress_logs` | `progress_logs` (new migration) | `Biometrics` | Time-series metrics engine preserving monthly progress records. |
| 8 | `goals` | `goals` (new migration) | `Fitness` | Member milestone targets. |
| 9 | `streaks` | `streaks` (new migration) | `Fitness` | Habit consistency records (`current_streak`, `longest_streak`). |
| 10 | `reminders` | `reminders` (new migration) | `Fitness` | Scheduled notification alerts. |
| 11 | `tasks` | `tasks` (new migration) | `Fitness` | Daily wellness tasks. |
| 12 | `attendances` | `attendances` | `AttendanceAndOperations`| Reconciled with target attendance logs. |
| 13-16| `cache`, `cache_locks`, `migrations`, `sessions`| Standard Laravel Infrastructure | Framework | Retain target system framework tables. |

---

## 2. ID Collision Resolution Strategy

A major challenge during multi-database ETL is primary key collision. For example, `tbluser.id = 1` in `gymdb`, `users.id = 1` in `fitforlife`, and `users.id = 1` in `fitforge_dev` represent three completely different human beings.

### 2.1 Deterministic Surrogate ID Mapping Tables
During ETL execution, the migration pipeline instantiates temporary in-memory surrogate mapping tables:

```sql
CREATE TABLE IF NOT EXISTS _etl_user_map (
    source_system VARCHAR(20) NOT NULL, -- 'gymdb_user', 'gymdb_admin', 'fitforlife'
    source_id BIGINT UNSIGNED NOT NULL,
    target_id BIGINT UNSIGNED NOT NULL,
    email VARCHAR(191) NOT NULL,
    PRIMARY KEY (source_system, source_id),
    INDEX (target_id)
);

CREATE TABLE IF NOT EXISTS _etl_package_map (
    source_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    target_id BIGINT UNSIGNED NOT NULL
);

CREATE TABLE IF NOT EXISTS _etl_booking_map (
    source_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    target_id BIGINT UNSIGNED NOT NULL
);
```

### 2.2 Re-Mapping Execution Rules
1. **Users:** Every imported user receives a newly allocated auto-increment `id` in `fitforge_dev.users`. The mapping `(source_system, source_id) -> target_id` is recorded in `_etl_user_map`.
2. **Email Deduplication:** If an email from Codebase B matches an email already imported from Codebase A, the ETL resolves them to the **same target user ID** and merges their profiles.
3. **Foreign Keys:** When migrating child tables (`bookings`, `payments`, `attendances`, `measurements`, `workouts`), all foreign keys (`user_id`, `package_id`, `booking_id`) are translated using lookup joins against the `_etl_*_map` tables.
4. **Cleanup:** After data integrity verification is completed and approved, the temporary `_etl_*` tables are dropped.

---

## 3. Legacy MD5 Password Migration Strategy

In Codebase A (`gymdb`), passwords in `tbluser` and `tbladmin` are stored as legacy 32-character hexadecimal MD5 hashes (`md5($password)`). Modern Laravel requires bcrypt or Argon2id hashes.

### The Seamless Re-Hash on Authentication Strategy
To prevent forcing every existing member and staff member to undergo an inconvenient password reset, FitForge implements a **Transparent Dual-Hash Authentication Pipeline**:

```php
namespace App\Actions\Fortify;

use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AuthenticateUserWithLegacyFallback
{
    public function authenticate($request): ?User
    {
        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return null;
        }

        // 1. Standard Modern Bcrypt/Argon2id Verification
        if (Hash::check($request->password, $user->password)) {
            return $user;
        }

        // 2. Legacy MD5 Verification Fallback
        if (strlen($user->password) === 32 && ctype_xdigit($user->password)) {
            if (md5($request->password) === $user->password) {
                // Seamlessly upgrade legacy MD5 hash to modern Bcrypt on successful login
                $user->password = Hash::make($request->password);
                $user->save();
                return $user;
            }
        }

        return null;
    }
}
```

This guarantees 100% login continuity for all legacy users while automatically upgrading credentials to military-grade security upon their first login.

---

## 4. Step-by-Step ETL Execution Pipeline

The ETL migration command will be implemented as a dedicated Artisan command: `php artisan fitforge:migrate-legacy-data --dry-run` and `php artisan fitforge:migrate-legacy-data --execute`.

```mermaid
flowchart TD
    S0["Stage 0: Pre-Flight Integrity & Schema Check"] --> S1["Stage 1: Provision Default Tenant & Gym Record"]
    S1 --> S2["Stage 2: Plan Categories & Membership Packages"]
    S2 --> S3["Stage 3: Staff & Member User Identity Pipeline"]
    S3 --> S4["Stage 4: Membership Bookings & Lifecycle Passes"]
    S4 --> S5["Stage 5: Payment Ledger & Financial Reconciliation"]
    S5 --> S6["Stage 6: Attendance Logs & Check-In History"]
    S6 --> S7["Stage 7: Biometrics, Measurements & Time-Series Logs"]
    S7 --> S8["Stage 8: Workout Splits, Presets & Exercise Catalog"]
    S8 --> S9["Stage 9: Community Lost & Found Incidents"]
    S9 --> S10["Stage 10: Invariant Audit & Post-Flight Validation"]
```

### Stage Details
- **Stage 0:** Confirms MySQL connections to `gymdb`, `fitforlife`, and `fitforge_dev`. Verifies target schema is clean.
- **Stage 1:** Ensures tenant record exists in `gyms` (`id = 1`, `slug = 'goldengym'`).
- **Stage 2:** Migrates categories and packages with duration and pricing attributes.
- **Stage 3:** Migrates staff (`tbladmin`) and members (`tbluser`). Assigns Spatie team roles (`owner`, `manager`, `trainer`, `floor_staff`, `member`). Generates QR check-in tokens.
- **Stage 4:** Migrates `tblbooking` and `tbl_memberships`. Preserves Rule A freeze counts and Rule B renewal chains.
- **Stage 5:** Migrates `tblpayment` and `tbl_refund_requests`. Verifies the accounting invariant:
  $$\text{paid\_amount} + \text{balance\_due} \equiv \text{total\_amount}$$
- **Stage 6:** Migrates attendance logs with check-in and check-out timestamps.
- **Stage 7:** Migrates measurements and generates time-series progress logs.
- **Stage 8:** Seeds 300+ exercise catalog and migrates workout routines.
- **Stage 9:** Migrates lost & found items and claim history.
- **Stage 10:** Runs automated validation assertions across all imported records.
