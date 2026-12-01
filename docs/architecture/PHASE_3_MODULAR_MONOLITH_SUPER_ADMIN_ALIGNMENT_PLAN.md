# FitForge — Phase 3 Architecture Alignment Plan
## Modular Monolith Realignment & Super Admin Domain Readiness

**Document ID:** `ARCH-PHASE3-PLAN-V2`  
**Classification:** Enterprise Modular Architecture & Domain Specification  
**Status:** **REFINED ARCHITECTURE PLAN (READ-ONLY GATE — AWAITING LEAD APPROVAL)**  
**Author:** Principal Software Architect & Core Platform Security Lead  
**Date:** November 2026  
**Target Milestone:** Phase 3 — Backend Modular Monolith Realignment  

---

## 1. Executive Architecture Summary

### 1.1 Context & Strategic Objective
FitForge has successfully completed and certified **Phase 0** (Security Hardening, Fail-Closed Tenancy, CSRF, IDOR Remediation), **Phase 1** (IAM, Role Normalization, Spatie Multi-Facility Delegation, Cryptographic Invitations), and **Phase 2** (Dedicated Role Workspaces for Owner, Manager, Trainer, Member, and safe retirement of `dashboard.tsx`). The application currently operates with **614 automated tests passing** across **3,068 verified assertions** with zero failures.

The approved **Phase 3** of the FitForge Master Blueprint mandates restructuring the backend from a monolithic structure—dominated by the 2,162-line `DashboardController.php`—into a **Domain-Oriented Modular Monolith** under `app/Modules/`.

In accordance with the executive directive, Phase 3 incorporates **complete backend architectural readiness and domain boundaries for the FitForge Super Admin platform**. By establishing these boundaries now, FitForge avoids future disruptive structural refactoring while strictly adhering to the Phase 3 boundary: **architectural readiness and clean domain encapsulation without premature implementation of Phase 4–8 features (such as live Stripe Connect or production AI inference gateways)**.

### 1.2 The Core Mandates
1. **Establish 14 Cohesive Domain Modules** under `app/Modules/`, cleanly dividing **Gym Operational Domains** from **FitForge Platform Governance Domains**.
2. **Decompose `DashboardController.php`** into thin, single-responsibility controllers backed by single-action invokable classes (`RecordPaymentAction`, `RecordCheckInAction`, etc.).
3. **Eliminate Global Receipt Collision Risk** by prefixing member receipts with the active tenant slug (`{slug}-REC-XXXX`) while guaranteeing historical receipt immutability.
4. **Enforce Absolute Financial Separation**: FitForge B2B SaaS revenue (`saas_payments`, `saas_invoices`) is strictly decoupled from gym-member operational collections (`payments`, `bookings`).
5. **Establish Super Admin Support Session Security**: Rigorous lifecycle controls for tenant assistance (mandatory intent, actor preservation, 30-minute auto-expiry, read-only defaults, server-side policy guards, and immutable audit trails).
6. **Maintain Strict Invariant**: Preserve the 614 passing tests, fail-closed multi-tenancy, and zero data loss.

---

## 2. Repository Audit & Actual State Verification

A rigorous inspection of the current codebase confirms the exact physical state:
- **`app/Modules/` Current State:** Contains only 11 partial files (helpers and exceptions for Finance and Membership). The 14 modules described in prior conceptual plans were not yet systematically implemented.
- **`app/Http/Controllers/DashboardController.php`:** Spans 2,162 lines, handling 24 distinct operational endpoints across attendance, payments, memberships, biometrics, lost & found, workouts, and settings.
- **`app/Models/`:** Contains 30 Eloquent models residing in a single flat directory.
- **Super Admin Controllers:** Prototyped under `app/Http/Controllers/SuperAdmin/` with routes in `routes/web.php`, but lacking formalized domain action encapsulation.
- **Database Schema:** Tables for SaaS plans (`saas_plans`), subscriptions (`saas_subscriptions`), invoices (`saas_invoices`), payments (`saas_payments`), customer support (`support_tickets`, `support_ticket_replies`), and enhanced audit logs (`audit_logs`) already exist and are fully migrated.
- **Test Baseline:** Exactly 614 automated tests passing across 3,068 assertions.

---

## 3. Identity & Multi-Gym Authorization Architecture

FitForge implements a **Unified Global Identity / Multi-Facility Membership Architecture**. Users maintain a single human identity while participating in one or many gym facilities with distinct roles and independent lifecycles.

```mermaid
flowchart TD
    User["Global User Identity\n(users table: id, email, password, 2FA, status)"]
    
    subgraph MultiFacilityMemberships["Authoritative Facility Memberships (gym_user pivot)"]
        GU1["Gym Alpha\n(role: gym_owner, status: approved)"]
        GU2["Gym Beta\n(role: trainer, status: approved)"]
        GU3["Gym Delta\n(role: member, status: approved)"]
    end
    
    User --> GU1
    User --> GU2
    User --> GU3
    
    subgraph ActiveContext["Active Authorization Context (Runtime)"]
        TC["TenantContext::getTenantId() = Gym Beta"]
        SpatieTeam["Spatie Permissions Team ID = Gym Beta"]
        EffectiveRole["Resolved Active Role = trainer"]
    end
    
    GU2 -.-> ActiveContext
    ActiveContext --> Enforcement["StrictBelongsToTenant & Controller Policy Enforcement"]
```

### 3.1 Global User Identity vs. Facility-Specific Role Assignments
- **Global User Identity (`users` table):** Owns authentication credentials (`email`, `password`), security factors (`two_factor_secret`, `two_factor_confirmed_at`, passkeys), global account state (`status`, `approval_status`), and universal profile metadata.
- **Facility Role Assignments (`gym_user` table):** The authoritative relationship junction. A single user can hold multiple memberships simultaneously:
  - User `Jane Doe` (`user_id = 101`) can be:
    - **Owner** at `FitForge Downtown` (`gym_id = 1`, `role = 'owner'`, `status = 'approved'`).
    - **Trainer** at `FitForge Metro` (`gym_id = 2`, `role = 'trainer'`, `status = 'approved'`).
    - **Member** at `FitForge Suburbs` (`gym_id = 3`, `role = 'member'`, `status = 'approved'`).
