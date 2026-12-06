# FITFORGE ARCHITECTURE SPECIFICATION
## Phase 3 — Global Identity & Multi-Tenant Relationship Model

- **Document ID:** `FITFORGE-ARCH-P3-001`
- **Module:** `Core/Identity` & `Modules/Gym`
- **Status:** Architecture Proposal / Ready for Implementation Authorization
- **Target Framework:** Laravel 13 (PHP 8.4) + Inertia React 19 + MySQL 8.0+

---

## 1. Executive Identity Overview

In FitForge, user identity is strictly bifurcated into two separate conceptual planes:
1. **The Global Person (Global Identity Plane):** A single physical human with login credentials, personal contact info, and global security settings.
2. **The Tenant Relationships (Contextual Membership Plane):** The specific roles, operational privileges, and domain-specific profiles that this person holds across one or more gym tenants.

### The Persona Concurrency Problem
A core architectural requirement of FitForge is supporting simultaneous cross-gym personas. A single human user (`user_id = 42`) must be able to:
- Act as **Gym Owner** of *"Iron Forge Gym"* (`gym_id = 1`)
- Act as a hired **Fitness Coach** at *"Metro Fitness Club"* (`gym_id = 2`)
- Act as an active **Gym Member** at *"CrossFit North"* (`gym_id = 3`)

```
                          ┌──────────────────────────┐
                          │       users (Global)     │
                          │   id: 42, email, auth    │
                          └─────────────┬────────────┘
                                        │
           ┌────────────────────────────┼────────────────────────────┐
           ▼                            ▼                            ▼
┌──────────────────────┐     ┌──────────────────────┐     ┌──────────────────────┐
│  gym_user (Tenant A) │     │  gym_user (Tenant B) │     │  gym_user (Tenant C) │
│  gym_id: 1 (Iron)    │     │  gym_id: 2 (Metro)   │     │  gym_id: 3 (CrossFit)│
│  status: active      │     │  status: active      │     │  status: active      │
│  Role: gym_owner     │     │  Role: trainer       │     │  Role: member        │
└──────────┬───────────┘     └──────────┬───────────┘     └──────────┬───────────┘
           │                            │                            │
           │                            ▼                            ▼
           │                 ┌──────────────────────┐     ┌──────────────────────┐
           │                 │  employee_profiles   │     │   member_profiles    │
           │                 │  coach bio, certs,   │     │  biometrics, goals,  │
           │                 │  hourly rate, specs  │     │  medical notes, QR   │
           │                 └──────────────────────┘     └──────────────────────┘
           ▼
┌──────────────────────┐
│  gyms (Owner Pointer)│
│  owner_id: 42        │
└──────────────────────┘
```

---

## 2. Separation of Identity Concepts

To prevent schema pollution, tenant leakage, and role confusion, the identity model separates seven distinct entities:

| Entity | Primary Table | Purpose & Isolation Scope |
| :--- | :--- | :--- |
| **1. Global User Identity** | `users` | Global credentials, email, hashed password, two-factor authentication, global language/locale, and system account status (`active`, `banned`). **No tenant columns (`gym_id`) exist on this table.** |
| **2. Gym Ownership** | `gyms.owner_id` & `gym_user` | Designates the legal owner and primary billing account of the gym tenant. An owner has immutable supervisory and financial authority over their gym. |
| **3. Gym Membership Relation** | `gym_user` | The multi-tenant join entity linking a global user to a specific gym. Stores gym-scoped status (`active`, `pending_approval`, `suspended`, `cancelled`), joined timestamp, and invited-by reference. |
| **4. Gym Member Profile** | `member_profiles` | Member-specific fitness domain data scoped to a gym: emergency contact, medical conditions, fitness goals, current weight/height biometrics, QR check-in code, and physical card RFID. |
| **5. Gym Employee Profile** | `employee_profiles` | Staff-specific operational data scoped to a gym: job title, qualifications/certifications, specialization (e.g., HIIT, Powerlifting), commission percentage, hourly rate, and internal manager notes. |
| **6. Gym Role Assignments** | `model_has_roles` (Spatie) | Gym-scoped role assignment using Spatie Teams (`team_id = gym.id`). Allows the same user to hold `trainer` in Gym 2 and `member` in Gym 3 without collision. |
| **7. Platform Administration** | `model_has_roles` (Spatie) | Global SaaS platform administrator (`platform_super_admin`) assigned with `team_id = null`. Bypasses tenant isolation for platform billing, SaaS maintenance, and tenant provisioning. |

---

## 3. Structural Rationale: Why `gym_user` + Dedicated Profile Tables?

### Why Not Store Everything in `users`?
1. **Multi-Tenancy Collision:** If `member_code`, `medical_conditions`, or `hourly_rate` were stored on `users`, a user belonging to two gyms would have conflicting data.
2. **Security & Data Privacy:** Under GDPR/CCPA and SaaS security standards, Gym A staff must never see a member's medical history or membership notes recorded at Gym B. Scoping profiles to `(gym_id, user_id)` guarantees isolation.
3. **Sparse Table Anti-Pattern:** 95% of users are members; storing employee fields on `users` would result in massive NULL-riddled tables.

