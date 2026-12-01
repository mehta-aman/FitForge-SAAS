<?php

use App\Exceptions\MissingTenantContextException;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Category;
use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use App\Models\Workout;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->tenantContext = app(TenantContext::class);
    $this->tenantContext->reset();

    $this->ownerA = User::create([
        'name' => 'Owner Alpha',
        'email' => 'alpha_owner_' . uniqid() . '@test.com',
        'password' => bcrypt('password'),
        'role' => 'owner',
        'status' => 'active',
    ]);

    $this->gymA = Gym::create([
        'owner_id' => $this->ownerA->id,
        'name' => 'Alpha Gym',
        'slug' => 'alpha-gym-' . uniqid(),
        'status' => 'active',
    ]);
    $this->ownerA->update(['gym_id' => $this->gymA->id]);

    $this->ownerB = User::create([
        'name' => 'Owner Beta',
        'email' => 'beta_owner_' . uniqid() . '@test.com',
        'password' => bcrypt('password'),
        'role' => 'owner',
        'status' => 'active',
    ]);

    $this->gymB = Gym::create([
        'owner_id' => $this->ownerB->id,
        'name' => 'Beta Gym',
        'slug' => 'beta-gym-' . uniqid(),
        'status' => 'active',
    ]);
    $this->ownerB->update(['gym_id' => $this->gymB->id]);
});

test('test_unscoped_query_on_tenant_model_throws_missing_tenant_exception', function () {
    $this->tenantContext->reset();
    expect($this->tenantContext->hasTenant())->toBeFalse();

    expect(fn () => Booking::all())->toThrow(MissingTenantContextException::class);
    expect(fn () => Package::all())->toThrow(MissingTenantContextException::class);
    expect(fn () => Category::all())->toThrow(MissingTenantContextException::class);
    expect(fn () => Workout::all())->toThrow(MissingTenantContextException::class);
});

test('test_scoped_query_returns_only_active_tenant_data', function () {
    $pkgA = Package::withoutTenant()->create([
        'gym_id' => $this->gymA->id,
        'package_name' => 'Alpha Pass',
        'package_type' => 'monthly',
        'duration_days' => 30,
        'price' => 1500,
        'status' => 'active',
    ]);

    $pkgB = Package::withoutTenant()->create([
        'gym_id' => $this->gymB->id,
        'package_name' => 'Beta Pass',
        'package_type' => 'monthly',
        'duration_days' => 30,
        'price' => 2500,
        'status' => 'active',
    ]);

    // Query under Gym A context
    $this->tenantContext->setTenant($this->gymA);
    $gymAPackages = Package::all();
    expect($gymAPackages)->toHaveCount(1)
        ->and($gymAPackages->first()->id)->toBe($pkgA->id)
        ->and($gymAPackages->pluck('id'))->not->toContain($pkgB->id);

    // Query under Gym B context
    $this->tenantContext->setTenant($this->gymB);
    $gymBPackages = Package::all();
    expect($gymBPackages)->toHaveCount(1)
        ->and($gymBPackages->first()->id)->toBe($pkgB->id)
        ->and($gymBPackages->pluck('id'))->not->toContain($pkgA->id);
});

test('test_creating_model_overrides_client_supplied_gym_id', function () {
    $this->tenantContext->setTenant($this->gymA);

    // Caller attempts to spoof gym_id with Gym B
    $pkg = Package::create([
        'gym_id' => $this->gymB->id,
        'package_name' => 'Spoofed Tier',
        'package_type' => 'monthly',
        'duration_days' => 30,
        'price' => 999,
        'status' => 'active',
    ]);

    // Active tenant A overrides client-supplied gym_id
    expect($pkg->fresh()->gym_id)->toBe($this->gymA->id)
        ->and($pkg->fresh()->gym_id)->not->toBe($this->gymB->id);
});

