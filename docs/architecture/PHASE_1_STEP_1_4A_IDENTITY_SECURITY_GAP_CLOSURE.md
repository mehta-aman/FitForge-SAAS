# FitForge — Phase 1 Step 1.4-A: Identity Security Gap Closure Report

**Document Reference:** `docs/architecture/PHASE_1_STEP_1_4A_IDENTITY_SECURITY_GAP_CLOSURE.md`  
**Execution Date:** November 20, 2026  
**Auditor / Architect:** Principal Laravel IAM Security Architect & Multi-Tenant SaaS Security Lead  
**Classification:** IAM Security Audit & Gap Remediation  
**Status:** COMPLETE & VERIFIED  

---

## 1. Executive Summary & Audit Scope

Following the implementation of Phase 1 Step 1.4 (*Global Identity & Multi-Facility Registration Pipeline*), an independent security assessment identified three specific identity security and database safety gaps requiring controlled closure:

1. **Gap A (Global Email Identity Integrity):** Inconsistent email normalization policy across user lifecycles, potential collation friction between MySQL (`utf8mb4_unicode_ci`) and SQLite (`BINARY`), and risk of casing/whitespace duplicate account creation.
2. **Gap B (Existing Account Membership Hijacking):** Risk of account enumeration or unauthenticated cross-facility membership attachment when existing account emails are submitted in public portal or onboarding flows.
3. **Gap C (Database Migration & MySQL Safety Verification):** Need for rigorous schema verification, index cardinality analysis, and rollback safety for the composite index migration added in Step 1.4 (`2026_11_20_000001_add_user_id_status_index_to_gym_user_table.php`).

Under strict authorization boundaries, this remediation was executed without expanding scope beyond these three gaps. All remediations have been verified with 24 dedicated automated feature tests and a full regression test suite of 354 automated tests passing cleanly.

---

## 2. Gap A: Global Email Identity Integrity Analysis & Remediation

### 2.1 Collation & Normalization Friction Analysis
- **MySQL Collation:** In MySQL 8.0, the `users.email` column is typed `varchar(255)` with collation `utf8mb4_unicode_ci`. This collation is case-insensitive and accent-insensitive. Therefore, MySQL naturally treats `User@FitForge.com` and `user@fitforge.com` as duplicates under the unique constraint `users_email_unique`.
- **SQLite In-Memory Collation:** In SQLite automated testing, default text collation is `BINARY` (strictly case-sensitive). Without application-level normalization, SQLite could permit inserting both `user@example.com` and `USER@example.com`, creating divergent environment behaviors.
- **Normalization Standard:** The canonical global identity policy requires that all email addresses are transformed via:
  $$\text{normalized\_email} = \text{strtolower}(\text{trim}((string)\ \$email))$$

