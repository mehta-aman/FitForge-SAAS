# FitForge — Phase 0 Step 0.6: Final Authorization Discrepancy Audit

**Audit Date:** 2026-11-19  
**Auditor Role:** Principal Laravel Security Architect, Multi-Tenant SaaS Security Engineer  
**Execution Mode:** STRICTLY READ-ONLY VERIFICATION  
**Scope:** Step 0.6 (Cross-Tenant IDOR Remediation) Implementation Artifacts  
**Status:** **CORRECTIONS REQUIRED**

---

## 1. Executive Summary

This independent audit evaluated the implementation of **Phase 0, Step 0.6 (Cross-Tenant IDOR Remediation)** against the requirements of `docs/architecture/PHASE_0_FINAL_IMPLEMENTATION_PLAN.md`, the Option A Financial RBAC specifications, and the Super Admin Audited Support-Session constraints established in Step 0.5.

While the primary cross-tenant IDOR vulnerabilities across gym owners, regular members, renewals, freezes, and exports have been mitigated, this audit identifies **two critical architectural discrepancies**, **two ambient Super Admin bypasses**, and **six automated test coverage gaps** that must be resolved prior to Step 0.7 authorization.

---

## 2. Files and Methods Inspected

| Component | File Path | Methods / Sections Inspected |
| :--- | :--- | :--- |
| **Receipt Authorization Service** | `app/Modules/Finance/Services/ReceiptService.php` | `authorizeReceiptAccess()`, `compileReceiptData()`, `generateReceiptPdf()` |
| **Unified Controller** | `app/Http/Controllers/DashboardController.php` | `resolveActiveGym()`, `showReceipt()`, `downloadReceiptPdf()`, `storePackage()`, `checkOut()`, `logWorkoutSet()` |
| **Package Form Request** | `app/Http/Requests/StorePackageRequest.php` | `authorize()`, `rules()` |
| **Workout Routine Service** | `app/Modules/Fitness/Services/WorkoutRoutineService.php` | `logSet()` |
| **Routing & Middleware** | `routes/web.php` | `/receipt/{booking}`, `/receipt/{booking}/pdf`, `/api/packages`, `/api/check-out`, `/api/workouts/log-set` |
| **Automated Test Suite** | `tests/Feature/CrossTenantIdorRemediationTest.php` | 15 test implementations and setup fixtures |

---

## 3. Detailed Audit Findings

### Finding 1: Manager Receipt & PDF Exposure Exceeding Option A Least-Privilege Policy
- **Severity:** HIGH / DISCREPANCY
- **Affected Files:**
  - `app/Modules/Finance/Services/ReceiptService.php:71-85`
  - `app/Http/Controllers/DashboardController.php:842-871` (`showReceipt`)
  - `app/Http/Controllers/DashboardController.php:877-902` (`downloadReceiptPdf`)
- **Evidence:**
  In `ReceiptService.php`:
  ```php
  // app/Modules/Finance/Services/ReceiptService.php:71-85
  if ($user->isManager() || $user->role === 'manager') {
      $isAssignedToCase = RefundRequest::withoutTenant()
          ->where('booking_id', $booking->id)
          ->where('assigned_to_user_id', $user->id)
          ->exists();

      if ($isAssignedToCase) {
          if (!$user->gym_id || $user->gym_id === $bookingGymId || $user->gyms()->where('gyms.id', $bookingGymId)->exists()) {
              return; // Grants access to both showReceipt() and downloadReceiptPdf()
          }
      }

      abort(403, 'Access Restricted: Managers may only inspect receipts for cases specifically assigned to them.');
  }
  ```
  In `DashboardController.php`:
  ```php
  // app/Http/Controllers/DashboardController.php:877-902
  public function downloadReceiptPdf(int $bookingId, Request $request, ReceiptService $receiptService): SymfonyResponse
  {
      $user = $request->user();
      ...
      $booking = Booking::withoutTenant()->findOrFail($bookingId);
      $receiptService->authorizeReceiptAccess($user, $booking); // Returns successfully for assigned manager
      ...
      $pdf = $receiptService->generateReceiptPdf($booking, $payId);
      return $pdf->download($filename);
  }
  ```
