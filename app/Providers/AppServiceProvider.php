<?php

namespace App\Providers;

use App\Models\FacilityInvitation;
use App\Models\User;
use App\Policies\FacilityInvitationPolicy;
use App\Services\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Queue\Events\JobExceptionOccurred;
use Illuminate\Queue\Events\JobFailed;
use Illuminate\Queue\Events\JobProcessed;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Laravel\Fortify\Fortify;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(\App\Services\TenantContext::class, function () {
            return new \App\Services\TenantContext();
        });

        $this->app->bind(
            \App\Modules\Tenant\Contracts\TenantContextInterface::class,
            \App\Services\TenantContext::class
        );

        $this->app->singleton(
            \App\Modules\Finance\Contracts\ReceiptNumberGeneratorInterface::class,
            \App\Modules\Finance\Services\ReceiptNumberGenerator::class
        );

        $this->app->bind(
            \App\Modules\Finance\Contracts\PaymentServiceInterface::class,
            \App\Modules\Finance\Services\FinancialService::class
        );

        $this->app->bind(
            \App\Modules\Finance\Contracts\ReceiptServiceInterface::class,
            \App\Modules\Finance\Services\ReceiptService::class
        );

        $this->app->bind(
            \App\Modules\Membership\Contracts\MembershipLifecycleServiceInterface::class,
            \App\Modules\Membership\Services\MembershipLifecycleService::class
        );

        $this->app->bind(
            \App\Modules\Governance\Contracts\AuditServiceInterface::class,
            \App\Modules\Governance\Services\AuditService::class
        );

        $this->app->singleton(
            \App\Modules\Governance\Contracts\SupportSessionGovernanceInterface::class,
            \App\Modules\Governance\Services\SupportSessionGovernanceService::class
        );

        $this->app->bind(
            \App\Modules\PlatformServices\Contracts\SupportTicketServiceInterface::class,
            \App\Modules\PlatformServices\Services\SupportTicketService::class
        );

        $this->app->singleton(
            \App\Modules\SaasBilling\Contracts\SaasSubscriptionLifecycleInterface::class,
            \App\Modules\SaasBilling\Services\SaasSubscriptionLifecycleService::class
        );

        $this->app->bind(
            \App\Modules\SaasBilling\Contracts\SaasBillingServiceInterface::class,
            \App\Modules\SaasBilling\Services\SaasBillingService::class
        );

        $this->app->bind(
            \App\Modules\Member\Contracts\MemberServiceInterface::class,
            \App\Modules\Member\Services\MemberService::class
        );

        $this->app->bind(
            \App\Modules\Staff\Contracts\StaffServiceInterface::class,
            \App\Modules\Staff\Services\StaffService::class
        );

        $this->app->bind(
            \App\Modules\Membership\Contracts\PackageServiceInterface::class,
            \App\Modules\Membership\Services\PackageService::class
        );

        $this->app->bind(
            \App\Modules\Operations\Contracts\OperationsServiceInterface::class,
            \App\Modules\Operations\Services\OperationsService::class
        );

        $this->app->bind(
            \App\Modules\Fitness\Contracts\FitnessServiceInterface::class,
            \App\Modules\Fitness\Services\FitnessService::class
        );

        $this->app->bind(
            \App\Modules\Biometrics\Contracts\BiometricsServiceInterface::class,
            \App\Modules\Biometrics\Services\BiometricsService::class
        );

        $this->app->bind(
            \App\Modules\Attendance\Contracts\AttendanceServiceInterface::class,
            \App\Modules\Attendance\Services\AttendanceService::class
        );

        $this->app->bind(
            \App\Modules\Coaching\Contracts\CoachingServiceInterface::class,
            \App\Modules\Coaching\Services\CoachingService::class
        );

        $this->app->bind(
            \App\Modules\Tenant\Contracts\GymConfigurationServiceInterface::class,
            \App\Modules\Tenant\Services\GymConfigurationService::class
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (app()->isProduction() && str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        $this->configureDefaults();
        $this->configureFlexibleAuthentication();
        $this->configureTenantLifecycle();
        $this->configureAuthorization();
        $this->configureRateLimiting();
    }

    /**
     * Configure platform security and super admin authorization gates.
     */
    protected function configureAuthorization(): void
    {
        Gate::policy(FacilityInvitation::class, FacilityInvitationPolicy::class);
        Gate::policy(\App\Models\SaasSubscription::class, \App\Modules\SaasBilling\Policies\SaasBillingPolicy::class);
        Gate::policy(\App\Models\SaasInvoice::class, \App\Modules\SaasBilling\Policies\SaasBillingPolicy::class);
        Gate::policy(\App\Models\SaasPayment::class, \App\Modules\SaasBilling\Policies\SaasBillingPolicy::class);
        Gate::policy(\App\Models\SaasPlan::class, \App\Modules\SaasBilling\Policies\SaasBillingPolicy::class);
        Gate::policy(\App\Models\SupportTicket::class, \App\Modules\PlatformServices\Policies\SupportTicketPolicy::class);
        Gate::policy(\App\Models\MemberProfile::class, \App\Modules\Member\Policies\MemberPolicy::class);
        Gate::policy(\App\Models\EmployeeProfile::class, \App\Modules\Staff\Policies\StaffPolicy::class);
        Gate::policy(\App\Models\Package::class, \App\Modules\Membership\Policies\MembershipPolicy::class);
        Gate::policy(\App\Models\Booking::class, \App\Modules\Membership\Policies\MembershipPolicy::class);
        Gate::policy(\App\Models\Task::class, \App\Modules\Operations\Policies\OperationsPolicy::class);
        Gate::policy(\App\Models\LostAndFound::class, \App\Modules\Operations\Policies\OperationsPolicy::class);
        Gate::policy(\App\Models\Workout::class, \App\Modules\Fitness\Policies\FitnessPolicy::class);
        Gate::policy(\App\Models\Measurement::class, \App\Modules\Biometrics\Policies\BiometricsPolicy::class);
        Gate::policy(\App\Models\Attendance::class, \App\Modules\Attendance\Policies\AttendancePolicy::class);
        Gate::policy(\App\Models\TrainerMemberAssignment::class, \App\Modules\Coaching\Policies\CoachingPolicy::class);

        Gate::define('super_admin.impersonate', function (User $user) {
            if (!$user->isSuperAdmin()) {
                return false;
            }

            try {
                if (!\Illuminate\Support\Facades\Schema::hasTable('permissions') || !\Illuminate\Support\Facades\Schema::hasTable('model_has_permissions')) {
                    return false;
                }
            } catch (\Throwable $e) {
                return false;
            }

            return $user->hasPermissionTo('super_admin.impersonate')
                || DB::table('model_has_permissions')
                    ->join('permissions', 'permissions.id', '=', 'model_has_permissions.permission_id')
                    ->where('model_has_permissions.model_id', $user->id)
                    ->where('model_has_permissions.model_type', get_class($user))
                    ->where('permissions.name', 'super_admin.impersonate')
                    ->exists();
        });
    }

    /**
     * Configure resilient multi-tenant context lifecycle and cleanup hooks.
     * Prevents context leakage across HTTP termination, exceptions, and persistent queue workers.
     */
    protected function configureTenantLifecycle(): void
    {
        // 1. Reset context upon HTTP application termination (normal responses & unhandled exceptions)
        $this->app->terminating(function () {
            if ($this->app->bound(TenantContext::class)) {
                $this->app->make(TenantContext::class)->reset();
            }
        });

        // 2. Guarantee queue worker context isolation across job completions, failures, and exceptions
        Queue::after(function (JobProcessed $event) {
            if ($this->app->bound(TenantContext::class)) {
                $this->app->make(TenantContext::class)->reset();
            }
        });

        Queue::failing(function (JobFailed $event) {
            if ($this->app->bound(TenantContext::class)) {
                $this->app->make(TenantContext::class)->reset();
            }
        });

        Queue::exceptionOccurred(function (JobExceptionOccurred $event) {
            if ($this->app->bound(TenantContext::class)) {
                $this->app->make(TenantContext::class)->reset();
            }
        });
    }

    /**
     * Configure secure Fortify authentication with GAP-07 account status enforcement.
     */
    protected function configureFlexibleAuthentication(): void
    {
        Fortify::authenticateUsing(function ($request) {
            $email = strtolower(trim((string) $request->email));
            $user = User::where('email', $email)->first();

            if (!$user || !Hash::check($request->password, $user->password)) {
                return null;
            }

            // GAP-07: Account-status enforcement (fail-closed for suspended/banned/unapproved accounts)
            if (($user->status ?? 'active') !== 'active' || ($user->approval_status ?? 'approved') !== 'approved') {
                \App\Services\PlatformAuditService::log(
                    action: 'auth.login_denied',
                    gymId: $user->gym_id,
                    entity: $user,
                    reason: "Account status check failed (status: {$user->status}, approval_status: {$user->approval_status})",
                    request: $request
                );

                return null;
            }

            return $user;
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    /**
     * Configure rate limiters for staff invitation endpoints.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('invitation-view', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        RateLimiter::for('invitation-action', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });
    }
}
