# FitForge Master Architecture — Executive Architecture & Strategic Vision
**Document ID:** `ARCH-01-EXEC`  
**Classification:** Enterprise Architecture Blueprint & Master Specification  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Application Stack:** Laravel Framework 13.42.0 / PHP 8.4.1 (composer `^8.3`) / Inertia.js React 3.0.0 / React 19.2.0 / Tailwind CSS v4.0.0 / SQLite (default) / MySQL & PostgreSQL (supported)  

---

## 1. Executive Summary

FitForge is a commercial, multi-tenant B2B2C Software-as-a-Service (SaaS) platform engineered for fitness studios, commercial gyms, personal trainers, and health clubs. The platform serves three distinct operational constituencies:
1. **Platform Operators (Super Admins):** Central operators who govern tenant gyms, provision SaaS subscription plans, monitor platform metrics, maintain platform security, and perform authorized, time-limited, audited tenant support.
2. **Tenant Operations (Gym Owners, Managers, Floor Staff, Trainers):** Facility operators who manage branding, employee roles, member onboarding, packages, bookings, check-in kiosks, and client coaching.
3. **End Consumers (Gym Members & Athletes):** Clients who track workout routines, log body measurements, view personal attendance, pay membership dues, and consume fitness programming.
4. **Public Visitors (Guests):** Unauthenticated visitors exploring public gym landing pages, reviewing pricing packages, or registering new gyms. Guests are an unauthenticated client state, not a persisted database role.

This document serves as the canonical executive specification for FitForge. It has been validated against the actual repository configuration to eliminate unverified assumptions regarding database engines, cache infrastructure, and security models.

```mermaid
flowchart TD
    subgraph Clients["Verified Client Tier"]
        TenantWeb["Gym Portal & Workspaces\n({slug}.fitforge.test)"]
        SuperAdmin["Super Admin Console\n(fitforge.test/super-admin)"]
        Kiosk["Kiosk Check-In Terminal\n({slug}.fitforge.test/kiosk)"]
        PublicGuest["Public Gym Portal / Guest Landing\n(Unauthenticated Visitor)"]
    end

    subgraph Gateway["Routing & Security Gateway"]
        HostRouter["Host-Aware Routing (Subdomain / Custom Domain / Root)"]
        ResolveTenantMW["ResolveTenant Middleware (Sets TenantContext & Team ID)"]
        CsrfSecurity["CSRF & Session Validation Pipeline"]
    end

    subgraph ApplicationTier["Modular Monolith Application Tier (Laravel 13.42 / PHP 8.4)"]
        direction TB
        DomainModules["14 Business Modules (app/Modules/*)"]
        Policies["Laravel Policies & Capability Gates"]
        QueueWorkers["Asynchronous Job Dispatcher (Default: Database Queue)"]
    end

    subgraph PersistenceTier["Persistence & Data Tier"]
        DB[(Relational Database\nDefault: SQLite | Staging/Prod: PostgreSQL/MySQL)]
        SessionStore[(Session Store: Database Driver)]
        CacheStore[(Cache Store: Database Driver / Cache Locks)]
        FileStore[(Storage: Local Filesystem / Optional S3)]
    end

    TenantWeb --> HostRouter
    SuperAdmin --> HostRouter
    Kiosk --> HostRouter
    PublicGuest --> HostRouter
    HostRouter --> ResolveTenantMW
    ResolveTenantMW --> CsrfSecurity
    CsrfSecurity --> Policies
    Policies --> DomainModules
    DomainModules --> QueueWorkers
    DomainModules --> DB
    DomainModules --> SessionStore
    DomainModules --> CacheStore
    DomainModules --> FileStore
```

---

## 2. Master Architecture Decision Record (ADR) Register

The following Architecture Decision Records (ADRs) govern all technical decisions across the FitForge platform:

