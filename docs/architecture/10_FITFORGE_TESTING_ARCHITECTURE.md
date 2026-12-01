# FitForge Master Architecture — Testing Strategy & Quality Assurance
**Document ID:** `ARCH-10-TEST`  
**Classification:** Enterprise Testing & Verification Specification  
**Status:** Validated Architecture Pass (Post-Audit Correction)  
**Date:** November 2026  
**Verified Testing Framework:** Pest PHP 4.7 / PHPUnit 12.5 / Larastan Level 8 / SQLite Testing DB  

---

## 1. Testing Strategy & Quality Assurance Architecture

FitForge enforces an automated test pyramid to guarantee zero cross-tenant data leakage, strict RBAC compliance, and regression-free deployments.

```mermaid
flowchart TD
    subgraph TestPyramid["FitForge Automated Quality Pyramid"]
        E2E["End-to-End Browser Tests (Playwright)\nCritical User Journeys (Onboarding, Kiosk Check-In)"]
        Feature["Security & Boundary Feature Tests (Pest PHP 4.7)\n11 Mandatory Boundary Suites (Tenant Isolation, IDOR, CSRF)"]
        Unit["Unit Tests (Pest PHP 4.7)\nDeterministic Domain Logic, FitnessMetricsService, Proration"]
        StaticAnalysis["Static Analysis & Code Style\nLarastan (PHPStan Level 8), TypeScript tsc, Laravel Pint"]
    end

    StaticAnalysis --> Unit
    Unit --> Feature
    Feature --> E2E
```

---

## 2. The 11 Mandatory Security Boundary Tests

Every deployment to staging or production must pass the following 11 automated security boundary suites:

| Suite ID | Test Suite Name | Target Boundary Verified | Concrete Pass Criteria |
| :--- | :--- | :--- | :--- |
| **SEC-01** | `CrossTenantMemberIsolationTest` | Tenant A attempts to query `MemberProfile::all()` or `/api/members`. | Collection contains ONLY profiles where `gym_id == TenantA.id`. Zero records from Tenant B. |
| **SEC-02** | `CrossTenantIdorRefundTest` | Tenant A owner attempts to approve or process a `RefundRequest` belonging to Tenant B. | Request rejected with HTTP 403 Forbidden; database record unmodified; audit alert recorded. |
| **SEC-03** | `FailClosedTenantContextTest` | Eloquent query executes on a tenant model when `TenantContext::hasTenant() == false`. | ORM throws `MissingTenantContextException`; query does NOT execute against global table. |
| **SEC-04** | `SpatieTeamScopedRoleTest` | User is `gym_owner` at Gym A and `member` at Gym B. User accesses Gym B management route. | Access denied with HTTP 403. Spatie evaluates role strictly within active `team_id`. |
| **SEC-05** | `CsrfProtectionSessionTest` | External client POSTs to session endpoints (`/api/members`, `/api/payments`) without CSRF token. | Request rejected with HTTP 419 Page Expired / CSRF Token Mismatch. |
| **SEC-06** | `SuperAdminDomainIsolationTest` | User attempts to access `/super-admin/*` on a tenant subdomain (`acme.fitforge.test`). | Middleware rejects request with 404 Not Found or redirects to root domain. |
| **SEC-07** | `TenantWorkspaceRootDomainTest` | User attempts to access tenant workspaces (`/workspaces/owner`) on the root platform domain. | Request redirects or throws 404 because no tenant can be resolved from root host. |
| **SEC-08** | `ImpersonationGuardrailTest` | Super Admin in impersonation session attempts destructive action (delete gym, change bank). | Destructive mutation blocked with HTTP 403; session marked with `is_impersonating: true`. |
| **SEC-09** | `RateLimitingThrottleTest` | Attacker floods login or kiosk PIN verification endpoints with 50 requests in 10 seconds. | Throttler triggers HTTP 429 Too Many Requests after rate limit threshold. |
| **SEC-10** | `FieldPiiRedactionTest` | Floor staff user requests member profile payload via Inertia. | Sensitive fields (`credit_card_token`, `medical_conditions`, `ssn`) are omitted or masked. |
| **SEC-11** | `ImmutableAuditLogTest` | User attempts to update or delete a record in `audit_logs`. | Operation fails or throws exception; database trigger rejects update/delete. |

---

## 3. Real Security Test Implementation (Pest PHP 4.7)

### 3.1. Testing Anti-IDOR Refund Protection (`SEC-02`)
```php
it('prevents a gym owner from approving or processing a refund request belonging to another gym', function () {
    $gymA = Gym::factory()->create(['slug' => 'iron-forge']);
    $gymB = Gym::factory()->create(['slug' => 'zenith-fitness']);

    $ownerA = User::factory()->create();
    $ownerA->assignRole('gym_owner', $gymA->id);

    $bookingB = Booking::factory()->create(['gym_id' => $gymB->id]);
    $refundB = RefundRequest::factory()->create([
        'gym_id' => $gymB->id,
        'booking_id' => $bookingB->id,
        'status' => 'pending',
    ]);

    // Owner A attempts to approve Refund B
    $response = $this->actingAs($ownerA)
        ->post("/api/refunds/action", [
            'refund_id' => $refundB->id,
            'action' => 'approve',
        ]);

    $response->assertStatus(403);
    expect($refundB->fresh()->status)->toBe('pending');
});
```

### 3.2. Testing Fail-Closed Tenancy Scoping (`SEC-03`)
```php
it('throws MissingTenantContextException when tenant model is queried without active context', function () {
    app(\App\Services\TenantContext::class)->reset();

    expect(fn () => \App\Models\Payment::all())
        ->toThrow(\App\Exceptions\MissingTenantContextException::class);
});
```

---

## 4. Mandatory Architecture Governance Sections

### 4.1. Verified Current Implementation
- Pest PHP 4.7 (`pestphp/pest: ^4.7`) and PHPUnit 12.5 installed.
- 189 tests / 1,010 assertions currently passing in existing feature suites.
- Tests execute using SQLite in-memory or file databases.

### 4.2. Proposed Target Architecture
- Implement the 11 mandatory security boundary test suites.
- Require 100% pass rate in CI/CD pipeline before any staging/production deployment.

### 4.3. Unverified Assumptions
- That database triggers can be executed in SQLite during testing (SQLite triggers work identically for basic table guards).

### 4.4. Decisions Requiring Approval
- **ADR-02 / ADR-07:** Formal approval of the 11 security boundary tests as mandatory deployment gates.

### 4.5. Dependencies and Risks
- **Risk:** Introducing `StrictBelongsToTenant` will break existing tests that do not initialize tenant context.
- **Mitigation:** Update test helpers with `actingAsTenant($gym)` before enabling fail-closed mode.
