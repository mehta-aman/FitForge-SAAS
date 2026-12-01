# LEGACY PARITY VERIFICATION & REGRESSION TEST STRATEGY
## Automated Verification Harness for Mathematical Models, Security Invariants, and Cross-Tenant Boundaries

- **Document ID:** `FITFORGE-BLUEPRINT-08`
- **Assessment Scope:** Automated Test Strategy for Mathematical, Financial, and Operational Parity
- **Target Test Runner:** Pest PHP 3.x / PHPUnit 11.x
- **Status:** READ-ONLY TEST STRATEGY COMPLETE

---

## 1. Testing Philosophy & Test Layering

To guarantee zero regression and 100% fidelity to the legacy systems, testing is organized into four rigorous validation tiers:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 TESTING PYRAMID LAYERS                                 │
├────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                        │
│   [Tier 4: Inertia & End-to-End Browser Workflows]                                     │
│   - Full user journeys: Gym Onboarding, Member Registration, QR Check-In, Dompdf       │
│                                                                                        │
│   [Tier 3: Security & Authorization Boundary Invariants]                               │
│   - Option A Owner Financial Shield, Manager 403 Forbidden Gates, TenantScope           │
│                                                                                        │
│   [Tier 2: State Machine & Domain Integration Tests]                                   │
│   - Access Eligibility (10 Status Codes), Anti-Double-Tap Cooldown, Fast Enrollment    │
│                                                                                        │
│   [Tier 1: Pure Mathematical Parity & Unit Tests]                                      │
│   - Rule A (Ceil Math), Rule B (Chained Expiries), Rule C (Deposits), Mifflin-St Jeor   │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Tier 1: Pure Mathematical Parity Verification

