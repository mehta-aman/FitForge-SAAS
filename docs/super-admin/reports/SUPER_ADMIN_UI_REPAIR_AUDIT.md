# FITFORGE SUPER ADMIN GLOBAL UI/UX REPAIR AUDIT
## Master Technical & Visual Inspection Report

**Project:** FitForge Multi-Tenant SaaS Platform  
**Target Surface:** Dedicated Platform Super Admin Console  
**Inspection Date:** November 16, 2026  
**Status:** READ-ONLY AUDIT COMPLETE — AWAITING USER APPROVAL  
**Author:** Senior Frontend Architect & Principal UI/UX Engineer  

---

## EXECUTIVE SUMMARY

A rigorous, end-to-end inspection of all **56 Super Admin routes**, **52 React view components**, the **shared application layout shell**, and **design system tokens** was conducted.

The audit revealed that while backend endpoints, domain services, and multi-tenant SaaS architecture are robust, the interface suffers from **five major categories of layout, responsiveness, typography, and styling defects**:

1. **Shared Shell Padding & Width Flaws (Critical Priority):**  
   - `SuperAdminLayout` applies `pl-72` (or `pl-20`) **unconditionally without responsive breakpoints**, depriving mobile (< 640px) and tablet (< 1024px) viewports of up to 74% of their screen width.
   - The main content area relies on `max-w-[1600px] w-full mx-auto` inside a padded container, creating massive **asymmetric gutters** (up to 104px extra left gap on 1920px and 2048px displays) that disconnect the page content from the sidebar.
2. **Missing Mobile Navigation & Off-Canvas Drawer:**  
   - The sidebar is permanently `fixed` at `w-72` (288px) or `w-20` (80px) on all screens. There is no backdrop overlay or off-canvas sliding drawer for mobile and tablet devices, causing severe horizontal clipping on smaller viewports (e.g., 390×844 and 768×1024).
3. **Inconsistent Page Headers & Missing Titles Across 30+ Pages:**  
   - Only 19 pages render their own `<h1>` page title. Over 30 pages pass `title` and `subtitle` props to `SuperAdminLayout`, which **does not render them in the content area**, leaving those pages beginning abruptly with bare search bars or data tables without a visual title.
4. **Hardcoded Dark Palette Incompatibilities (30 Pages):**  
   - 30 Super Admin pages use static `zinc-900`, `zinc-800`, `zinc-700`, `zinc-400`, and `zinc-100` utility classes rather than semantic theme tokens (`bg-card`, `border-border`, `text-foreground`, `text-muted-foreground`). In **Light Theme**, these elements appear as jarring pitch-black boxes or illegible charcoal blocks.
5. **Sub-Standard Typography Scale & Undersized Icons:**  
   - Text across sidebar links, table cells, form labels, and KPI cards is scaled down to `11px–12px` (`text-[11px]` and `text-xs`).
   - Icons throughout navigation, action buttons, and KPI cards are scaled down to `14px–16px` (`h-3.5 w-3.5` and `h-4 w-4`), creating eye fatigue and poor hierarchy.

---

## 1. COMPREHENSIVE ROUTE & COMPONENT INVENTORY (56 ENDPOINTS)

The table below maps all 56 Super Admin endpoints, their controllers, Inertia page components, and current UI defects:

