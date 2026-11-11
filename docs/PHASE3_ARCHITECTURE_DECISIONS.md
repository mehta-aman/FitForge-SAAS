# FITFORGE ARCHITECTURE SPECIFICATION
## Phase 3 — Architecture Decision Records (ADR Register)

- **Document ID:** `FITFORGE-ARCH-P3-008`
- **Module:** `Core/Architecture`
- **Status:** Approved Architecture Decisions / Implementation Authorizations Pending
- **Target Framework:** Laravel 13 (PHP 8.4)

---

## ADR Index

| ADR ID | Title | Status | Date |
| :--- | :--- | :---: | :---: |
| **ADR-001** | Multi-Tenancy Strategy: Shared-Database Row-Level Isolation vs Multi-Database | **APPROVED** | 2026-11-11 |
| **ADR-002** | Identity Architecture: Global User Identity with Contextual Profiles | **APPROVED** | 2026-11-11 |
| **ADR-003** | Domain Routing & Local Development Resolution Vectors | **APPROVED** | 2026-11-11 |
| **ADR-004** | Immutability of the Option A Financial Access Boundary | **APPROVED** | 2026-11-11 |
| **ADR-005** | Zero-Lockout Legacy Authentication & On-the-Fly Password Upgrade | **APPROVED** | 2026-11-11 |
| **ADR-006** | Multi-Tenant Authorization via Spatie Laravel-Permission Teams | **APPROVED** | 2026-11-11 |
| **ADR-007** | Fail-Closed Tenancy Model & IDOR Defense-in-Depth | **APPROVED** | 2026-11-11 |

---

## ADR-001: Multi-Tenancy Strategy: Shared-Database Row-Level Isolation

### Context
FitForge is a commercial multi-tenant gym management SaaS designed to serve hundreds of independent gym operators, ranging from single boutique studios to multi-location fitness franchises. We had to decide between:
1. Multi-Database Tenancy (separate MySQL database per gym).
2. Shared-Database Tenancy with Row-Level Discriminator (`gym_id`).

### Decision
We choose **Shared-Database Tenancy with Row-Level Discriminator (`gym_id`)** combined with automatic Eloquent Global Scoping (`TenantScope`).

### Consequences
- **Positive:**
  - Dramatically lower infrastructure cost and connection overhead.
  - Zero database provisioning delays during gym registration onboarding.
  - Global user cross-gym identity (e.g., coach at Gym A, member at Gym B) is supported cleanly with native relational integrity.
  - Test suites execute at maximum speed with standard database transactions.
- **Negative:**
  - Requires bulletproof global scoping on all tenant models to prevent cross-tenant data leakage.
  - Mitigated by our automated `TenantScope` and comprehensive Pest IDOR test suite.

---

## ADR-002: Identity Architecture: Global User Identity with Contextual Profiles

### Context
Gym members frequently train at multiple clubs or transition into coaches/owners. Storing gym-specific data (emergency contacts, biometric measurements, coach hourly rates) on the global `users` table causes data pollution and GDPR/privacy violations.

### Decision
Separate the human identity into three tiers:
1. `users`: Global credentials, name, email, auth password, system status.
2. `gym_user`: Pivot linking user to a specific gym with approval/membership status.
3. Dedicated contextual profiles: `member_profiles` for fitness/medical/biometrics and `employee_profiles` for certifications/pay rates.

### Consequences
- **Positive:**
  - Complete data isolation: Gym A cannot inspect medical notes entered at Gym B.
  - Clean database schemas without sparse columns.
  - A user can be an Owner at Gym 1, Coach at Gym 2, and Member at Gym 3 simultaneously without data collision.
- **Negative:**
  - Requires joined queries or eager-loading when fetching complete member or coach records.

---

## ADR-003: Domain Routing & Local Development Resolution Vectors

### Context
Production uses subdomains (`{slug}.fitforge.app`) and custom domains (`cname`). However, local development on macOS (`localhost:8000`, `127.0.0.1:8000`) does not natively support arbitrary wildcards without DNS configuration.