- **Analysis:**
  1. Under the approved **Option A Financial Shield**, Managers are strictly barred from general financial documents, member payment ledgers, and official downloadable tax invoices/PDFs.
  2. A refund investigation requires inspecting only the refund request itself (the transaction under dispute, refundable balance, and reason) within the refund queue.
  3. By simply returning from `authorizeReceiptAccess()`, a case-assigned manager is granted full authorization to:
     - Execute `GET /receipt/{booking}/pdf` and download the official signed legal PDF invoice (`fitforge-receipt-{booking_number}.pdf`).
     - Execute `GET /receipt/{booking}` and view complete member PII (phone, email, member code), complete booking ledger (`totalAmount`, `totalPaid`, `totalRefunded`, `netPaid`, `balanceDue`), and the complete itemized transaction history of every previous payment made by the member (`$booking->payments`).
  4. In addition, line 78 contains `!$user->gym_id`, which inadvertently allows a manager with a `null` primary `gym_id` to pass the facility boundary check.
- **Required Correction:**
  - Managers must be explicitly forbidden from `downloadReceiptPdf()` (`403 Forbidden`). PDF downloads must be reserved exclusively for the Facility Owner, the Owning Member, and Super Admins holding active support sessions.
  - Receipt inspection for refund reviews must occur within the designated refund review UI (`Step 0.7`) or `showReceipt()` must restrict data returned to managers to exclude unrelated payment history, net ledger totals, and downloadable documents.

---

### Finding 2: Ambient Super Admin Bypass in Package Creation & Silent Fallback to `Gym::first()`
- **Severity:** CRITICAL / DISCREPANCY
- **Affected Files:**
  - `app/Http/Requests/StorePackageRequest.php:11-13`
  - `app/Http/Controllers/DashboardController.php:1051-1054` (`storePackage`)
  - `app/Http/Controllers/DashboardController.php:118-135` (`resolveActiveGym`)
- **Evidence:**
  In `StorePackageRequest.php`:
  ```php
  // app/Http/Requests/StorePackageRequest.php:11-13
  public function authorize(): bool
  {
      $user = $this->user();
      return $user && ($user->can('manage_plans') || $user->can('manage packages') || $user->isOwner() || $user->isSuperAdmin());
  }
  ```
  In `DashboardController.php`:
  ```php
  // app/Http/Controllers/DashboardController.php:1051-1054
  public function storePackage(StorePackageRequest $request): RedirectResponse
  {
      $currentUser = auth()->user();
      if (!$currentUser || (!$currentUser->isOwner() && !$currentUser->can('manage_plans') && !$currentUser->isSuperAdmin())) {
          abort(403, 'Unauthorized. Package creation requires owner or administrative privileges.');
      }

      $gym = $this->resolveActiveGym($request);
      ...
  ```
  In `DashboardController::resolveActiveGym()`:
  ```php
  // app/Http/Controllers/DashboardController.php:57-74
  if ($currentUser && $currentUser->isSuperAdmin()) {
      if ($tenantContext->hasTenant()) {
          return $tenantContext->getTenant();
      }
      $sessionData = session('support_session');
      ...
      if ($gymId && ($expiresAt === 0 || now()->timestamp <= $expiresAt)) {
          ...
          return $supportGym;
      }
      // When support session is absent, execution falls through!
  }
  ...
  // app/Http/Controllers/DashboardController.php:118-135
  // 6. Fallback
  $gym = Gym::first();
  if ($gym) {
      $tenantContext->setTenant($gym);
  }
  return $gym;
  ```
- **Analysis:**
  1. `StorePackageRequest::authorize()` accepts `$user->isSuperAdmin()` unconditionally without checking for an active, unexpired, gym-bound support session.
  2. In `DashboardController::storePackage()`, `$currentUser->isSuperAdmin()` bypasses the authorization guard.
  3. In `DashboardController::resolveActiveGym()`, when a Super Admin lacks an active support session, the method does not throw an exception or abort. Instead, it falls through to **Fallback 6: `$gym = Gym::first()`**.
  4. Consequently, an ambient Super Admin without a support session submitting `POST /api/packages` creates packages inside whichever gym happens to be first in the database (`Gym::first()`).
  5. This violates the core Step 0.5 and Step 0.6 mandates:
     - `isSuperAdmin()` alone must never grant tenant package-management access.
     - Package operations require an active, unexpired support session bound to the target gym.
     - Silent fallback to `Gym::first()` must be removed.
