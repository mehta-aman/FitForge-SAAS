# GRANULAR END-TO-END LEGACY WORKFLOW CATALOG
## Detailed Operational Specifications for All 58 FitForge SaaS Workflows

- **Document ID:** `FITFORGE-BLUEPRINT-02`
- **Assessment Scope:** Exhaustive Specification of Every Operational Workflow Across Legacy Sources A and B
- **Architecture Standard:** Multi-Tenant Modular Monolith (Laravel 12 / React 19 Inertia)
- **Status:** READ-ONLY SPECIFICATION COMPLETE

---

## 1. Domain 1: SaaS Platform & Tenant Lifecycle

### WF-01: Commercial Showcase & ROI Exploration
- **Actor:** Prospective Gym Owner / Public Visitor
- **Route:** `GET /` (Base domain `fitforge.app`)
- **Workflow:**
  1. Visitor lands on commercial marketing homepage.
  2. Explores interactive feature cards: Pass Lifecycle, QR Attendance, Glass Member Experience, Option A Staff RBAC, Community Lost & Found.
  3. Interacts with dynamic ROI calculator sliders: adjustments to active member count ($N$) and average monthly fee ($F$) compute projected monthly revenue recovery:
     $$\text{Recovered Revenue} = N \times F \times 0.08$$
  4. Clicks primary CTA "Register Your Gym" redirecting to `GET /register-gym`.

### WF-02: Gym Registration Application & Validation
- **Actor:** Prospective Gym Owner
- **Route:** `GET /register-gym` $\rightarrow$ `POST /register-gym`
- **Workflow:**
  1. Gym owner fills onboarding wizard:
     - Facility Info: `name`, desired `slug` (validated asynchronously for alphanumeric uniqueness), `address`, `phone`, `email`.
     - Owner Credentials: `owner_name`, `owner_email`, `password`, `password_confirmation`.
     - Preferences: `currency` (`$`, `₹`, `€`, `£`), `brand_color` (hex color picker), `logo` (image file up to 2MB).
  2. Form Request executes validation.
  3. Creates record in `gyms` with `status = 'pending_approval'`.
  4. Stores unverified initial user account in `users` with `approval_status = 'pending'`.
  5. Redirects to `/register-gym/success` with pending approval guidance.

### WF-03: Super Admin Evaluation & Approval
- **Actor:** Platform Super Admin
- **Route:** `GET /super-admin/gyms` $\rightarrow$ `POST /super-admin/gyms/{gym}/approve`
- **Workflow:**
  1. Super Admin inspects pending gym queue.
  2. Verifies legitimacy of applicant facility and contact details.
  3. Clicks **Approve**.

### WF-04: Automated Tenant Provisioning & Default Seeding
- **Actor:** Automated System (triggered by Super Admin Approval)
- **Workflow:**
  1. Updates `gyms.status` to `'active'`.
  2. Generates unique cryptographically secure 64-character `qr_token` for gym check-in posters:
     $$\text{qr\_token} = \text{bin2hex(random\_bytes(32))}$$
  3. Seeds tenant Spatie roles within team context (`team_id = gym.id`): `owner`, `manager`, `trainer`, `floor_staff`.
  4. Links Owner user to `gym_user` pivot with `role = 'owner'`.
  5. Assigns default permission matrix: Owner gets all permissions; Manager gets operational permissions with Option A Financial Shield.
  6. Dispatches welcome onboarding email containing custom portal URL: `https://{slug}.fitforge.app/login`.

### WF-05: Gym Application Rejection & Notification
- **Actor:** Platform Super Admin
- **Route:** `POST /super-admin/gyms/{gym}/reject`
- **Workflow:**
  1. Super Admin selects **Reject**, requiring a mandatory rejection reason (min 10 characters).
  2. Updates `gyms.status = 'rejected'` and writes `rejection_reason`.
  3. Dispatches automated rejection explanation email to applicant.

### WF-06: Tenant Configuration & Brand Customization
- **Actor:** Gym Owner
- **Route:** `GET /admin/settings` $\rightarrow$ `PATCH /admin/settings`
- **Workflow:**
  1. Owner configures core gym settings: brand color, logo upload, business hours, emergency phone, contact email.
  2. Configures initial deposit policy:
     - `min_initial_payment_type`: `'percentage'` or `'fixed'`.
     - `min_initial_payment_val`: Decimal value (e.g., 50.00% or $50.00).
  3. Configuration saved to `gyms` columns and settings JSON with audit log entry.

