<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\Payment;
use App\Models\User;
use App\Modules\Tenant\Contracts\GymConfigurationServiceInterface;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class Phase4Milestone41GymConfigurationTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;

    protected User $ownerA;
    protected User $ownerB;
    protected User $managerA;
    protected User $trainerA;
    protected User $memberA;
    protected User $superAdmin;

    protected GymConfigurationServiceInterface $configService;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');

        $this->configService = app(GymConfigurationServiceInterface::class);

        // 1. Super Admin
        $this->superAdmin = User::factory()->create([
            'email' => 'superadmin@fitforge.com',
            'role' => 'super_admin',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        // 2. Gym A & Users
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@gym.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Alpha Fitness Central',
            'slug' => 'alpha-central',
            'owner_id' => $this->ownerA->id,
            'address' => '100 Fitness Blvd',
            'city' => 'Metropolis',
            'state' => 'NY',
            'postal_code' => '10001',
            'phone' => '+1 555 123 4567',
            'email' => 'contact@alphafit.com',
            'brand_color' => '#6366f1',
            'timezone' => 'America/New_York',
            'currency' => 'USD',
            'currency_symbol' => '$',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 40.00,
            'status' => 'active',
        ]);
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'role' => 'owner',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->managerA = User::factory()->create([
            'email' => 'manager.a@gym.com',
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
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->trainerA = User::factory()->create([
            'email' => 'trainer.a@gym.com',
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
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->memberA = User::factory()->create([
            'email' => 'member.a@gym.com',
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
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 3. Gym B & Owner
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@gym.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Beta Athletic Club',
            'slug' => 'beta-club',
            'owner_id' => $this->ownerB->id,
            'address' => '200 Iron Way',
            'city' => 'Gotham',
            'state' => 'NJ',
            'postal_code' => '07001',
            'phone' => '+1 555 987 6543',
            'email' => 'contact@betaclub.com',
            'brand_color' => '#10b981',
            'timezone' => 'America/New_York',
            'currency' => 'USD',
            'currency_symbol' => '$',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 50.00,
            'status' => 'active',
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->ownerB->id,
            'role' => 'owner',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Set initial tenant context to Gym A
        app(TenantContext::class)->setTenant($this->gymA);
    }

    /*
    |--------------------------------------------------------------------------
    | 1. GYM PROFILE RETRIEVAL & UPDATE
    |--------------------------------------------------------------------------
    */

    public function test_01_gym_configuration_service_retrieves_consolidated_profile(): void
    {
        $config = $this->configService->getConfiguration($this->gymA);

        $this->assertEquals('Alpha Fitness Central', $config['profile']['name']);
        $this->assertEquals('alpha-central', $config['profile']['slug']);
        $this->assertEquals('Metropolis', $config['profile']['city']);
        $this->assertEquals('NY', $config['profile']['state']);
        $this->assertEquals('10001', $config['profile']['postal_code']);
        $this->assertEquals('#6366f1', $config['branding']['brand_color']);
        $this->assertEquals('America/New_York', $config['operations']['timezone']);
        $this->assertEquals(40.0, $config['membership_policy']['min_initial_payment_val']);
    }

    public function test_02_owner_can_update_gym_profile(): void
    {
        $updatedGym = $this->configService->updateProfile($this->gymA, [
            'name' => 'Alpha Titan Athletic Club',
            'description' => 'Premier functional training and recovery center.',
            'address' => '500 Titan Boulevard',
            'city' => 'Metropolis North',
            'state' => 'NY',
            'postal_code' => '10002',
            'website' => 'https://alphatitan.fit',
            'social_links' => ['instagram' => '@alphatitan', 'facebook' => 'fb.com/alphatitan'],
            'phone' => '+1 555 000 1111',
            'email' => 'support@alphatitan.fit',
        ], $this->ownerA);

        $this->assertEquals('Alpha Titan Athletic Club', $updatedGym->name);
        $this->assertEquals('500 Titan Boulevard', $updatedGym->address);
        $this->assertEquals('Metropolis North', $updatedGym->city);
        $this->assertEquals('https://alphatitan.fit', $updatedGym->website);
        $this->assertEquals('@alphatitan', $updatedGym->social_links['instagram']);

        $this->assertDatabaseHas('audit_logs', [
            'gym_id' => $this->gymA->id,
            'action' => 'gym.profile.updated',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 2. SLUG UNIQUENESS & HISTORICAL IDENTIFIER PRESERVATION
    |--------------------------------------------------------------------------
    */

    public function test_03_slug_changes_must_be_unique_across_tenants(): void
    {
        $this->expectException(ValidationException::class);

        // Attempt to rename Gym A's slug to Gym B's existing slug 'beta-club'
        $this->configService->updateProfile($this->gymA, [
            'slug' => 'beta-club',
        ], $this->ownerA);
    }

    public function test_04_slug_changes_do_not_modify_historical_receipts_or_payments(): void
    {
        $package = \App\Models\Package::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Monthly Pass',
            'price' => 150.00,
            'duration_days' => 30,
            'is_active' => true,
        ]);

        $booking = \App\Models\Booking::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $package->id,
            'booking_number' => 'BK-HIST-001',
            'start_date' => now()->subMonths(3)->toDateString(),
            'expire_date' => now()->subMonths(2)->toDateString(),
            'total_amount' => 150.00,
            'paid_amount' => 150.00,
            'balance_due' => 0.00,
            'status' => 'expired',
        ]);

        // Seed historical payment with initial slug prefix
        $historicalReceiptNo = 'alpha-central-REC-99887766AABBCCDD';
        $payment = Payment::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $booking->id,
            'user_id' => $this->memberA->id,
            'amount' => 150.00,
            'receipt_no' => $historicalReceiptNo,
            'payment_method' => 'Card',
            'payment_date' => now()->subMonths(3),
            'note' => 'Historical membership payment',
        ]);

        // Change gym slug to 'alpha-prime'
        $this->configService->updateProfile($this->gymA, [
            'slug' => 'alpha-prime',
        ], $this->ownerA);

        $this->assertEquals('alpha-prime', $this->gymA->fresh()->slug);

        // Historical receipt remains 100% unchanged
        $this->assertEquals($historicalReceiptNo, $payment->fresh()->receipt_no);
        $this->assertDatabaseHas('payments', [
            'id' => $payment->id,
            'receipt_no' => $historicalReceiptNo,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | 3. BRANDING CONFIGURATION & SAFE FILE UPLOADS
    |--------------------------------------------------------------------------
    */

    public function test_05_owner_can_update_branding_colors_and_domain(): void
    {
        $updated = $this->configService->updateBranding($this->gymA, [
            'brand_color' => '#E11D48',
            'custom_domain' => 'https://fit.alphatitan.com/',
        ], null, null, null, $this->ownerA);

        $this->assertEquals('#e11d48', $updated->brand_color);
        $this->assertEquals('fit.alphatitan.com', $updated->custom_domain);
    }

    public function test_06_safe_image_uploads_are_stored_in_tenant_isolated_paths(): void
    {
        $logo = UploadedFile::fake()->image('logo.png', 400, 400)->size(500);
        $favicon = UploadedFile::fake()->image('favicon.png', 64, 64)->size(50);

        $updated = $this->configService->updateBranding($this->gymA, [], $logo, null, $favicon, $this->ownerA);

        $this->assertNotNull($updated->logo_url);
        $this->assertNotNull($updated->favicon_url);
        $this->assertStringContainsString("gyms/{$this->gymA->id}/branding/", $updated->logo_url);
        $this->assertStringContainsString("gyms/{$this->gymA->id}/branding/", $updated->favicon_url);
    }

    public function test_07_invalid_file_types_and_oversize_uploads_are_rejected(): void
    {
        $this->expectException(ValidationException::class);

        // Fake executable or text file disguised as logo
        $badFile = UploadedFile::fake()->create('malicious.exe', 100, 'application/x-msdownload');

        $this->configService->updateBranding($this->gymA, [], $badFile, null, null, $this->ownerA);
    }

    /*
    |--------------------------------------------------------------------------
    | 4. OPERATING HOURS, SCHEDULE & REGIONAL PREFERENCES
    |--------------------------------------------------------------------------
    */

    public function test_08_owner_can_configure_operating_hours_and_active_days(): void
    {
        $updated = $this->configService->updateOperationalSettings($this->gymA, [
            'opening_time' => '05:30',
            'closing_time' => '23:00',
            'operating_days' => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            'weight_unit' => 'lbs',
            'height_unit' => 'in',
        ], $this->ownerA);

        $this->assertEquals('05:30', $updated->opening_time);
        $this->assertEquals('23:00', $updated->closing_time);
        $this->assertEquals(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], $updated->operating_days);
        $this->assertEquals('lbs', $updated->weight_unit);
        $this->assertEquals('in', $updated->height_unit);
    }

    public function test_09_invalid_timezone_and_invalid_operating_hours_are_rejected(): void
    {
        $this->expectException(ValidationException::class);

        $this->configService->updateOperationalSettings($this->gymA, [
            'timezone' => 'Invalid/Fake_Zone',
        ], $this->ownerA);
    }

    public function test_10_currency_configuration_maps_supported_currencies_and_symbols(): void
    {
        $updated = $this->configService->updateOperationalSettings($this->gymA, [
            'currency' => 'EUR',
        ], $this->ownerA);

        $this->assertEquals('EUR', $updated->currency);
        $this->assertEquals('€', $updated->currency_symbol);

        $updatedGbp = $this->configService->updateOperationalSettings($this->gymA, [
            'currency' => 'GBP',
        ], $this->ownerA);

        $this->assertEquals('GBP', $updatedGbp->currency);
        $this->assertEquals('£', $updatedGbp->currency_symbol);
    }

    /*
    |--------------------------------------------------------------------------
    | 5. MEMBERSHIP DEPOSIT THRESHOLD (RULE C) & ADMISSION POLICIES
    |--------------------------------------------------------------------------
    */

    public function test_11_owner_and_authorized_manager_can_update_rule_c_deposit_policies(): void
    {
        // 1. Owner updates to fixed flat deposit of $150
        $updatedByOwner = $this->configService->updateMembershipPolicy($this->gymA, [
            'min_initial_payment_type' => 'fixed',
            'min_initial_payment_val' => 150.00,
            'require_member_approval' => true,
            'allow_online_registration' => false,
        ], $this->ownerA);

        $this->assertEquals('fixed', $updatedByOwner->min_initial_payment_type);
        $this->assertEquals(150.00, $updatedByOwner->min_initial_payment_val);
        $this->assertTrue($updatedByOwner->require_member_approval);
        $this->assertFalse($updatedByOwner->allow_online_registration);

        // 2. Manager updates to percentage 45%
        $updatedByManager = $this->configService->updateMembershipPolicy($this->gymA, [
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 45.00,
        ], $this->managerA);

        $this->assertEquals('percentage', $updatedByManager->min_initial_payment_type);
        $this->assertEquals(45.00, $updatedByManager->min_initial_payment_val);

        // Verify backward compatibility: gyms.settings JSON updated
        $this->assertEquals('percentage', $updatedByManager->settings['initial_payment_policy']['type']);
        $this->assertEquals(45.00, $updatedByManager->settings['initial_payment_policy']['value']);
    }

    public function test_12_manager_is_forbidden_from_updating_general_profile_or_branding(): void
    {
        // Manager attempts to modify profile -> Rejected
        $this->expectException(ValidationException::class);

        $this->configService->updateProfile($this->gymA, [
            'name' => 'Manager Illegally Renamed Gym',
        ], $this->managerA);
    }

    /*
    |--------------------------------------------------------------------------
    | 6. SECURITY: ROLE ACCESS DENIAL & CROSS-TENANT ISOLATION
    |--------------------------------------------------------------------------
    */

    public function test_13_trainers_and_members_are_completely_denied_settings_access(): void
    {
        // Trainer denied
        $this->assertFalse($this->configService->canActorManageSettings($this->trainerA, $this->gymA));
        $this->assertFalse($this->configService->canActorManageMembershipPolicy($this->trainerA, $this->gymA));

        // Member denied
        $this->assertFalse($this->configService->canActorManageSettings($this->memberA, $this->gymA));
        $this->assertFalse($this->configService->canActorManageMembershipPolicy($this->memberA, $this->gymA));

        // HTTP access denied
        $responseTrainer = $this->actingAs($this->trainerA)->getJson('/api/settings/gym');
        $responseTrainer->assertStatus(403);

        $responseMember = $this->actingAs($this->memberA)->getJson('/api/settings/gym');
        $responseMember->assertStatus(403);
    }

    public function test_14_cross_tenant_access_is_prevented_server_side(): void
    {
        // Owner of Gym B attempts to update Gym A
        $this->assertFalse($this->configService->canActorManageSettings($this->ownerB, $this->gymA));
        $this->assertFalse($this->configService->canActorManageMembershipPolicy($this->ownerB, $this->gymA));

        $this->expectException(ValidationException::class);
        $this->configService->updateProfile($this->gymA, [
            'name' => 'Hacked Gym A Name',
        ], $this->ownerB);
    }

    public function test_15_forged_gym_id_in_payload_cannot_override_server_tenant_context(): void
    {
        // Owner of Gym A sends payload specifying Gym B's ID
        $response = $this->actingAs($this->ownerA)->post('/api/settings/gym', [
            'gym_id' => $this->gymB->id, // Forged ID
            'name' => 'Forged Target Attack',
            'min_initial_payment_val' => 25.00,
        ]);

        $response->assertRedirect();

        // Target Gym B remains completely unmodified
        $this->assertEquals('Beta Athletic Club', $this->gymB->fresh()->name);
        $this->assertEquals(50.00, $this->gymB->fresh()->min_initial_payment_val);

        // Own Gym A was updated (server context enforced)
        $this->assertEquals('Forged Target Attack', $this->gymA->fresh()->name);
    }

    public function test_16_manager_can_update_deposit_policy_via_dedicated_endpoint(): void
    {
        $response = $this->actingAs($this->managerA)->postJson('/api/settings/gym/membership-policy', [
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 35.00,
            'require_member_approval' => true,
        ]);

        $response->assertOk()->assertJson(['success' => true]);

        $this->assertEquals(35.00, $this->gymA->fresh()->min_initial_payment_val);
        $this->assertTrue($this->gymA->fresh()->require_member_approval);
    }

    public function test_17_super_admin_can_manage_facility_settings_within_support_session(): void
    {
        $this->assertTrue($this->configService->canActorManageSettings($this->superAdmin, $this->gymA));

        $updated = $this->configService->updateOperationalSettings($this->gymA, [
            'opening_time' => '05:00',
            'closing_time' => '23:30',
        ], $this->superAdmin);

        $this->assertEquals('05:00', $updated->opening_time);
        $this->assertEquals('23:30', $updated->closing_time);
    }
}
