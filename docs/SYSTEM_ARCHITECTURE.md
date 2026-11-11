# FitForge: System Architecture Specification

**Document Reference:** `docs/SYSTEM_ARCHITECTURE.md`  
**Classification:** Overarching Technical Architecture & Multi-Tenant Blueprint  
**Author:** Lead Software Architect  
**Date:** November 11, 2026  
**Status:** Approved Phase 2 Deliverable  

---

## 1. Architectural Style & Constraints

FitForge is engineered as a **Modular Monolith** using:
- **Backend:** Laravel 13.x on PHP 8.4
- **Frontend:** Inertia.js + React 19 + TypeScript
- **Styling:** Tailwind CSS 4.x with Apple iOS Glassmorphism Tokens
- **Database:** MySQL (InnoDB, `utf8mb4_unicode_ci`)
- **Cache & Sessions:** Database / Redis
- **Testing:** Pest v4

---

## 2. Multi-Tenant Request Lifecycle

```
[Inbound Request]
       │
       ▼
[ResolveTenant Middleware]
       │
       ├─► 1. Extract host / subdomain (e.g. `ironforge.fitforge.app`)
       ├─► 2. Query `gyms` table by slug or custom domain
       ├─► 3. If found: Set `TenantContext::set($gym)`
       └─► 4. If not found: Fail closed (Abort 404 / Redirect to platform)
       │
       ▼
[TenantScope (Global Eloquent Scope)]
       │
       └─► Injects `WHERE gym_id = current_tenant_id()` on all queries
       │
       ▼
[Spatie RBAC & Domain Policies]
       │
       └─► Evaluates permissions within current tenant team context (`team_id = gym_id`)
       │
       ▼
[Inertia.js Controller]
       │
       └─► Returns Inertia::render('Domain/Page', [...props])
       │
       ▼
[React 19 + iOS Glassmorphism UI]
```

---

## 3. Security & Boundary Hardening

1. **Owner-Only Financial Isolation:**
   - General financial ledger access and refund approvals are strictly locked to `gym_owner`.
   - Managers may only access explicitly assigned refund requests.
2. **Fail-Closed Tenancy:**
   - Missing or mismatched tenant contexts abort immediately with HTTP 404 or 403.
   - Cross-tenant record lookups (e.g. attempting to view Gym A's member receipt from Gym B's domain) are blocked server-side by `TenantScope`.
3. **Cryptographic Bridge:**
   - Legacy MD5 passwords from legacy databases are verified via `LegacyHashUserProvider` and transparently upgraded to Bcrypt upon first login.
