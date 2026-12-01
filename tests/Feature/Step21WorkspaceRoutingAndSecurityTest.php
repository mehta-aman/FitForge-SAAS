<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Step21WorkspaceRoutingAndSecurityTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gymA;
    private Gym $gymB;

    private User $ownerA;
    private User $managerA;
    private User $trainerA;
    private User $memberA;
    private User $floorStaffA;

    private User $ownerB;
    private User $memberB;

    private User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym A Setup
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@fitforge.test',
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
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->ownerA->id, 'role' => 'owner', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->managerA = User::factory()->create([
            'email' => 'manager.a@fitforge.test',
            'name' => 'Manager Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->managerA->id, 'role' => 'manager', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->trainerA = User::factory()->create([
            'email' => 'trainer.a@fitforge.test',
            'name' => 'Trainer Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->trainerA->id, 'role' => 'trainer', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->floorStaffA = User::factory()->create([
            'email' => 'floorstaff.a@fitforge.test',
            'name' => 'Floor Staff Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'floor_staff',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->floorStaffA->id, 'role' => 'floor_staff', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->memberA = User::factory()->create([
            'email' => 'member.a@fitforge.test',
            'name' => 'Member Alpha',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->memberA->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // 2. Gym B Setup (Cross-tenant testing)
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@fitforge.test',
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
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->ownerB->id, 'role' => 'owner', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->memberB = User::factory()->create([
            'email' => 'member.b@fitforge.test',
            'name' => 'Member Beta',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => $this->gymB->id,
        ]);
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymB->id, 'user_id' => $this->memberB->id, 'role' => 'member', 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // 3. Super Admin Setup
        $this->superAdmin = User::factory()->create([
            'email' => 'admin@fitforge.test',
            'name' => 'Super Administrator',
            'role' => 'super_admin',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 1. CANONICAL DISPATCHER TESTS (GET /workspace & GET /dashboard?dispatch=1)
    |--------------------------------------------------------------------------
    */

    public function test_unauthenticated_user_accessing_workspace_dispatcher_is_redirected_to_login(): void
    {
        $response = $this->get('/workspace');
        $response->assertRedirect('/login');
    }

    public function test_super_admin_accessing_workspace_dispatcher_is_redirected_to_super_admin_dashboard(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/workspace');
        $response->assertRedirect(route('super-admin.dashboard'));
    }

    public function test_owner_accessing_workspace_dispatcher_is_redirected_to_owner_workspace(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/workspace');
        $response->assertRedirect(route('workspace.owner'));
    }

    public function test_manager_accessing_workspace_dispatcher_is_redirected_to_manager_workspace(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace');
        $response->assertRedirect(route('workspace.manager'));
    }

    public function test_trainer_accessing_workspace_dispatcher_is_redirected_to_trainer_workspace(): void
    {
        $response = $this->actingAs($this->trainerA)->get('/workspace');
        $response->assertRedirect(route('workspace.trainer'));
    }

    public function test_floor_staff_accessing_workspace_dispatcher_is_redirected_to_member_workspace(): void
    {
        $response = $this->actingAs($this->floorStaffA)->get('/workspace');
        $response->assertRedirect(route('workspace.member'));
    }

    public function test_member_accessing_workspace_dispatcher_is_redirected_to_member_workspace(): void
    {
        $response = $this->actingAs($this->memberA)->get('/workspace');
        $response->assertRedirect(route('workspace.member'));
    }

    public function test_dashboard_dispatch_query_param_redirects_to_workspace(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/dashboard?dispatch=1');
        $response->assertRedirect(route('workspace.owner'));
    }

    public function test_legacy_dashboard_route_renders_monolithic_dashboard_during_migration(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/dashboard');
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page->component('dashboard'));
    }

    /*
    |--------------------------------------------------------------------------
    | 2. OWNER WORKSPACE ACCESS & AUTHORIZATION GATES (/workspace/owner)
    |--------------------------------------------------------------------------
    */

    public function test_owner_can_access_owner_workspace(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/workspace/owner');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/owner')
            ->has('activeRole')
            ->where('activeRole', 'owner')
            ->has('currentGym')
            ->where('currentGym.id', $this->gymA->id)
            ->where('canViewGrossFinancials', true)
        );
    }

    public function test_manager_cannot_access_owner_workspace(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace/owner');
        $response->assertForbidden();
    }

    public function test_trainer_cannot_access_owner_workspace(): void
    {
        $response = $this->actingAs($this->trainerA)->get('/workspace/owner');
        $response->assertForbidden();
    }

    public function test_member_cannot_access_owner_workspace(): void
    {
        $response = $this->actingAs($this->memberA)->get('/workspace/owner');
        $response->assertForbidden();
    }

    public function test_floor_staff_cannot_access_owner_workspace(): void
    {
        $response = $this->actingAs($this->floorStaffA)->get('/workspace/owner');
        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 3. MANAGER WORKSPACE ACCESS & AUTHORIZATION GATES (/workspace/manager)
    |--------------------------------------------------------------------------
    */

    public function test_manager_can_access_manager_workspace(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace/manager');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->has('activeRole')
            ->where('activeRole', 'manager')
            ->has('currentGym')
            ->where('currentGym.id', $this->gymA->id)
            ->where('canViewGrossFinancials', false)
        );
    }

    public function test_owner_can_access_manager_workspace(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/workspace/manager');
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page->component('workspaces/manager'));
    }

    public function test_trainer_cannot_access_manager_workspace(): void
    {
        $response = $this->actingAs($this->trainerA)->get('/workspace/manager');
        $response->assertForbidden();
    }

    public function test_member_cannot_access_manager_workspace(): void
    {
        $response = $this->actingAs($this->memberA)->get('/workspace/manager');
        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 4. TRAINER WORKSPACE ACCESS & AUTHORIZATION GATES (/workspace/trainer)
    |--------------------------------------------------------------------------
    */

    public function test_trainer_can_access_trainer_workspace(): void
    {
        $response = $this->actingAs($this->trainerA)->get('/workspace/trainer');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->has('activeRole')
            ->where('activeRole', 'trainer')
            ->has('currentGym')
            ->where('currentGym.id', $this->gymA->id)
        );
    }

    public function test_owner_and_manager_can_access_trainer_workspace(): void
    {
        $ownerResp = $this->actingAs($this->ownerA)->get('/workspace/trainer');
        $ownerResp->assertOk();

        $managerResp = $this->actingAs($this->managerA)->get('/workspace/trainer');
        $managerResp->assertOk();
    }

    public function test_member_cannot_access_trainer_workspace(): void
    {
        $response = $this->actingAs($this->memberA)->get('/workspace/trainer');
        $response->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 5. MEMBER WORKSPACE ACCESS & AUTHORIZATION GATES (/workspace/member)
    |--------------------------------------------------------------------------
    */

    public function test_member_can_access_member_workspace(): void
    {
        $response = $this->actingAs($this->memberA)->get('/workspace/member');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->has('activeRole')
            ->where('activeRole', 'member')
            ->has('currentGym')
            ->where('currentGym.id', $this->gymA->id)
        );
    }

    public function test_staff_roles_can_access_member_workspace(): void
    {
        $this->actingAs($this->ownerA)->get('/workspace/member')->assertOk();
        $this->actingAs($this->managerA)->get('/workspace/member')->assertOk();
        $this->actingAs($this->trainerA)->get('/workspace/member')->assertOk();
        $this->actingAs($this->floorStaffA)->get('/workspace/member')->assertOk();
    }

    /*
    |--------------------------------------------------------------------------
    | 6. URL ALIAS COMPATIBILITY (/workspaces/*)
    |--------------------------------------------------------------------------
    */

    public function test_workspaces_url_aliases_route_correctly(): void
    {
        $this->actingAs($this->ownerA)->get('/workspaces/owner')->assertOk();
        $this->actingAs($this->managerA)->get('/workspaces/manager')->assertOk();
        $this->actingAs($this->trainerA)->get('/workspaces/trainer')->assertOk();
        $this->actingAs($this->memberA)->get('/workspaces/member')->assertOk();
    }

    public function test_unauthenticated_users_redirected_to_login_from_workspaces(): void
    {
        $this->get('/workspace/owner')->assertRedirect('/login');
        $this->get('/workspace/manager')->assertRedirect('/login');
        $this->get('/workspace/trainer')->assertRedirect('/login');
        $this->get('/workspace/member')->assertRedirect('/login');
        $this->get('/workspaces/owner')->assertRedirect('/login');
    }

    /*
    |--------------------------------------------------------------------------
    | 7. LIFECYCLE & APPROVAL SECURITY INVARIANTS
    |--------------------------------------------------------------------------
    */

    public function test_deactivated_user_cannot_access_any_workspace(): void
    {
        $this->ownerA->update(['status' => 'inactive']);
        $this->actingAs($this->ownerA)->get('/workspace/owner')->assertForbidden();

        $this->memberA->update(['status' => 'suspended']);
        $this->actingAs($this->memberA)->get('/workspace/member')->assertForbidden();
    }

    public function test_pending_platform_approval_user_cannot_access_workspace(): void
    {
        $this->managerA->update(['approval_status' => 'pending']);
        
        // Web requests are redirected to application review status
        $response = $this->actingAs($this->managerA)->get('/workspace/manager');
        $response->assertRedirect(route('application.under-review'));

        // API/JSON requests receive 403 Forbidden
        $jsonResponse = $this->actingAs($this->managerA)->getJson('/workspace/manager');
        $jsonResponse->assertForbidden();
    }

    public function test_pending_facility_membership_cannot_access_workspace(): void
    {
        DB::table('gym_user')
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $this->memberA->id)
            ->update(['status' => 'pending']);

        // Web requests are redirected to application review status
        $response = $this->actingAs($this->memberA)->get('/workspace/member');
        $response->assertRedirect(route('application.under-review'));

        // API/JSON requests receive 403 Forbidden
        $jsonResponse = $this->actingAs($this->memberA)->getJson('/workspace/member');
        $jsonResponse->assertForbidden();
    }

    public function test_inactive_facility_membership_cannot_access_workspace(): void
    {
        DB::table('gym_user')
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $this->memberA->id)
            ->update(['status' => 'inactive']);

        // Web requests redirect to profile edit
        $response = $this->actingAs($this->memberA)->get('/workspace/member');
        $response->assertRedirect(route('profile.edit'));

        // API/JSON requests receive 403 Forbidden
        $jsonResponse = $this->actingAs($this->memberA)->getJson('/workspace/member');
        $jsonResponse->assertForbidden();
    }

    /*
    |--------------------------------------------------------------------------
    | 8. CROSS-TENANT ISOLATION & SESSION BOUNDARIES
    |--------------------------------------------------------------------------
    */

    public function test_gym_b_member_cannot_access_gym_a_workspace_context(): void
    {
        // Gym B member tries to access with Gym A in TenantContext or Gym B context
        // When memberB has gym_id = gymB, resolveActiveGym resolves gymB, where memberB is a member.
        // But if memberB tries to access when session claims gymA without membership:
        $response = $this->actingAs($this->memberB)
            ->withSession(['current_gym_id' => $this->gymA->id])
            ->get('/workspace/owner');

        $response->assertForbidden();
    }

    public function test_user_without_facility_membership_is_blocked(): void
    {
        $unaffiliatedUser = User::factory()->create([
            'email' => 'loner@fitforge.test',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'member',
            'gym_id' => null,
        ]);

        $response = $this->actingAs($unaffiliatedUser)->get('/workspace/member');
        $response->assertForbidden();
    }

    public function test_super_admin_can_access_workspace_with_support_session(): void
    {
        $sessionData = [
            'gym_id' => $this->gymA->id,
            'super_admin_id' => $this->superAdmin->id,
            'expires_at' => now()->addHour()->timestamp,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->withSession([
                'support_session' => $sessionData,
                'impersonated_gym_id' => $this->gymA->id,
            ])
            ->get('/workspace/owner');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/owner')
            ->has('currentGym')
            ->where('currentGym.id', $this->gymA->id)
        );
    }

    public function test_owner_a_cannot_access_gym_b_workspace_context(): void
    {
        // Owner A tries to pass Gym B context via session tampering
        $response = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymB->id])
            ->get('/workspace/owner');

        // EnsureActiveMembership catches unauthorized tenant access and redirects to safe fallback facility dashboard
        $response->assertRedirect(route('dashboard'));

        // API/JSON request receives 403 Forbidden
        $jsonResp = $this->actingAs($this->ownerA)
            ->withSession(['active_gym_id' => $this->gymB->id])
            ->getJson('/workspace/owner');

        $jsonResp->assertForbidden();
    }

    public function test_super_admin_without_support_session_is_blocked_from_workspace(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/workspace/owner');
        $response->assertForbidden();
    }

    public function test_super_admin_can_access_manager_workspace_with_support_session(): void
    {
        $sessionData = [
            'gym_id' => $this->gymA->id,
            'super_admin_id' => $this->superAdmin->id,
            'expires_at' => now()->addHour()->timestamp,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->withSession([
                'support_session' => $sessionData,
                'impersonated_gym_id' => $this->gymA->id,
            ])
            ->get('/workspace/manager');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->has('currentGym')
            ->where('currentGym.id', $this->gymA->id)
        );
    }
}