### Decision
Implement three prioritized resolution vectors in `ResolveTenant` middleware:
1. Production: Subdomain extraction from HTTP `Host` header (`{slug}.fitforge.test` or custom domain lookup).
2. Local Development & API Testing: Explicit request header `X-Gym-Slug: {slug}`.
3. Fallback: Query/Session parameter `?tenant={slug}` allowed strictly in `local` environment.

### Consequences
- **Positive:**
  - Frictionless local testing and seamless automated Pest testing without needing local DNS masq daemons.
  - 100% production-parity behavior when running in staging/production environments.

---

## ADR-004: Immutability of the Option A Financial Access Boundary

### Context
Legacy Codebase A proved that operational gym managers and floor staff must never be given unrestricted access to gym gross revenues, payment ledgers, or dues totals. Furthermore, staff permission management systems must not allow accidental or malicious assignment of financial privileges to non-owners.

### Decision
Enforce the **Option A Financial Security Boundary** at the architectural core:
1. 11 financial and administrative permissions are marked `is_owner_only = true`.
2. A hardcoded server-side gate (`OptionAFinancialSecurity::enforce()`) intercepts all authorization checks. Even if an owner-only permission is accidentally inserted into `model_has_permissions` or `tbl_admin_permissions` for a non-owner, the engine strictly returns `false`.
3. Operations managers are granted access only to a dedicated case-specific refund review queue, where all payment ledgers and gross totals are stripped.

### Consequences
- **Positive:**
  - Eliminates insider financial fraud and unauthorized revenue visibility.
  - Preserves 100% parity with Codebase A security standards.

---

## ADR-005: Zero-Lockout Legacy Authentication & On-the-Fly Password Upgrade

### Context
Codebase A contains legacy users with unsalted 32-character hexadecimal MD5 hashes. Migrating to standard Laravel Bcrypt without a bridge would lock out all existing gym members.

### Decision
Implement `LegacyHashUserProvider` extending Laravel's `EloquentUserProvider`:
1. Check standard Laravel Bcrypt first.
2. If failed and stored hash matches 32-char hex pattern, test `hash_equals(md5($password), $hash)`.
3. If matched, immediately update `users.password` with `Hash::make($password)` and create an audit log entry.

### Consequences
- **Positive:**
  - 100% backward compatibility for all migrated legacy members.
  - Zero password reset friction on launch day.
  - Automatic, seamless upgrade to modern cryptography upon first login.

---

## ADR-006: Multi-Tenant Authorization via Spatie Laravel-Permission Teams

### Context
FitForge requires granular RBAC across 28 distinct legacy permissions. Because users hold different roles in different gyms, role assignments must be scoped to the tenant.

### Decision
Adopt **Spatie Laravel-Permission 6.x** configured with `teams => true`, where `team_id` represents `gyms.id`.
- Global platform administrators (`platform_super_admin`) are assigned with `team_id = null`.
- All gym staff, owners, and members are assigned roles with `team_id = $gym->id`.

### Consequences
- **Positive:**
  - Standard, battle-tested Laravel authorization directives (`@can`, `Gate::allows`, `$user->hasRole`).
  - Native tenant role switching: changing `setPermissionsTeamId($gym->id)` immediately scopes all role/permission checks.

---

## ADR-007: Fail-Closed Tenancy Model & IDOR Defense-in-Depth

### Context
Multi-tenant security failures typically occur when a route or model query executes without checking tenant boundaries, returning cross-tenant data.

### Decision
Adopt an aggressive **Fail-Closed Strategy**:
1. If a tenant route is accessed with an invalid or missing gym slug, the system aborts with **HTTP 404 (Not Found)**.
2. If `TenantScope` executes when no tenant context is set, it appends `WHERE 1 = 0` (preventing any records from being read).
3. Direct ID lookups (e.g. `/api/members/123`) automatically include `WHERE gym_id = current_tenant`, returning 404 if the record belongs to another gym (IDOR mitigation).

### Consequences
- **Positive:**
  - System defaults to denying access if any misconfiguration or routing anomaly occurs.
  - Zero cross-tenant data leaks.
