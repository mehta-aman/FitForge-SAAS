<?php

use App\Jobs\Middleware\SetTenantContextJobMiddleware;
use App\Models\Gym;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');
    $this->tenantContext = app(TenantContext::class);
    $this->tenantContext->reset();

    $this->owner = User::create([
        'name' => 'Gym Owner',
        'email' => 'owner_' . uniqid() . '@fitforge.test',
        'password' => bcrypt('password'),
        'role' => 'owner',
        'status' => 'active',
        'email_verified_at' => now(),
    ]);

    $this->gymA = Gym::create([
        'owner_id' => $this->owner->id,
        'name' => 'Iron Forge Gym',
        'slug' => 'iron-forge-' . uniqid(),
        'status' => 'active',
    ]);

    $this->gymB = Gym::create([
        'owner_id' => $this->owner->id,
        'name' => 'Titan Athletic Club',
        'slug' => 'titan-club-' . uniqid(),
        'status' => 'active',
    ]);
});

test('tenant context initializes active gym and synchronizes Spatie team context', function () {
    $this->tenantContext->setTenant($this->gymA);

    expect($this->tenantContext->hasTenant())->toBeTrue()
        ->and($this->tenantContext->getTenantId())->toBe($this->gymA->id)
        ->and($this->tenantContext->getTenant()->id)->toBe($this->gymA->id)
        ->and(getPermissionsTeamId())->toBe($this->gymA->id);
});

test('tenant context reset clears active gym and Spatie team context', function () {
    $this->tenantContext->setTenant($this->gymA);
    expect(getPermissionsTeamId())->toBe($this->gymA->id);

    $this->tenantContext->reset();

    expect($this->tenantContext->hasTenant())->toBeFalse()
        ->and($this->tenantContext->getTenantId())->toBeNull()
        ->and($this->tenantContext->getTenant())->toBeNull()
        ->and(getPermissionsTeamId())->toBeNull();
});

test('Spatie team context synchronizes user roles strictly per active gym', function () {
    // Ensure roles exist for both teams
    Role::findOrCreate('manager', 'web');
    Role::findOrCreate('trainer', 'web');

    $user = User::factory()->create();

    // Assign 'manager' role in Gym A team context
    setPermissionsTeamId($this->gymA->id);
    $user->assignRole('manager');

    // Assign 'trainer' role in Gym B team context
    setPermissionsTeamId($this->gymB->id);
    $user->assignRole('trainer');

    // Act as user in Gym A context
    $this->actingAs($user);
    $this->tenantContext->setTenant($this->gymA);

    expect(getPermissionsTeamId())->toBe($this->gymA->id)
        ->and($user->hasRole('manager'))->toBeTrue()
        ->and($user->hasRole('trainer'))->toBeFalse();

    // Switch to Gym B context
    $this->tenantContext->setTenant($this->gymB);

    expect(getPermissionsTeamId())->toBe($this->gymB->id)
        ->and($user->hasRole('trainer'))->toBeTrue()
        ->and($user->hasRole('manager'))->toBeFalse();

    // Reset back to global scope
    $this->tenantContext->reset();

    expect(getPermissionsTeamId())->toBeNull();
});

test('ResolveTenant middleware terminate() cleans up context after successful HTTP request', function () {
    // Define a test route wrapped in ResolveTenant middleware
    Route::get('/_test/tenant-route', function () {
        $context = app(TenantContext::class);
        return response()->json([
            'tenant_id' => $context->getTenantId(),
            'spatie_team_id' => getPermissionsTeamId(),
        ]);
    })->middleware(\App\Http\Middleware\ResolveTenant::class);

    $response = $this->withHeaders(['X-Tenant-ID' => (string) $this->gymA->id])
        ->get('/_test/tenant-route');

    $response->assertStatus(200);
    $response->assertJson([
        'tenant_id' => $this->gymA->id,
        'spatie_team_id' => $this->gymA->id,
    ]);

    // Simulate response termination lifecycle
    app()->terminate();

    expect($this->tenantContext->hasTenant())->toBeFalse()
        ->and(getPermissionsTeamId())->toBeNull();
});

