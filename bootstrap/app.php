<?php

use App\Http\Middleware\EnsureActiveMembership;
use App\Http\Middleware\EnsureSuperAdmin;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\ResolveTenant;
use App\Http\Middleware\ValidateImpersonationSession;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\SubstituteBindings;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Trust reverse-proxy headers (X-Forwarded-*) from PaaS load balancers such as EthioDeploy
        $middleware->trustProxies(at: '*');
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);
        $middleware->validateCsrfTokens(except: []);

        $middleware->web(append: [
            ResolveTenant::class,
            EnsureActiveMembership::class,
            ValidateImpersonationSession::class,
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'tenant' => ResolveTenant::class,
            'active_membership' => EnsureActiveMembership::class,
            'super_admin' => EnsureSuperAdmin::class,
            'validate_support_session' => ValidateImpersonationSession::class,
        ]);

        // Resolve active tenant before route model binding runs so BelongsToTenant global scopes apply
        $middleware->prependToPriorityList(
            SubstituteBindings::class,
            ResolveTenant::class,
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => ! $request->header('X-Inertia') && ($request->is('api/*') || $request->expectsJson()),
        );

        $exceptions->render(function (ModelNotFoundException $e, Request $request) {
            if ($request->header('X-Inertia')) {
                return redirect()->back()->with('error', 'The requested record could not be found or has been modified.');
            }
        });

        $exceptions->render(function (NotFoundHttpException $e, Request $request) {
            if ($request->header('X-Inertia')) {
                return redirect()->back()->with('error', 'The requested page or resource could not be found.');
            }
        });
    })->create();
