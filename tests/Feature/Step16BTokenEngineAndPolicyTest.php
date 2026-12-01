<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\User;
use App\Policies\FacilityInvitationPolicy;
use App\Services\InvitationTokenService;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class Step16BTokenEngineAndPolicyTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gymA;
    private Gym $gymB;
    private User $ownerA;
    private User $ownerB;
    private User $managerA1;
    private User $managerA2;
    private User $trainerA;
    private User $memberA;
    private User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym A and Owner A
        $this->ownerA = User::factory()->create([
            'email' => 'ownera@fitforge.com',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Metro Fitness Alpha',
            'slug' => 'metro-fitness-alpha',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
        ]);

        // 2. Gym B and Owner B
        $this->ownerB = User::factory()->create([
            'email' => 'ownerb@fitforge.com',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Titan Gym Beta',
            'slug' => 'titan-gym-beta',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
        ]);

        // 3. Managers for Gym A
        $this->managerA1 = User::factory()->create([
            'email' => 'manager1@fitforge.com',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->managerA1->id,
            'role' => 'manager',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->managerA2 = User::factory()->create([
            'email' => 'manager2@fitforge.com',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->managerA2->id,
            'role' => 'manager',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 4. Trainer for Gym A
        $this->trainerA = User::factory()->create([
            'email' => 'trainer@fitforge.com',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 5. Regular Member for Gym A
        $this->memberA = User::factory()->create([
            'email' => 'member@fitforge.com',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 6. Super Admin
        $this->superAdmin = User::factory()->create([
            'email' => 'superadmin@fitforge.com',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'super_admin',
        ]);
    }

    // =========================================================================
    // SECTION 1: CRYPTOGRAPHIC TOKEN ENGINE & HASHING
    // =========================================================================

    /**
     * Test 1.1: Token generation produces 256-bit entropy (64 hex characters) and matching SHA-256 hash.
     */
    public function test_token_generation_produces_256_bit_entropy_and_sha256_hash(): void
    {
        $tokenData = InvitationTokenService::generateToken();

        $this->assertIsArray($tokenData);
        $this->assertArrayHasKey('plainText', $tokenData);
        $this->assertArrayHasKey('tokenHash', $tokenData);

        // 32 bytes bin2hex = 64 hex characters (256 bits)
        $this->assertSame(64, strlen($tokenData['plainText']));
        $this->assertMatchesRegularExpression('/^[a-f0-9]{64}$/', $tokenData['plainText']);

        // SHA-256 hash = 64 hex characters
        $this->assertSame(64, strlen($tokenData['tokenHash']));
        $this->assertMatchesRegularExpression('/^[a-f0-9]{64}$/', $tokenData['tokenHash']);

        // Verify hash computation
        $this->assertSame(hash('sha256', $tokenData['plainText']), $tokenData['tokenHash']);
    }

    /**
     * Test 1.2: Constant-time token verification correctly evaluates hashes.
     */
    public function test_constant_time_token_verification(): void
    {
        $tokenData = InvitationTokenService::generateToken();

        // Valid match
        $this->assertTrue(
            InvitationTokenService::verifyToken($tokenData['plainText'], $tokenData['tokenHash'])
        );

        // Tampered token
        $tamperedToken = substr_replace($tokenData['plainText'], 'x', 0, 1);
        $this->assertFalse(
            InvitationTokenService::verifyToken($tamperedToken, $tokenData['tokenHash'])
        );

        // Completely different token
        $otherTokenData = InvitationTokenService::generateToken();
        $this->assertFalse(
            InvitationTokenService::verifyToken($otherTokenData['plainText'], $tokenData['tokenHash'])
        );
    }

    /**
     * Test 1.3: Plaintext token is never persisted to database; only SHA-256 hash exists.
     */
    public function test_plaintext_token_is_never_persisted_to_database(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'candidate@example.com',
            role: 'trainer'
        );

        $plainText = $result['plainTextToken'];
        $invitation = $result['invitation'];

        $this->assertDatabaseHas('facility_invitations', [
            'id' => $invitation->id,
            'token_hash' => hash('sha256', $plainText),
        ]);

        // Verify the plaintext token does not appear anywhere in the database row
        $rawRow = DB::table('facility_invitations')->where('id', $invitation->id)->first();
        $rowJson = json_encode((array) $rawRow);

        $this->assertStringNotContainsString($plainText, $rowJson);
    }

    /**
     * Test 1.4: findInvitationByToken resolves an invitation by hashing plaintext.
     */
    public function test_find_invitation_by_token(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'target@example.com',
            role: 'trainer'
        );

        $found = InvitationTokenService::findInvitationByToken($result['plainTextToken']);
        $this->assertNotNull($found);
        $this->assertSame($result['invitation']->id, $found->id);

        // Invalid token returns null
        $this->assertNull(InvitationTokenService::findInvitationByToken('invalid-token-string-1234567890abcdef'));
    }

    /**
     * Test 1.5: Transaction-safe expiry commits without exception and logs audit.
     */
    public function test_transaction_safe_expiry_commits_and_logs_audit(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-20 10:00:00'));

        $result = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'expired-soon@example.com',
            role: 'floor_staff',
            ttlHours: 72
        );

        $invitation = $result['invitation'];
        $this->assertSame('pending', $invitation->status);

        // Fast-forward past expiry
        Carbon::setTestNow(Carbon::parse('2026-11-23 10:00:01'));
        $this->assertTrue($invitation->isExpired());

        // Execute transaction-safe expiry
        $expired = InvitationTokenService::expireInvitationSafely($invitation);

        $this->assertSame('expired', $expired->status);
        $this->assertDatabaseHas('facility_invitations', [
            'id' => $invitation->id,
            'status' => 'expired',
        ]);

        // Audit log exists
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'staff.invitation.expired',
            'gym_id' => $this->gymA->id,
            'entity_id' => $invitation->id,
        ]);

        Carbon::setTestNow();
    }

    // =========================================================================
    // SECTION 2: CANONICAL ROLE MAPPING & VALIDATION
    // =========================================================================

    /**
     * Test 2.1: Role mapper converts permitted roles to canonical pivot strings.
     */
    public function test_map_to_canonical_role_success(): void
    {
        $this->assertSame('manager', InvitationTokenService::mapToCanonicalRole('manager'));
        $this->assertSame('manager', InvitationTokenService::mapToCanonicalRole('gym_manager'));
        $this->assertSame('manager', InvitationTokenService::mapToCanonicalRole('Gym-Manager'));

        $this->assertSame('trainer', InvitationTokenService::mapToCanonicalRole('trainer'));
        $this->assertSame('trainer', InvitationTokenService::mapToCanonicalRole('coach'));
        $this->assertSame('trainer', InvitationTokenService::mapToCanonicalRole('fitness_coach'));

        $this->assertSame('floor_staff', InvitationTokenService::mapToCanonicalRole('floor_staff'));
        $this->assertSame('floor_staff', InvitationTokenService::mapToCanonicalRole('staff'));
        $this->assertSame('floor_staff', InvitationTokenService::mapToCanonicalRole('Floor-Staff'));
    }

    /**
     * Test 2.2: Role mapper converts permitted roles to Spatie team roles.
     */
    public function test_map_to_spatie_role_success(): void
    {
        $this->assertSame('gym_manager', InvitationTokenService::mapToSpatieRole('manager'));
        $this->assertSame('gym_manager', InvitationTokenService::mapToSpatieRole('gym_manager'));

        $this->assertSame('trainer', InvitationTokenService::mapToSpatieRole('trainer'));
        $this->assertSame('trainer', InvitationTokenService::mapToSpatieRole('coach'));

        $this->assertSame('floor_staff', InvitationTokenService::mapToSpatieRole('floor_staff'));
        $this->assertSame('floor_staff', InvitationTokenService::mapToSpatieRole('staff'));
    }

    /**
     * Test 2.3: Role mapper strictly rejects forbidden roles (owner, super_admin, member).
     */
    public function test_role_mapper_strictly_rejects_unauthorized_roles(): void
    {
        $forbiddenRoles = ['owner', 'gym_owner', 'super_admin', 'superadmin', 'member', 'admin', 'root', 'guest'];

        foreach ($forbiddenRoles as $role) {
            try {
                InvitationTokenService::mapToCanonicalRole($role);
                $this->fail("Expected ValidationException for forbidden role [{$role}] in canonical mapping.");
            } catch (ValidationException $e) {
                $this->assertArrayHasKey('role', $e->errors());
            }

            try {
                InvitationTokenService::mapToSpatieRole($role);
                $this->fail("Expected ValidationException for forbidden role [{$role}] in Spatie mapping.");
            } catch (ValidationException $e) {
                $this->assertArrayHasKey('role', $e->errors());
            }
        }
    }

    // =========================================================================
    // SECTION 3: INVITATION LIFECYCLE (CREATE, RESEND, REVOKE)
    // =========================================================================

    /**
     * Test 3.1: Active owner can create pending invitation with snapshot attribution.
     */
    public function test_owner_can_create_pending_invitation(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: "  NEW.TRAINER@Example.Com \t\n ",
            role: 'trainer',
            metadata: ['specialty' => 'CrossFit']
        );

        $invitation = $result['invitation'];

        $this->assertDatabaseHas('facility_invitations', [
            'id' => $invitation->id,
            'gym_id' => $this->gymA->id,
            'invited_by_user_id' => $this->ownerA->id,
            'inviter_name_snapshot' => $this->ownerA->name,
            'inviter_email_snapshot' => $this->ownerA->email,
            'email' => 'new.trainer@example.com',
            'role' => 'trainer',
            'status' => 'pending',
        ]);

        $this->assertSame(['specialty' => 'CrossFit'], $invitation->metadata);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'staff.invitation.created',
            'gym_id' => $this->gymA->id,
        ]);
    }

    /**
     * Test 3.2: Duplicate pending invitation for same gym and normalized email is prevented.
     */
    public function test_duplicate_pending_invitation_for_same_gym_is_rejected(): void
    {
        InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'coach@example.com',
            role: 'trainer'
        );

        $this->expectException(ValidationException::class);
        $this->expectExceptionMessage('An active pending invitation already exists for this email at this facility.');

        // Attempt second invitation with different casing/whitespace
        InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: '  COACH@EXAMPLE.COM ',
            role: 'floor_staff'
        );
    }

    /**
     * Test 3.3: Creating an invitation when inviter account is suspended fails.
     */
    public function test_suspended_inviter_cannot_create_invitation(): void
    {
        $this->ownerA->update(['status' => 'suspended']);

        $this->expectException(ValidationException::class);
        $this->expectExceptionMessage('Your account is not active or approved to issue staff invitations.');

        InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'someone@example.com',
            role: 'trainer'
        );
    }

    /**
     * Test 3.4: Creating an invitation for an existing active gym member fails.
     */
    public function test_cannot_invite_user_who_already_has_active_membership(): void
    {
        $this->expectException(ValidationException::class);
        $this->expectExceptionMessage('User already holds an active membership at this facility.');

        InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: $this->memberA->email,
            role: 'trainer'
        );
    }

    /**
     * Test 3.5: Token rotation and resend generates fresh token and invalidates prior token.
     */
    public function test_token_rotation_and_resend_invalidates_prior_token(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-20 12:00:00'));

        $createResult = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'resend-test@example.com',
            role: 'trainer'
        );

        $originalPlainToken = $createResult['plainTextToken'];
        $invitation = $createResult['invitation'];
        $originalHash = $invitation->token_hash;

        // Verify original token works
        $this->assertNotNull(InvitationTokenService::findInvitationByToken($originalPlainToken));

        // Advance 24 hours and resend
        Carbon::setTestNow(Carbon::parse('2026-11-21 12:00:00'));
        $resendResult = InvitationTokenService::rotateAndResendToken($invitation, $this->ownerA);

        $newPlainToken = $resendResult['plainTextToken'];
        $updatedInvitation = $resendResult['invitation'];

        $this->assertNotEquals($originalPlainToken, $newPlainToken);
        $this->assertNotEquals($originalHash, $updatedInvitation->token_hash);
        $this->assertSame(hash('sha256', $newPlainToken), $updatedInvitation->token_hash);

        // Prior token MUST FAIL to find invitation
        $this->assertNull(InvitationTokenService::findInvitationByToken($originalPlainToken));

        // New token resolves invitation cleanly
        $found = InvitationTokenService::findInvitationByToken($newPlainToken);
        $this->assertNotNull($found);
        $this->assertSame($invitation->id, $found->id);

        // Audit log exists
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'staff.invitation.resent',
            'gym_id' => $this->gymA->id,
            'entity_id' => $invitation->id,
        ]);

        Carbon::setTestNow();
    }

    /**
     * Test 3.6: Revoking pending invitation marks it revoked and invalidates token.
     */
    public function test_revoking_pending_invitation(): void
    {
        $createResult = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'revoke-test@example.com',
            role: 'trainer'
        );

        $invitation = $createResult['invitation'];
        $this->assertSame('pending', $invitation->status);

        $revoked = InvitationTokenService::revokeInvitation($invitation, $this->ownerA);

        $this->assertSame('revoked', $revoked->status);
        $this->assertNotNull($revoked->revoked_at);
        $this->assertSame($this->ownerA->id, $revoked->revoked_by_user_id);

        $this->assertDatabaseHas('facility_invitations', [
            'id' => $invitation->id,
            'status' => 'revoked',
            'revoked_by_user_id' => $this->ownerA->id,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'staff.invitation.revoked',
            'gym_id' => $this->gymA->id,
            'entity_id' => $invitation->id,
        ]);
    }

    // =========================================================================
    // SECTION 4: AUTHORIZATION POLICY GATES (FacilityInvitationPolicy)
    // =========================================================================

    /**
     * Test 4.1: Facility Owner can view invitations, but staff/members from other gyms cannot.
     */
    public function test_policy_view_any_boundaries(): void
    {
        // Owner A can view Gym A
        $this->assertTrue(Gate::forUser($this->ownerA)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));

        // Manager A1 can view Gym A
        $this->assertTrue(Gate::forUser($this->managerA1)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));

        // Trainer A CANNOT view Gym A invitations
        $this->assertFalse(Gate::forUser($this->trainerA)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));

        // Member A CANNOT view Gym A invitations
        $this->assertFalse(Gate::forUser($this->memberA)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));

        // Cross-gym isolation: Owner B and Manager A1 CANNOT view Gym B / Gym A cross-facility
        $this->assertFalse(Gate::forUser($this->ownerB)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('viewAny', [FacilityInvitation::class, $this->gymB]));
    }

    /**
     * Test 4.2: Owner creation delegation permissions.
     * Owner can delegate manager, trainer, floor_staff.
     * Owner CANNOT delegate owner, super_admin, member.
     */
    public function test_policy_owner_create_delegation_boundaries(): void
    {
        // Allowed roles
        $this->assertTrue(Gate::forUser($this->ownerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'manager']));
        $this->assertTrue(Gate::forUser($this->ownerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
        $this->assertTrue(Gate::forUser($this->ownerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'floor_staff']));

        // Denied roles
        $this->assertFalse(Gate::forUser($this->ownerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'owner']));
        $this->assertFalse(Gate::forUser($this->ownerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'super_admin']));
        $this->assertFalse(Gate::forUser($this->ownerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'member']));
        $this->assertFalse(Gate::forUser($this->ownerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'hacker']));
    }

    /**
     * Test 4.3: Manager creation delegation permissions.
     * Manager CAN delegate trainer and floor_staff ONLY.
     * Manager CANNOT delegate manager (peer/superior) or owner/super_admin/member.
     */
    public function test_policy_manager_create_delegation_boundaries(): void
    {
        // Manager can invite subordinate staff
        $this->assertTrue(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
        $this->assertTrue(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymA, 'floor_staff']));

        // Manager CANNOT invite other managers (peer/superior restriction)
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymA, 'manager']));
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymA, 'gym_manager']));

        // Manager CANNOT invite owner, super admin, or member
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymA, 'owner']));
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymA, 'super_admin']));
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymA, 'member']));

        // Manager at Gym A cannot create invitations for Gym B
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymB, 'trainer']));
    }

    /**
     * Test 4.4: Subordinates (Trainer, Floor Staff, Member) cannot create invitations.
     */
    public function test_subordinates_cannot_create_invitations(): void
    {
        $this->assertFalse(Gate::forUser($this->trainerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
        $this->assertFalse(Gate::forUser($this->trainerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'floor_staff']));

        $this->assertFalse(Gate::forUser($this->memberA)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
    }

    /**
     * Test 4.5: Resend policy boundaries:
     * - Facility Owner can resend ANY pending invitation for their facility.
     * - Facility Manager can resend ONLY their OWN pending invitations.
     * - Facility Manager CANNOT resend owner's or another manager's invitations.
     */
    public function test_policy_resend_hierarchical_boundaries(): void
    {
        // 1. Invitation created by Owner A
        $ownerInvite = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'by-owner@example.com',
            role: 'trainer'
        )['invitation'];

        // 2. Invitation created by Manager A1
        $manager1Invite = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->managerA1,
            rawEmail: 'by-mgr1@example.com',
            role: 'trainer'
        )['invitation'];

        // Owner A can resend their own and Manager A1's invitation
        $this->assertTrue(Gate::forUser($this->ownerA)->allows('resend', $ownerInvite));
        $this->assertTrue(Gate::forUser($this->ownerA)->allows('resend', $manager1Invite));

        // Manager A1 can resend their OWN invitation
        $this->assertTrue(Gate::forUser($this->managerA1)->allows('resend', $manager1Invite));

        // Manager A1 CANNOT resend Owner A's invitation
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('resend', $ownerInvite));

        // Manager A2 CANNOT resend Manager A1's invitation
        $this->assertFalse(Gate::forUser($this->managerA2)->allows('resend', $manager1Invite));

        // Owner B cannot resend invitations for Gym A
        $this->assertFalse(Gate::forUser($this->ownerB)->allows('resend', $ownerInvite));
    }

    /**
     * Test 4.6: Revoke policy boundaries:
     * - Facility Owner can revoke ANY pending invitation for their facility.
     * - Facility Manager can revoke ONLY their OWN pending invitations.
     * - Facility Manager CANNOT revoke owner's or another manager's invitations.
     */
    public function test_policy_revoke_hierarchical_boundaries(): void
    {
        $ownerInvite = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'revoke-by-owner@example.com',
            role: 'trainer'
        )['invitation'];

        $manager1Invite = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->managerA1,
            rawEmail: 'revoke-by-mgr1@example.com',
            role: 'trainer'
        )['invitation'];

        // Owner A can revoke both
        $this->assertTrue(Gate::forUser($this->ownerA)->allows('revoke', $ownerInvite));
        $this->assertTrue(Gate::forUser($this->ownerA)->allows('revoke', $manager1Invite));

        // Manager A1 can revoke only their own
        $this->assertTrue(Gate::forUser($this->managerA1)->allows('revoke', $manager1Invite));
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('revoke', $ownerInvite));

        // Manager A2 cannot revoke Manager A1's invitation
        $this->assertFalse(Gate::forUser($this->managerA2)->allows('revoke', $manager1Invite));

        // Trainer cannot revoke any invitation
        $this->assertFalse(Gate::forUser($this->trainerA)->allows('revoke', $manager1Invite));
    }

    /**
     * Test 4.7: Super Admin authorization requires active audited support session.
     */
    public function test_super_admin_requires_active_support_session_for_invitations(): void
    {
        $invite = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'support-test@example.com',
            role: 'trainer'
        )['invitation'];

        // 1. Without support session: Super Admin is denied
        session()->forget('support_session');
        $this->assertFalse(Gate::forUser($this->superAdmin)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));
        $this->assertFalse(Gate::forUser($this->superAdmin)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
        $this->assertFalse(Gate::forUser($this->superAdmin)->allows('resend', $invite));
        $this->assertFalse(Gate::forUser($this->superAdmin)->allows('revoke', $invite));

        // 2. With support session for Gym B: Denied for Gym A (cross-tenant protection)
        session([
            'support_session' => [
                'super_admin_id' => $this->superAdmin->id,
                'gym_id' => $this->gymB->id,
                'expires_at' => now()->addHour()->timestamp,
            ],
        ]);
        $this->assertFalse(Gate::forUser($this->superAdmin)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));
        $this->assertFalse(Gate::forUser($this->superAdmin)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));

        // 3. With matching active support session for Gym A: Allowed
        session([
            'support_session' => [
                'super_admin_id' => $this->superAdmin->id,
                'gym_id' => $this->gymA->id,
                'expires_at' => now()->addHour()->timestamp,
            ],
        ]);
        $this->assertTrue(Gate::forUser($this->superAdmin)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));
        $this->assertTrue(Gate::forUser($this->superAdmin)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
        $this->assertTrue(Gate::forUser($this->superAdmin)->allows('resend', $invite));
        $this->assertTrue(Gate::forUser($this->superAdmin)->allows('revoke', $invite));

        // 4. With expired support session for Gym A: Denied
        session([
            'support_session' => [
                'super_admin_id' => $this->superAdmin->id,
                'gym_id' => $this->gymA->id,
                'expires_at' => now()->subMinute()->timestamp,
            ],
        ]);
        $this->assertFalse(Gate::forUser($this->superAdmin)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));
        $this->assertFalse(Gate::forUser($this->superAdmin)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
    }

    /**
     * Test 4.8: Suspended or unapproved users are completely denied in policy checks.
     */
    public function test_suspended_or_unapproved_users_are_denied_all_policy_actions(): void
    {
        $invite = InvitationTokenService::createInvitation(
            gym: $this->gymA,
            inviter: $this->ownerA,
            rawEmail: 'status-check@example.com',
            role: 'trainer'
        )['invitation'];

        // Suspended owner
        $this->ownerA->update(['status' => 'suspended']);
        $this->assertFalse(Gate::forUser($this->ownerA)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));
        $this->assertFalse(Gate::forUser($this->ownerA)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
        $this->assertFalse(Gate::forUser($this->ownerA)->allows('resend', $invite));
        $this->assertFalse(Gate::forUser($this->ownerA)->allows('revoke', $invite));

        // Unapproved manager
        $this->managerA1->update(['approval_status' => 'pending']);
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('viewAny', [FacilityInvitation::class, $this->gymA]));
        $this->assertFalse(Gate::forUser($this->managerA1)->allows('create', [FacilityInvitation::class, $this->gymA, 'trainer']));
    }

    // =========================================================================
    // SECTION 5: RATE LIMITER CONFIGURATION
    // =========================================================================

    /**
     * Test 5.1: Rate limiter 'invitation-view' is registered with 10 requests per minute.
     */
    public function test_invitation_view_rate_limiter_is_configured(): void
    {
        $request = Request::create('/invitations/sample-token', 'GET', server: ['REMOTE_ADDR' => '192.168.1.100']);

        $limiter = RateLimiter::limiter('invitation-view');
        $this->assertNotNull($limiter, 'Rate limiter [invitation-view] should be registered.');

        $limit = $limiter($request);
        $this->assertInstanceOf(Limit::class, $limit);
        $this->assertSame(10, $limit->maxAttempts);
        $this->assertSame(60, $limit->decaySeconds);
    }

    /**
     * Test 5.2: Rate limiter 'invitation-action' is registered with 5 requests per minute.
     */
    public function test_invitation_action_rate_limiter_is_configured(): void
    {
        $request = Request::create('/invitations/sample-token/accept', 'POST', server: ['REMOTE_ADDR' => '192.168.1.100']);

        $limiter = RateLimiter::limiter('invitation-action');
        $this->assertNotNull($limiter, 'Rate limiter [invitation-action] should be registered.');

        $limit = $limiter($request);
        $this->assertInstanceOf(Limit::class, $limit);
        $this->assertSame(5, $limit->maxAttempts);
        $this->assertSame(60, $limit->decaySeconds);
    }
}
