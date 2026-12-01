<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UnifiedDashboardStage4OwnerWorkspaceTest extends TestCase
{
    use RefreshDatabase;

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

        // 1. Gym A & Owner A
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

        // 2. Gym B & Owner B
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

        // 3. Manager for Gym A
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

        // 4. Trainer for Gym A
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

        // 5. Member for Gym A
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
            'member_code' => 'ATH-001',
            'qr_checkin_token' => 'QR-TOKEN-ATH-001',
            'fitness_goal' => 'Hypertrophy',
        ]);

        // Seed Package, Booking, and Payment for Gym A
        $packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Alpha 30-Day Pro',
            'price' => 5000.00,
            'duration_days' => 30,
            'is_active' => true,
        ]);

        $bookingA = Booking::create([
            'booking_number' => 'BKG-ALPHA-001',
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $packageA->id,
            'total_amount' => 5000.00,
            'paid_amount' => 5000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
            'start_date' => now(),
            'expire_date' => now()->addDays(30),
            'status' => 'active',
        ]);

        Payment::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $bookingA->id,
            'user_id' => $this->memberA->id,
            'receipt_no' => 'REC-STAGE4-001',
            'amount' => 5000.00,
            'payment_method' => 'UPI',
            'payment_date' => now(),
        ]);
    }

    /**
     * 1. ARCHITECTURE: Owner Workspace file has removed legacy horizontal pill-bar
     * and uses the canonical useWorkspaceTab hook.
     */
    public function test_owner_workspace_removes_legacy_horizontal_pill_bar(): void
    {
        $path = resource_path('js/pages/workspaces/owner.tsx');
        $this->assertFileExists($path);

        $content = File::get($path);

        // Must NOT render top horizontal tab button list
        $this->assertStringNotContainsString('roleTabs.map((t) =>', $content);
        $this->assertStringNotContainsString('roleTabs.map((tab)', $content);

        // Must use useWorkspaceTab hook
        $this->assertStringContainsString('useWorkspaceTab', $content);

        // Must render all 9 decomposed domain views
        $this->assertStringContainsString('<OwnerOverview', $content);
        $this->assertStringContainsString('<OwnerMembers', $content);
        $this->assertStringContainsString('<OwnerStaff', $content);
        $this->assertStringContainsString('<OwnerMemberships', $content);
        $this->assertStringContainsString('<OwnerAttendance', $content);
        $this->assertStringContainsString('<OwnerFitness', $content);
        $this->assertStringContainsString('<OwnerFinance', $content);
        $this->assertStringContainsString('<OwnerLostFound', $content);
        $this->assertStringContainsString('<OwnerSettings', $content);
    }

    /**
     * 2. DESIGN SYSTEM: All 9 decomposed Owner domain views integrate PageHeader uniformly.
     */
    public function test_all_nine_owner_domain_views_integrate_page_header(): void
    {
        $views = [
            'owner-overview.tsx' => 'Executive Control Center',
            'owner-members.tsx' => 'Member Management & Directory',
            'owner-staff.tsx' => 'Facility Staff Management',
            'owner-memberships.tsx' => 'Membership Plans & Packages',
            'owner-attendance.tsx' => 'Attendance Desk & QR Turnstile',
            'owner-fitness.tsx' => 'Coaching & Workout Programming',
            'owner-finance.tsx' => 'Financial Center & Option A Governance',
            'owner-lostfound.tsx' => 'Facility Lost & Found Vault',
            'owner-settings.tsx' => 'Facility Configuration & Settings',
        ];

        foreach ($views as $file => $expectedTitle) {
            $filePath = resource_path("js/pages/workspaces/owner/{$file}");
            $this->assertFileExists($filePath);

            $content = File::get($filePath);
            $this->assertStringContainsString('PageHeader', $content, "File {$file} must import and render PageHeader.");
            $this->assertStringContainsString($expectedTitle, $content, "File {$file} must contain title '{$expectedTitle}'.");
        }
    }

    /**
     * 3. LEVEL 2 NAVIGATION: Owner Finance view implements contextual subtabs
     * with query parameter deep-linking.
     */
    public function test_owner_finance_implements_level_2_contextual_subtabs(): void
    {
        $path = resource_path('js/pages/workspaces/owner/owner-finance.tsx');
        $this->assertFileExists($path);

        $content = File::get($path);

        // Subtabs definition
        $this->assertStringContainsString("'all'", $content);
        $this->assertStringContainsString("'ledger'", $content);
        $this->assertStringContainsString("'refunds'", $content);

        // Labels
        $this->assertStringContainsString('All Financials', $content);
        $this->assertStringContainsString('Itemized Ledger', $content);
        $this->assertStringContainsString('Refund Authorizations', $content);

        // Deep-linking URL query param manipulation
        $this->assertStringContainsString("url.searchParams.set('tab', 'finance')", $content);
        $this->assertStringContainsString("url.searchParams.set('subtab', sub)", $content);
        $this->assertStringContainsString("window.history.pushState", $content);
        $this->assertStringContainsString("fitforge:nav", $content);

        // Passes activeSubtab to FinanceTab
        $this->assertStringContainsString('activeSubtab={activeSubtab}', $content);
    }

    /**
     * 4. COMPONENT STANDARDIZATION: Finance Tab uses DataTable, SquircleButton, StatusBadge
     * and Option A Reconciled Invariant banner.
     */
    public function test_finance_tab_standardized_with_stage_2_components_and_option_a(): void
    {
        $path = resource_path('js/pages/workspaces/finance/finance-tab.tsx');
        $this->assertFileExists($path);

        $content = File::get($path);

        // Stage 2 components
        $this->assertStringContainsString('DataTable', $content);
        $this->assertStringContainsString('SquircleButton', $content);
        $this->assertStringContainsString('StatusBadge', $content);
        $this->assertStringContainsString('KpiWidget', $content);

        // Option A Reconciled Invariant
        $this->assertStringContainsString('Option A Financial Invariant Reconciled', $content);
        $this->assertStringContainsString('paid_amount + balance_due = total_amount', $content);

        // Racing red brand tokens
        $this->assertStringContainsString('text-brand-red', $content);

        // Subtab filtering logic
        $this->assertStringContainsString("activeSubtab === 'all' || activeSubtab === 'ledger'", $content);
        $this->assertStringContainsString("activeSubtab === 'all' || activeSubtab === 'refunds'", $content);
    }

    /**
     * 5. INERTIA WORKSPACE ENDPOINT: /workspace/owner serves correct props and gross financial permissions.
     */
    public function test_owner_workspace_endpoint_serves_valid_inertia_props(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/workspace/owner');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/owner')
            ->has('currentGym')
            ->has('liveDatabase')
            ->where('canViewGrossFinancials', true)
            ->where('currentGym.id', $this->gymA->id)
            ->where('currentGym.name', 'Alpha Athletic Club')
        );
    }

    /**
     * 6. TENANT ISOLATION: Owner A cannot view Owner B data.
     */
    public function test_tenant_isolation_between_gym_owners(): void
    {
        $responseA = $this->actingAs($this->ownerA)->get('/workspace/owner');
        $responseA->assertOk();
        $responseA->assertInertia(fn (Assert $page) => $page
            ->where('currentGym.id', $this->gymA->id)
            ->where('liveDatabase.counts.totalMembers', 1)
        );

        $responseB = $this->actingAs($this->ownerB)->get('/workspace/owner');
        $responseB->assertOk();
        $responseB->assertInertia(fn (Assert $page) => $page
            ->where('currentGym.id', $this->gymB->id)
            ->where('liveDatabase.counts.totalMembers', 0)
        );
    }

    /**
     * 7. RBAC ACCESS CONTROL: Manager and Trainer are strictly forbidden from /workspace/owner.
     */
    public function test_rbac_strictly_forbids_non_owners_from_owner_workspace(): void
    {
        $this->actingAs($this->managerA)->get('/workspace/owner')->assertForbidden();
        $this->actingAs($this->trainerA)->get('/workspace/owner')->assertForbidden();
        $this->actingAs($this->memberA)->get('/workspace/owner')->assertForbidden();
    }

    /**
     * 8. OPTION A GOVERNANCE: Owner possesses exclusive authority to approve refund requests.
     */
    public function test_owner_possesses_exclusive_authority_to_approve_refunds(): void
    {
        $booking = Booking::where('gym_id', $this->gymA->id)->first();

        $refund = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $booking->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->managerA->id,
            'assigned_to_user_id' => $this->managerA->id,
            'requested_amount' => 1500.00,
            'reason' => 'Relocation refund claim',
            'status' => 'pending',
        ]);

        // Manager attempting to directly approve must be rejected (403)
        $managerResp = $this->actingAs($this->managerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
            'review_note' => 'Illicit manager approval attempt',
        ]);
        $managerResp->assertForbidden();

        // Owner can successfully approve
        $ownerResp = $this->actingAs($this->ownerA)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
            'review_note' => 'Executive owner authorized full relocation refund.',
        ]);
        $ownerResp->assertRedirect();

        $refund->refresh();
        $this->assertEquals('approved', $refund->status);
    }

    /**
     * 9. HYBRID URL CONTRACT & ALL 9 VALID TABS INTEGRATION:
     * Accessing query-param deep links /workspace/owner?tab=finance&subtab=ledger loads correctly.
     */
    public function test_owner_workspace_supports_deep_linking_query_parameters(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/workspace/owner?tab=finance&subtab=ledger');
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/owner')
            ->where('canViewGrossFinancials', true)
        );

        $ownerFile = File::get(resource_path('js/pages/workspaces/owner.tsx'));
        $expectedTabs = [
            'overview',
            'members',
            'staff',
            'memberships',
            'attendance',
            'fitness',
            'finance',
            'lostfound',
            'settings',
        ];

        foreach ($expectedTabs as $tab) {
            $this->assertStringContainsString("'{$tab}'", $ownerFile, "Owner workspace must support valid tab '{$tab}'.");
        }
    }
}