---

## 2. Domain 2: Member Acquisition & Pass Management

### WF-07: Public Gym Portal Exploration & Package Filtering
- **Actor:** Walk-In Visitor / Prospective Member
- **Route:** `GET /` (on `{slug}.fitforge.app`) or `GET /gyms/{slug}`
- **Workflow:**
  1. Visitor views branded gym portal displaying gym hero banner, address, hours, amenities.
  2. Explores live pricing grid grouped by category (General Fitness, CrossFit, Personal Training).
  3. Filters packages by duration: 1 Month, 3 Months, 6 Months, Annual.
  4. Package card displays transparent pricing breakdown:
     $$\text{Net Payable} = \max(0, (\text{Base Price} + \text{Registration Fee}) - \text{Discount})$$
  5. Clicks "Join Now" or "Book Pass" on desired tier.

### WF-08: Member Account Self-Registration
- **Actor:** Prospective Member
- **Route:** `GET /register` $\rightarrow$ `POST /register`
- **Workflow:**
  1. Member enters: `first_name`, `last_name`, `email`, `mobile`, `gender`, `birthdate`, `password`.
  2. Validates uniqueness of `(gym_id, email)` composite key.
  3. Creates `User` account with `role = 'member'`, `approval_status = 'approved'`, and generates unique member QR check-in token:
     $$\text{qr\_checkin\_token} = \text{hash('sha256', uid . gym\_id . salt)}$$
  4. Creates `member_profiles` record.
  5. Authenticates session and routes to checkout.

### WF-09: Package Selection, Discount Application & Net Payable Calculation
- **Actor:** Member / Front Desk Staff
- **Workflow:**
  1. System queries selected package and active promotional discounts.
  2. Computes line items:
     - Base Plan Price ($P$)
     - One-Time Registration Fee ($R$)
     - Active Discount ($D$)
     - Net Payable ($N = \max(0, P + R - D)$).

### WF-10: Online Checkout (Stripe / Webhook Handling)
- **Actor:** Member
- **Route:** `POST /member/checkout/online`
- **Workflow:**
  1. Generates Stripe Checkout Session with metadata (`gym_id`, `user_id`, `package_id`).
  2. Member completes payment on hosted gateway.
  3. Stripe dispatches `checkout.session.completed` webhook.
  4. System transaction:
     - Creates `bookings` record with `paid_amount = N`, `balance_due = 0.00`, `status = 'active'`.
     - Records `payments` transaction record with sequential receipt number `RCP-{YEAR}{MONTH}-{HEX4}`.
     - Sets `start_date = CURRENT_DATE` and `expire_date = CURRENT_DATE + duration_months`.
     - Grants immediate facility access.

### WF-11: Front Desk Fast Enrollment & Partial Deposit
- **Actor:** Front Desk Staff / Manager / Owner
- **Route:** `POST /admin/members/enroll`
- **Workflow:**
  1. Staff selects existing or enters new member details.
  2. Selects package and specifies initial deposit amount collected at reception (cash, card, UPI).
  3. Verifies collected amount does not exceed net payable:
     $$\text{deposit} \le \text{total\_amount}$$
  4. Computes initial balance due:
     $$\text{balance\_due} = \text{total\_amount} - \text{deposit}$$
  5. Executes atomic database transaction creating User, MemberProfile, Booking, and Payment record.
  6. Evaluates Rule C Gate (WF-12).

### WF-12: Rule C Minimum Initial Payment Gate Evaluation
- **Actor:** Automated Engine (`AccessEligibilityService`)
- **Workflow:**
  1. Queries gym's active initial payment policy ($T_{\text{type}}, T_{\text{val}}$).
  2. Calculates required threshold:
     - If fixed: $T_{\text{req}} = \min(\text{total\_amount}, T_{\text{val}})$
     - If percentage: $T_{\text{req}} = \min(\text{total\_amount}, \text{round}(\text{total\_amount} \times (T_{\text{val}} / 100), 2))$
  3. Compares net allocated payments against threshold:
     - If $\text{net\_paid} \ge T_{\text{req}}$: Pass status set to `'active'`. Member is eligible for door check-in (`ACCESS_GRANTED`).
     - If $\text{net\_paid} < T_{\text{req}}$: Pass status set to `'pending'`. Door access is restricted (`INITIAL_THRESHOLD_UNMET`).

