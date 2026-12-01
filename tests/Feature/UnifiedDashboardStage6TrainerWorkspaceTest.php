<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedDashboardStage6TrainerWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    private User $ownerA;
    private User $trainerA;
    private User $assignedMember;
    private User $unassignedMember;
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

        $this->assignedMember = User::factory()->create([
            'name' => 'Assigned Athlete',
            'email' => 'assigned@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->assignedMember->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        MemberProfile::create([
            'user_id' => $this->assignedMember->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'ATH-ASSIGNED',
            'qr_checkin_token' => 'QR-TOKEN-ASSIGNED',
            'fitness_goal' => 'Strength',
        ]);

        // Unassigned athlete
        $this->unassignedMember = User::factory()->create([
            'name' => 'Unassigned Athlete',
            'email' => 'unassigned@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->unassignedMember->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        MemberProfile::create([
            'user_id' => $this->unassignedMember->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'ATH-UNASSIGNED',
            'qr_checkin_token' => 'QR-TOKEN-UNASSIGNED',
            'fitness_goal' => 'Cardio',
        ]);

        // Create assignment between Trainer and Assigned Member
        TrainerMemberAssignment::create([
            'gym_id' => $this->gymA->id,
            'trainer_id' => $this->trainerA->id,
            'member_id' => $this->assignedMember->id,
            'assigned_by_user_id' => $this->ownerA->id,
        ]);
    }

    /**
     * 1. ARCHITECTURE: Trainer Workspace has removed legacy horizontal pill-bar
     * and uses the canonical useWorkspaceTab hook.
     */
    public function test_trainer_workspace_removes_legacy_horizontal_pill_bar(): void
    {
        $path = resource_path('js/pages/workspaces/trainer.tsx');
        $this->assertFileExists($path);

        $content = File::get($path);

        $this->assertStringNotContainsString('roleTabs.map((tab)', $content);
        $this->assertStringNotContainsString('roleTabs.map((t)', $content);
        $this->assertStringContainsString('useWorkspaceTab', $content);

        // Decomposed views are mounted
        $this->assertStringContainsString('<TrainerOverview', $content);
        $this->assertStringContainsString('<TrainerMembers', $content);
        $this->assertStringContainsString('<TrainerFitness', $content);
    }

    /**
     * 2. DESIGN SYSTEM: All 3 Trainer domain views integrate PageHeader uniformly.
     */
    public function test_all_three_trainer_domain_views_integrate_page_header(): void
    {
        $views = [
            'trainer-overview.tsx' => 'Coach & Personal Trainer Hub',
            'trainer-members.tsx' => 'Assigned Athlete Coaching Directory',
            'trainer-fitness.tsx' => 'Workout Programming & Exercise Catalog',
        ];

        foreach ($views as $file => $expectedTitle) {
            $filePath = resource_path("js/pages/workspaces/trainer/{$file}");
            $this->assertFileExists($filePath);

            $content = File::get($filePath);
            $this->assertStringContainsString('PageHeader', $content, "File {$file} must import and render PageHeader.");
            $this->assertStringContainsString($expectedTitle, $content, "File {$file} must contain title '{$expectedTitle}'.");
        }
    }

    /**
     * 3. COMPONENT INTEGRATION: Trainer Members uses ModalSheet, DataTable, SquircleButton, StatusBadge.
     */
    public function test_trainer_members_integrates_modal_sheet_and_data_table(): void
    {
        $path = resource_path('js/pages/workspaces/trainer/trainer-members.tsx');
        $content = File::get($path);

        $this->assertStringContainsString('ModalSheet', $content);
        $this->assertStringContainsString('DataTable', $content);
        $this->assertStringContainsString('SquircleButton', $content);
        $this->assertStringContainsString('StatusBadge', $content);
        $this->assertStringContainsString('Inspect Biometrics', $content);
    }

    /**
     * 4. SECURITY & ROSTER SCOPING: Trainer only sees assigned athlete, never unassigned athlete.
     */
    public function test_trainer_roster_strictly_scoped_to_assigned_athletes(): void
    {
        $response = $this->actingAs($this->trainerA)->get('/workspace/trainer');
        $response->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->where('currentGym.id', $this->gymA->id)
            ->has('liveDatabase.members', 1)
            ->where('liveDatabase.members.0.name', 'Assigned Athlete')
        );
    }

    /**
     * 5. RBAC RESTRICTION: Trainer strictly forbidden from Owner and Manager workspaces.
     */
    public function test_trainer_strictly_forbidden_from_other_workspaces(): void
    {
        $this->actingAs($this->trainerA)->get('/workspace/owner')->assertForbidden();
        $this->actingAs($this->trainerA)->get('/workspace/manager')->assertForbidden();
    }
}
