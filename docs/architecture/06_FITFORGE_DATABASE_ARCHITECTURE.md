# FitForge Master Architecture — Database Architecture & Schema Catalog
**Document ID:** `ARCH-06-DB`  
**Classification:** Enterprise Database Specification  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Schema:** 17 Migrations / 28 Eloquent Models / SQLite (Default) / MySQL & PostgreSQL (Supported)  

---

## 1. Database Topology & Multi-Engine Portability

FitForge utilizes a relational database architecture designed to be engine-portable across **SQLite** (local development and automated feature testing), **MySQL / MariaDB**, and **PostgreSQL** (production deployment targets).

### Core Principles
1. **Application-Level Tenancy Scoping:** Because SQLite and standard MySQL do not support native Row-Level Security (RLS), multi-tenant isolation is enforced authoritatively at the application tier via `StrictBelongsToTenant` and Laravel Policies.
2. **Immutable Financial Transactions (ADR-06):** Payments represent authoritative legal and fiscal records. **Payments must never be soft-deleted.** Financial reversals are recorded strictly via `refund_requests` or ledger adjustment entries.
3. **Global Human Identity (ADR-03):** The `users` table represents global identities. Users belong to gyms contextually via `gym_user` join records.

---

## 2. Verified Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    GYMS ||--o{ GYM_USER : "has members & staff"
    USERS ||--o{ GYM_USER : "belongs to gyms"
    GYMS ||--o{ MEMBER_PROFILES : "owns member records"
    USERS ||--o{ MEMBER_PROFILES : "member profile"
    GYMS ||--o{ EMPLOYEE_PROFILES : "employs"
    USERS ||--o{ EMPLOYEE_PROFILES : "employee profile"
    
    GYMS ||--o{ CATEGORIES : "defines"
    CATEGORIES ||--o{ PACKAGES : "groups"
    GYMS ||--o{ PACKAGES : "offers"
    
    GYMS ||--o{ BOOKINGS : "holds"
    USERS ||--o{ BOOKINGS : "subscribes"
    PACKAGES ||--o{ BOOKINGS : "provisions"
    
    BOOKINGS ||--o{ PAYMENTS : "billed via"
    GYMS ||--o{ PAYMENTS : "collects"
    USERS ||--o{ PAYMENTS : "pays"
    
    BOOKINGS ||--o{ REFUND_REQUESTS : "refunds"
    PAYMENTS ||--o{ REFUND_REQUESTS : "reverses"
    GYMS ||--o{ REFUND_REQUESTS : "processes"
    
    BOOKINGS ||--o{ MEMBERSHIP_FREEZES : "pauses"
    GYMS ||--o{ ATTENDANCES : "logs"
    USERS ||--o{ ATTENDANCES : "checks in"
    
    GYMS ||--o{ WORKOUTS : "tracks"
    USERS ||--o{ WORKOUTS : "performs"
    WORKOUTS ||--o{ WORKOUT_EXERCISES : "contains"
    EXERCISES ||--o{ WORKOUT_EXERCISES : "references"
    
    GYMS ||--o{ AUDIT_LOGS : "records"
    USERS ||--o{ AUDIT_LOGS : "triggers"
```

---

## 3. Verified Schema Catalog & Table Specifications

### 3.1. Identity, Governance & Tenancy

#### `users` (Global Identity)
- `id` (BIGINT, PK)
- `name` (VARCHAR 255)
- `email` (VARCHAR 255, UNIQUE)
- `password` (VARCHAR 255)
- `role` (VARCHAR 50, DEFAULT 'member') — *Legacy global role; operational authorization delegated to Spatie team roles.*
- `phone` (VARCHAR 50, NULLABLE)
- `gym_id` (BIGINT, FK -> gyms, NULLABLE) — *Default facility pointer for single-gym users.*
- `status` (ENUM: `active`, `suspended`, `pending`)
- `two_factor_secret`, `two_factor_recovery_codes`, `two_factor_confirmed_at` (TEXT / TIMESTAMP)
- `email_verified_at`, `created_at`, `updated_at` (TIMESTAMP)

#### `gyms` (Tenant Master)
- `id` (BIGINT, PK)
- `owner_id` (BIGINT, FK -> users)
- `name` (VARCHAR 255)
- `slug` (VARCHAR 100, UNIQUE) — *Subdomain identifier: `{slug}.fitforge.test`.*
- `custom_domain` (VARCHAR 255, UNIQUE, NULLABLE)
- `brand_color` (VARCHAR 20, DEFAULT '#6366f1')
- `currency_symbol` (VARCHAR 10, DEFAULT '₹')
- `qr_token` (VARCHAR 100, UNIQUE)
- `status` (ENUM: `active`, `pending_approval`, `suspended`, `cancelled`)
- `subscription_tier` (VARCHAR 50, DEFAULT 'starter')
- `settings` (JSON) — Operating hours, kiosk configuration, tax rates.
- `created_at`, `updated_at`, `deleted_at` (TIMESTAMP)

#### `gym_user` (Contextual Tenant Pivot)
- `id` (BIGINT, PK)
- `gym_id` (BIGINT, FK -> gyms ON DELETE CASCADE)
- `user_id` (BIGINT, FK -> users ON DELETE CASCADE)
- `role` (VARCHAR 50, DEFAULT 'member') — Contextual role (`gym_owner`, `gym_manager`, `trainer`, `floor_staff`, `member`).
- `status` (ENUM: `pending`, `approved`, `suspended`, `inactive`)
- `joined_at` (TIMESTAMP)
- `approved_by_user_id` (BIGINT, FK -> users, NULLABLE)
- *Indexes:* `UNIQUE(gym_id, user_id)`, `INDEX(gym_id, status)`

---

### 3.2. Profiles & Human Resources

#### `member_profiles`
- `id` (BIGINT, PK)
- `gym_id` (BIGINT, FK -> gyms ON DELETE CASCADE)
- `user_id` (BIGINT, FK -> users ON DELETE CASCADE)
- `member_code` (VARCHAR 50)
- `qr_checkin_token` (VARCHAR 64, UNIQUE)
- `emergency_contact_name`, `emergency_contact_phone` (VARCHAR 255/50, NULLABLE)
- `medical_conditions`, `fitness_goals` (TEXT, NULLABLE)
- `date_of_birth` (DATE, NULLABLE)
- `gender` (ENUM: `male`, `female`, `other`, NULLABLE)
- *Indexes:* `UNIQUE(gym_id, user_id)`, `UNIQUE(gym_id, member_code)`, `INDEX(gym_id)`

#### `employee_profiles`
- `id` (BIGINT, PK)
- `gym_id` (BIGINT, FK -> gyms ON DELETE CASCADE)
- `user_id` (BIGINT, FK -> users ON DELETE CASCADE)
- `job_title` (VARCHAR 100)
- `specialization`, `bio` (VARCHAR 255 / TEXT, NULLABLE)
- `hourly_rate` (DECIMAL 10,2, NULLABLE)
- `commission_rate` (DECIMAL 5,2, NULLABLE)
- `hire_date` (DATE, NULLABLE)
- *Indexes:* `UNIQUE(gym_id, user_id)`, `INDEX(gym_id)`

---

### 3.3. Memberships, Bookings & Commerce

#### `packages` (Membership Pricing Catalog)
- `id` (BIGINT, PK)
- `gym_id` (BIGINT, FK -> gyms ON DELETE CASCADE)
- `category_id` (BIGINT, FK -> categories, NULLABLE)
- `package_name` (VARCHAR 150)
- `package_type` (VARCHAR 50, DEFAULT 'standard')
- `duration_days` (INTEGER, DEFAULT 30)
- `price` (DECIMAL 10,2)
- `description` (TEXT, NULLABLE)
- `status` (ENUM: `active`, `inactive`)
- *Indexes:* `INDEX(gym_id, status)`

#### `bookings` (Member Subscriptions & Contracts)
- `id` (BIGINT, PK)
- `gym_id` (BIGINT, FK -> gyms ON DELETE CASCADE)
- `user_id` (BIGINT, FK -> users ON DELETE CASCADE)
- `package_id` (BIGINT, FK -> packages ON DELETE RESTRICT)
- `booking_number` (VARCHAR 50, UNIQUE)
- `status` (ENUM: `active`, `pending`, `scheduled`, `frozen`, `cancelled`, `expired`)
- `start_date`, `expire_date` (DATE)
- `total_amount`, `paid_amount`, `balance_due` (DECIMAL 10,2)
- `payment_status` (ENUM: `full`, `partial`, `unpaid`)
- *Indexes:* `INDEX(gym_id, status)`, `INDEX(gym_id, user_id)`

#### `payments` (Immutable Financial Transactions)
- `id` (BIGINT, PK)
- `gym_id` (BIGINT, FK -> gyms ON DELETE CASCADE)
- `booking_id` (BIGINT, FK -> bookings ON DELETE CASCADE)
- `user_id` (BIGINT, FK -> users ON DELETE CASCADE)
- `receipt_no` (VARCHAR 50, UNIQUE)
- `amount` (DECIMAL 10,2)
- `payment_method` (ENUM: `Cash`, `Card`, `UPI`, `Bank Transfer`, `Online`)
- `payment_date` (TIMESTAMP)
- `note` (TEXT, NULLABLE)
- `recorded_by_user_id` (BIGINT, FK -> users, NULLABLE)
- *Indexes:* `INDEX(gym_id, booking_id)`, `INDEX(gym_id, payment_date)`
- **Financial Governance:** ZERO soft deletes (`deleted_at` omitted intentionally).

#### `refund_requests` (Restricted Multi-Stage Refunds)
- `id` (BIGINT, PK)
- `gym_id` (BIGINT, FK -> gyms ON DELETE CASCADE)
- `booking_id` (BIGINT, FK -> bookings ON DELETE CASCADE)
- `user_id` (BIGINT, FK -> users ON DELETE CASCADE)
- `requested_amount`, `refundable_balance` (DECIMAL 10,2)
- `reason` (TEXT)
- `requested_by_user_id` (BIGINT, FK -> users ON DELETE RESTRICT)
- `assigned_to_user_id` (BIGINT, FK -> users, NULLABLE) — *Assigned Manager for operational review.*
- `status` (ENUM: `pending`, `approved`, `rejected`, `processed`)
- `review_note` (TEXT, NULLABLE)
- `processed_at` (TIMESTAMP, NULLABLE)
- *Indexes:* `INDEX(gym_id, status)`

---

## 4. Invoice & Receipt Uniqueness Analysis

In migration `2026_11_11_120004_create_gym_operations_tables.php:67`, receipt numbers are defined as:
```php
$table->string('receipt_no', 50)->unique();
```
**Risk:** In a multi-tenant SaaS, independent gyms often expect receipt sequences like `REC-001`, `REC-002`. A global unique constraint on `receipt_no` causes collisions across gyms.

**Target Migration Strategy (Expand & Contract):**
1. **Immediate Application Rule:** Prefix all generated receipt numbers with the gym slug: `{$gym->slug}-REC-0001`, satisfying the global uniqueness constraint.
2. **Future Migration (Contract):** Change the database constraint to a compound unique key:
   ```php
   $table->dropUnique('payments_receipt_no_unique');
   $table->unique(['gym_id', 'receipt_no']);
   ```

---

## 5. Mandatory Architecture Governance Sections

### 5.1. Verified Current Implementation
- 17 verified migrations creating `gyms`, `users`, `gym_user`, `member_profiles`, `employee_profiles`, `categories`, `packages`, `bookings`, `payments`, `membership_freezes`, `refund_requests`, `attendances`, `lost_and_found`, `exercises`, `workouts`, `workout_exercises`, `audit_logs`, `saas_plans`, `saas_subscriptions`, `saas_invoices`, `saas_payments`.
- Database configured for SQLite locally with MySQL and PostgreSQL available in configuration.

### 5.2. Proposed Target Architecture
- Maintain payments as an immutable transaction ledger without soft deletes.
- Prefix receipt numbers with tenant slug to prevent cross-tenant collisions.
- Maintain `StrictBelongsToTenant` scope on all 17 tenant models.

### 5.3. Unverified Assumptions
- That production database storage has automated daily point-in-time recovery (PITR) backups configured.

### 5.4. Decisions Requiring Approval
- **ADR-06:** Formal confirmation of zero soft-deletes on `payments`.
- **Receipt Scoping Decision:** Approval of `{slug}-REC-XXXX` prefixing strategy.

### 5.5. Dependencies and Risks
- **Risk:** Dropping the global unique constraint on `receipt_no` requires table locking on MySQL/PostgreSQL during migration.
- **Mitigation:** The prefixing strategy resolves the issue immediately without requiring an urgent schema migration.