### WF-13: Rule B Early Renewal Chaining
- **Actor:** Member / Staff
- **Route:** `POST /admin/members/{user}/renew`
- **Workflow:**
  1. Evaluates current pass status:
     - **Pre-Expiry Renewal ($E \ge \text{today}$):** New pass `start_date` is chained directly to `original_expiry_date + 1 day`. New pass status set to `'scheduled'`. Member preserves 100% of remaining prepaid days.
     - **On-Expiry Renewal ($E == \text{today}$):** New pass starts `tomorrow`.
     - **Post-Expiry Renewal ($E < \text{today}$):** Pass has already lapsed. New pass starts `today` with status `'active'`.
  2. Computes new `expire_date = start_date + duration_months`.
  3. Records renewed booking record linked to user.

### WF-14: Rule A Membership Hold / Freeze Action
- **Actor:** Manager / Owner
- **Route:** `POST /admin/memberships/{booking}/freeze`
- **Workflow:**
  1. Validates pass is currently `'active'` and not already frozen.
  2. Accepts `freeze_start_date` (defaults to today), optional `expected_resume_date`, and mandatory `reason` (Medical, Vacation, Injury).
  3. Updates pass status from `'active'` to `'frozen'`.
  4. Inserts immutable record into `membership_freezes`.
  5. Immediately blocks door check-in (`MEMBERSHIP_FROZEN`).

### WF-15: Manual Unfreeze with Ceiling Rounding & Expiry Extension
- **Actor:** Staff / Member Request
- **Route:** `POST /admin/memberships/{booking}/unfreeze`
- **Workflow:**
  1. Validates pass is currently `'frozen'`.
  2. Calculates exact days elapsed in freeze:
     $$\Delta t = \text{current\_timestamp} - \text{freeze\_start\_timestamp}$$
     $$\text{extended\_days} = \max\left(1, \left\lceil \frac{\Delta t}{86400} \right\rceil\right)$$
  3. Calculates new expiration date relative to original expiry date:
     $$\text{new\_expire\_date} = \text{original\_expire\_date} + \text{extended\_days}$$
  4. Updates pass status back to `'active'`, increments `freeze_count`, closes freeze record with `resumed_at = now()`, and writes audit log.

### WF-16: Scheduled Auto-Unfreeze (`membership:process-freezes`)
- **Actor:** System Scheduler (Cron / Artisan Console)
- **Command:** `php artisan membership:process-freezes`
- **Workflow:**
  1. Queries all active freezes where `expected_resume_date <= CURRENT_DATE`.
  2. For each record, applies Rule A math with ceiling rounding and extends pass expiry.
  3. Re-activates pass idempotently. Prevents double-extension using database locks (`lockForUpdate`).

### WF-17: Pass Cancellation & Deprovisioning
- **Actor:** Owner Only
- **Route:** `POST /admin/memberships/{booking}/cancel`
- **Workflow:**
  1. Owner cancels pass with mandatory reason.
  2. Pass transitions to `'cancelled'`. Door access revoked immediately.

---

## 3. Domain 3: Facility Access & Attendance Station

### WF-18: Member Poster QR Scan (In-App Camera)
- **Actor:** Member
- **Route:** `GET /member/checkin/scan` $\rightarrow$ `POST /api/checkin/qr`
- **Workflow:**
  1. Member opens in-app camera scanner on their mobile smartphone.
  2. Scans official printed poster at gym reception.
  3. Camera extracts poster URL containing `gym_qr_token`.
  4. Client dispatches token to backend check-in endpoint.
  5. Evaluates access eligibility (WF-21).

