# FITFORGE PRODUCT DISCOVERY
# 06. Portal and Screen Catalog

- **Document ID:** `FITFORGE-DISC-006`
- **Classification:** Exhaustive Screen-Level Architecture & User Journey Specification
- **Discovery Date:** 2026-11-11
- **Source Authority:** Extracted from `resources/js/layouts/portal-layout.tsx`, `resources/js/pages/design-system.tsx`, `docs/DESIGN_SYSTEM.md`, and Codebase A & B references.

---

## 1. Multi-Portal Architectural Matrix

FitForge provides six dedicated portals with strictly isolated navigation trees and security boundaries:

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

---

## 2. Portal 1: Platform Super Admin (`/super-admin`)

### Screen 1.1: Platform Overview Dashboard
- **Route:** `GET /super-admin`
- **Primary Layout:** `PortalLayout (role="super_admin")`
- **Key Visual Components:**
  - 4 Executive KPI Widgets: Total Active Gym Tenants, Monthly Recurring Revenue (MRR), Total SaaS Member Accounts, System Health / Error Rate.
  - Interactive SaaS Growth Trend Chart (ApexCharts / Chart.js).
  - Recent Tenant Signups Table (`DataTable.tsx`).
- **Data Requirements:** Cross-tenant platform metrics, aggregate subscription totals.
- **Role & Access:** Restricted strictly to `platform_super_admin` (`team_id = null`).

### Screen 1.2: Gym Tenant Management Directory
- **Route:** `GET /super-admin/gyms`
- **Key Visual Components:**
  - Searchable tenant directory with status badges (`active`, `pending`, `suspended`).
  - Action Buttons: "Provision New Gym", "Suspend Tenant", "Inspect Tenant (Audited)".
  - Tenant Detail Modal: Displays gym slug, owner details, database row count, domain mapping.
- **Business Rules:** Suspending a gym immediately locks out all subdomains with HTTP 403. Tenant inspection generates non-repudiable audit log: `platform_super_admin.tenant_inspection`.

### Screen 1.3: B2B SaaS Subscriptions & Billing
- **Route:** `GET /super-admin/billing`
- **Key Visual Components:**
  - SaaS Subscription Tiers (Starter Studio, Pro Club, Franchise Enterprise).
  - Webhook Transaction Logs (Razorpay / Stripe automated events).
  - Dunning / Failed Renewal Queue.

---

## 3. Portal 2: Gym Owner Portal (`/admin`) — High Priority Specification

Derived directly from `docs/DESIGN_SYSTEM.md`, `resources/js/layouts/portal-layout.tsx`, and `resources/js/pages/design-system.tsx`.

### Screen 2.1: Executive Control Center Dashboard
- **Route:** `GET /admin/dashboard`
- **Primary Layout:** `PortalLayout (role="owner")`
- **Exact Visual Specification (from Design System):**
  - **Header Banner:** Gym Name with `Building2` icon, Active Role pill (`GYM OWNER`), theme switcher (`ThemeToggle`), and notification bell.
  - **Top KPI Grid (4 High-Performance Glass Widgets):**
    1. *Active Members:* Value `342`, Gold accent, Trend `+14.2%`, Subtitle "Active monthly passes".
    2. *Today Check-Ins:* Value `88`, Cyan accent, Trend `+8.1%`, Subtitle "Scanner & kiosk logs".
    3. *Monthly Revenue (Owner-Only):* Value `₹2,45,000`, Gold accent, Trend `+19.5%`, Subtitle "Owner-only ledger".
    4. *Active Routines:* Value `19`, Neutral accent, Subtitle "Custom workout splits".
  - **Middle Section (2-Column Grid):**
    - *Column 1 (28px Large Squircle GlassCard):* Real-Time Floor Activity & Check-In Stream (`DataTable.tsx` with live member avatars, check-in timestamps, and pass status dots).
    - *Column 2 (18px Medium Squircle GlassCard):* Quick Executive Shortcuts: "Add New Member", "Collect Payment", "Review Refund Queue", "Print QR Poster".
  - **Bottom Section:** Monthly Cash Flow & Dues Trend Chart.

### Screen 2.2: Member Management Hub
- **Route:** `GET /admin/members`
- **Key Visual Components:**
  - Search & Filter Bar: Name, mobile, email, member code, pass status (`active`, `frozen`, `expired`).
  - `DataTable.tsx` displaying Member, Package Plan, Pass Status (`StatusBadge`), Pass Expiry, and Actions.
  - Action Drawer (`ModalSheet.tsx`): Opens full member fitness and billing profile.
  - "Register Member" Modal: Multi-step registration wizard.

### Screen 2.3: Membership Plans & Categories
- **Route:** `GET /admin/memberships`
- **Key Visual Components:**
  - Tiered Package Cards (Basic, Premium, Elite) with squircle curvature and price badges.
  - Plan Editor Modal: Duration (1–12 months), pricing, initial minimum payment percentage, description, and status toggle.
  - Category Management Tab: Categorize plans into Strength, Cardio, CrossFit.

