<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\EmployeeProfile;
use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\User;
use App\Notifications\StaffInvitationNotification;
use App\Services\InvitationTokenService;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class Step16DStaffManagementAndApiTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gym;
    private Gym $otherGym;
    private User $owner;
    private User $manager;
    private User $trainer;
    private User $member;
    private User $otherOwner;
    private User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();

        // 1. Gym and Owner
        $this->owner = User::factory()->create([
            'email' => 'owner@fitforge.com',
            'name' => 'Titan Owner',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gym = Gym::create([
            'name' => 'Titan Fitness Hub',
            'slug' => 'titan-fitness',
            'owner_id' => $this->owner->id,
            'status' => 'active',
        ]);

        // Insert owner into pivot
        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->owner->id,
            'role' => 'owner',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 2. Manager
        $this->manager = User::factory()->create([
            'email' => 'manager@fitforge.com',
            'name' => 'Manny Manager',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->manager->id,
            'role' => 'manager',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 3. Trainer
        $this->trainer = User::factory()->create([
            'email' => 'trainer@fitforge.com',
            'name' => 'Tom Trainer',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->trainer->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 4. Regular Member
        $this->member = User::factory()->create([
            'email' => 'member@fitforge.com',
            'name' => 'Mike Member',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 5. Another Gym and Owner (for multi-tenant isolation tests)
        $this->otherOwner = User::factory()->create([
            'email' => 'otherowner@othergym.com',
            'name' => 'Other Owner',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->otherGym = Gym::create([
            'name' => 'Other Gym Facility',
            'slug' => 'other-gym',
            'owner_id' => $this->otherOwner->id,
            'status' => 'active',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->otherGym->id,
            'user_id' => $this->otherOwner->id,
            'role' => 'owner',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 6. Super Admin
        $this->superAdmin = User::factory()->create([
            'email' => 'superadmin@fitforge.com',
            'name' => 'Root Super Admin',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'super_admin',
        ]);
    }

    // =========================================================================
    // SECTION 1: GET /api/facility/staff (Roster Listing & Permissions)
    // =========================================================================

    public function test_owner_can_list_facility_staff_with_full_management_capabilities(): void
    {
        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/api/facility/staff');

        $response->assertOk();
        $response->assertJson([
            'success' => true,
            'caller_is_owner' => true,
        ]);

        $staff = collect($response->json('staff'));

        // Owner should see themselves, manager, and trainer
        $this->assertTrue($staff->contains('id', $this->owner->id));
        $this->assertTrue($staff->contains('id', $this->manager->id));
        $this->assertTrue($staff->contains('id', $this->trainer->id));

        // Owner row cannot be edited or deactivated
        $ownerRow = $staff->firstWhere('id', $this->owner->id);
        $this->assertTrue($ownerRow['is_owner']);
        $this->assertFalse($ownerRow['can_edit']);
        $this->assertFalse($ownerRow['can_deactivate']);

        // Trainer row can be edited and deactivated by owner
        $trainerRow = $staff->firstWhere('id', $this->trainer->id);
        $this->assertFalse($trainerRow['is_owner']);
        $this->assertTrue($trainerRow['can_edit']);
        $this->assertTrue($trainerRow['can_deactivate']);
    }

    public function test_manager_can_list_staff_but_cannot_edit_or_deactivate_staff(): void
    {
        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/api/facility/staff');

        $response->assertOk();
        $response->assertJson([
            'success' => true,
            'caller_is_owner' => false,
        ]);

        $staff = collect($response->json('staff'));
        $trainerRow = $staff->firstWhere('id', $this->trainer->id);

        $this->assertFalse($trainerRow['can_edit']);
        $this->assertFalse($trainerRow['can_deactivate']);
        $this->assertFalse($trainerRow['can_approve']);
    }

    public function test_trainer_and_member_cannot_access_staff_roster(): void
    {
        $this->actingAs($this->trainer)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/api/facility/staff')
            ->assertForbidden();

        $this->actingAs($this->member)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/api/facility/staff')
            ->assertForbidden();
    }

    public function test_staff_roster_respects_cross_tenant_isolation(): void
    {
        // Manager in gym 1 queries while logged in
        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/api/facility/staff');

        $response->assertOk();
        $staff = collect($response->json('staff'));

        // Should NOT contain users belonging only to other gym
        $this->assertFalse($staff->contains('id', $this->otherOwner->id));
    }

    // =========================================================================
    // SECTION 2: GET /api/facility/invitations (Invitations List & Token Shield)
    // =========================================================================

    public function test_facility_invitations_are_listed_without_exposing_token_hashes(): void
    {
        $invitation = FacilityInvitation::create([
            'uuid' => 'inv-uuid-1',
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->owner->id,
            'email' => 'applicant@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'SECRET_RAW_TOKEN_123'),
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/api/facility/invitations');

        $response->assertOk();
        $invitations = collect($response->json('invitations'));

        $this->assertTrue($invitations->contains('uuid', 'inv-uuid-1'));

        $invData = $invitations->firstWhere('uuid', 'inv-uuid-1');
        $this->assertSame('applicant@test.com', $invData['email']);
        $this->assertArrayNotHasKey('token_hash', $invData);
        $this->assertArrayNotHasKey('token', $invData);
    }

    public function test_manager_sees_can_resend_and_can_revoke_only_for_own_invitations(): void
    {
        $ownerInvite = FacilityInvitation::create([
            'uuid' => 'owner-inv-uuid',
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->owner->id,
            'email' => 'from.owner@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'TOKEN_OWNER_1'),
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        $managerInvite = FacilityInvitation::create([
            'uuid' => 'manager-inv-uuid',
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->manager->id,
            'email' => 'from.manager@test.com',
            'role' => 'floor_staff',
            'token_hash' => hash('sha256', 'TOKEN_MANAGER_1'),
            'status' => 'pending',
            'expires_at' => now()->addDays(3),
        ]);

        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/api/facility/invitations');

        $response->assertOk();
        $invitations = collect($response->json('invitations'));

        $ownerInvItem = $invitations->firstWhere('uuid', 'owner-inv-uuid');
        $this->assertFalse($ownerInvItem['can_resend']);
        $this->assertFalse($ownerInvItem['can_revoke']);

        $managerInvItem = $invitations->firstWhere('uuid', 'manager-inv-uuid');
        $this->assertTrue($managerInvItem['can_resend']);
        $this->assertTrue($managerInvItem['can_revoke']);
    }

    // =========================================================================
    // SECTION 3: POST /api/facility/invitations (Creation & Delegation Gates)
    // =========================================================================

    public function test_owner_can_invite_manager_trainer_and_floor_staff(): void
    {
        $rolesToTest = ['manager', 'trainer', 'floor_staff'];

        foreach ($rolesToTest as $role) {
            $email = "new.{$role}@test.com";

            $response = $this->actingAs($this->owner)
                ->withSession(['active_gym_id' => $this->gym->id])
                ->postJson('/api/facility/invitations', [
                    'email' => $email,
                    'role' => $role,
                ]);

            $response->assertCreated();
            $response->assertJson([
                'success' => true,
                'invitation' => [
                    'email' => $email,
                    'role' => $role,
                    'status' => 'pending',
                ],
            ]);

            $this->assertDatabaseHas('facility_invitations', [
                'gym_id' => $this->gym->id,
                'email' => $email,
                'role' => $role,
                'status' => 'pending',
            ]);
        }
    }

    public function test_manager_can_invite_trainer_and_floor_staff(): void
    {
        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'new.trainer.from.mgr@test.com',
                'role' => 'trainer',
            ]);

        $response->assertCreated();
        $this->assertDatabaseHas('facility_invitations', [
            'gym_id' => $this->gym->id,
            'email' => 'new.trainer.from.mgr@test.com',
            'role' => 'trainer',
        ]);
    }

    public function test_manager_cannot_invite_manager_or_owner(): void
    {
        // Attempting to invite another manager
        $responseManager = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'unauthorized.manager@test.com',
                'role' => 'manager',
            ]);

        $responseManager->assertForbidden();

        // Attempting to invite an owner
        $responseOwner = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'unauthorized.owner@test.com',
                'role' => 'owner',
            ]);

        $responseOwner->assertForbidden();
    }

    public function test_trainer_cannot_issue_invitations(): void
    {
        $this->actingAs($this->trainer)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'unauthorized.invite@test.com',
                'role' => 'floor_staff',
            ])->assertForbidden();
    }

    public function test_invitation_creation_normalizes_email_and_rejects_duplicates(): void
    {
        // 1. Create first invitation with uppercase and whitespace
        $response1 = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson('/api/facility/invitations', [
                'email' => "  Normalized.Coach@FitForge.COM \t ",
                'role' => 'trainer',
            ]);

        $response1->assertCreated();

        $this->assertDatabaseHas('facility_invitations', [
            'gym_id' => $this->gym->id,
            'email' => 'normalized.coach@fitforge.com',
        ]);

        // 2. Attempt duplicate invitation for same normalized email
        $response2 = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson('/api/facility/invitations', [
                'email' => 'normalized.coach@fitforge.com',
                'role' => 'trainer',
            ]);

        $response2->assertStatus(422);
    }

    // =========================================================================
    // SECTION 4: POST /api/facility/invitations/{uuid}/resend
    // =========================================================================

    public function test_owner_can_resend_any_pending_invitation(): void
    {
        $invitation = FacilityInvitation::create([
            'uuid' => 'resend-test-uuid',
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->manager->id,
            'email' => 'resend.target@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'OLD_TOKEN_BEFORE_RESEND'),
            'status' => 'pending',
            'expires_at' => now()->addHours(10),
        ]);

        $oldHash = $invitation->token_hash;

        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson("/api/facility/invitations/{$invitation->uuid}/resend");

        $response->assertOk();
        $response->assertJson(['success' => true]);

        $invitation->refresh();
        $this->assertNotSame($oldHash, $invitation->token_hash);
        $this->assertTrue($invitation->expires_at->gt(now()->addHours(70)));
    }

    public function test_manager_cannot_resend_invitation_created_by_owner(): void
    {
        $invitation = FacilityInvitation::create([
            'uuid' => 'owner-created-uuid',
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->owner->id,
            'email' => 'owner.target@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'SOME_TOKEN'),
            'status' => 'pending',
            'expires_at' => now()->addDays(2),
        ]);

        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson("/api/facility/invitations/{$invitation->uuid}/resend");

        $response->assertForbidden();
    }

    // =========================================================================
    // SECTION 5: DELETE /api/facility/invitations/{uuid} (Revocation)
    // =========================================================================

    public function test_owner_can_revoke_pending_invitation(): void
    {
        $invitation = FacilityInvitation::create([
            'uuid' => 'revoke-uuid-1',
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->manager->id,
            'email' => 'to.revoke@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'REVOKE_TOKEN'),
            'status' => 'pending',
            'expires_at' => now()->addDays(2),
        ]);

        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->deleteJson("/api/facility/invitations/{$invitation->uuid}");

        $response->assertOk();
        $response->assertJson(['success' => true]);

        $invitation->refresh();
        $this->assertSame('revoked', $invitation->status);
        $this->assertNotNull($invitation->revoked_at);
    }

    public function test_manager_cannot_revoke_invitation_created_by_owner(): void
    {
        $invitation = FacilityInvitation::create([
            'uuid' => 'revoke-owner-inv',
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->owner->id,
            'email' => 'owner.inv@test.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'REVOKE_TOKEN_2'),
            'status' => 'pending',
            'expires_at' => now()->addDays(2),
        ]);

        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->deleteJson("/api/facility/invitations/{$invitation->uuid}");

        $response->assertForbidden();
    }

    // =========================================================================
    // SECTION 6: PUT /api/facility/staff/{user} (Role Update & Spatie Swap)
    // =========================================================================

    public function test_owner_can_update_staff_role_and_job_title(): void
    {
        // Setup initial Spatie team roles
        if (function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId($this->gym->id);
            Role::firstOrCreate(['team_id' => $this->gym->id, 'name' => 'trainer', 'guard_name' => 'web']);
            Role::firstOrCreate(['team_id' => $this->gym->id, 'name' => 'manager', 'guard_name' => 'web']);
            $this->trainer->assignRole('trainer');
        }

        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->putJson("/api/facility/staff/{$this->trainer->id}", [
                'role' => 'manager',
                'job_title' => 'Assistant General Manager',
            ]);

        $response->assertOk();
        $response->assertJson(['success' => true]);

        // Verify pivot updated
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gym->id,
            'user_id' => $this->trainer->id,
            'role' => 'manager',
        ]);

        // Verify profile updated
        $this->assertDatabaseHas('employee_profiles', [
            'gym_id' => $this->gym->id,
            'user_id' => $this->trainer->id,
            'job_title' => 'Assistant General Manager',
        ]);

        // Verify Spatie role was swapped
        if (function_exists('setPermissionsTeamId')) {
            setPermissionsTeamId($this->gym->id);
            $this->trainer->refresh();
            $this->assertTrue($this->trainer->hasRole('manager'));
            $this->assertFalse($this->trainer->hasRole('trainer'));
        }
    }

    public function test_owner_role_cannot_be_modified(): void
    {
        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->putJson("/api/facility/staff/{$this->owner->id}", [
                'role' => 'trainer',
            ]);

        $response->assertForbidden();
    }

    public function test_manager_cannot_update_staff_roles(): void
    {
        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->putJson("/api/facility/staff/{$this->trainer->id}", [
                'role' => 'floor_staff',
            ]);

        $response->assertForbidden();
    }

    // =========================================================================
    // SECTION 7: DELETE /api/facility/staff/{user} (Non-Destructive Deactivation)
    // =========================================================================

    public function test_owner_can_deactivate_staff_non_destructively(): void
    {
        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->deleteJson("/api/facility/staff/{$this->trainer->id}");

        $response->assertOk();
        $response->assertJson(['success' => true]);

        // Pivot status transitioned to inactive
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gym->id,
            'user_id' => $this->trainer->id,
            'status' => 'inactive',
        ]);

        // User row is safely preserved non-destructively
        $this->assertDatabaseHas('users', [
            'id' => $this->trainer->id,
        ]);
    }

    public function test_user_cannot_deactivate_themselves(): void
    {
        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->deleteJson("/api/facility/staff/{$this->owner->id}");

        $response->assertForbidden();
    }

    public function test_manager_cannot_deactivate_staff(): void
    {
        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->deleteJson("/api/facility/staff/{$this->trainer->id}");

        $response->assertForbidden();
    }

    // =========================================================================
    // SECTION 8: POST /api/facility/staff/{user}/approve (Approval Separation)
    // =========================================================================

    public function test_owner_can_approve_pending_staff_membership_without_altering_global_approval(): void
    {
        // Create applicant who is pending globally and pending on gym membership
        $applicant = User::factory()->create([
            'email' => 'newapplicant@fitforge.com',
            'name' => 'Alice Applicant',
            'status' => 'active',
            'approval_status' => 'pending', // Global platform approval pending
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $applicant->id,
            'role' => 'trainer',
            'status' => 'pending', // Facility membership pending
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 1. Owner approves facility membership via /api/facility/staff/{user}/approve
        $response = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson("/api/facility/staff/{$applicant->id}/approve");

        $response->assertOk();
        $response->assertJson(['success' => true]);

        // Invariant check: gym_user.status IS approved
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gym->id,
            'user_id' => $applicant->id,
            'status' => 'approved',
        ]);

        // Invariant check: users.approval_status REMAINS pending (Separation of approvals!)
        $applicant->refresh();
        $this->assertSame('pending', $applicant->approval_status);

        // 2. Test alternative route convention /staff/{user}/approve
        // Put another applicant in pending status
        $applicant2 = User::factory()->create([
            'email' => 'applicant2@fitforge.com',
            'status' => 'active',
            'approval_status' => 'pending',
            'role' => 'floor_staff',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $applicant2->id,
            'role' => 'floor_staff',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response2 = $this->actingAs($this->owner)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson("/staff/{$applicant2->id}/approve");

        $response2->assertOk();
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gym->id,
            'user_id' => $applicant2->id,
            'status' => 'approved',
        ]);
        $applicant2->refresh();
        $this->assertSame('pending', $applicant2->approval_status);
    }

    public function test_manager_cannot_approve_staff_application(): void
    {
        $applicant = User::factory()->create([
            'email' => 'pending.staff@fitforge.com',
            'status' => 'active',
            'approval_status' => 'pending',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $applicant->id,
            'role' => 'trainer',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($this->manager)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson("/api/facility/staff/{$applicant->id}/approve");

        $response->assertForbidden();
    }

    // =========================================================================
    // SECTION 9: SUPER ADMIN AUDITED SUPPORT SESSION ENFORCEMENT
    // =========================================================================

    public function test_super_admin_without_audited_support_session_is_forbidden(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/api/facility/staff');

        $response->assertForbidden();
    }

    public function test_super_admin_with_active_audited_support_session_is_authorized(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->withSession([
                'support_session' => [
                    'gym_id' => $this->gym->id,
                    'super_admin_id' => $this->superAdmin->id,
                    'expires_at' => now()->addMinutes(30)->timestamp,
                ],
            ])
            ->getJson('/api/facility/staff');

        $response->assertOk();
        $response->assertJson([
            'success' => true,
        ]);
    }
}