- **No Duplicate Identities:** A user never creates multiple login accounts to access different facilities. A single credential set authenticates the user globally.

### 3.2 Permission Resolution against Active `TenantContext`
- **Spatie Team-Scoped Permissions:** Permissions are dynamically bound to the active facility via `setPermissionsTeamId($activeGymId)`.
- **Role Evaluation Invariant:** Authorization queries (e.g. `$user->can('manage_staff')` or `$user->hasCurrentRole('manager')`) evaluate permissions **strictly within the context of the currently resolved tenant**.
- If Jane Doe is currently operating inside `FitForge Metro` (where she is a Trainer), she has zero administrative privileges and cannot view payments, manage staff, or configure packages, even though she is an Owner at `FitForge Downtown`.

### 3.3 Facility Switching Lifecycle & Context Invalidation
Facility switching is governed exclusively by `FacilityContextController::switch(Request $request)`:
1. **Target Validation:** Verifies that target `gym_id` exists, is active, and the user possesses an approved membership (`gym_user.status === 'approved'`).
2. **Session Fixation Defense (OWASP A07:2021):** Calls `$request->session()->regenerate()` to invalidate the previous session ID.
3. **Session Key Isolation:** Stores `session(['active_gym_id' => $targetGymId])`.
4. **Transient State Invalidation:** Purges all facility-scoped session keys (`cart`, `pos_cart`, `member_filter`, `active_tab`, `transaction_filter`) to prevent cross-facility state leakage.
5. **Runtime Synchronization:** Binds `TenantContext::setTenant($targetGym)` and calls `setPermissionsTeamId($targetGymId)`.
6. **Subsequent Request Re-binding:** `ResolveTenant` middleware reads `session('active_gym_id')` or subdomain headers on every inbound HTTP cycle, re-establishing tenant isolation before controller dispatch.

### 3.4 Default Cross-Tenant Access Prevention
- **Fail-Closed Tenancy (`StrictBelongsToTenant`):** All gym operational models automatically apply a global query scope `where('gym_id', $activeTenantId)`.
- **Null-Context Interception:** If `TenantContext` has no resolved tenant during an operational query, the trait throws `MissingTenantContextException` or aborts with `403 Forbidden`.
- **Payload Tampering Defense:** If a client request attempts to inject a foreign `gym_id` in request parameters, model mutators reject the foreign ID and overwrite it with `TenantContext::getTenantId()`.

---

## 4. Super Admin Support Session & Impersonation Security

Super Admins must never possess unrestricted, unrecorded, or invisible access to tenant data. All cross-tenant assistance is governed by a secure **Support Session Lifecycle**.

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Super Admin
    participant Gateway as SuperAdmin\GymController::impersonate()
    participant Session as Session Store
    participant Audit as PlatformAuditService
    participant Middleware as ValidateImpersonationSession
    participant Tenant as Tenant Context
    actor Owner as Gym Owner

    Admin->>Gateway: POST /super-admin/gyms/{gym}/impersonate (requires reason, target gym)
    Gateway->>Gateway: Verify 'super_admin.impersonate' Spatie Permission
    Gateway->>Audit: Log 'superadmin.impersonate_start' (Admin ID, Gym ID, Reason, IP, Timestamp)
    Gateway->>Session: Store [support_session = [super_admin_id, gym_id, reason, expires_at, mode]]
    Gateway->>Tenant: Set TenantContext to Target Gym
    Gateway->>Owner: Switch Auth Session to Gym Owner
    Gateway-->>Admin: Redirect to /workspace/owner (Persistent Amber Impersonation Header Active)
    
    loop Operational Support Loop (Max 30 Minutes)
        Admin->>Middleware: Inbound Request (e.g. GET /api/members)
        Middleware->>Middleware: Verify super_admin_id match & check (now() < expires_at)
        alt Operation is DELETE or Restricted Financial Write
            Middleware->>Audit: Log 'superadmin.blocked_action_attempt'
            Middleware-->>Admin: 403 Forbidden (Blocked during support session)
        else Authorized Operation
            Middleware->>Tenant: Enforce Tenant Scope
            Middleware->>Audit: Log Action with impersonated_by_id = Admin.id & reason
            Middleware-->>Admin: 200 OK
        end
    end

    alt Manual Exit or Expiry (30 Minutes)
        Admin->>Gateway: POST /super-admin/exit-impersonation
        Gateway->>Audit: Log 'superadmin.impersonate_end'
        Gateway->>Session: Purge support_session & impersonation keys
        Gateway->>Tenant: TenantContext::reset()
        Gateway->>Admin: Restore Super Admin Auth Context & Redirect to /super-admin/gyms
    end
