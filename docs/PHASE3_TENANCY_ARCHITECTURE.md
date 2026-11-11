# FITFORGE ARCHITECTURE SPECIFICATION
## Phase 3 — Multi-Tenant Resolution, Isolation & Leak Prevention

- **Document ID:** `FITFORGE-ARCH-P3-002`
- **Module:** `Core/Tenancy`
- **Status:** Architecture Proposal / Ready for Implementation Authorization
- **Target Framework:** Laravel 13 (PHP 8.4) + Inertia React 19 + MySQL 8.0+

---

## 1. Tenancy Architecture Model

FitForge adopts a **Single-Database Multi-Tenant Shared-Schema Architecture with Row-Level Isolation (Discriminator Column)**. Every tenant-owned table features a non-nullable `gym_id BIGINT UNSIGNED` foreign key indexed with tenant composite keys.

### Why Shared-Database over Multi-Database?
1. **Cost & Operational Simplicity:** Managing separate databases for hundreds of small-to-medium gyms imposes severe migration latency, connection pooling bottlenecks, and maintenance overhead on macOS local dev and standard cloud VPS infrastructure.
2. **Global Identity Cross-Pollination:** Users holding simultaneous roles across gyms (e.g. member at Gym A, coach at Gym B) require cross-gym queries for notifications and gym-switching that are trivial in a shared database but complex and slow across multiple databases.
3. **Pest Testing Performance:** Shared-database migrations and in-memory transactional rollbacks allow the entire security test suite to execute in milliseconds without provisioning isolated SQLite/MySQL databases per test.

---

## 2. Complete Tenant Resolution Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User as Client Browser / API
    participant Web as Web Server (Nginx / Caddy)
    participant Mid as ResolveTenant Middleware
    participant Svc as TenantContext Singleton
    participant Scope as Eloquent TenantScope
    participant App as Application Controller

    User->>Web: Request GET https://metro.fitforge.test/members
    Web->>Mid: Forward Host Header ("metro.fitforge.test")
    Mid->>Mid: Extract Subdomain ("metro")
    
    alt Is Root Domain (app.fitforge.test or fitforge.test)
        Mid->>Svc: Set Context to NULL (Platform Context)
        Mid->>App: Proceed to Marketing / Platform Super Admin Route
    else Subdomain / Custom Domain Found
        Mid->>Mid: Query Gym by Slug / Domain (Cached in Redis/Cache)
        alt Gym Not Found
            Mid-->>User: 404 Not Found ("Gym tenant does not exist") [FAIL-CLOSED]
        else Gym Status == 'suspended'
            Mid-->>User: 403 Forbidden ("Gym account suspended") [FAIL-CLOSED]
        else Gym Active
            Mid->>Svc: Initialize TenantContext(gym)
            Mid->>Scope: Register Active Tenant ID in Global Scope
            Mid->>App: Proceed to Tenant Controller
            App-->>User: Render Response (Inertia Props + Tenant CSS)
        end
    end
```

### Context Breakdown:
1. **Platform Root Domain (`fitforge.test`, `app.fitforge.test`):**
   - Tenant context is explicitly `null`.
   - Accessible only to marketing landing pages, global authentication endpoints (`/login`, `/register`), and Platform Super Admin management (`/super-admin`).
   - Tenant-scoped controllers automatically reject requests executing in root context.
2. **Gym Subdomains (`{slug}.fitforge.test`):**
   - Subdomain matches `gyms.slug` (e.g., `iron-forge`, `metro-fitness`).
   - Tenant context is set to that specific `Gym` model.
3. **Local Development Resolution (`localhost`, `127.0.0.1`, `*.test`):**
   - In local development where wildcards are not configured on local DNS, resolution supports three transparent fallback vectors:
     - Vector A: Subdomain via `/etc/hosts` or dnsmasq (`metro.fitforge.test:8000`).
     - Vector B: Request Header `X-Gym-Slug: metro` (ideal for API testing and Pest).
     - Vector C: Session/Query override in `local` environment (`?tenant=metro`).
4. **Future Custom Domains (`gymcustomdomain.com`):**
   - Look up `gyms.custom_domain = :host`. If verified via CNAME/SSL, resolves that gym.
5. **Invalid Gym Slugs (Fail-Closed):**
   - If a requested slug does not exist in `gyms`, the middleware aborts immediately with **HTTP 404 (Not Found)**.
   - It **NEVER** falls back to a default gym or platform context.
6. **Suspended Gyms:**
   - If `gyms.status === 'suspended'`, middleware terminates execution with **HTTP 403 (Forbidden)** and renders a glassmorphic suspension notice.

---

## 3. Tenant Context Singleton & Thread Safety

The `TenantContext` service is registered as a scoped singleton in the Laravel container:

```php
namespace App\Core\Tenancy;

