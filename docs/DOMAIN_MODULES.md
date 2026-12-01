# FitForge: Modular Monolith Domain Boundaries & Contracts

**Document Reference:** `docs/DOMAIN_MODULES.md`  
**Classification:** Modular Monolith Architecture & Module Responsibility Matrix  
**Author:** Lead Software Architect  
**Approved Version:** Phase 3 Master Architecture  
**Status:** Approved & Implemented (Step 3.1)  

---

## 1. Modular Monolith Architecture

FitForge is structured as a **clean Modular Monolith** inside `app/Modules/`. Each domain module encapsulates its own Models, Actions, Services, DTOs, Events, and Policies without artificial microservice overhead or distributed system network latency.

All cross-domain interactions are mediated by formal interfaces registered in the service container and validated through `App\Modules\Common\DomainRegistry`.

```
app/
├── Models/                                # Canonical Eloquent Entities (Shared Global Namespace)
├── Services/                              # Cross-Cutting Platform Infrastructure (TenantContext, etc.)
│
└── Modules/                               # The 14 Approved Business Domains
    ├── Common/                            # Domain Registry, Contracts & Dependency Validation
    │   ├── Contracts/                     # DomainModuleInterface
    │   └── DomainRegistry.php             # 14-Domain DAG & Boundary Validation
    │
    ├── 1. Identity/                       # Global human credentials, Fortify 2FA, WebAuthn, RBAC
    ├── 2. Tenant/                         # Facilities, slugs, branding, domain resolution, settings
    ├── 3. SaasBilling/                    # B2B SaaS tiers, subscriptions, invoices, MRR verification
    ├── 4. Governance/                     # Forensic audit trails, Super Admin sessions, compliance
    ├── 5. PlatformServices/               # Master exercise catalog, tickets, system announcements
    │
    ├── 6. Member/                         # Athlete profiles, FF-XXXX codes, QR tokens, onboarding
    ├── 7. Staff/                          # Employee roster, cryptographic invitations, roles
    ├── 8. Membership/                     # Plans, bookings, Rule B renewal chaining, Rule A freezes
    ├── 9. Finance/                        # POS payments, {slug}-REC-XXXX receipts, PDFs, refunds
    ├── 10. Attendance/                    # QR scanner check-in, desk kiosk, checkout, occupancy
    ├── 11. Operations/                    # Lost & found catalog, tasks, operational checklists
    │
    ├── 12. Fitness/                       # Custom exercises, workout routines, preset training splits
    ├── 13. Coaching/                      # Explicit trainer-athlete assignments, coaching notes
    └── 14. Biometrics/                    # Anthropometrics, Mifflin-St Jeor engine, streaks, BMI
```

---

## 2. The 14 Approved Domains Responsibility Matrix

