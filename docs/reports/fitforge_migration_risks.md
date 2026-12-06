# FITFORGE MIGRATION RISK ASSESSMENT & MITIGATION MATRIX
## High-Impact Architectural, Security, and Data Integrity Hazards

- **Document ID:** `FITFORGE-RISK-001`
- **Assessment Date:** 2026-11-11
- **Focus:** Legacy PHP to Laravel 13 SaaS Migration

---

## 1. High-Impact Risk Summary Table

| Risk ID | Hazard / Attack Vector | Severity | Likelihood | Architectural Mitigation | Status |
| :---: | :--- | :---: | :---: | :--- | :---: |
| **RSK-01** | User ID Collision (`tbluser` vs `tbladmin`) | **CRITICAL** | **HIGH** | Unique email reconciliation; separate profile tables (`member_profiles` vs `employee_profiles`). | **MITIGATED** |
| **RSK-02** | Cross-Tenant Data Leakage (IDOR) | **CRITICAL** | **MEDIUM** | Global `TenantScope` appending `where gym_id = ?` + Scoped Route Model Binding. | **MITIGATED** |
| **RSK-03** | Option A Financial Boundary Bypass | **CRITICAL** | **MEDIUM** | Hardcoded server-side gate (`OptionAFinancialSecurity::enforce()`) in Laravel Gate layer. | **MITIGATED** |
| **RSK-04** | Legacy MD5 Password Mass Lockout | **HIGH** | **HIGH** | `LegacyHashUserProvider` with on-the-fly Bcrypt rehashing on successful login. | **MITIGATED** |
| **RSK-05** | Financial Discrepancies (Dues & Partial Payments) | **HIGH** | **MEDIUM** | Atomic database transactions (`DB::transaction`) and balance consistency invariant tests. | **MITIGATED** |
| **RSK-06** | Orphaned Memberships & Freezes | **MEDIUM** | **MEDIUM** | Foreign key constraints with `ON DELETE CASCADE` and scheduled freeze cleanup jobs. | **PLANNED** |
| **RSK-07** | Reception Kiosk Camera Hardware Incompatibility | **MEDIUM** | **LOW** | Dual-input check-in architecture (HTML5 QR camera stream + physical barcode/keypad input). | **MITIGATED** |
| **RSK-08** | Queue Worker Tenant Context Dropping | **HIGH** | **LOW** | `TenantContextAware` trait serializing `gym_id` on queue dispatch and hydrating on job execution. | **PLANNED** |

---

## 2. In-Depth Risk Analysis & Defense Mechanisms

### Risk 1: User ID Collision between `tbluser` and `tbladmin`
- **Hazard:** In legacy `gymdb`, user ID 1 in `tbluser` is member "Atul Sharma", while user ID 1 in `tbladmin` is Gym Owner "Aman Mehta". Directly importing both into a unified `users` table without ID re-mapping will either overwrite data or cause catastrophic foreign key corruption.
- **Defense Strategy:**
  1. The deterministic human anchor is the `email` address.
  2. The data import migration will first import all `tbladmin` records into `users`.
  3. When importing `tbluser`, any matching email will link to the existing `users` row. New members will be assigned new sequential auto-increment BigInt IDs.
  4. All foreign key references in `bookings`, `payments`, and `attendances` will be rewritten using an in-memory legacy-to-target ID crosswalk map.

### Risk 2: Cross-Tenant IDOR Vulnerabilities
- **Hazard:** In a multi-tenant SaaS, Gym A staff might attempt to guess the booking ID or member ID of Gym B via `/api/members/{id}`.
- **Defense Strategy:**
  1. All tenant-owned Eloquent models implement the `BelongsToTenant` trait.
  2. The `TenantScope` appends `WHERE gym_id = current_tenant` to every query, including `find()` and route model binding.
  3. If a record belongs to another gym, the query returns 0 rows, resulting in an immediate **HTTP 404 (Not Found)**, completely concealing the existence of cross-tenant data.

### Risk 3: Unauthorized Financial Access (Option A Violation)
- **Hazard:** In Codebase A, operational managers were explicitly prohibited from viewing gross club revenue, dues reports, or global payment ledgers. A misconfigured Spatie role assignment could expose financial records to unauthorized staff.
- **Defense Strategy:**
  1. The 11 financial permissions are designated `is_owner_only = true`.
  2. `OptionAFinancialSecurity::enforce()` intercepts all `Gate::allows()` and `can()` calls.
  3. Even if a direct permission override exists in `model_has_permissions`, the check hard-fails with `false` for any non-owner user.
  4. Tested via dedicated Pest negative security tests.

### Risk 4: Legacy MD5 Password Migration Lockout
- **Hazard:** Legacy `gymdb` contains thousands of member accounts hashed with unsalted MD5 (`strlen === 32`). Standard Laravel authentication rejects MD5 passwords, locking out the entire customer base.
- **Defense Strategy:**
  1. `LegacyHashUserProvider` tests standard Bcrypt first.
  2. If unsuccessful, it tests constant-time `hash_equals(md5($password), $hash)`.
  3. Upon match, the user is authenticated and their password in `users` is immediately and transparently upgraded to modern Bcrypt (`Hash::make()`), logging an audit event.

---

## 3. Rollback & Emergency Disaster Recovery Plan

If an unexpected regression occurs during any migration phase:
1. **Database Rollback:** Each migration phase provides a matching rollback step (`migrate:rollback --step=N`).
2. **Read-Only Preservation:** The legacy databases (`gymdb` and `fitforlife`) remain untouched on MySQL throughout all phases, guaranteeing that the legacy PHP system can be run instantly as a fallback.
3. **Pest Verification Harness:** No migration phase is marked complete until the full Pest feature test suite passes with 100% assertions.
