# FITFORGE PRODUCT DISCOVERY
# 02. Complete System Design Extraction

- **Document ID:** `FITFORGE-DISC-002`
- **Classification:** Comprehensive System Architecture & Portal Design Extraction
- **Discovery Date:** 2026-11-11
- **Source Authority:** Derived from `docs/PRODUCT_VISION.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/DOMAIN_MODULES.md`, `docs/DESIGN_SYSTEM.md`, and `docs/PHASE3_*.md`.
- **Status:** Extracted Architectural Reference

---

## 1. High-Level System Architecture: Modular Monolith

FitForge is architected as an enterprise-grade **Modular Monolith** built on **Laravel 13 (PHP 8.4)** and **Inertia.js + React 19 (TypeScript)** with **Tailwind CSS** and MySQL 8.0+.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FITFORGE CLIENT LAYERS                          │
│   Web Browser (Inertia React 19) │ Mobile Responsive Web │ Kiosk Poster│
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / Inertia Protocol
┌───────────────────────────────────▼────────────────────────────────────┐
│                  CORE PLATFORM LAYER (app/Core/)                       │
├────────────────────────────────────────────────────────────────────────┤
│ • Tenancy Engine: ResolveTenant Middleware, TenantContext, TenantScope │
│ • Security Engine: LegacyHashUserProvider, OptionAFinancialSecurity   │
│ • Model Traits: BelongsToTenant, HasUuid, LogsActivity                 │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                 12 DOMAIN MODULES (app/Modules/)                       │
├──────────────────┬──────────────────┬──────────────────┬───────────────┤
│ 1. Platform      │ 2. Tenancy       │ 3. Identity      │ 4. GymMgmt    │
├──────────────────┼──────────────────┼──────────────────┼───────────────┤
│ 5. Members       │ 6. Memberships   │ 7. AttendanceOps │ 8. Finance    │
├──────────────────┼──────────────────┼──────────────────┼───────────────┤
│ 9. Workforce     │ 10. Fitness      │ 11. Nutrition    │ 12. AiCoach   │
└──────────────────┴──────────────────┴──────────────────┴───────────────┘
                                    │ Eloquent ORM
┌───────────────────────────────────▼────────────────────────────────────┐
│              SHARED MYSQL DATABASE WITH ROW-LEVEL SCOPING              │
│            users (Global) │ gyms │ tenant-scoped domain tables         │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Multi-Tenancy Architecture & Request Lifecycle

### 2.1 Storage & Isolation Strategy
- **Shared-Database Model:** Single MySQL database with row-level discriminator (`gym_id BIGINT UNSIGNED NOT NULL`).
- **Automatic Scoping (`BelongsToTenant`):** Attaches `TenantScope` to all tenant-owned models. Any `SELECT`, `UPDATE`, or `DELETE` query automatically appends `WHERE gym_id = current_tenant_id`.
- **Automatic Stamping:** Model `creating` hook automatically stamps `model->gym_id = TenantContext::idOrFail()`.
- **Fail-Closed Guarantee:** If a query executes on a tenant model without an active tenant context, `TenantScope` executes `WHERE 1 = 0`, guaranteeing zero cross-tenant data leaks.

### 2.2 Domain Resolution Vectors
1. **Production Subdomain:** Host header parsed against domain (e.g. `iron.fitforge.app` -> slug `iron`).
2. **Verified Custom Domain:** Host header matched against `gyms.custom_domain` (e.g. `ironfitness.com`).
3. **Platform Root Domain:** `fitforge.app` sets `TenantContext = null` (Platform Super Admin context).
4. **Development Fallbacks:** `X-Gym-Slug` request header or `?tenant=` parameter (strictly restricted to `APP_ENV=local,testing`).

---

## 3. Global Identity vs Contextual Tenant Planes

FitForge completely eliminates user role collisions across gyms by bifurcating identity into two independent planes:

```
                            ┌────────────────────────┐
                            │     users (Global)     │
                            │  id, email, password   │
                            └───────────┬────────────┘
                                        │
             ┌──────────────────────────┼──────────────────────────┐
             ▼                          ▼                          ▼
  ┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
  │ gym_user (Tenant 1) │    │ gym_user (Tenant 2) │    │ gym_user (Tenant 3) │
  │ Role: gym_owner     │    │ Role: trainer       │    │ Role: member        │
  │ status: active      │    │ status: active      │    │ status: active      │
  └──────────┬──────────┘    └──────────┬──────────┘    └──────────┬──────────┘
             │                          │                          │
             ▼                          ▼                          ▼
  ┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
  │ gyms (owner_id)     │    │ employee_profiles   │    │ member_profiles     │
  │ full fiscal command │    │ certifications, pay │    │ biometrics, goals   │
  └─────────────────────┘    └─────────────────────┘    └─────────────────────┘
```

