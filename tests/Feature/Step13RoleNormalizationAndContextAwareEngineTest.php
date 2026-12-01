<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\RefundRequest;
use App\Models\User;
use App\Services\TenantContext;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Step13RoleNormalizationAndContextAwareEngineTest extends TestCase
{
    use RefreshDatabase;

    protected TenantContext $tenantContext;

    protected function setUp(): void
    {
        parent::setUp();
        $this->tenantContext = app(TenantContext::class);
        $this->tenantContext->reset();
    }

    protected function createGym(array $attributes = []): Gym
    {
        static $counter = 1;
        $counter++;
        if (!isset($attributes['owner_id'])) {
            $owner = User::factory()->create(['role' => 'owner']);
            $attributes['owner_id'] = $owner->id;
        }

        return Gym::create(array_merge([
            'name' => 'Test Gym ' . $counter,
            'slug' => 'test-gym-' . $counter . '-' . uniqid(),
            'status' => 'active',
        ], $attributes));
    }

    protected function createBooking(Gym $gym, User $user): Booking
    {
        $package = Package::withoutTenant()->create([
            'gym_id' => $gym->id,
            'package_name' => 'Monthly Fitness Pass ' . uniqid(),
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 100.00,
            'status' => 'active',
        ]);

        return Booking::withoutTenant()->create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'package_id' => $package->id,
            'booking_number' => 'BK-' . strtoupper(uniqid()),
            'status' => 'active',
            'start_date' => Carbon::now()->format('Y-m-d'),
            'expire_date' => Carbon::now()->addMonth()->format('Y-m-d'),
            'total_amount' => 100.00,
            'paid_amount' => 100.00,
            'balance_due' => 0.0,
        ]);
    }

    /**
     * 1. ROLE ALIAS NORMALIZATION:
     * Canonical mappings must match expected roles for legacy and colloquial names.
     */
    public function test_role_aliases_normalize_to_canonical_roles(): void
    {
        // Gym Owner
        $this->assertEquals('owner', User::normalizeRole('owner'));
        $this->assertEquals('owner', User::normalizeRole('gym_owner'));
        $this->assertEquals('owner', User::normalizeRole('gym-owner'));
        $this->assertEquals('owner', User::normalizeRole('GYM_OWNER'));

        // Gym Manager
        $this->assertEquals('manager', User::normalizeRole('manager'));
        $this->assertEquals('manager', User::normalizeRole('gym_manager'));
        $this->assertEquals('manager', User::normalizeRole('gym-manager'));

        // Trainer / Coach
        $this->assertEquals('trainer', User::normalizeRole('trainer'));
        $this->assertEquals('trainer', User::normalizeRole('coach'));
        $this->assertEquals('trainer', User::normalizeRole('fitness_coach'));

        // Floor Staff
        $this->assertEquals('floor_staff', User::normalizeRole('floor_staff'));
        $this->assertEquals('floor_staff', User::normalizeRole('staff'));
        $this->assertEquals('floor_staff', User::normalizeRole('floor-staff'));

        // Member / Athlete
        $this->assertEquals('member', User::normalizeRole('member'));
        $this->assertEquals('member', User::normalizeRole('athlete'));
        $this->assertEquals('member', User::normalizeRole('gym_member'));

        // Super Admin
        $this->assertEquals('super_admin', User::normalizeRole('super_admin'));
        $this->assertEquals('super_admin', User::normalizeRole('superadmin'));
        $this->assertEquals('super_admin', User::normalizeRole('platform_super_admin'));

        // Null / Unknown
        $this->assertNull(User::normalizeRole(null));
        $this->assertEquals('custom_role', User::normalizeRole('custom_role'));
    }

    /**
     * 2. ROLE ALIAS EXPANSION:
     * User::getRoleAliases() returns both canonical name and all legacy aliases.
     */
    public function test_role_alias_expansion_returns_expected_variants(): void
    {
        $ownerAliases = User::getRoleAliases('owner');
        $this->assertContains('owner', $ownerAliases);
        $this->assertContains('gym_owner', $ownerAliases);

        $managerAliases = User::getRoleAliases('manager');
        $this->assertContains('manager', $managerAliases);
        $this->assertContains('gym_manager', $managerAliases);

        $trainerAliases = User::getRoleAliases('trainer');
        $this->assertContains('trainer', $trainerAliases);
        $this->assertContains('coach', $trainerAliases);

        $staffAliases = User::getRoleAliases('floor_staff');
        $this->assertContains('floor_staff', $staffAliases);
        $this->assertContains('staff', $staffAliases);

        $memberAliases = User::getRoleAliases('member');
        $this->assertContains('member', $memberAliases);
        $this->assertContains('athlete', $memberAliases);

        $superAdminAliases = User::getRoleAliases('super_admin');
        $this->assertContains('super_admin', $superAdminAliases);
        $this->assertContains('superadmin', $superAdminAliases);
        $this->assertContains('platform_super_admin', $superAdminAliases);
    }

    /**
     * 3. MULTI-GYM ROLE ISOLATION:
     * User A is Owner of Gym 1, Member of Gym 2.
     * User B is Manager of Gym 1, Trainer of Gym 2.
     * Dynamic role resolution changes cleanly when TenantContext changes.
     */
    public function test_multi_gym_role_isolation_for_users_across_facilities(): void
    {
        $gym1 = $this->createGym(['name' => 'Metro Alpha Fitness']);
        $gym2 = $this->createGym(['name' => 'Titan Iron Hub']);

        // User A: Owner in Gym 1, Member in Gym 2
        $userA = User::factory()->create([
            'email' => 'usera@fitforge.test',
            'role' => 'member', // scalar role is non-privileged
        ]);

        DB::table('gym_user')->insert([
            ['gym_id' => $gym1->id, 'user_id' => $userA->id, 'role' => 'owner', 'status' => 'approved', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()],
            ['gym_id' => $gym2->id, 'user_id' => $userA->id, 'role' => 'member', 'status' => 'approved', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()],
        ]);

        // User B: Manager in Gym 1, Trainer in Gym 2
        $userB = User::factory()->create([
            'email' => 'userb@fitforge.test',
            'role' => 'member', // scalar role is non-privileged
        ]);

        DB::table('gym_user')->insert([
            ['gym_id' => $gym1->id, 'user_id' => $userB->id, 'role' => 'manager', 'status' => 'approved', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()],
            ['gym_id' => $gym2->id, 'user_id' => $userB->id, 'role' => 'trainer', 'status' => 'approved', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()],
        ]);

        // --- Context 1: Gym 1 ---
        $this->tenantContext->setTenant($gym1);

        $this->assertEquals('owner', $userA->currentRole());
        $this->assertTrue($userA->isOwner());
        $this->assertFalse($userA->isMember());
        $this->assertTrue($userA->canAccessFinancials());
        $this->assertTrue($userA->hasRole('owner'));
        $this->assertTrue($userA->hasRole('gym_owner'));
        $this->assertFalse($userA->hasRole('member'));

        $this->assertEquals('manager', $userB->currentRole());
        $this->assertTrue($userB->isManager());
        $this->assertFalse($userB->isTrainer());
        $this->assertFalse($userB->canAccessFinancials()); // Option A: manager cannot access full financials
        $this->assertTrue($userB->hasRole('manager'));
        $this->assertTrue($userB->hasRole('gym_manager'));
        $this->assertFalse($userB->hasRole('trainer'));

        // --- Context 2: Gym 2 ---
        $this->tenantContext->setTenant($gym2);

        $this->assertEquals('member', $userA->currentRole());
        $this->assertFalse($userA->isOwner());
        $this->assertTrue($userA->isMember());
        $this->assertFalse($userA->canAccessFinancials());
        $this->assertFalse($userA->hasRole('owner'));
        $this->assertTrue($userA->hasRole('member'));
        $this->assertTrue($userA->hasRole('athlete'));

        $this->assertEquals('trainer', $userB->currentRole());
        $this->assertFalse($userB->isManager());
        $this->assertTrue($userB->isTrainer());
        $this->assertFalse($userB->canAccessFinancials());
        $this->assertFalse($userB->hasRole('manager'));
        $this->assertTrue($userB->hasRole('trainer'));
        $this->assertTrue($userB->hasRole('coach'));
    }

    /**
     * 4. PRIVILEGE ESCALATION PREVENTION ACROSS GYM BOUNDARIES:
     * User A (Owner of Gym 1) cannot execute owner operations in Gym 2 (where they are a Member).
     */
    public function test_privilege_escalation_prevented_across_gym_boundaries(): void
    {
        $this->seed(DatabaseSeeder::class);

        $gym1 = $this->createGym(['name' => 'Metro Alpha Fitness']);
        $gym2 = $this->createGym(['name' => 'Titan Iron Hub']);

        $userA = User::factory()->create([
            'email' => 'owner_alpha@fitforge.test',
            'role' => 'member',
        ]);

        DB::table('gym_user')->insert([
            ['gym_id' => $gym1->id, 'user_id' => $userA->id, 'role' => 'owner', 'status' => 'approved', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()],
            ['gym_id' => $gym2->id, 'user_id' => $userA->id, 'role' => 'member', 'status' => 'approved', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()],
        ]);

        // Manager of Gym 2
        $managerGym2 = User::factory()->create([
            'email' => 'manager_titan@fitforge.test',
            'role' => 'manager',
            'gym_id' => $gym2->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $gym2->id,
            'user_id' => $managerGym2->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $bookingGym2 = $this->createBooking($gym2, $userA);
        $refundGym2 = RefundRequest::withoutTenant()->create([
            'gym_id' => $gym2->id,
            'booking_id' => $bookingGym2->id,
            'user_id' => $userA->id,
            'requested_by_user_id' => $userA->id,
            'requested_amount' => 150.00,
            'refundable_balance' => 150.00,
            'reason' => 'Relocation',
            'status' => 'pending',
        ]);

        // In Gym 2 context, User A is only a member:
        $this->tenantContext->setTenant($gym2);
        $this->actingAs($userA);

        // Attempt to assign refund in Gym 2 (owner-only route)
        $response = $this->withHeaders(['X-Tenant-ID' => (string) $gym2->id])
            ->post(route('api.refunds.assign'), [
                'refund_id' => $refundGym2->id,
                'assigned_to_user_id' => $managerGym2->id,
            ]);

        // Must be rejected with HTTP 403 Forbidden
        $response->assertStatus(403);
    }

    /**
     * 5. CONTEXT FAIL-CLOSED BEHAVIOR:
     * When TenantContext is not bound (reset), currentRole returns null and helpers fail closed.
     */
    public function test_context_fail_closed_behavior_when_no_gym_context_active(): void
    {
        $gym = $this->createGym(['status' => 'active']);
        $user = User::factory()->create(['role' => 'owner']);

        DB::table('gym_user')->insert([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Reset context completely
        $this->tenantContext->reset();
        $this->assertFalse($this->tenantContext->hasTenant());

        // Without active gym context, currentRole() must fail closed to null
        $this->assertNull($user->currentRole());
        $this->assertFalse($user->isOwner());
        $this->assertFalse($user->isManager());
        $this->assertFalse($user->isTrainer());
        $this->assertFalse($user->isFloorStaff());
        $this->assertFalse($user->isMember());
        $this->assertFalse($user->isStaff());
        $this->assertFalse($user->hasRole('owner'));
    }

    /**
     * 6. UNRELATED GYM CONTEXT ISOLATION:
     * A user with memberships in Gym 1 attempting to access Gym 2 (where they have no record)
     * resolves currentRole() to null and is denied.
     */
    public function test_non_member_user_resolves_to_null_and_denied_in_unrelated_gym(): void
    {
        $gym1 = $this->createGym(['name' => 'Gym Alpha']);
        $gym2 = $this->createGym(['name' => 'Gym Beta']);

        $user = User::factory()->create(['role' => 'owner']);
        DB::table('gym_user')->insert([
            'gym_id' => $gym1->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Context is Gym 2 where user has no gym_user record
        $this->tenantContext->setTenant($gym2);

        $this->assertNull($user->currentRole());
        $this->assertFalse($user->isOwner());
        $this->assertFalse($user->isMember());
        $this->assertFalse($user->hasRole('owner'));
    }

    /**
     * 7. PENDING OR SUSPENDED MEMBERSHIP FAILS CLOSED:
     * A membership with status !== 'approved' in gym_user must not grant role privileges.
     */
    public function test_pending_or_suspended_gym_membership_fails_closed(): void
    {
        $gym1 = $this->createGym(['name' => 'Pending Gym']);
        $gym2 = $this->createGym(['name' => 'Suspended Gym']);

        $user = User::factory()->create(['role' => 'member']);

        DB::table('gym_user')->insert([
            ['gym_id' => $gym1->id, 'user_id' => $user->id, 'role' => 'manager', 'status' => 'pending', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()],
            ['gym_id' => $gym2->id, 'user_id' => $user->id, 'role' => 'trainer', 'status' => 'suspended', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()],
        ]);

        // In Gym 1 (status = 'pending')
        $this->tenantContext->setTenant($gym1);
        $this->assertNull($user->currentRole());
        $this->assertFalse($user->isManager());
        $this->assertFalse($user->hasRole('manager'));

        // In Gym 2 (status = 'suspended')
        $this->tenantContext->setTenant($gym2);
        $this->assertNull($user->currentRole());
        $this->assertFalse($user->isTrainer());
        $this->assertFalse($user->hasRole('trainer'));
    }

    /**
     * 8. SUPER ADMIN SEPARATION:
     * Super Admin has platform-scoped role regardless of active gym, but cannot execute
     * tenant operations without an active audited support session.
     */
    public function test_super_admin_role_resolution_is_platform_scoped_and_separated(): void
    {
        $superAdmin = User::factory()->create([
            'email' => 'superadmin@fitforge.test',
            'role' => 'super_admin',
        ]);

        $gym = $this->createGym(['name' => 'Any Gym']);

        // Without tenant context:
        $this->tenantContext->reset();
        $this->assertEquals('super_admin', $superAdmin->currentRole());
        $this->assertTrue($superAdmin->isSuperAdmin());
        $this->assertTrue($superAdmin->hasRole('super_admin'));
        $this->assertTrue($superAdmin->hasRole('superadmin'));
        $this->assertTrue($superAdmin->hasRole('platform_super_admin'));

        // With tenant context:
        $this->tenantContext->setTenant($gym);
        $this->assertEquals('super_admin', $superAdmin->currentRole());
        $this->assertTrue($superAdmin->isSuperAdmin());

        // Ambient tenant operation without support session must be denied
        $this->actingAs($superAdmin);
        session()->forget('support_session');
        session()->forget('impersonated_gym_id');

        $packageResponse = $this->post(route('api.packages.store'), [
            'name' => 'Ambient Package',
            'price' => 99.00,
            'duration_days' => 30,
        ]);
        $packageResponse->assertStatus(403);
    }

    /**
     * 9. ROLE ALIAS COMPATIBILITY WITH SPATIE TEAMS:
     * hasRole evaluates alias expansion under Spatie team context.
     */
    public function test_role_alias_compatibility_with_has_role_and_spatie(): void
    {
        $gym = $this->createGym(['name' => 'Spatie Gym']);
        $this->tenantContext->setTenant($gym);

        // Ensure Spatie role exists for team
        setPermissionsTeamId($gym->id);
        $role = Role::firstOrCreate(['name' => 'gym_manager', 'team_id' => $gym->id, 'guard_name' => 'web']);

        $user = User::factory()->create(['role' => 'member']);
        DB::table('gym_user')->insert([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'role' => 'gym_manager',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $user->assignRole($role);

        $this->assertEquals('manager', $user->currentRole());
        $this->assertTrue($user->isManager());
        $this->assertTrue($user->hasRole('manager'));
        $this->assertTrue($user->hasRole('gym_manager'));
    }

    /**
     * 10. REFUND ASSIGNMENT REQUIRES APPROVED MANAGER OF ACTIVE GYM:
     * Owner cannot assign refund to a user who is not an approved manager of the active gym.
     */
    public function test_refund_assignment_requires_approved_manager_of_active_gym(): void
    {
        $this->seed(DatabaseSeeder::class);

        $gym1 = $this->createGym(['name' => 'Gym 1']);
        $gym2 = $this->createGym(['name' => 'Gym 2']);

        $ownerGym1 = User::factory()->create([
            'email' => 'owner1@fitforge.test',
            'role' => 'owner',
            'gym_id' => $gym1->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $gym1->id,
            'user_id' => $ownerGym1->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $managerGym1 = User::factory()->create([
            'email' => 'manager1@fitforge.test',
            'role' => 'manager',
            'gym_id' => $gym1->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $gym1->id,
            'user_id' => $managerGym1->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // User who is manager of Gym 2 ONLY
        $managerGym2 = User::factory()->create([
            'email' => 'manager2@fitforge.test',
            'role' => 'manager',
            'gym_id' => $gym2->id,
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $gym2->id,
            'user_id' => $managerGym2->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $bookingGym1 = $this->createBooking($gym1, $ownerGym1);
        $refund1 = RefundRequest::withoutTenant()->create([
            'gym_id' => $gym1->id,
            'booking_id' => $bookingGym1->id,
            'user_id' => $ownerGym1->id,
            'requested_by_user_id' => $ownerGym1->id,
            'requested_amount' => 100.00,
            'refundable_balance' => 100.00,
            'reason' => 'Test Refund',
            'status' => 'pending',
        ]);

        $this->tenantContext->setTenant($gym1);
        $this->actingAs($ownerGym1);

        // Assign to Gym 1's manager -> SUCCESS
        $responseSuccess = $this->post(route('api.refunds.assign'), [
            'refund_id' => $refund1->id,
            'assigned_to_user_id' => $managerGym1->id,
        ]);
        $responseSuccess->assertRedirect();
        $this->assertEquals($managerGym1->id, $refund1->fresh()->assigned_to_user_id);

        // Attempt to assign to Gym 2's manager -> 403 Forbidden
        $responseFail = $this->post(route('api.refunds.assign'), [
            'refund_id' => $refund1->id,
            'assigned_to_user_id' => $managerGym2->id,
        ]);
        $responseFail->assertStatus(403);
    }

    /**
     * 11. SINGLE-GYM LEGACY FALLBACK PRESERVED:
     * When there is only 1 gym in DB and no gym_user pivot seeded (legacy test fixtures),
     * scalar roles normalize correctly without breaking legacy tests.
     */
    public function test_single_gym_legacy_fallback_preserved_for_backward_compatibility(): void
    {
        $singleGym = $this->createGym(['name' => 'Single Legacy Gym']);
        $this->tenantContext->setTenant($singleGym);

        $legacyOwner = User::factory()->create(['role' => 'gym_owner']);
        $this->assertEquals('owner', $legacyOwner->currentRole());
        $this->assertTrue($legacyOwner->isOwner());

        $legacyTrainer = User::factory()->create(['role' => 'coach']);
        $this->assertEquals('trainer', $legacyTrainer->currentRole());
        $this->assertTrue($legacyTrainer->isTrainer());

        $legacyStaff = User::factory()->create(['role' => 'staff']);
        $this->assertEquals('floor_staff', $legacyStaff->currentRole());
        $this->assertTrue($legacyStaff->isFloorStaff());

        $legacyAthlete = User::factory()->create(['role' => 'athlete']);
        $this->assertEquals('member', $legacyAthlete->currentRole());
        $this->assertTrue($legacyAthlete->isMember());
    }

    /**
     * 12. SEC-1.3-01 REGRESSION: Cross-tenant Spatie permission and role cache invalidation.
     * Transitions: Gym A -> Gym B -> Gym A -> reset.
     * Assert permissions and roles are strictly invalidated and re-evaluated at each transition.
     */
    public function test_cross_tenant_spatie_permission_invalidation_across_context_switches(): void
    {
        $gymA = $this->createGym(['name' => 'Gym Alpha']);
        $gymB = $this->createGym(['name' => 'Gym Beta']);

        $user = User::factory()->create([
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
        ]);

        $permStaff = Permission::firstOrCreate(['name' => 'staff.dashboard', 'guard_name' => 'web']);
        $permFinance = Permission::firstOrCreate(['name' => 'finance.view', 'guard_name' => 'web']);

        $roleManagerA = Role::firstOrCreate(['team_id' => $gymA->id, 'name' => 'manager', 'guard_name' => 'web']);
        $roleManagerA->givePermissionTo([$permStaff, $permFinance]);

        $roleMemberB = Role::firstOrCreate(['team_id' => $gymB->id, 'name' => 'member', 'guard_name' => 'web']);

        // Assign Spatie team roles
        setPermissionsTeamId($gymA->id);
        $user->assignRole($roleManagerA);

        setPermissionsTeamId($gymB->id);
        $user->assignRole($roleMemberB);

        // Transition 1: Gym A context
        $this->tenantContext->setTenant($gymA);
        $this->actingAs($user);
        $this->assertEquals('manager', $user->currentRole());
        $this->assertTrue($user->hasRole('manager'));
        $this->assertFalse($user->hasRole('member'));
        $this->assertTrue($user->hasPermissionTo('staff.dashboard'));
        $this->assertTrue($user->hasPermissionTo('finance.view'));
        $this->assertTrue($user->can('staff.dashboard'));

        // Transition 2: Switch to Gym B context
        $this->tenantContext->setTenant($gymB);
        $this->assertEquals('member', $user->currentRole());
        $this->assertTrue($user->hasRole('member'));
        $this->assertFalse($user->hasRole('manager'));
        $this->assertFalse($user->hasPermissionTo('staff.dashboard'));
        $this->assertFalse($user->hasPermissionTo('finance.view'));
        $this->assertFalse($user->can('staff.dashboard'));

        // Transition 3: Switch back to Gym A context
        $this->tenantContext->setTenant($gymA);
        $this->assertEquals('manager', $user->currentRole());
        $this->assertTrue($user->hasRole('manager'));
        $this->assertFalse($user->hasRole('member'));
        $this->assertTrue($user->hasPermissionTo('staff.dashboard'));
        $this->assertTrue($user->hasPermissionTo('finance.view'));
        $this->assertTrue($user->can('staff.dashboard'));

        // Transition 4: Reset context to platform global
        $this->tenantContext->reset();
        $this->assertNull($user->currentRole());
        $this->assertFalse($user->isManager());
        $this->assertFalse($user->hasRole('manager'));
        $this->assertFalse($user->hasPermissionTo('staff.dashboard'));
        $this->assertFalse($user->can('staff.dashboard'));
    }

    /**
     * 13. SEC-1.3-03 REGRESSION: Banned or suspended owner rejection.
     * Users with status = 'banned' or status = 'suspended' evaluate to currentRole() === null,
     * isOwner() === false, and canAccessFinancials() === false even if they own the gym.
     */
    public function test_banned_or_suspended_owner_evaluates_to_null_and_denied_financials(): void
    {
        $bannedOwner = User::factory()->create([
            'status' => 'banned',
            'approval_status' => 'approved',
            'role' => 'owner',
        ]);

        $suspendedOwner = User::factory()->create([
            'status' => 'suspended',
            'approval_status' => 'approved',
            'role' => 'owner',
        ]);

        $pendingOwner = User::factory()->create([
            'status' => 'active',
            'approval_status' => 'pending',
            'role' => 'owner',
        ]);

        $gym1 = $this->createGym(['owner_id' => $bannedOwner->id]);
        $gym2 = $this->createGym(['owner_id' => $suspendedOwner->id]);
        $gym3 = $this->createGym(['owner_id' => $pendingOwner->id]);

        // Banned owner
        $this->tenantContext->setTenant($gym1);
        $this->assertNull($bannedOwner->currentRole());
        $this->assertFalse($bannedOwner->isOwner());
        $this->assertFalse($bannedOwner->hasRole('owner'));
        $this->assertFalse($bannedOwner->canAccessFinancials());

        // Suspended owner
        $this->tenantContext->setTenant($gym2);
        $this->assertNull($suspendedOwner->currentRole());
        $this->assertFalse($suspendedOwner->isOwner());
        $this->assertFalse($suspendedOwner->hasRole('owner'));
        $this->assertFalse($suspendedOwner->canAccessFinancials());

        // Pending approval owner
        $this->tenantContext->setTenant($gym3);
        $this->assertNull($pendingOwner->currentRole());
        $this->assertFalse($pendingOwner->isOwner());
        $this->assertFalse($pendingOwner->hasRole('owner'));
        $this->assertFalse($pendingOwner->canAccessFinancials());
    }

    /**
     * 14. SEC-1.3-02 REGRESSION: Single-gym fallback rejected in production environment.
     * When simulated in production mode, single-gym fallback does NOT resolve unassigned users.
     */
    public function test_single_gym_fallback_rejected_in_production_environment(): void
    {
        $singleGym = $this->createGym(['name' => 'Single Production Gym']);
        $this->tenantContext->setTenant($singleGym);

        $unassignedUser = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        // In testing environment, backward compatibility fallback resolves role
        $this->assertTrue(app()->environment('testing'));
        $this->assertEquals('owner', $unassignedUser->currentRole());

        // Simulate production environment
        $originalEnv = app()['env'];
        app()->detectEnvironment(fn () => 'production');

        try {
            $this->assertFalse(app()->environment('testing'));
            $this->assertTrue(app()->environment('production'));

            // In production, fallback must fail closed (null)
            $this->assertNull($unassignedUser->currentRole());
            $this->assertFalse($unassignedUser->isOwner());
            $this->assertFalse($unassignedUser->hasRole('owner'));
            // getRoleAttribute falls back safely to 'member'
            $this->assertEquals('member', $unassignedUser->role);
        } finally {
            app()->detectEnvironment(fn () => $originalEnv);
        }
    }

    /**
     * 15. SEC-1.3-04 REGRESSION: Suspended pivot with Spatie role assigned fails closed.
     * User has Spatie manager role for team, but gym_user status is suspended.
     * hasRole('manager') must return false both when TenantContext is bound and unbound.
     */
    public function test_suspended_pivot_with_spatie_role_assigned_fails_closed(): void
    {
        $gym = $this->createGym(['name' => 'Iron Facility']);

        $user = User::factory()->create([
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $gym->id,
            'role' => 'manager',
        ]);

        // Insert suspended pivot
        DB::table('gym_user')->insert([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'role' => 'manager',
            'status' => 'suspended',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Assign Spatie manager role for this gym team
        setPermissionsTeamId($gym->id);
        $roleManager = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'manager', 'guard_name' => 'web']);
        $user->assignRole($roleManager);

        // Bound TenantContext: must fail closed due to suspended pivot
        $this->tenantContext->setTenant($gym);
        $this->assertNull($user->currentRole());
        $this->assertFalse($user->isManager());
        $this->assertFalse($user->hasRole('manager'));

        // Unbound TenantContext: Fallback B must also fail closed due to suspended pivot
        $this->tenantContext->reset();
        $this->assertNull($this->tenantContext->getTenant());
        $this->assertNull($user->currentRole());
        $this->assertFalse($user->isManager());
        $this->assertFalse($user->hasRole('manager'));
    }

    /**
     * 16. SEC-1.3-03 REGRESSION: Ownership transfer revokes owner role from previous owner.
     * When gym's owner_id is updated, previous owner immediately loses owner privileges.
     */
    public function test_ownership_transfer_revokes_owner_role_from_previous_owner(): void
    {
        $userA = User::factory()->create(['status' => 'active', 'approval_status' => 'approved']);
        $userB = User::factory()->create(['status' => 'active', 'approval_status' => 'approved']);

        $gym = $this->createGym(['owner_id' => $userA->id]);
        $this->tenantContext->setTenant($gym);

        // User A is the authorized owner
        $this->assertEquals('owner', $userA->currentRole());
        $this->assertTrue($userA->isOwner());
        $this->assertTrue($userA->canAccessFinancials());

        // User B is not owner
        $this->assertNotEquals('owner', $userB->currentRole());
        $this->assertFalse($userB->isOwner());

        // Transfer ownership to User B
        $gym->update(['owner_id' => $userB->id]);
        $this->tenantContext->setTenant($gym->fresh());

        // User A no longer resolves as owner
        $this->assertFalse($userA->isOwner());
        $this->assertNotEquals('owner', $userA->currentRole());
        $this->assertFalse($userA->canAccessFinancials());

        // User B is now the authorized owner
        $this->assertEquals('owner', $userB->currentRole());
        $this->assertTrue($userB->isOwner());
        $this->assertTrue($userB->canAccessFinancials());
    }

    /**
     * 17. SEC-1.3-03 REGRESSION: Direct facility ownership without gym_user pivot is authorized.
     */
    public function test_direct_facility_owner_without_gym_user_pivot_is_authorized(): void
    {
        $owner = User::factory()->create(['status' => 'active', 'approval_status' => 'approved']);
        $gym = $this->createGym(['owner_id' => $owner->id]);

        // Verify no pivot record exists
        $this->assertFalse(DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $owner->id)->exists());

        $this->tenantContext->setTenant($gym);
        $this->assertEquals('owner', $owner->currentRole());
        $this->assertTrue($owner->isOwner());
        $this->assertTrue($owner->canAccessFinancials());
    }
}
