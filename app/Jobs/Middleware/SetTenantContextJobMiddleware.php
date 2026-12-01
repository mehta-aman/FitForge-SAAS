<?php

namespace App\Jobs\Middleware;

use App\Models\Gym;
use App\Services\TenantContext;
use Closure;

class SetTenantContextJobMiddleware
{
    /**
     * Create a new job middleware instance.
     *
     * @param int|Gym|null $tenant Target gym ID or Gym instance
     */
    public function __construct(
        protected int|Gym|null $tenant = null
    ) {}

    /**
     * Process the queued job with guaranteed tenant context isolation.
     * Uses try ... finally to ensure no context leaks to subsequent jobs on worker reuse.
     *
     * @param object $job
     * @param Closure $next
     * @return mixed
     */
    public function handle(object $job, Closure $next): mixed
    {
        $tenantContext = app(TenantContext::class);
        $previousTenant = $tenantContext->getTenant();
        $previousDomainContext = $tenantContext->isDomainContext();

        try {
            if ($this->tenant instanceof Gym) {
                $tenantContext->setTenant($this->tenant);
            } elseif (is_numeric($this->tenant)) {
                $gym = Gym::find((int) $this->tenant);
                if ($gym) {
                    $tenantContext->setTenant($gym);
                } else {
                    $tenantContext->reset();
                }
            } elseif ($this->tenant === null) {
                // If job carries a gymId or gym property
                if (isset($job->gymId) && is_numeric($job->gymId)) {
                    $gym = Gym::find((int) $job->gymId);
                    if ($gym) {
                        $tenantContext->setTenant($gym);
                    }
                } elseif (isset($job->gym) && $job->gym instanceof Gym) {
                    $tenantContext->setTenant($job->gym);
                }
            }

            return $next($job);
        } finally {
            if ($previousTenant) {
                $tenantContext->setTenant($previousTenant, $previousDomainContext);
            } else {
                $tenantContext->reset();
            }
        }
    }
}
