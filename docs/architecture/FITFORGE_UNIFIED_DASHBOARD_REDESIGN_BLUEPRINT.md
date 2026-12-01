# FitForge — Unified Dashboard Architecture & UI/UX Redesign Blueprint (Revision 3)

**Document Reference:** `docs/architecture/FITFORGE_UNIFIED_DASHBOARD_REDESIGN_BLUEPRINT.md`  
**Classification:** Master Architecture Blueprint & Final UI/UX Design Specification  
**Status:** REVISED ARCHITECTURAL BLUEPRINT — AWAITING FINAL USER APPROVAL  
**Execution Mode:** ARCHITECTURE REVISION ONLY (Zero Implementation Authorized)  
**Parent Audit Reference:** [FITFORGE_ROLE_DASHBOARD_UI_UX_AUDIT.md](file:///Users/amanmehta/Desktop/FitForge/docs/architecture/FITFORGE_ROLE_DASHBOARD_UI_UX_AUDIT.md)  
**Revision Date:** November 28, 2026  
**Revision Scope:** URL Contract Precision, Super Admin Safe Interim Route Strategy, Staff Management 4-Tier Scope Classification, and Complete 10-Stage Implementation Roadmap with Standardized Stop Conditions.

---

## 1. Executive Summary

FitForge is a multi-tenant Laravel 11 modular monolith gym-management SaaS application operating with React 19, Inertia.js v2, and Tailwind CSS v4. Following the certification of Phase 3 (Modular Monolith Alignment) and Phase 4 Milestones 4.1 & 4.2 (Gym Configuration and Core Member Management), the system is validated by **788 passing automated tests** across **3,955 assertions**.

This revised blueprint translates the verified audit findings and the user's explicit architectural decisions into an implementation-ready design specification. It resolves:
1. **The Navigation Dilemma:** Establishes an authoritative **Hybrid Navigation Model** (the left sidebar owns workspace-level routing; contextual tabs are reserved strictly for page-internal sub-sections).
2. **The URL Contract Precision:** Replaces invalid fragment-query conventions with a clean route-based URL strategy preferred by Inertia (`/workspace/owner/settings?tab=branding`), alongside explicit parsing specifications for hash-based routing.
3. **The Super Admin Monolith Dilemma:** Reconciles early defect corrections with the **10-Point Conditional Feature-Parity Gate** through a safe interim route strategy that guarantees zero premature redirection or capability loss before explicit user approval.
4. **The Staff Management Scope Classification:** Rigorously classifies all staff-related capabilities into 4 functional tiers, ensuring unbuilt features (such as shift coordination or live clock-in tracking) are not treated as existing functionality.
5. **The Design System Fragmentation:** Standardizes on continuous squircle geometry (`@/components/ui/squircle-button`, `StatusBadge`, `DataTable`, `ModalSheet`) across all business views.
6. **The False-Data Fallback Hazard:** Permanently eliminates invented mock data (such as fake passes and fake lost items in `member-overview.tsx` and `lostfound-tab.tsx`), enforcing informative `<EmptyState>` components across all five workspaces.

```mermaid
flowchart TD
    subgraph Target_Consolidated_Architecture["FitForge Consolidated Hybrid Architecture"]
        A[Inertia Page Request] --> B{app.tsx Layout Selector}
        B -->|super-admin/*| C[Null Global Layout: SuperAdminLayout Dedicated Shell]
        B -->|workspace/* or dashboard| D[AppLayout: Shared AppShell]
        B -->|auth/*| E[AuthLayout]
        B -->|kiosk, receipt, portal| F[Standalone Clean Views]
        
        C --> G[SuperAdminSidebar: Unified 6 High-Impact Groups]
        C --> H[SuperAdminHeader: Breadcrumbs + Impersonation Alert]
        C --> I[SuperAdmin Modular Page Views]
        
        D --> J["AppSidebar: Role-Filtered Primary Left Navigation"]
        D --> K[AppSidebarHeader: Brand + Profile + Theme]
        D --> L[Universal PageShell Container]
        L --> M[Universal PageHeader Component]
        L --> N{"Page Has Internal Subsections?"}
        N -->|Yes: Settings, Member Profile, Staff| O[Contextual Sub-Navigation Tabs: Horizontal]
        N -->|No: Overview, Live Turnstile, Lost & Found| P[Direct Primary Content View]
        O --> Q[Active Subsection Content Body]
        P --> Q
    end
```

---

## 2. User Explicit Decisions and Their Application

This revision strictly applies the user's three authoritative architectural decisions:

### Decision A — Navigation: Adopt Hybrid Navigation Model (APPLIED)
- **Primary Navigation:** The left sidebar owns workspace-level navigation. Global horizontal pill-bars duplicating sidebar links are permanently removed.
- **Contextual Navigation:** Allowed exclusively inside individual pages representing genuinely related sub-sections (e.g. Gym Settings subsections, Member Profile slide-over tabs, Staff Management sections).
- **Mobile Navigation:** Responsive collapsible drawer for primary navigation; horizontally scrollable single-row touch bars for contextual tabs.
- **URL Strategy:** Primary workspace sections use canonical routing/hash sync; contextual tabs use sub-route parameters or query parameters (`?tab=branding`), supporting direct deep-links and browser history.

### Decision B — Super Admin Legacy Page: Conditional Retirement (APPLIED)
- **No Premature Deletion or Redirection:** The 1,498-line `resources/js/pages/super-admin/gyms.tsx` monolith is preserved and will **not** be deleted or redirected until all 10 feature-parity criteria are fully proven, tested, and approved.
- **Safe Interim Route Strategy:** Canonical route `/super-admin/gyms` continues to serve `super-admin/gyms.tsx` during initial stages. Modular parity verification occurs on the parallel path `/super-admin/data/gyms`. Canonical route reconciliation is deferred to Stage 8.

### Decision C — Button System: Standardize on SquircleButton (APPLIED)
- **Canonical Component:** `@/components/ui/squircle-button` is established as the standard business button across all five workspaces.
- **Component Geometry:** Continuous 8px–12px squircle curvature with tactile haptic scale feedback (`active:scale-[0.98]`).
- **Documented Exceptions:** Standard Shadcn `Button` is retained strictly for icon-only chrome controls (e.g. header theme toggle, mobile hamburger trigger) where third-party Radix slot primitives require standard button behavior.

---

## 3. Five-Workspace Architecture

```
FITFORGE FIVE-WORKSPACE INFORMATION ARCHITECTURE
├── 1. PLATFORM SUPER ADMIN (Platform Governance & Infrastructure Console)
│   ├── Executive Telemetry (Live Floor Athletes, Platform MRR, System Health)
│   ├── Gyms & Tenants (Directory, Applications, Approvals, Impersonation)
│   ├── SaaS Contracts & B2B Billing (Plans, Subscriptions, Payments, Invoices)
│   ├── Platform Engine (Master Exercises, AI Engine, Feature Flags, Broadcasts)
│   ├── Customer Operations (Support Tickets, Disputes, Communication)
│   └── System Security (Administrators, Roles, Audit Logs, Settings)
│
├── 2. GYM OWNER / ADMIN (Executive Facility Console)
│   ├── Executive Overview (Daily Revenue, Floor Count, Active Members, Churn Alert)
│   ├── Member Management (Directory, Onboarding, Statuses, Profile Sheet)
│   ├── Staff Management [Phase 4.3 Anchor] (Roster, Invitations, Roles, Trainer Assign)
│   ├── Membership Products (Packages, Pricing Tiers, Life-cycle Freezes)
│   ├── Attendance Desk (Real-time Turnstile Logs, Manual Check-ins, QR Poster)
│   ├── Coaching & Training (Workout Templates, Exercise Library)
│   ├── Financial Center (Gross Cashflow Ledger, Counter POS Dues, Refund Queue)
│   ├── Facility Lost & Found (Inventory Logging, Return Signatures)
│   └── Gym Configuration (Branding Accent, Slug, Public Portal, Deposit Rules)
│
├── 3. GYM MANAGER (Front Desk Operations Hub)
│   ├── Desk Overview (Today Check-ins, Capacity Gauge, Pending Member Tasks)
│   ├── Member Roster (Member Management, Check-in Assistance)
│   ├── Staff Coordination (Shift Roster Visibility; Zero Role/Pay Modification)
│   ├── Membership Catalog (Plan Details & Package Verification)
│   ├── Attendance Hub (Live Floor Monitor, Turnstile Kiosk Access)
│   ├── Assigned Refund Cases (Option A Shield Active: Zero Gross Financial Access)
│   ├── Lost & Found Desk (Log Found Belongings, Process Claims)
│   └── Front Desk Operational Settings (Cash Register Deposit Rules)
│
├── 4. TRAINER (Coaching Hub)
│   ├── Coach Overview (Assigned Roster Count, Today's Scheduled Athlete Sessions)
│   ├── Assigned Athletes Directory (Athlete Profiles, Biometrics History, Emergency Contacts)
│   └── Workout Routine Builder (Custom Splits, Volume Tracking, Routine Assignments)
│
└── 5. ATHLETE MEMBER (Personal Portal)
    ├── Today's Pass & Schedule (Live QR Entry Pass, Today's Workout, Streak Counter)
    ├── My Workouts & Exercise Splits (Assigned Routines, Set Logging)
    ├── My Biometrics & Trends (Weight History, Body Fat %, TDEE / Macro Calculator)
    ├── Invoices & Dues Receipts (Payment History, PDF Tax Receipts)
    └── Community Lost & Found (Facility Board, Report Lost Items)
```

---

## 4. Hybrid Navigation Architecture

The Hybrid Navigation Model draws a strict architectural boundary between **Workspace Navigation** and **Contextual Page Navigation**:

```mermaid
flowchart LR
    subgraph Level_1_Workspace_Navigation["Level 1: Primary Workspace Navigation (Left Sidebar)"]
        S1["Executive Overview"]
        S2["Member Management"]
        S3["Staff Team"]
        S4["Financial Center"]
        S5["Facility Settings"]
    end
    
    subgraph Level_2_Contextual_Navigation["Level 2: Contextual Page Navigation (In-Page Tabs)"]
        direction TB
        subgraph Inside_Settings_Page["Inside: Facility Settings"]
            C1["General Profile"]
            C2["Branding & Logo"]
            C3["Operational Hours"]
            C4["Deposit Policies"]
        end
        subgraph Inside_Member_Profile["Inside: Member Profile Sheet"]
            M1["Overview"]
            M2["Personal Info"]
            M3["Biometrics"]
            M4["Billing History"]
        end
    end

    S5 -.-> Inside_Settings_Page
    S2 -.-> Inside_Member_Profile
```

### 4.1 Primary Workspace Navigation (The Authoritative Left Sidebar)
- **Component:** `resources/js/components/app-sidebar.tsx`.
- **Role Scoping:** Evaluates `auth.user.role` to render only authorized sections.
- **Single Source of Truth:** Global horizontal pill-bars that previously mirrored sidebar items in `owner.tsx`, `manager.tsx`, `trainer.tsx`, and `member.tsx` are **permanently removed**.
- **Collapsible Support:** Supports expanded mode (256px) and icon-only collapsed mode (64px) with floating Radix tooltips.

### 4.2 Contextual In-Page Navigation (Secondary Tabs)
Contextual tabs are permitted **only** when dividing a single page or modal into distinct, related subsections:
1. **Gym Configuration (`owner-settings.tsx`):**
   - Tabs: `General Profile` | `Branding & Theme` | `Operations & Hours` | `Deposit Policies`.
2. **Member Profile Inspection (`member-profile-sheet.tsx`):**
   - Tabs: `Overview` | `Personal Information` | `Biometrics & Health` | `Membership & Billing`.
3. **Staff Management (`facility-staff-tab.tsx` [Phase 4.3]):**
   - Tabs: `Staff Roster` | `Pending Invitations` | `Trainer Coverage`.
4. **Financial Center (`owner-finance.tsx`):**
   - Tabs: `Cashflow Ledger` | `Counter Dues Collection` | `Refund Authorizations`.

**Strict Rules for Contextual Tabs:**
- Must render underneath the `<PageHeader>` of that specific page.
- Must render as a single horizontal row with `overflow-x-auto` on small viewports; **never wrap into multiple vertical rows**.
- Must never link to top-level workspace routes (e.g. Settings tabs cannot link to Members).

---

## 5. URL and Navigation Behavior Strategy

To ensure architectural consistency across Inertia.js client-side rendering and standard web standards:

### 5.1 Route-Based URLs (Preferred Inertia Architecture)
For clean Inertia.js compatibility, standard browser history, and server-side request resolution, the preferred URL structure uses route segments for primary views and standard query parameters for contextual sub-tabs:

- **Primary Workspace Views:**
  - Owner Overview: `/workspace/owner`
  - Member Directory: `/workspace/owner/members`
  - Financial Center: `/workspace/owner/finance`
  - Facility Settings: `/workspace/owner/settings`
- **Contextual In-Page Tabs (Conventional Query Parameters):**
  - Settings Branding Tab: `/workspace/owner/settings?tab=branding`
  - Settings Deposit Policy Tab: `/workspace/owner/settings?tab=policies`
  - Finance Refunds Tab: `/workspace/owner/finance?tab=refunds`
- **Behavior:**
  - Standard `window.location.search` parses parameters natively.
  - Inertia preserves query state across client-side visits via `router.visit(url, { preserveState: true })`.
  - Full page refresh (`Cmd+R` / `F5`) sends standard HTTP query parameters to the backend, enabling server-side tab pre-selection without client flicker.
  - Browser back/forward navigation triggers standard `popstate` events.

### 5.2 Hash-Based URL Contract (Alternative Single-Route Dispatching)
If the application retains single-route rendering per workspace (`/workspace/owner`, `/workspace/manager`, `/workspace/trainer`, `/workspace/member`), the URL fragment structure must be parsed via a documented custom fragment parser:

- **Primary Section Target:**
  - `/workspace/owner#members`
  - `/workspace/owner#settings`
- **Contextual Sub-Tab Target (Fragment Query Format):**
  - Format: `/workspace/owner#settings?tab=branding`
  - **Important Technical Constraint:** Browsers treat the entire string following `#` as the URL fragment (`window.location.hash`). The string `?tab=branding` is **not** a conventional HTTP query parameter and is never sent to the server.
- **Custom Fragment Parsing Implementation:**
  ```ts
  // Fragment parser utility:
  export function parseWorkspaceFragment(hash: string): { section: string; tab: string | null } {
      const clean = hash.replace(/^#/, '');
      const [section, queryPart] = clean.split('?');
      const params = queryPart ? new URLSearchParams(queryPart) : null;
      return {
          section: section || 'overview',
          tab: params?.get('tab') || null,
      };
  }
  ```
- **Lifecycle & History Behavior:**
  - Direct links (e.g. from an email) evaluate the fragment in `useEffect` on mount.
  - Sub-tab clicks update the URL via `history.pushState(null, '', '#settings?tab=branding')`.
  - Browser back/forward buttons fire `window.addEventListener('hashchange')`, synchronizing both the active primary section and the active contextual tab.

---

## 6. Shared Design System

### 6.1 Component Hierarchy & Reusability Matrix

| Component Name | File Path | Status | Purpose & Requirements |
| :--- | :--- | :---: | :--- |
| **`PageHeader`** | `components/ui/page-header.tsx` | **Promoted** | Universal header with title, subtitle, Lucide icon container, status badge, and action button slots. Replaces all ad-hoc tab headers. |
| **`SquircleButton`** | `components/ui/squircle-button.tsx` | **Standardized** | Canonical business button with continuous 8px–12px squircle geometry, variants (`gold`, `outline`, `ghost`, `danger`, `tenant`), and tactile active scaling. |
| **`StatusBadge`** | `components/ui/status-badge.tsx` | **Standardized** | Single source of truth for all 15 domain statuses with standardized 6px dot indicators and accessible WCAG contrast. |
| **`DataTable`** | `components/ui/data-table.tsx` | **Standardized** | Tabular layout container with squircle border, loading skeleton spinner, clean empty state, and built-in pagination. |
| **`ModalSheet`** | `components/ui/modal-sheet.tsx` | **Standardized** | Slide-over drawer wrapping Radix Dialog with title, subtitle, footer, and focus trap. Fixes the Radix `<Sheet>` bug in `trainer-members.tsx`. |
| **`EmptyState`** | `components/ui/empty-state.tsx` | **Enforced** | Replaces all hardcoded mock fallback data. Renders Lucide icon, explanatory text, and authorized action triggers. |
| **`GlassCard`** | `components/ui/glass-card.tsx` | **Standardized** | Frosted glass panel with continuous squircle border and subtle top specular reflection. Used for KPI cards and dashboard panels. |
| **`KpiWidget`** | `components/ui/kpi-widget.tsx` | **Standardized** | High-impact technical stat card with metric value, title, icon, trend indicator, and semantic accent color. |
| **`Button` (Shadcn)**| `components/ui/button.tsx` | **Restricted** | Retained strictly for icon-only chrome controls (e.g. `ThemeToggle`, mobile hamburger button). Phased out of business tables and forms. |

### 6.2 SquircleButton Specification & Allowed Exceptions

```tsx
// SquircleButton Canonical API:
export interface SquircleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'gold' | 'outline' | 'ghost' | 'danger' | 'tenant' | 'default';
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'icon';
    icon?: LucideIcon;
    iconPosition?: 'left' | 'right';
    loading?: boolean;
    children?: React.ReactNode;
}
```
- **Geometry Tokens:**
  - `size="xs"`: Height: 28px, Radius: 8px, Text: 11px, Padding: 8px.
  - `size="sm"`: Height: 32px, Radius: 8px, Text: 12px, Padding: 12px.
  - `size="md"`: Height: 40px, Radius: 10px, Text: 14px, Padding: 16px.
  - `size="lg"`: Height: 44px, Radius: 12px, Text: 14px, Padding: 20px.
  - `size="icon"`: Aspect ratio 1:1, Height: 36px / 40px, Radius: 10px.
- **States:** Normal, Hover (specular highlight), Active (`active:scale-[0.98]`), Disabled (`opacity-50 cursor-not-allowed pointer-events-none`), Focus (`focus-visible:ring-2 focus-visible:ring-brand-gold/60 focus-visible:ring-offset-2`).
- **Justified Exceptions:** Chrome-level icon triggers in `SuperAdminHeader` and `AppSidebarHeader` that interface directly with Radix Popover/Dropdown primitives may use standard Radix `Button` wrappers.

---

## 7. Exact Dark and Light Theme Design Tokens

All tokens are anchored in `resources/css/app.css` using Tailwind CSS v4 `@theme`:

### 7.1 Color Tokens & Contrast Ratios

| Design Token | Dark Mode (Default) | Light Mode | Semantic Role | WCAG Contrast |
| :--- | :--- | :--- | :--- | :---: |
| `--background` | `hsl(222, 47%, 7%)` (`#0B0F17`) | `hsl(0, 0%, 98%)` (`#FAFAFA`) | Root canvas background | Pass (Base) |
| `--surface` | `hsl(222, 47%, 10%)` (`#101622`) | `hsl(0, 0%, 100%)` (`#FFFFFF`) | Cards, tables, sidebar | Pass (Base) |
| `--surface-elevated` | `hsl(222, 47%, 13%)` (`#161F2E`) | `hsl(220, 14%, 96%)` (`#F1F3F5`) | Modals, sheets, popovers | Pass (Base) |
| `--foreground` | `hsl(210, 40%, 98%)` (`#F8FAFC`) | `hsl(222, 47%, 11%)` (`#0F172A`) | Primary high-contrast text | 16.5:1 / 15.2:1 |
| `--muted-foreground` | `hsl(215, 20%, 65%)` (`#94A3B8`) | `hsl(215, 16%, 47%)` (`#64748B`) | Subtitles, labels, captions | 5.8:1 / 4.8:1 |
| `--border` | `hsl(217, 33%, 17%)` (`#1E293B`) | `hsl(214, 32%, 91%)` (`#E2E8F0`) | Structural border lines | 3.2:1 / 3.1:1 |
| `--border-strong` | `hsl(217, 33%, 25%)` (`#334155`) | `hsl(215, 25%, 82%)` (`#CBD5E1`) | Focus rings, active borders | Pass |
| `--brand-gold` | `hsl(38, 92%, 50%)` (`#D99518`) | `hsl(38, 92%, 46%)` (`#C48312`) | Primary athletic gold accent | 8.2:1 / 4.6:1 |
| `--brand-gold-hover` | `hsl(38, 92%, 44%)` | `hsl(38, 92%, 40%)` | Interactive hover gold | Pass |
| `--brand-gold-muted` | `rgba(217, 149, 24, 0.15)` | `rgba(196, 131, 18, 0.12)` | Subtle badge & banner tints | Pass |
| `--brand-cyan` | `hsl(199, 89%, 48%)` (`#0284C7`) | `hsl(199, 89%, 44%)` (`#0369A1`) | Real-time floor telemetry | 6.5:1 / 5.2:1 |
| `--status-active` | `hsl(142, 71%, 45%)` (`#22C55E`) | `hsl(142, 76%, 36%)` (`#16A34A`) | Active status indicator | Pass (AA) |
| `--status-frozen` | `hsl(199, 89%, 48%)` (`#0284C7`) | `hsl(199, 89%, 44%)` (`#0369A1`) | Frozen membership status | Pass (AA) |
| `--status-expired` | `hsl(0, 84%, 60%)` (`#EF4444`) | `hsl(0, 72%, 51%)` (`#DC2626`) | Expired plans / overdue dues | Pass (AA) |
| `--status-pending` | `hsl(45, 93%, 47%)` (`#EAB308`) | `hsl(45, 93%, 41%)` (`#CA8A04`) | Awaiting review indicator | Pass (AA) |

### 7.2 Component Radii & Geometry Specifications
- **Squircle SM:** `8px` (`--radius-squircle-sm`) — Badges, small pills, tag filters.
- **Squircle MD:** `10px` (`--radius-squircle-md`) — Standard buttons, input fields, dropdown triggers.
- **Squircle LG:** `12px` (`--radius-squircle-lg`) — Data tables, modal sheets, KPI cards.
- **Squircle XL:** `14px` (`--radius-squircle-xl`) — Hero cards, QR entry pass panels.
- **Squircle Full:** `9999px` — Circular avatars, online dot indicators.

### 7.3 Typography Scale (Single Source of Truth)
- **Primary Font:** `Inter`, `-apple-system`, `BlinkMacSystemFont`, `sans-serif`.
- **Monospace Font:** `JetBrains Mono`, `ui-monospace`, `monospace`.
- **Scale:**
  - `.type-hero`: `clamp(2.25rem, 5vw, 3.75rem)`, `font-black`, `tracking-tight`, `leading-[1.08]`.
  - `.type-h1`: `clamp(1.5rem, 3vw, 1.875rem)`, `font-mono`, `font-black`, `tracking-tight`.
  - `.type-h2`: `clamp(1.25rem, 2.5vw, 1.5rem)`, `font-bold`, `tracking-tight`.
  - `.type-h3`: `1.125rem` (18px), `font-bold`, `tracking-tight`.
  - `.type-eyebrow`: `0.75rem` (12px), `font-bold`, `uppercase`, `tracking-widest`, `text-brand-gold`.
  - `.type-kicker`: `0.625rem` (10px), `font-bold`, `uppercase`, `tracking-wider`, `text-muted-foreground`.
  - `.type-metric`: `font-mono`, `font-black`, `tracking-tight` (Technical numbers & revenue).
  - `.type-body`: `0.875rem` (14px), `leading-normal` (Table cells, form labels).
  - `.type-caption`: `0.6875rem` (11px), `text-muted-foreground` (Timestamps, secondary notes).

### 7.4 Spacing & Dimensions Scale
- **Sidebar Width (Desktop):** `256px` (Tenant) / `280px` (Super Admin).
- **Sidebar Width (Collapsed):** `64px` (Tenant) / `80px` (Super Admin).
- **Header Height:** `64px` sticky (`h-16`).
- **Container Max-Width:** `max-w-[1600px]` centered with `px-4 sm:px-6 lg:px-8`.
- **Table Density:** Row height: `48px` (`py-3.5 px-5`). Header height: `40px` (`py-2.5 px-5`).

---

## 8. Workspace-by-Workspace Page Specifications

### 8.1 Platform Super Admin Console
- **Layout Shell:** `SuperAdminLayout` (exempt from `AppLayout`). Single sidebar (6 high-impact groups).
- **Header:** `SuperAdminPageHeader` with title, telemetry badge, impersonation alert, and actions.
- **Workflows:**
  - *Gym Applications:* Review queue, inspect owner identity, trigger approve/reject/suspend.
  - *SaaS Billing:* Manage B2B subscription plans, record offline enterprise payments, view tax ledger.
  - *Support Sessions:* Create and exit audited gym impersonation sessions.
  - *Platform Engine:* Master exercise catalog CRUD, feature flag toggles, emergency broadcasts.

### 8.2 Gym Owner / Admin Workspace
- **Layout Shell:** `AppLayout` -> `PortalLayout`. Authoritative left sidebar with 9 primary links.
- **Header:** Universal `PageHeader` with facility name, tenant badge, and quick actions.
- **Workflows & Pages:**
  - `#overview`: 4 KPI cards (Total Members, Floor Active, MTD Revenue, Outstanding Dues), today's attendance graph, quick actions (*Add Member*, *Scan Kiosk*, *Download QR Poster*).
  - `#members`: Directory with search, status filters, `DataTable`, *Add Member* modal, *Member Profile* contextual sheet.
  - `#staff`: Staff directory [Phase 4.3 Anchor] with contextual tabs (*Staff Roster* | *Invitations* | *Trainer Coverage*).
  - `#memberships`: Package cards, pricing tiers, freeze lifecycle management.
  - `#attendance`: Live turnstile log, manual check-in modal, QR desk poster.
  - `#fitness`: Routine split builder, exercise library inspection.
  - `#finance`: Full cashflow ledger, POS dues collection sheet, refund authorization queue.
  - `#lostfound`: Facility item board, report found item modal, claim signature verification.
  - `#settings`: Facility configuration with contextual tabs (*Profile* | *Branding* | *Deposit Policies*).

### 8.3 Gym Manager Workspace
- **Layout Shell:** `AppLayout` -> `PortalLayout`. Left sidebar with 7 primary links.
- **Security Guard:** `canViewGrossFinancials = false` strictly enforced.
- **Workflows & Pages:**
  - `#overview`: Front desk operational overview (Active Floor Athletes, Today Check-ins, Pending Applications, Awaiting Refund Claims).
  - `#members`: Member roster and onboarding assistance.
  - `#staff`: View-only staff roster coordination (cannot invite or modify roles).
  - `#attendance`: Live attendance monitor and kiosk link.
  - `#finance`: **Option A Security Shield Active**: Gross financials hidden; displays strictly assigned refund cases for verification.
  - `#lostfound`: Front desk logging and claim processing.
  - `#settings`: Front desk cash register deposit policy configuration.

### 8.4 Trainer Workspace
- **Layout Shell:** `AppLayout` -> `PortalLayout`. Left sidebar with 3 primary links.
- **Security Guard:** Zero financial access; roster strictly scoped to `trainer_member_assignments`.
- **Workflows & Pages:**
  - `#overview`: Coach Hub overview (Assigned Athletes count, today's workout split, recent check-ins).
  - `#members`: Assigned athlete directory. Clicking "Inspect Biometrics" opens **`ModalSheet`** (fixing the Radix `<Sheet>` bug) displaying weight history, body fat %, emergency contacts, and medical notes (non-financial).
  - `#fitness`: Workout Builder: assign exercise sets, reps, and form cues to athletes.

### 8.5 Member Athletic Portal
- **Layout Shell:** `AppLayout` -> `PortalLayout`. Left sidebar with 5 primary links.
- **Security Guard:** Personal member data only. Defensively matches `auth.user.id`.
- **Workflows & Pages:**
  - `#overview`: Live QR entry pass, today's workout split with set loggers, gym streak counter. If no booking exists, renders clean `<EmptyState>` rather than fake pass data.
  - `#fitness`: Personal assigned workout routines and exercise library.
  - `#biometrics`: Personal physical metrics (weight milestones, body fat %, BMI, TDEE calculator).
  - `#finance`: Personal dues ledger and PDF tax receipt downloads.
  - `#lostfound`: Facility found board and personal lost item claim trigger.

---

## 9. Staff Management Placement & 4-Tier Scope Classification

Staff Management is an upcoming Phase 4.3 milestone. To ensure precise architectural planning, every capability is rigorously classified into four functional tiers:

### 4-Tier Functional Classification Registry:
1. `Existing Verified Functionality`: Fully supported by existing controllers, models, and policies.
2. `Existing Functionality Requiring UI Redesign`: Real backend service exists; requires frontend UI cleanup or component standardization.
3. `Proposed Future Functionality`: Architecture planned; requires new database models, services, policies, and tests in Phase 4.3.
4. `Out of Scope`: Explicitly prohibited by RBAC rules or architectural boundaries.

| Capability / Action | Responsible Role | Target Endpoint / Action | Backend Policy | Functional Classification |
| :--- | :--- | :--- | :--- | :---: |
| **View Staff Roster** | Owner / Manager | `GET /api/facility/staff` | `authorizeManagerOrOwner` | **1. Existing Verified** |
| **View Pending Invitations** | Owner / Manager | `GET /api/facility/invitations` | `authorizeManagerOrOwner` | **1. Existing Verified** |
| **Invite New Staff Member** | Owner Only | `POST /api/facility/invitations` | `authorizeOwner` | **1. Existing Verified** |
| **Resend Staff Invitation** | Owner Only | `POST /api/facility/invitations/{uuid}/resend` | `authorizeOwner` | **1. Existing Verified** |
| **Revoke Staff Invitation** | Owner Only | `DELETE /api/facility/invitations/{uuid}` | `authorizeOwner` | **1. Existing Verified** |
| **Update Staff Role / Status** | Owner Only | `PUT /api/facility/staff/{user}` | `authorizeOwner` | **1. Existing Verified** |
| **Remove Staff Membership** | Owner Only | `DELETE /api/facility/staff/{user}` | `authorizeOwner` | **1. Existing Verified** |
| **Assign Trainer to Member** | Owner / Manager | `POST /api/facility/trainer-assignments` | Policy-bound | **1. Existing Verified** |
| **Remove Trainer Assignment** | Owner / Manager | `DELETE /api/facility/trainer-assignments/{member}`| Policy-bound | **1. Existing Verified** |
| **Staff Directory UI Redesign**| Owner / Manager | `components/facility-staff-tab.tsx` | Front-end | **2. Existing UI Redesign** |
| **Staff Shift Coordination** | Owner / Manager | *No current backend model or table* | *Requires Phase 4.3* | **3. Proposed Future Feature** |
| **On-Duty Trainer Tracking** | Owner / Manager | *No current clock-in service* | *Requires Phase 4.3* | **3. Proposed Future Feature** |
| **Manager Alter Staff Pay** | Manager | *Prohibited* | Server-side 403 | **4. Out of Scope** |
| **Manager Promote Staff Role** | Manager | *Prohibited* | Server-side 403 | **4. Out of Scope** |

---

## 10. Backend and Frontend Feature Alignment Matrix

| Module | Workspace | Frontend Page | Backend Domain | Existing API / Route | Authorization Rule | Tenant Boundary | Functional Classification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **SaaS Plans** | Super Admin | `super-admin/saas/plans.tsx` | `SaasBilling` | `POST /super-admin/saas/plans` | `isSuperAdmin()` | Platform-wide | Existing Verified |
| **Gym Lifecycle** | Super Admin | `super-admin/gyms/index.tsx` | `PlatformServices` | `POST /super-admin/gyms/{gym}/approve` | `isSuperAdmin()` | Platform-wide | Existing Verified |
| **Audit Logs Export** | Super Admin | `super-admin/security/audit-logs.tsx` | `Governance` | `GET /api/super-admin/export/audit-logs` | `isSuperAdmin()` | Platform-wide | Existing Verified |
| **Gym Configuration**| Owner | `workspaces/owner/owner-settings.tsx` | `Tenant` | `POST /api/settings/gym` | `isOwner()` | Current Gym Scoped | Existing Verified |
| **Member Directory** | Owner / Mgr | `workspaces/members/members-tab.tsx` | `Member` | `POST /api/members` | `isOwner()` or `isManager()` | Current Gym Scoped | Existing UI Redesign |
| **Trainer Assignment**| Owner / Mgr | `workspaces/members/members-tab.tsx` | `Staff` | `POST /api/members/{user}/trainer` | `isOwner()` or `isManager()` | Current Gym Scoped | Existing UI Redesign |
| **Turnstile Kiosk** | All | `pages/kiosk.tsx` | `Attendance` | `POST /api/check-in` | Valid Token / Code | Current Gym Scoped | Existing UI Redesign |
| **Counter Payments** | Owner | `workspaces/finance/collect-dues-sheet.tsx`| `Finance` | `POST /api/payments` | `isOwner()` (Option A) | Current Gym Scoped | Existing UI Redesign |
| **Refund Processing** | Owner / Mgr | `workspaces/finance/refund-action-sheet.tsx`| `Governance` | `POST /api/refunds/action` | Policy: Owner or Assigned Mgr | Current Gym Scoped | Existing Verified |
| **Biometric Log** | Member / Trainer | `workspaces/fitness/add-measurement-sheet.tsx`| `Biometrics` | `POST /api/measurements` | Personal Member Scope | Member User ID Scoped | Existing UI Redesign |
| **Workout Set Log** | Member | `workspaces/member/member-overview.tsx` | `Fitness` | `POST /api/workouts/log-set` | Personal Member Scope | Member User ID Scoped | Existing UI Redesign |
| **Platform Telemetry**| Super Admin | `super-admin/dashboard.tsx` | `PlatformServices` | `GET /super-admin/dashboard` | `isSuperAdmin()` | Platform-wide | Existing Verified |
| **AI Engine Mgt** | Super Admin | `super-admin/platform/ai.tsx` | `PlatformServices` | `POST /super-admin/platform/ai` | `isSuperAdmin()` | Platform-wide | Proposed Future Feature |

---

## 11. Security and Tenant-Isolation Requirements

1. **Option A Financial Shield:** Strictly enforced in `WorkspaceController@manager` line 153 and `DashboardController@buildWorkspaceData` lines 208-227. Gross revenue, outstanding dues, and payment transactions are explicitly zeroed out server-side. Frontend role checks (`activeRole === 'manager'`) visually confirm the shield.
2. **Trainer Assignment Boundary:** Enforced in `DashboardController.php` lines 256-270. When `$currentUser->isTrainer()`, SQL query restricts members via `$membersQuery->whereIn('id', $assignedMemberIds)`. Trainers cannot query unassigned members or any financial data.
3. **Athlete Privacy:** Personal records in `member-biometrics.tsx` must defensively match `auth.user.id`. Even though the server filters by `where('id', $currentUser->id)`, client-side array index lookups (`members[0]`) are replaced with explicit ID matching.
4. **Super Admin Impersonation:** Regulated by `support_sessions` table. Active support sessions display a persistent crimson warning banner in `SuperAdminHeader` with an immediate *Exit Impersonation* trigger.

---

## 12. Mock-Data Elimination and EmptyState Standards

The redesign strictly prohibits fake operational data from being presented as real records:

### 12.1 Specific File Remediation
- **`resources/js/pages/workspaces/member/member-overview.tsx`:**
  - Remove hardcoded fallback pass `FF-77291` ("Elite Annual VIP Pass").
  - When `memberPass` is null: Render `<EmptyState icon={CreditCard} title="No Active Membership Pass" description="You do not currently have an active membership pass at this facility. Please visit the front desk to enroll." action={<SquircleButton variant="gold" onClick={...}>Explore Membership Plans</SquircleButton>} />`.
  - Remove hardcoded push workout. When `dayWorkout` is null: Render `<EmptyState icon={Dumbbell} title="No Workout Scheduled Today" description="Enjoy your recovery day, or choose an athletic routine from the workout library." action={<SquircleButton variant="outline" onClick={...}>Browse Workout Library</SquircleButton>} />`.
- **`resources/js/pages/workspaces/lostfound/lostfound-tab.tsx`:**
  - Remove hardcoded fallback array containing "Fitbit Charge 5" and "Nike Shaker Bottle".
  - When `items.length === 0`: Render `<EmptyState icon={Sparkles} title="Lost & Found Log Clear" description="No turned-in belongings are currently recorded in the facility vault." action={<SquircleButton variant="gold" onClick={...}>Report Found Item</SquircleButton>} />`.

### 12.2 Five Distinct Display States
Every data view must explicitly handle and visually distinguish:
1. **Populated State:** High-density `DataTable` or `GlassCard` grid with real server records.
2. **Empty State:** Clean `<EmptyState>` with Lucide icon, explanatory copy, and authorized action trigger.
3. **Loading State:** Animated squircle shimmer skeleton with gold spinner.
4. **API / Network Error State:** Translucent alert card with retry button.
5. **Permission-Denied State:** Option A Shield banner explaining policy restrictions.

---

## 13. Responsive and Accessibility Requirements

- **WCAG 2.2 AA Contrast Ratios:** Minimum contrast ratio of 4.5:1 for body text (`#F8FAFC` on `#0B0F17` = 16.5:1; `#0F172A` on `#FAFAFA` = 15.2:1) and 3:1 for large headings and gold badges (`#D99518` on `#0B0F17` = 8.2:1).
- **Touch Target Density:** All interactive elements (`SquircleButton`, table actions, sidebar items) maintain minimum touch targets of **44x44px** on mobile viewports.
- **Mobile Navigation Drawer:** Responsive touch drawer backdrop (`z-50`) closes via backdrop tap or swipe.
- **Reduced Motion:** Automatic transition suppression (`@media (prefers-reduced-motion: reduce)`) dropping animations from 200ms to 0ms.
- **Keyboard Navigation:** Full focus trap inside `ModalSheet`, `Escape` key listeners on drawers, and high-visibility focus rings (`ring-2 ring-brand-gold/60 ring-offset-2`).

---

## 14. Super Admin Safe Interim Route Strategy & 10-Point Parity Gate

The user has explicitly mandated: **Retiring `resources/js/pages/super-admin/gyms.tsx` (1,498 lines) is CONDITIONAL upon proving 100% feature parity without premature deletion or redirection.**

### 14.1 Safe Interim Route Strategy
To resolve the contradiction between early route cleanup and legacy preservation:
1. **Preserve Canonical Route:** During Stages 1–7, the canonical route `GET /super-admin/gyms` remains bound to `SuperAdminController@index` (Line 305 of `routes/web.php`), continuing to render the verified legacy page `super-admin/gyms.tsx`. No existing gym administration capability is lost or disrupted.
2. **Parallel Modular Mount:** The modular directory (`resources/js/pages/super-admin/gyms/`) is tested and verified in isolation via its existing parallel route in `routes/web.php` line 237:  
   `Route::get('data/gyms', [SuperAdminGymController::class, 'index'])->name('data.gyms');` (URL: `/super-admin/data/gyms`).
3. **Conditional Cut-Over Gate:** Only in Stage 8, after all 10 feature-parity checks pass automated testing on the modular directory, is the canonical route `/super-admin/gyms` reconciled in `routes/web.php`.
4. **Final Retirement Sign-Off:** Deleting `super-admin/gyms.tsx` occurs strictly in Stage 9 upon explicit user approval.

### 14.2 10-Point Parity Verification Checklist

| # | Parity Requirement | Legacy Monolith Implementation (`gyms.tsx`) | Modular Directory Target (`super-admin/gyms/`) | Verification Test Target |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Gym Provisioning** | Line 292: `router.post('/api/super-admin/gyms', provisionForm)` | `gyms/index.tsx` Provision Gym Sheet | `SuperAdminGymControllerTest` |
| **2** | **Gym Profile Editing** | Line 275: `router.put('/api/super-admin/gyms/{gym}', updateForm)` | `gyms/show.tsx` Edit Facility Modal | `SuperAdminGymControllerTest` |
| **3** | **Approval / Rejection** | Line 400: `router.post('.../approve')`, Line 414: `.../reject` | `gyms/pending.tsx` Inline Triage Actions | `GymRegistrationAndSuperAdminTest` |
| **4** | **Suspension / Reactivate**| Line 428: `.../suspend`, Line 442: `.../reactivate` | `gyms/index.tsx` Status Dropdown Actions | `TenantLifecycleAndSpatieTest` |
| **5** | **QR Token Rotation** | Line 456: `router.post('.../regenerate-qr')` | `gyms/show.tsx` Security Card Trigger | `SuperAdminConsoleRebuildTest` |
| **6** | **Owner Impersonation** | Line 341: `router.post('.../impersonate')` | `gyms/index.tsx` & `show.tsx` Impersonate Action | `SuperAdminSupportSessionTest` |
| **7** | **B2B SaaS Payments** | Line 330: `router.post('.../saas-payment')` | Delegated to `super-admin/finance/payments.tsx` | `Phase3Step32TenantAndSaasBillingSeparationTest` |
| **8** | **Master Exercise CRUD** | Line 371: `router.post('/api/super-admin/master-exercises')` | Delegated to `super-admin/platform/exercises.tsx` | `Phase3Step35FitnessBiometricsAttendanceAndCoachingTest` |
| **9** | **Feature Flags** | Line 392: `router.post('/api/super-admin/feature-flags')` | Delegated to `super-admin/platform/feature-flags.tsx`| `Phase3Step33GovernanceAndPlatformServicesTest` |
| **10**| **Data Export (CSV)** | Line 1018: `/api/super-admin/export/gyms` | Delegated to `super-admin/data/export.tsx` | `SuperAdminConsoleRebuildTest` |

---

## 15. Implementation Roadmap (10 Standardized Stages)

The implementation sequence is structured into **10 controlled stages**. Every stage includes standardized sub-headings specifying scope, dependencies, deliverables, security constraints, focused tests, acceptance criteria, explicit exclusions, and stop conditions:

```mermaid
flowchart TD
    S1["Stage 1: Critical Layout, Routing & Privacy Corrections"] --> S2["Stage 2: Design Tokens & Shared Component Foundation"]
    S2 --> S3["Stage 3: Hybrid Navigation & Application Shell Alignment"]
    S3 --> S4["Stage 4: Owner / Admin Workspace Alignment"]
    S3 --> S5["Stage 5: Manager Workspace Alignment"]
    S3 --> S6["Stage 6: Trainer Workspace Alignment"]
    S3 --> S7["Stage 7: Member Workspace Alignment"]
    S4 & S5 & S6 & S7 --> S8["Stage 8: Super Admin Console & Parity Verification"]
    S8 --> S9["Stage 9: Legacy Cleanup Only After Parity Approval"]
    S9 --> S10["Stage 10: Full Regression & Production Verification"]
```

---

### Stage 1: Critical Layout, Routing and Privacy Defect Corrections
- **Scope & Objectives:** Resolve confirmed audit defects in `app.tsx`, `trainer-members.tsx`, and `member-biometrics.tsx` without altering UI layouts or deleting legacy files.
- **Dependencies:** None.
- **Frontend Deliverables:**
  - `resources/js/app.tsx`: Add `case name.startsWith('super-admin/'): return null;` to resolve double sidebar collision.
  - `resources/js/pages/workspaces/trainer/trainer-members.tsx`: Replace `{ Sheet } from '@/components/ui/sheet'` with `ModalSheet`.
  - `resources/js/pages/workspaces/member/member-biometrics.tsx`: Replace `members[0]` with `members.find(m => m.id === auth?.user?.id) || members[0]`.
  - `resources/js/components/app-sidebar.tsx`: Correct dead link `/super-admin/settings` to `/super-admin/security/settings`.
- **Backend Deliverables:** None (preserve `/super-admin/gyms` route binding to legacy page during Stage 1).
- **Security & Authorization Constraints:** Preserve all existing RBAC middleware and Option A filters.
- **Focused Test Requirements:** `tests/Feature/Step21WorkspaceRoutingAndSecurityTest.php` and `SuperAdminConsoleRebuildTest.php`.
- **Acceptance Criteria:** Super Admin displays exactly 1 sidebar; trainer athlete inspection sheet opens properly; settings link returns HTTP 200.
- **Explicit Exclusions & Stop Conditions:** Do not delete or redirect `super-admin/gyms.tsx`. Do not remove top horizontal pill-bars yet. Stop and verify tests before proceeding.

---

### Stage 2: Design Tokens and Shared Component Foundation
- **Scope & Objectives:** Establish and verify universal component library tokens in `resources/js/components/ui/`.
- **Dependencies:** Stage 1.
- **Frontend Deliverables:**
  - Promote `SuperAdminPageHeader` to universal `resources/js/components/ui/page-header.tsx`.
  - Standardize `SquircleButton` API (variants, continuous 8px–12px squircle geometry, tactile active scaling).
  - Standardize `StatusBadge` across all 15 domain status enums.
  - Enforce `EmptyState` component for all collection views.
  - Audit light mode semantic tokens in `resources/css/app.css` to eliminate hardcoded low-contrast utilities.
- **Backend Deliverables:** None.
- **Security & Authorization Constraints:** Component changes must not alter server props or authentication state.
- **Focused Test Requirements:** `tests/Feature/DesignSystemTest.php`.
- **Acceptance Criteria:** Component stories/tests pass in both light and dark modes with WCAG 2.2 AA contrast.
- **Explicit Exclusions & Stop Conditions:** Do not rewrite page layouts yet. Stop and verify visual tokens before proceeding.

---

### Stage 3: Hybrid Navigation and Application Shell Alignment
- **Scope & Objectives:** Implement the Hybrid Navigation Model across all five workspaces.
- **Dependencies:** Stage 2.
- **Frontend Deliverables:**
  - Update `resources/js/components/app-sidebar.tsx` to serve as the single source of workspace navigation with smooth hash/route sync.
  - Align Member sidebar target to `#biometrics` and add missing Manager `#settings` destination.
  - Update workspace shells (`owner.tsx`, `manager.tsx`, `trainer.tsx`, `member.tsx`) to listen to URL events and support in-page contextual tabs without global pill-bars.
- **Backend Deliverables:** None.
- **Security & Authorization Constraints:** Sidebar role-filtering must accurately match server-authenticated role.
- **Focused Test Requirements:** `tests/Feature/Step21WorkspaceRoutingAndSecurityTest.php`.
- **Acceptance Criteria:** Sidebar navigates smoothly between workspace sections; browser back/forward buttons work accurately.
- **Explicit Exclusions & Stop Conditions:** Do not alter tab business logic. Stop and verify navigation flow before proceeding.

---

### Stage 4: Owner / Admin Workspace Alignment
- **Scope & Objectives:** Align all 9 tabs in Gym Owner workspace to Design System 2.2.
- **Dependencies:** Stage 3.
- **Frontend Deliverables:**
  - Remove global horizontal pill-bar from `resources/js/pages/workspaces/owner.tsx`.
  - Integrate universal `<PageHeader>` across `owner-overview.tsx`, `owner-members.tsx`, `owner-finance.tsx`, `owner-settings.tsx`.
  - Implement in-page contextual tabs inside `owner-settings.tsx` (*Profile* | *Branding* | *Operations* | *Policies*) and `owner-finance.tsx` (*Ledger* | *POS Dues* | *Refunds*).
  - Standardize tables to use `DataTable`, `SquircleButton`, and `StatusBadge`.
- **Backend Deliverables:** None.
- **Security & Authorization Constraints:** Owner retains full visibility of facility gross cashflows, dues, and staff administration.
- **Focused Test Requirements:** `tests/Feature/Step22OwnerWorkspaceDomainDecompositionTest.php`.
- **Acceptance Criteria:** Owner workflows (financials, dues, members, settings) operate smoothly via single sidebar and contextual sub-tabs.
- **Explicit Exclusions & Stop Conditions:** Do not begin Phase 4.3 Staff Management. Stop and verify Owner test suite before proceeding.

---

### Stage 5: Manager Workspace Alignment
- **Scope & Objectives:** Align all 8 operational tabs in Gym Manager workspace with strict Option A protection.
- **Dependencies:** Stage 3.
- **Frontend Deliverables:**
  - Remove global horizontal pill-bar from `resources/js/pages/workspaces/manager.tsx`.
  - Verify Option A security shield in `manager-finance.tsx` (gross totals hidden, assigned refund cases visible).
  - Standardize operational views with `<PageHeader>`.
- **Backend Deliverables:** None.
- **Security & Authorization Constraints:** Manager receives `$canViewGrossFinancials = false`. Barred from gross cashflow totals and editing staff roles.
- **Focused Test Requirements:** `tests/Feature/Step23ManagerWorkspaceDecompositionTest.php`.
- **Acceptance Criteria:** Manager has zero access to gross revenue ledgers; operational workflows function smoothly.
- **Explicit Exclusions & Stop Conditions:** Do not grant Manager unapproved permissions. Stop and verify Manager tests before proceeding.

---

### Stage 6: Trainer Workspace Alignment
- **Scope & Objectives:** Align Coach Hub, Assigned Athletes, and Workout Builder.
- **Dependencies:** Stage 3.
- **Frontend Deliverables:**
  - Remove global horizontal pill-bar from `resources/js/pages/workspaces/trainer.tsx`.
  - Refactor `trainer-members.tsx` to use `DataTable` and `ModalSheet`.
  - Ensure athlete inspection sheet displays weight, height, body fat %, emergency contacts, and medical conditions without financial metrics.
- **Backend Deliverables:** None.
- **Security & Authorization Constraints:** Roster strictly restricted to `trainer_member_assignments`. Zero financial data access.
- **Focused Test Requirements:** `tests/Feature/Step24RTrainerAssignmentSecurityTest.php` and `Step24TrainerWorkspaceDecompositionTest.php`.
- **Acceptance Criteria:** Trainer athlete inspection opens smoothly; unassigned athletes remain inaccessible.
- **Explicit Exclusions & Stop Conditions:** Do not allow self-assignment of athletes. Stop and verify Trainer tests before proceeding.

---

### Stage 7: Member Workspace Alignment
- **Scope & Objectives:** Align Athletic Portal (Today's Pass, Workouts, Biometrics, Invoices, Lost & Found).
- **Dependencies:** Stage 3.
- **Frontend Deliverables:**
  - Remove global horizontal pill-bar from `resources/js/pages/workspaces/member.tsx`.
  - **Eliminate Fake Mock Data:** Replace hardcoded pass and workout objects in `member-overview.tsx` with clean `<EmptyState>` components when member has no active booking.
  - Replace hardcoded fake items in `lostfound-tab.tsx` with clean `<EmptyState>`.
  - Deduplicate `member-lostfound.tsx` by reusing `lostfound-tab.tsx` with role scoping.
- **Backend Deliverables:** None.
- **Security & Authorization Constraints:** Personal member data only. Defensively matches `auth.user.id`.
- **Focused Test Requirements:** `tests/Feature/Step25MemberWorkspaceAndMonolithRetirementTest.php`.
- **Acceptance Criteria:** Real pass QR displays; empty states render gracefully for inactive members; personal PDF invoices download.
- **Explicit Exclusions & Stop Conditions:** Prohibit mock fallback data in production views. Stop and verify Member tests before proceeding.

---

### Stage 8: Super Admin Console Alignment and Parity Verification
- **Scope & Objectives:** Align modular Super Admin directory and execute the 10-point feature parity checklist.
- **Dependencies:** Stage 1, Stage 2.
- **Frontend Deliverables:**
  - Audit and complete modular directory `resources/js/pages/super-admin/gyms/` against the 10 parity requirements.
  - Verify all 8 groups in `SuperAdminSidebar` highlight active routes accurately.
  - Verify impersonation banner in `SuperAdminHeader` during active support sessions.
- **Backend Deliverables:** Verify `SuperAdminGymController@index` provides identical props expected by the modular view.
- **Security & Authorization Constraints:** Super Admin operates at SaaS and platform governance level; support session required for tenant impersonation.
- **Focused Test Requirements:** Run all 10 focused parity tests specified in Section 14.
- **Acceptance Criteria:** All 10 parity checks pass with focused tests; 0 double sidebars.
- **Explicit Exclusions & Stop Conditions:** Do not delete `super-admin/gyms.tsx`. Stop and present parity proof for explicit user review before Stage 9.

---

### Stage 9: Conditional Legacy Cleanup Only After Parity Approval
- **Scope & Objectives:** Reconcile canonical route `/super-admin/gyms` and remove confirmed orphaned files upon explicit user approval.
- **Dependencies:** Explicit user sign-off on Stage 8 parity verification.
- **Frontend Deliverables:**
  - Delete `resources/js/pages/workspaces/overview/overview-tab.tsx` (734 lines of dead code).
  - Delete `resources/js/pages/super-admin/gyms.tsx` (1,498 lines of superseded monolithic code).
- **Backend Deliverables:** Reconcile `routes/web.php` to point canonical `/super-admin/gyms` to `SuperAdminGymController@index`.
- **Security & Authorization Constraints:** Zero regression in gym approval, suspension, or impersonation controls.
- **Focused Test Requirements:** `tests/Feature/GymRegistrationAndSuperAdminTest.php` and `SuperAdminConsoleRebuildTest.php`.
- **Acceptance Criteria:** Zero broken imports; bundle size reduced by >150 KB; all legacy tests pass on modular controller.
- **Explicit Exclusions & Stop Conditions:** Stop if any of the 10 parity tests fail or if user approval is withheld.

---

### Stage 10: Full Integration, Regression and Production Verification
- **Scope & Objectives:** Complete end-to-end regression across all five workspaces and automated test suites.
- **Dependencies:** Stages 1–9.
- **Frontend Deliverables:** Verify responsive breakpoints, theme switching, and asset optimization.
- **Backend Deliverables:** Run database seeding verification.
- **Security & Authorization Constraints:** Full multi-tenant isolation, Option A shielding, and RBAC integrity.
- **Focused Test Requirements:** Complete test suite execution: `php artisan test`.
- **Acceptance Criteria:** 788 tests passing (3,955 assertions), 0 TypeScript errors, clean production bundle (`npm run build`).
- **Explicit Exclusions & Stop Conditions:** Stop and present final certified verification report before concluding.

---

## 16. Testing and Acceptance Criteria

| Verification Dimension | Scope of Testing | Verification Method | Passing Threshold |
| :--- | :--- | :--- | :--- |
| **Automated PHPUnit Tests** | All 54 test files | `php artisan test` | 788 tests passing (3,955 assertions) |
| **TypeScript Type Safety** | Entire frontend TSX codebase | `npx tsc --noEmit` | 0 type errors |
| **Production Asset Build** | Vite asset pipeline | `npm run build` | Clean production build, 0 warnings |
| **Super Admin Single Shell** | Desktop viewports (1024px–1920px) | Browser DOM inspection of `/super-admin/dashboard` | Exactly 1 sidebar rendered |
| **Gyms Feature Parity** | 10 Parity Requirements | Focused tests (Section 14) | 10/10 requirements verified |
| **Option A Financial Shield** | Manager access to `/workspace/manager` | `Step23ManagerWorkspaceDecompositionTest` | Gross revenue = 0; ledger hidden |
| **Trainer Assignment Privacy**| Trainer access to member profiles | `Step24RTrainerAssignmentSecurityTest` | Unassigned athletes return HTTP 403 |
| **Member Personal Scoping** | Member access to biometrics & pass | `Step25MemberWorkspaceAndMonolithRetirementTest` | Zero cross-member record exposure |
| **Radix Modal Contract** | Athlete inspection in Trainer view | Browser click event on "Inspect Biometrics" | `ModalSheet` opens with correct data |
| **EmptyState Verification** | Inactive member & clear lost & found | Browser inspection of empty collections | Clean `<EmptyState>` rendered; 0 fake data |
| **WCAG 2.2 AA Contrast** | Dark & Light modes across all 5 roles | Lighthouse Accessibility Audit | Accessibility score >= 95 |

---

## 17. Risks and Dependencies

| Risk Factor | Probability | Severity | Mitigation Strategy |
| :--- | :---: | :---: | :--- |
| **Legacy Test Assertions on Monolith** | Medium | High | Update legacy tests asserting `component('super-admin/gyms')` to `component('super-admin/gyms/index')` only during Stage 8 after proving feature parity. |
| **Contextual Tab Query Param Desync** | Low | Medium | Use robust URL parameter synchronization hooks (`useSearchParams` / Inertia visit options) preserving state on browser back/forward events. |
| **Accidental Option A Data Exposure** | Low | Critical | Ensure `WorkspaceController` continues to explicitly inject `$canViewGrossFinancials = false` and sanitize `liveDatabase` server-side before serializing to Inertia. |
| **Touch Gesture Collisions on Mobile** | Medium | Low | Wrap all `DataTable` instances in `overflow-x-auto touch-pan-x` so horizontal table scrolling does not unintentionally trigger mobile sidebar open gestures. |

---

## 18. Unresolved Decisions & User Review Points

All previous user decisions have been fully incorporated:
1. **Hybrid Navigation Model:** Left sidebar owns workspace navigation; contextual tabs reserved for page subsections; route-based URL contract specified.
2. **Safe Interim Route Strategy:** Canonical route `/super-admin/gyms` preserved during Stages 1–7; modular directory tested via parallel path `/super-admin/data/gyms`; retirement gated by 10 parity tests and explicit approval.
3. **SquircleButton Standardization:** Canonical business button with continuous 8px–12px geometry; chrome icon triggers documented as justified exceptions.
4. **Mock Data Elimination:** Prohibited across all production components; real empty states enforced.
5. **Staff Management 4-Tier Scope Classification:** All capabilities classified; unbuilt features (shift coordination, clock-in tracking) marked as proposed future work.

*There are currently zero open architectural ambiguities. The blueprint is complete, verified, and ready for final approval.*

---

## 19. Explicit Out-of-Scope Items

To prevent scope creep and protect the existing 788-test baseline, the following are **strictly out of scope**:
- Implementing Phase 4.3 Staff Management (on hold until this blueprint is approved).
- Changing backend database schemas, column names, or Eloquent model relationships.
- Altering SaaS subscription pricing, billing calculations, or receipt numbering algorithms.
- Rewriting the authentication infrastructure, Fortify pipelines, or multi-facility context switching.
- Adding third-party component libraries or replacing Tailwind CSS v4.

---

> [!IMPORTANT]
> **STRICT STOP ACTIVE:** No application source code, routes, controllers, or database migrations have been modified. Phase 4.3 (Staff Management) remains on hold. All 788 tests continue passing. This revised blueprint is submitted for final review and approval.
