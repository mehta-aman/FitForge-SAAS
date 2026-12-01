# FitForge — Super Admin Architecture & Platform Design
**Document Version:** 2.0.0  
**Author:** Principal SaaS Architect & Platform Engineering Lead  
**Scope:** Multi-Tenant Gym & Fitness Studio Management SaaS Console

---

## 1. System Overview & Architectural Topology

FitForge is engineered as a high-performance **Modular Monolith** using **Laravel 12** on the backend and **Inertia.js + React 19 + TypeScript** on the frontend, styled with **Tailwind CSS v4** and backed by **PostgreSQL**.

The Super Admin Console is the primary administrative cockpit for FitForge platform operators. It operates strictly across tenant boundaries under explicit authorization, providing global cross-facility governance without compromising tenant isolation or corrupting business logic.

```
                              ┌──────────────────────────────────────┐
                              │     FitForge Apex SaaS Platform       │
                              │           (fitforge.com)             │
                              └──────────────────┬───────────────────┘
                                                 │
                  ┌──────────────────────────────┴──────────────────────────────┐
                  ▼                                                             ▼
  ┌───────────────────────────────────┐                         ┌───────────────────────────────────┐
  │     Dedicated Super Admin         │                         │     Multi-Tenant Application      │
  │     Console (/super-admin)        │                         │     ({subdomain}.fitforge.com)    │
  ├───────────────────────────────────┤                         ├───────────────────────────────────┤
  │ • EnsureSuperAdmin Middleware     │                         │ • TenantScope / Spatie Team ID    │
  │ • Dual-Context Impersonation      │                         │ • Gym Facility Operations         │
  │ • B2B SaaS Subscriptions & Plans  │                         │ • Coach Floor & Attendance Kiosk  │
  │ • Cross-Tenant Forensics & Audits │                         │ • Athlete Profiles & Workouts     │
  └─────────────────┬─────────────────┘                         └─────────────────┬─────────────────┘
                    │                                                             │
                    └──────────────────────────────┬──────────────────────────────┘
                                                   ▼
                               ┌──────────────────────────────────────┐
                               │   Authoritative PostgreSQL Database   │
                               │  Shared Multi-Tenant Core + B2B SaaS │
                               └──────────────────────────────────────┘
```

---

## 2. Layout & Shell Architecture

The Super Admin Console uses a dedicated, independent layout hierarchy located at `resources/js/layouts/super-admin/`:

1. **`SuperAdminLayout` (`super-admin-layout.tsx`):**
   - Renders the responsive desktop/mobile frame.
   - Enforces high-contrast dark OLED styling (`bg-zinc-950`).
   - Displays page headers with dynamic breadcrumb navigation and action slots.
   - Injects the **Persistent Amber Impersonation Alert Banner** when `session('impersonating_superadmin_id')` is active.

2. **`SuperAdminSidebar` (`super-admin-sidebar.tsx`):**
   - Independent 72-pixel collapsible navigation rail with 8 distinct collapsible groups.
   - Real-time route highlighting and active URL state matching.
   - Expand/collapse drawer support for smaller viewports.

3. **`SuperAdminHeader` (`super-admin-header.tsx`):**
   - Universal search shortcut (`⌘K` / `Ctrl+K`) triggering the Global Data Explorer.
   - Quick-action dropdown for instant gym registration and master exercise creation.
   - Platform status indicators (system uptime, unread support inquiries).
   - Impersonation quick-exit button.

---

## 3. The 8 Navigation Groups (54 Administrative Screens & Workspaces)

The console organizes all platform operations into 8 comprehensive navigation domains:

### Group A: Overview
- **Dashboard (`/super-admin/dashboard`):** 15 real-time database KPIs, 6-month SaaS revenue trajectory, plan distribution, pending gym approvals, and live audit stream.
- **Platform Analytics (`/super-admin/analytics`):** Cross-tenant subscriber growth, gym registrations by tier, churn rates, and gym density.
- **Recent Activities (`/super-admin/activities`):** Forensic activity stream across all tenants.