### WF-19: Front Desk Kiosk Scanner (Pass Presentation)
- **Actor:** Front Desk Staff / Member
- **Route:** `GET /kiosk` $\rightarrow$ `POST /api/kiosk/scan`
- **Workflow:**
  1. Front desk tablet runs in fullscreen Kiosk Mode.
  2. Member presents their dynamic digital pass QR code from mobile dashboard.
  3. Tablet camera reads member token and dispatches to server.
  4. Evaluates access eligibility (WF-21).

### WF-20: Manual Attendance Check-In by Staff
- **Actor:** Floor Staff / Trainer / Manager / Owner
- **Route:** `POST /admin/attendance/manual`
- **Workflow:**
  1. Staff searches member by name or phone in live roster.
  2. Clicks "Check In Now", recording `method = 'manual_desk'` and `verified_by_user_id = staff.id`.

### WF-21: Server-Side Access Eligibility Evaluation (10 Status Codes)
- **Actor:** Automated Engine (`AccessEligibilityService`)
- **Algorithm Evaluation Flow:**
  ```
  1. Check User exists. If not -> REJECT (USER_NOT_FOUND).
  2. Check User status == 'active'. If not -> REJECT (ACCOUNT_INACTIVE).
  3. Query Pass valid today (start_date <= today <= expire_date).
  4. If no pass valid today:
     - If future pass exists (start_date > today) -> REJECT (MEMBERSHIP_SCHEDULED).
     - Otherwise -> REJECT (NO_MEMBERSHIP).
  5. If pass status == 'frozen' -> REJECT (MEMBERSHIP_FROZEN).
  6. If pass status == 'cancelled' -> REJECT (MEMBERSHIP_CANCELLED).
  7. If pass status == 'expired' OR expire_date < today -> REJECT (MEMBERSHIP_EXPIRED).
  8. Financial Evaluation:
     - Calculate Net Allocated Payments = SUM(payments) - SUM(refunds).
     - If Net Paid == 0 and Required Initial > 0 -> REJECT (PAYMENT_REQUIRED).
     - If Net Paid < Required Initial -> REJECT (INITIAL_THRESHOLD_UNMET).
  9. All checks pass -> ALLOW (ACCESS_GRANTED).
  ```

### WF-22: 10-Minute Anti-Double-Tap Cooldown Enforcement
- **Actor:** Automated Engine
- **Workflow:**
  1. Upon valid check-in request, queries recent attendances for member today.
  2. If an attendance record exists within the last 600 seconds (10 minutes), system detects double-scan.
  3. Returns warning alert: "Member already checked in at [HH:MM]. Cooldown active."
  4. Does not create duplicate attendance row.

### WF-23: Attendance Check-Out & Duration Computation
- **Actor:** Member / Kiosk / Staff
- **Route:** `POST /api/checkin/checkout`
- **Workflow:**
  1. Member scans pass upon exiting facility.
  2. System locates open check-in record for today (`check_out_time IS NULL`).
  3. Updates `check_out_time = now()`.
  4. Computes session duration in minutes.

### WF-24: Vector QR Reception Poster Generation & Print
- **Actor:** Staff / Manager / Owner
- **Route:** `GET /admin/attendance/poster`
- **Workflow:**
  1. Generates high-resolution vector SVG/HTML poster containing gym logo, gym name, primary brand accents, instructions, and secure check-in QR code.
  2. Staff prints poster to display at reception counter.

### WF-25: Gym Security QR Token Rotation
- **Actor:** Gym Owner Only
- **Route:** `POST /admin/gym/rotate-qr-token`
- **Workflow:**
  1. Owner clicks "Rotate Security Token" to invalidate older printed posters (e.g. if an unauthorized photo was leaked).
  2. Generates new 64-character random token in `gyms.qr_token`.
  3. Old poster QR codes immediately fail validation.

---

## 4. Domain 4: Member Glass Portal & Fitness Tracking

### WF-26: Member Glass Portal Daily Routing & Pass Presentation
- **Actor:** Member
- **Route:** `GET /member/dashboard`
- **Workflow:**
  1. Member accesses iOS glassmorphic dashboard.
  2. Displays active digital pass card: tier name, status badge (Active Green, Frozen Cyan, Due Amber), days remaining countdown, dynamic QR code.
  3. Displays attendance statistics: visits this week, total visits this month.

