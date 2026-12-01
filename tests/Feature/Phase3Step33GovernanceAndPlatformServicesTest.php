<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\User;
use App\Modules\Common\DomainRegistry;
use App\Modules\PlatformServices\Contracts\SupportTicketServiceInterface;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use BadMethodCallException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Phase3Step33GovernanceAndPlatformServicesTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $ownerA;
    protected User $ownerB;
    protected User $manager;
    protected User $trainer;
    protected User $member;
    protected Gym $gymA;
    protected Gym $gymB;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('db:seed');

        $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first();
        $this->ownerA = User::where('email', 'admin@gmail.com')->first();
        $this->gymA = Gym::where('slug', 'central')->first();

        // Create a secondary facility Gym B with its own owner
        $this->ownerB = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
        ]);
        $this->gymB = Gym::create([
            'name' => 'FitForge Downtown Hub',
            'slug' => 'downtown-hub',
            'status' => 'active',
            'owner_id' => $this->ownerB->id,
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        $this->manager = User::where('email', 'manager@fitforge.com')->first()
            ?? User::factory()->create(['role' => 'manager', 'gym_id' => $this->gymA->id, 'status' => 'active']);
        $this->trainer = User::where('email', 'trainer@fitforge.com')->first()
            ?? User::factory()->create(['role' => 'trainer', 'gym_id' => $this->gymA->id, 'status' => 'active']);
        $this->member = User::where('email', 'member@fitforge.com')->first()
            ?? User::factory()->create(['role' => 'member', 'gym_id' => $this->gymA->id, 'status' => 'active']);
    }

    /**
     * Point 1: Non-Super Admin users cannot access platform governance administration.
     */
    public function test_01_non_super_admin_users_cannot_access_platform_governance_administration(): void
    {
        $response1 = $this->actingAs($this->ownerA)->get('/super-admin/security/administrators');
        $response1->assertStatus(403);

        $response2 = $this->actingAs($this->ownerA)->get('/super-admin/security/audit-logs');
        $response2->assertStatus(403);

        $response3 = $this->actingAs($this->ownerA)->get('/super-admin/security/settings');
        $response3->assertStatus(403);
    }

    /**
     * Point 2: Gym Owner cannot access another gym's support tickets.
     */
    public function test_02_gym_owner_cannot_access_another_gyms_support_tickets(): void
    {
        $ticketService = app(SupportTicketServiceInterface::class);

        // Ticket created in Gym B
        $ticketB = $ticketService->createTicket($this->ownerB, [
            'subject' => 'Equipment calibration inquiry for Downtown',
            'category' => 'technical',
            'message' => 'Please provide diagnostic software update.',
        ], $this->gymB);

        // Owner A attempts to access Gym B's ticket via tenant API
        $response = $this->actingAs($this->ownerA)->getJson("/api/support/tickets/{$ticketB->id}");
        $response->assertStatus(403);
    }

    /**
     * Point 3: Manager cannot access unauthorized platform governance endpoints.
     */
    public function test_03_manager_cannot_access_unauthorized_platform_governance_endpoints(): void
    {
        $response1 = $this->actingAs($this->manager)->get('/super-admin/dashboard');
        $response1->assertStatus(403);

        $response2 = $this->actingAs($this->manager)->post('/super-admin/security/administrators', [
            'name' => 'Illegal Admin',
            'email' => 'illegal@test.com',
            'password' => 'Password123!',
        ]);
        $response2->assertStatus(403);

        $response3 = $this->actingAs($this->manager)->get('/super-admin/security/audit-logs');
        $response3->assertStatus(403);
    }

    /**
     * Point 4: Trainer cannot access platform governance endpoints.
     */
    public function test_04_trainer_cannot_access_platform_governance_endpoints(): void
    {
        $response1 = $this->actingAs($this->trainer)->get('/super-admin/security/roles');
        $response1->assertStatus(403);

        $response2 = $this->actingAs($this->trainer)->get('/super-admin/customer/tickets');
        $response2->assertStatus(403);
    }

    /**
     * Point 5: Member cannot access platform governance endpoints.
     */
    public function test_05_member_cannot_access_platform_governance_endpoints(): void
    {
        $response1 = $this->actingAs($this->member)->get('/super-admin/customer/tickets');
        $response1->assertStatus(403);

        $response2 = $this->actingAs($this->member)->get('/super-admin/security/monitoring');
        $response2->assertStatus(403);
    }

    /**
     * Point 6: Manipulated ticket IDs cannot bypass ticket ownership.
     */
    public function test_06_manipulated_ticket_ids_cannot_bypass_ticket_ownership(): void
    {
        $ticketService = app(SupportTicketServiceInterface::class);

        $ticketB = $ticketService->createTicket($this->ownerB, [
            'subject' => 'Downtown specific ticket',
            'category' => 'general',
            'message' => 'Target ticket for IDOR test.',
        ], $this->gymB);

        // Owner A attempts to post a reply to ticket B by manipulating the URL ticket ID
        $response = $this->actingAs($this->ownerA)->postJson("/api/support/tickets/{$ticketB->id}/reply", [
            'message' => 'Sneaky injection reply by unauthorized owner.',
        ]);

        $response->assertStatus(403);
        $this->assertEquals(1, $ticketB->replies()->count(), 'Unauthorized reply must not be persisted.');
    }

    /**
     * Point 7: Manipulated gym IDs cannot bypass ticket tenant isolation.
     */
    public function test_07_manipulated_gym_ids_cannot_bypass_ticket_tenant_isolation(): void
    {
        // Owner A attempts to create a ticket maliciously specifying Gym B's ID in the payload
        $response = $this->actingAs($this->ownerA)->postJson('/api/support/tickets', [
            'gym_id' => $this->gymB->id,
            'subject' => 'Manipulated Tenant Context Ticket',
            'category' => 'billing',
            'message' => 'Attempting to inject a ticket into Gym B.',
        ]);

        $response->assertStatus(201);
        $createdTicketId = $response->json('ticket.id');

        $ticket = SupportTicket::findOrFail($createdTicketId);
        $this->assertEquals($this->gymA->id, $ticket->gym_id, 'Ticket gym_id must be forced to authentic tenant, ignoring manipulated input.');
        $this->assertNotEquals($this->gymB->id, $ticket->gym_id);
    }

    /**
     * Point 8: Unauthorized users cannot assign or reassign support tickets.
     */
    public function test_08_unauthorized_users_cannot_assign_or_reassign_support_tickets(): void
    {
        $ticketService = app(SupportTicketServiceInterface::class);

        $ticket = $ticketService->createTicket($this->ownerA, [
            'subject' => 'Assignment test ticket',
            'category' => 'general',
            'message' => 'Needs support triage.',
        ], $this->gymA);

        // 1. Owner attempts assignment -> forbidden (403)
        $ownerAssign = $this->actingAs($this->ownerA)->postJson("/api/support/tickets/{$ticket->id}/assign", [
            'assigned_to_user_id' => $this->superAdmin->id,
        ]);
        $ownerAssign->assertStatus(403);

        // 2. Manager attempts assignment -> forbidden (403)
        $mgrAssign = $this->actingAs($this->manager)->postJson("/api/support/tickets/{$ticket->id}/assign", [
            'assigned_to_user_id' => $this->superAdmin->id,
        ]);
        $mgrAssign->assertStatus(403);

        // 3. Super Admin performs assignment -> succeeds
        $superAssign = $this->actingAs($this->superAdmin)->post("/super-admin/customer/tickets/{$ticket->id}/assign", [
            'assigned_to_user_id' => $this->superAdmin->id,
        ]);
        $superAssign->assertRedirect();

        $ticket->refresh();
        $this->assertEquals($this->superAdmin->id, $ticket->assigned_to_user_id);

        $this->assertTrue(
            AuditLog::withoutTenant()
                ->where('action', 'support_ticket.assigned')
                ->where('entity_id', $ticket->id)
                ->exists()
        );
    }

    /**
     * Point 9: Support ticket status changes are properly authorized.
     */
    public function test_09_support_ticket_status_changes_are_properly_authorized(): void
    {
        $ticketService = app(SupportTicketServiceInterface::class);

        $ticketA = $ticketService->createTicket($this->ownerA, [
            'subject' => 'Lifecycle status testing ticket',
            'category' => 'general',
            'message' => 'Initial state is open.',
        ], $this->gymA);

        // Member attempts status change -> 403
        $memberStatus = $this->actingAs($this->member)->postJson("/api/support/tickets/{$ticketA->id}/status", [
            'status' => 'closed',
        ]);
        $memberStatus->assertStatus(403);

        // Owner B attempts status change on Gym A's ticket -> 403
        $ownerBStatus = $this->actingAs($this->ownerB)->postJson("/api/support/tickets/{$ticketA->id}/status", [
            'status' => 'closed',
        ]);
        $ownerBStatus->assertStatus(403);

        // Super Admin updates status to resolved -> succeeds
        $adminStatus = $this->actingAs($this->superAdmin)->post("/super-admin/customer/tickets/{$ticketA->id}/status", [
            'status' => 'resolved',
        ]);
        $adminStatus->assertRedirect();

        $ticketA->refresh();
        $this->assertEquals('resolved', $ticketA->status);
        $this->assertNotNull($ticketA->resolved_at);
    }

    /**
     * Point 10: Support-session creation requires the correct permission.
     */
    public function test_10_support_session_creation_requires_correct_permission(): void
    {
        $unauthorizedAdmin = User::factory()->create([
            'role' => 'super_admin',
            'status' => 'active',
            'gym_id' => null,
        ]);

        $response = $this->actingAs($unauthorizedAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Performing authorized facility inspection for client assistance',
        ]);

        $response->assertStatus(403);
        $this->assertNull(session('support_session'));
    }

    /**
     * Point 11: Support-session reason validation remains enforced.
     */
    public function test_11_support_session_reason_validation_remains_enforced(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        // Too short (< 15 characters)
        $response = $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Too short',
        ]);

        $response->assertSessionHasErrors('reason');
        $this->assertNull(session('support_session'));
    }

    /**
     * Point 12: Impersonation preserves original Super Admin identity.
     */
    public function test_12_impersonation_preserves_original_super_admin_identity(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Validating actor identity preservation during support session',
        ]);

        $this->assertEquals($this->superAdmin->id, auth()->id());
        $this->assertTrue(auth()->user()->isSuperAdmin());
        $this->assertNotEquals($this->ownerA->id, auth()->id());
    }

    /**
     * Point 13: Expired support sessions are terminated safely.
     */
    public function test_13_expired_support_sessions_are_terminated_safely(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Testing safe session expiry and context purge mechanics',
        ]);

        // Artificially simulate 30-minute expiry
        session([
            'support_session' => array_merge(session('support_session'), [
                'expires_at' => now()->subMinute()->timestamp,
            ]),
        ]);

        $response = $this->actingAs($this->superAdmin)->get('/dashboard');
        $response->assertRedirect(route('super-admin.gyms'));
        $this->assertNull(session('support_session'));
        $this->assertFalse(app(TenantContext::class)->hasTenant());

        $this->assertTrue(
            AuditLog::withoutTenant()
                ->where('action', 'superadmin.support_session_expired')
                ->where('gym_id', $this->gymA->id)
                ->exists()
        );
    }

    /**
     * Point 14: Support-session exit restores original context.
     */
    public function test_14_support_session_exit_restores_original_context(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Testing explicit exit cleanup and context restoration',
        ]);

        $exitResponse = $this->actingAs($this->superAdmin)->post('/super-admin/exit-impersonation');
        $exitResponse->assertRedirect(route('super-admin.gyms'));

        $this->assertNull(session('support_session'));
        $this->assertNull(session('impersonating_superadmin_id'));
        $this->assertFalse(app(TenantContext::class)->hasTenant());

        $this->assertTrue(
            AuditLog::withoutTenant()
                ->where('action', 'superadmin.support_session_end')
                ->where('gym_id', $this->gymA->id)
                ->where('user_id', $this->superAdmin->id)
                ->exists()
        );
    }

    /**
     * Point 15: Impersonation cannot access prohibited financial mutations.
     */
    public function test_15_impersonation_cannot_access_prohibited_financial_mutations(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$this->gymA->id}/impersonate", [
            'reason' => 'Verifying prohibited financial mutations are blocked',
        ]);

        // Attempt prohibited operations
        $resDelete = $this->actingAs($this->superAdmin)->delete("/api/members/{$this->member->id}");
        $resDelete->assertStatus(403);

        $resPayment = $this->actingAs($this->superAdmin)->post('/api/payments', ['amount' => 100]);
        $resPayment->assertStatus(403);

        $resRefund = $this->actingAs($this->superAdmin)->post('/api/refunds/action', ['refund_id' => 1, 'action' => 'approve']);
        $resRefund->assertStatus(403);

        $resBilling = $this->actingAs($this->superAdmin)->post('/settings/billing/plan', ['plan_id' => 1]);
        $resBilling->assertStatus(403);

        $this->assertGreaterThanOrEqual(4,
            AuditLog::withoutTenant()
                ->where('action', 'superadmin.blocked_action_attempt')
                ->where('gym_id', $this->gymA->id)
                ->count()
        );
    }

    /**
     * Point 16: Impersonation cannot access another Super Admin account.
     */
    public function test_16_impersonation_cannot_access_another_super_admin_account(): void
    {
        $this->superAdmin->grantSuperAdminImpersonatePermission();

        // Create a secondary Super Admin who owns a facility
        $secondarySuperAdmin = User::factory()->create([
            'role' => 'super_admin',
            'status' => 'active',
        ]);
        $superAdminFacility = Gym::create([
            'name' => 'Admin Owned Gym',
            'slug' => 'admin-owned-gym',
            'status' => 'active',
            'owner_id' => $secondarySuperAdmin->id,
        ]);

        // Primary Super Admin cannot impersonate a gym facility owned by another Super Admin
        $response = $this->actingAs($this->superAdmin)->post("/super-admin/gyms/{$superAdminFacility->id}/impersonate", [
            'reason' => 'Attempting to target facility of another Super Admin',
        ]);
        $response->assertStatus(403);
    }

    /**
     * Point 17: Audit records preserve correct actor identity.
     */
    public function test_17_audit_records_preserve_correct_actor_identity(): void
    {
        $this->actingAs($this->superAdmin);

        PlatformAuditService::log(
            action: 'governance.security_audit_test',
            gymId: null,
            reason: 'Testing immutable actor identity preservation',
            request: request()
        );

        $log = AuditLog::withoutTenant()->where('action', 'governance.security_audit_test')->first();

        $this->assertNotNull($log);
        $this->assertEquals($this->superAdmin->id, $log->user_id);
        $this->assertEquals('super_admin', $log->actor_role);
    }

    /**
     * Point 18: Sensitive authentication and invitation tokens are not exposed in audit logs.
     */
    public function test_18_sensitive_authentication_and_invitation_tokens_are_not_exposed_in_audit_logs(): void
    {
        $this->actingAs($this->superAdmin);

        $sensitivePayload = [
            'password' => 'SuperSecret123!',
            'invitation_token' => 'plain_invitation_token_hex_999',
            'remember_token' => 'remember_token_plain_value',
            'access_token' => 'plain_bearer_jwt_token',
            'secret' => 'private_app_secret',
            'credit_card' => '4111222233334444',
            'safe_metadata' => 'Public non-sensitive parameter',
        ];

        PlatformAuditService::log(
            action: 'security.credential_redaction_test',
            gymId: null,
            oldValues: ['password' => 'OldPlainPassword999!'],
            newValues: $sensitivePayload,
            reason: 'Verifying automated credential redaction engine',
            request: request()
        );

        $log = AuditLog::withoutTenant()->where('action', 'security.credential_redaction_test')->first();
        $this->assertNotNull($log);

        // Verify old_values redaction
        $this->assertEquals('[REDACTED]', $log->old_values['password']);

        // Verify new_values redaction
        $this->assertEquals('[REDACTED]', $log->new_values['password']);
        $this->assertEquals('[REDACTED]', $log->new_values['invitation_token']);
        $this->assertEquals('[REDACTED]', $log->new_values['remember_token']);
        $this->assertEquals('[REDACTED]', $log->new_values['access_token']);
        $this->assertEquals('[REDACTED]', $log->new_values['secret']);
        $this->assertEquals('[REDACTED]', $log->new_values['credit_card']);

        // Safe parameter preserved
        $this->assertEquals('Public non-sensitive parameter', $log->new_values['safe_metadata']);
    }

    /**
     * Point 19: Audit records cannot be modified through unauthorized interfaces.
     */
    public function test_19_audit_records_cannot_be_modified_through_unauthorized_interfaces(): void
    {
        $log = AuditLog::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->superAdmin->id,
            'actor_role' => 'super_admin',
            'action' => 'governance.immutable_test',
            'reason' => 'Testing audit record immutability',
            'created_at' => now(),
        ]);

        // Attempting to mutate or delete Eloquent model throws BadMethodCallException
        $this->expectException(BadMethodCallException::class);
        $log->update(['reason' => 'Malicious alteration attempt']);
    }

    /**
     * Point 20: Governance actions produce required audit events.
     */
    public function test_20_governance_actions_produce_required_audit_events(): void
    {
        $this->actingAs($this->superAdmin);

        $response = $this->post('/super-admin/security/settings', [
            'mfa_required_for_admins' => true,
            'mfa_required_for_owners' => true,
            'session_lifetime_minutes' => 60,
            'max_login_attempts' => 4,
            'lockout_duration_minutes' => 20,
            'password_min_length' => 10,
            'password_require_symbols' => true,
        ]);
        $response->assertRedirect();

        $this->assertTrue(
            AuditLog::withoutTenant()
                ->where('action', 'security.settings_updated')
                ->exists()
        );
    }

    /**
     * Point 21: Existing facility switching and tenant isolation remain intact.
     */
    public function test_21_existing_facility_switching_and_tenant_isolation_remain_intact(): void
    {
        $tenantContext = app(TenantContext::class);

        // Switch to Gym A
        $tenantContext->setTenant($this->gymA);
        $this->assertEquals($this->gymA->id, $tenantContext->getTenantId());
        $this->assertTrue($tenantContext->hasTenant());

        // Switch to Gym B
        $tenantContext->setTenant($this->gymB);
        $this->assertEquals($this->gymB->id, $tenantContext->getTenantId());

        // Reset
        $tenantContext->reset();
        $this->assertFalse($tenantContext->hasTenant());
        $this->assertNull($tenantContext->getTenantId());
    }

    /**
     * Point 22: SaaS billing separation remains intact.
     */
    public function test_22_saas_billing_separation_remains_intact(): void
    {
        $plan = SaasPlan::firstOrCreate(
            ['code' => 'enterprise-test'],
            ['name' => 'Enterprise Test', 'price_monthly' => 4999.00, 'is_active' => true]
        );

        // Non-superadmin cannot access SaaS billing administration
        $response = $this->actingAs($this->ownerA)->get('/super-admin/saas/plans');
        $response->assertStatus(403);

        // Domain dependency verification: Governance does not depend on Finance
        $this->assertFalse(
            DomainRegistry::isDependencyAllowed(DomainRegistry::DOMAIN_GOVERNANCE, DomainRegistry::DOMAIN_FINANCE),
            'Governance must not depend on Gym Operational Finance.'
        );

        $this->assertTrue(
            DomainRegistry::isDependencyAllowed(DomainRegistry::DOMAIN_GOVERNANCE, DomainRegistry::DOMAIN_IDENTITY),
            'Governance legitimately depends on Identity domain.'
        );
    }
}
