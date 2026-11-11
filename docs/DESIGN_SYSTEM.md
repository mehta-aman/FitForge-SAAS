# FitForge: Design System Specification

**Document Reference:** `docs/DESIGN_SYSTEM.md`  
**Classification:** Athletic SaaS Design Tokens & Component Guide  
**Author:** Lead UI/UX Engineer & Frontend Architect  
**Date:** November 11, 2026  
**Status:** Approved Phase 2 Deliverable  

---

## 1. Aesthetic Direction: Premium Athletic Glassmorphism

FitForge employs an Apple-inspired **iOS Glassmorphism Design System** calibrated specifically for high-performance SaaS applications:
- **Clean & Athletic:** Grounded in deep Obsidian and crisp Zinc surfaces with energetic Gold (`#F59E0B`) and Cyan (`#38BDF8`) accents.
- **Controlled Frosted Glass:** Tasteful `16px` to `20px` backdrop blur (`backdrop-filter: blur(20px) saturate(180%)`) with subtle specular highlights on top borders (`inset 0 1px 0 rgba(255, 255, 255, 0.08)`).
- **Zero Visual Noise:** Avoids oversaturated gradients or distracting neon glows in accordance with Phase 2 constraints.
- **Continuous Squircles:** Employs Apple-standard continuous corner curvature:
  - Small Elements (Badges, Buttons): `10px` to `12px`
  - Medium Components (KPIs, Tables, Modals): `14px` to `18px`
  - Prominent Cards (Hero Banners, Routine Passes): `28px`

---

## 2. Centralized CSS Variables & Design Tokens

### 2.1 Athletic Color Tokens
```css
/* Light Mode */
--brand-gold: #D99518;
--brand-gold-muted: rgba(217, 149, 24, 0.15);
--brand-cyan: #0284C7;
--brand-cyan-muted: rgba(2, 132, 199, 0.15);
--surface-glass: rgba(255, 255, 255, 0.85);
--surface-glass-border: rgba(0, 0, 0, 0.08);
--surface-glass-highlight: rgba(255, 255, 255, 0.8);

/* Dark Mode (.dark) */
--brand-gold: #F59E0B;
--brand-gold-muted: rgba(245, 158, 11, 0.15);
--brand-cyan: #38BDF8;
--brand-cyan-muted: rgba(56, 189, 248, 0.15);
--surface-glass: rgba(18, 18, 22, 0.78);
--surface-glass-border: rgba(255, 255, 255, 0.08);
--surface-glass-highlight: rgba(255, 255, 255, 0.04);
```

### 2.2 Squircles & Elevation
```css
--squircle-lg: 28px;
--squircle-md: 18px;
--squircle-sm: 12px;
```

---

## 3. Reusable Component Catalog

| Component | Path | Key Capabilities |
| :--- | :--- | :--- |
| **`GlassCard`** | `resources/js/components/ui/glass-card.tsx` | Frosted glass backdrop, top lightbar specular highlight, squircle curvature (`sm: 12px`, `md: 18px`, `lg: 28px`), interactive scale. |
| **`KpiWidget`** | `resources/js/components/ui/kpi-widget.tsx` | Metric value counter, athletic icon container, trend percentage badge (+/-), subtitle description. |
| **`SquircleButton`** | `resources/js/components/ui/squircle-button.tsx` | Micro-spring click animation, 8 variants (`gold`, `cyan`, `primary`, `secondary`, `glass`, `outline`, `ghost`, `danger`), loading spinner. |
| **`StatusBadge`** | `resources/js/components/ui/status-badge.tsx` | Pulsing status dot, 11 pass/member lifecycle states (`active`, `frozen`, `scheduled`, `expired`, `pending`, `paid`, etc.). |
| **`DataTable`** | `resources/js/components/ui/data-table.tsx` | Responsive horizontal scroll, loading skeleton state, empty message fallback, integrated pagination controls. |
| **`ModalSheet`** | `resources/js/components/ui/modal-sheet.tsx` | Sliding drawer panel (bottom drawer on mobile, right panel on desktop) with backdrop blur. |
| **`EmptyState`** | `resources/js/components/ui/empty-state.tsx` | Dashed glass placeholder with athletic icon, description, and primary call-to-action button. |
| **`ThemeToggle`** | `resources/js/components/ui/theme-toggle.tsx` | Synchronized dark/light/system switcher, persists to cookies & localStorage, prevents flicker. |
| **`PortalLayout`** | `resources/js/layouts/portal-layout.tsx` | Context-aware master layout adapting navigation by role, mobile-first bottom navigation bar for members. |

---

## 4. Theme Switching & Anti-Flicker Architecture

Theme switching is powered by `useAppearance` (`resources/js/hooks/use-appearance.tsx`) and server-side cookie injection:
1. **Initial Visit:** Respects the client OS system preference (`window.matchMedia('(prefers-color-scheme: dark)')`).
2. **User Mutation:** User selects `light`, `dark`, or `system`. Choice is immediately saved to `document.cookie` (`appearance=...;max-age=31536000;SameSite=Lax`) and `localStorage`.
3. **Anti-Flicker Guarantee:** The server reads the `appearance` cookie during initial HTML rendering and injects `<html class="dark">` into the head before CSS executes, eliminating flash of unstyled content (FOUC).
