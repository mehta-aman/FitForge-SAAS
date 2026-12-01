# FitForge Master Architecture — Role & Source Visibility Matrix
**Document ID:** `ARCH-05-VIS`  
**Classification:** Enterprise Authorization & Access Matrix  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Entities:** Real Database Schema Models (`Booking`, `Package`, `Payment`, `RefundRequest`, `MemberProfile`, `EmployeeProfile`)  

---

## 1. Overview & Matrix Legend

This document establishes the authoritative access control matrix for all roles across FitForge system surfaces, endpoints, and data entities.

### Matrix Access Keys
- **FULL:** Complete unrestricted CRUD and administrative authority.
- **TENANT:** Full CRUD authority within the user's active tenant (`gym_id`).
- **ASSIGNED:** Scoped strictly to records explicitly assigned to the user (e.g., trainer's clients, manager's assigned refund requests).
- **OWN:** Scoped strictly to the authenticated user's personal records (e.g., member's own bookings or payment receipts).
- **READ:** Read-only access across the active tenant.
- **READ-OWN:** Read-only access restricted strictly to personal records.
- **NONE:** No access; route returns HTTP 403 / 404, navigation item is hidden, and API rejects request.

---

## 2. System Surface & Workspace Access Matrix

| Surface / Workspace | Route / Host | `super_admin` | `owner` | `manager` | `floor_staff` | `trainer` | `member` | `guest` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Platform Landing & Pricing** | `fitforge.test/` | FULL | FULL | FULL | FULL | FULL | FULL | FULL |
| **Gym Registration & SaaS Onboarding** | `fitforge.test/register-gym` | FULL | FULL | NONE | NONE | NONE | NONE | FULL |
| **Super Admin Console** | `fitforge.test/super-admin/*` | FULL | NONE | NONE | NONE | NONE | NONE | NONE |
| **Public Gym Portal** | `{slug}.fitforge.test/` | FULL | FULL | FULL | FULL | FULL | FULL | FULL |
| **Kiosk Check-In Terminal** | `{slug}.fitforge.test/kiosk` | FULL | FULL | FULL | FULL | NONE | NONE | NONE |
| **Owner Executive Workspace** | `{slug}.fitforge.test/workspaces/owner/*` | AUDITED*| FULL | NONE | NONE | NONE | NONE | NONE |
| **Manager Operations Workspace** | `{slug}.fitforge.test/workspaces/admin/*` | AUDITED*| FULL | FULL | NONE | NONE | NONE | NONE |
| **Front Desk Workspace** | `{slug}.fitforge.test/workspaces/front-desk/*` | AUDITED*| FULL | FULL | FULL | NONE | NONE | NONE |
| **Trainer Coaching Workspace** | `{slug}.fitforge.test/workspaces/trainer/*` | AUDITED*| FULL | FULL | NONE | FULL | NONE | NONE |
| **Member Fitness Hub** | `{slug}.fitforge.test/workspaces/member/*` | AUDITED*| NONE | NONE | NONE | NONE | OWN | NONE |
| **Account Settings & Security** | `*/settings/*` | FULL | OWN | OWN | OWN | OWN | OWN | NONE |

*\*Note: `super_admin` access to tenant workspaces is strictly permitted via authorized, time-limited, audited impersonation sessions.*

---

## 3. Entity CRUD & Operational Capability Matrix

### 3.1. Tenant & Facility Governance

| Entity / Operation | `super_admin` | `owner` | `manager` | `floor_staff` | `trainer` | `member` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Gym Master Record (Provision / Suspend)**| FULL | NONE | NONE | NONE | NONE | NONE |
| **Gym Profile & Branding (`brand_color`, Logo)**| FULL | TENANT | READ | READ | READ | READ |
| **Gym Custom Domain Setup** | FULL | TENANT | NONE | NONE | NONE | NONE |
| **Operating Hours & Facilities** | FULL | TENANT | TENANT | READ | READ | READ |
| **Bank Payout Account (Stripe Connect)** | FULL | TENANT | NONE | NONE | NONE | NONE |
| **Audit Logs (Platform-wide)** | FULL | NONE | NONE | NONE | NONE | NONE |
| **Audit Logs (Tenant-scoped)** | FULL | TENANT | READ | NONE | NONE | NONE |

### 3.2. People, Rosters & Profiles

| Entity / Operation | `super_admin` | `owner` | `manager` | `floor_staff` | `trainer` | `member` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Member Profiles (`member_profiles` List)** | AUDITED* | TENANT | TENANT | TENANT | ASSIGNED | NONE |
| **Member Onboarding (Create Profile)** | AUDITED* | TENANT | TENANT | TENANT | NONE | NONE |
| **Member Profile (Edit Demographics)** | AUDITED* | TENANT | TENANT | TENANT | NONE | OWN |
| **Member Deletion / Removal** | AUDITED* | TENANT | NONE | NONE | NONE | NONE |
| **Employee Profiles (`employee_profiles` List)**| AUDITED* | TENANT | TENANT | READ | READ | READ |
| **Employee Hiring / Role Assignment** | AUDITED* | TENANT | NONE | NONE | NONE | NONE |
| **Employee Compensation (Salary, Commission)**| AUDITED* | TENANT | NONE | NONE | NONE | NONE |
| **Trainer Assignment to Member** | AUDITED* | TENANT | TENANT | NONE | NONE | NONE |

