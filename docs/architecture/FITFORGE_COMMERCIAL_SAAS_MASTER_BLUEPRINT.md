# FitForge — Commercial SaaS Master Architecture & Product Blueprint
**Document ID:** `FITFORGE-COMMERCIAL-SAAS-MASTER-BLUEPRINT`  
**Classification:** Enterprise B2B SaaS Product Blueprint & Execution Roadmap  
**Date:** November 2026  
**Status:** Canonical Master Blueprint (Replacing All Legacy Phase / Wave Sequences)  

---

## 1. Executive Vision: From Dashboard Template to Commercial SaaS

FitForge is not an administrative dashboard template. It is an **Enterprise Multi-Tenant Gym Management Software-as-a-Service (B2B SaaS)** platform designed to power modern fitness facilities, boutique studios, and multi-location athletic clubs.

### The Two-Sided Commercial Model
FitForge operates a dual revenue architecture:
```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 THE FITFORGE COMMERCIAL ENGINE                         │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│   LEVEL 1: FitForge Platform (B2B SaaS Revenue)                                        │
│   FitForge charges Gym Owners recurring subscriptions:                                │
│   • Starter Club (₹3,999 / mo) ─ 1 Facility, Up to 200 members                        │
│   • Pro Athletic Club (₹7,999 / mo) ─ 1 Facility, Up to 750 members, Kiosk, Coach Roster│
│   • Enterprise Network (₹14,999 / mo) ─ Multi-Facility, Unlimited, White-label custom  │
│                                                                                        │
│   LEVEL 2: Gym Facility Operations (B2C Tenant Revenue)                                │
│   Gym Owners charge Members for fitness services:                                      │
│   • Memberships (Monthly, Quarterly, Annual, Punch Cards)                             │
│   • Personal Coaching Sessions & Biometric Assessments                                │
│   • Front-Desk POS (Day passes, merchandise, supplements)                             │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Comprehensive Current State Audit (Ground-Truth Reality)

### 2.1. The Technical Foundation (What is Rock-Solid Today)
The application has moved far beyond a superficial template. The current working tree possesses an enterprise-grade technical core:

| Component | Current State | Verification / Health |
| :--- | :--- | :--- |
| **Automated Test Suite** | **855 Automated Tests Passing** | 4,741 assertions, 0 errors, 0 failures across Pest PHP. |
| **Frontend Production Build** | **Clean Rolldown / Vite Build** | 2,883 modules transform in ~5.4s without compilation errors. |
| **Multi-Tenancy** | **Fail-Closed Subdomain & Context Isolation** | `TenantScope`, `BelongsToTenant`, and `ResolveTenant` middleware prevent cross-gym IDOR. |
| **Role-Based Workspaces** | **5 Independent Workspaces Deployed** | Super Admin (`/super-admin`), Owner (`/workspace/owner`), Manager (`/workspace/manager`), Trainer (`/workspace/trainer`), Member (`/workspace/member`). |
| **Design System** | **Universal Stage 2 Athletic Theme** | Dark and Light glassmorphic styling, Racing Red (`#E11D48`), `<PageHeader>`, `<DataTable>`, `<SquircleButton>`, `<KpiWidget>`, `<ModalSheet>`. |
| **Business Logic Invariants** | **Enforced in Domain Services** | Rule A (freeze ceiling math), Rule B (renewal chaining), Rule C (initial payment thresholds), Option A (financial ledger isolation). |
| **Legacy Debt Eliminated** | **2,670+ Lines of Monoliths Retired** | `overview-tab.tsx` and legacy `super-admin/gyms.tsx` deleted; canonical `/super-admin/gyms` cut over to modular controller. |

