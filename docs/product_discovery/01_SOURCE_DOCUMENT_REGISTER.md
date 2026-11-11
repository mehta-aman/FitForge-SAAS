# FITFORGE PRODUCT DISCOVERY
# 01. Authoritative Source Document Register

- **Document ID:** `FITFORGE-DISC-001`
- **Classification:** Authoritative Documentation Register & Traceability Index
- **Discovery Date:** 2026-11-11
- **Discovery Scope:** Comprehensive survey of all system design documents, architectural blueprints, legacy source code repositories, and conceptual roadmaps.
- **Operating Rule:** READ-ONLY discovery gate. No code, configuration, or database modifications.

---

## 1. Documentation Ecosystem Hierarchy

The FitForge system design is established through a strict four-tier hierarchy of authoritative sources:

```
┌────────────────────────────────────────────────────────────────────────┐
│  TIER 1: NEW FITFORGE SYSTEM DESIGN & ARCHITECTURE DOCUMENTATION       │
│  Location: /Users/amanmehta/Desktop/FitForge/docs/                     │
│  Role: Primary Authority for intended SaaS architecture & UI design   │
├────────────────────────────────────────────────────────────────────────┤
│  TIER 2: LEGACY OPERATIONAL GYM MANAGEMENT SYSTEM (CODEBASE A)         │
│  Location: ~/Downloads/GYM-Management-System-using-PHP                 │
│  Role: Authoritative Reference for business workflows, RBAC & finance  │
├────────────────────────────────────────────────────────────────────────┤
│  TIER 3: PREVIOUS LARAVEL FITNESS TRACKER (CODEBASE B & INFO)          │
│  Location: ~/Desktop/web_d/fitforge & ~/Desktop/web_d/FitForge.info    │
│  Role: Authoritative Reference for workout engine, exercises & metrics │
├────────────────────────────────────────────────────────────────────────┤
│  TIER 4: PHASE 3 VERIFICATION & TECHNICAL DECISION RECORDS (ADRs)      │
│  Location: FitForge/docs/PHASE3_*.md                                   │
│  Role: Binding Implementation Constraints & Security Gates             │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Register of Authoritative Documents

### 2.1 Source A: New FitForge SaaS Repository (`/Users/amanmehta/Desktop/FitForge`)

| Document Path | Document Purpose | Coverage & Key Sections | Completeness | Authority Level | Dependencies |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `docs/PRODUCT_VISION.md` | Strategic system vision & multi-tenant principles | 4 Sections: Product Vision, Multi-Tenancy, Financial Security, iOS Glass UI | Complete | Primary Strategic | None |
| `docs/SYSTEM_ARCHITECTURE.md` | Core technical architecture & request lifecycle | 3 Sections: Modular Monolith, Request Lifecycle Diagram, Boundary Hardening | Complete | Primary Technical | `PRODUCT_VISION.md` |
| `docs/DESIGN_SYSTEM.md` | Athletic SaaS design tokens, component catalog & themes | 4 Sections: Aesthetic Direction, CSS Tokens, Reusable Components, Theme Switching | Complete | Primary UI/UX | `resources/css/app.css` |
| `docs/DOMAIN_MODULES.md` | Modular Monolith domain boundaries (12 modules) | 3 Sections: Directory Structure, 12 Domain Responsibilities, Communication Rules | Complete | Primary Architecture | `SYSTEM_ARCHITECTURE.md` |
| `docs/LEGACY_FEATURE_INVENTORY.md` | Catalog of cataloged features from Codebase A & B | 7 Module Groups: Tenancy, Members, Memberships, Finance, Attendance, Lost & Found, Fitness | Complete | Authoritative Parity | Legacy Codebases A & B |
| `docs/FEATURE_PARITY_MATRIX.md` | Parity matrix tracking status across 19 core features | Complete matrix mapping legacy files, behaviors, FitForge destinations, tests | Complete | Authoritative Parity | `LEGACY_FEATURE_INVENTORY.md` |
| `docs/PHASE3_IDENTITY_ARCHITECTURE.md` | Global user identity vs contextual profiles | 5 Sections: Persona Concurrency, Table Separation, Lifecycles, DDL Blueprint | Complete | Binding Architecture | `DOMAIN_MODULES.md` |
| `docs/PHASE3_TENANCY_ARCHITECTURE.md` | Multi-tenant resolution, isolation & leak prevention | 5 Sections: Tenancy Model, Lifecycle Sequence, `TenantContext`, Scoping, IDOR Defense | Complete | Binding Architecture | `SYSTEM_ARCHITECTURE.md` |
| `docs/PHASE3_LEGACY_AUTH_COMPATIBILITY.md` | Legacy MD5 transparent upgrade bridge | 5 Sections: Legacy Findings, Zero-Lockout Sequence, `LegacyHashUserProvider`, Config | Complete | Binding Security | Legacy Codebase A |
| `docs/PHASE3_RBAC_PERMISSION_CATALOG.md` | 28 granular legacy permissions & Option A boundary | 6 Sections: Executive Overview, 28 Catalog, Default Matrix, Spatie Teams, Gate Security | Complete | Binding Security | Legacy Codebase A |
| `docs/PHASE3_DATABASE_ERD.md` | Entity Relationship Diagram & complete DDL schema | 4 Sections: Mermaid ERD, Full Table DDL, Spatie Schema, Composite Indexes | Complete | Binding Database | `PHASE3_IDENTITY_ARCHITECTURE.md` |
| `docs/PHASE3_SECURITY_TEST_PLAN.md` | 15+ automated Pest security scenarios | 3 Sections: Testing Philosophy, 15 Scenarios, Sample Pest Test Implementations | Complete | Binding Test Plan | All Phase 3 Specs |
| `docs/PHASE3_ARCHITECTURE_DECISIONS.md` | Formal Architecture Decision Records (ADR 001–007) | ADR-001 through ADR-007 covering tenancy, identity, routing, finance, MD5, RBAC | Complete | Binding Governance | All Phase 3 Specs |
| `docs/PHASE3_IMPLEMENTATION_PLAN.md` | Step-by-step Phase 3 execution roadmap & rollback | 3 Sections: Scope Invariant, 7-Step Sequence, Emergency Disaster Recovery Runbook | Complete | Implementation Plan | All Phase 3 Specs |
| `docs/PHASE3_FINAL_VERIFICATION_REPORT.md` | Forensic pre-implementation architecture verification | 10 Sections: Forensic audits of A & B, tenancy, RBAC, finance, DDL, 18 Pest scenarios | Complete | Verification Gate | All Phase 3 Specs |
| `docs/PHASE3_STEP1_IMPLEMENTATION_REPORT.md` | Step 1 package installation & teams configuration | 15 Sections: Composer changes, Spatie 6.25.0 installation, Teams config, Pest 43/43 | Complete | Execution Record | `PHASE3_IMPLEMENTATION_PLAN.md` |

#### Visual Design Assets in Source A:
- `docs/screenshots/design_system_desktop_dark.png`: High-resolution render of Desktop Dark Theme showcasing Obsidian glass, Gold KPI counter, and Status Badges.
- `docs/screenshots/design_system_desktop_light.png`: High-resolution render of Desktop Light Theme showcasing crisp Zinc glass and Cyan accents.
- `docs/screenshots/design_system_mobile_dark.png`: Mobile view showing responsive single-column layout, bottom mobile drawer, and squircle touch targets.
- `docs/screenshots/design_system_mobile_light.png`: Mobile view showing clean daylight contrast.
- `resources/js/pages/design-system.tsx`: Interactive, live React 19 component showcase demonstrating every design token, KPI widget, squircle button, status badge, data table, and modal drawer.
- `resources/js/layouts/portal-layout.tsx`: Master responsive portal layout with dynamic role-based navigation switching.

---

### 2.2 Source B: Legacy Gym Management System (`~/Downloads/GYM-Management-System-using-PHP`)

| Document / Asset Path | Purpose & Scope | Coverage | Completeness | Authority Level |
| :--- | :--- | :--- | :---: | :---: |
| `PROJECT_AUDIT_AND_ARCHITECTURE_SPEC.md` | Comprehensive procedural system specification & audit | 10 Sections: Directory taxonomy, full MySQL schema, end-to-end flows, API matrix | Complete (24.6 KB) | Authoritative (Codebase A) |
| `audit_saas_phase0/01_current_project_inventory.md` | Baseline ecosystem discovery & codebase comparison | 5 Sections: Dual codebase identification, runtime environments, metadata | Complete (12.3 KB) | Authoritative (Audit) |
| `audit_saas_phase0/02_existing_feature_assessment.md` | Assessment of 19 core commercial SaaS requirements | 3 Sections: 19-feature evaluation table, status breakdown, readiness scorecard | Complete (10.0 KB) | Authoritative (Audit) |
| `audit_saas_phase0/03_security_and_database_audit.md` | Deep security audit of Codebase A & B databases | 6 Sections: Plain MD5 audit, SQL injection vectors, missing FKs, concurrency | Complete (14.4 KB) | Authoritative (Security) |
| `audit_saas_phase0/04_recommended_laravel_architecture.md` | Target modular architecture recommendations | 5 Sections: Service layers, Spatie RBAC mapping, Inertia React UI migration | Complete (13.3 KB) | Reference Architecture |
| `audit_saas_phase0/05_multi_tenant_database_design.md` | Single-DB multi-tenant database design specification | 6 Sections: Global `users`, tenant tables, composite keys, migration scripts | Complete (12.1 KB) | Reference Architecture |
| `audit_saas_phase0/06_migration_and_data_preservation_plan.md` | Zero-data-loss historical data migration plan | 6 Sections: Table ETL mapping, sanitization, dry-run CLI migration commands | Complete (11.5 KB) | Reference Migration |
| `audit_saas_phase0/07_phase_by_phase_implementation_roadmap.md` | 8-phase implementation roadmap from Phase 0 to 8 | 8 Phases: Foundation, UI, Identity/Tenancy, Memberships, Ops, Finance, Fitness | Complete (7.7 KB) | Reference Roadmap |
| `audit_saas_phase0/08_open_questions_and_architecture_decisions.md` | Key technical forks (Option A vs B, DB strategy) | 8 Decisions: Option A Financial Access, Shared-DB, Spatie Teams, MD5 Bridge | Complete (8.3 KB) | Authoritative Decisions |
| `SQL File/gymdb.sql` | Original legacy database dump | 26 Tables: `tbladmin`, `tbluser`, `tblbooking`, `tblpayment`, packages, etc. | Complete dump | Authoritative Schema |
| `gym/migrations/fitforge_production_complete.sql` | Production consolidated schema & seed state | 26 Tables + sample records with Bcrypt & MD5 hashes | Complete dump (65.2 KB) | Authoritative Schema |

---

### 2.3 Source C: Previous Laravel Fitness Tracker (`~/Desktop/web_d/fitforge` & `FitForge.info`)

| Document / Asset Path | Purpose & Scope | Coverage | Completeness | Authority Level |
| :--- | :--- | :--- | :---: | :---: |
| `README.md` (`~/Desktop/web_d/fitforge`) | Application overview, feature summary & tech stack | Core features: Planner, Exercise Library, Tracker, Progress, Streaks, Goals | Complete | Authoritative (Codebase B) |
| `context.php` (`~/Desktop/web_d/FitForge.info`) | Machine-readable project specification array | Detailed feature breakdown, tech stack recommendations, developer intent | Complete | Authoritative Concept |
| `About project/objectives.txt` | Hevy-inspired fitness tracking product objectives | 4 Pillars: Workout logging, progress tracking, social features, Hevy benchmark | Complete | Authoritative Product |
| `About project/roadmap.txt` | Comprehensive module roadmap inspired by Hevy | 4 Modules: Core user/exercise/routines, progress charts, motivation, advanced | Complete | Authoritative Product |
| `About project/design.txt` | UI design guidelines & original color palette | Dashboard stats cards, tabs, modal logging, Purple (`#6C63FF`) & Teal (`#00C9A7`) | Complete | Design Reference |
| `About project/tech-stack.txt` | Recommended Laravel packages and libraries | Table of Laravel Breeze, Chart.js, DomPDF, Nova, Eloquent relationships | Complete | Technical Reference |
| `About project/database-schema.txt` | Original conceptual table list | 14 Tables: `users`, `exercises`, `routines`, `workouts`, `workout_exercise`, etc. | Complete | Conceptual Schema |
| `app/Models/*.php` (`~/Desktop/web_d/fitforge`) | Live Eloquent Models (14 models) | `User`, `Gym`, `Attendance`, `Workout`, `Exercise`, `Measurement`, `Streak`, etc. | Complete implementation | Authoritative Codebase |
| `database/seeders/ExerciseSeeder.php` | Comprehensive catalog of gym exercises | Pre-seeded exercises categorized by muscle groups with equipment and details | Complete implementation | Authoritative Dataset |

---

## 3. Completeness Assessment & Asset Verification

1. **Intended System Design Completeness:**
   - The overarching vision and domain boundaries are fully detailed across `docs/PRODUCT_VISION.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/DOMAIN_MODULES.md`, and `docs/DESIGN_SYSTEM.md`.
   - The architectural foundation for Identity, Tenancy, Security, Database Schema, and RBAC is 100% complete and verified across `docs/PHASE3_*.md`.
2. **Design Assets & Layouts:**
   - Both light and dark visual themes are established with exact hex codes, backdrop-blur levels, specular highlight rules, and squircle corner radii.
   - Live implementations of all components exist in `resources/js/components/ui/` and `resources/js/pages/design-system.tsx`.
   - Desktop and mobile screenshot renders are confirmed present in `docs/screenshots/`.
3. **Missing References or Unavailable Assets:**
   - **None.** Every file referenced in documentation was verified to exist on disk and is directly readable.
   - The conceptual reference `FitForge.info/context.php` noted in Phase 0 was located at `/Users/amanmehta/Desktop/web_d/FitForge.info/context.php` and fully audited.
