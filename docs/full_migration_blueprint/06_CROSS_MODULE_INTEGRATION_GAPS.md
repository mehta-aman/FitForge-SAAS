# CROSS-MODULE INTEGRATION GAPS & DISCONNECTED WORKFLOWS
## Harmonizing Isolated Functional Islands into a Unified Multi-Tenant SaaS Engine

- **Document ID:** `FITFORGE-BLUEPRINT-06`
- **Assessment Scope:** Cross-Domain Seams Between Legacy Source Capabilities in FitForge SaaS
- **Status:** READ-ONLY INTEGRATION GAP ANALYSIS COMPLETE

---

## 1. Executive Summary

When merging two disparate codebases—one focused on facility operations and financial ledgers (Codebase A) and the other focused on personal workouts and habit logs (Codebase B)—the primary risk is creating **disconnected functional silos**.

A system is not truly integrated if a member checks in at reception via QR code, but their mobile dashboard fails to reflect their facility visit; or if a member's pass expires, but they continue to access active coaching routines without restriction.

This document identifies all 6 cross-domain operational seams and defines the event-driven mechanisms required to bind them into a single reactive engine.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        CROSS-MODULE INTEGRATION TOPOLOGY                               │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│     [1. Attendance Kiosk] ───────────────► [2. Habit Streaks & Today's Workout]        │
│          (Door Check-In)                         (Auto-Increment, Day Split)           │
│                 ▲                                             │                        │
│                 │ (Access Gate)                               │ (Session Logs)         │
│                 │                                             ▼                        │
│     [3. Pass Lifecycle & Finance] ◄────── [4. Biometrics & Progress Tracking]         │
│          (Rule C Gate, Deposits)                 (Volume Lifted, Tonnage)              │
│                 ▲                                             │                        │
│                 │ (Two-Step Workflow)                         │ (Assigned Clients)     │
│                 ▼                                             ▼                        │
│     [5. Option A Financial Shield]         [6. Personal Trainer Client Roster]         │
│          (Owner Ledger, Refunds)                 (Customized Routine Splits)           │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Granular Cross-Module Integration Seams

### 2.1 Seam 1: Attendance Check-In $\leftrightarrow$ Workout Routine & Habit Streaks

- **Disconnected Current State:**
  - Attendance check-in writes a row to `attendances`.
  - Habit streaks in Codebase B are standalone records that require manual updates.
  - The member dashboard does not react when a check-in occurs.
- **Target Seamless Integration:**
  - **Event Trigger:** `MemberCheckedInEvent (user_id, gym_id, timestamp)`.
  - **Subscribed Actions:**
    1. *Streak Incrementer:* Increments `streaks.current_streak` if this is the member's first check-in of the calendar day. Checks and updates `longest_streak`.
    2. *Dashboard Auto-Focus:* Member dashboard dynamically promotes "Today's Workout" card to the top with a banner: *"Welcome to the gym! Ready for Tuesday: Chest & Triceps?"*
    3. *Kiosk Greeting:* Front desk tablet display triggers audible confirmation and personalized welcome message: *"Access Granted — Welcome Aman! 14 days remaining."*

---

### 2.2 Seam 2: Trainer Assignment $\leftrightarrow$ Client Roster $\leftrightarrow$ Routine Customization

- **Disconnected Current State:**
  - Codebase A had trainer bios and client assignment tables (`tbl_trainers`, `tbl_member_trainers`).
  - Codebase B allowed any user to create workouts, but had no concept of a coach assigning a routine to a member.
- **Target Seamless Integration:**
  - **Data Relation:** `member_trainer` pivot with Spatie authorization rules.
  - **Operational Workflow:**
    1. When a trainer logs in, their dashboard view defaults to **Coach Workspace**.
    2. The trainer can view biometric trendlines, body condition charts, and attendance frequency *strictly for their assigned clients*.
    3. The trainer can build a custom workout split and assign it directly to a member's account with notes (e.g. *"Focus on controlled eccentric phase on bench press"*).
    4. The assigned routine immediately populates the member's glass portal.

---

### 2.3 Seam 3: Membership Pass Status $\leftrightarrow$ Fitness Tracking Gating

- **Disconnected Current State:**
  - Membership lifecycle (Active, Frozen, Cancelled, Expired) controls door access.
  - Fitness tracking (workouts, measurements) has no awareness of pass status.
- **Target Seamless Integration Policy:**
  - **When Pass is `active`:** Full read/write access to door entry, active routine checklist, set logging, and biometrics.
  - **When Pass is `frozen`:** Door access is locked (`MEMBERSHIP_FROZEN`). Member can view past workout history in read-only mode, but cannot check in or log live gym sets.
  - **When Pass is `expired`:** Door access is locked (`MEMBERSHIP_EXPIRED`). Member dashboard displays an amber/red renewal callout banner. Historical biometric charts remain accessible to motivate renewal.

---

### 2.4 Seam 4: Financial Balance Settlement $\leftrightarrow$ Rule C Gate Synchronization

- **Disconnected Current State:**
  - Collecting a partial payment updates the booking balance in the finance ledger.
  - In legacy systems, access eligibility required an explicit reload or re-query.
- **Target Seamless Integration:**
  - **Event Trigger:** `PaymentRecordedEvent (booking_id, amount, new_balance)`.
  - **Subscribed Action:**
    1. Re-evaluates Rule C threshold:
       $$\text{net\_paid} \ge \text{required\_initial\_deposit}$$
    2. If threshold is now satisfied, automatically mutates booking `status` from `'pending'` to `'active'`.
    3. Clears cached policy eligibility results in `AccessEligibilityService`.
    4. If member is standing at the front desk kiosk, the kiosk scanner immediately turns green (`ACCESS_GRANTED`) without requiring manual administrative pass override.

---

### 2.5 Seam 5: Community Lost & Found $\leftrightarrow$ Member Notification Alert

- **Disconnected Current State:**
  - Staff logs found items at the desk; members log lost items on their portal.
  - Neither side is notified when a matching item is logged.
- **Target Seamless Integration:**
  - **Automated Recommendation Matcher:**
    1. When staff logs a found item with category $C$ and keywords $K$ in title:
    2. System queries open lost reports within the last 14 days sharing category $C$.
    3. If a match is detected, generates an internal notification banner on the member's portal: *"A found item matching your lost [Item Name] was turned into the front desk today. Click here to inspect and submit proof of claim."*

---

### 2.6 Seam 6: Super Admin Provisioning $\leftrightarrow$ Tenant Isolation Handshake

- **Disconnected Current State:**
  - Super admin approves a gym in a control panel.
  - In manual systems, database seeders and DNS mappings are run manually by developers.
- **Target Seamless Integration:**
  - **Automated Provisioning Pipeline:**
    1. `SuperAdminController@approve` dispatches `ProvisionTenantJob`.
    2. Generates rotating 64-character `qr_token`.
    3. Seeds tenant Spatie roles with team context (`team_id = gym.id`).
    4. Automatically binds the gym owner's user account with the `owner` role.
    5. Dispatches queued email with onboarding guide and custom subdomain link (`https://{slug}.fitforge.app/login`).