| ADR ID | Decision Category | Chosen Strategy | Decision Status | Rationale, Trade-offs & Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **ADR-01** | **System Topology** | **Modular Monolith** | **Approved** | Avoids premature distributed transaction complexity, network latency, and infrastructure costs. Preserves transactional atomicity within a single database while maintaining strict modular boundaries in `app/Modules/`. |
| **ADR-02** | **Multi-Tenancy Model** | **Shared-Schema / Tenant Column (`gym_id`) with Fail-Closed Global Scopes** | **Approved** | Avoids database-per-tenant migration drift and connection pool exhaustion. Fail-closed global scope (`StrictBelongsToTenant`) halts execution if tenant context is missing. Does **not** rely on database-level PostgreSQL RLS, remaining portable across SQLite, MySQL, and PostgreSQL. |
| **ADR-03** | **Identity & User Architecture** | **Global Identity with Contextual Tenant Memberships (`gym_user`)** | **Approved** | `users` represent unique human identities across FitForge. A single user can belong to multiple gyms via `gym_user` pivot with different roles per gym, avoiding identity duplication. |
| **ADR-04** | **Routing Architecture** | **Host-Aware Dual-Surface Routing** | **Approved** | Root domain (`fitforge.test`, `app.fitforge.com`) strictly serves Platform Landing, Super Admin Console, and Gym Registration. Subdomains (`{slug}.fitforge.test`) and verified custom domains serve gym workspaces and portals. |
| **ADR-05** | **Authorization Engine** | **Spatie Laravel-Permission (Teams Mode) + Explicit Laravel Policies** | **Approved** | Spatie permissions evaluate within the active `team_id` (`gym_id`). Every controller mutation must invoke `$this->authorize('action', $model)`. Inline string checks (`$user->role === 'owner'`) are deprecated. |
| **ADR-06** | **Financial Ledger Integrity** | **Immutable Financial Records (Zero Soft-Deletes)** | **Approved** | Payments represent historical legal transactions and must never be soft-deleted. Reversals and corrections must be recorded as distinct refund or adjustment records. |
| **ADR-07** | **CSRF & API Security** | **Session CSRF Protection for Internal Endpoints** | **Approved** | Blanket exemptions for `api/*` in `bootstrap/app.php` are revoked. Internal browser-facing routes use session authentication and require CSRF validation. External webhooks use signature verification. |
| **ADR-08** | **Super Admin Impersonation** | **Secure Server-Side Session Exchange** | **Approved** | Super Admin tenant impersonation is time-limited, audited, and exchanged via server-side session state. Signed tokens in URL query parameters are strictly forbidden. |
| **ADR-09** | **Asynchronous Operations** | **Tenant-Aware Queued Jobs** | **Approved** | Heavy workloads (PDF generation, emails, AI plan generation) execute via queued jobs carrying `gym_id`. Jobs set and reset `TenantContext` to prevent context leakage across worker task reuses. |
| **ADR-10** | **Frontend Architecture** | **Inertia.js 3 + React 19 + Decoupled Role Workspaces** | **Approved** | The monolithic 3,242-line `dashboard.tsx` is decommissioned. Dedicated workspace page components exist for each actor, hydrated with backend-authorized props. Supports both light and dark themes. |

---

## 3. High-Priority Audit Findings & Ground Truth

A line-by-line inspection of the actual repository revealed the following discrepancies between earlier architectural assumptions and real code:

1. **Database & Infrastructure Reality:**
   - Previous documents assumed PostgreSQL 15+ with PostgreSQL Row-Level Security (RLS) and Redis caching.
   - **Repository Reality:** The codebase is configured with `DB_CONNECTION=sqlite` by default in `.env.example` and `config/database.php`. Session, cache, and queue drivers are all set to `database`. Redis, Horizon, and PostgreSQL RLS do not exist in active migrations or composer dependencies.
   - **Architectural Correction:** Tenancy and security must be enforced reliably at the **application layer** using fail-closed Eloquent scopes and Laravel Policies, ensuring full compatibility across SQLite (local/testing), MySQL, and PostgreSQL (production).
2. **Existing Models & Schema Names:**
   - Previous documents invented table names like `members`, `staff`, and `membership_packages`.
   - **Repository Reality:** The real database schema uses `member_profiles`, `employee_profiles`, `packages`, `bookings`, `payments`, `refund_requests`, and `gym_user`.
   - **Architectural Correction:** All domain modules, policies, and documentation must reference the true database models.
