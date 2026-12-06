# FITFORGE ARCHITECTURE SPECIFICATION
## Phase 3 — Database Schema & Entity Relationship Diagram (ERD)

- **Document ID:** `FITFORGE-ARCH-P3-004`
- **Module:** `Core/Database`
- **Status:** Architecture Proposal / Ready for Implementation Authorization
- **Target Framework:** Laravel 13 (PHP 8.4) + MySQL 8.0+ / InnoDB

---

## 1. Visual Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ gyms : "owns"
    users ||--o{ gym_user : "affiliates"
    users ||--o{ member_profiles : "has"
    users ||--o{ employee_profiles : "has"
    users ||--o{ model_has_roles : "assigned"
    users ||--o{ model_has_permissions : "overrides"
    users ||--o{ audit_logs : "triggers"

    gyms ||--o{ gym_user : "members/staff"
    gyms ||--o{ member_profiles : "scopes"
    gyms ||--o{ employee_profiles : "scopes"
    gyms ||--o{ roles : "defines (teams)"
    gyms ||--o{ audit_logs : "records"

    roles ||--o{ role_has_permissions : "contains"
    permissions ||--o{ role_has_permissions : "assigned_to"
    permissions ||--o{ model_has_permissions : "granted_to"
    roles ||--o{ model_has_roles : "holds"

    users {
        bigint_unsigned id PK
        varchar_255 name
        varchar_255 email UK
        timestamp email_verified_at
        varchar_255 password
        varchar_30 phone
        varchar_500 avatar_url
        enum status "active, suspended, banned"
        varchar_100 remember_token
        timestamp created_at
        timestamp updated_at
    }

    gyms {
        bigint_unsigned id PK
        char_36 uuid UK
        varchar_100 name
        varchar_60 slug UK
        varchar_255 custom_domain UK
        bigint_unsigned owner_id FK
        varchar_500 logo_url
        varchar_20 brand_color
        text address
        varchar_50 phone
        varchar_255 email
        enum status "active, pending, suspended"
        json settings
        timestamp created_at
        timestamp updated_at
    }

    gym_user {
        bigint_unsigned id PK
        bigint_unsigned gym_id FK
        bigint_unsigned user_id FK
        enum status "pending, approved, suspended, inactive"
        timestamp joined_at
        bigint_unsigned approved_by_user_id FK
        timestamp created_at
        timestamp updated_at
    }

    member_profiles {
        bigint_unsigned id PK
        bigint_unsigned gym_id FK
        bigint_unsigned user_id FK
        varchar_50 member_code
        varchar_255 emergency_contact_name
        varchar_50 emergency_contact_phone
        text medical_conditions
        text fitness_goals
        varchar_64 qr_checkin_token UK
        date date_of_birth
        enum gender "male, female, other"
        timestamp created_at
        timestamp updated_at
    }

    employee_profiles {
        bigint_unsigned id PK
        bigint_unsigned gym_id FK
        bigint_unsigned user_id FK
        varchar_100 job_title
        varchar_255 specialization
        text bio
        decimal_10_2 hourly_rate
        decimal_5_2 commission_rate
        date hire_date
        timestamp created_at
        timestamp updated_at
    }

    roles {
        bigint_unsigned id PK
        bigint_unsigned team_id FK
        varchar_255 name
        varchar_255 guard_name
        timestamp created_at
        timestamp updated_at
    }

    permissions {
        bigint_unsigned id PK
        varchar_255 name UK
        varchar_255 guard_name
        varchar_50 category
        tinyint_1 is_owner_only
        timestamp created_at
        timestamp updated_at
    }

    audit_logs {
        bigint_unsigned id PK
        bigint_unsigned gym_id FK
        bigint_unsigned user_id FK
        varchar_100 action
        varchar_100 entity_type
        bigint_unsigned entity_id
        json old_values
        json new_values
        varchar_45 ip_address
        text user_agent
        timestamp created_at
    }
```

---

## 2. Comprehensive Schema & Table DDL

### Table 1: `users` (Global Person)
```sql
CREATE TABLE `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `email_verified_at` TIMESTAMP NULL DEFAULT NULL,
  `password` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(30) NULL DEFAULT NULL,
  `avatar_url` VARCHAR(500) NULL DEFAULT NULL,
  `status` ENUM('active', 'suspended', 'banned') NOT NULL DEFAULT 'active',
  `remember_token` VARCHAR(100) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`),
  KEY `users_status_index` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Table 2: `gyms` (Tenants)
```sql
CREATE TABLE `gyms` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` CHAR(36) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(60) NOT NULL,
  `custom_domain` VARCHAR(255) NULL DEFAULT NULL,
  `owner_id` BIGINT UNSIGNED NOT NULL,
  `logo_url` VARCHAR(500) NULL DEFAULT NULL,
  `brand_color` VARCHAR(20) NOT NULL DEFAULT '#6366f1',
  `address` TEXT NULL DEFAULT NULL,
  `phone` VARCHAR(50) NULL DEFAULT NULL,
  `email` VARCHAR(255) NULL DEFAULT NULL,
  `status` ENUM('active', 'pending', 'suspended') NOT NULL DEFAULT 'active',
  `settings` JSON NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `gyms_uuid_unique` (`uuid`),
  UNIQUE KEY `gyms_slug_unique` (`slug`),
  UNIQUE KEY `gyms_custom_domain_unique` (`custom_domain`),
  KEY `gyms_owner_id_foreign` (`owner_id`),
  KEY `gyms_status_index` (`status`),
  CONSTRAINT `gyms_owner_id_foreign` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Table 3: `gym_user` (Tenant Relationship Pivot)
```sql
CREATE TABLE `gym_user` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `gym_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `status` ENUM('pending', 'approved', 'suspended', 'inactive') NOT NULL DEFAULT 'approved',
  `joined_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `approved_by_user_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `gym_user_unique` (`gym_id`, `user_id`),
  KEY `gym_user_gym_id_index` (`gym_id`),
  KEY `gym_user_user_id_index` (`user_id`),
  KEY `gym_user_status_index` (`gym_id`, `status`),
  CONSTRAINT `gym_user_gym_id_foreign` FOREIGN KEY (`gym_id`) REFERENCES `gyms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `gym_user_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `gym_user_approver_foreign` FOREIGN KEY (`approved_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Table 4: `member_profiles` (Tenant Scoped Member Data)
```sql
CREATE TABLE `member_profiles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `gym_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `member_code` VARCHAR(50) NOT NULL,
  `emergency_contact_name` VARCHAR(255) NULL DEFAULT NULL,
  `emergency_contact_phone` VARCHAR(50) NULL DEFAULT NULL,
  `medical_conditions` TEXT NULL DEFAULT NULL,
  `fitness_goals` TEXT NULL DEFAULT NULL,
  `qr_checkin_token` VARCHAR(64) NOT NULL,
  `date_of_birth` DATE NULL DEFAULT NULL,
  `gender` ENUM('male', 'female', 'other') NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `member_profiles_qr_unique` (`qr_checkin_token`),
  UNIQUE KEY `member_profiles_gym_user_unique` (`gym_id`, `user_id`),
  UNIQUE KEY `member_profiles_gym_code_unique` (`gym_id`, `member_code`),
  KEY `member_profiles_gym_id_index` (`gym_id`),
  CONSTRAINT `member_profiles_gym_id_foreign` FOREIGN KEY (`gym_id`) REFERENCES `gyms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `member_profiles_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Table 5: `employee_profiles` (Tenant Scoped Staff Data)
```sql
CREATE TABLE `employee_profiles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `gym_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `job_title` VARCHAR(100) NOT NULL,
  `specialization` VARCHAR(255) NULL DEFAULT NULL,
  `bio` TEXT NULL DEFAULT NULL,
  `hourly_rate` DECIMAL(10,2) NULL DEFAULT NULL,
  `commission_rate` DECIMAL(5,2) NULL DEFAULT NULL,
  `hire_date` DATE NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `employee_profiles_gym_user_unique` (`gym_id`, `user_id`),
  KEY `employee_profiles_gym_id_index` (`gym_id`),
  CONSTRAINT `employee_profiles_gym_id_foreign` FOREIGN KEY (`gym_id`) REFERENCES `gyms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `employee_profiles_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Table 6: `audit_logs` (Tenant-Aware Compliance & Audit Trail)
```sql
CREATE TABLE `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `gym_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `user_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(100) NOT NULL,
  `entity_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `old_values` JSON NULL DEFAULT NULL,
  `new_values` JSON NULL DEFAULT NULL,
  `ip_address` VARCHAR(45) NULL DEFAULT NULL,
  `user_agent` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `audit_logs_gym_id_index` (`gym_id`),
  KEY `audit_logs_user_id_index` (`user_id`),
  KEY `audit_logs_action_index` (`action`),
  KEY `audit_logs_created_at_index` (`created_at`),
  CONSTRAINT `audit_logs_gym_id_foreign` FOREIGN KEY (`gym_id`) REFERENCES `gyms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `audit_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 3. Spatie Permissions Schema with Multi-Tenancy

Using Spatie standard migration modified for `team_id`:
- `roles`: `(id, team_id, name, guard_name)` where `team_id` references `gyms.id` (NULL for global roles).
- `model_has_roles`: `(role_id, model_type, model_id, team_id)`.
- `permissions`: `(id, name, guard_name, category, is_owner_only)`.
- `role_has_permissions`: `(permission_id, role_id)`.
- `model_has_permissions`: `(permission_id, model_type, model_id, team_id)`.

---

## 4. Key Performance & Isolation Indexes

1. **Composite Tenant Keys:** Every query in the system will filter by `WHERE gym_id = ? AND ...`. Indexes are created with `gym_id` as the leading column:
   - `INDEX (gym_id, status)` on `gym_user`
   - `INDEX (gym_id, member_code)` on `member_profiles`
   - `INDEX (gym_id, created_at)` on `audit_logs`
2. **Deterministic Lookup Keys:**
   - `UNIQUE (slug)` on `gyms` ensures $O(1)$ tenant resolution from HTTP Host headers.
   - `UNIQUE (qr_checkin_token)` on `member_profiles` enables instant contactless kiosk check-in.