### 2.2. The Root Cause of Confusion & Distraction
Why did building this feel overwhelming?
1. **Proliferation of Fragmented Numbering Systems:** The project accumulated "Phases 0–8", "Waves 0–8", "Milestones 4.1–4.3", and "Stages 1–10". Having 4 different tracking taxonomies created cognitive overload.
2. **Module Directory Duplication:** Historical refactors left overlapping folders in `app/Modules/` (`Member` vs `Members`, `Attendance` vs `AttendanceAndOperations`, `Tenant` vs `Tenancy`).
3. **The "Template" vs "SaaS" Gap:** While screens and layouts look great, the critical SaaS connective tissue—**real payment gateways, live staff operations, active hardware scanners, and background queues**—remained split across future phases.

---

## 3. The 4 Commercial Personas & User Journeys

### Persona A: The Gym Owner (B2B SaaS Customer)
- **Problem:** Needs to stop using pen-and-paper or disjointed spreadsheets, prevent front-desk cash leakage, track renewals, and ensure trainers actually train clients.
- **Workflow:** Signs up via `/register-gym` → Selects SaaS plan → Receives active tenant portal → Adds membership packages → Invites Manager and Trainers → Monitors daily cashflow & check-ins.

### Persona B: The Gym Manager & Front-Desk Staff (Operational User)
- **Problem:** Faces morning and evening check-in rush hours, handling renewals, issuing walk-in day passes, managing lost & found.
- **Workflow:** Logs into `/workspace/manager` → Operates reception check-in → Registers new walk-in members with Rule C deposit rules → Reconciles daily cash drawer (without seeing owner gross profits).

### Persona C: The Personal Trainer & Coach (Service Delivery)
- **Problem:** Spends too much time texting clients workout plans, loses track of client biometric measurements, has no accountability for assigned athletes.
- **Workflow:** Opens `/workspace/trainer` on tablet/mobile → Views assigned client roster → Selects Hevy-style kinematic exercises → Builds workout routines → Logs body fat and circumference measurements.

### Persona D: The Gym Member / Athlete (End Consumer)
- **Problem:** Forgets physical plastic membership cards, has no visibility into expiry date or payment receipts, lacks workout structure.
- **Workflow:** Opens `/workspace/member` on mobile → Shows dynamic QR/barcode at turnstile → Tracks attendance streak → Views today's workout split → Downloads official PDF tax receipts.

---

## 4. The New 4-Pillar Commercial SaaS Blueprint

We permanently retire all previous phase, wave, and stage numbering. From this point forward, the development roadmap consists of **4 Cohesive Commercial SaaS Milestones**:

```mermaid
flowchart LR
    M1["Milestone 1\nWorkforce & Monetization Engine\n(Staff Management + Live Payments)"] --> M2["Milestone 2\nReception Kiosk & Hardware Integration\n(Barcode HID, Sound Chimes, Offline Sync)"]
    M2 --> M3["Milestone 3\nAdaptive AI Coaching & Nutrition Engine\n(Gemini Inference, Biometric Analytics)"]
    M3 --> M4["Milestone 4\nEnterprise Production Launch & Hardening\n(Docker, Cloudflare WAF, CI/CD, Go-Live)"]
```

---

### Milestone 1: Workforce & Monetization Engine (The SaaS Business Engine)
*This is the immediate next priority that transforms FitForge into an operating business.*

#### Part A: Complete Staff Management & Workforce Operations
- **Roster & Roles:** Manage Managers, Trainers, Front-Desk Staff, and Floor Staff with Spatie RBAC team scoping.
- **Staff Invitation Pipeline:** Secure email invitation token flow (`/invitations/{token}`) where new staff accept their invite, set credentials, and auto-join the gym facility with their assigned role.
- **Coach-Athlete Linking:** Assign trainers to specific members with mutual visibility and zero cross-facility data leakage.
- **Front-Desk Operational Controls:** Shift assignments and view-only permissions preserving Option A financial isolation.