### Screen 2.4: Financial Platform & Revenue Ledgers (Owner-Only)
- **Route:** `GET /admin/finance/ledger`
- **Security Invariant:** Guarded by `can:financial.ledger`. Barred to non-owners.
- **Key Visual Components:**
  - Itemized Transaction Ledger: Date, Member Name, Booking ID, Payment Method (Cash, Card, UPI), Reference Number, Amount Collected, Collected By.
  - Outstanding Dues Table: Members with partial balances, due date, action button "Collect Installment".
  - Date-Range Export Bar: Start Date, End Date, Export CSV / PDF button.

### Screen 2.5: Refund Governance Hub
- **Route:** `GET /admin/finance/refunds`
- **Key Visual Components:**
  - Pending Refund Queue: Lists manager-submitted refund applications with requested amount, reason, and attached invoice.
  - "Approve & Disburse" Modal: Owner confirms payout method, adjusts refundable membership balance, and executes disbursal.
  - Refund Rejection Modal: Documents operational rationale; notifies member and manager.

### Screen 2.6: Attendance & Operations Hub
- **Route:** `GET /admin/attendance`
- **Key Visual Components:**
  - Live Floor Headcount Widget.
  - Chronological Check-In Stream with search by member code.
  - Action Button: "Generate Printable QR Poster" (opens vector print preview).
  - Action Button: "Launch Reception Kiosk" (opens `/kiosk` full-screen mode).

### Screen 2.7: Workforce & Staff RBAC Hub
- **Route:** `GET /admin/workforce`
- **Key Visual Components:**
  - Staff Directory: Managers, Coaches, Floor Staff with job titles and approval badges.
  - Applicant Queue Tab: Review pending staff applicants, inspect requested role, click "Approve" or "Reject".
  - Granular RBAC Editor (`/admin/workforce/rbac`): Interactive 28-permission toggle matrix per staff member. Enforces server-side rejection if owner attempts to assign any of the 11 owner-only financial permissions to non-owners.

### Screen 2.8: Lost & Found Management
- **Route:** `GET /admin/lost-found`
- **Key Visual Components:**
  - Gallery of reported lost and found items with thumbnail previews.
  - Status Badges: `reported`, `handed_to_desk`, `claimed`, `returned`, `disposed`.
  - Claim Verification Modal: Staff confirms claimant identity, enters collector notes, and stamps release.

### Screen 2.9: Gym Branding & Settings
- **Route:** `GET /admin/settings`
- **Key Visual Components:**
  - Gym Profile: Name, slug, custom domain, phone, address.
  - Branding Editor: Logo uploader, favicon uploader, brand gold / cyan color picker.
  - Financial Policies: Minimum initial payment threshold %, early renewal grace period days.

---

## 4. Portal 3: Gym Manager Portal (`/admin`)

- **Role:** `gym_manager`.
- **Primary Layout:** `PortalLayout (role="manager")`.
- **Option A Boundary:** Automatically strips financial KPI widgets, revenue ledgers, and general receipt access.

### Screen 3.1: Operational Dashboard
- **Route:** `GET /admin/dashboard`
- **Key Visual Components:**
  - Operational KPIs: Today Check-Ins, Active Members, Pending Staff Applicants, Live Floor Headcount.
  - Today Attendance Stream.
  - Quick Actions: "Register Member", "Manual Check-In", "Submit Refund Request", "Log Lost Item".

### Screen 3.2: Member Management & Freezes
- **Route:** `GET /admin/members`
- **Key Visual Components:**
  - Member search and profile view.
  - "Apply Membership Freeze" Modal: Select start date, end date, reason (Medical, Travel). Extends pass expiry.

### Screen 3.3: Assigned Refund Queue
- **Route:** `GET /admin/refunds`
- **Key Visual Components:**
  - "Submit Refund Request" Modal: Select member booking, enter proposed refund amount and reason.
  - Status List: Displays status of submitted requests (`pending`, `approved`, `rejected`) with owner review notes.

---

## 5. Portal 4: Coach / Trainer Portal (`/coach`)

- **Role:** `trainer`.
- **Primary Layout:** `PortalLayout (role="trainer")`.

### Screen 4.1: Coach Control Dashboard
- **Route:** `GET /coach`
- **Key Visual Components:**
  - 4 Coach KPIs: Assigned Clients (`24`), Active Routines (`18`), Today Sessions (`6`), Needs Attention (`2`).
  - Today Scheduled Client Sessions List.

### Screen 4.2: Client Directory
- **Route:** `GET /coach/clients`
- **Key Visual Components:**
  - Searchable list of assigned gym members.
  - Client Detail View: Health history, injury restrictions, attendance consistency streak, current routine.

### Screen 4.3: Workout Routine Builder
- **Route:** `GET /coach/workouts/builder`
- **Key Visual Components:**
  - Interactive Routine Builder: Day tabs (Monday–Sunday).
  - Exercise Selector: Search exercise catalog with muscle group chips.
  - Set / Rep / Weight / Rest Time Input Rows.
  - Action Button: "Assign to Client" or "Save as Gym Template".

