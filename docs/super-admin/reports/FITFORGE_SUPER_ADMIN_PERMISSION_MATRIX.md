# FitForge — Super Admin Permission & RBAC Matrix
**Document Version:** 2.0.0  
**Scope:** Multi-Tenant Role-Based Access Control Architecture  
**Underlying Engine:** Spatie Laravel-Permission (with `teams => true`)

---

## 1. Role Hierarchy & Scoping Principles

FitForge implements a dual-layer permission hierarchy:

1. **Platform Scope (`team_id IS NULL`):**  
   Platform operators with global administrative authority across all tenants. These users are assigned the `super_admin` role. Their access is guarded at the HTTP gateway by `App\Http\Middleware\EnsureSuperAdmin`.

2. **Tenant Facility Scope (`team_id = gym_id`):**  
   Gym operators, employees, and members whose authorities are bound to a single tenant facility. Their operations are strictly scoped by Spatie's team context and the global `TenantScope` on Eloquent models.

3. **Self Scope (`user_id = auth_id`):**  
   Athletes and members who may only view or update their own personal workout logs, measurements, and profile records.

```
                     ┌───────────────────────────────────┐
                     │    Platform Super Admin           │
                     │    (Scope: Platform Global)       │
                     └─────────────────┬─────────────────┘
                                       │ Cross-Tenant Governance / Impersonation
                     ┌─────────────────┴─────────────────┐
                     ▼                                   ▼
       ┌───────────────────────────┐       ┌───────────────────────────┐
       │   Tenant Alpha (Gym #1)   │       │   Tenant Beta (Gym #2)    │
       │   Scope: team_id = 1      │       │   Scope: team_id = 2      │
       ├───────────────────────────┤       ├───────────────────────────┤
       │ • gym_owner               │       │ • gym_owner               │
       │ • gym_manager             │       │ • gym_manager             │
       │ • trainer                 │       │ • trainer                 │
       │ • floor_staff             │       │ • floor_staff             │
       │ • member                  │       │ • member                  │
       └───────────────────────────┘       └───────────────────────────┘
```

---

## 2. Comprehensive Capability Matrix

| Operational Capability | Platform Super Admin | Gym Owner | Gym Manager | Trainer / Coach | Floor Staff | Gym Member | Scope & Enforcement Mechanism |
|---|:---:|:---:|:---:|:---:|:---:|:---:|---|
| **Access Super Admin Console (`/super-admin/*`)** | **YES** | NO | NO | NO | NO | NO | Global (`EnsureSuperAdmin` middleware) |
| **View Cross-Tenant Platform Dashboard** | **YES** | NO | NO | NO | NO | NO | Global |
| **Approve / Reject Gym Onboarding Applications** | **YES** | NO | NO | NO | NO | NO | Global (`super_admin` role) |
| **Suspend / Reactivate Any Facility Tenant** | **YES** | NO | NO | NO | NO | NO | Global (`PlatformAuditService` logged) |
| **1-Click Audited Impersonation of Gym Owner** | **YES** | NO | NO | NO | NO | NO | Global (Session-tracked & dual-audited) |
| **Manage FitForge SaaS Plans & Pricing** | **YES** | NO | NO | NO | NO | NO | Global (`SaasPlan` model) |
| **Record & Verify B2B SaaS Subscription Payments** | **YES** | NO | NO | NO | NO | NO | Global (`SaasPayment` model) |
| **Configure Runtime Feature Flags & Kill Switches** | **YES** | NO | NO | NO | NO | NO | Global (Cache-backed) |
| **Publish Platform-Wide Broadcast Banners** | **YES** | NO | NO | NO | NO | NO | Global (Cache-backed) |
| **Manage Global Exercise Movement Catalog** | **YES** | NO | NO | NO | NO | NO | Global (`gym_id IS NULL`) |
| **Export All Gyms & Audit Trail CSVs** | **YES** | NO | NO | NO | NO | NO | Global (Forensically logged) |
| **Provision / Deactivate Platform Super Admins** | **YES** | NO | NO | NO | NO | NO | Global (Guarded against self-lockout) |
| **Configure Gym Facility Settings & Branding** | **YES** | **YES** | **YES** | NO | NO | NO | Tenant-Scoped (`team_id = gym.id`) |
| **Create & Update Gym Membership Packages** | **YES** | **YES** | **YES** | NO | NO | NO | Tenant-Scoped (Alters catalog only) |
| **Onboard Facility Staff & Trainers** | **YES** | **YES** | **YES** | NO | NO | NO | Tenant-Scoped |
| **Register & Enroll Gym Athletes / Members** | **YES** | **YES** | **YES** | NO | **YES** | NO | Tenant-Scoped |
| **Record Athlete Membership Fee Payments** | **YES** | **YES** | **YES** | NO | **YES** | NO | Tenant-Scoped (`payments` table) |
| **Authorize Athlete Membership Refunds** | **YES** | **YES** | NO | NO | NO | NO | Tenant-Scoped (`refund_requests` table) |
| **Execute Floor Turnstile Fast Check-In** | **YES** | **YES** | **YES** | **YES** | **YES** | NO | Tenant-Scoped (Kiosk API) |
| **Log Workout Routines & Sets** | NO | **YES** | **YES** | **YES** | NO | **YES** | Self / Athlete-Scoped |
| **View Personal Pass & Payment Receipts** | NO | NO | NO | NO | NO | **YES** | Self-Scoped (`user_id = auth.id`) |

---

## 3. Strict Permission Isolation Safeguards

1. **Zero Implicit Inheritance:** Gym owners do **not** inherit platform super admin rights. The `User::isSuperAdmin()` method explicitly tests for `role === 'super_admin'`, preventing tenant owners from escalating privileges.
2. **Backdoor Elimination:** The developer password bypass array has been completely removed from `AppServiceProvider`. All authentication requires cryptographic hash verification via `Hash::check()`.
3. **Email Heuristic Prohibition:** Role resolution never relies on email substrings (e.g. `*@fitforge.com` or `superadmin` in address).
4. **Impersonation Sandbox:** While impersonating a gym owner, all actions executed by the operator are constrained by the tenant owner's role boundaries, and every mutation is audited with the supervisor's true user ID.
