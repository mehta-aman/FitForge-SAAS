<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\RefundRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedDashboardStage5ManagerWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    private User $ownerA;
    private User $managerA;
    private User $trainerA;
    private User $memberA;
    private Gym $gymA;

    protected function setUp(): void
    {
        parent::setUp();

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

        $this->trainerA = User::factory()->create([
            'name' => 'Trainer Alpha',
            'email' => 'trainer.alpha@fitforge.com',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->memberA = User::factory()->create([
            'name' => 'Athlete Alpha',
            'email' => 'athlete.alpha@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        MemberProfile::create([
            'user_id' => $this->memberA->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'ATH-MGR-01',
            'qr_checkin_token' => 'QR-TOKEN-MGR-01',
            'fitness_goal' => 'Endurance',
        ]);
    }

    /**
     * 1. ARCHITECTURE: Manager Workspace file has removed legacy horizontal pill-bar
     * and uses the canonical useWorkspaceTab hook.
     */
    public function test_manager_workspace_removes_legacy_horizontal_pill_bar(): void
    {
        $path = resource_path('js/pages/workspaces/manager.tsx');
        $this->assertFileExists($path);

        $content = File::get($path);

        $this->assertStringNotContainsString('roleTabs.map((tab)', $content);
        $this->assertStringNotContainsString('roleTabs.map((t)', $content);
        $this->assertStringContainsString('useWorkspaceTab', $content);

        // All decomposed views are mounted
        $this->assertStringContainsString('<ManagerOverview', $content);
        $this->assertStringContainsString('<ManagerMembers', $content);
        $this->assertStringContainsString('<ManagerStaff', $content);
        $this->assertStringContainsString('<ManagerMemberships', $content);
        $this->assertStringContainsString('<ManagerAttendance', $content);
        $this->assertStringContainsString('<ManagerFinance', $content);
        $this->assertStringContainsString('<ManagerLostFound', $content);
        $this->assertStringContainsString('<ManagerSettings', $content);
    }

    /**
     * 2. DESIGN SYSTEM: All 8 decomposed Manager domain views integrate PageHeader uniformly.
     */
    public function test_all_eight_manager_domain_views_integrate_page_header(): void
    {
        $views = [
            'manager-overview.tsx' => 'Front Desk & Operations Console',
            'manager-members.tsx' => 'Front Desk Member Directory',
            'manager-staff.tsx' => 'Facility Staff Directory',
            'manager-memberships.tsx' => 'Membership Plans & Packages',
            'manager-attendance.tsx' => 'Attendance Hub & Turnstile Desk',
            'manager-finance.tsx' => 'Assigned Refund Claims & Verification',
            'manager-lostfound.tsx' => 'Front Desk Lost & Found Vault',
            'manager-settings.tsx' => 'Front Desk Deposit Policies',
        ];

        foreach ($views as $file => $expectedTitle) {
            $filePath = resource_path("js/pages/workspaces/manager/{$file}");
            $this->assertFileExists($filePath);

            $content = File::get($filePath);
            $this->assertStringContainsString('PageHeader', $content, "File {$file} must import and render PageHeader.");
            $this->assertStringContainsString($expectedTitle, $content, "File {$file} must contain title '{$expectedTitle}'.");
        }
    }

    /**
     * 3. OPTION A SECURITY SHIELD: Manager receives canViewGrossFinancials = false
     * and gross totals are zeroed out.
     */
    public function test_manager_workspace_strictly_enforces_option_a_security_shield(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace/manager');
        $response->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->where('canViewGrossFinancials', false)
            ->where('currentGym.id', $this->gymA->id)
            ->where('liveDatabase.counts.revenueMTD', '₹0.00')
            ->where('liveDatabase.counts.outstandingDues', '₹0.00')
        );
    }

    /**
     * 4. RBAC ISOLATION: Manager cannot access Owner Workspace.
     */
    public function test_manager_cannot_access_owner_workspace(): void
    {
        $this->actingAs($this->managerA)->get('/workspace/owner')->assertForbidden();
    }

    /**
     * 5. HYBRID URL CONTRACT: Query-param deep-linking works cleanly.
     */
    public function test_manager_workspace_supports_deep_linking_query_parameters(): void
    {
        $response = $this->actingAs($this->managerA)->get('/workspace/manager?tab=attendance');
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->where('canViewGrossFinancials', false)
        );
    }
}