1. **Global Identity Plane (`users`):** Contains user credentials, email, password, phone, avatar, and system status (`active`, `suspended`, `banned`). Never contains `gym_id`.
2. **Contextual Membership Plane (`gym_user`):** The pivot linking a user to a gym with status (`pending`, `approved`, `suspended`, `inactive`).
3. **Dedicated Profile Tables:**
   - `member_profiles`: Member code, biometrics, emergency contacts, medical notes, unique `qr_checkin_token`.
   - `employee_profiles`: Job title, specialization, certifications, hourly pay rate, commission rate.
   - Allows a coach who also exercises as a member to maintain both profiles simultaneously without data pollution.

---

## 4. The 6 Portals: Structure & Role-Directed Navigation

FitForge defines six specialized portals tailored to user roles:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FITFORGE 6-PORTAL MATRIX                        │
├────────────────────┬───────────────────────────────────┬───────────────┤
│ Portal Name        │ Target User / Primary Actor       │ URL Context   │
├────────────────────┼───────────────────────────────────┼───────────────┤
│ 1. Platform Super  │ SaaS Platform Administrator       │ Platform Root │
│ 2. Gym Owner       │ Legal Gym Owner (Full Fiscal)     │ Gym Subdomain │
│ 3. Gym Manager     │ Operations Manager (Restricted)   │ Gym Subdomain │
│ 4. Coach / Trainer │ Personal Trainer & Floor Coach    │ Gym Subdomain │
│ 5. Member          │ Active Gym Member / Athlete       │ Gym Subdomain │
│ 6. Public Website  │ Prospective Member / Public Kiosk │ Gym Subdomain │
└────────────────────┴───────────────────────────────────┴───────────────┘
```

### 4.1 Portal 1: Platform Super Admin
- **Role:** `platform_super_admin` (`team_id = null`).
- **Context:** Root domain (`app.fitforge.com/super-admin`).
- **Core Screens:**
  1. Platform KPI Overview (Total Gyms, Total Active MRR, System Load, Error Rate).
  2. Gym Tenant Directory (Create Tenant, Suspend/Activate, Impersonation Inspection).
  3. B2B SaaS Subscriptions (Billing Tiers, Invoices, Gateway Webhook Logs).
  4. Platform Audit Trail (Cross-tenant security logs).

### 4.2 Portal 2: Gym Owner Portal (Executive Control Center)
- **Role:** `gym_owner` (`team_id = gyms.id`).
- **Context:** Subdomain (`{slug}.fitforge.com/admin` or `/dashboard`).
- **Core Screens:**
  1. Executive Dashboard (Gross Revenue, Today Check-Ins, Active Passes, Monthly Growth).
  2. Member Directory & Onboarding (Search, Filter by Plan/Status, Member Profiles).
  3. Memberships & Plans (Tiered Packages, Duration Configuration, Category Editor).
  4. Financials & Ledgers (Gross Payments, Partial Dues, Outstanding Receivables, Tax Exports).
  5. Refund Approvals Hub (Review manager submissions, approve/reject, disburse).
  6. Attendance & Operations (Live floor count, check-in history, printable QR poster).
  7. Workforce & Coaches (Staff list, approval queue, commission rates, permission overrides).
  8. Fitness & Routines (Global exercises, gym routine templates).
  9. Lost & Found Management (Item reports, claim releases, disposal logs).
  10. Gym Branding & Settings (Logo, brand color, business hours, initial payment policies).

### 4.3 Portal 3: Gym Manager Portal (Operations Console)
- **Role:** `gym_manager` (`team_id = gyms.id`).
- **Context:** Subdomain (`{slug}.fitforge.com/admin`).
- **Security Invariant (Option A):** Strictly barred from gross financials, payment ledgers, or arbitrary receipt browsing.
- **Core Screens:**
  1. Operational Dashboard (Daily Check-Ins, Active Members, Pending Applications, Floor Count).
  2. Member Management (Register Member, Update Profiles, Apply Membership Freezes).
  3. Membership Plan View (View packages, manage plan categories).
  4. Attendance Hub (Manual desk check-in, live headcount, kiosk mode).
  5. Assigned Refund Queue (Submit refund requests, view assigned case status only).
  6. Lost & Found Hub (Log reported items, handle member claim verification).
  7. Routine Management (Assign workout splits to members).

### 4.4 Portal 4: Coach / Trainer Portal (Fitness Hub)
- **Role:** `trainer` (`team_id = gyms.id`).
- **Context:** Subdomain (`{slug}.fitforge.com/coach`).
- **Core Screens:**
  1. Coach Dashboard (Assigned Clients, Today's Client Sessions, Progress Alerts).
  2. Client Directory (View assigned members, health notes, attendance consistency).
  3. Workout Routine Builder (Drag-and-drop exercise builder, sets/reps/rest assignments).
  4. Biometrics & Progress Tracking (Log client weigh-ins, body circumferences, body fat %).
  5. Exercise Library (Browse video demos, muscle group instructions).

### 4.5 Portal 5: Member Portal (Athlete Mobile-First Experience)
- **Role:** `member` (`team_id = gyms.id`).
- **Context:** Subdomain (`{slug}.fitforge.com/portal`).
- **Layout:** Mobile-first with persistent bottom navigation bar.
- **Core Screens:**
  1. Today's Schedule & Routine (Active daily workout split, rest day banner).
  2. Active Membership Pass (Digital squircle pass, status badge, dynamic QR check-in code).
  3. Workout Tracker (Log sets, reps, weights, active rest timer countdown).
  4. Biometrics & Body Condition (Weight log, muscle mass, waist/chest charts, habit streaks).
  5. My Billing & Receipts (Download own itemized receipts, view partial dues).
  6. Lost & Found Gallery (Browse lost items, submit claim request).

### 4.6 Portal 6: Public Gym Website & Onboarding
- **Role:** Unauthenticated visitor.
- **Context:** Subdomain root (`{slug}.fitforge.com`).
- **Core Screens:**
  1. Gym Branded Landing Page (Gym logo, banner, business hours, equipment highlights).
  2. Tiered Membership Packages (Basic, Premium, Elite pricing cards).
  3. Member Self-Registration Wizard (Contact info, fitness goals, account creation).
  4. Unified Dual Login (Single screen auto-directing staff vs members).
  5. Printable QR Kiosk Station (`/kiosk` full-screen front-desk attendance scan).

---

## 5. UI Design System & Component Foundation

FitForge standardizes on an Apple-inspired **iOS Glassmorphism Design System** calibrated for athletic SaaS:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   PREMIUM ATHLETIC GLASSMORPHISM                       │
├────────────────────────────────────────────────────────────────────────┤
│ • Dark Surface:  rgba(18, 18, 22, 0.78)  [Obsidian Glass]              │
│ • Light Surface: rgba(255, 255, 255, 0.85) [Zinc Glass]                │
│ • Backdrop Blur: backdrop-filter: blur(20px) saturate(180%)           │
│ • Specular Edge: inset 0 1px 0 rgba(255, 255, 255, 0.08)               │
│ • Brand Accents: Athletic Gold (#F59E0B) & Performance Cyan (#38BDF8)   │
│ • Squircles:     sm: 12px (buttons) │ md: 18px (cards) │ lg: 28px (hero)│
└────────────────────────────────────────────────────────────────────────┘
```

### Core Reusable Components:
1. **`GlassCard`:** Frosted glass container with squircle radius and top specular lightbar.
2. **`KpiWidget`:** Athletic counter card with trend badges (`+14.2%`), icon container, and subtitle.
3. **`SquircleButton`:** Spring-animated button with 8 variants (`gold`, `cyan`, `glass`, `danger`).
4. **`StatusBadge`:** Pulsing indicator dot supporting 11 pass states (`active`, `frozen`, `scheduled`, `expired`, `pending`, `paid`, `partial`, `refunded`, etc.).
5. **`DataTable`:** Responsive table with skeleton loader, empty states, and pagination.
6. **`ModalSheet`:** Sliding drawer panel (bottom drawer on mobile, right panel on desktop).
7. **`ThemeToggle`:** Instant light/dark/system switcher with anti-flicker SSR cookie injection.
8. **`PortalLayout`:** Context-aware navigation wrapper adapting links by user role.
