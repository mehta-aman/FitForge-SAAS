<?php

namespace App\Http\Middleware;

use App\Models\Gym;
use App\Services\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class ResolveTenant
{
    protected TenantContext $tenantContext;

    protected array $reservedSubdomains = [
        'www',
        'app',
        'admin',
        'super-admin',
        'api',
        'platform',
        'localhost',
        'fitforge',
        'mail',
        'test',
        'staging',
    ];

    public function __construct(TenantContext $tenantContext)
    {
        $this->tenantContext = $tenantContext;
    }

    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $gym = $this->resolveGym($request);

        if ($gym) {
            $this->tenantContext->setTenant($gym);
            $request->attributes->set('tenant', $gym);

            if (class_exists(Inertia::class)) {
                Inertia::share('tenant', fn () => [
                    'id' => $gym->id,
                    'uuid' => $gym->uuid,
                    'name' => $gym->name,
                    'slug' => $gym->slug,
                    'brand_color' => $gym->brand_color,
                    'currency_symbol' => $gym->currency_symbol ?? '₹',
                    'logo_url' => $gym->logo_url,
                    'address' => $gym->address,
                    'phone' => $gym->phone,
                    'email' => $gym->email,
                    'qr_token' => $gym->qr_token,
                    'status' => $gym->status,
                    'min_initial_payment_type' => $gym->min_initial_payment_type,
                    'min_initial_payment_val' => (float) $gym->min_initial_payment_val,
                ]);
            }
        } else {
            $this->tenantContext->reset();

            if (class_exists(Inertia::class)) {
                Inertia::share('tenant', null);
            }
        }

        return $next($request);
    }

    /**
     * Resolve gym from route, custom domain, subdomain, header, or authenticated user.
     */
    protected function resolveGym(Request $request): ?Gym
    {
        // Guard against environments where migrations haven't run (e.g. lightweight unit tests)
        try {
            if (!\Illuminate\Support\Facades\Schema::hasTable('gyms')) {
                return null;
            }
        } catch (\Throwable $e) {
            return null;
        }

        // 1. Resolve from route parameter (e.g. /gym/{slug} or /gyms/{slug})
        $routeSlug = $request->route('slug') ?? $request->route('gym');
        if ($routeSlug) {
            if ($routeSlug instanceof Gym) {
                return $routeSlug;
            }
            $gym = Gym::where('slug', $routeSlug)->first();
            if ($gym) {
                return $gym;
            }
        }

        $host = $request->getHost();

        // 2. Resolve from custom domain
        $gymByDomain = Gym::where('custom_domain', $host)->where('status', 'active')->first();
        if ($gymByDomain) {
            return $gymByDomain;
        }

        // 3. Resolve from Subdomain
        $subdomain = $this->extractSubdomain($host);
        if ($subdomain && !in_array($subdomain, $this->reservedSubdomains, true)) {
            $gymBySubdomain = Gym::where('slug', $subdomain)->where('status', 'active')->first();
            if ($gymBySubdomain) {
                return $gymBySubdomain;
            }
        }

        // 4. Resolve from API / Kiosk headers
        $headerSlug = $request->header('X-Tenant-Slug');
        if ($headerSlug) {
            $gym = Gym::where('slug', $headerSlug)->first();
            if ($gym) {
                return $gym;
            }
        }

        $headerId = $request->header('X-Tenant-ID');
        if ($headerId && is_numeric($headerId)) {
            $gym = Gym::find((int) $headerId);
            if ($gym) {
                return $gym;
            }
        }

        // 5. Fallback to Authenticated User context
        $user = $request->user();
        if ($user) {
            if ($user->gym_id) {
                return Gym::find($user->gym_id);
            }
            if ($user->role === 'owner') {
                return $user->ownedGyms()->first();
            }
            // Check pivot
            $pivotGym = $user->gyms()->first();
            if ($pivotGym) {
                return $pivotGym;
            }
        }

        return null;
    }

    /**
     * Extract subdomain from host.
     */
    protected function extractSubdomain(string $host): ?string
    {
        // Check for patterns like {slug}.fitforge.app, {slug}.localhost, {slug}.fitforge.test, {slug}.127.0.0.1.nip.io
        $parts = explode('.', $host);

        // e.g. ironforge.localhost -> count is 2
        if (count($parts) === 2 && $parts[1] === 'localhost') {
            return $parts[0];
        }

        // e.g. ironforge.fitforge.app -> count is 3
        if (count($parts) >= 3) {
            return $parts[0];
        }

        return null;
    }
}
