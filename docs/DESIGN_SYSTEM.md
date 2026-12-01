# FitForge: Design System Specification (Design System 2.0)

**Document Reference:** `docs/DESIGN_SYSTEM.md`  
**Classification:** Athletic SaaS Design Tokens, Squircles & Universal CSS Architecture  
**Author:** Lead UI/UX Engineer & Frontend Architect  
**Status:** Approved Master Universal CSS Specification  
**Single Source of Truth:** `resources/css/app.css`

---

## 1. Aesthetic Direction: Premium Athletic Glassmorphism

FitForge employs an Apple-inspired **iOS Glassmorphism Design System** calibrated specifically for high-performance SaaS applications:
- **Clean & Athletic:** Grounded in deep Obsidian and crisp Zinc surfaces with energetic Gold (`#F59E0B`) and Cyan (`#38BDF8`) accents.
- **Controlled Frosted Glass:** Tasteful `20px` backdrop blur (`backdrop-filter: blur(20px) saturate(180%)`) with subtle specular highlights on top borders (`inset 0 1px 0 var(--surface-glass-highlight)`).
- **Zero Visual Noise:** Avoids oversaturated gradients or distracting neon glows in accordance with Phase 2 constraints.
- **Continuous Squircles:** Employs Apple-standard continuous corner curvature:
  - Small Elements (Badges, Small Buttons): `10px` (`squircle-sm`)
  - Medium Components (Buttons, Input Fields): `14px` (`squircle-md`)
  - Standard Cards (KPIs, Tables, Modals): `18px` (`squircle-lg`)
  - Prominent Cards (Hero Banners, Routine Passes): `28px` (`squircle-xl`)
  - Circular Badges: `9999px` (`squircle-full`)

---

## 2. Centralized Universal CSS Architecture (`app.css`)

All design tokens, squircles, color variables, status indicators, and glassmorphic classes are consolidated in **`resources/css/app.css`**. Any global change to color, curvature, elevation, or blur in that single file automatically cascades throughout the entire application.

### 2.1 Tailwind CSS v4 `@theme` Token Registry
```css
@theme {
    /* Continuous Squircle Radii */
    --radius-squircle-sm: 10px;
    --radius-squircle-md: 14px;
    --radius-squircle-lg: 18px;
    --radius-squircle-xl: 28px;
    --radius-squircle-full: 9999px;

    /* Athletic Colors */
    --color-brand-gold: var(--brand-gold);
    --color-brand-gold-hover: var(--brand-gold-hover);
    --color-brand-gold-muted: var(--brand-gold-muted);

    --color-brand-cyan: var(--brand-cyan);
    --color-brand-cyan-hover: var(--brand-cyan-hover);
    --color-brand-cyan-muted: var(--brand-cyan-muted);

    /* Scoped Multi-Tenant Accent (Defaults to Brand Gold) */
    --color-tenant-primary: var(--tenant-primary);
    --color-tenant-primary-hover: var(--tenant-primary-hover);
    --color-tenant-primary-muted: var(--tenant-primary-muted);

    /* Universal Glassmorphism Surfaces */
    --color-surface-glass: var(--surface-glass);
    --color-surface-glass-border: var(--surface-glass-border);
    --color-surface-glass-highlight: var(--surface-glass-highlight);

    /* Semantic Status Tokens */
    --color-status-active: var(--status-active);
    --color-status-active-bg: var(--status-active-bg);
    --color-status-active-border: var(--status-active-border);
    --color-status-scheduled: var(--status-scheduled);
    --color-status-scheduled-bg: var(--status-scheduled-bg);
    --color-status-scheduled-border: var(--status-scheduled-border);
    --color-status-frozen: var(--status-frozen);
    --color-status-frozen-bg: var(--status-frozen-bg);
    --color-status-frozen-border: var(--status-frozen-border);
    --color-status-expired: var(--status-expired);
    --color-status-expired-bg: var(--status-expired-bg);
    --color-status-expired-border: var(--status-expired-border);
    --color-status-pending: var(--status-pending);
    --color-status-pending-bg: var(--status-pending-bg);
    --color-status-pending-border: var(--status-pending-border);
    --color-status-approved: var(--status-approved);
    --color-status-approved-bg: var(--status-approved-bg);
    --color-status-approved-border: var(--status-approved-border);
    --color-status-rejected: var(--status-rejected);
    --color-status-rejected-bg: var(--status-rejected-bg);
    --color-status-rejected-border: var(--status-rejected-border);
    --color-status-paid: var(--status-paid);
    --color-status-paid-bg: var(--status-paid-bg);
    --color-status-paid-border: var(--status-paid-border);
    --color-status-unpaid: var(--status-unpaid);
    --color-status-unpaid-bg: var(--status-unpaid-bg);
    --color-status-unpaid-border: var(--status-unpaid-border);
    --color-status-partial: var(--status-partial);
    --color-status-partial-bg: var(--status-partial-bg);
    --color-status-partial-border: var(--status-partial-border);
    --color-status-refunded: var(--status-refunded);
    --color-status-refunded-bg: var(--status-refunded-bg);
    --color-status-refunded-border: var(--status-refunded-border);
}
```

### 2.2 Scoped Multi-Tenant Accent Theming
Gym owners can customize their facility brand color without leaking styles across tenants or requiring custom CSS compilation. Wrap any container in `.tenant-scope`:
```tsx
<div className="tenant-scope" style={{ '--tenant-primary': gym.brand_color }}>
    <SquircleButton variant="tenant">Book Session</SquircleButton>
</div>
```