#### Part B: Live Payment Gateway Integration (Two-Tier Billing)
- **Tier 1 (FitForge B2B SaaS Billing):** Stripe Billing integration for gym owner subscription plans (Starter, Pro, Enterprise). Webhooks for automated provisioning, renewals, grace periods, and suspensions.
- **Tier 2 (Gym Tenant B2C Billing):** Stripe Connect or Razorpay integration allowing gym owners to accept online credit/debit card dues from gym members directly into their bank accounts.
- **Automated Tax Invoicing:** Background DomPDF rendering generating itemized, SHA-256 hashed digital invoices.

---

### Milestone 2: Reception Kiosk & Front-Desk Hardware Engine
*This provides the physical gym experience for turnstiles and front-desk reception.*

- **Hardware Barcode & RFID Scanner Integration:** WebHID / serial listener capturing physical USB/Bluetooth laser scanner inputs without requiring input focus.
- **WebRTC Camera Kiosk:** Front-facing camera QR scanner on `/kiosk` with real-time frame processing.
- **Synthesized Audio Chimes:** Instant audio feedback (pleasant success chime for active members; alert buzzer for expired/frozen passes).
- **Offline Resilience:** LocalStorage cached token verification allowing check-ins to continue during temporary ISP outages.
- **Thermal Receipt Printing:** ESC/POS formatting for 58mm/80mm USB receipt printers.

---

### Milestone 3: Adaptive AI Coaching & Athletic Progression Engine
*This provides the high-value consumer product differentiator that keeps members subscribed.*

- **Google Gemini SDK Integration:** Real-time AI coaching engine for intelligent routine splitting based on athlete fitness level, equipment availability, and weekly schedule.
- **Structured Kinematic Generation:** Schema-guarded JSON outputs ensuring exercises strictly reference the verified 300+ Master Exercise catalog.
- **Biometric Progression Trends:** Mifflin-St Jeor TDEE calculations, body fat formulas, and interactive SVG progress curves.
- **Streak & Habit Motivation Engine:** Daily workout checklists and automated attendance streak counters.

---

### Milestone 4: Enterprise Production Hardening & High-Availability Launch
*This prepares FitForge for commercial deployment to paying customers.*

- **Asynchronous Infrastructure:** Redis-backed Laravel queues for PDF generation, emails, and webhook processing with `TenantContext::reset()` worker isolation.
- **Module Hygiene:** Clean consolidation of redundant folders in `app/Modules/` into 8 unified domain packages.
- **Quality Gates:** PHPStan Level 8 static analysis and Playwright end-to-end browser tests.
- **Production Infrastructure:** Docker containerization, Cloudflare WAF, SSL termination, and automated database backup/restore drills.

---

## 5. Architectural Invariants (Non-Negotiable Guardrails)

1. **Option A Financial Shield:** Sensitive revenue reports, gross earnings, and refund execution belong strictly to the Gym Owner role. Managers see operational dues only. Trainers and Members have 0% access.
2. **Fail-Closed Multi-Tenancy:** Every query on facility data MUST be scoped to `gym_id`. If `TenantContext` is unresolved, the application must abort with 403/404 rather than defaulting to platform-wide records.
3. **Dual Identity Architecture:** A user email is globally unique. A single user can be a Trainer at Gym A and a Member at Gym B without password collisions or account duplication.
4. **Zero-Downtime Database Evolution:** All future migrations must be purely additive and reversible. Never drop historical billing or payment columns.

---

## 6. Execution Protocol: How We Work From Here Forward

To prevent confusion, distraction, and cognitive fatigue:

1. **Single Source of Truth:** This document is the only master blueprint. All legacy phase numbers are retired.
2. **Milestone by Milestone:** We focus on one milestone at a time (starting with **Milestone 1: Workforce & Monetization Engine**).
3. **Continuous Verification:** Every task must pass focused automated tests and `npm run build` before moving to the next.
4. **Predictable SaaS Delivery:** We prioritize working, testable SaaS features over abstract architectural speculation.
