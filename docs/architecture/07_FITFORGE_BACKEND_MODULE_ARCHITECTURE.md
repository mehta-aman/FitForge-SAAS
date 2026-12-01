# FitForge Master Architecture — Backend Modular Architecture & Services
**Document ID:** `ARCH-07-MOD`  
**Classification:** Enterprise Backend Modular Specification  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Models:** 28 Eloquent Models across 14 Domain Modules  

---

## 1. Modular Monolith Architecture Overview

FitForge structures its application backend into a **Domain-Oriented Modular Monolith** under `app/Modules/`. Each module encapsulates its business logic, form validation, policies, and single-purpose action classes while operating on authoritative database models.

```mermaid
flowchart TD
    subgraph CoreFoundations["Platform Core Modules"]
        Identity["Identity Module (User, Fortify, 2FA)"]
        Tenant["Tenant Module (Gym, Subdomains, Branding)"]
        Governance["Governance Module (AuditLog, Super Admin)"]
    end

    subgraph OperationsContext["Gym Operations Context"]
        MemberMod["Member Module (MemberProfile, Onboarding)"]
        StaffMod["Staff Module (EmployeeProfile, Trainer Shifts)"]
        AttendanceMod["Attendance Module (Attendance, Kiosk)"]
        OperationsMod["Operations Module (LostAndFound, Tasks)"]
    end

    subgraph CommerceContext["Commerce & Financial Context"]
        MembershipMod["Membership Module (Package, Booking, Category)"]
        FinanceMod["Finance Module (Payment, RefundRequest, Receipts)"]
        SaasBillingMod["SaaS Billing Module (SaasPlan, SaasSubscription)"]
    end

    subgraph FitnessContext["Fitness & Coaching Context"]
        FitnessMod["Fitness Module (Exercise, Workout, WorkoutExercise)"]
        CoachingMod["Coaching Module (Assigned Clients, Notes)"]
        BiometricsMod["Biometrics Module (Measurement, Goal, Streak)"]
        AiMod["AI Module (Inference Gateways, Plan Prompts)"]
    end

    Identity --> OperationsContext
    Tenant --> OperationsContext
    OperationsContext --> CommerceContext
    OperationsContext --> FitnessContext
    Governance -.-> OperationsContext
    Governance -.-> CommerceContext
    Governance -.-> FitnessContext
```

---

## 2. The 14 Canonical Business Modules

| Module Name | Namespace | Core Models Owned | Primary Domain Responsibility |
| :--- | :--- | :--- | :--- |
| **1. Identity** | `App\Modules\Identity` | `User`, `Passkey` | Global human credentials, Fortify 2FA, session security, password resets. |
| **2. Tenant** | `App\Modules\Tenant` | `Gym`, `GymUser` | Gym master records, slug routing, custom domains, branding tokens, settings. |
| **3. Member** | `App\Modules\Member` | `MemberProfile` | Member onboarding, QR tokens, emergency contacts, medical alerts, profile edits. |
| **4. Staff** | `App\Modules\Staff` | `EmployeeProfile` | Staff hiring, job titles, specializations, hourly/commission compensation rates. |
| **5. Membership** | `App\Modules\Membership` | `Package`, `Booking`, `Category` | Package catalogs, membership subscriptions, contract dates, balances due. |
| **6. Finance** | `App\Modules\Finance` | `Payment`, `RefundRequest` | Immutable payment records, POS collection, multi-stage refund approvals, receipts. |
| **7. Attendance** | `App\Modules\Attendance` | `Attendance` | Kiosk self-check-ins, QR scanner validation, floor occupancy counters. |
| **8. Operations** | `App\Modules\Operations` | `LostAndFound`, `Task`, `Reminder` | Facility lost items, daily staff task checklists, operational maintenance. |
| **9. Fitness** | `App\Modules\Fitness` | `Exercise`, `Workout`, `WorkoutExercise`| Master exercise catalog, custom gym exercises, set/rep logging. |
| **10. Coaching** | `App\Modules\Coaching` | (Coaching relationships) | Trainer client assignments, coaching progress reviews, routine assignments. |
| **11. Biometrics** | `App\Modules\Biometrics` | `Measurement`, `Goal`, `Streak`, `ProgressLog` | Body measurements, weight logs, streaks, fitness calculation formulas. |
| **12. AI** | `App\Modules\AI` | (AI Prompt Templates & Usage) | Asynchronous workout plan generation, structured JSON validation, rate limits. |
| **13. Support** | `App\Modules\Support` | `SupportTicket`, `SupportTicketReply` | Cross-tenant customer support tickets, member inquiries, SLA tracking. |
| **14. Governance** | `App\Modules\Governance` | `AuditLog`, `SaasPlan`, `SaasSubscription` | Super Admin platform console, tamper-evident audit logging, SaaS billing. |

