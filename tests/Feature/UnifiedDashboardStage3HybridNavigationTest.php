<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedDashboardStage3HybridNavigationTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;
    private User $ownerA;
    private User $ownerB;
    private User $managerA;
    private User $trainerA;
    private User $memberA;

    private Gym $gymA;
    private Gym $gymB;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Super Admin
        $this->superAdmin = User::factory()->create([
            'name' => 'Platform Super Admin',
            'email' => 'superadmin@fitforge.com',
            'role' => 'super_admin',
            'password' => Hash::make('Password123!'),
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        // 2. Gym A & Owner A
        $this->ownerA = User::factory()->create([
            'name' => 'Owner Alpha',
            'email' => 'owner.alpha@fitforge.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Alpha Athletic Club',
            'slug' => 'alpha-athletic',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
            'email' => 'alpha@fitforge.com',
            'currency_symbol' => '₹',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 3. Gym B & Owner B
        $this->ownerB = User::factory()->create([
            'name' => 'Owner Beta',
            'email' => 'owner.beta@fitforge.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Beta Fitness Center',
            'slug' => 'beta-fitness',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
            'email' => 'beta@fitforge.com',
            'currency_symbol' => '₹',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->ownerB->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 4. Manager for Gym A
        $this->managerA = User::factory()->create([
            'name' => 'Manager Alpha',
            'email' => 'manager.alpha@fitforge.com',
            'role' => 'manager',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->managerA->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 5. Trainer for Gym A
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

        // 6. Member for Gym A
        $this->memberA = User::factory()->create([
            'name' => 'Member Alpha',
            'email' => 'member.alpha@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        MemberProfile::create([
            'user_id' => $this->memberA->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'MEM-ALPHA-01',
            'qr_checkin_token' => 'QR-TOKEN-ALPHA-01',
            'gender' => 'male',
            'emergency_contact_name' => 'Contact Alpha',
            'emergency_contact_phone' => '+91 9999900001',
            'medical_history' => 'None',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
        ]);
    }

    /**
     * Test 1: Verify TypeScript navigation configuration declarations and role segregation.
     */
    public function test_navigation_configuration_is_typed_and_properly_segregated(): void
    {
        $configPath = base_path('resources/js/config/navigation.ts');
        $this->assertFileExists($configPath);
        $content = File::get($configPath);

        // Core exports
        $this->assertStringContainsString('export function getRoleNavigationSections', $content);
        $this->assertStringContainsString('export function getMobileBottomNavItems', $content);

        // Role coverage
        $this->assertStringContainsString("case 'super_admin':", $content);
        $this->assertStringContainsString("case 'owner':", $content);
        $this->assertStringContainsString("case 'manager':", $content);
        $this->assertStringContainsString("case 'trainer':", $content);
        $this->assertStringContainsString("case 'member':", $content);

        // Member must not have fake AI Coach destination
        $this->assertStringNotContainsString('AI Coach', $content);

        // Manager must not have Cashflow Ledger / gross financial access in navigation
        $this->assertStringNotContainsString("title: 'Cashflow Ledger', href: '/workspace/manager", $content);
    }

    /**
     * Test 2: Verify useWorkspaceTab hook handles query params, hash fallbacks, and popstate.
     */
    public function test_workspace_tab_hook_supports_query_parameters_and_deep_links(): void
    {
        $hookPath = base_path('resources/js/hooks/use-workspace-tab.ts');
        $this->assertFileExists($hookPath);
        $content = File::get($hookPath);

        // Query parameter parsing & history pushState
        $this->assertStringContainsString('url.searchParams.set(', $content);
        $this->assertStringContainsString('window.history.pushState(', $content);
        $this->assertStringContainsString("window.addEventListener('popstate'", $content);
        $this->assertStringContainsString("window.addEventListener('hashchange'", $content);
        $this->assertStringContainsString("CustomEvent('fitforge:nav'", $content);
        $this->assertStringContainsString("window.dispatchEvent(", $content);
    }

    /**
     * Test 3: Verify MobileBottomNav component structure and touch target guarantees.
     */
    public function test_mobile_bottom_nav_component_structure_and_touch_target_guarantees(): void
    {
        $navPath = base_path('resources/js/components/mobile-bottom-nav.tsx');
        $this->assertFileExists($navPath);
        $content = File::get($navPath);

        // Renders only on mobile (< md)
        $this->assertStringContainsString('md:hidden', $content);
        $this->assertStringContainsString('fixed bottom-0 inset-x-0', $content);
        $this->assertStringContainsString('pb-safe', $content);

        // WCAG touch targets (min-h-[44px])
        $this->assertStringContainsString('min-h-[44px]', $content);

        // Brand red active highlight
        $this->assertStringContainsString('text-brand-red', $content);
        $this->assertStringContainsString('bg-brand-red', $content);

        // Secondary "More" drawer trigger
        $this->assertStringContainsString('More', $content);
    }

    /**
     * Test 4: Verify AppSidebar removes fake simulated persona switcher buttons and uses brand red.
     */
    public function test_app_sidebar_removes_simulated_persona_switcher_and_uses_brand_red(): void
    {
        $sidebarPath = base_path('resources/js/components/app-sidebar.tsx');
        $this->assertFileExists($sidebarPath);
        $content = File::get($sidebarPath);

        // Persona switcher eliminated
        $this->assertStringNotContainsString('Persona Switcher', $content);
        $this->assertStringNotContainsString('setSimulatedRole', $content);

        // Brand red styling
        $this->assertStringContainsString('bg-brand-red', $content);
        $this->assertStringContainsString('text-brand-red', $content);
        $this->assertStringContainsString('border-brand-red', $content);

        // Navigation query param support
        $this->assertStringContainsString("item.href.includes('tab=')", $content);
    }

    /**
     * Test 5: Verify route-based and query-parameter tab deep links on Owner workspace.
     */
    public function test_owner_workspace_query_parameter_tab_deep_links(): void
    {
        $tabs = ['overview', 'members', 'staff', 'memberships', 'attendance', 'fitness', 'finance', 'lostfound', 'settings'];

        foreach ($tabs as $tab) {
            $response = $this->actingAs($this->ownerA)->get("/workspace/owner?tab={$tab}");
            $response->assertStatus(200);
            $response->assertInertia(fn (Assert $page) => $page
                ->component('workspaces/owner')
                ->where('activeRole', 'owner')
                ->where('currentGym.name', 'Alpha Athletic Club')
            );
        }

        // Invalid tab falls back safely without HTTP error
        $fallbackResponse = $this->actingAs($this->ownerA)->get('/workspace/owner?tab=invalid_nonsense_tab');
        $fallbackResponse->assertStatus(200);
    }

    /**
     * Test 6: Verify route-based query-parameter tab deep links across Manager, Trainer, and Member.
     */
    public function test_manager_trainer_member_query_parameter_deep_links(): void
    {
        // 1. Manager with ?tab=attendance
        $managerRes = $this->actingAs($this->managerA)->get('/workspace/manager?tab=attendance');
        $managerRes->assertStatus(200);
        $managerRes->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->where('activeRole', 'manager')
            ->where('canViewGrossFinancials', false)
            ->where('liveDatabase.canViewGrossFinancials', false)
        );

        // 2. Trainer with ?tab=fitness
        $trainerRes = $this->actingAs($this->trainerA)->get('/workspace/trainer?tab=fitness');
        $trainerRes->assertStatus(200);
        $trainerRes->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->where('activeRole', 'trainer')
            ->where('canViewGrossFinancials', false)
        );

        // 3. Member with ?tab=biometrics
        $memberRes = $this->actingAs($this->memberA)->get('/workspace/member?tab=biometrics');
        $memberRes->assertStatus(200);
        $memberRes->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('activeRole', 'member')
            ->where('canViewGrossFinancials', false)
        );
    }

    /**
     * Test 7: Verify Super Admin canonical legacy route and modular testing route are preserved (Section 9).
     */
    public function test_super_admin_legacy_and_modular_routes_are_both_preserved(): void
    {
        // Canonical route GET /super-admin/gyms serves reconciled modular gyms/index
        $canonicalRes = $this->actingAs($this->superAdmin)->get('/super-admin/gyms');
        $canonicalRes->assertStatus(200);
        $canonicalRes->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/gyms/index')
            ->has('gyms')
        );

        // Modular parallel route GET /super-admin/data/gyms serves modular super-admin/gyms/index
        $modularRes = $this->actingAs($this->superAdmin)->get('/super-admin/data/gyms');
        $modularRes->assertStatus(200);
        $modularRes->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/gyms/index')
            ->has('gyms')
        );
    }

    /**
     * Test 8: Verify Super Admin console is strictly forbidden to non-super-admin roles.
     */
    public function test_super_admin_console_is_strictly_forbidden_to_non_super_admins(): void
    {
        $nonSuperAdminUsers = [
            $this->ownerA,
            $this->managerA,
            $this->trainerA,
            $this->memberA,
        ];

        foreach ($nonSuperAdminUsers as $user) {
            $response = $this->actingAs($user)->get('/super-admin/dashboard');
            $response->assertStatus(403);

            $responseGyms = $this->actingAs($user)->get('/super-admin/gyms');
            $responseGyms->assertStatus(403);
        }
    }

    /**
     * Test 9: Verify cross-facility isolation and tenant boundary enforcement.
     */
    public function test_cross_facility_isolation_is_strictly_enforced(): void
    {
        // Owner A cannot access Gym B context
        $switchRes = $this->actingAs($this->ownerA)->postJson('/api/facility/switch', [
            'gym_id' => $this->gymB->id,
        ]);
        $switchRes->assertStatus(403);

        // Member A cannot query workspace under Gym B tenant header
        $response = $this->actingAs($this->memberA)
            ->withHeaders(['X-Tenant-ID' => (string) $this->gymB->id])
            ->getJson('/workspace/member');
        $response->assertStatus(403);
    }

    /**
     * Test 10: Verify application layout shells include mobile bottom padding to prevent fixed nav overlap.
     */
    public function test_application_layout_shells_include_responsive_mobile_bottom_padding(): void
    {
        // 1. AppSidebarLayout
        $appLayout = File::get(base_path('resources/js/layouts/app/app-sidebar-layout.tsx'));
        $this->assertStringContainsString('MobileBottomNav', $appLayout);
        $this->assertStringContainsString('pb-20 md:pb-6', $appLayout);

        // 2. SuperAdminLayout
        $superLayout = File::get(base_path('resources/js/layouts/super-admin/super-admin-layout.tsx'));
        $this->assertStringContainsString('MobileBottomNav', $superLayout);
        $this->assertStringContainsString('pb-20 lg:pb-8', $superLayout);
    }
}