| # | Route URI | Navigation Group | Inertia Page Component | Primary UI / Layout Defect |
|---|---|---|---|---|
| 1 | `/super-admin/dashboard` | Overview | `super-admin/dashboard.tsx` | KPI grid reflow, 6-col chart wrapping on tablet/mobile, text-xs sub-labels |
| 2 | `/super-admin/analytics` | Overview | `super-admin/analytics.tsx` | Chart container overflow on compact laptops, text-xs captions |
| 3 | `/super-admin/activities` | Overview | `super-admin/activities.tsx` | Audit stream spacing, missing responsive timestamp wrap |
| 4 | `/super-admin/gyms` | Business Management | `super-admin/gyms.tsx` | **Critical:** Legacy page does not use `SuperAdminLayout`; sidebar vanishes |
| 5 | `/super-admin/gyms/pending` | Business Management | `super-admin/gyms/pending.tsx` | Undersized icons (12-14px), text-[11px] headers, small approval buttons |
| 6 | `/super-admin/owners` | Business Management | `super-admin/gyms/owners.tsx` | Table content is text-xs, search filter not aligned with action bar |
| 7 | `/super-admin/administrators` | Business Management | `super-admin/gyms/administrators.tsx` | Table content is text-xs, missing responsive card reflow on mobile |
| 8 | `/super-admin/staff` | Business Management | `super-admin/staff/index.tsx` | **No Page Title/Header rendered**; hardcoded zinc classes; HTTP 500 relation bug |
| 9 | `/super-admin/members` | Business Management | `super-admin/members/index.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 in search/selects |
| 10 | `/super-admin/memberships` | Business Management | `super-admin/members/memberships.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 table classes |
| 11 | `/super-admin/packages` | Business Management | `super-admin/packages/index.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 inputs & buttons |
| 12 | `/super-admin/gyms/{gym}` | Business Management | `super-admin/gyms/show.tsx` | 17-tab bar has text-xs with 14px icons; table cells text-xs |
| 13 | `/super-admin/members/{user}` | Business Management | `super-admin/members/show.tsx` | Profile header spacing; hardcoded zinc classes in biometrics |
| 14 | `/super-admin/saas` | SaaS Management | `super-admin/saas/dashboard.tsx` | 4-col KPI grid jumps from 1 to 4 columns without intermediate tablet step |
| 15 | `/super-admin/saas/plans` | SaaS Management | `super-admin/saas/plans.tsx` | Plan card feature list text-xs; modal input alignment |
| 16 | `/super-admin/saas/subscriptions` | SaaS Management | `super-admin/saas/subscriptions.tsx` | Table text-xs; contract drawer labels lack contrast |
| 17 | `/super-admin/saas/assignments` | SaaS Management | `super-admin/saas/subscriptions.tsx` | Alias view; inherits subscription table text-xs |
| 18 | `/super-admin/saas/trials` | SaaS Management | `super-admin/saas/subscriptions.tsx` | Alias view; inherits subscription table text-xs |
| 19 | `/super-admin/saas/discounts` | SaaS Management | `super-admin/saas/plans.tsx` | Alias view; inherits plan cards text-xs |
| 20 | `/super-admin/saas/enterprise` | SaaS Management | `super-admin/saas/plans.tsx` | Alias view; inherits plan cards text-xs |
| 21 | `/super-admin/saas/entitlements` | SaaS Management | `super-admin/saas/entitlements.tsx` | Entitlement matrix checkboxes cramped on tablet |
| 22 | `/super-admin/finance` | Finance Management | `super-admin/finance/dashboard.tsx` | 4-col KPI grid jumps from 1 to 4 on 640px; large currency text wrapping |
| 23 | `/super-admin/finance/payments` | Finance Management | `super-admin/finance/payments.tsx` | Table cells text-xs; payment modal form inputs text-xs |
| 24 | `/super-admin/finance/pending` | Finance Management | `super-admin/finance/invoices.tsx` | Table cells text-xs; invoice status pill sizing |
| 25 | `/super-admin/finance/overdue` | Finance Management | `super-admin/finance/overdue.tsx` | Table cells text-xs; alert banners lack semantic borders |
| 26 | `/super-admin/finance/verification` | Finance Management | `super-admin/finance/payments.tsx` | Alias view; inherits payment table text-xs |
| 27 | `/super-admin/finance/invoices` | Finance Management | `super-admin/finance/invoices.tsx` | Table cells text-xs; PDF receipt download button icon 14px |
| 28 | `/super-admin/finance/refunds` | Finance Management | `super-admin/finance/refunds.tsx` | Table cells text-xs; refund action buttons text-xs |
| 29 | `/super-admin/finance/transactions` | Finance Management | `super-admin/finance/payments.tsx` | Alias view; inherits payment ledger text-xs |
| 30 | `/super-admin/finance/reports` | Finance Management | `super-admin/finance/reports.tsx` | Revenue summary cards lack uniform min-height |
| 31 | `/super-admin/finance/tax` | Finance Management | `super-admin/finance/reports.tsx` | Alias view; tax breakdowns text-xs |
| 32 | `/super-admin/data/explorer` | Central Data | `super-admin/data/explorer.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 and emerald-500 |
| 33 | `/super-admin/data/gyms` | Central Data | `super-admin/gyms/index.tsx` | Alias view; inherits gym directory table text-xs |
| 34 | `/super-admin/data/members` | Central Data | `super-admin/members/index.tsx` | Alias view; inherits member directory text-xs |
| 35 | `/super-admin/data/staff` | Central Data | `super-admin/staff/index.tsx` | Alias view; inherits staff directory HTTP 500 |
| 36 | `/super-admin/data/export` | Central Data | `super-admin/data/export.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 export cards |
| 37 | `/super-admin/data/archived` | Central Data | `super-admin/data/archived.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 table |
| 38 | `/super-admin/data/retention` | Central Data | `super-admin/data/retention.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 schedule list |
| 39 | `/super-admin/platform/exercises` | Platform Management | `super-admin/platform/exercises.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 library cards |
| 40 | `/super-admin/platform/ai` | Platform Management | `super-admin/platform/ai.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 toggle cards |
| 41 | `/super-admin/platform/feature-flags` | Platform Management | `super-admin/platform/feature-flags.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 switches |
| 42 | `/super-admin/platform/announcements` | Platform Management | `super-admin/platform/announcements.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 broadcast form |
| 43 | `/super-admin/platform/notifications` | Platform Management | `super-admin/platform/notifications.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 template editor |
| 44 | `/super-admin/platform/domains` | Platform Management | `super-admin/platform/domains.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 DNS status table |
| 45 | `/super-admin/platform/branding` | Platform Management | `super-admin/platform/branding.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 color pickers |
| 46 | `/super-admin/platform/integrations` | Platform Management | `super-admin/platform/integrations.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 API cards |
| 47 | `/super-admin/customer/tickets` | Customer Operations | `super-admin/customer/tickets.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 ticket table |
| 48 | `/super-admin/customer/tickets/{t}` | Customer Operations | `super-admin/customer/ticket-show.tsx` | Hardcoded zinc-900 reply box; text-xs message body |
| 49 | `/super-admin/customer/communication` | Customer Operations | `super-admin/customer/communication.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900; HTTP 500 column bug |
| 50 | `/super-admin/customer/disputes` | Customer Operations | `super-admin/customer/disputes.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 disputes ledger |
| 51 | `/super-admin/customer/analytics` | Customer Operations | `super-admin/customer/analytics.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 resolution metrics |
| 52 | `/super-admin/security/administrators` | Security & System | `super-admin/security/administrators.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 admin table |
| 53 | `/super-admin/security/roles` | Security & System | `super-admin/security/roles.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 permission matrix |
| 54 | `/super-admin/security/logins` | Security & System | `super-admin/security/logins.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 auth log table |
| 55 | `/super-admin/security/monitoring` | Security & System | `super-admin/security/monitoring.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 telemetry cards |
| 56 | `/super-admin/security/audit-logs` | Security & System | `super-admin/security/audit-logs.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 audit log table |
| 57 | `/super-admin/security/backups` | Security & System | `super-admin/security/backups.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 backup table |
| 58 | `/super-admin/security/health` | Security & System | `super-admin/security/health.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 service ping status |
| 59 | `/super-admin/security/settings` | Security & System | `super-admin/security/settings.tsx` | **No Page Title/Header rendered**; hardcoded zinc-900 security config form |