### 2.1 Rule A — Freeze Hold Ceiling Rounding & Expiry Math
- **Legacy Source:** [`gym/admin/member-profile.php#L170-L182`](file:///Users/amanmehta/Downloads/GYM-Management-System-using-PHP/gym/admin/member-profile.php#L170-L182)
- **Target Service:** `MembershipLifecycleService::unfreeze`
- **Verification Assertions:**
  1. *Sub-Day Freeze (e.g. 2 hours):* $\text{seconds} = 7200 \implies \lceil 7200 / 86400 \rceil = 1 \implies \text{max}(1, 1) = 1$ day extension.
  2. *Partial Day Freeze (e.g. 25 hours):* $\text{seconds} = 90000 \implies \lceil 90000 / 86400 \rceil = 2 \implies 2$ days extension.
  3. *Exact Multi-Day Freeze (e.g. 72 hours):* $\text{seconds} = 259200 \implies 3$ days extension.
  4. *Relative Extension Rule:* New expiration must be calculated relative to `original_expire_date`, **not** relative to unfreeze timestamp.

### 2.2 Rule B — Early Renewal Chaining
- **Legacy Source:** [`gym/admin/member-profile.php#L77-L94`](file:///Users/amanmehta/Downloads/GYM-Management-System-using-PHP/gym/admin/member-profile.php#L77-L94)
- **Target Service:** `MembershipLifecycleService::renew`
- **Verification Assertions:**
  1. *Active Pass with 14 Days Remaining:* Renewal start date must be `original_expire_date + 1 day`. Status must be `'scheduled'`.
  2. *Pass Expiring Today:* Renewal start date must be `tomorrow`. Status must be `'scheduled'`.
  3. *Pass Expired Yesterday:* Renewal start date must be `today`. Status must be `'active'`.
  4. *Chained Consecutive Renewals:* If a member renews twice early, Pass 2 starts after Pass 1, and Pass 3 starts after Pass 2.

### 2.3 Rule C — Initial Payment Policy Math
- **Legacy Source:** [`gym/include/membership_engine.php#L35-L65`](file:///Users/amanmehta/Downloads/GYM-Management-System-using-PHP/gym/include/membership_engine.php#L35-L65)
- **Target Service:** `PaymentLedgerService::calculateRequiredInitialPayment`
- **Verification Assertions:**
  1. *Percentage Policy (50% on $120.00):* Threshold = $60.00. Paid $59.99 $\implies$ Door access blocked (`INITIAL_THRESHOLD_UNMET`). Paid $60.00 $\implies$ Door access granted (`ACCESS_GRANTED`).
  2. *Fixed Policy ($25.00 on $100.00):* Threshold = $25.00. Paid $25.00 $\implies$ Door access granted.
  3. *Zero Payment Rule:* If Paid = $0.00 and Threshold > 0 $\implies$ Code `PAYMENT_REQUIRED`.
  4. *Threshold Exceeding Price Guard:* $\min(\text{net\_payable}, \text{threshold})$.

### 2.4 Financial Accounting Invariants
- **Target Service:** `FinancialService::recordPayment` & `RefundService::executeRefund`
- **Verification Assertions:**
  1. Absolute equality: `paid_amount + balance_due === total_amount` evaluated to 2 decimal places.
  2. Overpayment rejection: Paying $100.01 on a $100.00 balance throws `OverpaymentException`.
  3. Duplicate payment debounce: Replaying the identical transaction within 15 seconds throws `DuplicatePaymentException`.
  4. Negative balance guard: Refunds cannot exceed cumulative paid amounts.

### 2.5 Metabolic & Nutrition Calculations
- **Legacy Source:** [`gym/include/fitness_metrics.php`](file:///Users/amanmehta/Downloads/GYM-Management-System-using-PHP/gym/include/fitness_metrics.php)
- **Target Service:** `FitnessMetricsService`
- **Verification Assertions:**
  1. Mifflin–St Jeor BMR for 80kg male, 180cm, 30 years old:
     $$\text{BMR} = 10(80) + 6.25(180) - 5(30) + 5 = 800 + 1125 - 150 + 5 = 1780\text{ kcal}$$
  2. Mifflin–St Jeor BMR for 65kg female, 165cm, 28 years old:
     $$\text{BMR} = 10(65) + 6.25(165) - 5(28) - 161 = 650 + 1031.25 - 140 - 161 = 1380.25\text{ kcal}$$
  3. TDEE at Moderate Activity (Multiplier 1.55): $1780 \times 1.55 = 2759\text{ kcal}$.

---

## 3. Tier 2: Access Eligibility Engine State Machine (All 10 Status Codes)

Every single legacy access control status code is tested against the `AccessEligibilityService`:

| Test ID | Test Scenario | Expected Eligibility | Expected Code | Expected Reason Match |
|---|---|:---:|:---:|---|
| `ELIG-01` | Non-existent user ID | `false` | `USER_NOT_FOUND` | Contains "Member account not found" |
| `ELIG-02` | User `approval_status = 'suspended'` | `false` | `ACCOUNT_INACTIVE` | Contains "deactivated or suspended" |
| `ELIG-03` | User with only future scheduled pass | `false` | `MEMBERSHIP_SCHEDULED`| Contains "Membership is scheduled" |
| `ELIG-04` | User with zero passes in database | `false` | `NO_MEMBERSHIP` | Contains "No active membership pass" |
| `ELIG-05` | Pass in `frozen` status | `false` | `MEMBERSHIP_FROZEN` | Contains "Membership is currently frozen" |
| `ELIG-06` | Pass in `cancelled` status | `false` | `MEMBERSHIP_CANCELLED`| Contains "Membership has been cancelled" |
| `ELIG-07` | Pass with `expire_date < today` | `false` | `MEMBERSHIP_EXPIRED` | Contains "Membership expired on" |
| `ELIG-08` | Pass enrolled with $0.00 initial paid | `false` | `PAYMENT_REQUIRED` | Contains "Minimum initial payment of" |
| `ELIG-09` | Pass with deposit below 50% policy | `false` | `INITIAL_THRESHOLD_UNMET`| Contains "Initial payment threshold unmet" |
| `ELIG-10` | Valid active pass meeting deposit | `true` | `ACCESS_GRANTED` | Exactly "Access Granted" |

### 3.1 10-Minute Anti-Double-Tap Cooldown Test
- Check-In 1 at 08:00:00 $\implies$ Returns `ACCESS_GRANTED`. Creates attendance row.
- Check-In 2 at 08:04:30 (4.5 min later) $\implies$ Returns alert `"Already checked in at 08:00. Cooldown active."` Does **not** insert second row.
- Check-In 3 at 08:10:01 (10 min 1 sec later) $\implies$ Returns `ACCESS_GRANTED`. Creates second attendance row.

---

## 4. Tier 3: Security & Authorization Boundary Invariants

### 4.1 Option A Financial Shield Tests
- **Test:** Authenticate as `manager` and request `GET /admin/bookings` (Financial Ledger).
  - **Expected:** Immediate `403 Forbidden`.
- **Test:** Authenticate as `manager` and request `GET /admin/reports/bookings`.
  - **Expected:** Immediate `403 Forbidden`.
- **Test:** Authenticate as `manager` and request `GET /admin/reports/dues`.
  - **Expected:** Immediate `403 Forbidden`.
- **Test:** Authenticate as `manager` and attempt `POST /admin/refunds/{id}/execute`.
  - **Expected:** Immediate `403 Forbidden` (`executeRefund` policy rejects non-owner).
- **Test:** Authenticate as `gym_owner` and perform all the above actions.
  - **Expected:** `200 OK` (Full Access).

### 4.2 Cross-Tenant Isolation Tests
- **Test:** Gym A has Booking #10. An authenticated Owner from Gym B sends `GET /receipt/10/pdf`.
  - **Expected:** `404 Not Found` or `403 Forbidden` (Guaranteed by `TenantScope` and `BelongsToTenant`).
- **Test:** Raw Eloquent query `Booking::all()` executed in Gym A context returns strictly Gym A passes.

---

## 5. Tier 4: Parallel Calculation Comparison Test Harness

To mathematically certify 100% legacy parity, an automated CLI test script executes both the legacy PHP scripts and the new Laravel services against a golden dataset of 50 edge-case test fixtures:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        CALCULATION PARITY COMPARISON HARNESS                           │
├────────────────────┬────────────────────┬────────────────────┬─────────────────────────┤
│ Edge Case Fixture  │ Legacy PHP Engine  │ Laravel 13 Service │ Parity Result           │
├────────────────────┼────────────────────┼────────────────────┼─────────────────────────┤
│ Same-Day Freeze    │ 1 day extension    │ 1 day extension    │ MATCH (Exact to second) │
│ 25-Hour Freeze     │ 2 days extension   │ 2 days extension   │ MATCH (Exact to second) │
│ 3-Stage Early Ren  │ Starts Day E+1     │ Starts Day E+1     │ MATCH (Exact date)      │
│ 49.99% Deposit     │ Access Denied      │ Access Denied      │ MATCH (Status code)     │
│ 50.00% Deposit     │ Access Granted     │ Access Granted     │ MATCH (Status code)     │
│ BMR Male 80kg/180cm│ 1780.00 kcal       │ 1780.00 kcal       │ MATCH (0.000 delta)     │
└────────────────────┴────────────────────┴────────────────────┴─────────────────────────┘
```

The test harness exits with code 0 only when all 50 fixtures produce **zero divergence**.