3. **Fail-Open Tenant Scoping (`App\Traits\BelongsToTenant`):**
   - The current trait adds the global scope `where('gym_id', ...)` *only* `if ($context->hasTenant())`. When executed outside tenant context, queries run completely unconstrained across all gyms.
   - **Architectural Correction:** Replace with `StrictBelongsToTenant`, throwing `MissingTenantContextException` unless explicitly wrapped in an authorized bypass block.
4. **CSRF Exemption on Session Routes:**
   - `bootstrap/app.php:19` exempts all `api/*` routes from CSRF validation. However, routes like `api/members`, `api/payments`, and `api/super-admin/*` reside in `routes/web.php` and rely on session cookies.
   - **Architectural Correction:** Remove the blanket `api/*` exemption. Internal routes require CSRF tokens.

---

## 4. Role Hierarchy & Business Rule Alignment

The platform enforces strict role boundaries:

```mermaid
flowchart TD
    subgraph PlatformGov["Platform Governance (fitforge.test)"]
        SuperAdmin["Super Admin\n(Platform Governance, SaaS Billing, Audited Tenant Support)"]
    end

    subgraph TenantOps["Tenant Operations ({slug}.fitforge.test)"]
        Owner["Gym Owner\n(Full Commercial Authority, Financial Ledger, Reports, Refunds)"]
        Manager["Gym Manager\n(Operations, Check-in, Rosters, Assigned Refunds Only, NO Ledger/Reports)"]
        FloorStaff["Floor Staff / Front Desk\n(Check-in, POS Collection, Member Onboarding, NO Reports/Refund Approval)"]
        Trainer["Trainer / Fitness Coach\n(Assigned Members Only, Workout Routines, Measurements)"]
    end

    subgraph EndUser["End Users & Public"]
        Member["Gym Member\n(Personal Profile, Workouts, Measurements, Own Receipts)"]
        Guest["Guest / Visitor\n(Unauthenticated Browser, Public Portal, Registration Only)"]
    end

    SuperAdmin -.->|Audited Time-Limited Session| TenantOps
    Owner --> Manager
    Manager --> FloorStaff
    Manager --> Trainer
    FloorStaff --> Member
    Trainer --> Member
```

---

## 5. Mandatory Architecture Governance Sections

### 5.1. Verified Current Implementation
- **Framework:** Laravel Framework 13.42.0 running on PHP 8.4.1.
- **Frontend:** Inertia.js React 3.0.0, React 19.2.0, Tailwind CSS v4.0.0, TypeScript 5.7.2.
- **Drivers:** `DB_CONNECTION=sqlite`, `SESSION_DRIVER=database`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database`, `FILESYSTEM_DISK=local`.
- **Identity Model:** `users` table with nullable `gym_id` and many-to-many `gym_user` pivot.
- **Tenant Scope:** 17 Eloquent models use `App\Traits\BelongsToTenant`.

### 5.2. Proposed Target Architecture
- Transition to `StrictBelongsToTenant` with fail-closed query evaluation.
- Activate Spatie Laravel-Permission in team mode (`team_id = gym_id`) backed by 11 explicit Laravel Policies.
- Retire monolithic `dashboard.tsx` in favor of dedicated workspace suites.
- Asynchronous tenant-aware queue workers with proper context resets on worker reuse.

### 5.3. Unverified Assumptions
- Availability of PostgreSQL or MySQL in production (repository currently defaults to SQLite).
- Availability of Redis and Horizon in production environments.
- High-volume transaction loads requiring horizontal pod scaling.

### 5.4. Decisions Requiring Approval
1. **Production Database Engine Selection:** Formal approval to standardize on PostgreSQL or MySQL for production environments.
2. **Production Cache/Queue Infrastructure:** Decision to introduce Redis and Horizon for high-concurrency production deployments vs retaining database-backed queues.
3. **Receipt Number Scoping:** Decision to prefix receipt numbers with tenant slug (`{slug}-REC-0001`) to prevent global unique collisions.

### 5.5. Dependencies and Risks
- **Worker Memory Leakage Risk:** Long-running queue workers (`queue:work`) may retain previous tenant context if not cleanly reset in job middleware.
- **Breaking Changes Risk:** Refactoring `BelongsToTenant` to fail closed will immediately break any test or command running without a mock tenant context. All tests and commands must be updated in tandem.
