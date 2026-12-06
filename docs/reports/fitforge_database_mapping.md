# FITFORGE DATABASE SCHEMA & DATA MAPPING SPECIFICATION
## Comprehensive Relational Crosswalk: Legacy `gymdb` (Source) to `fitforge_dev` (Target)

- **Document ID:** `FITFORGE-DBMAP-001`
- **Source Database:** MySQL `gymdb` (26 tables)
- **Target Database:** MySQL `fitforge_dev` (32 tables)
- **Target Architecture:** Multi-Tenant Shared-Database with `gym_id` Scoping

---

## 1. Table-Level Architectural Crosswalk

| Source Table (`gymdb`) | Target Table (`fitforge_dev`) | Transformation Type | Notes & Tenant Scoping Strategy |
| :--- | :--- | :---: | :--- |
| `tblgyms` | `gyms` | **Direct Normalized** | Add `uuid`, `slug`, `custom_domain`, `settings` JSON, and `status`. |
| `tbladmin` (Owner) | `users` + `gym_user` | **Unified Identity** | Splitted into global human (`users`), tenant pivot (`gym_user`), and `employee_profiles`. |
| `tbladmin` (Staff) | `users` + `employee_profiles` | **Unified Identity** | Staff credentials moved to `users`; job title, hourly rate, and commission moved to `employee_profiles`. |
| `tbluser` (Members) | `users` + `member_profiles` | **Unified Identity** | Human credentials moved to `users`; member code, medical notes, and QR tokens moved to `member_profiles`. |
| `tblpackage` / `tbladdpackage` | `packages` | **Consolidated** | Legacy split between packages and add-packages unified into single `packages` table with `package_type`. |
| `tblcategory` | `categories` | **Direct Normalized** | Added `gym_id` foreign key and `type` enum (`package`, `workout`). |
| `tblbooking` | `bookings` | **Direct Normalized** | Standardized to `bookings` with explicit `total_amount`, `paid_amount`, and `balance_due`. |
| `tbl_memberships` | `bookings` | **Consolidated** | Duplicate membership pass tracking consolidated into `bookings`. |
| `tblpayment` | `payments` | **Direct Normalized** | Added `gym_id`, `receipt_no`, `payment_method`, and `recorded_by_user_id`. |
| `tbl_membership_freezes` | `membership_freezes` | **Direct Normalized** | Added `gym_id`, `extended_days`, and user foreign keys. |
| `tbl_refund_requests` | `refund_requests` | **Direct Normalized** | Added `gym_id`, `refundable_balance`, and review lifecycle fields. |
| `tbl_attendance` | `attendances` | **Direct Normalized** | Added `gym_id`, `method` enum, and active on floor `status`. |
| `tbl_lost_found` | `lost_and_found` | **Direct Normalized** | Added `gym_id`, `claimed_by_name`, and timestamp tracking. |
| `tbl_permissions` | `permissions` | **Spatie Migration** | Migrated to Spatie standard permissions table. |
| `tbl_roles` | `roles` | **Spatie Teams** | Migrated to Spatie roles table with `team_id = gym_id`. |
| `tbl_role_permissions` | `role_has_permissions` | **Spatie Migration** | Pivot mapping roles to permissions. |
| `tbl_admin_permissions` | `model_has_permissions` | **Spatie Teams** | Direct user permission overrides scoped to `team_id`. |
| `tbl_workout_presets` | `workouts` | **Consolidated** | Presets stored with `gym_id` and `user_id = null`. |
| `tbl_workout_plans` | `workout_exercises` | **Relational Pivot** | Normalized into workouts and workout exercises. |
| `tbl_member_measurements` | `measurements` | **Direct Normalized** | Added `gym_id` and standardized biometric metric columns. |
| `tbl_member_trainers` | `gym_user` / Pivot | **Deferred to Phase 8** | Client-to-coach assignment pivot. |
| `tbl_policy_audit_log` | `audit_logs` | **Standardized JSON** | Consolidated into tenant-aware audit logging engine. |
| `tbl_settings` | `gyms.settings` | **JSON Column** | Dynamic key-value pairs stored in indexed MySQL JSON. |
| `tbl_website_features` | `gyms.settings` | **JSON Column** | Website landing page content stored in settings JSON. |
| `tbl_login_attempts` | `cache` / RateLimiter | **Laravel Standard** | Handled natively by Laravel rate limiter and Fortify throttle. |

---

## 2. Column-by-Column Data Mapping

