<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\EmployeeProfile;
use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Notifications\StaffInvitationNotification;
use App\Services\InvitationTokenService;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\SendQueuedNotifications;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class Step16EAdversarialSecurityCertificationTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gymA;
    private Gym $gymB;

    private User $ownerA;
    private User $managerA;
    private User $trainerA;
    private User $memberA;

    private User $ownerB;
    private User $managerB;
    private User $trainerB;

    private User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();

        // 1. Gym A Setup
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@facility-a.com',
            'name' => 'Owner Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Facility Alpha',
            'slug' => 'facility-alpha',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
        ]);

        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->ownerA->id, 'role' => 'owner', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->managerA = User::factory()->create([
            'email' => 'manager.a@facility-a.com',
            'name' => 'Manager Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
        ]);

        $this->trainerA = User::factory()->create([
            'email' => 'trainer.a@facility-a.com',
            'name' => 'Trainer Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
        ]);

        $this->memberA = User::factory()->create([
            'email' => 'member.a@facility-a.com',
            'name' => 'Member Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
        ]);

        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->managerA->id, 'role' => 'manager', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
            ['gym_id' => $this->gymA->id, 'user_id' => $this->trainerA->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
            ['gym_id' => $this->gymA->id, 'user_id' => $this->memberA->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // 2. Gym B Setup (Target of cross-tenant attacks)
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@facility-b.com',
            'name' => 'Owner Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Facility Beta',
            'slug' => 'facility-beta',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
        ]);

        $this->managerB = User::factory()->create([
            'email' => 'manager.b@facility-b.com',
            'name' => 'Manager Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
        ]);

        $this->trainerB = User::factory()->create([
            'email' => 'trainer.b@facility-b.com',
            'name' => 'Trainer Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->ownerB->id, 'role' => 'owner', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
            ['gym_id' => $this->gymB->id, 'user_id' => $this->managerB->id, 'role' => 'manager', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
            ['gym_id' => $this->gymB->id, 'user_id' => $this->trainerB->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // 3. Super Admin
        $this->superAdmin = User::factory()->create([
            'email' => 'superadmin@fitforge.com',
            'name' => 'Platform Super Admin',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'super_admin',
        ]);
    }

    // =========================================================================
    // SCENARIO 1: CROSS-TENANT STAFF & INVITATION ACCESS ATTEMPTS
    // =========================================================================

    public function test_manager_a_cannot_view_gym_b_staff_roster(): void
    {
        // Manager A attempts to pass Gym B context via session manipulation
        $response = $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymB->id])
            ->getJson('/api/facility/staff');

        // Should fail closed with 403 Forbidden because Manager A is not authorized on Gym B
        $response->assertForbidden();
    }

    public function test_owner_a_cannot_view_gym_b_invitations(): void
    {
        $invB = FacilityInvitation::create([
            'uuid' => 'inv-b-uuid',
            'gym_id' => $this->gymB->id,
            'invited_by_user_id' => $this->ownerB->id,
            'email' => 'secret.applicant@beta.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'SECRET_B_TOKEN'),
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        $response = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->getJson('/api/facility/invitations');

        $response->assertOk();
        $invitations = collect($response->json('invitations'));

        // Gym A owner must NEVER see Gym B invitations
        $this->assertFalse($invitations->contains('uuid', 'inv-b-uuid'));
    }

    public function test_owner_a_cannot_revoke_gym_b_invitation(): void
    {
        $invB = FacilityInvitation::create([
            'uuid' => 'target-inv-b-uuid',
            'gym_id' => $this->gymB->id,
            'invited_by_user_id' => $this->ownerB->id,
            'email' => 'target.beta@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'REVOKE_B_TOKEN'),
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        // Owner A sends DELETE for Gym B's invitation
        $response = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->deleteJson("/api/facility/invitations/{$invB->uuid}");

        // Must fail with 404 Not Found (scoped to Gym A) or 403 Forbidden
        $this->assertTrue(in_array($response->status(), [403, 404]));

        $invB->refresh();
        $this->assertSame('pending', $invB->status);
    }

    public function test_owner_a_cannot_modify_or_deactivate_gym_b_staff_member(): void
    {
        // 1. Owner A attempts to modify Gym B trainer's role
        $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->putJson("/api/facility/staff/{$this->trainerB->id}", [
                'role' => 'manager',
            ])->assertStatus(404); // Trainer B has no membership in Gym A

        // 2. Owner A attempts to deactivate Gym B trainer
        $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->deleteJson("/api/facility/staff/{$this->trainerB->id}")
            ->assertStatus(404);

        $membershipB = DB::table('gym_user')
            ->where('gym_id', $this->gymB->id)
            ->where('user_id', $this->trainerB->id)
            ->first();

        $this->assertSame('approved', $membershipB->status);
        $this->assertSame('trainer', $membershipB->role);
    }

    // =========================================================================
    // SCENARIO 2: OWNER PRIVILEGE PROTECTION AND OWNERSHIP IMMUTABILITY
    // =========================================================================

    public function test_owner_role_cannot_be_modified_by_any_user_via_staff_management(): void
    {
        // Owner A attempts self-role change via staff management
        $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->putJson("/api/facility/staff/{$this->ownerA->id}", [
                'role' => 'trainer',
            ])->assertForbidden();

        // Manager A attempts to demote Owner A
        $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->putJson("/api/facility/staff/{$this->ownerA->id}", [
                'role' => 'floor_staff',
            ])->assertForbidden();
    }

    public function test_owner_cannot_be_deactivated(): void
    {
        $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->deleteJson("/api/facility/staff/{$this->ownerA->id}")
            ->assertForbidden();

        $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->deleteJson("/api/facility/staff/{$this->ownerA->id}")
            ->assertForbidden();
    }

    public function test_manager_cannot_invite_manager_or_owner_roles(): void
    {
        // Manager A attempting to invite an owner
        $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'rogue.owner@test.com',
                'role' => 'owner',
            ])->assertForbidden();

        // Manager A attempting to invite a manager
        $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'rogue.manager@test.com',
                'role' => 'manager',
            ])->assertForbidden();
    }

    // =========================================================================
    // SCENARIO 3: MANAGER RESTRICTIONS ON ROLE MODIFICATION & DEACTIVATION
    // =========================================================================

    public function test_manager_cannot_modify_staff_role_or_deactivate_staff(): void
    {
        // Manager A attempts to modify Trainer A's role
        $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->putJson("/api/facility/staff/{$this->trainerA->id}", [
                'role' => 'manager',
            ])->assertForbidden();

        // Manager A attempts to deactivate Trainer A
        $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->deleteJson("/api/facility/staff/{$this->trainerA->id}")
            ->assertForbidden();
    }

    public function test_manager_cannot_approve_staff_application(): void
    {
        $applicant = User::factory()->create([
            'email' => 'applicant.a@facility-a.com',
            'status' => 'active',
            'approval_status' => 'pending',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $applicant->id,
            'role' => 'trainer',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->postJson("/api/facility/staff/{$applicant->id}/approve")
            ->assertForbidden();
    }

    // =========================================================================
    // SCENARIO 4: INVITATION LIFECYCLE, ROTATION, REVOCATION & REPLAY ATTACKS
    // =========================================================================

    public function test_double_acceptance_replay_attack_is_rejected(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'replay.victim@test.com',
            role: 'trainer'
        );

        $plaintextToken = $result['plainTextToken'];

        // 1. First acceptance succeeds
        $res1 = $this->postJson("/invitations/{$plaintextToken}/accept", [
            'name' => 'Replay Victim',
            'password' => 'SecureP@ssw0rd123!',
            'password_confirmation' => 'SecureP@ssw0rd123!',
        ]);

        $res1->assertOk();

        // 2. Second acceptance attempt using same token MUST be rejected
        $res2 = $this->postJson("/invitations/{$plaintextToken}/accept", [
            'name' => 'Replay Attacker',
            'password' => 'AnotherP@ss123!',
            'password_confirmation' => 'AnotherP@ss123!',
        ]);

        $res2->assertStatus(409);
        $this->assertFalse($res2->json('success', false));
    }

    public function test_revoked_invitation_cannot_be_accepted(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'revoked.applicant@test.com',
            role: 'floor_staff'
        );

        $invitation = $result['invitation'];
        $token = $result['plainTextToken'];

        // Revoke the invitation
        InvitationTokenService::revokeInvitation($invitation, $this->ownerA);

        // Attempting to accept the revoked token MUST be rejected
        $response = $this->postJson("/invitations/{$token}/accept", [
            'name' => 'Revoked Applicant',
            'password' => 'P@ssword123!',
            'password_confirmation' => 'P@ssword123!',
        ]);

        $this->assertTrue(in_array($response->status(), [400, 410]));
    }

    public function test_resending_invitation_rotates_token_and_invalidates_prior_token(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'rotated.target@test.com',
            role: 'trainer'
        );

        $invitation = $result['invitation'];
        $oldToken = $result['plainTextToken'];

        // Resend (rotates token)
        $resendResult = InvitationTokenService::rotateAndResendToken($invitation, $this->ownerA);
        $newToken = $resendResult['plainTextToken'];

        $this->assertNotSame($oldToken, $newToken);

        // 1. Attempt to accept using OLD token MUST fail
        $resOld = $this->postJson("/invitations/{$oldToken}/accept", [
            'name' => 'Old Token User',
            'password' => 'SecureP@ss123!',
            'password_confirmation' => 'SecureP@ss123!',
        ]);

        $this->assertTrue(in_array($resOld->status(), [404, 410]));

        // 2. Acceptance using NEW token MUST succeed
        $resNew = $this->postJson("/invitations/{$newToken}/accept", [
            'name' => 'New Token User',
            'password' => 'SecureP@ss123!',
            'password_confirmation' => 'SecureP@ss123!',
        ]);

        $resNew->assertOk();
    }

    public function test_expired_invitation_cannot_be_accepted(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'expired.candidate@test.com',
            role: 'trainer'
        );

        $invitation = $result['invitation'];
        $token = $result['plainTextToken'];

        // Fast forward clock past expiry
        Carbon::setTestNow($invitation->expires_at->addSecond());

        $response = $this->postJson("/invitations/{$token}/accept", [
            'name' => 'Late Applicant',
            'password' => 'SecureP@ss123!',
            'password_confirmation' => 'SecureP@ss123!',
        ]);

        $this->assertTrue(in_array($response->status(), [400, 410]));

        Carbon::setTestNow(); // Reset clock
    }

    // =========================================================================
    // SCENARIO 5: TOKEN CONFIDENTIALITY IN QUEUES AND APIS
    // =========================================================================

    public function test_staff_invitation_notification_encrypts_token_in_serialized_queue(): void
    {
        $invitation = FacilityInvitation::create([
            'uuid' => 'token-conf-uuid',
            'gym_id' => $this->gymA->id,
            'email' => 'confidential.queue@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'SYNTHETIC_TEST_TOKEN_SECRET_999'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        $rawToken = 'SYNTHETIC_TEST_TOKEN_SECRET_999';
        $notification = new StaffInvitationNotification($invitation, $rawToken);

        $this->assertInstanceOf(ShouldQueue::class, $notification);
        $this->assertInstanceOf(ShouldBeEncrypted::class, $notification);

        $job = new SendQueuedNotifications(collect([$invitation->email]), $notification);

        $queue = app('queue');
        $connection = $queue->connection('sync');
        $reflection = new \ReflectionClass($connection);
        $method = $reflection->getMethod('createObjectPayload');
        $method->setAccessible(true);
        $payload = $method->invoke($connection, $job, 'default');

        // Plaintext token must NEVER appear in the raw JSON payload
        $this->assertStringNotContainsString($rawToken, json_encode($payload));
    }

    public function test_invitations_api_never_exposes_token_hash_or_plaintext_token(): void
    {
        FacilityInvitation::create([
            'uuid' => 'api-shield-uuid',
            'gym_id' => $this->gymA->id,
            'invited_by_user_id' => $this->ownerA->id,
            'email' => 'shielded@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'DO_NOT_EXPOSE_ME_123'),
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        $response = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->getJson('/api/facility/invitations');

        $response->assertOk();
        $rawJson = $response->getContent();

        $this->assertStringNotContainsString('DO_NOT_EXPOSE_ME_123', $rawJson);
        $this->assertStringNotContainsString(hash('sha256', 'DO_NOT_EXPOSE_ME_123'), $rawJson);
        $this->assertStringNotContainsString('token_hash', $rawJson);
    }

    // =========================================================================
    // SCENARIO 6: GLOBAL ACCOUNT APPROVAL VS. FACILITY MEMBERSHIP APPROVAL
    // =========================================================================

    public function test_facility_approval_without_global_approval_blocks_operational_access(): void
    {
        // User with facility membership = approved, but users.approval_status = pending
        $user = User::factory()->create([
            'email' => 'partially.approved@test.com',
            'status' => 'active',
            'approval_status' => 'pending', // Pending platform verification
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $user->id,
            'role' => 'trainer',
            'status' => 'approved', // Facility approved!
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Attempting to access operational API
        $response = $this->actingAs($user)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->getJson('/api/facility/staff');

        $response->assertForbidden();
        $this->assertSame('Your staff membership is pending approval.', $response->json('message'));
    }

    public function test_global_approval_without_facility_approval_blocks_operational_access(): void
    {
        // User with users.approval_status = approved, but gym_user.status = pending
        $user = User::factory()->create([
            'email' => 'facility.pending@test.com',
            'status' => 'active',
            'approval_status' => 'approved', // Platform approved
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $user->id,
            'role' => 'trainer',
            'status' => 'pending', // Facility membership pending
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($user)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->getJson('/api/facility/staff');

        $response->assertForbidden();
    }

    public function test_dual_approval_grants_operational_access(): void
    {
        // Both global AND facility membership approved
        $user = User::factory()->create([
            'email' => 'fully.approved@test.com',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $user->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($user)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->getJson('/api/facility/switch');

        // Bypassed or authorized without 403
        $this->assertNotEquals(403, $response->status());
    }

    // =========================================================================
    // SCENARIO 7: SUSPENDED, INACTIVE & REJECTED MEMBERSHIP ACCESS RESTRICTIONS
    // =========================================================================

    public function test_suspended_and_inactive_memberships_are_shielded(): void
    {
        // 1. Suspended staff member
        $suspendedUser = User::factory()->create(['status' => 'active', 'approval_status' => 'approved']);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $suspendedUser->id,
            'role' => 'trainer',
            'status' => 'suspended',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->actingAs($suspendedUser)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->getJson('/dashboard')
            ->assertForbidden();

        // 2. Inactive staff member
        $inactiveUser = User::factory()->create(['status' => 'active', 'approval_status' => 'approved']);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $inactiveUser->id,
            'role' => 'floor_staff',
            'status' => 'inactive',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->actingAs($inactiveUser)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->getJson('/dashboard')
            ->assertForbidden();
    }

    // =========================================================================
    // SCENARIO 8: ROLE CHANGES & SPATIE CACHE INVALIDATION
    // =========================================================================

    public function test_role_change_swaps_spatie_team_roles_and_flushes_cache(): void
    {
        if (function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId($this->gymA->id);
            Role::firstOrCreate(['team_id' => $this->gymA->id, 'name' => 'trainer', 'guard_name' => 'web']);
            Role::firstOrCreate(['team_id' => $this->gymA->id, 'name' => 'manager', 'guard_name' => 'web']);
            $this->trainerA->assignRole('trainer');
        }

        // Owner promotes Trainer A to Manager
        $response = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->putJson("/api/facility/staff/{$this->trainerA->id}", [
                'role' => 'manager',
                'job_title' => 'Floor Operations Director',
            ]);

        $response->assertOk();

        // Verify Spatie roles
        if (function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId($this->gymA->id);
            $this->trainerA->refresh();
            $this->assertTrue($this->trainerA->hasRole('manager'));
            $this->assertFalse($this->trainerA->hasRole('trainer'));
        }
    }

    // =========================================================================
    // SCENARIO 9: SESSION & FACILITY-CONTEXT ISOLATION
    // =========================================================================

    public function test_forged_active_gym_id_fails_closed(): void
    {
        // Member A belongs only to Gym A. Attempts to set active_gym_id to Gym B
        $response = $this->actingAs($this->memberA)
            ->withSession(['active_gym_id' => $this->gymB->id])
            ->getJson('/dashboard');

        // Must be rejected with 403 Forbidden because Member A has no membership in Gym B
        $response->assertForbidden();
    }

    // =========================================================================
    // SCENARIO 10: SUPER ADMIN SUPPORT-SESSION ENFORCEMENT
    // =========================================================================

    public function test_super_admin_without_support_session_has_zero_ambient_authority(): void
    {
        $this->actingAs($this->superAdmin)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->getJson('/api/facility/staff')
            ->assertForbidden();
    }

    public function test_super_admin_with_expired_support_session_is_rejected(): void
    {
        $this->actingAs($this->superAdmin)
            ->withSession([
                'support_session' => [
                    'gym_id' => $this->gymA->id,
                    'super_admin_id' => $this->superAdmin->id,
                    'expires_at' => now()->subMinute()->timestamp, // Expired!
                ],
            ])
            ->getJson('/api/facility/staff')
            ->assertForbidden();
    }

    public function test_super_admin_with_session_for_gym_a_cannot_access_gym_b(): void
    {
        // Support session is strictly for Gym A
        $this->actingAs($this->superAdmin)
            ->withSession([
                'support_session' => [
                    'gym_id' => $this->gymA->id,
                    'super_admin_id' => $this->superAdmin->id,
                    'expires_at' => now()->addMinutes(30)->timestamp,
                ],
                'active_gym_id' => $this->gymB->id,
            ])
            ->getJson('/api/facility/staff')
            ->assertForbidden();
    }

    // =========================================================================
    // SCENARIO 11: NON-DESTRUCTIVE DEACTIVATION & RECORD PRESERVATION
    // =========================================================================

    public function test_deactivating_staff_preserves_historical_profiles_and_audit_logs(): void
    {
        EmployeeProfile::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA->id,
            'job_title' => 'Senior Coach',
        ]);

        $response = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->deleteJson("/api/facility/staff/{$this->trainerA->id}");

        $response->assertOk();

        // 1. Pivot status is inactive
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA->id,
            'status' => 'inactive',
        ]);

        // 2. User account row is preserved
        $this->assertDatabaseHas('users', [
            'id' => $this->trainerA->id,
            'email' => $this->trainerA->email,
        ]);

        // 3. EmployeeProfile is preserved
        $this->assertDatabaseHas('employee_profiles', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA->id,
            'job_title' => 'Senior Coach',
        ]);
    }

    // =========================================================================
    // SCENARIO 12: FINANCIAL DATA ACCESS RESTRICTIONS FOR MANAGERS
    // =========================================================================

    public function test_manager_cannot_export_financial_csv(): void
    {
        $this->actingAs($this->managerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->get('/api/finance/export')
            ->assertForbidden();
    }

    // =========================================================================
    // SCENARIO 13: DIRECT API REQUESTS BYPASSING HIDDEN FRONTEND CONTROLS
    // =========================================================================

    public function test_unauthenticated_request_to_staff_apis_is_rejected(): void
    {
        $this->getJson('/api/facility/staff')->assertUnauthorized();
        $this->postJson('/api/facility/invitations', ['email' => 'test@test.com', 'role' => 'trainer'])->assertUnauthorized();
    }

    public function test_member_direct_api_calls_are_forbidden(): void
    {
        $this->actingAs($this->memberA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'rogue@test.com',
                'role' => 'trainer',
            ])->assertForbidden();

        $this->actingAs($this->memberA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->putJson("/api/facility/staff/{$this->trainerA->id}", [
                'role' => 'manager',
            ])->assertForbidden();
    }

    // =========================================================================
    // SCENARIO 14: CONCURRENT INVITATION & DUPLICATE ATTEMPT INTEGRITY
    // =========================================================================

    public function test_duplicate_pending_invitation_for_same_email_is_blocked_at_database_level(): void
    {
        FacilityInvitation::create([
            'uuid' => 'pending-inv-1',
            'gym_id' => $this->gymA->id,
            'invited_by_user_id' => $this->ownerA->id,
            'email' => 'duplicate.check@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'TOKEN_A1'),
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        // Attempting to issue a second pending invitation to the exact same email
        $response = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymA->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'duplicate.check@test.com',
                'role' => 'floor_staff',
            ]);

        $response->assertStatus(422);
    }
}
