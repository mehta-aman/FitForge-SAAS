# FITFORGE PRODUCT DISCOVERY
# 08. Operational Workflow & Business Rule Catalog

- **Document ID:** `FITFORGE-DISC-008`
- **Classification:** Authoritative Business Logic & Operational Rule Catalog
- **Discovery Date:** 2026-11-11
- **Source Authority:** Extracted from Codebase A procedural handlers (`membership_engine.php`, `security.php`), Codebase B controllers, and FitForge architectural specifications.

---

## 1. Workflow 1: Tenant Resolution & Request Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Client as Browser / Mobile Client
    participant Router as ResolveTenant Middleware
    participant Tenant as TenantContext Singleton
    participant Scope as TenantScope (Global)
    participant App as Inertia Controller

    Client->>Router: GET https://metro.fitforge.app/dashboard
    Router->>Router: Parse Subdomain ("metro")
    alt Subdomain Not Found in gyms table
        Router-->>Client: 404 Not Found [FAIL-CLOSED]
    else Gym status == 'suspended'
        Router-->>Client: 403 Forbidden [FAIL-CLOSED]
    else Gym is Active
        Router->>Tenant: set(Gym)
        Router->>Router: Spatie setPermissionsTeamId(Gym.id)
        Router->>Scope: Bind active gym_id
        Router->>App: Proceed to Route Controller
        App-->>Client: Render Inertia Page with Tenant CSS Tokens
    end
```

### Business Rules:
1. **BR-TEN-001 (Fail-Closed Default):** Any request with an unmapped subdomain or invalid slug terminates immediately with HTTP 404. It must never fall back to a default gym or platform root.
2. **BR-TEN-002 (Suspension Lockdown):** If a gym account is suspended by Platform Super Admin, all inbound requests return HTTP 403.
3. **BR-TEN-003 (Header Precedence in Production):** In `APP_ENV=production`, the HTTP `Host` header is the sole determinant of tenant identity. `X-Gym-Slug` headers and `?tenant=` parameters are strictly ignored.

---

## 2. Workflow 2: Dual-Portal Authentication & Password Upgrade Bridge

```mermaid
sequenceDiagram
    autonumber
    actor User as Member or Staff
    participant Auth as AuthenticatedSessionController
    participant Bridge as LegacyHashUserProvider
    participant DB as fitforge_dev Database

    User->>Auth: POST /login { email, password }
    Auth->>Bridge: validateCredentials(User, credentials)
    Bridge->>Bridge: 1. Hash::check(plain, stored_hash) [Bcrypt Check]
    alt Bcrypt Matches
        Bridge-->>Auth: return true
    else Bcrypt Failed
        Bridge->>Bridge: 2. Check regex /^[a-f0-9]{32}$/i
        alt Matches 32-char Hex MD5
            Bridge->>Bridge: 3. hash_equals(stored_hash, md5(plain))
            alt MD5 Matches
                Bridge->>DB: UPDATE users SET password = Hash::make(plain)
                Bridge->>DB: INSERT INTO audit_logs (action: 'auth.legacy_md5_upgraded')
                Bridge-->>Auth: return true [Transparent Upgrade]
            else MD5 Mismatch
                Bridge-->>Auth: return false
            end
        else Not MD5
            Bridge-->>Auth: return false
        end
    end
    Auth->>Auth: Evaluate User Roles in Active Tenant
    alt User is Owner / Manager
        Auth-->>User: Redirect to /admin/dashboard
    else User is Coach
        Auth-->>User: Redirect to /coach/dashboard
    else User is Member
        Auth-->>User: Redirect to /portal/dashboard
    end
```

### Business Rules:
1. **BR-AUTH-001 (Zero Lockout):** Migrated members with legacy unsalted MD5 passwords authenticate without password reset friction.
2. **BR-AUTH-002 (Single-Use MD5 Lifespan):** Upon first successful MD5 login, the password is encrypted with Bcrypt (`cost=12`) and the MD5 digest is permanently overwritten.
3. **BR-AUTH-003 (Role-Directed Routing):** Post-login redirection is dynamically determined by the user's Spatie role within the active gym tenant.

---

## 3. Workflow 3: Staff Registration & Approval Queue

```mermaid
sequenceDiagram
    autonumber
    actor Applicant as Prospective Staff
    participant Controller as RegisteredUserController
    participant DB as fitforge_dev
    actor Owner as Gym Owner

    Applicant->>Controller: POST /register { account_type: "staff", requested_role: "trainer" }
    Controller->>DB: INSERT INTO users (credentials)
    Controller->>DB: INSERT INTO gym_user (status: 'pending')
    Applicant->>Applicant: Attempts access to /admin
    Applicant-->>Applicant: EnsureApproved Middleware redirects to /awaiting-approval
    Owner->>DB: Reviews pending staff list in /admin/workforce
    Owner->>DB: Clicks "Approve" -> gym_user.status = 'approved', Spatie assignRole('trainer')
    Applicant->>Applicant: Refresh -> Access granted to /coach
