# FitForge Master Architecture — System Architecture & Modular Design
**Document ID:** `ARCH-02-SYS`  
**Classification:** Enterprise System Architecture  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Application Stack:** Laravel 13.42.0 / PHP 8.4.1 / Inertia.js 3 / React 19 / Database Driver (Queue, Cache, Session)  

---

## 1. Architectural Layers & Boundaries

FitForge implements a **Domain-Oriented Modular Monolith** structured into four clean architectural layers. The design guarantees high cohesion within business domains, low coupling between modules, and portability across database engines.

```mermaid
flowchart TD
    subgraph PresentationLayer["1. Presentation Tier"]
        InertiaControllers["Inertia Page Controllers\n(Workspaces, Super Admin, Kiosk)"]
        InternalWebRoutes["Internal Action Routes\n(CSRF & Session Protected)"]
        ConsoleCommands["Artisan CLI Commands\n(ProcessMembershipFreezes)"]
    end

    subgraph ApplicationLayer["2. Application & Orchestration Tier"]
        FormRequests["Form Requests & DTOs\n(Strict Validation & Normalization)"]
        Policies["Laravel Policies & Capability Gates\n(Contextual & Tenant Validation)"]
        DomainActions["Single-Action Services / Use Cases\n(ProcessPaymentAction, ReviewRefundAction)"]
        JobDispatchers["Queued Jobs & Event Listeners\n(TenantAwareJob Lifecycle)"]
    end

    subgraph DomainLayer["3. Core Domain Tier"]
        DomainModels["Eloquent Domain Models\n(Gym, Booking, Package, Payment, RefundRequest)"]
        DomainServices["Pure Domain Services\n(FitnessMetricsService, StreakService)"]
        DomainEvents["Domain Events\n(MemberCheckedIn, RefundApproved)"]
    end

    subgraph InfrastructureLayer["4. Infrastructure & Persistence Tier"]
        Database[(Relational Database\nDefault: SQLite | Staging/Prod: PostgreSQL/MySQL)]
        SessionStore[(Session Store: Database Driver)]
        CacheStore[(Cache Store: Database Driver with Key Namespacing)]
        QueueStore[(Queue Store: Database Driver Worker)]
        FileStore[(File Storage: Local Disk / S3)]
        ExternalGateways["External Adapters\n(StripePaymentGateway, DomPdfService, AiClient)"]
    end

    PresentationLayer --> ApplicationLayer
    ApplicationLayer --> DomainLayer
    ApplicationLayer --> InfrastructureLayer
    DomainLayer --> InfrastructureLayer
```

---

## 2. Layer Responsibilities & Architectural Constraints

### 2.1. Presentation Layer (`app/Http/Controllers/`, `resources/js/`)
- Ingests HTTP requests, resolves tenant from host or session, and renders Inertia views.
- **Strict Rule:** Controllers must NEVER contain inline SQL, raw model queries spanning multiple domains, or unauthenticated business mutations.
- **Authorization Rule:** Controllers must delegate immediately to Policies via `$this->authorize('action', $model)`.

### 2.2. Application & Orchestration Layer (`app/Modules/*/Actions/`, `app/Policies/`)
- Encapsulates discrete use cases into invokable Action classes (e.g., `RecordPaymentAction`, `ProcessRefundAction`).
- Receives validated FormRequests or Data Transfer Objects (DTOs).
- Coordinates database transactions (`DB::transaction()`) across domain models.

### 2.3. Domain Layer (`app/Models/`, `app/Services/`)
- Represents authoritative business entities (`Gym`, `User`, `MemberProfile`, `EmployeeProfile`, `Booking`, `Package`, `Payment`, `RefundRequest`, `Attendance`).
- Models enforce `StrictBelongsToTenant` for fail-closed query scoping.
- Encapsulates pure domain logic (e.g., `FitnessMetricsService` calculating BMR, TDEE, and macro splits deterministically without side effects).

### 2.4. Infrastructure Layer (`config/`, `app/Services/Gateways/`)
- Adapts third-party SDKs (Stripe, DomPDF, AI providers) behind typed PHP interfaces.
- Manages queue connections, cache stores, session persistence, and local/cloud storage.

---

## 3. High-Priority Workflows & Sequence Diagrams

### 3.1. Tenant Member Kiosk Check-In Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Member as Gym Member
    participant Kiosk as Kiosk Terminal UI
    participant Route as KioskController
    participant Policy as AttendancePolicy
    participant Action as RecordCheckInAction
    participant DB as Relational Database
    participant Queue as Queue Worker (Database/Redis)

    Member->>Kiosk: Enter PIN / Scan Barcode
    Kiosk->>Route: POST /api/check-in {token_or_pin}
    Note over Route: ResolveTenant middleware sets active gym_id
    Route->>Policy: authorize('checkIn', Attendance::class)
    Route->>Action: execute(gym_id, token_or_pin)
    Action->>DB: Query MemberProfile by qr_checkin_token AND gym_id
    alt Profile Not Found or Inactive
        Action-->>Route: Throw InactiveMemberException
        Route-->>Kiosk: 422 Unprocessable (Access Denied: Inactive)
    else Profile Valid & Active Booking Found
        Action->>DB: Insert into attendances (gym_id, user_id, check_in_time, method)
        Action-->>Route: Return CheckInDTO (Name, Streak, Access Granted)
        Route-->>Kiosk: 200 OK (Welcome Screen + Chime)
        Action-->>Queue: dispatch(UpdateStreakJob(user_id, gym_id))
    end