*(Note: Endpoints 17-20, 26, 29, 31, 33-35 are tab/filter aliases mapping to primary controllers).*

---

## 2. DETAILED ROOT CAUSE ANALYSIS

### Issue A: Shell Left-Padding and Content Container Asymmetry
- **File:** `resources/js/layouts/super-admin/super-admin-layout.tsx` (lines 24–36)
- **Code:**
  ```tsx
  <div className={`flex-1 flex flex-col transition-all duration-300 ease-in-out ${collapsed ? 'pl-20' : 'pl-72'}`}>
      <SuperAdminHeader ... />
      <main className="flex-1 p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-6">
  ```
- **Root Cause:**
  1. `pl-72` and `pl-20` are applied without responsive breakpoint prefixes (should be `lg:pl-72` and `lg:pl-20`). On mobile (390px) and tablet (768px), this leaves only 102px and 480px respectively for the entire layout.
  2. `max-w-[1600px] w-full mx-auto` auto-centers the content within the space remaining after the 288px left padding. On a 1920px screen: remaining space is `1920 - 288 = 1632px`. Centering leaves `(1632 - 1600) / 2 = 16px` margin on both sides, but on a 2048px display, it leaves `(1760 - 1600) / 2 = 80px` plus 24px padding = 104px left gap from the sidebar, creating an unnatural void.
- **Remedy:**
  Change main content container to begin immediately after the sidebar with consistent fluid padding: `w-full max-w-[1720px] px-4 sm:px-6 lg:px-8 py-6 space-y-6`. Use `lg:pl-72` (or `lg:pl-20`) on desktop and `pl-0` on mobile/tablet.

### Issue B: Missing Mobile Off-Canvas Drawer Pattern
- **File:** `resources/js/layouts/super-admin/super-admin-sidebar.tsx` (lines 197–201)
- **Code:**
  ```tsx
  <aside className={`fixed top-0 bottom-0 left-0 z-40 flex flex-col bg-sidebar/95 backdrop-blur-xl border-r border-sidebar-border transition-all duration-300 ease-in-out ${collapsed ? 'w-20' : 'w-72'}`}>
  ```
- **Root Cause:**
  The sidebar is permanently fixed on screen. On mobile and tablet viewports, clicking the hamburger button toggles `collapsed` between 80px and 288px, never hiding the sidebar off-canvas.
- **Remedy:**
  Introduce a `mobileOpen` boolean state in `SuperAdminLayout`.
  - On desktop (`lg:`): Sidebar is fixed at `w-72` (or `w-20` if collapsed) with `translate-x-0`.
  - On mobile/tablet (`< lg:`): Sidebar is `-translate-x-full` by default, sliding in (`translate-x-0`) over the page when `mobileOpen` is toggled.
  - Render a backdrop overlay on mobile: `<div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden" onClick={() => setMobileOpen(false)} />`.