### WF-27: Day-Specific Workout Presentation (Day-of-Week Filtering)
- **Actor:** Member
- **Workflow:**
  1. Dashboard determines current day of week (e.g. Tuesday).
  2. Automatically queries user's assigned workout routine where `day_of_week = 'Tuesday'` (e.g. Chest & Triceps).
  3. Renders routine card displaying exercise sequence, target sets, rep ranges, target weights, and rest timer.

### WF-28: Exercise Completion Checklist & Set Logging
- **Actor:** Member
- **Route:** `POST /member/workouts/log-set`
- **Workflow:**
  1. During workout, member taps checkbox as each set is performed.
  2. Logs actual weight lifted and reps completed into `progress_logs`.
  3. Rest timer initiates countdown with visual ring animation.

### WF-29: Custom Workout Builder & Split Creation
- **Actor:** Member / Coach
- **Route:** `POST /member/workouts`
- **Workflow:**
  1. User selects day of week and routine title.
  2. Searches 300+ exercise catalog, filtering by muscle group and equipment.
  3. Reorders exercises using drag-and-drop (`order_index`).
  4. Saves custom split to `workouts` and `workout_exercises`.

### WF-30: Workout Preset Cloning (PPL, Upper/Lower, Full Body)
- **Actor:** Member / Coach
- **Route:** `POST /member/workouts/apply-preset`
- **Workflow:**
  1. Member browses preset library: Push/Pull/Legs (PPL), Upper/Lower, Full Body, Arnold Split.
  2. Selects "Apply Split".
  3. System automatically populates a 7-day routine schedule customized to member.

### WF-31: Biometric Measurement Logging
- **Actor:** Member / Trainer
- **Route:** `POST /member/biometrics`
- **Workflow:**
  1. Enters: Body Weight, Body Fat %, Chest, Waist, Hips, Arms, Thighs.
  2. System stores record in `measurements` and writes time-series points to `progress_logs`.
  3. Recomputes WHtR (Waist-to-Height Ratio) and WHR (Waist-to-Hip Ratio).

### WF-32: Body Condition Historical Trendlines & Progress Charts
- **Actor:** Member
- **Route:** `GET /member/biometrics`
- **Workflow:**
  1. Renders interactive chart showing body weight and circumference changes over 30, 60, and 90-day intervals.
  2. Compares current metrics against initial baseline measurement.

### WF-33: Fitness Goals Creation & Milestone Tracking
- **Actor:** Member
- **Route:** `POST /member/goals`
- **Workflow:**
  1. Member sets milestone: e.g. "Reach 75 kg Body Weight" or "Bench Press 100 kg" by target date.
  2. Progress logs automatically evaluate proximity to goal.
  3. Goal marked completed when logged value meets target.

### WF-34: Habit Streaks Counter & Auto-Increment
- **Actor:** Automated Engine
- **Workflow:**
  1. System checks daily member activity (attendance check-in or completed workout log).
  2. If activity occurs on consecutive days: increments `current_streak`.
  3. If current streak exceeds `longest_streak`, updates high score.
  4. If a calendar day is missed, resets `current_streak = 1`.

### WF-35: Workout Reminders & Notification Scheduling
- **Actor:** Member
- **Route:** `POST /member/reminders`
- **Workflow:**
  1. Member configures preferred workout alert time (e.g. 06:30 AM).
  2. Dispatches mobile browser notification / email reminder.

### WF-36: Daily Fitness Task Checklist
- **Actor:** Member
- **Route:** `POST /member/tasks/toggle`
- **Workflow:**
  1. Member manages daily wellness tasks: "Drink 3L Water", "Take Creatine", "Stretch 10 Min".
  2. Toggles completion state.

### WF-37: Unit System Toggle (Metric vs Imperial)
- **Actor:** Member
- **Route:** `PATCH /member/preferences/units`
- **Workflow:**
  1. Member toggles preference: Metric (kg, cm) $\leftrightarrow$ Imperial (lbs, inches).
  2. `FitnessMetricsService` dynamically converts stored SI units on display without data corruption.

---

## 5. Domain 5: Community & Incident Management

