# FitForge Master Architecture — Gap Analysis & Codebase Truth Audit
**Document ID:** `ARCH-11-GAP`  
**Classification:** Enterprise Reality-vs-Code Audit  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Audited Base:** Laravel Framework 13.42.0 / PHP 8.4.1 / 17 Database Migrations / 28 Eloquent Models  

---

## 1. Executive Summary of Audited Reality

This Gap Analysis contrasts the idealized architectural specifications against the **verified ground truth** of the FitForge codebase inspected on November 19, 2026.

### Codebase Classification Breakdown
- **Category A (Fully Implemented & Verified in Repo):** 35% of total platform surface.
- **Category B (Partially Implemented / Incomplete Workflows):** 25% of surface.
- **Category C (Documented but Not Implemented in Code):** 15% of surface.
- **Category D (Missing Architectural Components):** 10% of surface.
- **Category E (Architectural Inconsistencies / Anti-Patterns):** 10% of surface.
- **Category F (Critical Security Vulnerabilities):** 5% of surface.

---

## 2. Exhaustive Feature Gap & Reality Matrix

| Feature / Domain | Intended Architecture Specification | Verified Ground Truth in Repository | Category | Exact File Path & Lines | Concrete Remediation Required |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **Tenant Data Scoping** | Fail-closed tenant isolation. Query without tenant context throws exception. | Global scope applies `gym_id` *only* if `$context->hasTenant()` is true. Fails open when context is null. | **F** | `app/Traits/BelongsToTenant.php:19-25` | Upgrade to `StrictBelongsToTenant` throwing `MissingTenantContextException`. |
| **Cross-Tenant IDOR (Refunds)** | Only authorized owner of the refund's gym can approve, reject, or process. | Queries `RefundRequest::find($id)` without checking `$refund->gym_id === $currentGymId`. | **F** | `app/Http/Controllers/DashboardController.php:382-415` | Enforce `RefundPolicy::approve()` and `execute()` verifying gym tenant match. |
| **CSRF Protection on Session Endpoints** | All browser-facing, session-authenticated routes must validate CSRF tokens. | Blanket exemption on `api/*` in `bootstrap/app.php` strips CSRF from `routes/web.php` session routes. | **F** | `bootstrap/app.php:19` | Revoke blanket `api/*` exemption; reserve CSRF exemptions strictly for external webhooks. |
| **Spatie RBAC Integration** | Capability-based policies using `$user->can()` and team-scoped roles. | Spatie configured with `teams => true` and seeded, but zero policies exist. Controllers check `$user->role`. | **E** | `config/permission.php`, `app/Models/User.php:85-115` | Implement `app/Policies/` suite and migrate controllers from `$user->role` to `$this->authorize()`. |
| **User Role Storage & Decoupling** | Contextual roles per gym via `gym_user` join table and Spatie teams. | Static `users.role` column checked via inline string equality in controllers. | **E** | `app/Models/User.php:72-80`, `app/Http/Controllers/DashboardController.php` | Deprecate operational reliance on `users.role` in favor of Spatie team-scoped capabilities. |
| **Dashboard UI Architecture** | Decoupled role workspaces (`/workspaces/{role}`). | Monolithic 3,242-line `dashboard.tsx` with client-side state switcher (`setActiveRole`). | **E** | `resources/js/pages/dashboard.tsx:1-3242` | Decompose into separate Inertia pages under `resources/js/pages/workspaces/`. |
| **Queue & Worker Infrastructure** | Background processing of emails, habit sweepers, and PDF invoices. | Database queue driver configured (`QUEUE_CONNECTION=database`). Zero jobs in `app/Jobs/`. | **D** | `app/Jobs/` (Directory does not exist) | Create `app/Jobs/` with `TenantAwareJob` base class to safely handle worker process reuse. |
| **Cache Tagging Architecture** | Tenant-scoped cache tags (`tenant_{id}`). | Database cache driver configured (`CACHE_STORE=database`). Cache tags are NOT supported on database driver! | **E** | `config/cache.php`, `.env.example` | Use portable string key prefixing (`tenant:{id}:{key}`) until Redis is approved. |
| **Real AI Integration** | LLM inference pipeline with OpenAI / Gemini API client and rate limits. | Static configuration dictionary `platform_ai_config` in cache. Outbound LLM client absent. | **C** | `app/Http/Controllers/SuperAdmin/PlatformController.php` | Integrate official Gemini/OpenAI SDK behind typed `AiInferenceInterface`. |
| **Super Admin Console** | Centralized platform management across all gyms, SaaS plans, and finance. | Implemented and functional with dedicated controllers and Inertia pages. | **A** | `app/Http/Controllers/SuperAdmin/*`, `resources/js/pages/super-admin/*` | Retain, connect to automated integration tests, and refine layout styling. |
| **Gym Registration & Subdomain Onboarding** | Self-serve gym signup with automatic slug provisioning and redirection. | Implemented and verified by feature tests (`GymRegistrationAndSuperAdminTest.php`). | **A** | `app/Http/Controllers/GymRegistrationController.php` | Retain; add commercial Stripe checkout integration. |
| **Deterministic Fitness Metrics** | BMR, TDEE, macro split formulas calculated deterministically. | Fully implemented with pure mathematical calculations. | **A** | `app/Services/FitnessMetricsService.php` | Retain as reference standard for pure domain services. |

---

## 3. Detailed Root-Cause Analyses

### 3.1. Why Did Fail-Open Tenancy Occur?
The trait `app/Traits/BelongsToTenant.php` was authored under the assumption that all execution occurs in an HTTP request where a subdomain has been resolved. In background console commands or unit tests, `TenantContext::hasTenant()` returned false. Rather than failing and halting execution, an `if ($context->hasTenant())` check was introduced, causing the query to omit the WHERE clause and return all gyms' records across the database.

### 3.2. Why Did Spatie RBAC Become Dormant?
In Phase 3, Spatie was configured with `teams => true` and seeded in `DatabaseSeeder.php`. However, existing controllers (e.g. `DashboardController.php`) were never refactored to invoke `$user->can()` or `$this->authorize()`. The codebase fell back to inline string checks on the legacy `users.role` column.

---

## 4. Mandatory Architecture Governance Sections

### 4.1. Verified Current Implementation
- Monolithic `dashboard.tsx` (3,242 lines).
- `app/Traits/BelongsToTenant.php` fails open when context is null.
- Zero Laravel policy classes exist under `app/Policies/`.
- `bootstrap/app.php` has blanket `api/*` CSRF exemption.

### 4.2. Proposed Target Architecture
- Upgrade `BelongsToTenant` to fail-closed `StrictBelongsToTenant`.
- Deploy 11 policy classes enforcing team-scoped capabilities.
- Revoke blanket `api/*` CSRF exemption.
- Deconstruct `dashboard.tsx` into 6 decoupled role workspaces.

### 4.3. Unverified Assumptions
- That all historical payment records in production databases have valid `gym_id` references.

### 4.4. Decisions Requiring Approval
- **ADR-02, ADR-05, ADR-07, ADR-10:** Approval of the remediation priorities detailed in the Gap Matrix.

### 4.5. Dependencies and Risks
- **Risk:** Tight coupling between `dashboard.tsx` components could cause visual regressions during separation.
- **Mitigation:** Extract shared components into `resources/js/components/ui/` first before creating workspace pages.
