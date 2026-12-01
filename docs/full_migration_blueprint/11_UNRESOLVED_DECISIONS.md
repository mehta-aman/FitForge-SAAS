# UNRESOLVED ARCHITECTURAL DECISIONS & TECHNICAL TRADE-OFFS
## Explicit Decision Register Requiring Stakeholder Alignment Prior to Implementation Authorization

- **Document ID:** `FITFORGE-BLUEPRINT-11`
- **Assessment Scope:** Technical and Business Governance Trade-Offs
- **Status:** READ-ONLY DECISION REGISTER COMPLETE — AWAITING STAKEHOLDER SIGN-OFF

---

## 1. Decision Register Overview

To guarantee complete alignment between engineering and business stakeholders, this document registers the 7 critical architectural and operational decisions that require explicit review and sign-off before commencing migration waves.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        DECISION SUMMARY & RECOMMENDATIONS                              │
├─────┬────────────────────────────────────┬────────────────────┬────────────────────────┤
│ Ref │ Decision Title                     │ Options Available  │ Recommended Choice     │
├─────┼────────────────────────────────────┼────────────────────┼────────────────────────┤
│ D-1 │ Legacy MD5 Password Migration      │ Rehash vs Reset    │ Transparent Rehash     │
│ D-2 │ Multi-Tenant Routing Paradigm      │ Subdomain vs Path  │ Dual-Resolution Hybrid │
│ D-3 │ 300+ Exercise Catalog Storage      │ Static vs Database │ Database Seeded Table  │
│ D-4 │ Option A Manager Refund Threshold  │ Strict vs Capped   │ Strict Zero Execution  │
│ D-5 │ Multiple Concurrent Pass Stacking  │ Single vs Multiple │ Strict Single Active   │
│ D-6 │ Historical Data Cutover Strategy   │ Big-Bang vs Shadow │ Staged Shadow ETL      │
│ D-7 │ Trainer-Member Assignment Model    │ 1-to-1 vs Pooled   │ Dedicated 1-to-1 Pivot │
└─────┴────────────────────────────────────┴────────────────────┴────────────────────────┘
```

---

## 2. Granular Decision Analyses

### Decision 1: Legacy MD5 Password Migration Strategy
- **Context:** `tbluser.password` and `tbladmin.password` in `gymdb` store raw 32-character hexadecimal MD5 hashes. Modern Laravel uses Bcrypt/Argon2id.
- **Option 1A (Recommended):** *Transparent Dual-Hash Authentication Pipeline.* On login attempt, check Bcrypt first; if failed and legacy string is 32-char hex, check MD5. If MD5 matches, immediately re-hash password with Bcrypt, update database row, and authenticate user.
  - *Pros:* 100% friction-free experience for members; zero support tickets.
  - *Cons:* Requires temporary MD5 check logic in authentication pipeline until all users cycle through.
- **Option 1B:** *Forced Mass Password Reset.* Force all imported users to click "Forgot Password" or receive an email reset link upon first visit.
  - *Pros:* Purges MD5 logic completely from day 1.
  - *Cons:* High friction, high member confusion, email delivery dependency.
- **Recommendation:** **Option 1A (Transparent Rehash).**

---

### Decision 2: Multi-Tenant Routing Paradigm (Subdomain vs Path Fallback)
- **Context:** In commercial SaaS, tenants often prefer dedicated subdomains (`goldengym.fitforge.app`). However, local development environments, staging servers, and certain reverse proxies work better with path-based routing (`fitforge.app/gym/goldengym`).
- **Option 2A:** *Strict Subdomain Resolution Only.* Enforce wildcard DNS (`*.fitforge.app`) and extract tenant strictly from the HTTP Host header.
- **Option 2B (Recommended):** *Dual-Resolution Hybrid Engine.* The `ResolveTenant` middleware first inspects the Host header for a valid tenant subdomain; if on the root domain (`fitforge.app`), it inspects route prefix `/gym/{slug}` or active user session.
  - *Pros:* Complete flexibility across local dev, staging, and production; allows multi-gym corporate accounts to switch gyms seamlessly.
  - *Cons:* Requires slightly more complex route registration.
- **Recommendation:** **Option 2B (Dual-Resolution Hybrid).**

---

### Decision 3: 300+ Exercise Catalog Storage Architecture
- **Context:** Codebase A contains a 229KB PHP array in `gym/include/exercise_catalog.php`. Codebase B has an `exercises` database table.
- **Option 3A (Recommended):** *Database-Seeded Catalog with Multi-Tenant Customization.* Seed the 300+ master catalog into `fitforge_dev.exercises` with `gym_id = NULL` (global system exercises). Allow gym owners to add their own custom exercises with `gym_id = tenant.id`.
  - *Pros:* Fast querying via Eloquent, full relational support for workout pivot tables, allows gyms to customize exercises.
  - *Cons:* Requires initial seeder execution.
- **Option 3B:** *Static PHP Configuration File.* Keep exercises purely in a config file without database records.
  - *Pros:* Zero database footprint.
  - *Cons:* Cannot create relational foreign keys on `workout_exercises`; cannot support gym-specific custom machines or workouts.
- **Recommendation:** **Option 3A (Database-Seeded Table).**

---

### Decision 4: Option A Manager Refund Authority Threshold
- **Context:** The non-negotiable Option A invariant dictates that general financial access belongs exclusively to `gym_owner`. However, in high-volume facilities, requiring the owner to execute every minor refund ($5-$10) can create bottlenecks.
- **Option 4A (Recommended — Strict Option A):** *Strict Zero-Execution for Managers.* Managers can only *review*, investigate, and recommend approval for assigned refund requests. The final button to disburse funds and mutate the ledger can only be clicked by `gym_owner`.
  - *Pros:* 100% adherence to Option A security boundary; zero financial leakage.
  - *Cons:* Owner must click "Execute" on refund queue items.
- **Option 4B:** *Micro-Refund Threshold Exception.* Managers can execute refunds up to a configurable ceiling (e.g. $\le \$20.00$), while refunds above that ceiling require owner execution.
  - *Pros:* Operational speed for front desk disputes.
  - *Cons:* Introduces potential financial exposure and complicates the invariant.
- **Recommendation:** **Option 4A (Strict Option A Invariant).**

---

### Decision 5: Multiple Active Memberships per Member (Pass Stacking)
- **Context:** Can a member hold two active passes simultaneously (e.g. an "Annual Gym Pass" and a concurrent "10-Class Yoga Pass")?
- **Option 5A (Recommended):** *Strict Single-Active Pass with Early Renewal Chaining.* A member possesses exactly one active pass covering facility access. Purchasing an additional pass prior to expiration triggers Rule B (chains renewal start date after current expiry).
  - *Pros:* Simple, robust, matches Codebase A state machine perfectly; prevents access calculation ambiguity.
  - *Cons:* Cannot model separate boutique add-on studio classes simultaneously.
- **Option 5B:** *Multi-Pass Concurrent Stack.* A member can hold multiple concurrently active passes with independent expiration dates.
  - *Pros:* Maximum flexibility for complex multi-facility memberships.
  - *Cons:* Requires re-architecting `AccessEligibilityService` to evaluate an array of passes and resolve conflicting hold/freeze states.
- **Recommendation:** **Option 5A (Strict Single Active Pass).**

---

### Decision 6: Historical Data Cutover Timing
- **Context:** When should historical data from `gymdb` and `fitforlife` be migrated into `fitforge_dev`?
- **Option 6A:** *Continuous Parallel Sync.* Run ongoing automated cron syncs between legacy and target databases during testing waves.
- **Option 6B (Recommended):** *Staged Shadow ETL with Big-Bang Cutover.* Perform dry-run ETL testing during development waves using anonymized snapshots; execute the final complete ETL during the maintenance window at cutover.
  - *Pros:* Clean, zero risk of data mutation collisions or corrupted foreign key state during development.
  - *Cons:* Requires a scheduled 60-minute maintenance window at cutover.
- **Recommendation:** **Option 6B (Staged Shadow ETL).**

---

### Decision 7: Trainer-Member Assignment Model
- **Context:** How are coaches bound to members?
- **Option 7A (Recommended):** *Dedicated 1-to-1 Primary Coach Binding.* A member is assigned a primary personal trainer via `member_trainer` pivot. That trainer has dedicated access to view client biometrics and assign routine splits.
  - *Pros:* Matches client expectations in personal training facilities.
  - *Cons:* Secondary coaches cannot log client routines without re-assignment.
- **Option 7B:** *Pooled Facility Coaching.* Any certified trainer employed by the gym can view any active member's biometrics and workouts.
  - *Pros:* Works well for group fitness classes and floor staff.
  - *Cons:* Less privacy protection for members.
- **Recommendation:** **Option 7A (Dedicated 1-to-1 Binding with Owner Override).**