### A. Members: `tbluser` to `users` + `member_profiles`
| Source Column (`tbluser`) | Source Type | Target Table | Target Column | Target Type | Transformation Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` | `users` | `id` | `BIGINT UNSIGNED` | Preserved during migration. |
| `fname`, `lname` | `VARCHAR(45)` | `users` | `name` | `VARCHAR(255)` | `CONCAT(fname, ' ', lname)` |
| `email` | `VARCHAR(45)` | `users` | `email` | `VARCHAR(255)` | Lowercased, trimmed, unique. |
| `mobile` | `VARCHAR(45)` | `users` | `phone` | `VARCHAR(30)` | Standardized E.164 phone string. |
| `password` | `VARCHAR(100)` | `users` | `password` | `VARCHAR(255)` | Imported as-is (Bcrypt or raw MD5; auto-upgrades on login). |
| `status` | `VARCHAR(20)` | `users` | `status` | `ENUM('active','suspended','banned')` | Default `'active'`. |
| `gym_id` | `INT` | `member_profiles` | `gym_id` | `BIGINT UNSIGNED` | Foreign key to `gyms.id`. |
| `create_date` | `TIMESTAMP` | `users` | `created_at` | `TIMESTAMP` | Preserved creation timestamp. |
| *(Calculated)* | `N/A` | `member_profiles` | `member_code` | `VARCHAR(50)` | Generated as `FF-{id}`. |
| *(Calculated)* | `N/A` | `member_profiles` | `qr_checkin_token` | `VARCHAR(64)` | Generated deterministic unique hash. |

### B. Staff & Owners: `tbladmin` to `users` + `employee_profiles` + Spatie Roles
| Source Column (`tbladmin`) | Source Type | Target Table | Target Column | Target Type | Transformation Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` | `users` | `id` | `BIGINT UNSIGNED` | Offset ID to avoid collision with `tbluser.id`. |
| `name` | `VARCHAR(45)` | `users` | `name` | `VARCHAR(255)` | Direct import. |
| `email` | `VARCHAR(45)` | `users` | `email` | `VARCHAR(255)` | Lowercased, unique. |
| `password` | `VARCHAR(100)` | `users` | `password` | `VARCHAR(255)` | Direct import; transparently rehashed on login. |
| `role` | `VARCHAR(50)` | `users` & Spatie | `role` & `model_has_roles` | `VARCHAR(50)` | Mapped to `gym_owner`, `gym_manager`, `trainer`, `floor_staff`. |
| `status` | `ENUM(...)` | `gym_user` | `status` | `ENUM('pending','approved',...)` | Direct status import. |
| `gym_id` | `INT` | `gym_user` | `gym_id` | `BIGINT UNSIGNED` | Foreign key to `gyms.id`. |

### C. Bookings: `tblbooking` to `bookings`
| Source Column (`tblbooking`) | Source Type | Target Table | Target Column | Target Type | Transformation Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` | `bookings` | `id` | `BIGINT UNSIGNED` | Preserved ID. |
| `package_id` | `INT` | `bookings` | `package_id` | `BIGINT UNSIGNED` | Foreign key to `packages.id`. |
| `userid` | `INT` | `bookings` | `user_id` | `BIGINT UNSIGNED` | Foreign key to `users.id`. |
| `bookingdate` | `TIMESTAMP` | `bookings` | `start_date` | `DATE` | Extracted date component. |
| `payment` | `DECIMAL(10,2)` | `bookings` | `paid_amount` | `DECIMAL(10,2)` | Direct import. |
| `balance_due` | `DECIMAL(10,2)` | `bookings` | `balance_due` | `DECIMAL(10,2)` | Direct import. |
| `paymentType` | `VARCHAR(50)` | `payments` | `payment_method` | `ENUM(...)` | Cash, Card, UPI. |
| `status` | `INT` / `VARCHAR` | `bookings` | `status` | `ENUM(...)` | `active`, `pending`, `frozen`, `expired`. |

---

## 3. Critical Data Types & Primary Key Discrepancies

1. **Auto-Increment vs Big-Integer:**
   - Legacy `gymdb` uses `INT(11)` for primary keys.
   - Target `fitforge_dev` uses Laravel standard `BIGINT UNSIGNED`.
   - **Resolution:** BigInt safely subsumes Int without truncation or overflow.
2. **Member vs Staff User ID Namespace Collision:**
   - Legacy `gymdb` has separate auto-increment primary keys for `tbluser` (1, 2, 3...) and `tbladmin` (1, 2, 3...).
   - Target `users` combines both members and employees into a single table.
   - **Resolution:** When executing historical data import, staff accounts will be mapped to global `users` by unique `email`, preserving email as the deterministic human anchor.
3. **Password Hashing Incompatibility:**
   - Legacy `gymdb` contains unsalted 32-character hexadecimal MD5 hashes alongside modern Bcrypt hashes.
   - Standard Laravel uses Bcrypt / Argon2.
   - **Resolution:** Fully handled by our `LegacyHashUserProvider` and flexible authentication in `AppServiceProvider`.

---

## 4. Financial Reconciliation Requirements

To guarantee zero revenue discrepancy during migration:
1. `bookings.total_amount` must exactly equal `bookings.paid_amount + bookings.balance_due`.
2. `SUM(payments.amount)` for each booking must equal `bookings.paid_amount`.
3. Total refund disbursements recorded in `refund_requests.requested_amount` where `status = 'processed'` must match historical debit ledger entries.
4. All initial payment policy checks must re-verify that `paid_amount >= (total_amount * initial_payment_min_percent / 100)`.