### Issue C: Disconnected Route `/super-admin/gyms` Rendering Standalone Legacy View
- **File:** `routes/web.php` (line 227) & `resources/js/pages/super-admin/gyms.tsx`
- **Root Cause:**
  Line 227 of `routes/web.php` maps `GET super-admin/gyms` to `SuperAdminController@index`, which renders `resources/js/pages/super-admin/gyms.tsx`. That file uses a standalone `<PageTransition className="w-full max-w-7xl mx-auto ...">` with NO sidebar and NO top navigation bar. When users click "All Gyms & Studios" in the sidebar, the sidebar disappears.
- **Remedy:**
  Wrap `resources/js/pages/super-admin/gyms.tsx` with `<SuperAdminLayout title="Gym Facilities & Studios">`. This maintains 100% backward compatibility with Pest test assertions (`$page->component('super-admin/gyms')`) while restoring full sidebar and header navigation.

### Issue D: Absence of Standard Page Header Component in 30+ Pages
- **Files:** All pages in `customer/`, `data/`, `platform/`, `security/`, `members/`, `packages/`, `staff/`
- **Root Cause:**
  Pages pass `title` and `subtitle` to `<SuperAdminLayout>`, but `SuperAdminLayout` only passes `title` to `<Head>` and `breadcrumbs` to `<SuperAdminHeader>`. It does not render a page heading inside `<main>`. Consequently, pages that don't manually render an `<h1>` start abruptly with a search box or empty card.
- **Remedy:**
  Create a standardized, reusable `<SuperAdminPageHeader />` component (or enhance `SuperAdminLayout` to render a standard header when `title` and `subtitle` are provided). This guarantees that every page displays a consistent icon squircle, `text-2xl sm:text-3xl font-extrabold` heading, `text-sm text-muted-foreground` description, and action button container.

### Issue E: Static `zinc-` Palette Incompatibility with Light Theme (30 Pages)
- **Files:** 30 pages identified in Section 1 (e.g., `data/explorer.tsx`, `security/settings.tsx`, `customer/tickets.tsx`)
- **Root Cause:**
  Developers hardcoded `bg-zinc-900`, `border-zinc-800`, `text-zinc-100`, `text-zinc-400`, and `text-emerald-500` instead of Tailwind v4 semantic variables.
- **Remedy:**
  Replace static classes with design tokens:
  - `bg-zinc-900` / `bg-zinc-900/60` → `bg-card` / `bg-muted/40`
  - `border-zinc-800` / `border-zinc-700` → `border-border` / `border-border/60`
  - `text-zinc-100` / `text-zinc-200` → `text-foreground`
  - `text-zinc-400` / `text-zinc-500` → `text-muted-foreground`
  - `text-emerald-500` / `border-emerald-500` → `text-brand-gold` / `border-brand-gold`

### Issue F: Runtime Backend Errors on 2 Routes
- **Route 1:** `/super-admin/staff` and `/super-admin/data/staff` throw `RelationNotFoundException: Call to undefined relationship [staffProfile] on model [App\Models\User]`.
  - *Cause:* `StaffController@index` attempts to eager-load `staffProfile`, but the `User` model does not define a `staffProfile` relationship (staff details are stored on `User` columns).
- **Route 2:** `/super-admin/customer/communication` throws `QueryException: Unknown column 'owner_name' in 'field list' on table 'gyms'`.
  - *Cause:* `SupportTicketController@communication` executes `Gym::select('id', 'name', 'email', 'phone', 'owner_name', 'city')`, but `owner_name` is not a column on `gyms` (it is accessed via the `owner` relationship).
- **Remedy:**
  Safe, non-destructive controller updates to eager-load `owner` rather than querying non-existent columns/relations.

---

## 3. TARGET TYPOGRAPHY & ICON SPECIFICATION MATRIX

The exact size adjustments below will be implemented across all shared layouts, UI components, and pages:

### Typography Scale