### Why Not Put All Attributes in `gym_user`?
1. **Single Responsibility Principle:** `gym_user` acts strictly as the tenancy binding pivot. Putting 40+ member biometrics and employee payroll attributes in `gym_user` creates bloated rows and degrades indexing performance on authentication queries.
2. **Clear Separation of Operational Roles:** 
   - A member has `member_profiles` (measurements, body fat, emergency contacts).
   - An employee has `employee_profiles` (credentials, certifications, payroll rates).
   - A staff member who also exercises at the gym can have both profiles under the same `gym_user` record without mutual interference.

---

## 4. Identity Lifecycles & State Transitions

### A. Global User Registration & Tenant Affiliation
1. **Direct Public Registration on Platform Root (`fitforge.app/register`):**
   - User creates global `users` record.
   - User does not belong to any gym yet.
   - User is presented with onboarding: "Register a New Gym" (becomes Owner) or "Join an Existing Gym with an Invite Code".
2. **Gym-Branded Registration (`{slug}.fitforge.app/register`):**
   - User enters email. If `users` record exists, authenticates; if not, creates `users` record.
   - Automatically creates `gym_user` row for that tenant with status `pending_approval` or `active` (depending on gym registration settings).
   - Automatically initializes `member_profiles` record.

### B. Employee Onboarding & Staff Invitations
1. **Gym Owner Invites Employee:**
   - Owner enters employee email, role (`manager`, `trainer`, `floor_staff`), and optional base salary/commission in `gym.manage_staff`.
   - System generates an encrypted invitation token in `gym_invitations`.
2. **Employee Acceptance:**
   - Employee clicks email link.
   - Logs in or registers global `users` credentials.
   - System links user to `gym_user`, provisions `employee_profiles`, and attaches the Spatie role with `team_id = gym.id`.
   - Status transitions to `approved`.

### C. Multi-Gym Context Switching
When an authenticated user accesses the system:
1. If accessing via gym subdomain (`metro.fitforge.app`):
   - Tenant resolution establishes `TenantContext` for "Metro Fitness".
   - Middleware confirms user has an active `gym_user` record for Metro Fitness.
   - Spatie RBAC evaluates permissions strictly for `team_id = metro.id`.
2. If accessing via platform portal or user has multiple gyms:
   - User header / navigation bar renders the **Gym Switcher Dropdown**.
   - Switching gym redirects to the respective subdomain or sets the active tenant session token.

### D. Account Deactivation vs Gym Leaving
- **Gym-Specific Suspension/Departure:** Setting `gym_user.status = suspended` or `cancelled` disables access to that specific gym tenant. The user's access to other gyms and their global `users` login remains active.
- **Global User Ban:** Setting `users.status = banned` (executed by Platform Super Admin) immediately revokes all authentication tokens and sessions across all gyms.

---

## 5. Summary Schema Blueprint (Identity Models)

```sql
-- Global human identity
CREATE TABLE `users` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `email_verified_at` TIMESTAMP NULL,
  `password` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(30) NULL,
  `avatar_url` VARCHAR(500) NULL,
  `status` ENUM('active', 'suspended', 'banned') NOT NULL DEFAULT 'active',
  `remember_token` VARCHAR(100) NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL
);

-- Tenant pivot
CREATE TABLE `gym_user` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `gym_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `status` ENUM('pending', 'approved', 'suspended', 'inactive') NOT NULL DEFAULT 'approved',
  `joined_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  UNIQUE KEY `uk_gym_user` (`gym_id`, `user_id`),
  FOREIGN KEY (`gym_id`) REFERENCES `gyms` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);

-- Specialized Member Profile
CREATE TABLE `member_profiles` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `gym_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `member_code` VARCHAR(50) NOT NULL,
  `emergency_contact_name` VARCHAR(255) NULL,
  `emergency_contact_phone` VARCHAR(50) NULL,
  `medical_conditions` TEXT NULL,
  `fitness_goals` TEXT NULL,
  `qr_checkin_token` VARCHAR(64) NOT NULL UNIQUE,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  UNIQUE KEY `uk_gym_member_code` (`gym_id`, `member_code`),
  FOREIGN KEY (`gym_id`) REFERENCES `gyms` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);

-- Specialized Employee Profile
CREATE TABLE `employee_profiles` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `gym_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `job_title` VARCHAR(100) NOT NULL,
  `specialization` VARCHAR(255) NULL,
  `bio` TEXT NULL,
  `hourly_rate` DECIMAL(10,2) NULL,
  `commission_rate` DECIMAL(5,2) NULL,
  `hire_date` DATE NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  UNIQUE KEY `uk_gym_employee` (`gym_id`, `user_id`),
  FOREIGN KEY (`gym_id`) REFERENCES `gyms` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);
```