### 2.3 WCAG 2.2 Reduced-Motion Compliance
Animations and smooth transitions are automatically subdued when users configure their operating system for reduced motion (`@media (prefers-reduced-motion: reduce)`).

### 2.4 Universal Athletic Typography Hierarchy (Single Source of Truth)
Defined under `@layer components` in `resources/css/app.css` matching the SaaS feature/marketing page aesthetic:
- **`.type-hero`**: Fluid clamp hero headline (`clamp(2.25rem, 5vw, 3.75rem)`), `font-black`, `tracking-tight`, `leading-[1.08]`.
- **`.type-h1`**: Workspace and primary page title (`clamp(1.5rem, 3vw, 1.875rem)`), `font-mono`, `font-black`, `tracking-tight`.
- **`.type-h2`**: Section and engine title (`clamp(1.5rem, 4vw, 2.25rem)`), `font-black`, `tracking-tight`.
- **`.type-h3`**: Card and widget heading (`1.125rem`), `font-bold`, `tracking-tight`.
- **`.type-h4`**: Sub-heading and navbar title (`1rem`), `font-bold`, `tracking-tight`.
- **`.type-eyebrow`**: Overline badge indicator (`0.75rem`), `font-bold`, `uppercase`, `tracking-widest`, `text-brand-gold`.
- **`.type-kicker`**: Category label and table header (`0.625rem`), `font-bold`, `uppercase`, `tracking-wider`, `text-muted-foreground`.
- **`.type-metric`**: High-impact technical numbers and KPIs, `font-mono`, `font-black`, `tracking-tight`.
- **`.type-lead`**: Primary paragraph description (`clamp(1rem, 1.5vw, 1.125rem)`), `leading-relaxed`.
- **`.type-body`**: Standard reading body text (`0.875rem`), `leading-normal`.
- **`.type-caption`**: Subtext and timestamps (`0.6875rem`), `text-muted-foreground`.
- **`.type-pill`**: Compact uppercase badge tags (`0.6875rem`), `font-bold`, `uppercase`, `tracking-wider`.
- **`.badge-athletic` / `.badge-athletic-gold` / `.badge-athletic-cyan`**: Pill containers with subtle athletic borders, soft brand background, and icon spacing.

---

## 3. Reusable Component Catalog

| Component | Path | Key Capabilities |
| :--- | :--- | :--- |
| **`GlassCard`** | `resources/js/components/ui/glass-card.tsx` | Frosted glass backdrop, top lightbar specular highlight, squircle curvature (`sm: 10px`, `md: 14px`, `lg: 18px`, `xl: 28px`), interactive scale depression. |
| **`KpiWidget`** | `resources/js/components/ui/kpi-widget.tsx` | Metric value counter, athletic icon container, trend percentage badge (+/-), subtitle description, multi-accent support (`gold`, `cyan`, `tenant`, `rose`, `emerald`). |
| **`SquircleButton`** | `resources/js/components/ui/squircle-button.tsx` | Micro-spring click animation, 9 variants (`gold`, `cyan`, `tenant`, `primary`, `secondary`, `glass`, `outline`, `ghost`, `danger`), loading spinner, explicit `aria-label` support for icon buttons. |
| **`StatusBadge`** | `resources/js/components/ui/status-badge.tsx` | Pulsing status dot, 11 pass/member lifecycle states (`active`, `frozen`, `scheduled`, `expired`, `pending`, `paid`, `unpaid`, `partial`, `refunded`, etc.). |
| **`DataTable`** | `resources/js/components/ui/data-table.tsx` | Responsive horizontal scroll, loading skeleton state, empty message fallback, integrated pagination controls with accessible labels. |
| **`ModalSheet`** | `resources/js/components/ui/modal-sheet.tsx` | Sliding drawer panel (bottom drawer on mobile, right panel on desktop) with backdrop blur and accessible Radix Dialog integration. |
| **`EmptyState`** | `resources/js/components/ui/empty-state.tsx` | Dashed glass placeholder with athletic icon, description, and primary call-to-action button. |
| **`ThemeToggle`** | `resources/js/components/ui/theme-toggle.tsx` | Synchronized dark/light/system switcher with cross-tab persistence via storage event listeners. |
| **`PortalLayout`** | `resources/js/layouts/portal-layout.tsx` | Context-aware master layout with built-in `.tenant-scope` container and smooth page transitions. |
| **`Animated`** | `resources/js/components/ui/animated.tsx` | `PageTransition`, `ScrollReveal`, `StaggerContainer` with automatic `useReducedMotion()` fallback. |

---

## 4. Theme Switching & Cross-Tab Architecture

Theme switching is powered by `useAppearance` (`resources/js/hooks/use-appearance.tsx`) and server-side cookie injection:
1. **Initial Visit:** Respects the client OS system preference (`window.matchMedia('(prefers-color-scheme: dark)')`).
2. **User Mutation:** User selects `light`, `dark`, or `system`. Choice is immediately saved to `document.cookie` (`appearance=...;max-age=31536000;SameSite=Lax`) and `localStorage`.
3. **Cross-Tab Synchronization:** A dedicated `storage` event listener captures theme changes across browser tabs in real-time without requiring a page reload.
4. **Anti-Flicker Guarantee:** The server reads the `appearance` cookie during initial HTML rendering and injects `<html class="dark">` into the head before CSS executes, eliminating flash of unstyled content (FOUC).
