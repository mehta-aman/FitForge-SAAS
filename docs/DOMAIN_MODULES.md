# FitForge: Modular Monolith Domain Boundaries

**Document Reference:** `docs/DOMAIN_MODULES.md`  
**Classification:** Modular Monolith Architecture & Module Responsibility Matrix  
**Author:** Lead Software Architect  
**Date:** November 11, 2026  
**Status:** Approved Phase 2 Deliverable  

---

## 1. Modular Monolith Architecture

FitForge is structured as a **clean Modular Monolith** inside `app/Modules/`. Each domain module encapsulates its own Models, Controllers, Services, and Policies without artificial microservice overhead.

```
app/
├── Core/                                  # Platform Foundation & Cross-Cutting Concerns
│   ├── Tenancy/                           # Tenant Context, Scope, Resolution
│   ├── Traits/                            # BelongsToTenant, HasUuid
│   └── Security/                          # Cryptographic Hashing, Rate Limiting
│
└── Modules/                               # The 12 Approved Business Domains
    ├── 1. Platform/                       # Super Admin, Platform Analytics, SaaS Monitoring
    ├── 2. Tenancy/                        # Gym Identity, Slugs, Branding, Settings
    ├── 3. Identity/                       # Global Users, Dual Authentication, Roles, RBAC
    ├── 4. GymManagement/                  # Gym Facility, Business Hours, Profile
    ├── 5. Members/                        # Member Onboarding, Approval, Biometric Profiles
    ├── 6. Memberships/                    # Plans, Durations, Pass State Machine, Freezes
    ├── 7. AttendanceAndOperations/        # QR Scanner, Kiosks, Posters, Lost & Found
    ├── 8. Finance/                        # Invoices, Receipts, Dues, Restricted Refunds
    ├── 9. Workforce/                      # Staff Hierarchy, Coaches, Approval Queue
    ├── 10. Fitness/                       # Exercises, Workout Routines, Splits, Logs
    ├── 11. Nutrition/                     # Macro Goals, Calorie Logs, Meal Plans
    └── 12. AiCoach/                       # Context-Aware AI Coaching Service
```

---

## 2. Domain Responsibility & Boundary Specification

| Domain Module | Primary Responsibilities | Data Entities | Direct Role Access |
| :--- | :--- | :--- | :--- |
| **1. Platform** | SaaS oversight, tenant provisioning, gym suspension, MRR reporting | `platform_admins`, `saas_subscriptions` | Platform Super Admin |
| **2. Tenancy** | Gym slug routing, custom domains, dynamic branding tokens | `gyms`, `tenant_settings` | Platform Super Admin, Gym Owner |
| **3. Identity** | Authentication, password upgrade bridge, Spatie RBAC | `users`, `roles`, `permissions` | All Portals |
| **4. GymManagement** | Facility details, business hours, equipment, announcements | `gym_profiles`, `business_hours` | Gym Owner, Gym Manager |
| **5. Members** | Member directory, onboarding status, emergency contacts | `member_profiles`, `member_contacts` | Staff, Member (own) |
| **6. Memberships** | Tiered packages, pass lifecycle, early renewals, freezes | `membership_plans`, `member_passes` | Owner, Manager, Member |
| **7. AttendanceAndOps** | In-app QR scanning, kiosk station, lost & found claims | `attendances`, `lost_found_items` | Staff, Member |
| **8. Finance** | Invoices, receipts, partial dues, restricted refund workflows | `payment_transactions`, `refund_requests` | **Owner-Only** (Assigned cases for Manager) |
| **9. Workforce** | Coaches, trainers, staff hierarchy, approval queue | `staff_profiles`, `coach_assignments` | Gym Owner, Gym Manager |
| **10. Fitness** | Exercise catalog, daily/weekly splits, sets/reps | `exercises`, `workouts`, `workout_exercises` | Coach, Member |
| **11. Nutrition** | Macro targets (protein, carbs, fats), daily meal logs | `nutrition_goals`, `food_logs` | Member, Coach |
| **12. AiCoach** | Biometric-tailored workout recommendations, AI summaries | `ai_conversations`, `ai_recommendations` | Member, Coach |

---

## 3. Inter-Module Communication Rules

1. **Strict Dependency Direction:** Feature modules depend on `Core/`, but `Core/` never depends on feature modules.
2. **Tenant Scoping Invariant:** Every model in tenant modules implements `BelongsToTenant`. Queries are automatically scoped to the active tenant.
3. **Financial Security Boundary:** The `Finance/` module enforces server-side policy authorization (`FinancialPolicy`). Only `gym_owner` may view revenue ledgers or approve cash refunds.
