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

class UnifiedDashboardStage2DesignSystemTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;
    private User $owner;
    private User $manager;
    private User $trainer;
    private User $member;
    private Gym $gym;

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

        // 2. Owner & Gym
        $this->owner = User::factory()->create([
            'name' => 'Gym Owner',
            'email' => 'owner@fitforge.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gym = Gym::create([
            'name' => 'Titan Athletic Club',
            'slug' => 'titan-athletic',
            'owner_id' => $this->owner->id,
            'status' => 'active',
            'email' => 'titan@fitforge.com',
            'currency_symbol' => '₹',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->owner->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 3. Manager
        $this->manager = User::factory()->create([
            'name' => 'Gym Manager',
            'email' => 'manager@fitforge.com',
            'role' => 'manager',
            'gym_id' => $this->gym->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->manager->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 4. Trainer
        $this->trainer = User::factory()->create([
            'name' => 'Coach Trainer',
            'email' => 'trainer@fitforge.com',
            'role' => 'trainer',
            'gym_id' => $this->gym->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->trainer->id,
            'role' => 'trainer',
            'status' => 'approved',
            'joined_at' => now(),
        ]);

        // 5. Member
        $this->member = User::factory()->create([
            'name' => 'Athlete Member',
            'email' => 'member@fitforge.com',
            'role' => 'member',
            'gym_id' => $this->gym->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        MemberProfile::create([
            'user_id' => $this->member->id,
            'gym_id' => $this->gym->id,
            'member_code' => 'MEM-TITAN-01',
            'qr_checkin_token' => 'QR-TOKEN-TITAN-01',
            'gender' => 'male',
            'emergency_contact_name' => 'Emergency Contact',
            'emergency_contact_phone' => '+91 9876543210',
            'medical_history' => 'None',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
        ]);
    }

    /**
     * Requirement 1: Verify all 12 official FitForge digital color tokens are declared in app.css.
     */
    public function test_css_declares_all_twelve_official_fitforge_color_tokens(): void
    {
        $cssPath = resource_path('css/app.css');
        $this->assertFileExists($cssPath);
        $css = File::get($cssPath);

        // Official Named Digital Palette Tokens
        $expectedTokens = [
            '--color-carbon-black: #080808;',
            '--color-graphite: #151515;',
            '--color-elevated-charcoal: #202020;',
            '--color-steel-charcoal: #292929;',
            '--color-racing-red: #F01824;',
            '--color-deep-red: #C9101B;',
            '--color-pure-white: #F5F5F5;',
            '--color-metal-silver: #BFC0C2;',
            '--color-muted-grey: #929292;',
            '--color-light-background: #F2F2F2;',
            '--color-white-surface: #FFFFFF;',
            '--color-light-border: #E3E3E3;',
        ];

        foreach ($expectedTokens as $token) {
            $this->assertStringContainsString($token, $css, "Expected app.css to define token [{$token}]");
        }

        // Light Theme Root Tokens
        $this->assertStringContainsString('--background: #F2F2F2;', $css);
        $this->assertStringContainsString('--card: #FFFFFF;', $css);
        $this->assertStringContainsString('--primary: #F01824;', $css);
        $this->assertStringContainsString('--border: #E3E3E3;', $css);

        // Dark Theme Tokens
        $this->assertStringContainsString('--background: #080808;', $css);
        $this->assertStringContainsString('--card: #202020;', $css);
        $this->assertStringContainsString('--popover: #151515;', $css);
        $this->assertStringContainsString('--border: #292929;', $css);
        $this->assertStringContainsString('--foreground: #F5F5F5;', $css);
        $this->assertStringContainsString('--muted-foreground: #929292;', $css);
    }

    /**
     * Requirement 2: Verify all 6 responsive breakpoints are declared in static theme.
     */
    public function test_css_declares_all_six_responsive_breakpoints_in_static_theme(): void
    {
        $css = File::get(resource_path('css/app.css'));

        $expectedBreakpoints = [
            '--breakpoint-xs: 375px;',
            '--breakpoint-sm: 640px;',
            '--breakpoint-md: 768px;',
            '--breakpoint-lg: 1024px;',
            '--breakpoint-xl: 1280px;',
            '--breakpoint-2xl: 1440px;',
        ];

        foreach ($expectedBreakpoints as $breakpoint) {
            $this->assertStringContainsString($breakpoint, $css, "Expected app.css to define breakpoint [{$breakpoint}]");
        }
    }

    /**
     * Requirement 3: Verify app.blade.php sets HTML background to prevent flash of wrong theme.
     */
    public function test_app_blade_sets_theme_backgrounds_to_prevent_flash_of_wrong_theme(): void
    {
        $bladePath = resource_path('views/app.blade.php');
        $this->assertFileExists($bladePath);
        $blade = File::get($bladePath);

        // Inline CSS background prevention
        $this->assertStringContainsString('html {', $blade);
        $this->assertStringContainsString('background-color: #F2F2F2;', $blade);
        $this->assertStringContainsString('html.dark {', $blade);
        $this->assertStringContainsString('background-color: #080808;', $blade);

        // System appearance detection script
        $this->assertStringContainsString("window.matchMedia('(prefers-color-scheme: dark)')", $blade);
        $this->assertStringContainsString("document.documentElement.classList.add('dark')", $blade);
    }

    /**
     * Requirement 4: Verify all shared Stage 2 component files exist and export canonical APIs.
     */
    public function test_shared_components_files_exist_and_export_canonical_interfaces(): void
    {
        $components = [
            'resources/js/components/ui/page-header.tsx' => ['PageHeader', 'PageHeaderProps'],
            'resources/js/components/ui/squircle-button.tsx' => ['SquircleButton', 'SquircleButtonProps'],
            'resources/js/components/ui/glass-card.tsx' => ['GlassCard', 'GlassCardProps'],
            'resources/js/components/ui/kpi-widget.tsx' => ['KpiWidget', 'KpiWidgetProps'],
            'resources/js/components/ui/data-table.tsx' => ['DataTable', 'DataTableProps'],
            'resources/js/components/ui/empty-state.tsx' => ['EmptyState', 'EmptyStateProps'],
            'resources/js/components/ui/status-badge.tsx' => ['StatusBadge', 'StatusBadgeProps', 'StatusType'],
            'resources/js/components/ui/modal-sheet.tsx' => ['ModalSheet', 'ModalSheetProps'],
            'resources/js/components/ui/theme-toggle.tsx' => ['ThemeToggle', 'ThemeToggleProps'],
            'resources/js/components/ui/badge.tsx' => ['Badge', 'badgeVariants'],
        ];

        foreach ($components as $filePath => $expectedExports) {
            $fullPath = base_path($filePath);
            $this->assertFileExists($fullPath, "Component file [{$filePath}] must exist");
            $content = File::get($fullPath);

            foreach ($expectedExports as $exportName) {
                $this->assertTrue(
                    str_contains($content, "export function {$exportName}") ||
                    str_contains($content, "export interface {$exportName}") ||
                    str_contains($content, "export type {$exportName}") ||
                    str_contains($content, "export { {$exportName}") ||
                    str_contains($content, "export { Badge, badgeVariants }"),
                    "Component file [{$filePath}] must export [{$exportName}]"
                );
            }
        }
    }

    /**
     * Requirement 5: Verify SquircleButton includes brand red, focus ring, and touch target guarantees.
     */
    public function test_squircle_button_includes_brand_red_and_touch_target_guarantees(): void
    {
        $content = File::get(base_path('resources/js/components/ui/squircle-button.tsx'));

        // Brand red primary styling
        $this->assertStringContainsString('bg-brand-red', $content);
        $this->assertStringContainsString('hover:bg-brand-red-hover', $content);

        // Focus visible ring
        $this->assertStringContainsString('focus-visible:ring-brand-red/50', $content);

        // Tactile active feedback
        $this->assertStringContainsString('active:scale-[0.98]', $content);

        // WCAG mobile touch target 44px min-height for lg size
        $this->assertStringContainsString('min-h-[44px]', $content);
    }

    /**
     * Requirement 6: Verify StatusBadge covers all 15 domain status enums.
     */
    public function test_status_badge_covers_all_fifteen_domain_status_enums(): void
    {
        $content = File::get(base_path('resources/js/components/ui/status-badge.tsx'));

        $expectedStatuses = [
            'active',
            'scheduled',
            'frozen',
            'expired',
            'pending',
            'approved',
            'rejected',
            'paid',
            'unpaid',
            'partial',
            'refunded',
            'suspended',
            'cancelled',
            'inactive',
            'verified',
        ];

        foreach ($expectedStatuses as $status) {
            $this->assertStringContainsString("'{$status}'", $content, "StatusBadge must handle domain status ['{$status}']");
        }
    }

    /**
     * Requirement 7: Verify all 5 workspaces render with brand theme and preserve security boundaries.
     */
    public function test_workspaces_render_with_brand_theme_and_preserves_tenant_isolation(): void
    {
        // 1. Super Admin Console
        $response = $this->actingAs($this->superAdmin)->get('/super-admin/dashboard');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('super-admin/dashboard')
            ->has('stats')
        );

        // 2. Owner Workspace
        $response = $this->actingAs($this->owner)->get('/workspace/owner');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/owner')
            ->where('activeRole', 'owner')
            ->where('currentGym.name', 'Titan Athletic Club')
            ->has('liveDatabase')
        );

        // 3. Manager Workspace (Option A Shield Active: canViewGrossFinancials = false)
        $response = $this->actingAs($this->manager)->get('/workspace/manager');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/manager')
            ->where('activeRole', 'manager')
            ->where('canViewGrossFinancials', false)
            ->where('liveDatabase.canViewGrossFinancials', false)
        );

        // 4. Trainer Workspace
        $response = $this->actingAs($this->trainer)->get('/workspace/trainer');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/trainer')
            ->where('activeRole', 'trainer')
            ->where('canViewGrossFinancials', false)
            ->has('liveDatabase')
        );

        // 5. Member Workspace
        $response = $this->actingAs($this->member)->get('/workspace/member');
        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('activeRole', 'member')
            ->where('canViewGrossFinancials', false)
            ->has('liveDatabase')
        );
    }

    /**
     * Requirement 8: Audit logo assets and verify that production vector logos are identified as missing.
     */
    public function test_logo_asset_audit_verifies_production_vector_logos_are_missing(): void
    {
        // Production brand exploration logos (Angular F monogram, athletic italic wordmark, dumbbell emblems)
        // are not yet present in repository assets. This test confirms the audit finding so future ingestion is tracked.
        $publicDir = public_path();
        
        $brandVectorAssets = [
            'fitforge-monogram.svg',
            'fitforge-wordmark.svg',
            'fitforge-logo.svg',
            'fitforge-dumbbell-emblem.svg',
        ];

        $missingCount = 0;
        foreach ($brandVectorAssets as $asset) {
            if (!File::exists($publicDir . '/' . $asset)) {
                $missingCount++;
            }
        }

        // All 4 production vector assets are currently missing from public/ and documented in Stage 2 report
        $this->assertSame(count($brandVectorAssets), $missingCount, 'Production vector assets are confirmed missing and require client asset ingestion.');
    }
}
