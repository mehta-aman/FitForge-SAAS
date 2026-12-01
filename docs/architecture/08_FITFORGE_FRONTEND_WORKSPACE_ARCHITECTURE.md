# FitForge Master Architecture — Frontend Workspace & UI Architecture
**Document ID:** `ARCH-08-FE`  
**Classification:** Enterprise Frontend Workspace Specification  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Frontend Stack:** Inertia.js React 3.0.0 / React 19.2.0 / TypeScript 5.7.2 / Tailwind CSS v4.0.0 / Vite Plus  

---

## 1. Frontend Paradigm & Decoupled Architecture

FitForge implements a **Server-Driven Single-Page Application (SPA)** architecture powered by Inertia.js 3 and React 19. State hydration and authorization originate authoritatively from the Laravel backend.

```mermaid
flowchart TD
    subgraph ClientBrowser["Client Browser (React 19 + TypeScript)"]
        InertiaRouter["Inertia 3 Router Engine"]
        ThemeManager["Theme Engine (Light & Dark Theme via use-appearance)"]
        
        subgraph DecoupledWorkspaces["Decoupled Role Workspaces (resources/js/pages/workspaces/)"]
            OwnerWS["Owner Workspace\n(Executive KPIs, Full Ledger, P&L, Staff Pay)"]
            ManagerWS["Manager Workspace\n(Daily Ops, Member Directory, Assigned Refunds)"]
            FrontDeskWS["Front Desk Workspace\n(Check-In Queue, Quick Member POS)"]
            TrainerWS["Trainer Workspace\n(Assigned Athletes, Routines, Biometrics)"]
            MemberWS["Member Hub\n(Workouts, Measurement History, Own Receipts)"]
            SuperAdminWS["Super Admin Console\n(SaaS Provisioning, Cross-Tenant Governance)"]
        end

        SharedDesignSystem["Universal Design System V2 (components/ui/)\n(GlassCard, KPIWidget, DataTable, SquircleButton)"]
    end

    subgraph LaravelBackend["Laravel 13 Application Tier"]
        InertiaMiddleware["HandleInertiaRequests Middleware\n(Shared Auth, Team Permissions, Tenant Branding)"]
        WorkspaceControllers["Dedicated Workspace Controllers\n(OwnerDashboardController, ManagerController, etc.)"]
    end

    InertiaRouter <-->|JSON Wire Protocol| InertiaMiddleware
    InertiaMiddleware --> WorkspaceControllers
    InertiaRouter --> DecoupledWorkspaces
    DecoupledWorkspaces --> SharedDesignSystem
    ThemeManager --> DecoupledWorkspaces
```

---

## 2. Retirement & Decomposition of Monolithic `dashboard.tsx`

### 2.1. Existing Anti-Pattern
The current `resources/js/pages/dashboard.tsx` is an unsustainable 3,242-line file attempting to bundle 5 roles into a single component using client-side state (`const [activeRole, setActiveRole] = useState(...)`). This causes:
- Excessive initial bundle size (>450KB JS for a single dashboard).
- Fragile client-side state switching where layout and styling rules collide.
- Risk of exposing Manager or Staff UI controls to unauthorized users in local state.

### 2.2. Target Workspace File Tree
The monolith is retired and replaced with isolated workspace suites:

```text
resources/js/pages/workspaces/
├── owner/
│   ├── dashboard.tsx             # Executive KPIs, revenue charts, staff breakdown
│   ├── finance.tsx               # Full financial ledger, P&L reports, refund approvals
│   └── settings.tsx              # Gym branding, billing rules, custom domain setup
├── admin/                        # Manager Operations Workspace
│   ├── dashboard.tsx             # Daily facility operations, shift schedules, check-ins
│   ├── members.tsx               # Member directory, package assignments
│   └── refunds.tsx               # Review assigned refund requests ONLY
├── front-desk/
│   ├── dashboard.tsx             # Real-time check-in stream, occupancy counter
│   ├── onboarding.tsx            # Fast walk-in member registration
│   └── pos.tsx                   # POS checkout for packages and dues
├── trainer/
│   ├── dashboard.tsx             # Today's appointments, assigned client list
│   ├── clients.tsx               # Assigned member workout logs, PR tracking
│   └── workout-builder.tsx       # Drag-and-drop workout split designer
└── member/
    ├── dashboard.tsx             # Active streaks, next workout, attendance log
    ├── workouts.tsx              # Set/rep logging, rest timer
    ├── biometrics.tsx            # Weight history, measurement progression charts
    └── receipts.tsx              # Personal invoice receipts
```

---

## 3. Dark and Light UI Theme Architecture

FitForge supports both **Dark and Light UI themes** across all workspaces:
- Theme persistence is managed via the `use-appearance` hook (`resources/js/hooks/use-appearance.tsx`) and stored in local storage and cookies (`appearance`).
- Theme tokens are defined in Tailwind CSS v4 (`resources/css/app.css`) using CSS variables:
  - Dark mode: Deep slate backgrounds (`hsl(222.2 84% 4.9%)`) with frosted glass borders.
  - Light mode: Clean, high-contrast white and zinc surfaces (`hsl(0 0% 100%)`).
- Reusable UI widgets (`GlassCard`, `KPIWidget`, `DataTable`) automatically adapt their border, background, and typography colors based on the active theme token.

---

## 4. Layout Architecture & Viewport Hygiene

To prevent layout bugs, misaligned sidebars, and unexpected horizontal scrolling:
1. **Zero Margin Hacks:** Layouts must never use negative margins (`-ml-12`) or arbitrary fixed pixel offsets to compensate for sidebars.
2. **Container Standards:** Main content views must use standardized responsive padding:
   ```tsx
   <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
       {children}
   </main>
   ```
3. **Collapsible Sidebar:** The sidebar toggles between expanded (`w-64`) and icon-only (`w-16`) states using pure CSS transitions without displacing the main content grid.

---

## 5. Mandatory Architecture Governance Sections

### 5.1. Verified Current Implementation
- `resources/js/pages/dashboard.tsx` currently contains 3,242 lines bundling all roles.
- `use-appearance.tsx` hook handles dark and light theme toggling.
- Inertia.js 3 and React 19 are verified in `package.json`.

### 5.2. Proposed Target Architecture
- Decompose `dashboard.tsx` into decoupled role workspaces under `resources/js/pages/workspaces/`.
- Ensure Manager workspace props **strictly exclude** financial ledger and gross revenue figures.

### 5.3. Unverified Assumptions
- That all current dashboard features have full visual parity when separated into dedicated workspace pages.

### 5.4. Decisions Requiring Approval
- **ADR-10:** Approval to decommission `dashboard.tsx` in favor of decoupled role workspaces.

### 5.5. Dependencies and Risks
- **Risk:** Routing changes could temporarily break existing bookmark URLs if redirects are not configured.
- **Mitigation:** Retain `/dashboard` as an intelligent role dispatcher redirecting users to their dedicated workspace URL (`/workspaces/{role}/dashboard`).