```

### 3.2. Restricted Manager Review & Owner Refund Execution Workflow

In accordance with approved business rules, **Managers cannot approve or execute refunds**. Managers can only be assigned to review specific requests. **Owners hold sole approval and execution authority**.

```mermaid
sequenceDiagram
    autonumber
    actor Manager as Gym Manager
    actor Owner as Gym Owner
    participant UI as Gym Workspace UI
    participant Ctrl as RefundController
    participant Policy as RefundPolicy
    participant Action as ProcessRefundAction
    participant DB as Relational Database

    Note over Manager: Step 1: Manager Reviews Assigned Request
    Manager->>UI: Submit Review Note on Assigned Request (ID: 104)
    UI->>Ctrl: POST /api/refunds/action {id: 104, action: 'review', note: 'Verified injury'}
    Ctrl->>Policy: authorize('reviewAssigned', RefundRequest::class)
    Note over Policy: Checks user is assigned_to_user_id AND gym_id matches
    Ctrl->>DB: Update refund_requests.review_note, status = 'pending_approval'

    Note over Owner: Step 2: Owner Approves & Executes Refund
    Owner->>UI: Click 'Approve & Execute Refund' (ID: 104)
    UI->>Ctrl: POST /api/refunds/action {id: 104, action: 'approve_and_execute'}
    Ctrl->>Policy: authorize('approve', RefundRequest::class)
    Note over Policy: Checks user holds 'refunds.approve' (Owner Only)
    Ctrl->>Action: execute(refund_request_id: 104, actor_id: owner.id)
    Action->>DB: DB::transaction: Lock RefundRequest & Payment
    Action->>DB: Update refund_requests status = 'processed', processed_at = now()
    Action->>DB: Create refund adjustment ledger entry (Preserves original payment)
    Action->>DB: Insert into audit_logs (event: 'refund.executed', gym_id, owner_id)
    Action-->>Ctrl: Success
    Ctrl-->>UI: 200 OK (Refund Completed)
```

---

## 4. Cross-Cutting Infrastructure Concerns

### 4.1. Cache Strategy & Portability
- **Current Verified Configuration:** `CACHE_STORE=database`.
- **Limitation:** In Laravel, `Cache::tags()` is **not supported** by the `database` cache driver and throws a `BadMethodCallException`.
- **Portability Strategy:** To guarantee multi-tenant cache safety across SQLite, MySQL, and PostgreSQL, all tenant cache keys must use deterministic string prefixing:
  ```php
  // Portable Tenant Cache Key Format
  $key = "tenant:{$gymId}:{$entity}:{$id}";
  ```
- If Redis is formally approved and adopted in production, Redis cache tags can be introduced via an infrastructure adapter.

### 4.2. Asynchronous Queue Architecture & Worker Reuse
- **Current Verified Configuration:** `QUEUE_CONNECTION=database` using the `jobs` and `failed_jobs` tables.
- **Worker Context Hygiene:** Laravel CLI queue workers (`queue:work`) reuse PHP processes across jobs. If Worker Process #1 runs a job for Gym A, then runs a job for Gym B, `TenantContext` must be explicitly cleared to prevent cross-tenant contamination:
  ```php
  abstract class TenantAwareJob implements ShouldQueue
  {
      public int $gymId;

      public function middleware(): array
      {
          return [new SetTenantContextJobMiddleware($this->gymId)];
      }
  }
  ```
  The job middleware binds `gymId` before `handle()` and executes `TenantContext::reset()` in the `finally` block.

---

## 5. Mandatory Architecture Governance Sections

### 5.1. Verified Current Implementation
- Monolithic directory structure with models located in `app/Models/`.
- 17 models use `App\Traits\BelongsToTenant`.
- Queue, cache, and session operations run via Laravel database drivers.
- Core business entities: `Gym`, `User`, `MemberProfile`, `EmployeeProfile`, `Package`, `Booking`, `Payment`, `RefundRequest`, `Attendance`.

### 5.2. Proposed Target Architecture
- Group models and single-action use cases into 14 domain modules under `app/Modules/`.
- Implement `TenantAwareJob` base class to safely handle worker process reuse.
- Implement explicit Laravel Policies gating every controller mutation.

### 5.3. Unverified Assumptions
- That asynchronous job throughput on the database queue driver is sufficient for initial launch traffic (<1,000 jobs/hour).
- That production server infrastructure will support Redis if caching or queuing requires horizontal scaling.

### 5.4. Decisions Requiring Approval
- **ADR-09:** Approval of `TenantAwareJob` middleware lifecycle for database queue workers.
- **ADR-06:** Approval of immutable financial transaction ledger (no soft-deletes on `payments`).

### 5.5. Dependencies and Risks
- **Risk:** Failure to clear `TenantContext` during queue worker execution could cause background jobs to leak data across tenants.
- **Mitigation:** Unit and feature tests verifying that `TenantContext` resets between simulated queue job runs.
