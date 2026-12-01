# FitForge Master Architecture — Implementation Roadmap & Execution Plan
**Document ID:** `ARCH-12-ROAD`  
**Classification:** Enterprise Engineering Execution Roadmap  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Execution Condition:** Documentation and Validation Only. Phase 1 Implementation Awaits Explicit User Approval.  

---

## 1. Roadmap Overview & Phased Execution Strategy

This implementation roadmap establishes the structured, zero-downtime execution sequence to elevate FitForge into a production-ready SaaS platform.

> [!IMPORTANT]
> **Strict Governance Rule:** No implementation of Phase 0, Phase 1, or subsequent phases may begin until this architecture validation pass is formally reviewed and approved by the project lead.

```mermaid
flowchart LR
    P0["Phase 0\nImmediate Security Hardening\n(IDOR, CSRF, Fail-Closed Tenancy)"] --> P1["Phase 1\nRBAC & Policy Enforcement\n(Spatie Team Activation)"]
    P1 --> P2["Phase 2\nFrontend Decomposition\n(Retire dashboard.tsx)"]
    P2 --> P3["Phase 3\nModular Monolith\n(14 Domain Modules)"]
    P3 --> P4["Phase 4\nAsync Infrastructure\n(Tenant-Aware Queues)"]
    P4 --> P5["Phase 5\nAI Inference Gateway\n(Gemini / OpenAI)"]
    P5 --> P6["Phase 6\nSaaS Billing & Stripe\n(Connect Payouts)"]
    P6 --> P7["Phase 7\nKiosk & POS Hardware\n(Scanners & Sound)"]
    P7 --> P8["Phase 8\nProduction Readiness\n(WAF, Pest CI, Launch)"]
```

---

## 2. Detailed Phase Specifications

### Phase 0: Immediate Security Hardening & Zero-Tolerance Remediation
- **Primary Objective:** Eliminate all high-risk security vulnerabilities identified in the audit without modifying the database schema.
- **Key Tasks:**
  1. Patch IDOR in `DashboardController.php` (`handleRefund`, `assignRefund`, `renewMembership`) by verifying tenant match on all record lookups.
  2. Revoke blanket `api/*` CSRF exemption in `bootstrap/app.php`; restrict exemptions strictly to external webhooks.
  3. Upgrade `app/Traits/BelongsToTenant.php` to `StrictBelongsToTenant`, throwing `MissingTenantContextException` when context is null and rejecting mismatched `gym_id` payloads.
- **Target Files:** `bootstrap/app.php`, `app/Http/Controllers/DashboardController.php`, `app/Traits/BelongsToTenant.php`.
- **Database Impact:** None.
- **Definition of Done:** Automated tests `SEC-01`, `SEC-02`, `SEC-03`, and `SEC-05` pass with zero regressions.

---

### Phase 1: Policy Enforcement & Spatie RBAC Activation
- **Primary Objective:** Transition authorization from ad-hoc `$user->role` checks to explicit, team-scoped Laravel Policies.
- **Key Tasks:**
  1. Generate 11 policy classes under `app/Policies/` (`GymPolicy`, `PaymentPolicy`, `RefundPolicy`, `AttendancePolicy`, etc.).
  2. Enforce strict capability boundaries: Manager strictly denied payment ledgers and gross reports; Manager restricted to assigned refund reviews.
  3. Register policies in `AppServiceProvider.php`.
  4. Hydrate Inertia with flat `auth.permissions` and `auth.roles` arrays in `HandleInertiaRequests.php`.