```

### Business Rules:
1. **BR-STAFF-001 (Quarantine on Registration):** Staff accounts default to `approval_status = 'pending'` and are blocked from all administrative and coaching endpoints.
2. **BR-STAFF-002 (Rejection Disposal):** If the gym owner rejects a staff application, all active sessions for that user at that gym are terminated.

---

## 4. Workflow 4: Membership Pass State Machine

FitForge manages member access through an automated pass lifecycle state machine:

```
                  ┌────────────────────────┐
                  │ Member Books Package   │
                  └───────────┬────────────┘
                              │
             Has active pass? │
             ┌────────────────┴────────────────┐
          NO │                                 │ YES (Early Renewal)
             ▼                                 ▼
   ┌───────────────────┐             ┌───────────────────┐
   │      ACTIVE       │             │     SCHEDULED     │
   │ start: now        │             │ start: active.end │
   │ end: start + dur  │             │ end: start + dur  │
   └─────────┬─────────┘             └─────────┬─────────┘
             │                                 │
     Pass Expiration                   Current pass ends
             │                                 │
             ▼                                 ▼
   ┌───────────────────┐             ┌───────────────────┐
   │      EXPIRED      │◄────────────┤ Transitions to    │
   │ check-in blocked  │             │ ACTIVE            │
   └───────────────────┘             └───────────────────┘
             ▲
             │ Freeze duration expires
   ┌─────────┴─────────┐
   │      FROZEN       │
   │ medical / travel  │
   │ end_date extended │
   └───────────────────┘
```

### Business Rules:
1. **BR-MEMB-001 (Early Renewal Queueing):** If a member purchases a new membership plan while holding an active pass, the new pass is created with status `scheduled`. Its start date is automatically calculated as `active_pass.end_date + 1 day`.
2. **BR-MEMB-002 (Midnight Expiration Engine):** A scheduled midnight job (`artisan memberships:reconcile`) transitions expired passes to `expired` and activates queued `scheduled` passes.
3. **BR-MEMB-003 (Freeze Date Extension):** Freezing a pass shifts the pass `end_date` forward by the exact number of days between `freeze_start` and `freeze_end`.

---

## 5. Workflow 5: Cash Flow, Partial Installments & Dues

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Gym Owner
    participant Ledger as PaymentController
    participant DB as fitforge_dev

    Owner->>Ledger: POST /admin/finance/collect { booking_id, amount: 2000, method: 'Cash' }
    Ledger->>DB: INSERT INTO payment_transactions (amount, method, collected_by)
    Ledger->>Ledger: Calculate total_paid = SUM(payment_transactions.amount)
    Ledger->>Ledger: Calculate remaining_dues = plan_price - total_paid
    alt remaining_dues == 0
        Ledger->>DB: UPDATE bookings SET payment_status = 'paid'
    else remaining_dues > 0
        Ledger->>DB: UPDATE bookings SET payment_status = 'partial'
    end
    Ledger-->>Owner: Updated transaction receipt with remaining balance
```

### Business Rules:
1. **BR-FIN-001 (Owner-Only Payment Collection):** Only `gym_owner` may log payments and collect installments.
2. **BR-FIN-002 (Dynamic Balance Integrity):** Outstanding dues are calculated as `plan_price - SUM(payments)`. A booking cannot transition to `paid` until dues reach zero.
3. **BR-FIN-003 (Immutable Transactions):** Once recorded, a payment transaction can never be edited or deleted. Corrections must be handled via formal refund reversal records.

---