use App\Modules\Gym\Models\Gym;
use App\Core\Tenancy\Exceptions\MissingTenantContextException;

class TenantContext
{
    protected ?Gym $currentTenant = null;

    public function set(?Gym $tenant): void
    {
        $this->currentTenant = $tenant;
    }

    public function get(): ?Gym
    {
        return $this->currentTenant;
    }

    public function getOrFail(): Gym
    {
        if ($this->currentTenant === null) {
            throw new MissingTenantContextException("Operation requires an active tenant context.");
        }
        return $this->currentTenant;
    }

    public function id(): ?int
    {
        return $this->currentTenant?->id;
    }

    public function idOrFail(): int
    {
        return $this->getOrFail()->id;
    }

    public function isSet(): bool
    {
        return $this->currentTenant !== null;
    }

    public function clear(): void
    {
        $this->currentTenant = null;
    }

    /**
     * Run a callable inside a temporary tenant context (used in Queues & CLI)
     */
    public function runAs(Gym $tenant, callable $callback): mixed
    {
        $previous = $this->currentTenant;
        $this->set($tenant);
        try {
            return $callback($tenant);
        } finally {
            $this->set($previous);
        }
    }
}
```

---

## 4. Automatic Row-Level Scoping (`BelongsToTenant` Trait)

All tenant-owned models implement `BelongsToTenant`:

```php
namespace App\Core\Tenancy\Traits;

use App\Core\Tenancy\Scopes\TenantScope;
use App\Modules\Gym\Models\Gym;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

trait BelongsToTenant
{
    public static function bootBelongsToTenant(): void
    {
        static::addGlobalScope(new TenantScope());

        // Automatically stamp gym_id on model creation
        static::creating(function ($model) {
            if (empty($model->gym_id)) {
                $tenantContext = app(\App\Core\Tenancy\TenantContext::class);
                $model->gym_id = $tenantContext->idOrFail();
            }
        });
    }

    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }
}
```

### The Eloquent `TenantScope`
```php
namespace App\Core\Tenancy\Scopes;

use App\Core\Tenancy\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

class TenantScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        $tenantContext = app(TenantContext::class);

        if ($tenantContext->isSet()) {
            $builder->where($model->qualifyColumn('gym_id'), '=', $tenantContext->idOrFail());
        } else {
            // FAIL-CLOSED: If no tenant is bound, prevent query from reading any records
            // unless model query explicitly opted into withoutTenancy()
            $builder->whereRaw('1 = 0');
        }
    }
}
```

---

## 5. Defense-in-Depth: Preventing Tenant Leakage

| Vulnerability Vector | Attack Scenario | FitForge Architectural Defense |
| :--- | :--- | :--- |
| **1. Direct Record ID Access (IDOR)** | Attacker at Gym A queries `/api/members/999` where `id 999` belongs to Gym B. | `TenantScope` ensures `where gym_id = current_gym` is appended. The query returns 0 rows, triggering Laravel's `ModelNotFoundException` (HTTP 404). |
| **2. Route Model Binding** | Controller type-hints `public function show(Member $member)`. | Custom Route Model Binding resolver scopes binding to `TenantContext::idOrFail()`. Cross-tenant lookup fails with 404 before controller code ever runs. |
| **3. Nested Relationships** | Booking belongs to Gym A; attacker attempts to attach a Payment from Gym B. | Eloquent event listener checks foreign key parent: `if ($payment->booking->gym_id !== $tenant->id) throw SecurityException`. |
| **4. Queued Background Jobs** | Worker processes invoice generation without knowing tenant context. | All queued jobs implement `TenantContextAware` trait. Job serializes `gym_id`; worker calls `TenantContext::set($gym)` upon un-serialization and `clear()` in `tearDown()`. |
| **5. File Storage Collisions** | Member at Gym A uploads `avatar.png` overwriting or viewing member at Gym B. | Multi-tenant filesystem abstraction. Tenant files are isolated at path: `storage/app/tenants/{gym_uuid}/{category}/{filename}`. |
| **6. Cache Pollution** | Caching `members_count` under key `'members_count'`. | Cache keys are automatically prefixed via `TenantContext`: `tenant:{gym_id}:members_count`. |
| **7. Scheduled Cron Tasks** | Daily attendance cleanup runs globally. | Scheduled jobs loop over `Gym::where('status', 'active')->cursor()` and execute via `TenantContext::runAs($gym, fn() => ...)`. |