### WF-38: Lost Item Incident Reporting (Member)
- **Actor:** Member
- **Route:** `POST /member/lost-found`
- **Workflow:**
  1. Member reports lost possession: `title`, `category` (electronics, apparel, bottles, etc.), `location_lost`, `date_lost`, `caption`, optional reference photo.
  2. Item created in `lost_and_found` with `item_type = 'lost'` and `status = 'open'`.

### WF-39: Found Item Custody Logging (Staff / Desk)
- **Actor:** Staff
- **Route:** `POST /admin/lost-found`
- **Workflow:**
  1. Front desk staff logs item turned into reception: `title`, `category`, `location_found`, `image_upload`, `at_front_desk = true`.
  2. Item created with `item_type = 'found'` and `status = 'open'`.

### WF-40: Public Lost & Found Gallery Browsing
- **Actor:** Member / Staff
- **Route:** `GET /lost-found`
- **Workflow:**
  1. Gallery displays filtered cards of safeguarded items held at reception.
  2. Photos and category badges displayed for community identification.

### WF-41: Member Claim Request Submission
- **Actor:** Member
- **Route:** `POST /member/lost-found/{item}/claim`
- **Workflow:**
  1. Member identifies their missing item in gallery.
  2. Clicks "Claim Item" and submits private proof of ownership (e.g., serial number, distinctive scratch, phone passcode).
  3. Item status transitions to `'claim_pending'`.

### WF-42: Staff Claim Verification, Release & Archival
- **Actor:** Staff
- **Route:** `POST /admin/lost-found/{item}/release`
- **Workflow:**
  1. Staff reviews claim proof in person at reception desk.
  2. Member confirms identity.
  3. Staff clicks "Release to Member", recording `claimed_by_user_id`, `claimed_at = now()`, and staff ID.
  4. Status transitions to `'returned'`.

---

## 6. Domain 6: Financial Management & Option A Workflows

### WF-43: Balance Due Collection & Installment Recording
- **Actor:** Staff / Manager / Owner
- **Route:** `POST /admin/bookings/{booking}/payments`
- **Workflow:**
  1. Staff opens booking ledger details.
  2. Enters installment payment: `amount`, `payment_method` (Cash, Card, UPI), optional reference notes.
  3. Verifies `amount <= balance_due`.
  4. Executes in `DB::transaction` with row-level pessimistic lock (`lockForUpdate`).
  5. Updates `paid_amount = paid_amount + amount` and `balance_due = balance_due - amount`.
  6. Generates unique sequential receipt identifier.
  7. Asserts financial invariant: $\text{paid\_amount} + \text{balance\_due} \equiv \text{total\_amount}$.

### WF-44: 15-Second Anti-Duplicate Charge Debounce
- **Actor:** Automated Engine (`FinancialService`)
- **Workflow:**
  1. Before recording payment, checks for identical payment on same booking with same amount and method within last 15 seconds.
  2. If match found, throws `DuplicatePaymentException` to prevent accidental double-click charge.

### WF-45: Rule C Auto-Promotion upon Balance Settlement
- **Actor:** Automated Engine
- **Workflow:**
  1. If booking had status `'pending'` due to unmet initial deposit threshold:
  2. New installment brings cumulative payments $\ge T_{\text{req}}$.
  3. System automatically promotes pass status from `'pending'` to `'active'`.
  4. Door access is immediately granted without requiring manual administrative intervention.

### WF-46: Itemized PDF Receipt & Tax Invoice Generation (Dompdf)
- **Actor:** Member / Staff (Option A compliant)
- **Route:** `GET /receipt/{booking}/pdf`
- **Workflow:**
  1. Validates user authorization: Member can view own receipt; Owner can view any; Manager can view assigned cases.
  2. Queries booking, package details, member details, payment installments, and refund deductions.
  3. Renders high-contrast A4 Blade template with Dompdf.
  4. Streams downloadable tax invoice PDF containing digital SHA-256 verification hash.

### WF-47: Refund Request Submission
- **Actor:** Staff / Manager
- **Route:** `POST /admin/refunds/request`
- **Workflow:**
  1. Staff selects payment transaction to dispute.
  2. Enters requested refund amount ($\le \text{payment.amount} - \text{refunded\_amount}$) and reason.
  3. Creates `refund_requests` record with `status = 'pending'`.
  4. Dispatches notification to Gym Owner.

