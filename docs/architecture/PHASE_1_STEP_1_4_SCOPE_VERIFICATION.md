# FitForge — Phase 1 Step 1.4 Scope Verification Report

**Document Reference:** `docs/architecture/PHASE_1_STEP_1_4_SCOPE_VERIFICATION.md`  
**Execution Timestamp:** 2026-11-20T08:35:00+05:30  
**Inspection Mode:** Strictly READ-ONLY Architectural Scope & Plan Verification  
**Authoritative Plan Reference:** `docs/architecture/PHASE_1_IAM_IMPLEMENTATION_PLAN.md`  
**Verification Verdict:** **SCOPE MISMATCH**

---

## 1. Executive Verdict

### **VERDICT: SCOPE MISMATCH — DISCREPANCY REPORTED**

In accordance with Section 2 of the execution prompt:
> *"If the authoritative roadmap describes Step 1.4 differently from this prompt, STOP and report the discrepancy. Do not silently expand or reinterpret the scope."*

A rigorous, read-only architectural verification was conducted comparing the proposed prompt scope (**"Staff Invitation & Multi-Facility Access Delegation"**) against the authoritative Phase 1 execution plan (**`docs/architecture/PHASE_1_IAM_IMPLEMENTATION_PLAN.md`**).

**The verification confirms a significant structural discrepancy:**
1. **Title & Domain Mismatch:** The approved roadmap defines Step 1.4 as **"Global Identity & Multi-Facility Registration Pipeline"** (resolving `users.email` uniqueness blocks across facilities and enforcing authentication status checks).
2. **Phase Reordering / Scope Jump:** The staff invitation workflow requested in the prompt is officially specified as **Step 1.6 ("Staff Invitation, Application & Review Workflow")** in the approved plan.
3. **Dependency Inversion:** In the approved architecture, Step 1.6 explicitly depends on **Step 1.4** (multi-facility user identity linkage) and **Step 1.5** (active facility switcher & session security). Implementing staff invitations prior to multi-facility registration and active session scoping violates the architectural sequencing.

Zero source code, database tables, or test files have been altered. Execution is halted pending explicit project lead resolution.

---

## 2. Approved Step 1.4 Section from the Master Implementation Plan

The authoritative implementation plan (`docs/architecture/PHASE_1_IAM_IMPLEMENTATION_PLAN.md`, lines 139–191) defines Step 1.4 as follows:

```markdown
### Step 1.4: Global Identity & Multi-Facility Registration Pipeline

#### Objective
Enable a single human user (one email identity in `users`) to belong to multiple gym facilities without encountering validation errors, while enforcing active account status checks during authentication.

#### Files & Components Affected
- `app/Http/Controllers/PublicGymPortalController.php` (`join`)
- `app/Http/Controllers/DashboardController.php` (`storeMember`)
- `app/Http/Controllers/GymRegistrationController.php` (`store`)
- `app/Providers/AppServiceProvider.php` (`configureFlexibleAuthentication`)
- `app/Concerns/ProfileValidationRules.php`

#### Dependencies
- Step 1.3 completed.

#### Implementation Specification
1. **Public Gym Portal Multi-Facility Enrollment:**
   In app/Http/Controllers/PublicGymPortalController.php [lines 110–160]:
   - Check if a user with the submitted email already exists:
     - If user exists and is unauthenticated: require password verification or send secure magic verification link to prevent account takeover.
     - If user exists and authenticated: link user to new gym by inserting `gym_user` (`gym_id`, `user_id`, `role = 'member'`, `status = 'approved'`).
     - If user does not exist: create global `User`, `MemberProfile`, and `gym_user`.
   - Prevent duplicate `gym_user` enrollment for the same facility.
2. **Reception Member Registration (`storeMember`):**
   In app/Http/Controllers/DashboardController.php [lines 1220–1250]:
   - Replace `'email' => 'required|email|unique:users,email'` with validation that permits existing global users if they are not already members of this gym:
     - If user exists globally: create `gym_user` record and `MemberProfile` for this gym.
     - If user is already an approved member of this gym: return validation error `"Member is already registered at this facility."`.
3. **Account Status Check in Fortify Authentication:**
   In app/Providers/AppServiceProvider.php [lines 109–118]:
   - Add status guard: reject login if `$user->status !== 'active'`.
   - Log failed login attempt via `PlatformAuditService`.

#### Security Considerations
- Prevents account takeover: an unauthenticated visitor cannot claim an existing email address at a new gym without verifying credentials.
- Suspended global accounts cannot log in to any facility.

#### Data Migration Requirements
- Add composite index on `gym_user(['user_id', 'status'])` if not already present.

#### Acceptance Criteria
- Multi-gym membership functions seamlessly for a single email address.
- Account status enforcement stops suspended users at the authentication gateway.
- Zero regressions on single-gym onboarding flows.
```

