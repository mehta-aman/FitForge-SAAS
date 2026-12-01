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
            $isDomainContext = (bool) $request->attributes->get('is_tenant_domain', false);
            $this->tenantContext->setTenant($gym, $isDomainContext);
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
                    'secondary_logo_url' => $gym->secondary_logo_url,
                    'favicon_url' => $gym->favicon_url,
                    'address' => $gym->address,
                    'phone' => $gym->phone,
                    'email' => $gym->email,
                    'qr_token' => $gym->qr_token,
                    'status' => $gym->status,
                    'min_initial_payment_type' => $gym->min_initial_payment_type,
                    'min_initial_payment_val' => (float) $gym->min_initial_payment_val,
                    'is_tenant_domain' => $isDomainContext,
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
     * Handle tasks after the response has been sent to the browser.
     * Guarantees tenant context and Spatie team context teardown after request termination.
     */
    public function terminate(Request $request, Response $response): void
    {
        $this->tenantContext->reset();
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
        if (!$request->is('super-admin/*') && !$request->is('api/super-admin/*')) {
            $routeSlug = $request->route('slug') ?? $request->route('gym');
            if ($routeSlug) {
                if ($routeSlug instanceof Gym) {
                    $request->attributes->set('is_tenant_domain', true);
                    return $routeSlug;
                }
                $gym = Gym::where('slug', $routeSlug)->first();
                if ($gym) {
                    $request->attributes->set('is_tenant_domain', true);
                    return $gym;
                }
            }
        }

        $host = $request->getHost();
        $isIp = filter_var($host, FILTER_VALIDATE_IP) !== false;

        // 2. Resolve from custom domain (if not an IP address)
        if (!$isIp) {
            $gymByDomain = Gym::where('custom_domain', $host)->where('status', 'active')->first();
            if ($gymByDomain) {
                $request->attributes->set('is_tenant_domain', true);
                return $gymByDomain;
            }
        }

        // 3. Resolve from Subdomain
        $subdomain = $this->extractSubdomain($host);
        if ($subdomain && !in_array($subdomain, $this->reservedSubdomains, true)) {
            $gymBySubdomain = Gym::where('slug', $subdomain)->where('status', 'active')->first();
            if ($gymBySubdomain) {
                $request->attributes->set('is_tenant_domain', true);
                return $gymBySubdomain;
            }
        }

        // 4. Resolve from API / Kiosk headers
        $headerSlug = $request->header('X-Tenant-Slug');
        if ($headerSlug) {
            $gym = Gym::where('slug', $headerSlug)->first();
            if ($gym) {
                $request->attributes->set('is_tenant_domain', true);
                return $gym;
            }
        }

        $headerId = $request->header('X-Tenant-ID');
        if ($headerId && is_numeric($headerId)) {
            $gym = Gym::find((int) $headerId);
            if ($gym) {
                $request->attributes->set('is_tenant_domain', true);
                return $gym;
            }
        }

        // 5. Fallback to Authenticated User context
        $user = $request->user();
        if ($user) {
            // Check for active, unexpired Super Admin support session
            if ($user->isSuperAdmin()) {
                if ($request->hasSession()) {
                    $supportSession = $request->session()->get('support_session');
                    $gymId = $supportSession['gym_id'] ?? $request->session()->get('impersonated_gym_id');
                    $expiresAt = $supportSession['expires_at'] ?? 0;

                    if ($gymId && ($expiresAt === 0 || now()->timestamp <= $expiresAt)) {
                        $supportGym = Gym::find($gymId);
                        if ($supportGym) {
                            return $supportGym;
                        }
                    }
                }

                // Super Admin has NO ambient tenant context without an active support session
                return null;
            }

            // Phase 1 Step 1.5: Active Facility Session Preference
            if ($request->hasSession()) {
                $activeGymId = $request->session()->get('active_gym_id');
                if ($activeGymId) {
                    $activeGym = Gym::find($activeGymId);
                    if ($activeGym) {
                        return $activeGym;
                    }
                    $request->session()->forget('active_gym_id');
                }
            }

            if ($user->gym_id) {
                return Gym::find($user->gym_id);
            }
            if ($user->ownedGyms()->exists()) {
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
        // Raw IP addresses are never subdomains
        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            return null;
        }

        // Plain localhost without subdomain
        if ($host === 'localhost') {
            return null;
        }

        // Do not treat the configured platform root host (e.g. fitforge.ethiodeploy.app) as a tenant subdomain
        $appHost = parse_url((string) config('app.url'), PHP_URL_HOST);
        if (is_string($appHost) && $appHost !== '' && strcasecmp($host, $appHost) === 0) {
            return null;
        }

        // Check for patterns like {slug}.fitforge.app, {slug}.localhost, {slug}.fitforge.test, {slug}.127.0.0.1.nip.io
        $parts = explode('.', $host);

        // e.g. ironforge.localhost -> count is 2
        if (count($parts) === 2 && $parts[1] === 'localhost') {
            return $parts[0];
        }

        // e.g. ironforge.fitforge.app or ironforge.fitforge.test -> count is 3
        if (count($parts) >= 3) {
            return $parts[0];
        }

        return null;
    }
}