### 3.3. Packages, Bookings & Financial Operations

| Entity / Operation | `super_admin` | `owner` | `manager` | `floor_staff` | `trainer` | `member` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Packages (`packages` Create / Edit)** | AUDITED* | TENANT | TENANT | NONE | NONE | READ |
| **Bookings (`bookings` Create / Assign)** | AUDITED* | TENANT | TENANT | TENANT | NONE | NONE |
| **Membership Freezes (`membership_freezes`)** | AUDITED* | TENANT | TENANT | NONE | NONE | NONE |
| **Collect POS Payment (`payments.collect_pos`)**| AUDITED* | TENANT | TENANT | TENANT | NONE | NONE |
| **View Payment Ledger (`payments.view_ledger`)**| AUDITED* | TENANT | **NONE** | **NONE** | NONE | NONE |
| **Gross Financial Reports (`financial.reports`)**| AUDITED* | TENANT | **NONE** | **NONE** | NONE | NONE |
| **Submit Refund Request (`refunds.request`)** | AUDITED* | TENANT | TENANT | TENANT | TENANT | OWN |
| **Review Assigned Refund (`refunds.review_assigned`)**| AUDITED*| TENANT | **ASSIGNED**| **NONE** | NONE | NONE |
| **Approve Refund (`refunds.approve`)** | AUDITED* | TENANT | **NONE** | **NONE** | NONE | NONE |
| **Execute Refund (`refunds.execute`)** | AUDITED* | TENANT | **NONE** | **NONE** | NONE | NONE |
| **Personal Payment Receipts (`payments`)** | AUDITED* | TENANT | OWN | OWN | NONE | OWN |

### 3.4. Attendance, Access & Kiosk Operations

| Entity / Operation | `super_admin` | `owner` | `manager` | `floor_staff` | `trainer` | `member` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Launch Kiosk Check-In Mode** | AUDITED* | TENANT | TENANT | TENANT | NONE | NONE |
| **Manual Desk Check-in Override** | AUDITED* | TENANT | TENANT | TENANT | ASSIGNED | NONE |
| **Self Check-in (QR / Barcode Scanner)** | AUDITED* | TENANT | TENANT | TENANT | NONE | OWN |
| **Facility Attendance History** | AUDITED* | TENANT | TENANT | READ | NONE | NONE |
| **Personal Attendance History** | AUDITED* | TENANT | TENANT | READ | ASSIGNED | OWN |

### 3.5. Fitness, Workouts & Biometrics

| Entity / Operation | `super_admin` | `owner` | `manager` | `floor_staff` | `trainer` | `member` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Master Exercise Catalog (`exercises`)** | FULL | READ | READ | READ | READ | READ |
| **Workout Templates (`workouts`)** | AUDITED* | TENANT | TENANT | NONE | ASSIGNED | OWN |
| **Workout Logs & Set/Rep Tracking** | AUDITED* | TENANT | TENANT | NONE | ASSIGNED | OWN |
| **Body Measurements (`measurements`)** | AUDITED* | TENANT | TENANT | NONE | ASSIGNED | OWN |
| **Fitness Goals & Streaks** | AUDITED* | TENANT | TENANT | NONE | ASSIGNED | OWN |
| **AI Workout Generation** | AUDITED* | TENANT | TENANT | NONE | ASSIGNED | OWN |

---

## 4. Field-Level Masking & Sensitive PII Redaction

To maintain enterprise data privacy:
1. **Financial Instruments:** Masked credit card numbers (`last4` only) and masked payment tokens. Staff and Managers never receive raw tokens.
2. **Staff Compensation:** `hourly_rate` and `commission_rate` in `employee_profiles` are stripped from responses for all users except `owner` and `super_admin`.
3. **Medical Conditions:** `medical_conditions` in `member_profiles` are visible strictly to assigned trainers, facility owners, and the member themselves. Front-desk staff see only a high-level alert pill (`has_medical_alert: true`).
4. **Manager Financial Isolation:** Financial endpoints (`/api/finance/export`, `/api/financial-ledger`) reject Manager requests with HTTP 403 Forbidden.

---

## 5. Mandatory Architecture Governance Sections

### 5.1. Verified Current Implementation
- Role checks in `app/Http/Controllers/DashboardController.php` currently permit owners to view financials, but lack granular capability enforcement between managers and floor staff.
- Existing database columns exist across `member_profiles`, `employee_profiles`, `payments`, and `refund_requests`.

### 5.2. Proposed Target Architecture
- Strict enforcement of the visibility matrix via explicit Laravel Policies.
- Removal of Manager access to financial ledgers and gross reports.
- Limitation of Manager refund capabilities to assigned review only.

### 5.3. Unverified Assumptions
- That all current gym owners agree that managers should not view gross gym financial reports.

### 5.4. Decisions Requiring Approval
- **ADR-05:** Approval of the strict financial visibility barrier excluding Managers from financial ledgers and reports.

### 5.5. Dependencies and Risks
- **Risk:** Existing managers who previously accessed financial screens may experience confusion when restricted.
- **Mitigation:** Clear UI empty states explaining that financial reporting requires gym owner authority.