---

## 3. Approved Step 1.6 Section from the Master Implementation Plan

In `docs/architecture/PHASE_1_IAM_IMPLEMENTATION_PLAN.md` (lines 252–310), the staff invitation workflow is specified under **Step 1.6**:

```markdown
### Step 1.6: Staff Invitation, Application & Review Workflow

#### Objective
Implement an end-to-end staff onboarding workflow allowing facility owners to invite staff via secure signed email tokens, and establish a restricted "Application Under Review" screen for pending staff.

#### Files & Components Affected
- New Migration: `database/migrations/xxxx_create_gym_staff_invitations_table.php`
- New Model: `app/Models/GymStaffInvitation.php`
- `app/Http/Controllers/DashboardController.php` (or new `StaffManagementController.php`)
- `app/Http/Middleware/EnsureActiveMembership.php`
- `routes/web.php`
- New Inertia Page: `resources/js/pages/auth/application-under-review.tsx`

#### Dependencies
- Step 1.5 completed.

#### Implementation Specification
1. **Database Migration:** Create `gym_staff_invitations` table (`id`, `gym_id`, `invited_by_user_id`, `email`, `role`, `token` sha256, `status`, `expires_at`, `accepted_at`, timestamps).
2. **Staff Invitation Endpoints (Owner-Only):**
   - `GET /api/staff/invitations`: List pending invitations for active gym.
   - `POST /api/staff/invitations`: Create invitation (validates email, role in `['manager', 'trainer', 'floor_staff']`, 72-hour expiry).
   - `DELETE /api/staff/invitations/{invitation}`: Revoke invitation.
3. **Staff Acceptance Flow:**
   - `GET /staff/invitation/{token}`: Validates token hash and expiry; renders acceptance view.
   - `POST /staff/invitation/{token}/accept`: Provisions global user or links existing user with `gym_user.status = 'pending'`.
4. **Restricted "Under Review" Experience:**
   - `EnsureActiveMembership` redirects pending staff to `/application-under-review`.
5. **Owner Staff Approval:**
   - `POST /api/staff/{user}/approve`: Sets `gym_user.status = 'approved'`, assigns Spatie team role.
```

---

## 4. Side-by-Side Comparison Matrix

| Evaluation Dimension | Approved Plan Step 1.4 | Proposed Scope in Prompt | Approved Plan Step 1.6 |
| :--- | :--- | :--- | :--- |
| **Official Title** | `Global Identity & Multi-Facility Registration Pipeline` | `Staff Invitation & Multi-Facility Access Delegation` | `Staff Invitation, Application & Review Workflow` |
| **Primary Domain** | Member multi-facility joining, `users.email` uniqueness relaxation, Fortify login status checks | Staff invitation tokens, single-use token lifecycle, owner-only authorization, role delegation | Staff invitation lifecycle, token hashing, restricted under-review UI, owner approval |
| **Core Entities** | `users`, `gym_user`, `member_profiles` | `gym_staff_invitations`, `gym_user`, `users` | `gym_staff_invitations`, `gym_user`, `users` |
| **New Tables Required** | None (composite index on `gym_user` only) | `gym_staff_invitations` table required | `gym_staff_invitations` table required |
| **Target Controllers** | `PublicGymPortalController`, `DashboardController` (`storeMember`), `GymRegistrationController`, `AppServiceProvider` | Dedicated invitation endpoints / controllers, invitation acceptance UI | `StaffManagementController` / `DashboardController`, invitation acceptance, `EnsureActiveMembership` |
| **Dependencies** | Step 1.3 (Completed) | Step 1.3 (Completed) | Step 1.4 AND Step 1.5 (Active Facility Switcher) |
| **Facility Switcher Handling** | Not in scope | Explicitly deferred ("Do not implement active facility switcher here") | Assumes Step 1.5 facility context switcher is already functional |

---

## 5. Architectural Gap & Dependency Analysis

### 1. Inversion of Foundational Identity Requirements
In the target IAM architecture:
1. An individual human has **one global identity** (`users` table).
2. Joining a facility as either a **member** or a **staff member** requires inserting a record into `gym_user`.
3. If an existing user (e.g. `jane@example.com`, who is already a member at Gym A) is invited to be a trainer at Gym B, the application's current registration and membership pipelines enforce `'email' => 'unique:users,email'`.
4. Without the **Step 1.4 Global Identity & Multi-Facility Registration Pipeline** implemented first, the application's member creation, registration, and user-lookup mechanisms still assume that one email equals exactly one gym.

### 2. Status Enforcement in Authentication (GAP-07)
Step 1.4 in the approved plan resolves **GAP-07**:
In `app/Providers/AppServiceProvider.php` (lines 109–118), Fortify's `authenticateUsing` closure checks email and password, but never checks `$user->status === 'active'`. A suspended user can currently log in. The approved plan addresses this foundational authentication vulnerability in Step 1.4.