| Element | Current Size | Target Tailwind Classes | Target Computed Size | Notes |
|---|---|---|---|---|
| **Main Page Title** | `text-2xl` (24px) / Missing | `text-2xl sm:text-3xl font-extrabold tracking-tight` | 26–30px | Continuous athletic hierarchy |
| **Section Headings** | `text-base` (16px) | `text-lg sm:text-xl font-bold tracking-tight` | 19–22px | Distinct visual section breaks |
| **Card Headings** | `text-xs` / `text-[11px]` | `text-sm sm:text-base font-semibold` | 14–16px | Readable card titles |
| **Sidebar Navigation** | `text-xs font-medium` (12px) | `text-sm font-medium` | 14–15px | High-legibility menu items |
| **Body Text** | `text-xs` (12px) | `text-sm text-foreground` | 14–15px | Eliminates eye strain |
| **Table Content** | `text-xs` (12px) | `text-sm text-foreground` | 14px | Clean, scannable data rows |
| **Table Headings** | `text-[11px]` (11px) | `text-xs font-semibold uppercase tracking-wider` | 12–13px | Standardized uppercase headers |
| **Form Labels** | `text-xs` (12px) | `text-sm font-medium text-foreground` | 13–14px | Accessible form labeling |
| **Input Text** | `text-xs` (12px) | `text-sm text-foreground` | 14–15px | Comfortable typing size |
| **Button Text** | `text-xs` in `sm` buttons | `text-sm font-semibold` | 14px | Standard action button text |
| **Breadcrumbs** | `text-xs` (12px) | `text-xs sm:text-[13px] font-medium` | 12–13px | Clear navigational trail |
| **Helper / Muted Text**| `text-[10px]` (10px) | `text-xs text-muted-foreground` | 12–13px | Prevents microscopic grey text |
| **Primary KPI Values** | `text-3xl font-medium` (30px)| `text-3xl sm:text-4xl font-extrabold font-mono` | 32–36px | Authoritative metric emphasis |
| **Secondary KPI Values**| `text-lg font-bold` (18px) | `text-xl sm:text-2xl font-bold font-mono` | 22–24px | Distinct from body text |

### Icon Size Standard

| Component / Location | Current Icon Size | Target Tailwind Classes | Target Pixel Size |
|---|---|---|---|
| **Sidebar Navigation Icons** | `h-4 w-4` (16px) | `h-5 w-5 shrink-0` | 20px |
| **Top Navigation Icons** | `h-3.5 w-3.5` / `h-4 w-4` | `h-5 w-5 shrink-0` | 20px |
| **Page Action Button Icons** | `h-3.5 w-3.5` (14px) | `h-4.5 w-4.5 shrink-0` | 18px |
| **KPI Card Icons** | `h-4 w-4` (16px in 32px box)| `h-5.5 w-5.5` in 40px squircle | 22px |
| **Table Action Icons** | `h-3.5 w-3.5` (14px) | `h-4 w-4 sm:h-4.5 sm:w-4.5` | 16–18px |
| **Form Field Icons (Search)** | `h-4 w-4` (16px) | `h-4.5 w-4.5 shrink-0` | 18px |
| **Dropdown / Chevron Icons** | `h-3.5 w-3.5` (14px) | `h-4 w-4 shrink-0` | 16px |
| **Modal / Dialog Icons** | `h-5 w-5` (20px) | `h-6 w-6 shrink-0` | 24px |

---

## 4. RESPONSIVE BEHAVIOR BREAKDOWN ACROSS 7 VIEWPORTS

