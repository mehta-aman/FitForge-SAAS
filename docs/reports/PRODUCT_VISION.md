# FitForge: Product Vision & System Architecture Overview

**Document Reference:** `docs/PRODUCT_VISION.md`  
**Classification:** Overarching Strategic Specification & Product Architecture  
**Author:** Lead Software Architect  
**Date:** November 11, 2026  
**Status:** Approved Architectural Blueprint  

---

## 1. Product Vision

**FitForge** is a next-generation, multi-tenant gym-management and AI-powered fitness SaaS platform designed to power modern fitness facilities and elevate member fitness journeys.

FitForge bridges two core product domains into a unified modular monolith:
1. **Gym Operations & Financial Platform:** For gym owners, managers, coaches, and staff to run their facility (memberships, billing, itemized invoices, restricted refund workflows, QR check-ins, lost and found, and staff hierarchy).
2. **Fitness & Coaching Experience:** For gym members to follow structured daily workout splits, track exercise sets/reps/weights, log body measurements, maintain habit streaks, and receive AI-guided coaching tailored to their specific biometrics.

---

## 2. Multi-Tenant Architectural Principles

1. **Shared Database with Native Isolation:**
   - Single MySQL database (`fitforge_dev` in development, `fitforge_production` in cloud).
   - All tenant-owned records link to `gym_id`.
   - Global Eloquent scopes (`TenantScope`) enforce automatic isolation on every query.
2. **Subdomain-Driven Tenancy:**
   - Platform landing and management: `app.fitforge.com`
   - Independent gym portals: `goldeneagle.fitforge.com`, `ironhouse.fitforge.com`
   - Central `ResolveTenant` middleware dynamically binds the active gym context.
3. **Strict Financial Security:**
   - Owner-only financial permissions enforced server-side.
   - Managers cannot execute direct cash refunds; they submit refund requests for owner review.
   - Historical financial transactions are immutable and never recalculated with current plan prices.
4. **Apple-Inspired iOS Glassmorphism UI:**
   - Fluid React 19 + TypeScript components styled with Tailwind CSS design tokens.
   - 28px continuous squircles, frosted blur backdrops, specular highlights.
   - Native dark mode and light mode support with persisted user preference.
