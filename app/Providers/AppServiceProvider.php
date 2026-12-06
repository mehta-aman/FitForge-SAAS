<?php

namespace App\Providers;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\EmployeeProfile;
use App\Models\FacilityInvitation;
use App\Models\LostAndFound;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\SupportTicket;
use App\Models\Task;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Models\Workout;
use App\Modules\Attendance\Contracts\AttendanceServiceInterface;
use App\Modules\Attendance\Policies\AttendancePolicy;
use App\Modules\Attendance\Services\AttendanceService;
use App\Modules\Biometrics\Contracts\BiometricsServiceInterface;
use App\Modules\Biometrics\Policies\BiometricsPolicy;
use App\Modules\Biometrics\Services\BiometricsService;
use App\Modules\Coaching\Contracts\CoachingServiceInterface;
use App\Modules\Coaching\Policies\CoachingPolicy;
use App\Modules\Coaching\Services\CoachingService;
use App\Modules\Finance\Contracts\PaymentServiceInterface;
use App\Modules\Finance\Contracts\ReceiptNumberGeneratorInterface;
use App\Modules\Finance\Contracts\ReceiptServiceInterface;
use App\Modules\Finance\Services\FinancialService;
use App\Modules\Finance\Services\ReceiptNumberGenerator;
use App\Modules\Finance\Services\ReceiptService;
use App\Modules\Fitness\Contracts\FitnessServiceInterface;
use App\Modules\Fitness\Policies\FitnessPolicy;
use App\Modules\Fitness\Services\FitnessService;
use App\Modules\Governance\Contracts\AuditServiceInterface;
use App\Modules\Governance\Contracts\SupportSessionGovernanceInterface;
use App\Modules\Governance\Services\AuditService;
use App\Modules\Governance\Services\SupportSessionGovernanceService;
use App\Modules\Member\Contracts\MemberServiceInterface;
use App\Modules\Member\Policies\MemberPolicy;
use App\Modules\Member\Services\MemberService;
use App\Modules\Membership\Contracts\MembershipLifecycleServiceInterface;
use App\Modules\Membership\Contracts\PackageServiceInterface;
use App\Modules\Membership\Policies\MembershipPolicy;
use App\Modules\Membership\Services\MembershipLifecycleService;
use App\Modules\Membership\Services\PackageService;
use App\Modules\Operations\Contracts\OperationsServiceInterface;
use App\Modules\Operations\Policies\OperationsPolicy;
use App\Modules\Operations\Services\OperationsService;
use App\Modules\PlatformServices\Contracts\SupportTicketServiceInterface;
use App\Modules\PlatformServices\Policies\SupportTicketPolicy;
use App\Modules\PlatformServices\Services\SupportTicketService;
use App\Modules\SaasBilling\Contracts\SaasBillingServiceInterface;
use App\Modules\SaasBilling\Contracts\SaasSubscriptionLifecycleInterface;
use App\Modules\SaasBilling\Policies\SaasBillingPolicy;
use App\Modules\SaasBilling\Services\SaasBillingService;
use App\Modules\SaasBilling\Services\SaasSubscriptionLifecycleService;
use App\Modules\Staff\Contracts\StaffServiceInterface;
use App\Modules\Staff\Policies\StaffPolicy;
use App\Modules\Staff\Services\StaffService;
use App\Modules\Tenant\Contracts\GymConfigurationServiceInterface;
use App\Modules\Tenant\Contracts\TenantContextInterface;
use App\Modules\Tenant\Services\GymConfigurationService;
use App\Policies\FacilityInvitationPolicy;
use App\Services\LoginGreetingService;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Registered;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Queue\Events\JobExceptionOccurred;
use Illuminate\Queue\Events\JobFailed;
use Illuminate\Queue\Events\JobProcessed;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Schema;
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
        $this->app->singleton(TenantContext::class, function () {
            return new TenantContext;
        });

        $this->app->bind(
            TenantContextInterface::class,
            TenantContext::class
        );

        $this->app->singleton(
            ReceiptNumberGeneratorInterface::class,
            ReceiptNumberGenerator::class
        );

        $this->app->bind(
            PaymentServiceInterface::class,
            FinancialService::class
        );

        $this->app->bind(
            ReceiptServiceInterface::class,
            ReceiptService::class
        );

        $this->app->bind(
            MembershipLifecycleServiceInterface::class,
            MembershipLifecycleService::class
        );

        $this->app->bind(
            AuditServiceInterface::class,
            AuditService::class
        );

        $this->app->singleton(
            SupportSessionGovernanceInterface::class,
            SupportSessionGovernanceService::class
        );

        $this->app->bind(
            SupportTicketServiceInterface::class,
            SupportTicketService::class
        );

        $this->app->singleton(
            SaasSubscriptionLifecycleInterface::class,
            SaasSubscriptionLifecycleService::class
        );

        $this->app->bind(
            SaasBillingServiceInterface::class,
            SaasBillingService::class
        );

        $this->app->bind(
            MemberServiceInterface::class,
            MemberService::class
        );

        $this->app->bind(
            StaffServiceInterface::class,
            StaffService::class
        );

        $this->app->bind(
            PackageServiceInterface::class,
            PackageService::class
        );

        $this->app->bind(
            OperationsServiceInterface::class,
            OperationsService::class
        );

        $this->app->bind(
            FitnessServiceInterface::class,
            FitnessService::class
        );

        $this->app->bind(
            BiometricsServiceInterface::class,
            BiometricsService::class
        );

        $this->app->bind(
            AttendanceServiceInterface::class,
            AttendanceService::class
        );

        $this->app->bind(
            CoachingServiceInterface::class,
            CoachingService::class
        );

        $this->app->bind(
            GymConfigurationServiceInterface::class,
            GymConfigurationService::class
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
        $this->configureLoginGreetings();
    }

    /**
     * Queue first-time motivational onboarding and subsequent daily briefings on sign-in.
     */
    protected function configureLoginGreetings(): void
    {
        Event::listen(Registered::class, function (Registered $event): void {
            if ($event->user instanceof User) {
                app(LoginGreetingService::class)->recordSignInAndQueueGreeting($event->user, true);
            }
        });

        Event::listen(Login::class, function (Login $event): void {
            if ($event->user instanceof User) {
                app(LoginGreetingService::class)->recordSignInAndQueueGreeting($event->user, false);
            }
        });
    }

    /**
     * Configure platform security and super admin authorization gates.
     */
    protected function configureAuthorization(): void
    {
        Gate::policy(FacilityInvitation::class, FacilityInvitationPolicy::class);
        Gate::policy(SaasSubscription::class, SaasBillingPolicy::class);
        Gate::policy(SaasInvoice::class, SaasBillingPolicy::class);
        Gate::policy(SaasPayment::class, SaasBillingPolicy::class);
        Gate::policy(SaasPlan::class, SaasBillingPolicy::class);
        Gate::policy(SupportTicket::class, SupportTicketPolicy::class);
        Gate::policy(MemberProfile::class, MemberPolicy::class);
        Gate::policy(EmployeeProfile::class, StaffPolicy::class);
        Gate::policy(Package::class, MembershipPolicy::class);
        Gate::policy(Booking::class, MembershipPolicy::class);
        Gate::policy(Task::class, OperationsPolicy::class);
        Gate::policy(LostAndFound::class, OperationsPolicy::class);
        Gate::policy(Workout::class, FitnessPolicy::class);
        Gate::policy(Measurement::class, BiometricsPolicy::class);
        Gate::policy(Attendance::class, AttendancePolicy::class);
        Gate::policy(TrainerMemberAssignment::class, CoachingPolicy::class);

        Gate::define('super_admin.impersonate', function (User $user) {
            if (! $user->isSuperAdmin()) {
                return false;
            }

            try {
                if (! Schema::hasTable('permissions') || ! Schema::hasTable('model_has_permissions')) {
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

            if (! $user || ! Hash::check($request->password, $user->password)) {
                return null;
            }

            // GAP-07: Account-status enforcement (fail-closed for suspended/banned/unapproved accounts)
            if (($user->status ?? 'active') !== 'active' || ($user->approval_status ?? 'approved') !== 'approved') {
                PlatformAuditService::log(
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