---

## 3. Thin Controllers & Single-Action Use Cases

Controllers are thin coordination layers restricted to under 50 lines of code. Controllers validate, authorize, invoke a single Action, and return Inertia responses.

### Exemplary Controller & Action: `RecordPaymentController` & `ProcessPaymentAction`

```php
// app/Modules/Finance/Http/Controllers/RecordPaymentController.php
namespace App\Modules\Finance\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Modules\Finance\Actions\RecordPaymentAction;
use App\Modules\Finance\DTOs\PaymentData;
use App\Modules\Finance\Http\Requests\RecordPaymentRequest;
use Illuminate\Http\RedirectResponse;

class RecordPaymentController extends Controller
{
    public function __invoke(RecordPaymentRequest $request, RecordPaymentAction $action): RedirectResponse
    {
        $this->authorize('collectPos', Payment::class);

        $dto = PaymentData::fromRequest($request);
        $payment = $action->execute($dto, auth()->id());

        return back()->with('success', "Payment {$payment->receipt_no} recorded successfully.");
    }
}
```

```php
// app/Modules/Finance/Actions/RecordPaymentAction.php
namespace App\Modules\Finance\Actions;

use App\Models\Booking;
use App\Models\Payment;
use App\Modules\Finance\DTOs\PaymentData;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Support\Facades\DB;

class RecordPaymentAction
{
    public function __construct(
        private TenantContext $tenantContext,
        private PlatformAuditService $auditService
    ) {}

    public function execute(PaymentData $data, int $recordedByUserId): Payment
    {
        return DB::transaction(function () use ($data, $recordedByUserId) {
            $gymId = $this->tenantContext->getTenantId();
            $booking = Booking::findOrFail($data->bookingId);

            // Generate tenant-prefixed receipt number to prevent global collision
            $gymSlug = $this->tenantContext->slug();
            $receiptNo = "{$gymSlug}-REC-" . strtoupper(bin2hex(random_bytes(4)));

            $payment = Payment::create([
                'gym_id' => $gymId,
                'booking_id' => $booking->id,
                'user_id' => $booking->user_id,
                'receipt_no' => $receiptNo,
                'amount' => $data->amount,
                'payment_method' => $data->paymentMethod,
                'payment_date' => now(),
                'note' => $data->note,
                'recorded_by_user_id' => $recordedByUserId,
            ]);

            // Update booking balance
            $newPaid = $booking->paid_amount + $data->amount;
            $newBalance = max(0, $booking->total_amount - $newPaid);
            $booking->update([
                'paid_amount' => $newPaid,
                'balance_due' => $newBalance,
                'payment_status' => $newBalance <= 0 ? 'full' : 'partial',
            ]);

            // Tamper-evident audit trail
            $this->auditService->record([
                'gym_id' => $gymId,
                'user_id' => $recordedByUserId,
                'event' => 'payment.recorded',
                'auditable' => $payment,
                'new_values' => ['receipt_no' => $payment->receipt_no, 'amount' => $payment->amount],
            ]);

            return $payment;
        });
    }
}
```

---

## 4. Inter-Module Boundaries & Communication Rules

1. **No Cross-Module Direct Updates:** Module A must never execute `Booking::where(...)->update(...)` directly if it belongs to `MembershipModule`. It must call `MembershipModule`'s exposed action or service.
2. **ACID Transaction Atomicity:** Use cases modifying records across two modules (e.g., creating a `Payment` in Finance and updating `paid_amount` on a `Booking` in Membership) must be executed inside a single `DB::transaction()` block.
3. **Domain Events for Asynchronous Side Effects:** Side effects (sending email receipts, dispatching streak recalculations) must be decoupled using Laravel events: `event(new PaymentRecorded($payment))`.

---

## 5. Mandatory Architecture Governance Sections

### 5.1. Verified Current Implementation
- Current code resides in monolithic folders (`app/Http/Controllers/DashboardController.php`, `app/Models/`).
- `DashboardController.php` contains 628 lines handling multiple unrelated domain workflows.

### 5.2. Proposed Target Architecture
- Transition to 14 domain modules under `app/Modules/`.
- Decompose `DashboardController` into single-action invokable controllers and domain actions.

### 5.3. Unverified Assumptions
- That modular refactoring can be completed without altering external HTTP route signatures.

### 5.4. Decisions Requiring Approval
- **ADR-01:** Approval of modular monolith directory structure under `app/Modules/`.

### 5.5. Dependencies and Risks
- **Risk:** Renaming namespaces during module migration could break existing imports if not refactored systematically.
- **Mitigation:** Execute automated test suite after each module is migrated.