### WF-48: Refund Case Assignment to Manager
- **Actor:** Gym Owner
- **Route:** `POST /admin/refunds/{refund}/assign`
- **Workflow:**
  1. Owner assigns specific refund dispute to a Manager for operational investigation.
  2. Manager gains view access strictly to this assigned refund dispute.

### WF-49: Owner-Only Refund Authorization & Balance Deduction
- **Actor:** Gym Owner Only (Option A Invariant)
- **Route:** `POST /admin/refunds/{refund}/execute`
- **Workflow:**
  1. Owner authorizes refund execution.
  2. In `DB::transaction` with `lockForUpdate`:
     - Updates `refund_requests.status = 'executed'`.
     - Updates `payments.refunded_amount = refunded_amount + refund_val`.
     - Adjusts booking: decreases `paid_amount` by `refund_val` and increases `balance_due` by `refund_val`.
     - Asserts financial invariant.
     - Writes immutable audit log capturing owner ID, IP address, and transaction hash.

### WF-50: Refund Rejection with Reason
- **Actor:** Gym Owner
- **Route:** `POST /admin/refunds/{refund}/reject`
- **Workflow:**
  1. Owner rejects refund request with mandatory reason.
  2. Updates `refund_requests.status = 'rejected'`.

### WF-51: Option A Owner-Only Financial Ledger & Reports
- **Actor:** Gym Owner Only
- **Route:** `GET /admin/bookings`, `GET /admin/reports/booking`
- **Workflow:**
  1. Owner inspects aggregate revenue, cashflow, and transaction volumes.
  2. Manager attempting to access this route receives `403 Forbidden`.

### WF-52: Dues Ledger & Collection Follow-Up
- **Actor:** Gym Owner
- **Route:** `GET /admin/reports/dues`
- **Workflow:**
  1. Generates list of members with outstanding `balance_due > 0`.
  2. Displays aging categories: 0-30 days, 31-60 days, 60+ days overdue.
  3. Provides one-click action to dispatch payment reminder SMS/Email.

### WF-53: Pass Expirations Date-Range Auditing (7/14/30 Days)
- **Actor:** Staff / Manager / Owner
- **Route:** `GET /admin/reports/expirations`
- **Workflow:**
  1. Filters active passes expiring within 7, 14, or 30 days.
  2. Enables front desk team to initiate proactive renewal outreach.

---

## 7. Domain 7: Staff Administration & Dynamic RBAC

### WF-54: Staff Member Onboarding & Profile Creation
- **Actor:** Gym Owner Only
- **Route:** `POST /admin/staff`
- **Workflow:**
  1. Owner enters staff details: Name, Email, Role (`manager`, `trainer`, `floor_staff`), temporary password.
  2. Creates `User` account and `employee_profiles` record.
  3. Assigns Spatie team role.

### WF-55: Coach / Trainer Approval Queue
- **Actor:** Gym Owner Only
- **Route:** `POST /admin/staff/{user}/approve`
- **Workflow:**
  1. If a staff applicant self-registered via `/admin/register`, account is held in `pending` status.
  2. Owner inspects application and clicks **Approve** (or **Reject**).

### WF-56: Personal Trainer Member Assignment
- **Actor:** Manager / Owner
- **Route:** `POST /admin/trainers/assign`
- **Workflow:**
  1. Assigns a designated Coach to a member.
  2. Links records in database. Coach can now view member's biometric sheets and customize routines.

### WF-57: Spatie Multi-Tenant Team Role Assignment
- **Actor:** Gym Owner Only
- **Workflow:**
  1. Spatie roles scoped to `team_id = gym.id`.
  2. Guarantees a user who is an Owner in Gym A cannot accidentally inherit Owner privileges in Gym B.

### WF-58: Per-User Permission Explicit Override Matrix
- **Actor:** Gym Owner Only
- **Route:** `POST /admin/staff/{user}/permissions`
- **Workflow:**
  1. Owner inspects 28 granular system permissions.
  2. Configures individual per-user overrides (`explicit grant` or `explicit deny`), overriding default role templates.
  3. Guardrail: Owner Financial Shield permissions cannot be overridden for non-owners.
