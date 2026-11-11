# FITFORGE PRODUCT DISCOVERY
# 07. UI Design System Specification & Token Guide

- **Document ID:** `FITFORGE-DISC-007`
- **Classification:** Athletic SaaS Design System & Visual Specification
- **Discovery Date:** 2026-11-11
- **Source Authority:** Extracted from `resources/css/app.css`, `docs/DESIGN_SYSTEM.md`, and `resources/js/components/ui/`.
- **Implementation Status:** Foundation Built & Active (Tested in Phase 2)

---

## 1. Aesthetic Philosophy: Apple iOS Athletic Glassmorphism

FitForge utilizes a bespoke design system combining the refined clarity of **Apple iOS Glassmorphism** with high-energy **Athletic Performance SaaS styling**:
1. **Obsidian & Zinc Contrast:** Grounded in rich, deep Obsidian dark surfaces and crisp Zinc light surfaces, preventing muddy mid-tone grays.
2. **Controlled Optical Blur:** High-performance blur layers (`backdrop-filter: blur(20px) saturate(180%)`) that maintain 60fps rendering without degrading client responsiveness.
3. **Specular Highlights:** Apple-standard top-edge lightbars (`inset 0 1px 0 var(--surface-glass-highlight)`) providing natural depth without loud, artificial border strokes.
4. **Continuous Squircles:** Continuous super-ellipse corner curvature (12px, 18px, 28px) applied across touch targets, cards, and modal sheets.
5. **Color Discipline:** Restrained, functional color application featuring **Championship Gold (`#F59E0B`)** for executive financial metrics and **Performance Cyan (`#38BDF8`)** for biometric and operational feeds.

---

## 2. Centralized CSS Tokens & Palette

### 2.1 Dark Mode Design Tokens (Default Athletic Mode)
```css
.dark {
    /* Brand Accent Colors */
    --brand-gold: #F59E0B;
    --brand-gold-muted: rgba(245, 158, 11, 0.15);
    --brand-cyan: #38BDF8;
    --brand-cyan-muted: rgba(56, 189, 248, 0.15);

    /* Glass Surfaces */
    --surface-glass: rgba(18, 18, 22, 0.78);
    --surface-glass-border: rgba(255, 255, 255, 0.08);
    --surface-glass-highlight: rgba(255, 255, 255, 0.04);

    /* Squircle Radii */
    --squircle-lg: 28px;
    --squircle-md: 18px;
    --squircle-sm: 12px;
}
```

### 2.2 Light Mode Design Tokens (Daylight Facility Mode)
```css
:root {
    /* Brand Accent Colors */
    --brand-gold: #D99518;
    --brand-gold-muted: rgba(217, 149, 24, 0.15);
    --brand-cyan: #0284C7;
    --brand-cyan-muted: rgba(2, 132, 199, 0.15);

    /* Glass Surfaces */
    --surface-glass: rgba(255, 255, 255, 0.85);
    --surface-glass-border: rgba(0, 0, 0, 0.08);
    --surface-glass-highlight: rgba(255, 255, 255, 0.8);

    /* Squircle Radii */
    --squircle-lg: 28px;
    --squircle-md: 18px;
    --squircle-sm: 12px;
}
```

---

## 3. Typography & Spacing Scale

### 3.1 Font Stack
- **Primary Body & Display:** `'Instrument Sans', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Plus Jakarta Sans', sans-serif`
- **Data & Numeric Counters:** `'JetBrains Mono', 'SF Mono', monospace` (applied to KPI values, member codes, transaction amounts, and check-in times).

### 3.2 Corner Radii (Squircle Scale)
| Token | Pixel Value | Application Scope |
| :--- | :---: | :--- |
| `--squircle-sm` | `12px` | Touch buttons, status badges, chip filters, dropdown items. |
| `--squircle-md` | `18px` | KPI widgets, data tables, modal drawers, routine exercise rows. |
| `--squircle-lg` | `28px` | Prominent glass cards, hero banners, digital membership passes. |

---

## 4. Reusable Component Inventory

### 4.1 `GlassCard` (`resources/js/components/ui/glass-card.tsx`)
- **Capabilities:** Frosted glass surface, top specular highlight, dynamic hover elevations.
- **Props:** `radius ('sm' | 'md' | 'lg')`, `glow ('gold' | 'cyan' | 'none')`, `hoverEffect (boolean)`.

### 4.2 `KpiWidget` (`resources/js/components/ui/kpi-widget.tsx`)
- **Capabilities:** Real-time metric counter, athletic icon container, trend badge (+14.2% in green or -3.1% in red), subtitle description.
- **Props:** `title`, `value`, `icon (LucideIcon)`, `accent ('gold' | 'cyan' | 'neutral')`, `trend { value, isPositive }`, `description`.

### 4.3 `SquircleButton` (`resources/js/components/ui/squircle-button.tsx`)
- **Capabilities:** Micro-spring physical click animation (`scale: 0.98`), loading spinner state, accessible focus ring.
- **Variants:** `gold`, `cyan`, `primary`, `secondary`, `glass`, `outline`, `ghost`, `danger`.

### 4.4 `StatusBadge` (`resources/js/components/ui/status-badge.tsx`)
- **Capabilities:** Pulsing status dot with specialized color-coded pill styling.
- **Supported Pass & Record States (11):**
  - `active` (Pulsing Emerald)
  - `scheduled` (Calm Sky Blue)
  - `frozen` (Cyan Ice)
  - `expired` (Muted Zinc)
  - `pending` (Amber Warning)
  - `approved` (Green Check)
  - `rejected` (Rose Destructive)
  - `paid` (Emerald Ledger)
  - `unpaid` (Red Overdue)
  - `partial` (Orange Receivable)
  - `refunded` (Violet Reversal)

### 4.5 `DataTable` (`resources/js/components/ui/data-table.tsx`)
- **Capabilities:** Responsive horizontal overflow scroll, skeleton loading rows, empty state fallback, and pagination controls.

### 4.6 `ModalSheet` (`resources/js/components/ui/modal-sheet.tsx`)
- **Capabilities:** Apple-style drawer: slides up as a bottom sheet on mobile devices (`max-h-[85vh]`), slides in as a right side panel on desktop (`w-[480px]`). Backdrop blur overlay.

### 4.7 `ThemeToggle` (`resources/js/components/ui/theme-toggle.tsx`)
- **Capabilities:** Instant toggle between Light, Dark, and System modes. Persists preference to `document.cookie` (`appearance=...`) and `localStorage`. Eliminates SSR flash of unstyled content (FOUC).

### 4.8 `PortalLayout` (`resources/js/layouts/portal-layout.tsx`)
- **Capabilities:** Top frosted glass navigation bar with gym identity, active role pill, role-specific nav links, user profile menu, and mobile hamburger drawer. On mobile devices for members, provides a persistent thumb-friendly bottom navigation bar.
