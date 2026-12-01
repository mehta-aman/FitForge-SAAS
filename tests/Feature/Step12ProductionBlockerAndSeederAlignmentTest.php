<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Services\TenantContext;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Step12ProductionBlockerAndSeederAlignmentTest extends TestCase
{
    use RefreshDatabase;

    protected TenantContext $tenantContext;

    protected function setUp(): void
    {
        parent::setUp();
        $this->tenantContext = app(TenantContext::class);
        $this->tenantContext->reset();
    }

    /**
     * 1. TASK A: Quick-login route is registered and functional in testing environment.
     */
    public function test_quick_login_is_registered_in_testing_environment(): void
    {
        $this->assertTrue(app()->environment('testing'));
        $this->assertTrue(Route::has('quick-login'));

        $owner = User::firstOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name' => 'Aman Mehta',
                'password' => Hash::make('Test@123'),
                'role' => 'owner',
                'status' => 'active',
            ]
        );

        $response = $this->get('/quick-login/admin');
        $response->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($owner);
    }

    /**
     * 2. TASK A: Quick-login redirects Super Admin to the Super Admin dashboard in testing environment.
     */
    public function test_quick_login_superadmin_redirects_to_superadmin_dashboard(): void
    {
        $superAdmin = User::firstOrCreate(
            ['email' => 'superadmin@fitforge.com'],
            [
                'name' => 'Platform Super Admin',
                'password' => Hash::make('Test@123'),
                'role' => 'super_admin',
                'status' => 'active',
            ]
        );

        $response = $this->get('/quick-login/superadmin');
        $response->assertRedirect('/super-admin/dashboard');
        $this->assertAuthenticatedAs($superAdmin);
    }

    /**
     * 3. TASK A: In production environment, quick-login route is not registered and returns HTTP 404.
     */
    public function test_quick_login_route_is_absent_in_production_environment(): void
    {
        $script = <<<PHP
require __DIR__ . '/vendor/autoload.php';
putenv('APP_ENV=production');
\$_SERVER['APP_ENV'] = 'production';
\$_ENV['APP_ENV'] = 'production';
\$app = require __DIR__ . '/bootstrap/app.php';
\$kernel = \$app->make(\Illuminate\Contracts\Http\Kernel::class);
\$request = \Illuminate\Http\Request::create('/quick-login/owner', 'GET');
\$response = \$kernel->handle(\$request);
echo json_encode([
    'status' => \$response->getStatusCode(),
    'has_route' => \Illuminate\Support\Facades\Route::has('quick-login'),
    'environment' => \$app->environment(),
]);
PHP;

        $output = shell_exec('php -r ' . escapeshellarg($script));
        $data = json_decode($output, true);

        $this->assertIsArray($data, "Subprocess execution failed: {$output}");
        $this->assertSame('production', $data['environment']);
        $this->assertFalse($data['has_route'], 'Route quick-login must NOT be registered in production environment.');
        $this->assertSame(404, $data['status'], 'Requesting quick-login in production must yield HTTP 404 Not Found.');
    }

    /**
     * 4. TASK A: In staging environment, quick-login route is not registered and returns HTTP 404.
     */
    public function test_quick_login_route_is_absent_in_staging_environment(): void
    {
        $script = <<<PHP
require __DIR__ . '/vendor/autoload.php';
putenv('APP_ENV=staging');
\$_SERVER['APP_ENV'] = 'staging';
\$_ENV['APP_ENV'] = 'staging';
\$app = require __DIR__ . '/bootstrap/app.php';
\$kernel = \$app->make(\Illuminate\Contracts\Http\Kernel::class);
\$request = \Illuminate\Http\Request::create('/quick-login/manager', 'GET');
\$response = \$kernel->handle(\$request);
echo json_encode([
    'status' => \$response->getStatusCode(),
    'has_route' => \Illuminate\Support\Facades\Route::has('quick-login'),
    'environment' => \$app->environment(),
]);
PHP;

        $output = shell_exec('php -r ' . escapeshellarg($script));
        $data = json_decode($output, true);

        $this->assertIsArray($data, "Subprocess execution failed: {$output}");
        $this->assertSame('staging', $data['environment']);
        $this->assertFalse($data['has_route'], 'Route quick-login must NOT be registered in staging environment.');
        $this->assertSame(404, $data['status'], 'Requesting quick-login in staging must yield HTTP 404 Not Found.');
    }

    /**
     * 5. TASK A: In custom non-local environment (sandbox), quick-login route is not registered.
     */
    public function test_quick_login_route_is_absent_in_custom_non_local_environment(): void
    {
        $script = <<<PHP
require __DIR__ . '/vendor/autoload.php';
putenv('APP_ENV=sandbox');
\$_SERVER['APP_ENV'] = 'sandbox';
\$_ENV['APP_ENV'] = 'sandbox';
\$app = require __DIR__ . '/bootstrap/app.php';
\$kernel = \$app->make(\Illuminate\Contracts\Http\Kernel::class);
\$request = \Illuminate\Http\Request::create('/quick-login/member', 'GET');
\$response = \$kernel->handle(\$request);
echo json_encode([
    'status' => \$response->getStatusCode(),
    'has_route' => \Illuminate\Support\Facades\Route::has('quick-login'),
    'environment' => \$app->environment(),
]);
PHP;

        $output = shell_exec('php -r ' . escapeshellarg($script));
        $data = json_decode($output, true);

        $this->assertIsArray($data, "Subprocess execution failed: {$output}");
        $this->assertSame('sandbox', $data['environment']);
        $this->assertFalse($data['has_route'], 'Route quick-login must NOT be registered in sandbox environment.');
        $this->assertSame(404, $data['status'], 'Requesting quick-login in sandbox must yield HTTP 404 Not Found.');
    }

    /**
     * 6. TASK A: Normal Fortify login continues to function properly.
     */
    public function test_normal_credential_login_continues_to_function(): void
    {
        $user = User::factory()->create([
            'email' => 'regular.user@example.com',
            'password' => Hash::make('SecretPass123!'),
            'role' => 'member',
            'status' => 'active',
        ]);

        $response = $this->post('/login', [
            'email' => 'regular.user@example.com',
            'password' => 'SecretPass123!',
        ]);

        $response->assertRedirect('/dashboard');
        $this->assertAuthenticatedAs($user);
    }

    /**
     * 7. TASK B: DatabaseSeeder provisions Option A manager permissions without prohibited refund powers.
     */
    public function test_database_seeder_aligns_manager_permissions_with_option_a(): void
    {
        $this->seed(DatabaseSeeder::class);

        $gym = Gym::where('slug', 'central')->firstOrFail();

        // Bind Spatie team context
        setPermissionsTeamId($gym->id);

        $roleManager = Role::where([
            'team_id' => $gym->id,
            'name' => 'gym_manager',
            'guard_name' => 'web',
        ])->firstOrFail();

        // Permitted Option A refund permissions
        $this->assertTrue(
            $roleManager->hasPermissionTo('refunds.view_assigned'),
            'Manager role MUST have refunds.view_assigned.'
        );
        $this->assertTrue(
            $roleManager->hasPermissionTo('refunds.request'),
            'Manager role MUST have refunds.request.'
        );

        // Prohibited refund permissions under Option A
        $this->assertFalse(
            $roleManager->hasPermissionTo('refunds.approve'),
            'Manager role MUST NOT possess refunds.approve under Option A.'
        );
        $this->assertFalse(
            $roleManager->hasPermissionTo('refunds.reject'),
            'Manager role MUST NOT possess refunds.reject under Option A.'
        );
        $this->assertFalse(
            $roleManager->hasPermissionTo('refunds.process'),
            'Manager role MUST NOT possess refunds.process under Option A.'
        );

        // Prohibited general financial permissions under Option A
        $this->assertFalse($roleManager->hasPermissionTo('financial.dashboard'));
        $this->assertFalse($roleManager->hasPermissionTo('financial.reports'));
        $this->assertFalse($roleManager->hasPermissionTo('financial.ledger'));
        $this->assertFalse($roleManager->hasPermissionTo('financial.receipts_general'));
        $this->assertFalse($roleManager->hasPermissionTo('view_financials'));
    }

    /**
     * 8. TASK B: DatabaseSeeder preserves all Owner permissions including refund approval and execution.
     */
    public function test_database_seeder_preserves_owner_permissions(): void
    {
        $this->seed(DatabaseSeeder::class);

        $gym = Gym::where('slug', 'central')->firstOrFail();
        setPermissionsTeamId($gym->id);

        $roleOwner = Role::where([
            'team_id' => $gym->id,
            'name' => 'gym_owner',
            'guard_name' => 'web',
        ])->firstOrFail();

        // Owner retains all refund authorizations
        $this->assertTrue($roleOwner->hasPermissionTo('refunds.approve'));
        $this->assertTrue($roleOwner->hasPermissionTo('refunds.reject'));
        $this->assertTrue($roleOwner->hasPermissionTo('refunds.process'));
        $this->assertTrue($roleOwner->hasPermissionTo('refunds.view_assigned'));
        $this->assertTrue($roleOwner->hasPermissionTo('refunds.request'));

        // Owner retains full financial ledger access
        $this->assertTrue($roleOwner->hasPermissionTo('financial.dashboard'));
        $this->assertTrue($roleOwner->hasPermissionTo('financial.reports'));
        $this->assertTrue($roleOwner->hasPermissionTo('financial.ledger'));
        $this->assertTrue($roleOwner->hasPermissionTo('financial.receipts_general'));
        $this->assertTrue($roleOwner->hasPermissionTo('view_financials'));
    }

    /**
     * 9. TASK B: Seeded users reflect Option A permission gates.
     */
    public function test_seeded_manager_and_owner_user_instances_reflect_option_a_gates(): void
    {
        $this->seed(DatabaseSeeder::class);

        $gym = Gym::where('slug', 'central')->firstOrFail();
        setPermissionsTeamId($gym->id);

        $manager = User::where('email', 'manager@fitforge.com')->firstOrFail();
        $owner = User::where('email', 'admin@gmail.com')->firstOrFail();

        // Manager user checks
        $this->assertFalse($manager->can('refunds.approve'));
        $this->assertFalse($manager->can('refunds.reject'));
        $this->assertFalse($manager->can('refunds.process'));
        $this->assertTrue($manager->can('refunds.view_assigned'));
        $this->assertTrue($manager->can('refunds.request'));

        // Owner user checks
        $this->assertTrue($owner->can('refunds.approve'));
        $this->assertTrue($owner->can('refunds.reject'));
        $this->assertTrue($owner->can('refunds.process'));
        $this->assertTrue($owner->can('refunds.view_assigned'));
        $this->assertTrue($owner->can('refunds.request'));
    }

    /**
     * 10. Runtime authorization: Manager cannot approve/reject/process refunds; Owner can.
     */
    public function test_runtime_refund_authorization_enforces_option_a_boundaries(): void
    {
        $owner = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
        ]);

        $gym = Gym::create([
            'owner_id' => $owner->id,
            'name' => 'Iron Forge Gym',
            'slug' => 'iron-forge-' . uniqid(),
            'status' => 'active',
        ]);

        $owner->update(['gym_id' => $gym->id]);
        DB::table('gym_user')->insert([
            'gym_id' => $gym->id,
            'user_id' => $owner->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => Carbon::now(),
        ]);

        $manager = User::factory()->create([
            'gym_id' => $gym->id,
            'role' => 'manager',
            'status' => 'active',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $gym->id,
            'user_id' => $manager->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => Carbon::now(),
        ]);

        $member = User::factory()->create([
            'gym_id' => $gym->id,
            'role' => 'member',
            'status' => 'active',
        ]);

        $package = Package::create([
            'gym_id' => $gym->id,
            'package_name' => 'Monthly Standard',
            'package_type' => 'standard',
            'duration_days' => 30,
            'price' => 5000.00,
            'status' => 'active',
        ]);

        $booking = Booking::create([
            'gym_id' => $gym->id,
            'user_id' => $member->id,
            'package_id' => $package->id,
            'booking_number' => 'BKG-TEST-' . uniqid(),
            'start_date' => Carbon::today()->toDateString(),
            'expire_date' => Carbon::today()->addDays(30)->toDateString(),
            'status' => 'active',
            'payment_status' => 'full',
            'total_amount' => 5000.00,
            'paid_amount' => 5000.00,
            'balance_due' => 0.00,
        ]);

        Payment::create([
            'gym_id' => $gym->id,
            'booking_id' => $booking->id,
            'user_id' => $member->id,
            'amount' => 5000.00,
            'payment_method' => 'Card',
            'receipt_no' => 'REC-TEST-' . uniqid(),
            'payment_date' => Carbon::now(),
        ]);

        $refund = RefundRequest::create([
            'gym_id' => $gym->id,
            'booking_id' => $booking->id,
            'user_id' => $member->id,
            'requested_by_user_id' => $member->id,
            'assigned_to_user_id' => $manager->id,
            'requested_amount' => 1000.00,
            'refundable_balance' => 4000.00,
            'status' => 'pending',
            'reason' => 'Relocation',
        ]);

        $this->tenantContext->setTenant($gym);

        // 1. Manager attempts to APPROVE -> Expect 403
        $respApprove = $this->actingAs($manager)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $respApprove->assertStatus(403);

        // 2. Manager attempts to REJECT -> Expect 403
        $respReject = $this->actingAs($manager)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'reject',
        ]);
        $respReject->assertStatus(403);

        // 3. Manager attempts to PROCESS -> Expect 403
        $respProcess = $this->actingAs($manager)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'process',
        ]);
        $respProcess->assertStatus(403);

        // 4. Assigned Manager submits review note -> Expect 302 success, status remains pending
        $respReview = $this->actingAs($manager)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'review',
            'review_note' => 'Verified member relocation proof. Case recommended for approval.',
        ]);
        $respReview->assertStatus(302);
        $refund->refresh();
        $this->assertSame('pending', $refund->status);
        $this->assertSame('Verified member relocation proof. Case recommended for approval.', $refund->review_note);

        // 5. Owner authorizes (approves) refund -> Expect 302 success, status becomes approved
        $respOwnerApprove = $this->actingAs($owner)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'approve',
        ]);
        $respOwnerApprove->assertStatus(302);
        $refund->refresh();
        $this->assertSame('approved', $refund->status);

        // 6. Owner executes (processes) refund -> Expect 302 success, status becomes processed
        $respOwnerProcess = $this->actingAs($owner)->post('/api/refunds/action', [
            'refund_id' => $refund->id,
            'action' => 'process',
        ]);
        $respOwnerProcess->assertStatus(302);
        $refund->refresh();
        $this->assertSame('processed', $refund->status);
        $booking->refresh();
        $this->assertEquals(4000.00, $booking->paid_amount);
        $this->assertEquals(1000.00, $booking->balance_due);
    }
}