### Group B: Business Management
- **All Gyms & Studios (`/super-admin/gyms`):** Master directory of all tenant facilities with lifecycle state management.
- **Pending Applications (`/super-admin/gyms/pending`):** Queue of unapproved onboarding applications with 1-click verified approval/rejection.
- **17-Tab Deep-Dive Gym Workspace (`/super-admin/gyms/{gym}`):**
  1. *Overview:* Health status, plan, revenue, and quick actions.
  2. *Business Profile:* Legal registration, business type, contact numbers, address.
  3. *Owner Details:* Verified user identity, approval status, email, phone.
  4. *Administrators:* Staff granted administrative privileges.
  5. *Staff & Coaches:* Trainers, managers, and floor staff with assignments.
  6. *Members:* Athlete registry specific to the gym.
  7. *Memberships:* Booking passes, active dates, balance due.
  8. *Membership Packages:* Catalog tiers offered by this gym.
  9. *Gym Payments:* Payments collected by the gym from athletes.
  10. *SaaS Subscription:* FitForge subscription contract, period, and tier.
  11. *Gym Settings:* Payment rules, attendance gates, and operating hours.
  12. *Branding:* Facility logos, brand accent colors, white-label configs.
  13. *Domains:* Subdomain (`{slug}.fitforge.com`) and custom vanity domains.
  14. *Storage:* Uploaded assets, profile photos, document storage metrics.
  15. *Activity Logs:* Tenant-scoped immutable audit log stream.
  16. *Support History:* Tickets submitted by this gym.
  17. *Data Management:* Archive facility, export CSV, initiate GDPR deletion.
- **Gym Owners (`/super-admin/owners`):** Platform-wide directory of verified facility proprietors.
- **Gym Administrators (`/super-admin/administrators`):** Tenant staff with administrative rights.
- **All Staff & Coaches (`/super-admin/staff`):** Consolidated roster of trainers and floor personnel.
- **All Gym Members (`/super-admin/members` & `/super-admin/members/{user}`):** Global athlete directory with cross-facility detail views.
- **Global Memberships (`/super-admin/memberships`):** Cross-facility ledger of active passes.
- **Gym Packages (`/super-admin/packages`):** Global package catalog inspector with contract protection.

### Group C: SaaS Management
- **SaaS Dashboard (`/super-admin/saas`):** FitForge ARR, MRR, active licenses, and tier adoption.
- **SaaS Plans (`/super-admin/saas/plans`):** Multi-tier pricing configuration (Starter, Pro, Enterprise) with quotas.
- **Subscription Management (`/super-admin/saas/subscriptions`):** Active tenant contracts, renewal dates, and status.
- **Feature Entitlements (`/super-admin/saas/entitlements`):** Feature matrix controlling AI coaches, custom domains, and kiosk scanners.

### Group D: Finance Management
- **Financial Dashboard (`/super-admin/finance`):** FitForge B2B billing health, receivables, and collections.
- **All SaaS Payments (`/super-admin/finance/payments`):** B2B payment transactions with manual bank transfer verification.
- **Overdue Payments (`/super-admin/finance/overdue`):** Invoices past due with dunning alerts.
- **Invoices & Receipts (`/super-admin/finance/invoices`):** Downloadable tax-compliant B2B invoices.
- **Refund Management (`/super-admin/finance/refunds`):** FitForge subscription refund ledger.
- **Revenue Reports (`/super-admin/finance/reports`):** Monthly and annual gross/net subscription receipts.

### Group E: Central Data Management
- **Global Data Explorer (`/super-admin/data/explorer`):** Universal multi-entity search across gyms, athletes, staff, packages, and invoices.
- **Data Export Center (`/super-admin/data/export`):** Audited streaming CSV exports of gyms and platform logs.
- **Archived Records (`/super-admin/data/archived`):** Suspended facilities and deactivated user records.
- **Data Retention & Deletion (`/super-admin/data/retention`):** GDPR privacy compliance workbench.