test('test_without_tenant_scope_allows_authorized_platform_queries', function () {
    $this->tenantContext->reset();

    Package::withoutTenant()->create([
        'gym_id' => $this->gymA->id,
        'package_name' => 'Gym A Plan',
        'package_type' => 'monthly',
        'duration_days' => 30,
        'price' => 1000,
        'status' => 'active',
    ]);

    Package::withoutTenant()->create([
        'gym_id' => $this->gymB->id,
        'package_name' => 'Gym B Plan',
        'package_type' => 'monthly',
        'duration_days' => 30,
        'price' => 2000,
        'status' => 'active',
    ]);

    // withoutTenant scope bypasses global scope without exception
    $allPackages = Package::withoutTenant()->get();
    expect($allPackages)->toHaveCount(2);

    // runWithoutTenant helper bypasses global scope
    $allCategories = $this->tenantContext->runWithoutTenant(function () {
        return Category::all();
    });
    expect($allCategories)->toBeInstanceOf(\Illuminate\Database\Eloquent\Collection::class);
});

test('updating model prevents unauthorized modification of gym_id', function () {
    $this->tenantContext->setTenant($this->gymA);

    $pkg = Package::create([
        'package_name' => 'Immutable Tenant Pass',
        'package_type' => 'monthly',
        'duration_days' => 30,
        'price' => 3000,
        'status' => 'active',
    ]);

    expect(fn () => $pkg->update(['gym_id' => $this->gymB->id]))
        ->toThrow(MissingTenantContextException::class);
});

test('creating tenant model without tenant context throws MissingTenantContextException', function () {
    $this->tenantContext->reset();

    expect(fn () => Package::create([
        'package_name' => 'Orphan Package',
        'package_type' => 'monthly',
        'duration_days' => 30,
        'price' => 500,
        'status' => 'active',
    ]))->toThrow(MissingTenantContextException::class);
});

test('hybrid AuditLog model allows platform entries with null gym_id but scopes queries when tenant active', function () {
    $this->tenantContext->reset();

    // 1. Platform audit log with null gym_id
    $platformLog = AuditLog::withoutTenant()->create([
        'gym_id' => null,
        'action' => 'platform.system_upgrade',
        'reason' => 'Platform wide security patch',
        'created_at' => now(),
    ]);

    expect($platformLog->id)->not->toBeNull()
        ->and($platformLog->gym_id)->toBeNull();

    // 2. Tenant audit log created under Gym A
    $this->tenantContext->setTenant($this->gymA);
    $tenantLog = AuditLog::create([
        'action' => 'facility.checkin',
        'reason' => 'Athlete checked in at front desk',
        'created_at' => now(),
    ]);

    expect($tenantLog->gym_id)->toBe($this->gymA->id);

    // Scoped query under Gym A only returns Gym A logs
    $scopedLogs = AuditLog::all();
    expect($scopedLogs->pluck('id'))->toContain($tenantLog->id)
        ->and($scopedLogs->pluck('id'))->not->toContain($platformLog->id);

    // Global queries require withoutTenant()
    $this->tenantContext->reset();
    expect(fn () => AuditLog::all())->toThrow(MissingTenantContextException::class);

    $allLogs = AuditLog::withoutTenant()->get();
    expect($allLogs->pluck('id'))->toContain($platformLog->id)
        ->and($allLogs->pluck('id'))->toContain($tenantLog->id);
});

test('public gym portal preserves operations through explicit validated tenant resolution', function () {
    $pkg = Package::withoutTenant()->create([
        'gym_id' => $this->gymA->id,
        'package_name' => 'Public Showcase Plan',
        'package_type' => 'standard',
        'duration_days' => 30,
        'price' => 1200,
        'status' => 'active',
    ]);

    // Public portal endpoint resolves tenant from slug
    $response = $this->get("/gym/{$this->gymA->slug}");
    $response->assertStatus(200);

    // Visitor joins via public portal with validated slug
    $joinResponse = $this->post("/gym/{$this->gymA->slug}/join", [
        'name' => 'Portal Athlete',
        'email' => 'athlete_portal_' . uniqid() . '@test.com',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'package_id' => $pkg->id,
        'initial_deposit' => 1200,
        'payment_method' => 'Card',
    ]);

    $joinResponse->assertRedirect('/dashboard');
});