### 3. Missing Active Facility Context (Step 1.5)
In the approved plan, Step 1.5 introduces `POST /api/facility/switch` and `EnsureActiveMembership` middleware. When a staff member belongs to multiple gyms (e.g. Manager at Gym A, Trainer at Gym B), how the application determines the active facility context in the session is defined in Step 1.5. Skipping Step 1.5 to implement staff invitations creates operational ambiguity during multi-facility access delegation.

---

## 6. Codebase Inspection Findings

A thorough read-only inspection of the current codebase confirms the exact baseline state:

1. **No Invitation Infrastructure Exists:**
   - There are zero existing invitation migrations, models (`GymStaffInvitation`), controllers, routes, or mailables.
   - Grepping `app/`, `database/`, and `routes/` for `invitation` returns zero matches.
2. **Current `gym_user` Pivot Structure:**
   - Table `gym_user` exists with: `id`, `gym_id`, `user_id`, `role`, `status` (`'pending'`, `'approved'`, `'suspended'`, `'inactive'`), `joined_at`, `approved_by_user_id`, `timestamps`.
   - Unique constraint: `['gym_id', 'user_id']`.
   - Index: `['gym_id', 'status']`.
3. **Current Registration Endpoints Enforce Strict Global Email Uniqueness:**
   - `PublicGymPortalController::join` [L118]: `'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email']`.
   - `DashboardController::storeMember` [L1233]: `'email' => 'required|email|unique:users,email'`.
   - `GymRegistrationController::store` [L41]: `'owner_email' => ['required', 'string', 'email', 'max:255', 'unique:users,email']`.
4. **Current Fortify Authenticator Lacks Status Guard:**
   - `AppServiceProvider::configureFlexibleAuthentication` [L109-118]: Only verifies `Hash::check($request->password, $user->password)`. Does not evaluate `$user->status === 'active'`.

---

## 7. Baseline & Preservation Status

- **Baseline Patch File:** `storage/phase0_pre_hardening_baseline.patch`
- **Expected SHA256:** `f078d37c9e80231c7a051410bfac580654093e64aebc42dc6b49accfe29cc4f2`
- **Verified SHA256:** `f078d37c9e80231c7a051410bfac580654093e64aebc42dc6b49accfe29cc4f2` (**EXACT MATCH**)
- **Git Working Tree:** 0 staged files, 0 commits.
- **Application Files Modified During Verification:** 0 (Strictly read-only inspection).

---

## 8. Resolution Options & Recommendation

To proceed safely without compromising architectural coherence or violating governance protocols, the project lead is requested to select one of two execution paths:

### Option 1 (Recommended — Follow Master Plan Sequence)
- **Execute Step 1.4 as Approved:** Implement **"Global Identity & Multi-Facility Registration Pipeline"** as defined in `docs/architecture/PHASE_1_IAM_IMPLEMENTATION_PLAN.md` lines 139–191.
  - Refactor `PublicGymPortalController::join`, `DashboardController::storeMember`, and `GymRegistrationController::store` to permit multi-gym user linkage.
  - Add the `$user->status === 'active'` check in Fortify `authenticateUsing`.
- **Follow with Step 1.5:** Implement **"Active Facility Context Switcher & Session Security"** (`POST /api/facility/switch`, `EnsureActiveMembership`).
- **Follow with Step 1.6:** Implement **"Staff Invitation, Application & Review Workflow"** with a fully established multi-facility identity and facility-context switching architecture.

### Option 2 (Amended Roadmap — Implement Staff Invitations Directly under Step 1.4)
- Formally authorize the scope adjustment presented in the user request.
- The project lead confirms that **Staff Invitation & Multi-Facility Access Delegation** shall be implemented now under Step 1.4, encompassing:
  - `gym_staff_invitations` migration, model, token hashing, expiration, and revocation.
  - Owner-only invitation creation and role validation (rejecting `owner` and `super_admin`).
  - Single-use invitation acceptance linking or provisioning the global user into `gym_user`.
  - Multi-facility access delegation boundaries (distinct roles across gyms, independent status, no cross-gym privilege bleed).
  - Deferral of the active facility session switcher to a subsequent step.

---

## 9. Conclusion & Stop Condition

In strict accordance with the non-negotiable instruction:
> *"If the authoritative roadmap describes Step 1.4 differently from this prompt, STOP and report the discrepancy. Do not silently expand or reinterpret the scope."*

**Execution is halted.** Awaiting project lead direction on whether to proceed with **Option 1 (Approved Master Plan Step 1.4)** or **Option 2 (Amended Roadmap Scope)**.
