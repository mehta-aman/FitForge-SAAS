# FITFORGE ATHLETE WORKSPACE — ROUTE & PERMISSION MATRIX
**Document Reference:** `docs/audits/MEMBER_ROUTE_PERMISSION_MATRIX.md`  
**Application:** FitForge Gym Management SaaS  
**Stage:** Stage 0 Read-Only Audit  
**Date:** November 30, 2026  

---

## 1. ROUTE ACCESS & PERMISSION MATRIX

| Route Path | Route Name | Method | Controller & Action | Allowed Roles | Tenancy Isolation Rule | Data Minimization Policy |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/workspace/member` | `workspace.member` | `GET` | `WorkspaceController@member` | `member`, `floor_staff`, `trainer`, `manager`, `owner`, `super_admin` | Scoped to active gym session or `user.gym_id`. Fail-closed if no gym context or unapproved. | Returns athlete-only telemetry (`$isMember = true`). Gross financials zeroed out. Other members' records withheld. |
| `/workspaces/member` | `workspaces.member` | `GET` | `WorkspaceController@member` | Same as above (URL alias) | Same as above. | Same as above. |
| `/api/member/gym-directory` | `api.member.gym-directory` | `GET` | `MemberGymController@directory` | Any authenticated user | Returns active registered gyms only. Multi-tenant public catalog. | Exposes public facility metadata, packages, and caller's own application status. |
| `/api/member/my-gym-data` | `api.member.my-gym-data` | `GET` | `MemberGymController@myGymData` | Any authenticated member | Scoped to caller's `gym_user` approved and pending records. | Returns caller's active pass, digital QR token, member code, and facility details. |
| `/api/member/gyms/{gym}/request-join` | `api.member.gyms.request-join` | `POST` | `MemberGymController@requestJoin` | Any authenticated user | Enforces target gym must have `status = 'active'`. Creates `gym_user` pending row. | Validates package ownership and applicant note (max 500 chars). |
| `/api/member/gyms/{gym}/cancel-request` | `api.member.gyms.cancel-request` | `POST` | `MemberGymController@cancelRequest` | Authenticated applicant | Scoped strictly to caller's pending record at target gym. | Audit trail logged in `PlatformAuditService`. |
| `/api/measurements` | `api.measurements.store` | `POST` | `DashboardController@storeMeasurement` | `member`, `owner`, `manager` | Enforces active tenant scope. User can only record measurements for themselves. | Validates weight, body fat %, chest, waist, hips, arms, thighs. |
| `/api/measurements/{measurement}` | `api.measurements.destroy` | `DELETE` | `DashboardController@destroyMeasurement` | `member` (owner of measurement) | Enforces tenancy and record ownership. Athletes cannot delete others' logs. | Hard deletion of caller's record. |
| `/api/workouts/log-set` | `api.workouts.log-set` | `POST` | `DashboardController@logWorkoutSet` | `member`, `trainer` | Enforces active tenant context. Scoped to caller's active workout plan. | Validates exercise ID, set number, weight kg, reps. |
| `/api/facility/switch` | `api.facility.switch` | `POST` | `FacilityContextController@switch` | User with approved `gym_user` status at target facility | Verifies target gym status and user's approved membership row. | Prevents unauthorized cross-tenant switching. |
| `/logout` | `logout` | `POST` | Fortify `AuthenticatedSessionController@destroy` | Authenticated user | Destroys session, regenerates CSRF token. | Clears sensitive session payload. |

---

## 2. NAVIGATION DESTINATION MAPPING

To deliver a high-performance athlete experience, the workspace maps its 5 primary ergonomic navigation targets to existing, verified backend tab states without inventing new routes:

| Primary Destination | Nav ID | Core Icon | Verified Active Tab | Backing Sub-Features | Access Requirements |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Home** | `overview` | `Calendar` / `Flame` | `overview` | Today's routine, streak counter, check-in QR pass, visits this month, last check-in, recent lost & found. | Member authenticated. |
| **Train** | `fitness` | `Dumbbell` / `Activity` | `fitness` / `exercises` | Workout routines, day splits, sets logger, centralized exercise library with category & equipment filters. | Member authenticated. |
| **Progress** | `biometrics` | `TrendingUp` / `Activity` | `biometrics` | Weight progress chart, Dexa scan metrics, historical measurements logger, target body weight tracker. | Member authenticated. |
| **Activity** | `finance` | `CreditCard` / `Clock` | `finance` / `lostfound` | Membership invoices, receipts, payment statuses, balance dues, lost & found facility feed. | Member authenticated. |
| **Profile** | `profile` | `UserCheck` / `Building2` | `profile` / `mygym` | Member code, personal stats, emergency contact, active facility details, digital pass, find-a-gym directory. | Member authenticated. |

---

## 3. STRICT DATA ACCESS BOUNDARIES FOR ATHLETES

1. **Member Record Isolation:** Athletes receive strictly their own user record in Inertia props. Database queries filter by `where('id', $currentUser->id)`.
2. **Gross Financial Isolation:** Gross financial KPIs (revenue MTD, outstanding gym dues, total refunds) are zeroed out and withheld (`canViewGrossFinancials = false`).
3. **Multi-Tenant Integrity:** Athlete queries are shielded by the `BelongsToTenant` trait and active gym scope. Attempted cross-tenant access triggers `403 Forbidden`.
4. **Pass & Check-in Token Shielding:** Athlete passes and QR check-in tokens are validated against the gym's database table and active booking expiration date.
