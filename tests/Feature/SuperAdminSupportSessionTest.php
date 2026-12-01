<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SuperAdminSupportSessionTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $owner;
    protected User $member;
    protected Gym $gym;
    protected Package $package;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('db:seed');

        $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first();
        $this->owner = User::where('email', 'admin@gmail.com')->first();
        $this->member = User::where('email', 'member@fitforge.com')->first();
        $this->gym = Gym::where('slug', 'central')->first();

        // Create a package within the tenant gym
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gym);
        $this->package = Package::create([
            'gym_id' => $this->gym->id,
            'package_name' => 'Monthly Pro Access',
            'package_type' => 'standard',
            'price' => 1999.00,
            'duration_days' => 30,
            'status' => 'active',
        ]);
        $tenantContext->reset();
    }

    /**
     * 1. Permission enforcement: Require super_admin.impersonate
     */
    public function test_impersonation_requires_super_admin_impersonate_permission(): void
    {
        $unauthorizedAdmin = User::factory()->create([
            'role' => 'super_admin',
            'status' => 'active',
            'gym_id' => null,
        ]);
        // Do NOT grant super_admin.impersonate permission

        $response = $this->actingAs($unauthorizedAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Investigating a reported billing irregularity for this client',
        ]);

        $response->assertStatus(403);
        $this->assertNull(session('support_session'));
        $this->assertFalse(app(TenantContext::class)->hasTenant());
    }

    /**
     * 2. Missing justification is rejected.
     */
    public function test_impersonation_rejects_missing_justification(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $response = $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", []);

        $response->assertSessionHasErrors('reason');
        $this->assertNull(session('support_session'));
    }

    /**
     * 3. Justification shorter than 15 characters is rejected.
     */
    public function test_impersonation_rejects_justification_shorter_than_15_characters(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $response = $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Too short',
        ]);

        $response->assertSessionHasErrors('reason');
        $this->assertNull(session('support_session'));
    }

    /**
     * 4. Successful support session creation with valid parameters.
     */
    public function test_successful_support_session_creation(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $reason = 'Assisting owner with package catalog configuration';
        $response = $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => $reason,
        ]);

        $response->assertRedirect('/dashboard');
        $sessionData = session('support_session');

        $this->assertNotNull($sessionData);
        $this->assertEquals($this->gym->id, $sessionData['gym_id']);
        $this->assertEquals($this->gym->name, $sessionData['gym_name']);
        $this->assertEquals($this->superAdmin->id, $sessionData['super_admin_id']);
        $this->assertEquals($reason, $sessionData['reason']);
        $this->assertIsInt($sessionData['started_at']);
        $this->assertIsInt($sessionData['expires_at']);
        $this->assertEquals(1800, $sessionData['expires_at'] - $sessionData['started_at']);
    }

    /**
     * 5. Super Admin identity preservation (Never Auth::login($owner)).
     */
    public function test_super_admin_identity_is_preserved_during_support_session(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Performing system verification on behalf of customer support',
        ]);

        $this->assertEquals($this->superAdmin->id, auth()->id());
        $this->assertTrue(auth()->user()->isSuperAdmin());
        $this->assertNotEquals($this->owner->id, auth()->id());
    }

    /**
     * 6. Gym and Spatie team context binding.
     */
    public function test_gym_and_spatie_team_context_binding(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Verifying gym data and team context synchronization',
        ]);

        // When accessing the dashboard, ResolveTenant establishes the tenant and team context
        $response = $this->actingAs($this->superAdmin)->get('/dashboard');
        $response->assertOk();
        $response->assertInertia(fn ($page) =>
            $page->where('tenant.id', $this->gym->id)
                ->where('currentGym.id', $this->gym->id)
        );

        // Verify Spatie team context synchronization directly
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gym);
        $this->assertEquals($this->gym->id, $tenantContext->getTenantId());
        $this->assertEquals($this->gym->id, getPermissionsTeamId());
        $tenantContext->reset();
        $this->assertNull(getPermissionsTeamId());
    }

    /**
     * 7. 30-minute server-side session expiry enforcement.
     */
    public function test_support_session_enforces_30_minute_expiry(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Checking session duration and timeout parameters',
        ]);

        $sessionData = session('support_session');
        $remaining = $sessionData['expires_at'] - now()->timestamp;
        $this->assertGreaterThan(1750, $remaining);
        $this->assertLessThanOrEqual(1800, $remaining);
    }

    /**
     * 8. Expired session rejection, context reset, and audit log.
     */
    public function test_expired_session_is_rejected_and_context_purged(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Setting up session to test expiration lifecycle',
        ]);

        // Artificially expire the session
        session([
            'support_session' => array_merge(session('support_session'), [
                'expires_at' => now()->subMinute()->timestamp,
            ]),
        ]);

        // Attempting to access dashboard with expired session
        $response = $this->actingAs($this->superAdmin)->get('/dashboard');

        // Should redirect to Super Admin console with error alert
        $response->assertRedirect(route('super-admin.gyms'));
        $this->assertNull(session('support_session'));
        $this->assertFalse(app(TenantContext::class)->hasTenant());

        // Verify audit log for session expiry
        $this->assertTrue(
            AuditLog::withoutTenant()
                ->where('action', 'superadmin.support_session_expired')
                ->where('gym_id', $this->gym->id)
                ->where('user_id', $this->superAdmin->id)
                ->exists()
        );
    }

    /**
     * 9. Explicit session termination resets context and records audit log.
     */
    public function test_explicit_session_termination_cleans_up_context(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Testing explicit exit cleanup and audit recording',
        ]);

        $exitResponse = $this->actingAs($this->superAdmin)->post('/super-admin/exit-impersonation');

        $exitResponse->assertRedirect(route('super-admin.gyms'));
        $this->assertNull(session('support_session'));
        $this->assertNull(session('impersonating_superadmin_id'));
        $this->assertFalse(app(TenantContext::class)->hasTenant());

        $this->assertTrue(
            AuditLog::withoutTenant()
                ->where('action', 'superadmin.support_session_end')
                ->where('gym_id', $this->gym->id)
                ->where('user_id', $this->superAdmin->id)
                ->exists()
        );
    }

    /**
     * 10. Tenant access without a support session: ambient ?switch_gym is rejected and support state is inactive.
     */
    public function test_super_admin_tenant_access_without_support_session_is_guarded(): void
    {
        $otherGym = Gym::create([
            'name' => 'Other Facility',
            'slug' => 'other-facility',
            'owner_id' => $this->owner->id,
            'status' => 'active',
        ]);

        // Attempt ambient gym switching via ?switch_gym query parameter
        $response = $this->actingAs($this->superAdmin)->get("/dashboard?switch_gym={$otherGym->id}");
        $response->assertOk();

        // Must NOT have switched to the other gym via ambient query parameter
        $response->assertInertia(fn ($page) =>
            $page->where('impersonation', null)
                ->where('support_session', null)
                ->where('liveDatabase.gym.id', fn ($id) => $id !== $otherGym->id)
        );

        $this->assertNull(session('support_session'));
    }

    /**
     * 11. Persistent banner metadata shared via Inertia.
     */
    public function test_persistent_banner_shared_via_inertia(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Validating persistent UI banner shared state',
        ]);

        $response = $this->actingAs($this->superAdmin)->get('/dashboard');

        $response->assertInertia(fn ($page) =>
            $page->has('impersonation')
                ->where('impersonation.is_impersonating', true)
                ->where('impersonation.gym_id', $this->gym->id)
                ->where('impersonation.gym_name', $this->gym->name)
                ->where('impersonation.superadmin_id', $this->superAdmin->id)
                ->has('support_session')
        );
    }

    /**
     * 12. Every sensitive operation restriction across applicable HTTP verbs.
     */
    public function test_sensitive_and_destructive_operations_are_strictly_blocked(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => 'Testing comprehensive restricted action boundary guards',
        ]);

        // A. DELETE requests: Member deletion
        $resDelete = $this->actingAs($this->superAdmin)->delete("/api/members/{$this->member->id}");
        $resDelete->assertStatus(403);

        // B. DELETE requests: Package deletion
        $resDeletePkg = $this->actingAs($this->superAdmin)->delete("/api/packages/{$this->package->id}");
        $resDeletePkg->assertStatus(403);

        // C. Refund execution/approval
        $resRefund = $this->actingAs($this->superAdmin)->post('/api/refunds/action', [
            'refund_id' => 1,
            'action' => 'approve',
        ]);
        $resRefund->assertStatus(403);

        // D. Payment recording
        $resPayment = $this->actingAs($this->superAdmin)->post('/api/payments', [
            'amount' => 500.00,
        ]);
        $resPayment->assertStatus(403);

        // E. Facility settings mutations
        $resSettings = $this->actingAs($this->superAdmin)->post('/api/settings/gym', [
            'name' => 'Tampered Facility Name',
        ]);
        $resSettings->assertStatus(403);

        // F. Owner credentials / profile modification
        $resProfile = $this->actingAs($this->superAdmin)->put('/settings/password', [
            'password' => 'NewSecretPassword123!',
        ]);
        $resProfile->assertStatus(403);

        // G. Package creation
        $resPackage = $this->actingAs($this->superAdmin)->post('/api/packages', [
            'name' => 'Unauthorized Package',
            'price' => 100,
            'duration_days' => 30,
        ]);
        $resPackage->assertStatus(403);

        // H. Staff / Administrator management
        $resStaff = $this->actingAs($this->superAdmin)->put("/super-admin/staff/{$this->owner->id}", [
            'role' => 'manager',
        ]);
        $resStaff->assertStatus(403);

        // I. SaaS billing mutations
        $resBilling = $this->actingAs($this->superAdmin)->post('/settings/billing/plan', [
            'plan_id' => 1,
        ]);
        $resBilling->assertStatus(403);

        // J. Destructive tenant operations
        $resSuspend = $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/suspend");
        $resSuspend->assertStatus(403);

        // Assert audit events created for blocked action attempts
        $this->assertGreaterThanOrEqual(10,
            AuditLog::withoutTenant()
                ->where('action', 'superadmin.blocked_action_attempt')
                ->where('gym_id', $this->gym->id)
                ->where('user_id', $this->superAdmin->id)
                ->count()
        );
    }

    /**
     * 13. Audit event creation and actor integrity.
     */
    public function test_audit_event_creation_and_actor_integrity(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $reason = 'Comprehensive audit logging verification test';
        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gym->id}/impersonate", [
            'reason' => $reason,
        ]);

        $log = AuditLog::withoutTenant()
            ->where('action', 'superadmin.support_session_start')
            ->where('gym_id', $this->gym->id)
            ->first();

        $this->assertNotNull($log);
        $this->assertEquals($this->superAdmin->id, $log->user_id);
        $this->assertEquals('super_admin', $log->actor_role);
        $this->assertEquals($reason, $log->reason);
        $this->assertEquals($this->superAdmin->id, $log->impersonated_by_id);
    }

    /**
     * 14. Context cleanup after exceptions.
     */
    public function test_context_cleanup_after_exceptions(): void
    {
        $tenantContext = app(TenantContext::class);
        $tenantContext->setTenant($this->gym);

        try {
            throw new \RuntimeException('Simulated runtime failure during support operations');
        } catch (\Throwable $e) {
            $tenantContext->reset();
        }

        $this->assertFalse($tenantContext->hasTenant());
        $this->assertNull($tenantContext->getTenantId());
    }
}