| Viewport Resolution | Device Category | Observed Defect | Target Corrected Behavior |
|---|---|---|---|
| **2048 × 1280** | Ultra-Wide Desktop | Main content is trapped in `max-w-[1600px] mx-auto`, leaving a 104px left void from sidebar | Content begins immediately with `px-8` fluid padding up to `max-w-[1720px]`, filling width gracefully |
| **1920 × 1080** | Standard 1080p Desktop | Asymmetric left offset; KPI cards stretch awkwardly; table actions squished | Balanced 5-column KPI grid (`xl:grid-cols-5`), table rows scannable at `text-sm` |
| **1440 × 900** | Standard Laptop | 5-col KPI cards drop below 200px width; title text wraps into 3 lines | Responsive grid: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5` preventing title wrapping |
| **1366 × 768** | Compact Laptop | Chart bars wrap in 6-col monthly trend; horizontal table scroll triggers early | Responsive chart columns (`grid-cols-3 sm:grid-cols-6`), fluid table wrappers |
| **1024 × 768** | Tablet (Landscape) | `pl-72` takes 288px of 1024px, leaving only 736px for dashboard | Sidebar automatically collapses to `w-20` (`lg:pl-20`), expanding content width to 944px |
| **768 × 1024** | Tablet (Portrait) | `pl-72` takes 288px of 768px, leaving only 480px (severe squishing) | Sidebar hides off-canvas (`pl-0`); accessible via sliding drawer; content uses full 768px |
| **390 × 844** | Mobile (iPhone/Pixel)| `pl-72` leaves only 102px for entire page; massive horizontal overflow & breakage | Sidebar is off-canvas with backdrop overlay; header controls stack cleanly; tables scroll smoothly |

---

## 5. PROPOSED FILES TO MODIFY

### Group 1: Shared Application Shell (3 Files)
1. `resources/js/layouts/super-admin/super-admin-layout.tsx`
   - Implement `mobileOpen` drawer state with backdrop.
   - Replace unconditional `pl-72` / `pl-20` with responsive `lg:pl-72` / `lg:pl-20` and mobile `pl-0`.
   - Remove `max-w-[1600px] mx-auto` centering defect; replace with fluid `w-full max-w-[1720px] px-4 sm:px-6 lg:px-8 py-6`.
   - Add standard Page Header rendering when `title` and `subtitle` props are supplied.
2. `resources/js/layouts/super-admin/super-admin-sidebar.tsx`
   - Increase nav item text to `text-sm font-medium` (14px).
   - Increase nav item icons to `h-5 w-5` (20px).
   - Increase group headers to `text-xs font-bold uppercase tracking-wider`.
   - Implement mobile drawer positioning (`fixed inset-y-0 left-0 z-40 -translate-x-full lg:translate-x-0`).
   - Add close button for mobile drawer.
   - Refine collapsed state with tooltips and clean icons.
3. `resources/js/layouts/super-admin/super-admin-header.tsx`
   - Increase top nav icon sizes (`Search h-4.5 w-4.5`, `Menu h-5 w-5`, `LogOut h-5 w-5`).
   - Increase breadcrumb font to `text-[13px] font-medium` with `h-4 w-4` icons.
   - Enhance mobile header alignment: hamburger button accessible on left, quick links responsive.
   - Fix user profile typography and avatar squircle geometry.

### Group 2: Shared UI Components (5 Files)
4. `resources/js/components/ui/kpi-widget.tsx`
   - Increase title to `text-xs sm:text-[13px] font-semibold uppercase tracking-wider`.
   - Enlarge icon container to `h-10 w-10 rounded-[10px]` with `h-5.5 w-5.5` icon.
   - Enlarge primary metric value to `text-3xl sm:text-4xl font-extrabold font-mono`.
   - Enlarge description text to `text-xs sm:text-[13px]`.
   - Enforce uniform card min-height to prevent jagged grid rows.
5. `resources/js/components/ui/data-table.tsx`
   - Increase table header font from `text-[11px]` to `text-xs font-semibold uppercase tracking-wider`.
   - Increase table body text from `text-xs` to `text-sm text-foreground`.
   - Increase pagination text and chevron icons (`h-4.5 w-4.5`).
6. `resources/js/components/ui/squircle-button.tsx`
   - Increase `sm` button font to `text-xs sm:text-sm font-semibold` with `h-4 w-4` icon.
   - Increase `md` button font to `text-sm font-semibold` with `h-4.5 w-4.5` icon.
   - Improve touch targets and active scale states.
7. `resources/js/components/ui/status-badge.tsx`
   - Standardize badge font to `text-xs font-bold tracking-wider`.
   - Ensure high contrast in both dark and light themes.
8. `resources/js/components/ui/glass-card.tsx`
   - Optimize responsive padding (`p-4 sm:p-6`).
   - Ensure light mode border contrast (`border-border/80`).

### Group 3: Core Dashboard & Overview Pages (3 Files)
9. `resources/js/pages/super-admin/dashboard.tsx`
   - Refactor primary KPI grid to `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4`.
   - Enlarge secondary KPI cards to `text-xl sm:text-2xl font-bold font-mono`.
   - Fix monthly revenue trend chart columns for mobile (`grid-cols-3 sm:grid-cols-6`).
   - Increase typography and icon sizes across recent activities, plans, and pending queue widgets.
10. `resources/js/pages/super-admin/analytics.tsx`
    - Standardize page header, increase chart card padding, align date filters.
11. `resources/js/pages/super-admin/activities.tsx`
    - Standardize audit event list typography, timestamp formatting, and responsive wrapping.

### Group 4: Business Management & Facility Pages (7 Files)
12. `resources/js/pages/super-admin/gyms.tsx`
    - Wrap in `SuperAdminLayout` to restore sidebar and top nav while satisfying test assertions.
13. `resources/js/pages/super-admin/gyms/index.tsx`
    - Standardize page header, search input (`text-sm`, `h-4.5 w-4.5` icon), table cells (`text-sm`).
14. `resources/js/pages/super-admin/gyms/pending.tsx`
    - Enlarge owner contact icons to `h-4 w-4`, typography to `text-sm`, action buttons to `text-sm`.
15. `resources/js/pages/super-admin/gyms/owners.tsx`
    - Add standardized Page Header; convert table cells to `text-sm`.
16. `resources/js/pages/super-admin/gyms/administrators.tsx`
    - Add standardized Page Header; convert table cells to `text-sm`.
17. `resources/js/pages/super-admin/gyms/show.tsx`
    - Increase tab text to `text-sm font-semibold` with `h-4 w-4` icons. Enlarge page title to `text-2xl sm:text-3xl`.
18. `resources/js/pages/super-admin/staff/index.tsx`
    - Add standardized Page Header; fix `staffProfile` relationship reference; convert table to `text-sm`.

### Group 5: Members & Packages Pages (3 Files)
19. `resources/js/pages/super-admin/members/index.tsx`
    - Add standardized Page Header; replace `zinc-900` with semantic tokens; convert table cells to `text-sm`.
20. `resources/js/pages/super-admin/members/memberships.tsx`
    - Add standardized Page Header; replace `zinc-900` with semantic tokens; convert table cells to `text-sm`.
21. `resources/js/pages/super-admin/packages/index.tsx`
    - Add standardized Page Header; replace `zinc-900` with semantic tokens; convert table cells to `text-sm`.

### Group 6: SaaS Management Pages (4 Files)
22. `resources/js/pages/super-admin/saas/dashboard.tsx`
    - Fix 4-column KPI grid to `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`; upgrade typography.
23. `resources/js/pages/super-admin/saas/plans.tsx`
    - Add standardized Page Header; increase plan card typography; improve modal form inputs.
24. `resources/js/pages/super-admin/saas/subscriptions.tsx`
    - Standardize table cells to `text-sm`; refine contract drawer typography.
25. `resources/js/pages/super-admin/saas/entitlements.tsx`
    - Improve matrix grid contrast and responsive horizontal scrolling on tablets.

### Group 7: Finance Management Pages (6 Files)
26. `resources/js/pages/super-admin/finance/dashboard.tsx`
    - Fix 4-column KPI grid to `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`; prevent large currency wrapping.
27. `resources/js/pages/super-admin/finance/payments.tsx`
    - Standardize table to `text-sm`; enlarge payment reference fonts.
28. `resources/js/pages/super-admin/finance/invoices.tsx`
    - Standardize table to `text-sm`; increase PDF receipt action button icon.
29. `resources/js/pages/super-admin/finance/overdue.tsx`
    - Standardize table to `text-sm`; enhance delinquency alert badges.
30. `resources/js/pages/super-admin/finance/refunds.tsx`
    - Standardize table to `text-sm`; improve approval/rejection button sizing.
31. `resources/js/pages/super-admin/finance/reports.tsx`
    - Standardize financial KPI cards and date filter inputs.

### Group 8: Central Data Management Pages (4 Files)
32. `resources/js/pages/super-admin/data/explorer.tsx`
    - Add standardized Page Header; replace `zinc-900`/`emerald-500` with semantic tokens and brand gold.
33. `resources/js/pages/super-admin/data/export.tsx`
    - Add standardized Page Header; replace `zinc-` classes with semantic tokens; upgrade export button icons.
34. `resources/js/pages/super-admin/data/archived.tsx`
    - Add standardized Page Header; replace `zinc-` classes; upgrade restore action buttons.
35. `resources/js/pages/super-admin/data/retention.tsx`
    - Add standardized Page Header; replace `zinc-` classes; clean retention schedule table.

### Group 9: Platform Management Pages (8 Files)
36. `resources/js/pages/super-admin/platform/exercises.tsx`
    - Add standardized Page Header; replace `zinc-` classes; upgrade exercise cards and filters.
37. `resources/js/pages/super-admin/platform/ai.tsx`
    - Add standardized Page Header; replace `zinc-` classes; refine toggle switches and model selection.
38. `resources/js/pages/super-admin/platform/feature-flags.tsx`
    - Add standardized Page Header; replace `zinc-` classes; refine toggle switches and descriptions.
39. `resources/js/pages/super-admin/platform/announcements.tsx`
    - Add standardized Page Header; replace `zinc-` classes; refine broadcast banner form.
40. `resources/js/pages/super-admin/platform/notifications.tsx`
    - Add standardized Page Header; replace `zinc-` classes; refine notification template editor.
41. `resources/js/pages/super-admin/platform/domains.tsx`
    - Add standardized Page Header; replace `zinc-` classes; clean DNS record tables.
42. `resources/js/pages/super-admin/platform/branding.tsx`
    - Add standardized Page Header; replace `zinc-` classes; clean color picker inputs.
43. `resources/js/pages/super-admin/platform/integrations.tsx`
    - Add standardized Page Header; replace `zinc-` classes; refine API credential cards.

### Group 10: Customer Operations Pages (5 Files)
44. `resources/js/pages/super-admin/customer/tickets.tsx`
    - Add standardized Page Header; replace `zinc-` classes; convert ticket table to `text-sm`.
45. `resources/js/pages/super-admin/customer/ticket-show.tsx`
    - Replace `zinc-` classes; enlarge message text to `text-sm`; refine reply form.
46. `resources/js/pages/super-admin/customer/communication.tsx`
    - Add standardized Page Header; fix `owner_name` query bug; replace `zinc-` classes.
47. `resources/js/pages/super-admin/customer/disputes.tsx`
    - Add standardized Page Header; replace `zinc-` classes; convert table to `text-sm`.
48. `resources/js/pages/super-admin/customer/analytics.tsx`
    - Add standardized Page Header; replace `zinc-` classes; standardize KPI metric cards.

### Group 11: Security & System Pages (8 Files)
49. `resources/js/pages/super-admin/security/administrators.tsx`
    - Add standardized Page Header; replace `zinc-` classes; convert admin table to `text-sm`.
50. `resources/js/pages/super-admin/security/roles.tsx`
    - Add standardized Page Header; replace `zinc-` classes; clean permission grid.
51. `resources/js/pages/super-admin/security/logins.tsx`
    - Add standardized Page Header; replace `zinc-` classes; convert login log table to `text-sm`.
52. `resources/js/pages/super-admin/security/monitoring.tsx`
    - Add standardized Page Header; replace `zinc-` classes; standardize server telemetry cards.
53. `resources/js/pages/super-admin/security/audit-logs.tsx`
    - Add standardized Page Header; replace `zinc-` classes; convert audit log table to `text-sm`.
54. `resources/js/pages/super-admin/security/backups.tsx`
    - Add standardized Page Header; replace `zinc-` classes; convert backup table to `text-sm`.
55. `resources/js/pages/super-admin/security/health.tsx`
    - Add standardized Page Header; replace `zinc-` classes; clean health ping badges.
56. `resources/js/pages/super-admin/security/settings.tsx`
    - Add standardized Page Header; replace `zinc-` classes; refine security policy inputs.

### Group 12: Backend Controllers (Safe Non-Destructive Bug Fixes - 2 Files)
57. `app/Http/Controllers/SuperAdmin/StaffController.php`
    - Remove invalid `with('staffProfile')` eager load; query staff columns directly from `User`.
58. `app/Http/Controllers/SuperAdmin/SupportTicketController.php`
    - Fix `Gym::select(...)` to load `owner` relation instead of querying non-existent column `owner_name`.

---

## 6. RECOMMENDED 5-PHASE REPAIR STRATEGY

### Phase 1: Shared Application Shell & Responsive Framework
- Update `SuperAdminLayout` with `mobileOpen` drawer state, backdrop overlay, and responsive content padding (`px-4 sm:px-6 lg:px-8 py-6`).
- Remove `max-w-[1600px] mx-auto` centering gutter; replace with fluid `w-full max-w-[1720px]`.
- Update `SuperAdminSidebar` with enlarged navigation text (14px), enlarged icons (20px), responsive off-canvas transitions, and mobile close button.
- Update `SuperAdminHeader` with larger icons (20px), clear breadcrumb hierarchy (13px), and mobile toggle trigger.
- Wrap `resources/js/pages/super-admin/gyms.tsx` inside `SuperAdminLayout` so the sidebar never vanishes.

### Phase 2: Core Shared UI Components & Typography System
- Upgrade `KpiWidget` with 22px icons in 40px squircle boxes, 32–36px metric values, and uniform min-height.
- Upgrade `DataTable` with 12–13px uppercase headings, 14px body rows, and 18px chevron icons.
- Upgrade `SquircleButton` with standard 14px text and 18px action icons.
- Upgrade `StatusBadge` and `GlassCard` for crisp light/dark mode contrast.
- Implement reusable `<SuperAdminPageHeader />` supporting squircle icon badges, 26–30px titles, 14px subtitles, and action button slots.

### Phase 3: Page-by-Page Typography, Header & Palette Repair
- Fix runtime backend bugs in `StaffController` and `SupportTicketController` to restore HTTP 200 on all 56 routes.
- Integrate standard page headers across all 30+ pages currently lacking an `<h1>`.
- Purge all static `zinc-900`, `zinc-800`, `zinc-700`, `zinc-400`, `zinc-100` classes across all 30 affected files; replace with dynamic semantic tokens (`bg-card`, `border-border`, `text-foreground`, `text-muted-foreground`).
- Upgrade all table cells, inputs, selects, and action icons to the approved typography and icon scale.

### Phase 4: Multi-Viewport Responsive Alignment & Theme Verification
- Test all 7 required viewports (2048×1280, 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024, 390×844).
- Ensure no horizontal overflow occurs at any breakpoint.
- Verify Dark Mode, Light Mode, and System Mode across all 56 routes to guarantee perfect contrast and readability.

### Phase 5: Verification & Quality Assurance
- Run `npx tsc --noEmit` to ensure 0 TypeScript errors.
- Run `npm run build` to verify clean Vite asset compilation.
- Run `php artisan test` to guarantee 100% test pass rate across all 189 tests and 1,010 assertions.
- Verify live browser rendering across key routes.
- Generate `SUPER_ADMIN_UI_REPAIR_REPORT.md`.

---

## 7. APPROVAL GATE

In accordance with Section 1 of the directive:
- **NO SOURCE FILES HAVE BEEN MODIFIED** during this audit.
- Existing Git changes and uncommitted work remain 100% preserved.
- Database schemas, migrations, authentication, permissions, and routes remain untouched.
- Awaiting user approval to proceed with **Phase 1 through Phase 5** implementation.