### Screen 4.4: Client Biometric Progress Tracker
- **Route:** `GET /coach/clients/{id}/progress`
- **Key Visual Components:**
  - Biometric Input Form: Log weigh-in, body fat %, muscle mass, waist/chest measurements.
  - Chronological Biometric Trend Graph (ApexCharts).

---

## 6. Portal 5: Member Portal (`/portal`) — Mobile-First Athlete Experience

- **Role:** `member`.
- **Layout:** `PortalLayout (role="member")` with mobile-first bottom navigation bar:
  `[ Today ]` `[ Active Pass ]` `[ Workouts ]` `[ Biometrics ]` `[ Profile ]`.

### Screen 5.1: Today's Athlete Dashboard
- **Route:** `GET /portal`
- **Key Visual Components:**
  - Header Banner: Today's Date, Gym Name, Consistency Streak Counter (e.g. `🔥 14-Day Streak`).
  - Active Daily Split Card (e.g. "Chest & Triceps Hypertrophy" or "Active Recovery Day").
  - "Start Workout" CTA Button (`SquircleButton variant="gold"`).
  - Quick QR Scan Button: Launches in-app camera scanner.

### Screen 5.2: Digital Membership Pass & Attendance QR
- **Route:** `GET /portal/pass`
- **Key Visual Components:**
  - Apple Wallet style 28px Squircle Digital Pass:
    - Gym Logo & Member Photo.
    - Plan Name ("Elite Annual Pass") & Member Code (`FF-84920`).
    - Status Badge: Pulsing green dot with `Active Pass` (or `Frozen`, `Expired`).
    - Expiration Countdown: "142 Days Remaining".
    - Personal QR Code: Flashed at reception kiosk for instant check-in.

### Screen 5.3: Active Workout Execution Tracker
- **Route:** `GET /portal/workout/active`
- **Key Visual Components:**
  - Live Workout Header: Elapsed session timer counter.
  - Exercise Cards with Set Rows: Checkbox, Previous Weight/Reps, Current Weight (kg), Current Reps.
  - Interactive Rest Timer Modal: Counts down 60s/90s with sound chime upon completion.
  - "Finish Workout" Button: Displays total volume lifted summary modal.

### Screen 5.4: Biometrics & Habit Streaks
- **Route:** `GET /portal/biometrics`
- **Key Visual Components:**
  - "Log Today Weigh-In" Modal.
  - Biometric Trend Charts: Body Weight vs Target Goal, Body Fat % timeline.
  - Milestone Badges: "10-Day Streak", "100kg Bench Press", "Consistency Champion".

### Screen 5.5: My Invoices & Receipts
- **Route:** `GET /portal/receipts`
- **Key Visual Components:**
  - History of member's own booking receipts with payment dates, amounts, and payment methods.
  - Outstanding Dues Banner: If partial payment exists, displays remaining balance due.
  - Action Button: "Download Printable PDF".

### Screen 5.6: Lost & Found Gallery
- **Route:** `GET /portal/lost-found`
- **Key Visual Components:**
  - Photo Gallery of found items awaiting claim at front desk.
  - "Report Lost Item" Button: Opens modal to describe misplaced gear and location.

---

## 7. Portal 6: Public Gym Website & Reception Kiosk

- **Role:** Public visitor / Reception hardware.
- **Context:** Subdomain root (`{slug}.fitforge.com`).

### Screen 6.1: Public Gym Landing Page
- **Route:** `GET /`
- **Key Visual Components:**
  - Branded Hero Banner: Gym Name, Tagline, Dynamic Brand Accent Color.
  - Tiered Package Pricing Cards: Basic, Premium, Elite with monthly pricing and feature checkmarks.
  - Gym Facilities & Equipment Gallery.
  - Business Hours & Location Map.
  - CTAs: "Join Now" (links to `/register`) and "Member Login" (links to `/login`).

### Screen 6.2: Branded Member Registration Wizard
- **Route:** `GET /register`
- **Key Visual Components:**
  - Multi-Step Registration Form:
    - Step 1: Personal Credentials (Name, Email, Password).
    - Step 2: Fitness Biometrics (DOB, Gender, Height, Weight, Fitness Goals).
    - Step 3: Emergency Contact (Name, Phone).
    - Step 4: Package Selection (Selects active membership plan).

### Screen 6.3: Unified Dual Login
- **Route:** `GET /login`
- **Key Visual Components:**
  - Frosted glass login card with gym branding.
  - Accepts Email and Password. Auto-detects staff vs member and routes seamlessly.

### Screen 6.4: Full-Screen Reception Attendance Kiosk
- **Route:** `GET /kiosk`
- **Key Visual Components:**
  - High-contrast full-screen kiosk interface.
  - Two Check-In Modes:
    1. Scan Personal QR Code using kiosk webcam.
    2. Enter Member Code (`FF-XXXXX`) via touch-friendly numeric pad.
  - Audio Chime on Check-In with green success squircle badge displaying member name and remaining pass days.