- **Target Files:** `app/Policies/*`, `app/Providers/AppServiceProvider.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `app/Models/User.php`.
- **Database Impact:** None (Spatie tables already exist).
- **Definition of Done:** `SEC-04` passes; zero inline role string comparisons in controllers.

---

### Phase 2: Frontend Monolith Decomposition & Dedicated Workspaces
- **Primary Objective:** Retire the monolithic 3,242-line `dashboard.tsx` and establish decoupled role workspaces.
- **Key Tasks:**
  1. Create role workspace directories under `resources/js/pages/workspaces/` (`owner`, `admin`, `trainer`, `member`, `front-desk`).
  2. Extract reusable UI elements into `resources/js/components/ui/` (`GlassCard`, `KpiWidget`, `DataTable`, `SquircleButton`).
  3. Create dedicated workspace controllers on the backend to provide role-specific Inertia props.
  4. Ensure both Dark and Light themes render flawlessly across all workspaces.
- **Target Files:** `resources/js/pages/dashboard.tsx` (deprecated), `resources/js/pages/workspaces/*`, `resources/js/hooks/use-appearance.tsx`.
- **Database Impact:** None.
- **Definition of Done:** Bundle size reduced by >60%; zero client-side role toggle hacks.

---

### Phase 3: Domain Modular Monolith Realignment
- **Primary Objective:** Structure backend into 14 cohesive business modules under `app/Modules/`.
- **Key Tasks:**
  1. Relocate models, actions, requests, and DTOs into domain modules.
  2. Encapsulate business logic into single-action invokable classes (`RecordPaymentAction`, `RecordCheckInAction`).
  3. Prefix receipt numbers with tenant slug (`{slug}-REC-XXXX`) to eliminate global collision risk.
- **Target Files:** `app/Modules/*`, `app/Http/Controllers/*`.
- **Database Impact:** None (namespaces change; table names remain identical).
- **Definition of Done:** Controllers contain fewer than 50 lines; all business transactions wrapped in Action classes.

---

### Phase 4: Asynchronous Infrastructure, Queues & Events
- **Primary Objective:** Move heavy computations, emails, PDF generation, and notifications to asynchronous background queues.
- **Key Tasks:**
  1. Implement `app/Jobs/` directory with `TenantAwareJob` base class.
  2. Implement queue worker context hygiene (`TenantContext::reset()` executed in job middleware).
  3. Convert DomPDF invoice rendering into an async queued job.
  4. Implement domain event listeners (`PaymentRecorded` -> `SendReceiptNotification`).
- **Target Files:** `app/Jobs/*`, `app/Events/*`, `app/Listeners/*`.
- **Database Impact:** None (Laravel `jobs` table already exists).
- **Definition of Done:** Web request response times drop below 100ms p95.

---

### Phase 5: Real AI Inference Gateway & Adaptive Coaching
- **Primary Objective:** Integrate production-ready LLM pipelines for adaptive workout splits and biometric analysis.
- **Key Tasks:**
  1. Build `AiInferenceInterface` with adapters for Google Gemini and OpenAI.
  2. Implement structured JSON output validation using schema guards.
  3. Add credit consumption and rate-limiting per tenant tier.
  4. Implement asynchronous plan generation job with real-time UI notification.
- **Target Files:** `app/Modules/AI/*`, `app/Services/Ai/*`.
- **Database Impact:** Add `ai_plans` and `ai_usage_logs` tables.
- **Definition of Done:** Member can generate personalized workout split in <5s via background worker.

---

### Phase 6: Commercial SaaS Billing & Stripe Connect
- **Primary Objective:** Enable automated SaaS subscriptions for FitForge platform revenue and Stripe Connect for tenant payouts.
- **Key Tasks:**
  1. Implement Stripe Billing webhooks (`customer.subscription.updated`, `invoice.payment_succeeded`).
  2. Implement Stripe Connect onboarding for gym owners to collect member card dues.
  3. Automate gym tier upgrades/downgrades with prorated calculations.
- **Target Files:** `app/Modules/Finance/*`, `app/Http/Controllers/SuperAdmin/SaasController.php`.
- **Database Impact:** Enhance `saas_subscriptions` and `payments` with Stripe foreign IDs.
- **Definition of Done:** End-to-end automated SaaS subscription checkout and automated revenue split.

---

### Phase 7: Kiosk Terminal & POS Hardware Integration
- **Primary Objective:** Provide bulletproof front-desk operations for physical facility kiosks.
- **Key Tasks:**
  1. Harden `resources/js/pages/kiosk.tsx` with offline token caching for temporary network drops.
  2. Add sound chimes (success chime / denied buzzer) for kiosk check-ins.
  3. Integrate USB/Bluetooth barcode scanner HID input listeners.
  4. Provide ESC/POS thermal receipt printer output.
- **Target Files:** `resources/js/pages/kiosk.tsx`, `app/Modules/Attendance/*`.
- **Database Impact:** None.
- **Definition of Done:** Kiosk processes member check-ins in <300ms with audible confirmation.

---

### Phase 8: Production Hardening, Compliance & High-Availability Launch
- **Primary Objective:** Complete enterprise security verification and prepare infrastructure for global launch.
- **Key Tasks:**
  1. Enforce PHPStan Level 8 across entire codebase with zero errors.
  2. Execute Pest PHP security boundary test suite (11 mandatory tests passing).
  3. Execute Playwright end-to-end browser tests across all 6 workspaces.
  4. Configure Cloudflare WAF, rate limits, and SSL termination.
  5. Conduct disaster recovery backup/restore simulation.
- **Target Files:** `phpstan.neon`, `tests/Feature/*`, `tests/Browser/*`, `.github/workflows/ci.yml`.
- **Database Impact:** Add compound indexes identified in `ARCH-06-DB`.
- **Definition of Done:** 100% CI pass rate; zero critical findings in automated security scan.

---

## 3. Mandatory Architecture Governance Sections

### 3.1. Verified Current Implementation
- Full architecture audit completed and documented across 12 canonical documents in `docs/architecture/`.
- Ground truth verified against codebase.

### 3.2. Proposed Target Architecture
- 9-phase sequential execution roadmap with clear definitions of done and dependencies.

### 3.3. Unverified Assumptions
- That external third-party provider accounts (Stripe Connect, Gemini API, Cloudflare) will be provisioned prior to Phase 5 and Phase 6.

### 3.4. Decisions Requiring Approval
- **Master Roadmap Approval:** Formal approval of the phased execution sequence before Phase 0 / Phase 1 implementation begins.

### 3.5. Dependencies and Risks
- **Risk:** Attempting to begin implementation without explicit sign-off on RBAC and tenancy boundaries risks rework.
- **Mitigation:** Strict enforcement of the STOP rule after this architecture validation pass.