### Group F: Platform Management
- **Global Exercise Library (`/super-admin/platform/exercises`):** Standardized master movements (`gym_id IS NULL`) with video demos.
- **AI Management (`/super-admin/platform/ai`):** Model selection (Gemini, OpenAI), token quotas, and consumption telemetry.
- **Feature Flags (`/super-admin/platform/feature-flags`):** Runtime emergency kill switches and experimental toggles.
- **Platform Announcements (`/super-admin/platform/announcements`):** System-wide broadcast banners with severities.
- **Notification Templates (`/super-admin/platform/notifications`):** Email and SMS templates with merge tags.
- **Domain Management (`/super-admin/platform/domains`):** Wildcard subdomain routing and TLS certificate tracking.
- **Branding Management (`/super-admin/platform/branding`):** White-label platform branding defaults.
- **Integrations & APIs (`/super-admin/platform/integrations`):** Stripe, Razorpay, Resend, Twilio, and Turnstile status.

### Group G: Customer Operations
- **Support Tickets (`/super-admin/customer/tickets` & `.../{ticket}`):** Multi-agent ticketing inbox with internal notes.
- **Customer Communication (`/super-admin/customer/communication`):** Direct liaisons to gym owners.
- **Complaints & Disputes (`/super-admin/customer/disputes`):** Escalated customer grievances.
- **Support Analytics (`/super-admin/customer/analytics`):** First-response times and SLA compliance.

### Group H: Security & System
- **Platform Administrators (`/super-admin/security/administrators`):** Super Admin user provisioning and status toggling.
- **Roles & Permissions (`/super-admin/security/roles`):** Spatie multi-tenant RBAC registry.
- **Login History (`/super-admin/security/logins`):** Active user sessions and client telemetry.
- **Security Monitoring (`/super-admin/security/monitoring`):** Real-time posture tracking and threat alerts.
- **Global Audit Logs (`/super-admin/security/audit-logs`):** Immutable forensic audit trail.
- **Backup Management (`/super-admin/security/backups`):** Database snapshots and recovery retention.
- **System Health (`/super-admin/security/health`):** PHP, Laravel, PostgreSQL connection, and memory telemetry.
- **Platform Settings (`/super-admin/security/settings`):** Global MFA enforcement, lockout durations, and password rules.

---

## 4. Cryptographic Dual-Context Impersonation Lifecycle

```
[Super Admin] ──(Click "Impersonate")──▶ GymController::impersonate()
                                             │
      ┌──────────────────────────────────────┴──────────────────────────────────────┐
      ▼                                                                             ▼
Store Session Keys:                                                  PlatformAuditService::log():
• impersonating_superadmin_id = {admin.id}                           • action: superadmin.impersonate_start
• impersonated_gym_id = {gym.id}                                     • actor_role: super_admin
• impersonation_reason = {reason}                                    • impersonated_by_id: {admin.id}
                                                                     • ip_address: {request.ip}
                                             │
                                             ▼
                                  Auth::login($gym->owner)
                                             │
                                             ▼
                               Redirect to /dashboard (Tenant Context)
                                             │
                       [Amber Floating Banner Rendered on All Pages]
                                             │
                                  (Performs Tenant Support)
                                             │
[Click "Exit Impersonation"] ────────▶ GymController::exitImpersonation()
                                             │
                                             ▼
                               Re-authenticate Super Admin (admin.id)
                               Clear Impersonation Session Keys
                               Audit Log: superadmin.impersonate_end
                                             │
                                             ▼
                               Redirect to /super-admin/gyms
```

1. **State Preservation:** When a Super Admin impersonates a gym owner, `Auth::login($owner)` shifts the active user context so tenant-scoping middleware cleanly scopes models to the gym.
2. **Accountability:** The `impersonating_superadmin_id` session variable ensures that all mutations made during this window are permanently tagged with `impersonated_by_id` in `audit_logs`.
3. **Fail-Safe Exit:** The exit route (`/super-admin/exit-impersonation`) only requires the `auth` middleware, guaranteeing that the operator can always break out of the impersonation session regardless of the impersonated user's role.