| # | Domain Module | Context | Primary Responsibilities | Canonical Entities Owned | Tenancy Scope | Allowed Dependencies |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **`Identity`** | Platform Core | Global human credentials, Fortify 2FA, WebAuthn passkeys, sessions, unified authentication. | `User`, `Passkey` | Global (No tenant scoping) | Foundation (None) |
| **2** | **`Tenant`** | Platform Core | Facility master records, onboarding approvals, subdomain/slug routing, operational settings, lifecycle states (`pending`, `active`, `suspended`, `archived`). | `Gym` | Mixed | `Identity` |
| **3** | **`SaasBilling`** | Platform Commerce | B2B SaaS product tiers, subscription lifecycle, quotas/entitlements, B2B invoices, SaaS payment verification. | `SaasPlan`, `SaasSubscription`, `SaasInvoice`, `SaasPayment` | Platform-level (Non-tenanted) | `Tenant`, `Identity` |
| **4** | **`Governance`** | Platform Core | Forensic audit trails, Super Admin authorization, cryptographic dual-context support sessions, security posture. | `AuditLog` | Global immutable | `Identity`, `Tenant` |
| **5** | **`PlatformServices`** | Platform Services | Master exercise catalog (`gym_id IS NULL`), customer support ticketing, announcements, feature flags, health checks. | `SupportTicket`, `SupportTicketReply` | Mixed | `Tenant`, `Identity` |
| **6** | **`Member`** | Gym Operations | Athlete onboarding, personal profiles, member codes (`FF-XXXXX`), QR check-in tokens, emergency contacts, medical constraints. | `MemberProfile` | Tenant-scoped | `Tenant`, `Identity` |
| **7** | **`Staff`** | Gym Operations | Facility staff roster, cryptographic invitation pipeline, role modifications, staff deactivation, employee profiles. | `FacilityInvitation`, `EmployeeProfile` | Tenant-scoped | `Tenant`, `Identity` |
| **8** | **`Membership`** | Gym Commerce | Package pricing tiers, member bookings/contracts, Rule B early renewals, Rule A freeze & unfreeze mechanics. | `Package`, `Booking`, `Category`, `MembershipFreeze` | Tenant-scoped | `Tenant`, `Member` |
| **9** | **`Finance`** | Gym Commerce | Member counter payments (POS), `{slug}-REC-XXXX` receipts, PDF generator, refund lifecycle (request, review, execute), ledger exports. | `Payment`, `RefundRequest` | Tenant-scoped (Option A) | `Tenant`, `Member`, `Membership` |
| **10** | **`Attendance`** | Gym Operations | Reception scanner check-in, desk kiosk check-in, cooldown enforcement, floor occupancy counter, checkout calculation. | `Attendance` | Tenant-scoped (Public Kiosk) | `Tenant`, `Member`, `Membership` |
| **11** | **`Operations`** | Gym Operations | Facility lost & found intake/claim verification, staff operational task checklists, member habit tracking. | `LostAndFound`, `Task`, `Reminder` | Tenant-scoped | `Tenant`, `Identity` |
| **12** | **`Fitness`** | Fitness & Coaching | Facility custom exercises, workout routines, preset training splits, interactive set logging, rest timers. | `Exercise` *(gym)*, `Workout`, `WorkoutExercise` | Tenant-scoped | `Tenant`, `Identity` |
| **13** | **`Coaching`** | Fitness & Coaching | Explicit trainer-athlete assignments (`trainer_member_assignments`), assigned roster scoping, coaching progress notes. | `TrainerMemberAssignment` | Tenant-scoped | `Tenant`, `Staff`, `Member` |
| **14** | **`Biometrics`** | Fitness & Coaching | Anthropometric measurements ledger, Mifflin-St Jeor engine (BMR, TDEE, macros, BMI), consistency streaks, volume progression. | `Measurement`, `Goal`, `Streak`, `ProgressLog` | Tenant-scoped | `Tenant`, `Identity`, `Member` |

---

## 3. Strict Inter-Domain Dependency Rules

1. **DAG Architectural Enforcement:** Dependencies between domains must form a Directed Acyclic Graph (DAG) validated by `App\Modules\Common\DomainRegistry::validateDependency()`.
2. **Platform vs Gym Commerce Segregation:** Gym Operational Domains (`Member`, `Staff`, `Membership`, `Finance`, `Attendance`, `Operations`, `Fitness`, `Coaching`, `Biometrics`) are **strictly prohibited** from depending on `SaasBilling`. Platform SaaS subscription revenue and gym counter revenue must never be coupled.
3. **Foundation Isolation:** `Identity` is the foundation tier. It must never depend on any business domain.
4. **Option A Financial Privacy:** Financial transactions (`Payment`, `RefundRequest`) are isolated to Gym Owners and Super Admins under active audited support sessions. Managers are strictly restricted to assigned refund reviews.
5. **Anti-Collision Receipt Engine:** All payment receipts generated within `Finance` must use the format `{gym_slug}-REC-{16-character-uppercase-hex}` with bounded retry loops (up to 3 attempts) catching unique constraint collisions and preserving existing historical receipts (`REC-XXXXXXXX`).
