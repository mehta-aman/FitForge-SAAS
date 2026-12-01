# FITFORGE ATHLETE WORKSPACE — UI GAP ANALYSIS
**Document Reference:** `docs/audits/MEMBER_UI_GAP_ANALYSIS.md`  
**Application:** FitForge Gym Management SaaS  
**Stage:** Stage 0 Read-Only Audit  
**Date:** November 30, 2026  

---

## 1. COMPONENT-BY-COMPONENT GAP ANALYSIS

| Component Concept | Current Implementation | Target Stage 1 Implementation | Identified Gap | Remediation Plan |
| :--- | :--- | :--- | :--- | :--- |
| **Athlete Layout** | Generic `PortalLayout` with `MemberNavBar` embedded inside page | Dedicated `AthleteLayout` | Missing fixed floating rails, safe-area offsets, and dedicated athlete chrome | Create `resources/js/layouts/athlete-layout.tsx` with adaptive desktop rail, tablet floating bar, and mobile capsule |
| **Floating Navigation (Desktop)** | Sticky horizontal top navbar with 8 text tabs | Fixed floating vertical rail (`>= 1024px`) with F monogram, icon + label / compact mode | Desktop view wastes vertical space and crowds tabs | Implement `AthleteNavigationRail` inside `AthleteLayout` with left offset padding |
| **Floating Navigation (Tablet)** | Sticky top navbar (often wraps or scrolls) | Fixed floating horizontal pill (`768px – 1023px`) | Overcrowded horizontal buttons on 768px viewports | Implement floating top pill with 5 core destinations |
| **Floating Navigation (Mobile)** | Top navbar with hamburger drawer dropdown | Fixed floating bottom capsule (`< 768px`) with 5 destinations | Requires 2 taps to navigate; clumsy thumb ergonomics | Implement floating bottom capsule with safe-area insets (`env(safe-area-inset-bottom)`) and 44px touch targets |
| **AthleteCard** | Generic `GlassCard` with 8px–12px radius | Dedicated `AthleteCard` with continuous 24px radius (`rounded-[24px]`) | Admin-style sharp corners, lacks consumer luxury athletic feel | Create `AthleteCard` with `rounded-[24px]`, subtle reflective borders, and soft shadows |
| **AthleteButton & AthleteIconButton** | `SquircleButton` with 10px squircle radius | `AthleteButton` with capsule radius (`rounded-full`), `AthleteIconButton` circular | Buttons look administrative rather than athletic | Implement capsule `AthleteButton` (primary racing-red, secondary, glass) and circular `AthleteIconButton` |
| **AthleteGlassSurface** | Generic inline Tailwind classes (`bg-card/80 backdrop-blur`) | Centralized `AthleteGlassSurface` with browser fallback | Inconsistent blur, opacity, and no fallback for browsers without backdrop-filter | Create `AthleteGlassSurface` with translucent charcoal, ambient borders, and solid fallback |
| **AthletePageHeader** | Inline header div in each view | Standardized `AthletePageHeader` with title, status badge, gym pass status | Redundant header boilerplate and inconsistent padding | Implement `AthletePageHeader` supporting title, badge, pass quick-look, and actions |
| **AthletePill** | `StatusBadge` or raw `span` | Reusable `AthletePill` with semantic status colors and capsule geometry | Inconsistent pill heights and text sizes across views | Implement `AthletePill` supporting gold, red, emerald, and neutral variants |
| **AthleteSectionHeader** | Custom `h3` tags with icons | Standardized `AthleteSectionHeader` | Inconsistent typographic weights, margins, and icon sizes | Implement reusable `AthleteSectionHeader` |

---

## 2. RADIUS SPECIFICATION COMPLIANCE

FitForge Stage 1 establishes continuous, Apple-inspired geometric radii:

- **Cards:** `24px` (`rounded-[24px]`) — Fluid, modern aesthetic that frames athletic telemetry.
- **Floating Navigation:** `32px` (`rounded-[32px]`) or full capsule (`rounded-full`) — Floating dock feel.
- **Buttons:** `999px` (`rounded-full`) — High-energy athletic capsule controls.
- **Icon Buttons:** `999px` (`rounded-full` / circular).
- **Dialogs & Sheets:** `28px` (`rounded-[28px]`).
- **Inputs & Selects:** `16px` (`rounded-[16px]`).

---

## 3. RESPONSIVE BREAKPOINT & CONTENT COLLISION ANALYSIS

| Viewport Category | Width Range | Navigation Form Factor | Content Clearances & Collision Safeguards |
| :--- | :--- | :--- | :--- |
| **Mobile Portrait** | `< 640px` | Fixed bottom floating capsule (`fixed bottom-4 left-4 right-4 z-50`) | Bottom scroll clearance required: `pb-28` to prevent content being obscured by the capsule. `env(safe-area-inset-bottom)` applied. |
| **Mobile Landscape** | `640px – 767px` | Compact bottom floating capsule | Compact height (`h-14`), reduced padding. |
| **Tablet Portrait & Landscape** | `768px – 1023px` | Floating top/bottom horizontal dock | Content top padding `pt-20` or bottom clearance `pb-24`. |
| **Desktop** | `1024px – 1279px` | Fixed floating vertical rail on the left (`fixed left-4 top-4 bottom-4 w-20 lg:w-64 z-50`) | Main content offset: `pl-24 lg:pl-72` ensuring zero overlap with the rail. |
| **Wide Desktop** | `>= 1280px` | Expanded vertical rail + max-width content container (`max-w-[1400px]`) | Balanced side margins, centered viewport. |

---

## 4. LIQUID GLASS & THEME SPECIFICATIONS

### Dark Mode (Primary Athletic Aesthetic)
- **Background:** `#080808` (Carbon Black)
- **Glass Surfaces:** `rgba(21, 21, 21, 0.75)` (Translucent Graphite) with `backdrop-blur-xl` and `border border-white/8`
- **Elevated Highlights:** `rgba(255, 255, 255, 0.04)` top inner highlight
- **Accents:** `#F01824` (Racing Red) with soft glow `shadow-[0_0_20px_rgba(240,24,36,0.25)]`
- **Typography:** `#FFFFFF` (Headings) and `#929292` (Muted labels)

### Light Mode (Crisp Daytime Athletic Aesthetic)
- **Background:** `#F2F2F2` (Soft Neutral)
- **Glass Surfaces:** `rgba(255, 255, 255, 0.85)` with `backdrop-blur-xl` and `border border-black/6`
- **Elevated Highlights:** `rgba(255, 255, 255, 0.95)` inner highlight
- **Accents:** `#F01824` (Racing Red)
- **Typography:** `#151515` (Graphite text) and `#737373` (Muted labels)

### Non-Backdrop-Filter Fallback
- For browsers or systems where `backdrop-filter` is unsupported or disabled (e.g. accessibility settings), fallback gracefully to `bg-[#151515]` (dark) and `bg-[#FFFFFF]` (light) via `@supports not (backdrop-filter: blur(1px))` utility classes.