- **Required Correction:**
  - Update `StorePackageRequest::authorize()`: If the user is a Super Admin, require an active support session:
    ```php
    if ($user->isSuperAdmin()) {
        $support = session('support_session');
        return !empty($support['gym_id']) && (empty($support['expires_at']) || now()->timestamp <= $support['expires_at']);
    }
    ```
  - In `DashboardController::storePackage()`: Verify that `$gym` is explicitly resolved from the active tenant/support session.
  - In `DashboardController::resolveActiveGym()`: Remove the silent fallback to `Gym::first()`. Throw `MissingTenantContextException` or abort with `403/404` when context is absent.

---

### Finding 3: Ambient Super Admin Bypass in `WorkoutRoutineService::logSet()`
- **Severity:** MEDIUM / DISCREPANCY
- **Affected Files:**
  - `app/Modules/Fitness/Services/WorkoutRoutineService.php:136-145`
- **Evidence:**
  ```php
  // app/Modules/Fitness/Services/WorkoutRoutineService.php:136-145
  if ($workout && $workout->gym_id) {
      $workoutGymId = (int) $workout->gym_id;
      $userBelongs = ($user->gym_id === $workoutGymId)
          || $user->gyms()->where('gyms.id', $workoutGymId)->exists()
          || \Illuminate\Support\Facades\DB::table('gym_user')->where('gym_id', $workoutGymId)->where('user_id', $user->id)->exists();

      if (!$userBelongs && !$user->isSuperAdmin()) {
          abort(403, 'Access denied. You cannot log workout sets against another facility\'s routine.');
      }
  }
  ```
- **Analysis:**
  `!$user->isSuperAdmin()` unconditionally exempts Super Admins from the facility membership check. An ambient Super Admin without an active support session for `$workoutGymId` can log workout sets against any facility's routine, violating the audited support-session boundary.
- **Required Correction:**
  Replace `!$user->isSuperAdmin()` with a check verifying that the Super Admin possesses an active, unexpired support session targeting `$workoutGymId`.

---

### Finding 4: Ambient Super Admin Bypass in Attendance `checkOut()`
- **Severity:** MEDIUM / DISCREPANCY
- **Affected Files:**
  - `app/Http/Controllers/DashboardController.php:788-814`
- **Evidence:**
  ```php
  // app/Http/Controllers/DashboardController.php:788-800
  if ($caller && !$caller->isSuperAdmin()) {
      $callerBelongs = ($caller->gym_id === $attendance->gym_id)
          || $caller->ownedGyms()->where('gyms.id', $attendance->gym_id)->exists()
          || $caller->gyms()->where('gyms.id', $attendance->gym_id)->exists();

      if (!$callerBelongs) {
          return response()->json([
              'success' => false,
              'message' => 'Cross-tenant attendance modification is prohibited.',
          ], 403);
      }
  }
  ...
  // app/Http/Controllers/DashboardController.php:809-814
  if (!$tenantContext->hasTenant() && $attendance->gym_id) {
      $gym = Gym::find($attendance->gym_id);
      if ($gym) {
          $tenantContext->setTenant($gym);
      }
  }
  ```
- **Analysis:**
  When a Super Admin has no support session, `!$caller->isSuperAdmin()` is false, bypassing line 789. Then line 809 dynamically binds the attendance record's gym to `TenantContext` on the fly, allowing an ambient Super Admin to check out attendance records across arbitrary gyms without a support session.
- **Required Correction:**
  Require Super Admins to hold an active support session for `$attendance->gym_id` before modifying attendance records.

---

## 4. Cross-Tenant Boundary Review (`withoutTenant()`)

The audit reviewed all usages of `withoutTenant()` introduced or modified during Step 0.6:

