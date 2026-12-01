<?php

use App\Http\Middleware\ResolveTenant;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    // Seed Spatie roles and tenant data for tests
    $this->artisan('db:seed');
    $this->gym = Gym::where('slug', 'central')->first();
    $this->context = app(TenantContext::class);
    $this->context->reset();
});

test('tenant context singleton stores active tenant and syncs spatie team context', function () {
    expect($this->context->hasTenant())->toBeFalse();
    expect($this->context->getTenantId())->toBeNull();

    $this->context->setTenant($this->gym);

    expect($this->context->hasTenant())->toBeTrue();
    expect($this->context->getTenantId())->toBe($this->gym->id);
    expect($this->context->slug())->toBe('central');
    expect($this->context->currencySymbol())->toBe('₹');
    expect($this->context->brandColor())->toBe('#6366f1');
    expect(getPermissionsTeamId())->toBe($this->gym->id);

    $this->context->reset();

    expect($this->context->hasTenant())->toBeFalse();
    expect($this->context->getTenantId())->toBeNull();
    expect(getPermissionsTeamId())->toBeNull();
});

test('resolve tenant middleware resolves gym via request header X-Tenant-Slug', function () {
    $request = Request::create('/dashboard', 'GET');
    $request->headers->set('X-Tenant-Slug', 'central');

    $middleware = app(ResolveTenant::class);
    $middleware->handle($request, function ($req) {
        expect($req->attributes->get('tenant'))->not->toBeNull();
        expect($req->attributes->get('tenant')->slug)->toBe('central');
        expect(app(TenantContext::class)->getTenantId())->toBe($this->gym->id);
        return response('ok');
    });
});

test('resolve tenant middleware resolves gym via request header X-Tenant-ID', function () {
    $request = Request::create('/dashboard', 'GET');
    $request->headers->set('X-Tenant-ID', (string) $this->gym->id);

    $middleware = app(ResolveTenant::class);
    $middleware->handle($request, function ($req) {
        expect($req->attributes->get('tenant')->id)->toBe($this->gym->id);
        expect(app(TenantContext::class)->hasTenant())->toBeTrue();
        return response('ok');
    });
});

test('resolve tenant middleware resolves gym via authenticated user gym_id', function () {
    $member = User::where('email', 'member@fitforge.com')->first();
    expect($member->gym_id)->toBe($this->gym->id);

    $request = Request::create('/dashboard', 'GET');
    $request->setUserResolver(fn () => $member);

    $middleware = app(ResolveTenant::class);
    $middleware->handle($request, function ($req) {
        expect($req->attributes->get('tenant')->id)->toBe($this->gym->id);
        expect(app(TenantContext::class)->getTenantId())->toBe($this->gym->id);
        return response('ok');
    });
});

test('resolve tenant middleware resolves gym via subdomain host', function () {
    $request = Request::create('http://central.localhost/dashboard', 'GET');

    $middleware = app(ResolveTenant::class);
    $middleware->handle($request, function ($req) {
        expect($req->attributes->get('tenant')->slug)->toBe('central');
        expect(app(TenantContext::class)->slug())->toBe('central');
        return response('ok');
    });
});

test('resolve tenant middleware ignores reserved subdomains like www, app, admin', function () {
    $request = Request::create('http://www.fitforge.app/', 'GET');

    $middleware = app(ResolveTenant::class);
    $middleware->handle($request, function ($req) {
        expect($req->attributes->get('tenant'))->toBeNull();
        expect(app(TenantContext::class)->hasTenant())->toBeFalse();
        return response('ok');
    });
});

test('belongs to tenant trait automatically scopes queries when tenant context is active', function () {
    // Create a secondary gym
    $otherOwner = User::factory()->create(['role' => 'owner']);
    $gym2 = Gym::create([
        'name' => 'Metro Fitness',
        'slug' => 'metro',
        'owner_id' => $otherOwner->id,
        'brand_color' => '#10b981',
        'status' => 'active',
    ]);

    // Create a package in gym 1 and gym 2
    $pkg1 = Package::create([
        'gym_id' => $this->gym->id,
        'package_name' => 'Central Gold Pass',
        'price' => 5000,
        'duration_days' => 90,
    ]);

    $pkg2 = Package::create([
        'gym_id' => $gym2->id,
        'package_name' => 'Metro Silver Pass',
        'price' => 3000,
        'duration_days' => 30,
    ]);

    // Without tenant context, fail-closed isolation throws MissingTenantContextException
    $this->context->reset();
    expect(fn () => Package::count())->toThrow(\App\Exceptions\MissingTenantContextException::class);

    // With tenant context set to Gym 1 (Central)
    $this->context->setTenant($this->gym);
    $scopedPackages = Package::all();
    expect($scopedPackages->pluck('id'))->toContain($pkg1->id);
    expect($scopedPackages->pluck('id'))->not->toContain($pkg2->id);

    // With tenant context set to Gym 2 (Metro)
    $this->context->setTenant($gym2);
    $scopedPackages2 = Package::all();
    expect($scopedPackages2->pluck('id'))->toContain($pkg2->id);
    expect($scopedPackages2->pluck('id'))->not->toContain($pkg1->id);

    // scopeWithoutTenant bypasses global scope
    $allPackages = Package::withoutTenant()->get();
    expect($allPackages->pluck('id'))->toContain($pkg1->id);
    expect($allPackages->pluck('id'))->toContain($pkg2->id);

    // scopeForTenant queries specified tenant
    $forGym1 = Package::forTenant($this->gym->id)->get();
    expect($forGym1->pluck('id'))->toContain($pkg1->id);
    expect($forGym1->pluck('id'))->not->toContain($pkg2->id);
});

test('belongs to tenant automatically populates gym_id on model creation when tenant context is active', function () {
    $this->context->setTenant($this->gym);

    $package = Package::create([
        'package_name' => 'Auto Tenant Package',
        'price' => 1999,
        'duration_days' => 30,
    ]);

    expect($package->gym_id)->toBe($this->gym->id);
});

test('gym model has unique qr_token and currency_symbol attributes populated', function () {
    expect($this->gym->qr_token)->not->toBeNull();
    expect($this->gym->currency_symbol)->toBe('₹');
    expect($this->gym->min_initial_payment_type)->toBe('percentage');
    expect((float) $this->gym->min_initial_payment_val)->toBe(30.0);
});

test('users table has gym_id and approval_status columns', function () {
    $member = User::where('email', 'member@fitforge.com')->first();
    expect($member->gym_id)->toBe($this->gym->id);
    expect($member->approval_status)->toBe('approved');
});