```

### 4.1 Support Session Lifecycle Specifications
1. **Mandatory Intent & Reason:** Initiating an impersonation session (`POST /super-admin/gyms/{gym}/impersonate`) requires a validated `reason` string ($\ge 10$ characters) detailing the support ticket or administrative purpose. Blanket or unmotivated impersonation is blocked.
2. **Actor Identity Preservation:** The authenticating Super Admin's ID is permanently preserved in session storage (`support_session.super_admin_id` and `impersonating_superadmin_id`). Even though the runtime user identity temporarily adopts the facility owner's role for UI rendering, **every database mutation records `impersonated_by_id = $superAdmin->id` and the recorded `reason` in `audit_logs`**.
3. **Explicit Operating Modes:**
   - **Read-Only Mode (Default):** Super Admin can view operational dashboards, roster status, and configuration to diagnose issues without mutating state.
   - **Authorized Write Mode:** Restricted write access for configuration assistance.
4. **Server-Side Destructive Action Guards (`ValidateImpersonationSession`):**
   - **All HTTP `DELETE` requests are strictly blocked (403 Forbidden).**
   - **All payment disbursements and counter payment recordings are blocked.**
   - **All refund approvals, rejections, and manager assignments are blocked.**
   - Super Admins cannot execute financial payouts or delete tenant records while impersonating.
5. **Time-Limited Sessions & Auto-Expiry:**
   - Hard limit of **30 minutes** (`expires_at = now()->addMinutes(30)->timestamp`).
   - `ValidateImpersonationSession` inspects timestamps on every request. If expired, it immediately terminates the session, resets `TenantContext`, logs `superadmin.support_session_expired`, and redirects to `/super-admin/gyms` with `403 Forbidden`.
6. **No Autonomous Impersonation Token Privilege:**
   - An impersonation session or token does not grant permissions independently.
   - The initiating operator must hold the Spatie permission `super_admin.impersonate`.
   - Impersonation of another Super Admin is strictly prevented.
7. **Fail-Safe Revocation & Exit Gateway:**
   - Dedicated exit route `POST /super-admin/exit-impersonation` requires only the base `auth` middleware. Even if tenant session state becomes corrupt, the exit gateway cleanly purges session keys, resets tenant context, logs `superadmin.impersonate_end`, and re-establishes Super Admin session authority.

---

## 5. Financial Domain Separation: Platform SaaS vs. Gym Operations

FitForge enforces strict physical and architectural segregation between **FitForge Corporate B2B Revenue** and **Tenant Gym Operational Collections**.

```mermaid
erDiagram
    %% FITFORGE PLATFORM COMMERCE CONTEXT
    SAAS_PLANS ||--o{ SAAS_SUBSCRIPTIONS : "configures"
    GYMS ||--o{ SAAS_SUBSCRIPTIONS : "holds contract"
    SAAS_SUBSCRIPTIONS ||--o{ SAAS_INVOICES : "billed via"
    SAAS_INVOICES ||--o{ SAAS_PAYMENTS : "settled with"

    %% GYM OPERATIONAL COMMERCE CONTEXT
    GYMS ||--o{ PACKAGES : "offers"
    PACKAGES ||--o{ BOOKINGS : "enrolled in"
    USERS ||--o{ BOOKINGS : "athlete"
    BOOKINGS ||--o{ PAYMENTS : "member counter dues"
    BOOKINGS ||--o{ REFUND_REQUESTS : "member refund claims"
```

### 5.1 Financial Separation Matrix

| Feature | FitForge Platform Finance | Gym Operational Finance |
| :--- | :--- | :--- |
| **Commercial Context** | B2B Software-as-a-Service Licensing. | B2C Facility Passes & Athletic Training. |
| **Payer** | Gym Facility Proprietor (Tenant). | Individual Gym Athlete / Member. |
| **Payee** | FitForge Platform Apex Entity. | Individual Gym Facility. |
| **Subscription Model**| `saas_subscriptions` (governed by `saas_plans`). | `bookings` (governed by gym `packages`). |
| **Billing Document** | `saas_invoices` (`INV-YYYYMM-XXXX`). | `payments` (`{slug}-REC-XXXX` Counter Receipts). |
| **Settlement Ledger** | `saas_payments`. | `payments`. |
| **Refund Workflow** | SaaS contract adjustments (`saas_payments.status = refunded`). | 3-stage gym member refunds (`refund_requests`). |
| **Authorization** | Strictly `super_admin`. | Governed by **Option A Financial Security**. |
| **Database Table Isolation** | Dedicated SaaS tables (Non-tenanted). | Dedicated Gym tables (`StrictBelongsToTenant`). |

### 5.2 Option A Financial Security Preservation
Phase 3 preserves the Option A security model established and verified in Phase 0–2:
1. **Gym Owner:** Holds full financial access to their gym's gross revenue MTD, outstanding dues, reconciliation ledger, counter payment records, and final refund authorization/execution.
2. **Gym Manager:**
   - **Zero General Financial Access:** Managers cannot view gross revenue, total balances due, or payments ledgers.
   - **Assigned Refund Reviews Only:** Managers may inspect and submit internal review notes *only* for specific `refund_requests` explicitly assigned to them (`assigned_to_user_id = $manager->id`). Manager review permission grants zero access to payments, invoices, or CSV exports.
3. **Gym Trainer / Staff:** Strictly zero access to financial ledgers, member balance dues, or refund workflows.
4. **Member:** Strictly isolated to their own payment receipts (`payments.user_id = $member->id`). Cannot access facility financials or other members' billing records.

---

## 6. Receipt Engine Integrity & Concurrency Architecture

The counter receipt engine must guarantee **absolute uniqueness, historical immutability, and transactional atomicity**.

### 6.1 Tenant-Slug Prefixing Specification
Receipt identifiers are generated via `RecordPaymentAction`:

$$\text{Receipt Number} = \{\text{gym\_slug}\} + \text{"-REC-"} + \text{strtoupper}(\text{bin2hex}(\text{random\_bytes}(4)))$$

*Format Examples:* `alpha-REC-4F92B0C1`, `metrofit-REC-8E1A39D2`, `ironvault-REC-99B2C4E1`.
- **Length:** 18–35 characters (well within the database `VARCHAR(50)` limit).
- **Entropy:** 32 bits of cryptographic randomness ($> 4.29 \times 10^9$ permutations per facility), rendering collisions within a facility practically impossible.

### 6.2 Atomic Receipt Generation & Database Uniqueness
- **Database Unique Constraint:** The `receipt_no` column on the `payments` table has a global unique index (`$table->string('receipt_no', 50)->unique()`), enforced by the database engine.
- **Pessimistic Concurrency Lock:** Payment recording executes within a `DB::transaction()` that acquires a row-level pessimistic write lock on the target booking:
  ```php
  $lockedBooking = Booking::where('id', $bookingId)->lockForUpdate()->firstOrFail();
  ```
- **Anti-Duplicate Window:** Checks for identical payment submissions (`booking_id`, `amount`, `payment_method`) within a 15-second window to prevent double-clicks.
- **Retry Mechanism on Collision:** In the improbable event of a database collision, `RecordPaymentAction` catches `QueryException` (code 23000/23505) and retries generation with fresh entropy up to 3 times before failing.

### 6.3 Historical Immutability & Facility Slug Change Handling
- **Historical Receipts are Permanent:** Once a receipt is created and stored in `payments.receipt_no`, it is **immutable**.
- **Slug Mutation Invariant:** If a gym changes its slug (e.g. from `alpha` to `apex`), previously issued receipts **retain their original prefix (`alpha-REC-XXXX`)**. They are never retroactively updated.
- **Backward Compatibility:** Legacy receipts issued under earlier schemes (e.g. `REC-1A2B3C4D` or `REC-00042`) remain 100% valid. Query lookups and PDF renderers (`ReceiptService::compileReceiptData`) query by exact string match, supporting both legacy and slug-prefixed receipts without schema alterations.

### 6.4 Failed Transaction Rollback Guarantees
- Payment recording, booking balance decrement, receipt generation, threshold promotion, and audit logging execute inside a single atomic `DB::transaction()`.
- If an exception is thrown (e.g. financial invariant check `paid + due != total` fails), the entire transaction rolls back cleanly. No orphaned receipt number is reserved or persisted.

---

## 7. Existing SaaS Database Verification & Schema Mapping

An exhaustive read-only inspection of the authoritative database confirms that all SaaS tables exist, are migrated in Batch 1 (`2026_11_15_000001_create_saas_management_and_support_tables.php`), and are actively modeled:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        AUTHORITATIVE SAAS DATABASE VERIFICATION                        │
├──────────────────────┬────────────────────────┬──────────────────┬─────────────────────┤
│ Database Table       │ Eloquent Model         │ Migration Batch  │ Primary Foreign Keys│
├──────────────────────┼────────────────────────┼──────────────────┼─────────────────────┤
│ saas_plans           │ App\Models\SaasPlan    │ Batch 1 (Ran)    │ None (Root catalog) │
│ saas_subscriptions   │ App\Models\SaasSub...  │ Batch 1 (Ran)    │ gym_id, saas_plan_id│
│ saas_invoices        │ App\Models\SaasInvoice │ Batch 1 (Ran)    │ gym_id, saas_sub_id │
│ saas_payments        │ App\Models\SaasPayment │ Batch 1 (Ran)    │ gym_id, saas_inv_id │
│ support_tickets      │ App\Models\Support...  │ Batch 1 (Ran)    │ gym_id, creator_id  │
│ support_ticket_repl..│ App\Models\Support...  │ Batch 1 (Ran)    │ ticket_id, user_id  │
│ audit_logs           │ App\Models\AuditLog    │ Batch 1 (Ran)    │ gym_id, user_id, ...│
└──────────────────────┴────────────────────────┴──────────────────┴─────────────────────┘
```

### Detailed Schema & Constraint Inventory
1. **`saas_plans`:**
   - Columns: `id`, `name`, `code` (unique), `description`, `price_monthly`, `price_quarterly`, `price_yearly`, `setup_fee`, `trial_days`, `currency`, `max_members`, `max_staff`, `max_branches`, `storage_limit_mb`, `has_ai_coach`, `has_custom_domain`, `has_webrtc_kiosk`, `has_api_access`, `features_json`, `status`, `sort_order`, timestamps.
   - Seeded Records: `starter` (₹3,999/mo), `pro` (₹7,999/mo), `enterprise` (₹14,999/mo).
2. **`saas_subscriptions`:**
   - Columns: `id`, `gym_id` (FK gyms, cascade), `saas_plan_id` (FK saas_plans, restrict), `subscription_code` (unique), `billing_interval`, `status` (`trialing`, `active`, `past_due`, `paused`, `cancelled`), `starts_at`, `current_period_starts_at`, `current_period_ends_at`, `trial_ends_at`, `grace_period_ends_at`, `custom_monthly_price`, `assigned_by_user_id` (FK users), `notes`, timestamps.
   - Indexes: `['gym_id', 'status']`, `current_period_ends_at`.
3. **`saas_invoices`:**
   - Columns: `id`, `invoice_number` (unique), `gym_id` (FK gyms), `saas_subscription_id` (FK saas_subscriptions), `billing_period_start`, `billing_period_end`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount`, `paid_amount`, `due_date`, `status` (`draft`, `unpaid`, `paid`, `partially_paid`, `overdue`, `void`), `notes`, timestamps.
   - Indexes: `['gym_id', 'status']`, `due_date`.
4. **`saas_payments`:**
   - Columns: `id`, `payment_reference` (unique), `gym_id` (FK gyms), `saas_invoice_id` (FK saas_invoices), `amount`, `payment_method` (`Bank Transfer`, `Stripe`, `Razorpay`, `Cash`, `UPI`), `transaction_id`, `payment_date`, `status` (`pending_verification`, `verified`, `rejected`, `refunded`), `proof_attachment_url`, `recorded_by_user_id` (FK users), `verified_by_user_id` (FK users), `notes`, timestamps.
   - Indexes: `['gym_id', 'payment_date']`, `status`.
5. **`support_tickets` & `support_ticket_replies`:**
   - Columns: `ticket_number` (unique), `gym_id`, `creator_user_id`, `assigned_to_user_id`, `subject`, `category`, `priority`, `status`, `resolved_at`, timestamps. Replies support `is_internal_note` and file attachments.
6. **`audit_logs`:**
   - Enhanced in Batch 1 with `actor_role`, `impersonated_by_id` (FK users), and `reason` text.

**Zero Duplication Mandate:** Phase 3 will reuse these existing tables and models directly. No duplicate SaaS tables, redundant models, or conflicting migrations will be created.

---

## 8. Master 14-Domain Architecture Deliverable

The following authoritative mapping details all 14 domain modules, their responsibilities, canonical entities, action classes, controllers, and access boundaries:

| # | Domain Module | Context | Responsibility | Canonical Entities Owned | Extracted Actions & Services | Inbound Dependencies | Access Boundary & Scoping |
|---|---|---|---|---|---|---|---|
| **1** | **`Identity`** | Platform Core | Global human credentials, Fortify 2FA, WebAuthn passkeys, sessions, unified authentication. | `User`, `Passkey` | `AuthenticateUserAction`<br>`RegisterGlobalUserAction`<br>`ManagePasskeysAction` | Foundation | Global (No tenant scoping). |
| **2** | **`Tenant`** | Platform Core | Facility master records, onboarding approvals, subdomain/slug routing, operational settings, lifecycle states (`pending`, `active`, `suspended`, `archived`). | `Gym` | `CreateGymAction`<br>`ApproveGymAction`<br>`SuspendGymAction`<br>`UpdateGymSettingsAction`<br>`TenantContext` | `Identity` | Global for Super Admin; Tenant-scoped for Gym Owner. |
| **3** | **`SaasBilling`** | Platform Commerce | B2B SaaS product tiers, subscription lifecycle, quotas/entitlements, B2B invoices, SaaS payment verification. | `SaasPlan`<br>`SaasSubscription`<br>`SaasInvoice`<br>`SaasPayment` | `AssignSaasSubscriptionAction`<br>`RecordSaasPaymentAction`<br>`VerifySaasPaymentAction`<br>`GenerateSaasInvoiceAction` | `Tenant`, `Identity` | Platform-level. Non-tenanted. Super Admin only. |
| **4** | **`Governance`** | Platform Core | Forensic audit trails, Super Admin authorization, cryptographic dual-context support sessions, security posture. | `AuditLog` | `RecordAuditLogAction`<br>`StartSupportSessionAction`<br>`EndSupportSessionAction`<br>`PlatformAuditService` | `Identity`, `Tenant` | Global immutable logging. Read-only for audits. |
| **5** | **`PlatformServices`** | Platform Services | Master exercise catalog (`gym_id IS NULL`), customer support ticketing, announcements, feature flags, health checks. | `SupportTicket`<br>`SupportTicketReply` | `CreateSupportTicketAction`<br>`ReplySupportTicketAction`<br>`ToggleFeatureFlagAction`<br>`ManageMasterExercisesAction` | `Tenant`, `Identity` | Mixed: Tickets scoped to reporting Gym; Master exercises global. |
| **6** | **`Member`** | Gym Operations | Athlete onboarding, personal profiles, member codes (`FF-XXXXX`), QR check-in tokens, emergency contacts, medical constraints. | `MemberProfile` | `CreateMemberAction`<br>`UpdateMemberProfileAction`<br>`DeactivateMemberAction`<br>`RegenerateMemberQrAction` | `Tenant`, `Identity` | Tenant-scoped (`StrictBelongsToTenant`). |
| **7** | **`Staff`** | Gym Operations | Facility staff roster, cryptographic invitation pipeline, role modifications, staff deactivation, employee profiles. | `FacilityInvitation`<br>`EmployeeProfile` | `InviteStaffAction`<br>`ResendInvitationAction`<br>`RevokeInvitationAction`<br>`AcceptInvitationAction`<br>`UpdateStaffRoleAction` | `Tenant`, `Identity` | Tenant-scoped (`StrictBelongsToTenant`). |
| **8** | **`Membership`** | Gym Commerce | Package pricing tiers, member bookings/contracts, Rule B early renewals, Rule A freeze & unfreeze mechanics. | `Package`<br>`Booking`<br>`Category`<br>`MembershipFreeze` | `CreatePackageAction`<br>`UpdatePackageAction`<br>`CreateBookingAction`<br>`RenewMembershipAction`<br>`FreezeMembershipAction`<br>`UnfreezeMembershipAction`<br>`MembershipLifecycleService` | `Tenant`, `Member` | Tenant-scoped (`StrictBelongsToTenant`). |
| **9** | **`Finance`** | Gym Commerce | Member counter payments (POS), `{slug}-REC-XXXX` receipts, PDF generator, refund lifecycle (request, review, execute), ledger exports. | `Payment`<br>`RefundRequest` | `RecordPaymentAction`<br>`RequestRefundAction`<br>`ReviewRefundAction`<br>`AuthorizeRefundAction`<br>`ExportFinanceCsvAction`<br>`ReceiptService`<br>`FinancialService` | `Tenant`, `Member`, `Membership` | Tenant-scoped (`StrictBelongsToTenant`). Strict Option A privacy. |
| **10** | **`Attendance`** | Gym Operations | Reception scanner check-in, desk kiosk check-in, cooldown enforcement, floor occupancy counter, checkout calculation. | `Attendance` | `RecordCheckInAction`<br>`RecordCheckOutAction`<br>`ValidateQrTokenAction` | `Tenant`, `Member`, `Membership` | Tenant-scoped (`StrictBelongsToTenant`). Public Kiosk surface. |
| **11** | **`Operations`** | Gym Operations | Facility lost & found intake/claim verification, staff operational task checklists, member habit tracking. | `LostAndFound`<br>`Task`<br>`Reminder` | `StoreLostItemAction`<br>`ClaimLostItemAction`<br>`ToggleTaskAction` | `Tenant`, `Identity` | Tenant-scoped (`StrictBelongsToTenant`). |
| **12** | **`Fitness`** | Fitness & Coaching | Facility custom exercises, workout routines, preset training splits, interactive set logging, rest timers. | `Exercise` *(gym)*<br>`Workout`<br>`WorkoutExercise` | `CreateWorkoutAction`<br>`LogWorkoutSetAction`<br>`WorkoutRoutineService` | `Tenant`, `Identity` | Tenant-scoped. Blends global master movements with gym presets. |
| **13** | **`Coaching`** | Fitness & Coaching | Explicit trainer-athlete assignments (`trainer_member_assignments`), assigned roster scoping, coaching progress notes. | `TrainerMemberAssignment` | `AssignAthleteAction`<br>`RevokeAthleteAssignmentAction`<br>`GetAssignedRosterAction` | `Tenant`, `Staff`, `Member` | Tenant-scoped (`StrictBelongsToTenant`). Explicit assignment only. |
| **14** | **`Biometrics`** | Fitness & Coaching | Anthropometric measurements ledger, Mifflin-St Jeor engine (BMR, TDEE, macros, BMI), consistency streaks, volume progression. | `Measurement`<br>`Goal`<br>`Streak`<br>`ProgressLog` | `RecordMeasurementAction`<br>`DeleteMeasurementAction`<br>`CalculateMetabolicMetricsAction`<br>`StreakService` | `Tenant`, `Identity`, `Member` | Tenant-scoped (`StrictBelongsToTenant`). Personal member isolation. |

---

## 9. Service, Action & Thin Controller Architecture

Phase 3 systematically extracts procedural code from `DashboardController.php` into dedicated Actions and thin HTTP controllers:

```
app/Modules/
├── Finance/
│   ├── Actions/
│   │   ├── RecordPaymentAction.php       <-- Atomic POS payment + slug receipt + audit
│   │   ├── RequestRefundAction.php       <-- Front desk / member refund case creation
│   │   ├── ReviewRefundAction.php        <-- Manager assigned review
│   │   ├── AuthorizeRefundAction.php     <-- Owner financial approval & execution
│   │   └── ExportFinanceCsvAction.php    <-- Streaming CSV accounting export
│   ├── DTOs/
│   │   ├── PaymentData.php
│   │   └── RefundReviewData.php
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── RecordPaymentController.php
│   │   │   ├── RefundController.php
│   │   │   └── ReceiptController.php
│   │   └── Requests/
│   │       ├── RecordPaymentRequest.php
│   │       └── HandleRefundRequest.php
│   └── Services/
│       ├── FinancialService.php
│       └── ReceiptService.php
```

### Action Extraction Pattern (Exemplary: `RecordPaymentAction`)
```php
namespace App\Modules\Finance\Actions;

use App\Models\Booking;
use App\Models\Payment;
use App\Modules\Finance\DTOs\PaymentData;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RecordPaymentAction
{
    public function __construct(
        private TenantContext $tenantContext,
        private PlatformAuditService $auditService
    ) {}

    public function execute(PaymentData $data, int $actorId): Payment
    {
        return DB::transaction(function () use ($data, $actorId) {
            $lockedBooking = Booking::where('id', $data->bookingId)->lockForUpdate()->firstOrFail();
            $gym = $this->tenantContext->getTenant();
            
            // Generate anti-collision slug receipt
            $receiptNo = "{$gym->slug}-REC-" . strtoupper(bin2hex(random_bytes(4)));

            $payment = Payment::create([
                'gym_id' => $gym->id,
                'booking_id' => $lockedBooking->id,
                'user_id' => $lockedBooking->user_id,
                'receipt_no' => $receiptNo,
                'amount' => $data->amount,
                'payment_method' => $data->paymentMethod,
                'payment_date' => now(),
                'note' => $data->note,
                'recorded_by_user_id' => $actorId,
            ]);

            // Synchronize balance and status
            $newPaid = round($lockedBooking->paid_amount + $data->amount, 2);
            $newBalance = max(0.0, round($lockedBooking->total_amount - $newPaid, 2));
            $lockedBooking->update([
                'paid_amount' => $newPaid,
                'balance_due' => $newBalance,
                'payment_status' => $newBalance <= 0 ? 'full' : 'partial',
            ]);

            $this->auditService->record([
                'gym_id' => $gym->id,
                'user_id' => $actorId,
                'action' => 'payment.recorded',
                'entity_type' => Payment::class,
                'entity_id' => $payment->id,
                'new_values' => ['receipt_no' => $receiptNo, 'amount' => $data->amount],
            ]);

            return $payment;
        });
    }
}
```

---

## 10. Phase 3 Implementation Sequence & Acceptance Criteria

Execution is partitioned into **6 sequential, independently testable steps**:

```mermaid
flowchart LR
    S31["Step 3.1\nFoundation Contracts\n& Slug Receipts"] --> S32["Step 3.2\nGym Commerce\n(Finance & Membership)"]
    S32 --> S33["Step 3.3\nGym Operations\n(Attendance, Staff, Member)"]
    S33 --> S34["Step 3.4\nFitness & Biometrics\n(Workouts, Biometrics)"]
    S34 --> S35["Step 3.5\nPlatform & Super Admin\n(SaasBilling, Governance)"]
    S35 --> S36["Step 3.6\nMonolith Decommission\n& Final Certification"]
```

---

### Step 3.1: Foundational Domain Contracts & Anti-Collision Receipt Engine
- **Scope & Affected Files:**
  - Create `app/Modules/Common/` base contracts and DTO interfaces.
  - Refactor `app/Modules/Finance/Services/FinancialService.php` to generate `{slug}-REC-XXXX`.
  - Update `ReceiptService.php` to parse and render slug-prefixed receipts.
- **Functionality Extracted:** Centralized receipt generation logic extracted from ad-hoc strings into authoritative generator.
- **Preserved Routes & Contracts:** `POST /api/payments`, `GET /receipt/{id}`, `GET /receipt/{id}/pdf`.
- **Database Impact:** Zero schema changes. Uses existing `payments.receipt_no` column.
- **Required Tests:**
  - `tests/Feature/Step31ReceiptPrefixingTest.php`: Assert that payments generate `{slug}-REC-XXXX`, uniqueness holds across concurrent transactions, legacy receipts continue to render, and failed transactions roll back.
- **Rollback Strategy:** Revert `FinancialService.php` receipt generation line to `REC-XXXXXXXX`.
- **Acceptance Criteria:** 100% of newly issued receipts follow `{slug}-REC-XXXX`; zero duplicate collisions; 614 existing tests pass.

---

### Step 3.2: Gym Commerce Modules Extraction (`Membership` & `Finance`)
- **Scope & Affected Files:**
  - `app/Modules/Finance/`: Actions (`RecordPaymentAction`, `RequestRefundAction`, `ReviewRefundAction`, `AuthorizeRefundAction`, `ExportFinanceCsvAction`), Controllers (`RecordPaymentController`, `RefundController`, `FinanceExportController`).
  - `app/Modules/Membership/`: Actions (`CreatePackageAction`, `UpdatePackageAction`, `RenewMembershipAction`, `FreezeMembershipAction`, `UnfreezeMembershipAction`), Controllers (`PackageController`, `MembershipLifecycleController`).
- **Functionality Extracted:**
  - Extract POS payment collection, refund workflows, CSV export from `DashboardController.php`.
  - Extract package store/update/delete, pass renewal, pass freeze/unfreeze from `DashboardController.php`.
- **Preserved Routes & Contracts:**
  - `POST api/payments`, `POST api/refunds/request`, `POST api/refunds/action`, `POST api/refunds/assign`, `GET api/finance/export`.
  - `POST api/packages`, `PUT api/packages/{package}`, `DELETE api/packages/{package}`.
  - `POST api/memberships/renew`, `POST api/memberships/freeze`, `POST api/memberships/unfreeze`.
- **Database Impact:** Zero schema changes.
- **Required Tests:**
  - `tests/Feature/Step32CommerceModulesTest.php`: Verify payment recording, balance updates, Option A refund permissions, package lifecycle, Rule B renewal, and Rule A freeze.
- **Rollback Strategy:** Re-point routes back to `DashboardController` methods.
- **Acceptance Criteria:** Extracted actions handle all commerce flows; Option A permissions verified; 614 baseline tests pass.

---

### Step 3.3: Gym Operations & Staff Extraction (`Attendance`, `Operations`, `Staff`, `Member`)
- **Scope & Affected Files:**
  - `app/Modules/Attendance/`: Actions (`RecordCheckInAction`, `RecordCheckOutAction`), Controller (`AttendanceController`).
  - `app/Modules/Operations/`: Actions (`StoreLostItemAction`, `ClaimLostItemAction`, `ToggleTaskAction`), Controller (`OperationsController`).
  - `app/Modules/Member/`: Actions (`CreateMemberAction`, `UpdateMemberAction`, `DeactivateMemberAction`), Controller (`MemberManagementController`).
  - `app/Modules/Staff/`: Relocate `FacilityStaffController` actions and invitation logic into `app/Modules/Staff/`.
- **Functionality Extracted:**
  - Extract check-in, check-out, member profile CRUD, lost & found CRUD, and daily task toggle from `DashboardController.php`.
- **Preserved Routes & Contracts:**
  - `POST api/check-in`, `POST api/check-out`, `POST api/members`, `PUT api/members/{user}`, `DELETE api/members/{user}`.
  - `POST api/lost-found`, `POST api/lost-found/{item}/claim`, `POST api/tasks/toggle`.
  - `GET api/facility/staff`, `POST api/facility/invitations`, etc.
- **Database Impact:** Zero schema changes.
- **Required Tests:**
  - `tests/Feature/Step33OperationsModulesTest.php`: Fast QR scanner, cooldown limits, kiosk check-ins, member onboarding, staff invitation delegation.
- **Rollback Strategy:** Re-point operational routes back to `DashboardController`.
- **Acceptance Criteria:** Kiosk, reception check-in, member onboarding, and staff delegation operate seamlessly through domain actions.

---

### Step 3.4: Fitness, Biometrics & Coaching Extraction (`Fitness`, `Biometrics`, `Coaching`)
- **Scope & Affected Files:**
  - `app/Modules/Fitness/`: Actions (`LogWorkoutSetAction`, `CreateWorkoutAction`), Controller (`FitnessController`).
  - `app/Modules/Biometrics/`: Actions (`RecordMeasurementAction`, `DeleteMeasurementAction`, `CalculateMetabolicMetricsAction`), Controller (`BiometricsController`).
  - `app/Modules/Coaching/`: Actions (`AssignAthleteAction`, `RevokeAthleteAction`), Controller (`CoachingController`).
- **Functionality Extracted:**
  - Extract workout set logging, measurement logging/deletion from `DashboardController.php`.
  - Integrate `TrainerAssignmentController` logic into `Coaching` module.
- **Preserved Routes & Contracts:**
  - `POST api/workouts/log-set`, `POST api/measurements`, `DELETE api/measurements/{measurement}`.
  - `POST api/facility/trainer-assignments`, `DELETE api/facility/trainer-assignments/{member}`.
- **Database Impact:** Zero schema changes.
- **Required Tests:**
  - `tests/Feature/Step34FitnessBiometricsCoachingTest.php`: Workout set logging, volume calculations, athlete measurement isolation, explicit trainer assignments.
- **Rollback Strategy:** Re-point routes to existing controllers.
- **Acceptance Criteria:** Personal biometrics isolated to athlete; trainer access strictly restricted to assigned athletes.

---

### Step 3.5: Platform & Super Admin Domains Formalization (`Tenant`, `SaasBilling`, `Governance`, `PlatformServices`)
- **Scope & Affected Files:**
  - `app/Modules/Tenant/`: Actions (`ApproveGymAction`, `SuspendGymAction`, `ReactivateGymAction`, `UpdateGymSettingsAction`).
  - `app/Modules/SaasBilling/`: Actions (`AssignSaasSubscriptionAction`, `RecordSaasPaymentAction`, `VerifySaasPaymentAction`, `GenerateSaasInvoiceAction`).
  - `app/Modules/Governance/`: Actions (`StartSupportSessionAction`, `EndSupportSessionAction`, `RecordAuditLogAction`).
  - `app/Modules/PlatformServices/`: Actions (`CreateSupportTicketAction`, `ManageMasterExercisesAction`, `ToggleFeatureFlagAction`).
- **Functionality Extracted:** Super Admin procedural logic from `SuperAdminController` and sub-controllers encapsulated into domain actions.
- **Preserved Routes & Contracts:** All `/super-admin/*` routes and API routes (`api/super-admin/*`) preserved identically.
- **Database Impact:** Zero schema changes. Reuses existing `saas_*`, `support_tickets`, and `audit_logs` tables.
- **Required Tests:**
  - `tests/Feature/Step35PlatformSuperAdminDomainsTest.php`: Super Admin B2B billing, tenant approval/suspension, 30-min support session lifecycle, blocked destructive operations during impersonation.
- **Rollback Strategy:** Revert Super Admin controllers to direct Eloquent operations.
- **Acceptance Criteria:** Super Admin platform domains fully formalized; B2B SaaS revenue completely isolated from gym operations.

---

### Step 3.6: Monolithic Controller Decommissioning, Route Re-binding & Full Certification
- **Scope & Affected Files:**
  - Modernize `app/Http/Controllers/DashboardController.php`: Strip all extracted procedural methods, reducing it to a lean workspace aggregator (< 100 lines) delegating to domain queries.
  - Verify all web routes in `routes/web.php` route cleanly to dedicated domain controllers or clean aggregator methods.
  - Re-verify all dedicated role workspaces (`/workspace/{owner,manager,trainer,member}`), legacy `/dashboard`, public kiosk (`/kiosk`), and public portal (`/gym/{slug}`).
- **Functionality Extracted:** Final retirement of 2,000+ procedural lines from `DashboardController.php`.
- **Preserved Routes & Contracts:** 100% backward compatibility for all web, api, workspace, and kiosk routes.
- **Database Impact:** Zero schema changes.
- **Required Tests:**
  - Full parallel regression battery across the entire application: All 614 baseline tests + all new Phase 3 tests.
  - Production frontend asset build: `npm run build`.
- **Rollback Strategy:** Restore original `DashboardController.php` from Git history.
- **Acceptance Criteria:** `DashboardController.php` is a lightweight orchestrator; 100% test pass rate across all suites; zero Vite build errors.

---

## 11. Explicitly Deferred Functionality (Governed by Future Phases)

To prevent scope creep, the following capabilities are explicitly identified as **architecturally prepared via interfaces but deferred from implementation during Phase 3**:

| Feature / Capability | Governed Phase | Status in Phase 3 |
|---|---|---|
| **Live Stripe Connect / Payment Gateway Webhooks** | **Phase 6** (Commercial SaaS Billing) | Architectural interfaces only (`PaymentGatewayInterface`); mock/manual transfers retained. |
| **Real LLM Inference Gateway (Gemini/OpenAI APIs)** | **Phase 5** (AI Inference Gateway) | Domain prompt boundaries only; background queue jobs deferred. |
| **Physical Kiosk Hardware (Barcode Scanners, Thermal ESC/POS)** | **Phase 7** (Kiosk & POS Hardware) | Software routes retained; physical driver protocols deferred. |
| **Tenant-Aware Async Job Workers & Redis Queues** | **Phase 4** (Async Infrastructure & Queues) | Synchronous / database queue retained; multi-tenant job middleware prepared. |
| **Production WAF, Rate Limiting & High-Availability Launch** | **Phase 8** (Production Readiness) | Deferred to final hardening. |

---

## 12. Risk Assessment, Remaining Decisions & Rollback Matrix

| Risk / Decision Area | Impact | Likelihood | Mitigation Strategy & Proposed Decision |
| :--- | :---: | :---: | :--- |
| **Model Relocation Namespace Breakage** | High | Medium | **Proposed Decision:** Retain canonical models in `app/Models/` with domain traits, OR establish backward-compatible root aliases (`class User extends ...`) so existing migrations, seeders, and tests never break. |
| **Receipt Collision Under Spike Traffic** | Medium | Low | Unique constraint on `payments.receipt_no` enforces database-level rejection; 3-attempt exponential retry in Action ensures zero dropped transactions. |
| **Privilege Leakage During Impersonation** | Critical | Low | `ValidateImpersonationSession` middleware rejects DELETE requests and financial write operations; session auto-expires in 30 minutes; full audit trail recorded. |
| **Accidental Conflation of SaaS and Gym Revenue** | Critical | Low | Separate modules (`SaasBilling` vs `Finance`), separate tables (`saas_payments` vs `payments`), separate controllers, and distinct receipt prefixes (`INV-` vs `{slug}-REC-`). |
| **Regression in 614 Baseline Tests** | High | Low | Run full automated test suite after each step before declaring step completion. |

---

## 13. Architectural Sign-Off & Recommendation

This refined plan establishes complete domain boundaries for both Gym Facility Operations and the FitForge Super Admin Platform while respecting the strict Read-Only First Gate constraint. It directly addresses Identity, Support Sessions, Financial Separation, Receipt Integrity, and SaaS schema mapping.

**Recommendation:** Formally approve this architecture plan to authorize execution of **Phase 3 Step 3.1: Foundational Domain Contracts & Anti-Collision Receipt Engine**.
