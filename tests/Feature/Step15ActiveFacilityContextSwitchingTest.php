<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Step15ActiveFacilityContextSwitchingTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;
    protected Gym $gymC;
    protected User $ownerA;
    protected User $ownerB;
    protected User $multiUser;
    protected User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Provision Gym A & Owner A
        $this->ownerA = User::factory()->create([
            'name' => 'Owner Alpha',
            'email' => 'owner.alpha@fitforge.test',
            'password' => Hash::make('Password@123'),
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Titan Gym Alpha',
            'slug' => 'titan-alpha',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
            'currency_symbol' => '₹',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 20.0,
        ]);
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 2. Provision Gym B & Owner B
        $this->ownerB = User::factory()->create([
            'name' => 'Owner Beta',
            'email' => 'owner.beta@fitforge.test',
            'password' => Hash::make('Password@123'),
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Iron Club Beta',
            'slug' => 'iron-beta',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
            'currency_symbol' => '$',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 25.0,
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->ownerB->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 3. Provision Gym C (Suspended facility)
        $this->gymC = Gym::create([
            'name' => 'Closed Facility C',
            'slug' => 'closed-c',
            'owner_id' => $this->ownerA->id,
            'status' => 'suspended',
            'currency_symbol' => '₹',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 50.0,
        ]);

        // 4. Provision Multi-Facility User (Manager in Gym A, Member in Gym B)
        $this->multiUser = User::factory()->create([
            'name' => 'Multi Facility Athlete',
            'email' => 'multi.athlete@fitforge.test',
            'password' => Hash::make('Password@123'),
            'role' => 'member',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gymA->id,
        ]);

        DB::table('gym_user')->insert([
            [
                'gym_id' => $this->gymA->id,
                'user_id' => $this->multiUser->id,
                'role' => 'manager',
                'status' => 'approved',
                'joined_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'gym_id' => $this->gymB->id,
                'user_id' => $this->multiUser->id,
                'role' => 'member',
                'status' => 'approved',
                'joined_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        // 5. Provision Super Admin
        $this->superAdmin = User::factory()->create([
            'name' => 'Super Administrator',
            'email' => 'superadmin.iam@fitforge.test',
            'password' => Hash::make('SuperAdmin@123'),
            'role' => 'super_admin',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
    }

    public function test_user_can_switch_between_authorized_active_facilities()
    {
        $response = $this->actingAs($this->multiUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'facility' => [
                'id' => $this->gymB->id,
                'name' => $this->gymB->name,
                'slug' => $this->gymB->slug,
                'role' => 'member',
            ],
        ]);

        $this->assertEquals($this->gymB->id, session('active_gym_id'));
    }

    public function test_session_id_is_regenerated_upon_facility_switch()
    {
        // Start session and capture initial session ID
        $this->actingAs($this->multiUser)->get('/dashboard');
        $originalSessionId = session()->getId();
        $this->assertNotEmpty($originalSessionId);

        // Perform facility switch
        $response = $this->actingAs($this->multiUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);

        $response->assertStatus(200);
        $newSessionId = session()->getId();

        $this->assertNotEmpty($newSessionId);
        $this->assertNotEquals(
            $originalSessionId,
            $newSessionId,
            'Session ID must rotate upon facility switch to prevent session fixation (OWASP A07:2021)'
        );
    }

    public function test_unauthenticated_user_cannot_call_facility_switch()
    {
        $response = $this->postJson('/api/facility/switch', [
            'gym_id' => $this->gymB->id,
        ]);

        $response->assertStatus(401);
    }

    public function test_user_cannot_switch_to_non_existent_gym()
    {
        $response = $this->actingAs($this->multiUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => 999999,
            ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['gym_id']);
    }

    public function test_user_cannot_switch_to_facility_without_membership()
    {
        $outsider = User::factory()->create([
            'email' => 'outsider@fitforge.test',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gymA->id,
        ]);

        // Attempt to switch to Gym B where outsider has no record in gym_user
        $response = $this->actingAs($outsider)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'Unauthorized. You do not hold an active approved membership at this facility.',
        ]);

        $this->assertNotEquals($this->gymB->id, session('active_gym_id'));
    }

    public function test_user_cannot_switch_to_facility_with_suspended_membership()
    {
        $suspendedUser = User::factory()->create([
            'email' => 'suspended@fitforge.test',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $suspendedUser->id,
            'role' => 'member',
            'status' => 'suspended',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($suspendedUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'Your membership at this facility is currently suspended.',
        ]);

        $this->assertNotEquals($this->gymB->id, session('active_gym_id'));
    }

    public function test_user_cannot_switch_to_facility_with_pending_membership()
    {
        $pendingUser = User::factory()->create([
            'email' => 'pending@fitforge.test',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $pendingUser->id,
            'role' => 'member',
            'status' => 'pending',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($pendingUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'Your membership registration at this facility is pending review.',
        ]);
    }

    public function test_user_cannot_switch_to_inactive_facility()
    {
        // Even if user is linked to Gym C, Gym C is inactive
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymC->id,
            'user_id' => $this->multiUser->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($this->multiUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymC->id,
            ]);

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'The selected facility is currently not active.',
        ]);
    }

    public function test_roles_and_permissions_immediately_change_upon_switch()
    {
        $tenantContext = app(TenantContext::class);

        // 1. Initial State: Multi-user in Gym A context
        $tenantContext->setTenant($this->gymA);
        $this->multiUser->syncSpatieTeamContext();

        $this->assertEquals('manager', $this->multiUser->currentRole());
        $this->assertTrue($this->multiUser->isManager());
        $this->assertFalse($this->multiUser->isMember());

        // 2. Perform Switch to Gym B
        $response = $this->actingAs($this->multiUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'facility' => [
                'id' => $this->gymB->id,
                'role' => 'member',
            ],
        ]);
        $this->assertEquals($this->gymB->id, session('active_gym_id'));

        // 3. Post-switch verification: Roles cleanly evaluate for Gym B
        $tenantContext->setTenant($this->gymB);
        $this->multiUser->syncSpatieTeamContext();
        $this->assertEquals('member', $this->multiUser->currentRole());
        $this->assertTrue($this->multiUser->isMember());
        $this->assertFalse($this->multiUser->isManager());

        $tenantContext->reset();
    }

    public function test_resolve_tenant_middleware_prioritizes_active_gym_in_session()
    {
        // Multi-user has gym_id = Gym A in the database
        $this->assertEquals($this->gymA->id, $this->multiUser->gym_id);

        // Switch to Gym B via API
        $this->actingAs($this->multiUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);

        $this->assertEquals($this->gymB->id, session('active_gym_id'));

        // Subsequent dashboard request must resolve Gym B as the active tenant
        $response = $this->actingAs($this->multiUser)->get('/dashboard');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->where('tenant.id', $this->gymB->id)->where('currentGym.id', $this->gymB->id));
    }

    public function test_ensure_active_membership_middleware_ejects_suspended_user()
    {
        // Switch to Gym B
        $this->actingAs($this->multiUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);
        $this->assertEquals($this->gymB->id, session('active_gym_id'));

        // Admin at Gym B suspends the multiUser's membership
        DB::table('gym_user')
            ->where('gym_id', $this->gymB->id)
            ->where('user_id', $this->multiUser->id)
            ->update(['status' => 'suspended']);

        // Next API request must be rejected with 403 and active_gym_id must be purged
        $response = $this->actingAs($this->multiUser)
            ->getJson('/api/finance/export');

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'Your membership at this facility is currently suspended.',
        ]);

        $this->assertNull(session('active_gym_id'));
    }

    public function test_super_admin_cannot_switch_facility_without_active_support_session()
    {
        $response = $this->actingAs($this->superAdmin)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymA->id,
            ]);

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'Super Admin requires an active audited support session for this facility to switch context.',
        ]);
    }

    public function test_super_admin_can_switch_facility_with_matching_support_session()
    {
        // Initiate valid audited support session
        session([
            'support_session' => [
                'super_admin_id' => $this->superAdmin->id,
                'gym_id' => $this->gymA->id,
                'gym_name' => $this->gymA->name,
                'reason' => 'Audited Ticket #1234 Maintenance',
                'expires_at' => now()->addHour()->timestamp,
            ],
        ]);

        $response = $this->actingAs($this->superAdmin)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymA->id,
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'facility' => [
                'id' => $this->gymA->id,
                'role' => 'super_admin',
            ],
        ]);
    }

    public function test_transient_facility_keys_are_purged_on_facility_switch()
    {
        session([
            'cart' => ['item_1' => 100],
            'pos_cart' => ['plan_2' => 500],
            'member_filter' => 'expired_only',
        ]);

        $response = $this->actingAs($this->multiUser)
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gymB->id,
            ]);

        $response->assertStatus(200);

        $this->assertNull(session('cart'));
        $this->assertNull(session('pos_cart'));
        $this->assertNull(session('member_filter'));
    }

    public function test_user_available_facilities_lists_owned_and_approved_gyms()
    {
        // Add suspended membership for Gym C
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymC->id,
            'user_id' => $this->multiUser->id,
            'role' => 'member',
            'status' => 'suspended',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $facilities = $this->multiUser->availableFacilities();

        $this->assertCount(2, $facilities);
        $gymIds = array_column($facilities, 'id');
        $this->assertContains($this->gymA->id, $gymIds);
        $this->assertContains($this->gymB->id, $gymIds);
        $this->assertNotContains($this->gymC->id, $gymIds, 'Suspended or inactive gyms must not be listed in available facilities');
    }
}
