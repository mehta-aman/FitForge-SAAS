<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\SaasPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedDashboardStage1CriticalDefectsTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;
    private User $ownerA;
    private User $trainerA;
    private User $memberA1;
    private User $memberA2;
    private User $ownerB;
    private User $memberB;

    private Gym $gymA;
    private Gym $gymB;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Super Admin
        $this->superAdmin = User::factory()->create([
            'name' => 'Super Administrator',
            'email' => 'superadmin@fitforge.com',
            'role' => 'super_admin',
            'password' => Hash::make('Password123!'),
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        // 2. Facilities
        $this->ownerA = User::factory()->create([
            'name' => 'Owner Alpha',
            'email' => 'owner.alpha@fitforge.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Alpha Fitness Club',
            'slug' => 'alpha-fitness',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
            'email' => 'alpha@fitforge.com',
            'currency_symbol' => '₹',
        ]);

        $this->ownerB = User::factory()->create([
            'name' => 'Owner Beta',
            'email' => 'owner.beta@fitforge.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Beta Athletic Club',
            'slug' => 'beta-athletic',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
            'email' => 'beta@fitforge.com',
            'currency_symbol' => '₹',
        ]);

        // Attach owners in gym_user
        DB::table('gym_user')->insert([
            ['gym_id' => $this->gymA->id, 'user_id' => $this->ownerA->id, 'role' => 'owner', 'status' => 'approved', 'joined_at' => now()],
            ['gym_id' => $this->gymB->id, 'user_id' => $this->ownerB->id, 'role' => 'owner', 'status' => 'approved', 'joined_at' => now()],
        ]);

        // 3. Trainer for Gym A
        $this->trainerA = User::factory()->create([
            'name' => 'Trainer Alpha',
            'email' => 'trainer.alpha@fitforge.com',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA->id,
            'role' => 'trainer',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 4. Member A1 for Gym A
        $this->memberA1 = User::factory()->create([
            'name' => 'Member Alpha One',
            'email' => 'member.a1@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        MemberProfile::create([
            'user_id' => $this->memberA1->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'MEM-A101',
            'qr_checkin_token' => 'QR-TOKEN-A101',
            'gender' => 'male',
            'emergency_contact_name' => 'Alpha Contact',
            'emergency_contact_phone' => '+91 9999900001',
            'medical_history' => 'Previous knee strain; cleared for lifting.',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 5. Member A2 for Gym A
        $this->memberA2 = User::factory()->create([
            'name' => 'Member Alpha Two',
            'email' => 'member.a2@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        MemberProfile::create([
            'user_id' => $this->memberA2->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'MEM-A102',
            'qr_checkin_token' => 'QR-TOKEN-A102',
            'gender' => 'female',
            'emergency_contact_name' => 'Second Contact',
            'emergency_contact_phone' => '+91 9999900002',
            'medical_history' => 'Asthma inhaler as needed.',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 6. Member B for Gym B
        $this->memberB = User::factory()->create([
            'name' => 'Member Beta One',
            'email' => 'member.b1@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gymB->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        MemberProfile::create([
            'user_id' => $this->memberB->id,
            'gym_id' => $this->gymB->id,
            'member_code' => 'MEM-B101',
            'qr_checkin_token' => 'QR-TOKEN-B101',
            'gender' => 'male',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
        ]);
    }

    /**
     * Defect 2 Test: Super Admin security settings route is accessible by Super Admin.
     */
    public function test_super_admin_security_settings_route_accessible_by_super_admin(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/super-admin/security/settings');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/security/settings')
            ->has('settings')
        );
    }

    /**
     * Defect 2 Test: Super Admin security settings route is forbidden for non-super admins.
     */
    public function test_super_admin_security_settings_route_forbidden_for_non_super_admins(): void
    {
        // Gym Owner
        $ownerRes = $this->actingAs($this->ownerA)->get('/super-admin/security/settings');
        $ownerRes->assertStatus(403);

        // Trainer
        $trainerRes = $this->actingAs($this->trainerA)->get('/super-admin/security/settings');
        $trainerRes->assertStatus(403);

        // Member
        $memberRes = $this->actingAs($this->memberA1)->get('/super-admin/security/settings');
        $memberRes->assertStatus(403);

        // Unauthenticated Guest (EnsureSuperAdmin fail-closed guard blocks unauthenticated requests)
        $guestRes = $this->get('/super-admin/security/settings');
        $guestRes->assertStatus(403);
    }

    /**
     * Defect 1 & Stage 9 Reconciled: Canonical super-admin/gyms route serves modular super-admin/gyms/index component.
     */
    public function test_legacy_super_admin_gyms_route_preserved_and_functional(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/super-admin/gyms');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/gyms/index')
            ->has('gyms')
            ->has('filters')
        );
    }

    /**
     * Defect 1 & Stage 1 Preservation: Modular super-admin/data/gyms route serves super-admin/gyms/index component.
     */
    public function test_modular_super_admin_data_gyms_route_preserved_and_functional(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/super-admin/data/gyms');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/gyms/index')
            ->has('gyms')
            ->has('filters')
        );
    }

    /**
     * Defect 4 Test: Member biometric scoping - authenticated member only receives their personal data.
     */
    public function test_member_workspace_biometrics_are_strictly_scoped_to_authenticated_member(): void
    {
        // Create measurement for Member A1
        Measurement::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'recorded_date' => now()->toDateString(),
            'weight_kg' => 84.5,
            'height_cm' => 182.0,
            'body_fat_percentage' => 14.5,
            'chest_cm' => 102.0,
            'waist_cm' => 82.0,
            'arms_cm' => 38.0,
        ]);

        // Create measurement for Member A2
        Measurement::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'recorded_date' => now()->toDateString(),
            'weight_kg' => 68.0,
            'height_cm' => 165.0,
            'body_fat_percentage' => 22.0,
            'chest_cm' => 90.0,
            'waist_cm' => 74.0,
            'arms_cm' => 30.0,
        ]);

        $response = $this->actingAs($this->memberA1)->get('/workspace/member');

        $response->assertStatus(200);
        $response->assertInertia(function (Assert $page) {
            $page->component('workspaces/member');

            // 1. Members array contains strictly Member A1 and NOT Member A2
            $page->where('liveDatabase.members', function ($members) {
                $memberIds = collect($members)->pluck('id')->all();
                return in_array($this->memberA1->id, $memberIds) && !in_array($this->memberA2->id, $memberIds);
            });

            // 2. Measurements array contains strictly Member A1's records
            $page->where('liveDatabase.measurements', function ($measurements) {
                $userIds = collect($measurements)->pluck('userId')->unique()->all();
                return $userIds === [$this->memberA1->id];
            });

            // 3. Member nutrition engine calculated using Member A1's 84.5kg, not Member A2's 68.0kg
            $page->where('liveDatabase.memberNutrition.weightKg', fn ($w) => (float) $w === 84.5)
                 ->where('liveDatabase.memberNutrition.heightCm', fn ($h) => (float) $h === 182.0);
        });
    }

    /**
     * Defect 5 Test: Member without active pass receives null memberPass without fabricated records.
     */
    public function test_member_without_active_pass_receives_null_member_pass_without_fake_vip_pass(): void
    {
        // Member A2 has no bookings/passes created
        $response = $this->actingAs($this->memberA2)->get('/workspace/member');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('liveDatabase.memberPass', null)
        );
    }

    /**
     * Defect 6 Test: Facility without lost and found items returns empty list without fake items.
     */
    public function test_facility_without_lost_and_found_items_returns_empty_list_without_fake_items(): void
    {
        $response = $this->actingAs($this->memberA1)->get('/workspace/member');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('liveDatabase.lostAndFound', fn ($items) => count($items) === 0)
        );
    }

    /**
     * Defect 4 & Tenant Security: Cross-facility member workspace access is rejected.
     */
    public function test_cross_facility_member_workspace_access_denial(): void
    {
        // 1. Member A1 attempts to switch context to Gym B via facility context API
        $switchRes = $this->actingAs($this->memberA1)->postJson('/api/facility/switch', [
            'gym_id' => $this->gymB->id,
        ]);
        $switchRes->assertStatus(403);

        // 2. Member A1 attempting to access Member Workspace under Gym B context is rejected with 403
        $response = $this->actingAs($this->memberA1)
            ->withHeaders(['X-Tenant-ID' => (string) $this->gymB->id])
            ->getJson('/workspace/member');
        $response->assertStatus(403);
    }

    /**
     * Security Guard: Unauthenticated access to member workspace redirects to login.
     */
    public function test_unauthenticated_workspace_member_access_redirects_to_login(): void
    {
        $response = $this->get('/workspace/member');
        $response->assertRedirect(route('login'));
    }
}