### 2.2 User Model Mutator Implementation
To enforce uniform normalization across all write operations (including direct Eloquent assignments, factory creations, seeders, and profile updates), an Eloquent mutator was added to [User.php](file:///Users/amanmehta/Desktop/FitForge/app/Models/User.php#L69-L74):

```php
/**
 * Mutator to ensure email addresses are always lowercase and trimmed.
 */
public function setEmailAttribute($value): void
{
    $this->attributes['email'] = strtolower(trim((string) $value));
}
```

### 2.3 Verification of Controller Endpoints
The following endpoints and controllers were inspected and verified to adhere to canonical email normalization:
1. [PublicGymPortalController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/PublicGymPortalController.php#L148): Enforces `$normalizedEmail = strtolower(trim((string) $validated['email']))`.
2. [DashboardController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/DashboardController.php#L1251): Enforces `$normalizedEmail = strtolower(trim((string) $validated['email']))` during member enrollment.
3. [GymRegistrationController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/GymRegistrationController.php#L57): Enforces `$normalizedOwnerEmail = strtolower(trim((string) $validated['owner_email']))`.
4. [AppServiceProvider.php](file:///Users/amanmehta/Desktop/FitForge/app/Providers/AppServiceProvider.php#L64): Fortify authentication pipeline normalizes `$email = strtolower(trim((string) $request->email))` before database lookup.
5. [ProfileController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/Settings/ProfileController.php#L45): Profile updates check `$request->user()->isDirty('email')`. With the mutator in place, updating an email with casing or whitespace differences that normalize to the same string does not falsely dirty the attribute, preventing accidental invalidation of `email_verified_at`.

### 2.4 Development Database Audit
A comprehensive audit of all 12 existing user records in the development MySQL database was executed. Zero duplicate emails or non-normalized casing instances were detected:
- Total Users Audited: 12
- Unique Case-Sensitive Emails: 12
- Unique Case-Insensitive Lowercase Emails: 12
- Duplicate Normalized Records: 0

---

## 3. Gap B: Existing Account Membership Hijacking Prevention

### 3.1 Threat Vector Analysis
In a multi-facility SaaS architecture, an existing global user account may be associated with multiple facilities (`gym_user`). If an unauthenticated person could supply a victim's email on a gym registration portal or onboarding wizard, two critical security risks arise:
1. **Account Enumeration:** Revealing whether a given email address already possesses an account on the platform (e.g., returning "Password does not match existing account" confirms the account exists).
2. **Membership Hijacking / Cross-Facility Injection:** Associating a victim's identity with an unauthorized facility without the victim's explicit consent and authentication.

### 3.2 Anti-Enumeration & Safe Generic Error Messaging
To prevent account enumeration, both the public gym member registration portal ([PublicGymPortalController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/PublicGymPortalController.php#L174-L178)) and the gym onboarding wizard ([GymRegistrationController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/GymRegistrationController.php#L65-L71)) have been hardened. When an unauthenticated visitor submits an email belonging to an existing account, the system fails closed with an identical generic message:

> *"Unable to complete registration with the provided details. Please check your information or sign in if you already have an account."*

This error is returned under the input key (`email` or `owner_email`), disclosing zero internal state regarding whether the account exists, whether passwords matched, or whether credentials were provided.

### 3.3 Strict Authentication Proof for Multi-Facility Self-Enrollment
Multi-facility enrollment of an existing identity requires strict session authentication matching the subject:
$$\text{auth}()->\text{check}() \land \text{auth}()->\text{user}()->\text{id} === \$existingUser\to\text{id}$$

- If an unauthenticated caller enters an existing email: **Rejected (Generic Error)**.
- If an authenticated user enters someone else's email: **Rejected (Generic Error)**.
- If an unauthenticated caller injects an arbitrary `user_id` parameter into the payload: **Ignored / Rejected (Fail Closed)**.
- If the authenticated user enters their own email: **Permitted**. A new `gym_user` record is provisioned for the secondary facility. The user's existing credentials, password hash, and global role remain 100% immutable.

### 3.4 Administrative / Reception Enrollment Boundary
In [DashboardController.php::storeMember](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/DashboardController.php#L1225):
- **Actor Authorization:** Only authenticated users with `owner`, `manager`, or `super_admin` roles in the active facility may enroll members.
- **Tenant Context Immutability:** The target `gym_id` is derived strictly from `$this->resolveActiveGym($request)` via the authenticated session. Any client-supplied `gym_id` parameter in the request body is discarded and ignored.
- **Package Scoping:** Packages are queried via `Package::where('gym_id', $gym->id)->findOrFail($validated['package_id'])`. An administrator from Gym A cannot reference or enroll a member into a package belonging to Gym B.
- **Credential Preservation:** When an existing user is enrolled into a second facility by reception staff, existing user credentials (`password`, `role`, `approval_status`, `email_verified_at`) are never altered or overwritten.
- **Duplicate Prevention:** If the user already holds a membership at the active facility, the action is rejected with the specific status message (`approved`, `suspended`, `pending`, `inactive`).

---

## 4. Gap C: Database Migration & MySQL Safety Verification

### 4.1 Migration Inspection
The migration [database/migrations/2026_11_20_000001_add_user_id_status_index_to_gym_user_table.php](file:///Users/amanmehta/Desktop/FitForge/database/migrations/2026_11_20_000001_add_user_id_status_index_to_gym_user_table.php) was subjected to deep structural inspection.

```php
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('gym_user', function (Blueprint $table) {
            $table->index(['user_id', 'status'], 'gym_user_user_id_status_index');
        });
    }

    public function down(): void
    {
        Schema::table('gym_user', function (Blueprint $table) {
            $table->dropIndex('gym_user_user_id_status_index');
        });
    }
};
```

### 4.2 MySQL Schema & Index Cardinality Analysis
Inspection of the actual development MySQL database table via `SHOW CREATE TABLE gym_user` and `SHOW INDEX FROM gym_user` revealed:

```sql
CREATE TABLE `gym_user` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `gym_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `role` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'member',
  `status` enum('pending','approved','suspended','rejected','inactive') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'approved',
  `joined_at` timestamp NULL DEFAULT NULL,
  `approved_by_user_id` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `gym_user_gym_id_user_id_unique` (`gym_id`,`user_id`),
  KEY `gym_user_gym_id_status_index` (`gym_id`,`status`),
  KEY `gym_user_user_id_status_index` (`user_id`,`status`),
  KEY `gym_user_approved_by_user_id_foreign` (`approved_by_user_id`),
  CONSTRAINT `gym_user_gym_id_foreign` FOREIGN KEY (`gym_id`) REFERENCES `gyms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `gym_user_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `gym_user_approved_by_user_id_foreign` FOREIGN KEY (`approved_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 4.3 Performance Indexing vs Uniqueness Constraints
- **Index Type:** The `gym_user_user_id_status_index` is a **non-unique composite performance index** (`Non_unique: 1`).
- **Uniqueness Preservation:** The pre-existing unique constraint `gym_user_gym_id_user_id_unique` (`UNIQUE KEY (gym_id, user_id)`) guarantees that a user cannot possess multiple simultaneous membership rows within a single facility.
- **Query Optimization:** The index directly accelerates lookups of the form:
  `SELECT * FROM gym_user WHERE user_id = ? AND status = 'approved'`
  which is the foundational query executed during multi-facility resolution and context switching.
- **Rollback Safety:** Rollback was executed and verified in an isolated environment using `php artisan migrate:rollback --step=1`. The rollback dropped specifically `gym_user_user_id_status_index` without impacting the unique key, primary key, foreign keys, or other composite indexes.

---

## 5. Confirmed Defects & Exact Code Remediations

| Ref | Location | Defect Description | Remediation Applied | Security Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **DEF-1.4A-01** | `app/Models/User.php` | Missing Eloquent attribute mutator for `email`; risk of collation divergence between MySQL and SQLite. | Added `setEmailAttribute($value)` calling `strtolower(trim((string) $value))`. | Ensures uniform normalization across all model write paths. |
| **DEF-1.4A-02** | `app/Http/Controllers/PublicGymPortalController.php` | Unauthenticated portal join attempts could confirm account existence. | Updated line 174-178 to fail closed with generic error: `"Unable to complete registration with the provided details. Please check your information or sign in if you already have an account."` | Closes account enumeration and membership hijacking vectors. |
| **DEF-1.4A-03** | `app/Http/Controllers/GymRegistrationController.php` | Unauthenticated gym onboarding checked password for existing emails, leaking account existence. | Replaced unauthenticated password check with strict `auth()->check() && auth()->user()->id === $existingUser->id` requirement; returns safe generic error for unauthenticated submissions. | Enforces strict authentication for multi-facility owner registration and prevents account enumeration. |

---

## 6. Changed Files Inventory

1. [app/Models/User.php](file:///Users/amanmehta/Desktop/FitForge/app/Models/User.php#L69-L74) — Added `setEmailAttribute` mutator for canonical email normalization.
2. [app/Http/Controllers/PublicGymPortalController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/PublicGymPortalController.php#L171-L178) — Added anti-enumeration generic error message for unauthenticated existing user submissions.
3. [app/Http/Controllers/GymRegistrationController.php](file:///Users/amanmehta/Desktop/FitForge/app/Http/Controllers/GymRegistrationController.php#L62-L72) — Enforced strict authentication proof and generic error messaging for gym onboarding.
4. [tests/Feature/Step14GlobalIdentityAndMultiFacilityRegistrationTest.php](file:///Users/amanmehta/Desktop/FitForge/tests/Feature/Step14GlobalIdentityAndMultiFacilityRegistrationTest.php) — Expanded from 18 to 24 tests covering comprehensive negative security scenarios.

---

## 7. Test Suite Execution & Negative Test Matrix

### 7.1 Step 1.4-A Dedicated Feature Test Suite (`24 Passed, 118 Assertions`)

| Test Method | Category | Scenario / Invariant Verified | Result |
| :--- | :--- | :--- | :--- |
| `test_global_user_identity_can_hold_memberships_in_multiple_gyms` | Positive | Single user holds approved memberships in Gym A and Gym B | **PASS** |
| `test_unauthenticated_visitor_cannot_hijack_existing_user_email` | Negative | Unauthenticated join attempt with wrong password or valid password or extra `user_id` fails with generic error | **PASS** |
| `test_authenticated_user_cannot_enroll_different_users_email_via_portal` | Negative | Authenticated user cannot submit another user's email to join gym | **PASS** |
| `test_authenticated_user_can_enroll_themselves_in_second_gym_via_portal` | Positive | Authenticated user self-enrolls at Gym B; credentials preserved | **PASS** |
| `test_reception_admin_can_enroll_existing_user_into_facility` | Positive | Reception enrolls existing user at Gym B; credentials preserved | **PASS** |
| `test_admin_cannot_enroll_member_already_registered_at_facility` | Negative | Duplicate enrollment at same facility rejected | **PASS** |
| `test_suspended_membership_cannot_be_silently_reactivated_by_re_enrollment` | Negative | Suspended member cannot be silently reactivated at reception | **PASS** |
| `test_unauthorized_user_cannot_register_members_via_admin_api` | Negative | Non-staff user cannot register members via admin API (403) | **PASS** |
| `test_existing_user_can_register_a_second_gym_facility` | Positive | Authenticated owner registers Gym C under existing identity | **PASS** |
| `test_unauthenticated_gym_registration_with_existing_email_fails_with_generic_error` | Negative | Unauthenticated onboarding with existing email rejected with generic error | **PASS** |
| `test_authenticated_user_cannot_register_gym_with_another_users_email` | Negative | User A cannot register gym under User B's email | **PASS** |
| `test_email_normalization_is_case_and_whitespace_insensitive` | Negative | Duplicate registration with mixed casing and spaces rejected | **PASS** |
| `test_user_model_mutator_normalizes_case_and_whitespace` | Positive | User model automatically lowercases and trims email on create/update | **PASS** |
| `test_admin_cannot_inject_cross_tenant_gym_or_package_in_store_member` | Negative | Admin cannot inject cross-tenant `gym_id` or cross-tenant `package_id` | **PASS** |
| `test_suspended_membership_blocks_public_portal_rejoining` | Negative | Suspended member cannot rejoin active gym via portal | **PASS** |
| `test_fortify_authentication_succeeds_for_active_approved_account` | Positive | Active approved account authenticates via Fortify | **PASS** |
| `test_fortify_authentication_fails_for_suspended_user_account` | Negative | Suspended user account blocked by Fortify guard | **PASS** |
| `test_fortify_authentication_fails_for_pending_user_account` | Negative | Pending user account blocked by Fortify guard | **PASS** |
| `test_fortify_authentication_fails_for_rejected_user_account` | Negative | Rejected user account blocked by Fortify guard | **PASS** |
| `test_quick_login_endpoint_enforces_active_and_approved_status` | Negative | Quick login route rejects non-active accounts (403) | **PASS** |
| `test_public_gym_portal_rejects_registration_if_existing_account_is_suspended` | Negative | Portal registration rejects globally suspended user accounts | **PASS** |
| `test_reception_registration_rejects_enrollment_if_existing_account_is_suspended` | Negative | Reception enrollment rejects globally suspended user accounts | **PASS** |
| `test_multi_gym_user_maintains_independent_roles_in_different_gyms` | Positive | User is Manager in Gym A and Member in Gym B; switches cleanly | **PASS** |
| `test_suspended_membership_in_gym_a_does_not_affect_active_membership_in_gym_b` | Positive | Suspended in Gym A fails closed; approved in Gym B succeeds | **PASS** |

### 7.2 Full Application Regression Suite
```bash
php artisan test --parallel
```
- **Total Tests:** 354
- **Passed Tests:** 354
- **Failed Tests:** 0
- **Total Assertions:** 1,788
- **Execution Time:** 12.73s

---

## 8. Security Assessment & Remaining Risks

1. **Anti-Enumeration Integrity:** Unauthenticated endpoints now emit identical validation error strings regardless of whether an email exists or what credentials are provided.
2. **Fail-Closed Boundary:** Without active session authentication as the target user, no existing user identity can be attached to any facility.
3. **Cross-Tenant Parameter Tampering:** All administrative enrollment workflows strictly resolve the active tenant from the authenticated session context, rendering request-body `gym_id` spoofing completely ineffective.
4. **Remaining Phase 1 Milestones:** The application is now fully prepared for **Step 1.5** (*Active Facility Context Switching & Session Security*), which will provide safe runtime switching across verified memberships.

---

## 9. Baseline Integrity Verification

- **Baseline Patch File:** `storage/phase0_pre_hardening_baseline.patch`
- **Expected SHA256:** `f078d37c9e80231c7a051410bfac580654093e64aebc42dc6b49accfe29cc4f2`
- **Computed SHA256:** `f078d37c9e80231c7a051410bfac580654093e64aebc42dc6b49accfe29cc4f2`
- **Match Status:** **EXACT MATCH CONFIRMED**
- **Git Working Tree:** 0 staged files, 0 commits.

---

## 10. Final Step 1.4-A Security Certification Verdict

```
========================================================================================
                           STEP 1.4-A FINAL AUDIT VERDICT                               
========================================================================================
  [X] PASS — ALL THREE IDENTITY SECURITY GAPS VERIFIED AND CLOSED                       
                                                                                        
  Gap A (Email Normalization & Collation):    CLOSED & VERIFIED                         
  Gap B (Membership Hijacking Prevention):     CLOSED & VERIFIED                         
  Gap C (Database Migration & Rollback Safety): VERIFIED & CONFIRMED                      
                                                                                        
  Dedicated Tests: 24 Passed, 0 Failed (118 Assertions)                                 
  Full Regression: 354 Passed, 0 Failed (1,788 Assertions)                              
  Baseline Integrity: Verified (SHA256 intact)                                          
========================================================================================
```
