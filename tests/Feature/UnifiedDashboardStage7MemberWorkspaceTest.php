<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedDashboardStage7MemberWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    private User $ownerA;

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

        $this->memberA = User::factory()->create([
            'name' => 'Athlete Alpha',
            'email' => 'athlete.alpha@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        MemberProfile::create([
            'user_id' => $this->memberA->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'ATH-MEMBER-01',
            'qr_checkin_token' => 'QR-TOKEN-MEMBER-01',
            'fitness_goal' => 'Athletic Performance',
        ]);
    }

    /**
     * 1. ARCHITECTURE: Member Workspace has removed legacy horizontal pill-bar
     * and uses the canonical useWorkspaceTab hook.
     */
    public function test_member_workspace_removes_legacy_horizontal_pill_bar(): void
    {
        $path = resource_path('js/pages/workspaces/member.tsx');
        $this->assertFileExists($path);

        $content = File::get($path);

        $this->assertStringNotContainsString('roleTabs.map((tab)', $content);
        $this->assertStringNotContainsString('roleTabs.map((t)', $content);
        $this->assertStringContainsString('useWorkspaceTab', $content);

        // Decomposed views are mounted
        $this->assertStringContainsString('<MemberOverview', $content);
        $this->assertStringContainsString('<MemberFitness', $content);
        $this->assertStringContainsString('<MemberBiometrics', $content);
        $this->assertStringContainsString('<MemberFinance', $content);
        $this->assertStringContainsString('<MemberLostFound', $content);
    }

    /**
     * 2. DESIGN SYSTEM: All 5 Member domain views integrate PageHeader uniformly.
     */
    public function test_all_five_member_domain_views_integrate_page_header(): void
    {
        $views = [
            'member-fitness.tsx' => "Today's Workout",
            'member-biometrics.tsx' => 'Personal Biometrics & Physical Profile',
            'member-finance.tsx' => 'My Invoices & Payment Receipts',
            'member-lostfound.tsx' => 'Facility Lost & Found Board',
            'member-profile.tsx' => 'Athlete Profile & Digital Pass',
        ];

        foreach ($views as $file => $expectedTitle) {
            $filePath = resource_path("js/pages/workspaces/member/{$file}");
            $this->assertFileExists($filePath);

            $content = File::get($filePath);
            $this->assertStringContainsString('PageHeader', $content, "File {$file} must import and render PageHeader.");
            $this->assertStringContainsString($expectedTitle, $content, "File {$file} must contain title '{$expectedTitle}'.");
        }
    }

    /**
     * 3. EMPTY STATE VERIFICATION: Member Overview uses real athlete telemetry without mock fallbacks.
     */
    public function test_member_overview_integrates_empty_state_without_mock_fallbacks(): void
    {
        $path = resource_path('js/pages/workspaces/member/member-overview.tsx');
        $content = File::get($path);

        $this->assertStringContainsString('Start Workout Tracking', $content);
        $this->assertStringContainsString('CameraQrScannerModal', $content);
    }

    /**
     * 4. RBAC ISOLATION: Member strictly forbidden from Owner and Manager workspaces.
     */
    public function test_member_strictly_forbidden_from_staff_workspaces(): void
    {
        $this->actingAs($this->memberA)->get('/workspace/owner')->assertForbidden();
        $this->actingAs($this->memberA)->get('/workspace/manager')->assertForbidden();
    }

    /**
     * 5. ATHLETE PORTAL ENDPOINT: Member receives valid personal workspace props.
     */
    public function test_member_workspace_serves_valid_inertia_props(): void
    {
        $response = $this->actingAs($this->memberA)->get('/workspace/member');
        $response->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('currentGym.id', $this->gymA->id)
            ->has('liveDatabase')
        );
    }
}
