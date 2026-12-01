# FitForge Master Architecture — Security Architecture & Threat Model
**Document ID:** `ARCH-09-SEC`  
**Classification:** Enterprise Security & Threat Model Specification  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Middleware Stack:** Laravel Fortify 1.37 / Fortify 2FA & Passkeys / `ValidateCsrfTokens` / `ResolveTenant`  

---

## 1. Threat Model & Attack Surface Reassessment

FitForge's multi-tenant architecture is evaluated against the STRIDE threat methodology:

| Threat Category | Potential Attack Vector in FitForge | Target Mitigation & Architecture Defense |
| :--- | :--- | :--- |
| **Spoofing Identity** | Attacker spoofs tenant credentials or session cookies; credential stuffing on login. | Fortify 2FA (TOTP) + Passkeys, hardened session cookies (`HttpOnly`, `SameSite=Lax`, `Secure`), IP/Email brute-force rate limits. |
| **Tampering with Data** | Cross-tenant refund modification or unauthorized booking mutation via IDOR. | Laravel Policies on every route; `StrictBelongsToTenant` fail-closed global query scopes; explicit tenant ID validation. |
| **Repudiation** | An owner denies having issued a refund or deleted member data. | Structured `audit_logs` capturing user ID, role, tenant ID, timestamp, IP address, and JSON before/after state diffs. |
| **Information Disclosure** | Cross-tenant data leakage via fail-open queries or unauthenticated API endpoints. | Revocation of blanket `api/*` CSRF exemption; `StrictBelongsToTenant` throwing exceptions when context is missing; field-level PII masking. |
| **Denial of Service** | Flooding Kiosk check-in or login endpoints with automated requests. | Rate limiting per IP/Tenant (`throttle:60,1`); asynchronous job queues for heavy PDF and AI tasks. |
| **Elevation of Privilege** | Member user exploits static `users.role` to gain owner privileges in another gym. | Spatie team-scoped RBAC (`team_id = gym_id`); deprecation of static `users.role` string checks in favor of granular capability policies. |

---

## 2. Remediation of Audited Security Vulnerabilities

### 2.1. Reassessing CSRF Exemptions & Session Route Security (ADR-07)
- **Current Defect:** `bootstrap/app.php:19` specifies `$middleware->validateCsrfTokens(except: ['api/*']);`.
- **The Reality:** The repository defines routes like `api/members`, `api/payments`, and `api/super-admin/*` inside `routes/web.php`. These routes run through the `web` middleware pipeline and rely on standard browser session cookies (`auth` middleware). Exempting `api/*` removes CSRF protection from state-mutating browser requests!
- **Target Architecture:**
  1. Revoke the blanket `api/*` exemption in `bootstrap/app.php`.
  2. Internal browser-facing action endpoints (whether prefixed with `api/` or `workspaces/`) must require standard CSRF token validation (`X-XSRF-TOKEN`).
  3. CSRF exemptions are reserved **strictly** for stateless third-party webhooks (e.g. `webhooks/stripe`), which are authenticated via cryptographic HMAC signature verification.

### 2.2. Insecure Direct Object Reference (IDOR) Elimination
- **Current Defect:** In `DashboardController.php`, operations like `handleRefund()` and `renewMembership()` retrieve records directly by ID without verifying `$record->gym_id === $tenantContext->getTenantId()`.
- **Target Architecture:**
  1. All resource endpoints utilize route-model binding or explicit model queries scoped to the active tenant:
     ```php
     $refund = RefundRequest::where('gym_id', $tenantContext->getTenantId())
         ->findOrFail($id);
     ```
  2. Every controller mutation invokes its dedicated policy:
     ```php
     $this->authorize('approve', $refund);
     ```

---

## 3. Super Admin Impersonation Security (ADR-08)

### 3.1. Zero URL Credentials Rule
Passing signed impersonation tokens in URL query strings (`?token=xyz`) is **strictly prohibited**. URL parameters leak into browser history, web server access logs, proxy headers, and screenshot shares.

### 3.2. Secure Server-Side Session Exchange
1. Impersonation is initiated via an authenticated POST request to `/api/super-admin/gyms/{gym}/impersonate`.
2. Controller verifies `EnsureSuperAdmin` middleware and checks permission `super_admin.impersonate`.
3. Server generates session keys:
   - `session(['impersonating_superadmin_id' => auth()->id()])`
   - `session(['impersonated_gym_id' => $gym->id])`
   - `session(['impersonation_expires_at' => now()->addMinutes(30)])`
4. Server writes an immutable audit record: `audit_logs` record with `event = 'superadmin.impersonate_start'`.
5. Super Admin is redirected to `{slug}.fitforge.test/dashboard`.
6. High-risk destructive mutations (deleting the gym, resetting owner credentials, or modifying Stripe payout accounts) are **hard-blocked** during active impersonation sessions.
7. An exit action terminates the session and redirects back to the Super Admin console.

---

## 4. Audit Log Immutability & Non-Repudiation

### 4.1. Realistic Enforcement Mechanisms
An audit log cannot be claimed to be "tamper-proof" based merely on application code. True immutability requires database and infrastructure enforcement:
1. **Application Layer:** The `AuditLog` Eloquent model has no `update` or `delete` actions exposed in any controller.
2. **Database Layer:** In production (PostgreSQL/MySQL), a database-level trigger is installed that raises an exception on any `UPDATE` or `DELETE` statement targeting `audit_logs`:
   ```sql
   -- PostgreSQL Immutability Trigger Example
   CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
   RETURNS TRIGGER AS $$
   BEGIN
       RAISE EXCEPTION 'Audit logs are immutable and cannot be updated or deleted.';
   END;
   $$ LANGUAGE plpgsql;

   CREATE TRIGGER trg_audit_logs_immutable
   BEFORE UPDATE OR DELETE ON audit_logs
   FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_modification();
   ```
3. **Storage Layer:** In high-compliance environments, audit logs can be shipped to an external append-only log sink (e.g. AWS CloudWatch / S3 Object Lock with WORM compliance).

---

## 5. Mandatory Architecture Governance Sections

### 5.1. Verified Current Implementation
- `bootstrap/app.php` currently has `$middleware->validateCsrfTokens(except: ['api/*'])`.
- Impersonation currently uses session keys in `SuperAdminController.php`.
- Laravel Fortify is configured with 2FA and passkey authenticatable models.

### 5.2. Proposed Target Architecture
- Remove blanket `api/*` CSRF exemption; enforce CSRF on all internal session routes.
- Enforce explicit tenant match checks in `PaymentPolicy` and `RefundPolicy`.
- Install database trigger on `audit_logs` in production migrations to enforce immutability.

### 5.3. Unverified Assumptions
- That client browsers have third-party cookie access enabled when operating across subdomains (`fitforge.test` vs `{slug}.fitforge.test`), or that session domain is configured correctly (`SESSION_DOMAIN=.fitforge.test`).

### 5.4. Decisions Requiring Approval
- **ADR-07:** Approval to revoke blanket `api/*` CSRF exemption.
- **ADR-08:** Approval of session-only impersonation architecture.

### 5.5. Dependencies and Risks
- **Risk:** Revoking CSRF exemption on `api/*` will break frontend Axios requests if `X-XSRF-TOKEN` is not automatically sent.
- **Mitigation:** Inertia and Axios handle `X-XSRF-TOKEN` headers automatically; verify via automated Pest tests.