| Call Location | Target Model | Immediate Authorization Check | Evaluation |
| :--- | :--- | :--- | :--- |
| `WorkoutRoutineService.php:133` | `Workout::withoutTenant()` | Line 138-140: `$userBelongs` verified against user's `gym_id`, `gyms()` relation, and `gym_user` table. | **PASS** (with Finding 3 exception regarding ambient Super Admin) |
| `ReceiptService.php:72` | `RefundRequest::withoutTenant()` | Line 73-75: Scoped to `booking_id === $booking->id` and `assigned_to_user_id === $user->id`. | **PASS** (with Finding 1 exception regarding PDF exposure) |
| `DashboardController.php:784` | `Attendance::withoutTenant()` | Line 790-794: Scoped to caller facility affiliation. | **PASS** (with Finding 4 exception regarding ambient Super Admin) |
| `DashboardController.php:849` | `Booking::withoutTenant()` | Line 852: `ReceiptService::authorizeReceiptAccess()` called immediately. | **PASS** |
| `DashboardController.php:884` | `Booking::withoutTenant()` | Line 887: `ReceiptService::authorizeReceiptAccess()` called immediately. | **PASS** |

Each bypass query is immediately followed by authorization logic before protected state is returned or altered. However, ambient Super Admin bypasses must be tightened as detailed in Findings 1–4.

---

## 5. Test Coverage Gap Inventory

Inspection of `tests/Feature/CrossTenantIdorRemediationTest.php` revealed that the following required negative scenarios are currently missing:

| Scenario | Risk Description | Current Test Coverage Status |
| :--- | :--- | :--- |
| **1. Unassigned Manager Receipt Access** | Manager attempting `GET /receipt/{booking}` when NOT assigned to a refund for that booking. | **MISSING**. No test exercises manager receipt denial. |
| **2. Case-Assigned Manager PDF Download** | Manager assigned to a refund attempting `GET /receipt/{booking}/pdf`. | **MISSING**. No test asserts that managers cannot download receipt PDFs. |
| **3. Super Admin Package Creation Without Support Session** | Super Admin submitting `POST /api/packages` without an active support session. | **MISSING**. `test_unauthorized_package_creation_is_rejected()` only tests a regular member. |
| **4. Super Admin Package Creation Across Different Gym** | Super Admin holding support session for Gym B attempting to create package in Gym A. | **MISSING**. No cross-facility support session test for package creation. |
| **5. Cross-Gym Package Creation Injection** | Owner of Gym A attempting to supply `gym_id = gymB->id` or headers for Gym B in `POST /api/packages`. | **MISSING**. Only `PUT` and `DELETE` on existing packages are tested in test 5. |
| **6. Workout Logging Through Spoofed Tenant Context** | Member or ambient Super Admin logging sets via `POST /api/workouts/log-set` with mismatched tenant headers. | **MISSING**. Header-spoofed or ambient Super Admin workout logging is not tested. |

---

## 6. Required Corrections Plan (For Implementation After Authorization)

1. **`app/Modules/Finance/Services/ReceiptService.php`**:
   - In `authorizeReceiptAccess()`, restrict Manager role access: explicitly disallow managers from PDF generation and general financial documents.
   - Remove `!$user->gym_id` looseness in manager gym check.
2. **`app/Http/Controllers/DashboardController.php`**:
   - In `downloadReceiptPdf()`: Deny managers (`abort(403)`).
   - In `resolveActiveGym()`: Remove fallback to `Gym::first()`. Throw `MissingTenantContextException` or abort with `403` if gym cannot be resolved.
   - In `storePackage()`: Verify caller has active support session if Super Admin, and reject package creation if gym is not explicitly authorized.
   - In `checkOut()`: Disallow ambient Super Admin checkout without an active support session.
3. **`app/Http/Requests/StorePackageRequest.php`**:
   - Require Super Admins to possess an active, unexpired support session targeting the active gym.
4. **`app/Modules/Fitness/Services/WorkoutRoutineService.php`**:
   - Require Super Admins to possess an active support session for `$workoutGymId`.
5. **`tests/Feature/CrossTenantIdorRemediationTest.php`**:
   - Implement the 6 missing negative tests detailed in Section 5.

---

## 7. Final Verdict

### **Verdict: CORRECTIONS REQUIRED**

The Step 0.6 core IDOR hardening resolves major tenant isolation vulnerabilities, but the implementation exceeds least-privilege boundaries for Manager receipts (exposing full PDF documents) and retains ambient Super Admin bypasses with a fallback to `Gym::first()` during package creation.

**Awaiting user authorization before applying any code or test modifications.**
