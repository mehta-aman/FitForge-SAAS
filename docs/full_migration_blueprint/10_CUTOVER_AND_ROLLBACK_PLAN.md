# PRODUCTION CUTOVER, DATA FREEZE & ROLLBACK PLAN
## Operational Runbook for Zero-Downtime Transition from Legacy PHP to FitForge SaaS

- **Document ID:** `FITFORGE-BLUEPRINT-10`
- **Assessment Scope:** Production Deployment, Data Freeze, ETL Execution & Contingency Reversal
- **Status:** READ-ONLY CUTOVER RUNBOOK COMPLETE

---

## 1. Cutover Master Timeline (T-72h to T+24h)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               CUTOVER EXECUTION WINDOW                                 │
├─────────────┬──────────────────────────────────────────────────────────────────────────┤
│ Timestamp   │ Operational Phase & Action Items                                         │
├─────────────┼──────────────────────────────────────────────────────────────────────────┤
│ T - 72h     │ Pre-flight staging audit: Dry-run ETL on staging environment.            │
│ T - 48h     │ Operational notice to gym staff & members regarding maintenance window.   │
│ T - 24h     │ DNS TTL lowered to 300 seconds (5 minutes) for seamless cutover.         │
│ T - 4h      │ Final database snapshots taken of legacy `gymdb` and `fitforlife`.       │
│ T - 0h      │ MAINTENANCE WINDOW BEGINS: Data Freeze activated on legacy systems.     │
│ T + 15m     │ Automated ETL Migration pipeline executed against `fitforge_dev`.        │
│ T + 45m     │ Automated Invariant Verification scripts executed (balance & access).    │
│ T + 1h 00m  │ Dual-entry shadow run verification by QA team & Gym Owner.                │
│ T + 1h 30m  │ GO / NO-GO Decision Milestone.                                           │
│ T + 1h 45m  │ If GO: DNS cutover executed; maintenance banner lifted on new platform.  │
│ T + 2h 00m  │ Live production monitoring: Kiosk check-ins, payment processing active.  │
│ T + 24h     │ Post-cutover review; legacy databases archived in read-only cold storage.│
└─────────────┴──────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Legacy Data Freeze Protocol

To prevent split-brain data anomalies and ensure zero transaction loss during ETL:
1. **Maintenance Banner:** Displayed across `gym/index.php` and `gym/login.php` notifying users: *"FitForge is undergoing a scheduled platform upgrade. Front desk operations will resume in 60 minutes."*
2. **Database Read-Only Lock:** MySQL user privileges on `gymdb` and `fitforlife` are revoked to read-only:
   ```sql
   REVOKE INSERT, UPDATE, DELETE ON gymdb.* FROM 'gymuser'@'%';
   REVOKE INSERT, UPDATE, DELETE ON fitforlife.* FROM 'fituser'@'%';
   FLUSH PRIVILEGES;
   ```
3. **Pessimistic Dump:** Cold mysqldump snapshot archived:
   ```bash
   mysqldump -u root -p --single-transaction --quick --lock-tables=false gymdb > gymdb_cutover_freeze.sql
   mysqldump -u root -p --single-transaction --quick --lock-tables=false fitforlife > fitforlife_cutover_freeze.sql
   ```

---

## 3. ETL Execution & Delta Synchronization

1. **Dry-Run Validation:**
   ```bash
   php artisan fitforge:migrate-legacy-data --dry-run
   ```
   - Confirms zero foreign key orphan rows.
   - Confirms zero unmapped user credentials.
   - Validates that total historical cashflow matches exactly between `tblpayment` and target `payments`.
2. **Live Execution:**
   ```bash
   php artisan fitforge:migrate-legacy-data --execute
   ```
3. **Post-ETL Reconciliation Script:**
   - Verifies row count equality:
     $$\text{Count}(tbluser) + \text{Count}(tbladmin) \equiv \text{Count}(users)$$
     $$\text{Count}(tblbooking) \equiv \text{Count}(bookings)$$
     $$\sum tblpayment.payment \equiv \sum payments.amount$$
   - Confirms every pass satisfies the invariant: $\text{paid} + \text{balance} \equiv \text{total}$.

---

## 4. Shadow Run & Go / No-Go Decision Criteria

Before directing production traffic to the new platform, a 30-minute shadow verification is conducted:
- **Kiosk Station Test:** Front desk scans a test member pass; verifies instant response and audio cue.
- **Payment Collection Test:** Front desk collects a partial cash deposit; verifies sequential receipt generation and Dompdf invoice download.
- **Option A Shield Test:** Manager logs in; verifies that financial totals, revenue widgets, and dues reports are completely inaccessible (`403 Forbidden`).
- **Owner Verification:** Owner logs in; verifies that total facility revenue matches historical ledgers down to the cent.

### The Decision Gate
- **GO:** All 4 shadow tests pass with 100% assertions satisfied. DNS records updated.
- **NO-GO:** Any financial invariant failure, cross-tenant data bleed, or login failure on legacy credentials. Immediate rollback triggered.

---

## 5. Rollback Procedures & Contingency Triggers

### 5.1 Rollback Triggers
An immediate rollback to the legacy PHP system is mandatory if:
1. Historical financial balances diverge by $> \$0.00$.
2. Legacy member passwords fail authentication via the dual-hash fallback.
3. Kiosk attendance scanner experiences latency $> 2.0$ seconds per scan.
4. Option A security leak allows a non-owner to inspect revenue numbers.

### 5.2 Step-by-Step Rollback Execution
1. **Revert DNS:** Re-point DNS A-records back to the legacy server IP (instantaneous due to 300s TTL).
2. **Restore Read/Write Privileges:** Re-grant write privileges on legacy databases:
   ```sql
   GRANT INSERT, UPDATE, DELETE ON gymdb.* TO 'gymuser'@'%';
   FLUSH PRIVILEGES;
   ```
3. **Capture Delta Transactions:** If any check-ins occurred on the new system during the test window, export delta rows and insert them into `gymdb.tbl_attendance`.
4. **Remove Maintenance Banner:** Re-enable legacy application login.
5. **Incident Post-Mortem:** Freeze logs in `storage/logs/laravel.log` and conduct root cause analysis before re-scheduling cutover.

---

## 6. Post-Cutover Monitoring & Support Runbook

For the first 24 hours post-cutover:
- **Real-Time Error Monitoring:** Tail Laravel production logs for exceptions (`tail -f storage/logs/laravel.log`).
- **Front Desk Dedicated Channel:** Direct communication bridge established with front desk staff for rapid issue resolution.
- **Automated Sanity Cron:** Hourly cron job asserting that all bookings created in production adhere to $\text{paid} + \text{balance} \equiv \text{total}$.