## 6. Workflow 6: Option A Restricted Refund Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Manager as Operations Manager
    participant Queue as RefundWorkflowService
    actor Owner as Gym Owner
    participant Audit as PolicyAuditLog

    Manager->>Queue: POST /admin/refunds/request { payment_id, refund_amount, reason }
    Queue->>Queue: Validate: refund_amount <= payment.amount
    Queue->>Queue: Record tblrefund_requests (status: 'pending', requested_by: Manager.id)
    Queue-->>Manager: Refund case submitted for Owner Review
    Owner->>Queue: Reviews /admin/finance/refunds queue
    alt Owner Approves
        Owner->>Queue: POST /admin/finance/refunds/{id}/disburse
        Queue->>Queue: Record refund transaction in payment_transactions (negative amount)
        Queue->>Audit: Record policy_audit_log (action: 'refund.approved', approved_by: Owner.id)
        Queue->>Queue: Update member pass refundable balance
        Queue-->>Owner: Refund disbursed successfully
    else Owner Rejects
        Owner->>Queue: POST /admin/finance/refunds/{id}/reject { rejection_reason }
        Queue->>Queue: Update status: 'rejected'
        Queue-->>Manager: Case rejected with owner notes
    end
```

### Business Rules:
1. **BR-REF-001 (Strict Manager Payout Prohibition):** Operations Managers are strictly barred from executing financial disbursals. Attempting direct refund execution returns HTTP 403 Forbidden.
2. **BR-REF-002 (Assigned Case Isolation):** Managers can view only refund cases explicitly assigned to them or pending within their queue; they cannot browse general payment ledgers or gross revenue totals.
3. **BR-REF-003 (Refund Ceiling):** A refund amount cannot exceed the cumulative non-refunded amount paid on that booking.

---

## 7. Workflow 7: Contactless QR Attendance & Cooldown Guard

```mermaid
sequenceDiagram
    autonumber
    actor Member as Gym Member
    participant Scanner as Mobile HTML5 Camera Scanner
    participant Engine as AttendanceSecurityService
    participant Cache as Redis Atomic Lock
    participant DB as fitforge_dev

    Member->>Scanner: Points camera at Gym QR Poster
    Scanner->>Engine: POST /portal/attendance/scan { qr_token: "gym_uuid_token" }
    Engine->>Engine: Validate Member has 'active' pass
    alt Pass is Expired or Frozen
        Engine-->>Member: 422 Unprocessable ("Check-in denied: Membership pass is not active")
    else Pass is Active
        Engine->>Cache: Check lock: "attendance:cooldown:{user_id}"
        alt Lock Exists (Scanned < 10 minutes ago)
            Engine-->>Member: 429 Too Many Requests ("Already checked in at 08:15 AM. 10-minute cooldown active.")
        else Lock Free
            Engine->>Cache: Set lock: "attendance:cooldown:{user_id}" with TTL 600 seconds
            Engine->>DB: INSERT INTO attendances (user_id, gym_id, checkin_time, method: 'qr_scan')
            Engine-->>Member: 200 OK ("Welcome to FitForge! Check-in confirmed.")
        end
    end
```

### Business Rules:
1. **BR-ATT-001 (Active Pass Requirement):** Member must hold an `active` pass in `member_passes`. Expired, scheduled, or frozen passes are rejected at the scanner.
2. **BR-ATT-002 (10-Minute Anti-Double-Tap):** Atomic Redis lock enforces a 10-minute cooldown per member to eliminate accidental duplicate check-in records.
3. **BR-ATT-003 (Streak Increment):** Successful check-in automatically evaluates and increments the member's consecutive visit streak in `streaks`.

---

## 8. Workflow 8: Active Workout Logging & Rest Timers

```mermaid
sequenceDiagram
    autonumber
    actor Athlete as Gym Member
    participant View as ActiveWorkoutTracker (React)
    participant Timer as RestCountdownTimer
    participant API as WorkoutLogController

    Athlete->>View: Clicks "Start Workout" on today's routine
    View->>View: Initializes session timer (00:00:00)
    Athlete->>View: Completes Set 1 of Bench Press (checks checkbox, inputs 80kg x 8 reps)
    View->>Timer: Auto-starts rest countdown (e.g. 90 seconds)
    Timer-->>Athlete: Audio chime & haptic buzz when timer reaches 00:00
    Athlete->>View: Clicks "Finish Workout"
    View->>API: POST /portal/workout/log { workout_id, duration_minutes, sets_data }
    API->>API: Calculate total_volume = SUM(weight * reps)
    API-->>Athlete: Workout Summary Modal (Total Volume: 6,400 kg, New PR on Bench Press!)
```

### Business Rules:
1. **BR-FIT-001 (Draft Persistence):** Unfinished workout sessions are auto-saved in browser `localStorage` to prevent data loss if the member switches apps or loses signal.
2. **BR-FIT-002 (Volume Calculation):** Total volume is dynamically calculated as `SUM(weight * reps)` for all completed sets.
3. **BR-FIT-003 (Personal Record Detection):** If a logged set exceeds the member's historical max weight or 1RM calculation for that exercise, the system issues a Personal Record badge.
