# FitForge: Liquid Glass Design & UI Screenshots Hub

Welcome to the **Liquid Glass Design System** screenshot and inspiration repository for **FitForge Gym Management System**.

This folder is organized so you can easily store, review, and categorize visual inspiration, Figma prototypes, mobile captures, and live production screenshots for the new **Liquid Glass Display (Fluid Glassmorphism 3.0)** interface.

---

## 1. Visual Design Idea: Liquid Glass Display 3.0

The core design philosophy is modeled after **Apple Prismatic Liquid Glass**:

1. **Multi-Layered Refraction:**
   - Surfaces are not flat semi-transparent grey boxes; they are living optical glass slabs featuring `backdrop-filter: blur(28px) saturate(190%) brightness(105%)`.
   - Dynamic ambient light meshes (`.ambient-orb`) in the background bend and glow through the cards.

2. **Specular Bezel Edges (Light Refraction):**
   - Each card features a directional 1px 45-degree specular bezel highlight (`inset 0 1px 1px 0 rgba(255, 255, 255, 0.20)`).
   - Simulates physical machined glass with micro-polished borders.

3. **Continuous Apple Squircles (Superellipses):**
   - Eliminates standard harsh circular corners.
   - Smooth curvature ratios:
     - `10px` (`squircle-sm`): Badges, filter pills, micro-buttons
     - `14px` (`squircle-md`): Action buttons, form inputs
     - `18px` (`squircle-lg`): Standard glass cards, tables, modal dialogs
     - `28px` (`squircle-xl`): Digital member pass, hero banners

4. **Tactile Kinetic Springs:**
   - Interactive elements depress smoothly on press (`transform: scale(0.985) translateY(1px)`) using an Apple iOS spring bezier (`cubic-bezier(0.16, 1, 0.3, 1)`).

5. **High-Contrast Athletic Typography:**
   - Crisp monospace numerals for metrics, counters, and financial amounts (`.type-metric`).
   - Bold uppercase tracking for category kickers (`.type-kicker`).
   - Deep readable contrast conforming to WCAG 2.2 AA.

---

## 2. Directory Structure & Screenshot Placement Guide

Place your screenshots, screen recordings, wireframes, or inspiration images into their respective subfolders:

```text
design-screenshots/
├── 01-public-homepage-and-pricing/
│   ├── Purpose: Public landing page, hero section, pricing tier cards, navigation bar
│   └── Suggested captures: hero_desktop.png, pricing_tier_cards.png, mobile_navbar.png
│
├── 02-dual-authentication-and-onboarding/
│   ├── Purpose: Member vs Staff tabbed login, registration forms, role indicator badges
│   └── Suggested captures: login_dual_portal.png, role_detected_badge.png, registration_form.png
│
├── 03-athlete-studio-and-digital-pass/
│   ├── Purpose: Digital QR pass, Apple Wallet style card, days remaining pills, streak counters
│   └── Suggested captures: digital_member_pass.png, qr_scanner_modal.png, streak_badge.png
│
├── 04-daily-workout-builder-and-catalog/
│   ├── Purpose: Push/Pull/Legs split cards, 430+ exercise catalog modal, rest timer, volume counter
│   └── Suggested captures: routine_builder_active.png, exercise_catalog_search.png, rest_timer.png
│
├── 05-reception-attendance-kiosk/
│   ├── Purpose: Fullscreen 1080p kiosk station, live QR scanner reticle, sound synthesizer alerts
│   └── Suggested captures: kiosk_camera_view.png, kiosk_pin_keypad.png, checkin_success_alert.png
│
├── 06-executive-owner-console-and-kpis/
│   ├── Purpose: Revenue trend charts, plan distribution donut, month-to-date collections widgets
│   └── Suggested captures: owner_overview_kpis.png, revenue_trend_chart.png, quick_actions_bar.png
│
├── 07-operations-manager-and-option-a-shield/
│   ├── Purpose: Option A security shield alert, desk-assigned tasks, attendance stream
│   └── Suggested captures: manager_shield_banner.png, desk_operations_view.png
│
├── 08-refund-cases-queue-and-audit/
│   ├── Purpose: Refund cases queue, status filter pills, approve/reject modals, audit history
│   └── Suggested captures: refund_queue_all.png, submit_refund_modal.png, reject_reason_dialog.png
│
├── 09-floor-attendance-and-occupancy/
│   ├── Purpose: Real-time gym floor occupancy gauge, check-in history stream, manual check-in
│   └── Suggested captures: live_floor_occupancy.png, attendance_table_log.png
│
└── 10-liquid-glass-components-and-squircles/
    ├── Purpose: UI kit elements, squircle buttons, glass input fields, status pill badges, modal sheets
    └── Suggested captures: squircle_buttons_palette.png, glass_card_elevations.png, status_badges.png
```

---

## 3. Recommended Naming Convention

To keep files organized over time, use lowercase alphanumeric filenames with underscores or dashes:

- `01_hero_desktop_liquid_v1.png`
- `01_pricing_tier_cards_hover.png`
- `03_digital_member_pass_dark.png`
- `08_refund_cases_table_pending.png`
- `10_liquid_buttons_kit.png`

Supported formats: `.png` (recommended for lossless UI captures), `.jpg`, `.webp`, `.mp4` (for micro-interaction motion clips).

---

## 4. Live Application Shortcut Reference

To capture initial baseline screenshots from the running development server:

| Surface | Local URL | Primary Visual Elements |
| :--- | :--- | :--- |
| **Public Homepage** | `http://127.0.0.1:8080/` | Hero headline, pricing tiers, floating capsule nav |
| **Dual Login Portal** | `http://127.0.0.1:8080/login.php` | Tabbed member/staff switch, persona quick-fill bar |
| **Member Athlete Studio** | `http://127.0.0.1:8080/profile.php` | Digital pass, workout builder, biometrics & macros |
| **Reception Kiosk** | `http://127.0.0.1:8080/checkin.php` | Fullscreen dark station, QR camera, LED clock |
| **Admin Owner Console** | `http://127.0.0.1:8080/admin/index.php` | Executive KPI widgets, Chart.js trends, quick actions |
| **Refund Cases Queue** | `http://127.0.0.1:8080/admin/refunds.php` | Status filter pills, approve/reject buttons, ledger link |
| **Floor Attendance Log** | `http://127.0.0.1:8080/admin/attendance.php` | Live member occupancy, real-time check-in stream |
| **Staff & RBAC Matrix** | `http://127.0.0.1:8080/admin/staff.php` | 20-point permission matrix, role selector pills |

---

*Document created to support future UI/UX sprints, design handoffs, and visual design documentation.*
