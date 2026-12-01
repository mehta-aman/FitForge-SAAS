<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\SaasPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedDashboardStage9LegacyCleanupTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $gymOwner;
    protected User $gymMember;
    protected Gym $gym;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('db:seed');

        $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first()
            ?? User::factory()->create([
                'name' => 'Super Administrator',
                'email' => 'superadmin@fitforge.com',
                'role' => 'super_admin',
                'password' => Hash::make('Password123!'),
            ]);

        $this->gymOwner = User::where('email', 'admin@gmail.com')->first();
        $this->gymMember = User::where('email', 'member@fitforge.com')->first();
        $this->gym = Gym::where('slug', 'central')->first();
    }

    /**
     * Requirement 1: Verify dead code overview-tab.tsx is completely eliminated from disk.
     */
    public function test_dead_code_overview_tab_is_deleted(): void
    {
        $path = resource_path('js/pages/workspaces/overview/overview-tab.tsx');
        $this->assertFalse(File::exists($path), 'overview-tab.tsx should have been deleted in Stage 9.');
    }

    /**
     * Requirement 2: Verify superseded monolith super-admin/gyms.tsx is completely eliminated from disk.
     */
    public function test_superseded_monolith_super_admin_gyms_is_deleted(): void
    {
        $path = resource_path('js/pages/super-admin/gyms.tsx');
        $this->assertFalse(File::exists($path), 'super-admin/gyms.tsx should have been deleted in Stage 9.');
    }

    /**
     * Requirement 3: Verify canonical GET /super-admin/gyms renders modular super-admin/gyms/index component.
     */
    public function test_canonical_route_renders_modular_gyms_index_component(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/super-admin/gyms');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/gyms/index')
            ->has('gyms')
            ->has('filters')
            ->has('saasPlans')
        );
    }

    /**
     * Requirement 4: Verify named route 'super-admin.gyms' points to canonical /super-admin/gyms.
     */
    public function test_named_route_resolves_to_canonical_gyms_url(): void
    {
        $url = route('super-admin.gyms');
        $this->assertStringEndsWith('/super-admin/gyms', $url);

        $response = $this->actingAs($this->superAdmin)->get($url);
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/gyms/index')
        );
    }

    /**
     * Requirement 5: Verify non-super-admin roles are strictly forbidden (403) from accessing /super-admin/gyms.
     */
    public function test_non_super_admin_roles_receive_403_forbidden(): void
    {
        $ownerRes = $this->actingAs($this->gymOwner)->get('/super-admin/gyms');
        $ownerRes->assertStatus(403);

        $memberRes = $this->actingAs($this->gymMember)->get('/super-admin/gyms');
        $memberRes->assertStatus(403);
    }

    /**
     * Requirement 6: Verify parallel testing mount /super-admin/data/gyms remains intact and functional.
     */
    public function test_parallel_modular_testing_mount_remains_functional(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/super-admin/data/gyms');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/gyms/index')
            ->has('gyms')
            ->has('filters')
        );
    }

    /**
     * Requirement 7: Verify master operations dashboard at /super-admin/dashboard serves stats and telemetry.
     */
    public function test_master_operations_dashboard_serves_platform_telemetry(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/super-admin/dashboard');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/dashboard')
            ->has('stats')
            ->has('pendingApplications')
            ->has('recentActivities')
        );
    }
}