test('Application terminating hook cleans up context after HTTP exception', function () {
    Route::get('/_test/failing-tenant-route', function () {
        throw new \RuntimeException('Simulated catastrophic failure inside controller.');
    })->middleware(\App\Http\Middleware\ResolveTenant::class);

    $response = $this->withHeaders(['X-Tenant-ID' => (string) $this->gymA->id])
        ->get('/_test/failing-tenant-route');

    $response->assertStatus(500);

    // Call terminating lifecycle callbacks
    app()->terminate();

    expect($this->tenantContext->hasTenant())->toBeFalse()
        ->and($this->tenantContext->getTenantId())->toBeNull()
        ->and(getPermissionsTeamId())->toBeNull();
});

test('SetTenantContextJobMiddleware sets and cleans up tenant context for queue jobs', function () {
    $executed = false;
    $capturedTenantId = null;
    $capturedTeamId = null;

    $middleware = new SetTenantContextJobMiddleware($this->gymA);

    $dummyJob = new class implements ShouldQueue {
        public int $gymId = 1;
    };

    $middleware->handle($dummyJob, function ($job) use (&$executed, &$capturedTenantId, &$capturedTeamId) {
        $executed = true;
        $capturedTenantId = app(TenantContext::class)->getTenantId();
        $capturedTeamId = getPermissionsTeamId();
    });

    expect($executed)->toBeTrue()
        ->and($capturedTenantId)->toBe($this->gymA->id)
        ->and($capturedTeamId)->toBe($this->gymA->id)
        // Verify post-execution teardown
        ->and($this->tenantContext->hasTenant())->toBeFalse()
        ->and(getPermissionsTeamId())->toBeNull();
});

test('SetTenantContextJobMiddleware cleans up context even when job throws unhandled exception', function () {
    $middleware = new SetTenantContextJobMiddleware($this->gymA);

    $dummyJob = new class implements ShouldQueue {};

    $caughtException = false;
    try {
        $middleware->handle($dummyJob, function ($job) {
            expect(app(TenantContext::class)->getTenantId())->toBe($this->gymA->id);
            throw new \Exception('Queue job crashed unexpectedly');
        });
    } catch (\Exception $e) {
        $caughtException = true;
    }

    expect($caughtException)->toBeTrue()
        // Crucial: context must NOT leak to subsequent jobs
        ->and($this->tenantContext->hasTenant())->toBeFalse()
        ->and($this->tenantContext->getTenantId())->toBeNull()
        ->and(getPermissionsTeamId())->toBeNull();
});

test('runInTenantContext and runWithoutTenant guarantee finally context restoration', function () {
    $this->tenantContext->setTenant($this->gymA);
    expect($this->tenantContext->getTenantId())->toBe($this->gymA->id);

    // Run nested operation in Gym B
    $result = $this->tenantContext->runInTenantContext($this->gymB, function ($gym) {
        expect($gym->id)->toBe($this->gymB->id)
            ->and(app(TenantContext::class)->getTenantId())->toBe($this->gymB->id)
            ->and(getPermissionsTeamId())->toBe($this->gymB->id);
        return 'gym-b-success';
    });

    // Verify restoration back to Gym A
    expect($result)->toBe('gym-b-success')
        ->and($this->tenantContext->getTenantId())->toBe($this->gymA->id)
        ->and(getPermissionsTeamId())->toBe($this->gymA->id);

    // Run nested operation without tenant
    $this->tenantContext->runWithoutTenant(function () {
        expect(app(TenantContext::class)->hasTenant())->toBeFalse()
            ->and(getPermissionsTeamId())->toBeNull();
    });

    // Verify restoration back to Gym A again
    expect($this->tenantContext->getTenantId())->toBe($this->gymA->id)
        ->and(getPermissionsTeamId())->toBe($this->gymA->id);

    // Verify exception handling inside runInTenantContext
    $caught = false;
    try {
        $this->tenantContext->runInTenantContext($this->gymB, function () {
            throw new \RuntimeException('Failure inside scoped closure');
        });
    } catch (\RuntimeException $e) {
        $caught = true;
    }

    expect($caught)->toBeTrue()
        ->and($this->tenantContext->getTenantId())->toBe($this->gymA->id)
        ->and(getPermissionsTeamId())->toBe($this->gymA->id);
});
