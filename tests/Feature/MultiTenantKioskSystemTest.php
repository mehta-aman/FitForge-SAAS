<?php

namespace Tests\Feature;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Kiosk;
use App\Models\KioskEvent;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\User;
use App\Modules\Member\Services\MemberService;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MultiTenantKioskSystemTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;

    protected Gym $gymB;

    protected User $ownerA;

    protected User $memberA;

    protected User $memberB;

    protected MemberProfile $profileA;

    protected MemberProfile $profileB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->artisan('db:seed');

        app(TenantContext::class)->setTenant(null);

        // 1. Setup Owner A & Gym A (Titan Strength Lab)
        $this->ownerA = User::create([
            'name' => 'Titan Owner',
            'email' => 'owner@titan-'.uniqid().'.test',
            'password' => bcrypt('password123'),
            'role' => 'owner',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Titan Strength Lab',
            'slug' => 'titan-strength-'.uniqid(),
            'owner_id' => $this->ownerA->id,
            'brand_color' => '#f01824',
            'currency_symbol' => '₹',
            'email' => 'contact@titanstrength.test',
            'phone' => '+91 98765 43210',
            'address' => '101 Iron Street, Sector 4',
            'status' => 'active',
        ]);

        $this->ownerA->update(['gym_id' => $this->gymA->id]);
        $this->ownerA->gyms()->attach($this->gymA->id);

        // 2. Setup Owner B & Gym B (Olympus Fitness Club)
        $ownerB = User::create([
            'name' => 'Olympus Owner',
            'email' => 'owner@olympus-'.uniqid().'.test',
            'password' => bcrypt('password123'),
            'role' => 'owner',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Olympus Fitness Club',
            'slug' => 'olympus-fitness-'.uniqid(),
            'owner_id' => $ownerB->id,
            'brand_color' => '#3b82f6',
            'currency_symbol' => '$',
            'email' => 'contact@olympus.test',
            'phone' => '+1 800 555 0199',
            'address' => '202 Mount Peak Blvd',
            'status' => 'active',
        ]);

        $ownerB->update(['gym_id' => $this->gymB->id]);
        $ownerB->gyms()->attach($this->gymB->id);

        // 3. Member A registered at Gym A
        $this->memberA = User::create([
            'name' => 'Athlete Alpha',
            'email' => 'alpha@titan-'.uniqid().'.test',
            'password' => bcrypt('password123'),
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);

        $this->profileA = MemberProfile::withoutTenant()->create([
            'user_id' => $this->memberA->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'FF-71001',
            'qr_checkin_token' => 'QR-TITAN-71001',
            'status' => 'active',
        ]);

        $packageA = Package::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Titan Elite Pass',
            'package_type' => 'membership',
            'price' => 5000,
            'duration_days' => 30,
            'status' => 'active',
        ]);

        Booking::withoutTenant()->create([
            'booking_number' => 'BK-'.strtoupper(uniqid()),
            'user_id' => $this->memberA->id,
            'package_id' => $packageA->id,
            'gym_id' => $this->gymA->id,
            'start_date' => now()->subDays(5),
            'expire_date' => now()->addDays(25),
            'total_amount' => 5000.00,
            'paid_amount' => 5000.00,
            'balance_due' => 0.00,
            'status' => 'active',
            'payment_status' => 'full',
        ]);

        // 4. Member B registered at Gym B
        $this->memberB = User::create([
            'name' => 'Athlete Beta',
            'email' => 'beta@olympus-'.uniqid().'.test',
            'password' => bcrypt('password123'),
            'role' => 'member',
            'gym_id' => $this->gymB->id,
        ]);

        $this->profileB = MemberProfile::withoutTenant()->create([
            'user_id' => $this->memberB->id,
            'gym_id' => $this->gymB->id,
            'member_code' => 'FF-82002',
            'qr_checkin_token' => 'QR-OLYMPUS-82002',
            'status' => 'active',
        ]);
    }

    protected function tearDown(): void
    {
        app(TenantContext::class)->setTenant(null);
        parent::tearDown();
    }

    public function test_demo_kiosk_renders_sandbox_mode_with_demo_flag(): void
    {
        $response = $this->get(route('kiosk.demo'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('kiosk')
            ->where('isDemo', true)
            ->where('gym.slug', 'demo')
            ->where('kiosk.station_code', 'KSK-DEMO-01')
            ->has('recentCheckIns')
        );
    }

    public function test_gym_dedicated_kiosk_renders_strict_gym_data_without_demo_presets(): void
    {
        $response = $this->get(route('kiosk.gym', ['gym_slug' => $this->gymA->slug]));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('kiosk')
            ->where('isDemo', false)
            ->where('gym.name', 'Titan Strength Lab')
            ->where('gym.slug', $this->gymA->slug)
            ->where('dailyStats.todayCheckIns', 0)
            ->where('dailyStats.activeOnFloor', 0)
            ->where('recentCheckIns', [])
        );

        // Verify database station auto-creation
        $this->assertDatabaseHas('kiosks', [
            'gym_id' => $this->gymA->id,
            'status' => 'active',
        ]);
    }

    public function test_authenticated_staff_accessing_kiosk_root_redirects_to_their_gym_kiosk(): void
    {
        $response = $this->actingAs($this->ownerA)->get('/kiosk');

        $response->assertRedirect(route('kiosk.gym', ['gym_slug' => $this->gymA->slug]));
    }

    public function test_cross_gym_check_in_is_strictly_forbidden_with_403_access_denied(): void
    {
        // Athlete B (registered at Olympus Gym B) attempts to scan into Titan Gym A
        $response = $this->postJson(route('api.kiosk.checkin.gym', ['gym_slug' => $this->gymA->slug]), [
            'member_code' => 'FF-82002',
            'gym_slug' => $this->gymA->slug,
            'method' => 'qr_scan',
        ]);

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'code' => 'CROSS_GYM_ACCESS_DENIED',
        ]);

        $this->assertStringContainsString('Access Restricted: You are registered at Olympus Fitness Club', $response->json('message'));
        $this->assertStringContainsString('Titan Strength Lab', $response->json('message'));

        // Verify zero attendance records created in Gym A
        $this->assertDatabaseMissing('attendances', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberB->id,
        ]);
    }

    public function test_valid_member_check_in_logs_attendance_under_correct_gym(): void
    {
        // Athlete A scans at Titan Gym A
        $response = $this->postJson(route('api.kiosk.checkin.gym', ['gym_slug' => $this->gymA->slug]), [
            'member_code' => 'FF-71001',
            'gym_slug' => $this->gymA->slug,
            'method' => 'qr_scan',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'action' => 'checked_in',
            'member' => [
                'id' => $this->memberA->id,
                'name' => 'Athlete Alpha',
                'code' => 'FF-71001',
            ],
        ]);

        // Verify attendance record in database
        $this->assertDatabaseHas('attendances', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'status' => 'active_on_floor',
        ]);

        // Anti-double-tap cooldown test: scanning again within 30s notifies already checked in
        $repeatResponse = $this->postJson(route('api.kiosk.checkin.gym', ['gym_slug' => $this->gymA->slug]), [
            'member_code' => 'FF-71001',
            'gym_slug' => $this->gymA->slug,
            'method' => 'qr_scan',
        ]);

        $repeatResponse->assertStatus(200);
        $repeatResponse->assertJson([
            'success' => true,
            'action' => 'already_checked_in',
        ]);

        // Force check-out test
        $checkoutResponse = $this->postJson(route('api.kiosk.checkin.gym', ['gym_slug' => $this->gymA->slug]), [
            'member_code' => 'FF-71001',
            'gym_slug' => $this->gymA->slug,
            'force_checkout' => true,
        ]);

        $checkoutResponse->assertStatus(200);
        $checkoutResponse->assertJson([
            'success' => true,
            'action' => 'checked_out',
        ]);

        $this->assertDatabaseHas('attendances', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'status' => 'completed',
        ]);
    }

    public function test_turnstile_stats_remain_strictly_isolated_between_gyms(): void
    {
        // 1. Create a check-in at Gym A
        Attendance::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'check_in_time' => now(),
            'status' => 'active_on_floor',
        ]);

        // 2. Gym A kiosk shows 1 check-in and 1 active on floor
        $responseA = $this->get(route('kiosk.gym', ['gym_slug' => $this->gymA->slug]));
        $responseA->assertStatus(200);
        $responseA->assertInertia(fn (Assert $page) => $page
            ->component('kiosk')
            ->where('isDemo', false)
            ->where('dailyStats.todayCheckIns', 1)
            ->where('dailyStats.activeOnFloor', 1)
            ->has('recentCheckIns', 1)
        );

        // 3. Gym B kiosk MUST show 0 check-ins and 0 active on floor (strict tenant boundary)
        $responseB = $this->get(route('kiosk.gym', ['gym_slug' => $this->gymB->slug]));
        $responseB->assertStatus(200);
        $responseB->assertInertia(fn (Assert $page) => $page
            ->component('kiosk')
            ->where('isDemo', false)
            ->where('dailyStats.todayCheckIns', 0)
            ->where('dailyStats.activeOnFloor', 0)
            ->where('recentCheckIns', [])
        );
    }

    public function test_new_member_registration_generates_unique_numeric_ff_member_codes(): void
    {
        $codes = [];
        for ($i = 0; $i < 5; $i++) {
            $u = User::create([
                'name' => "Keypad Athlete {$i}",
                'email' => "keypad-{$i}-".uniqid().'@titan.test',
                'password' => bcrypt('password123'),
                'role' => 'member',
                'gym_id' => $this->gymA->id,
            ]);

            $profile = MemberProfile::withoutTenant()->create([
                'user_id' => $u->id,
                'gym_id' => $this->gymA->id,
                'status' => 'active',
            ]);

            $this->assertMatchesRegularExpression('/^FF-\d{5}$/', $profile->member_code);
            $codes[] = $profile->member_code;
        }

        $this->assertCount(5, array_unique($codes));

        // Check in via MemberService::registerMember as well (with active tenant context)
        app(TenantContext::class)->setTenant($this->gymA);
        $memberService = app(MemberService::class);
        $registered = $memberService->registerMember($this->gymA, [
            'name' => 'Service Athlete',
            'email' => 'service-'.uniqid().'@titan.test',
            'password' => 'password123',
        ], [], $this->ownerA);

        $this->assertMatchesRegularExpression('/^FF-\d{5}$/', $registered['profile']->member_code);
    }

    public function test_kiosk_numeric_keypad_digits_check_in_and_short_partial_digits_do_not_match(): void
    {
        // Short partial digits (e.g., 710) must NOT falsely match FF-71001
        $shortResponse = $this->postJson(route('api.kiosk.checkin.gym', ['gym_slug' => $this->gymA->slug]), [
            'member_code' => '710',
            'gym_slug' => $this->gymA->slug,
            'method' => 'kiosk',
        ]);
        $shortResponse->assertStatus(404);

        // Exact 5 numeric digits on touch keypad (71001 -> matches FF-71001)
        $keypadResponse = $this->postJson(route('api.kiosk.checkin.gym', ['gym_slug' => $this->gymA->slug]), [
            'member_code' => '71001',
            'gym_slug' => $this->gymA->slug,
            'method' => 'kiosk',
        ]);

        $keypadResponse->assertStatus(200);
        $keypadResponse->assertJson([
            'success' => true,
            'action' => 'checked_in',
            'member' => [
                'id' => $this->memberA->id,
                'code' => 'FF-71001',
            ],
        ]);
    }

    public function test_inertia_manual_check_out_returns_redirect_instead_of_plain_json(): void
    {
        $attendance = Attendance::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'check_in_time' => now()->subMinutes(39),
            'status' => 'active_on_floor',
        ]);

        $response = $this->actingAs($this->ownerA)
            ->from('/workspace/owner?tab=attendance')
            ->post('/api/check-out', [
                'attendance_id' => $attendance->id,
            ], [
                'X-Inertia' => 'true',
            ]);

        $response->assertRedirect('/workspace/owner?tab=attendance');
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('attendances', [
            'id' => $attendance->id,
            'status' => 'completed',
        ]);
    }

    public function test_kiosk_display_renders_unique_gym_qr_token_and_scan_url(): void
    {
        $response = $this->get(route('kiosk.gym', ['gym_slug' => $this->gymA->slug]));
        $response->assertStatus(200);

        $this->gymA->refresh();
        $this->assertNotEmpty($this->gymA->qr_token);

        $response->assertInertia(fn (Assert $page) => $page
            ->component('kiosk')
            ->where('gym.qr_token', $this->gymA->qr_token)
            ->where('kioskScanUrl', url("/kiosk/scan/{$this->gymA->qr_token}"))
        );
    }

    public function test_member_can_open_kiosk_scan_page_and_check_in_via_gym_qr_notifying_kiosk_live_feed(): void
    {
        // Guest attempting to open scan page is redirected to login
        $guestRes = $this->get(route('kiosk.scan', ['qr_token' => $this->gymA->qr_token]));
        $guestRes->assertRedirect();

        // Authenticated Gym A member opens the QR scan page
        $scanPage = $this->actingAs($this->memberA)
            ->get(route('kiosk.scan', ['qr_token' => $this->gymA->qr_token]));
        $scanPage->assertStatus(200);
        $scanPage->assertInertia(fn (Assert $page) => $page
            ->component('kiosk-scan')
            ->where('gym.id', $this->gymA->id)
            ->where('gym.qr_token', $this->gymA->qr_token)
            ->where('member.id', $this->memberA->id)
        );

        // Baseline live cursor before scan
        $beforeLive = $this->getJson(route('api.kiosk.live', ['gym_slug' => $this->gymA->slug]));
        $beforeLive->assertStatus(200);
        $afterId = $beforeLive->json('latestEventId');

        // Member scans full URL encoded in the Gym's Kiosk QR code
        $scanRes = $this->actingAs($this->memberA)->postJson(route('api.kiosk.scan-gym-qr'), [
            'qr_token' => url("/kiosk/scan/{$this->gymA->qr_token}"),
        ]);

        $scanRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'action' => 'checked_in',
                'member' => [
                    'id' => $this->memberA->id,
                    'code' => 'FF-71001',
                ],
            ]);

        $this->assertDatabaseHas('attendances', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'method' => 'qr_scan',
            'status' => 'active_on_floor',
        ]);

        // Kiosk polling endpoint immediately receives the real-time check-in event & updated counts
        $liveRes = $this->getJson(route('api.kiosk.live', [
            'gym_slug' => $this->gymA->slug,
            'after_id' => $afterId,
        ]));

        $liveRes->assertStatus(200)
            ->assertJsonPath('dailyStats.todayCheckIns', 1)
            ->assertJsonPath('dailyStats.activeOnFloor', 1)
            ->assertJsonPath('events.0.action', 'checked_in')
            ->assertJsonPath('events.0.method', 'gym_qr_scan')
            ->assertJsonPath('events.0.member.code', 'FF-71001');
    }

    public function test_member_scanning_another_gyms_qr_is_denied_and_logged_on_kiosk_live_feed(): void
    {
        $response = $this->actingAs($this->memberB)->postJson(route('api.kiosk.scan-gym-qr'), [
            'qr_token' => $this->gymA->qr_token,
        ]);

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'code' => 'CROSS_GYM_ACCESS_DENIED',
            ]);

        $this->assertDatabaseMissing('attendances', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberB->id,
        ]);

        $liveRes = $this->getJson(route('api.kiosk.live', [
            'gym_slug' => $this->gymA->slug,
            'after_id' => 0,
        ]));

        $liveRes->assertStatus(200)
            ->assertJsonPath('events.0.action', 'error');
    }

    public function test_member_scanning_gym_qr_with_force_checkout_completes_session_and_notifies_kiosk(): void
    {
        Attendance::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'check_in_time' => now()->subMinutes(1),
            'method' => 'qr_scan',
            'status' => 'active_on_floor',
        ]);

        $response = $this->actingAs($this->memberA)->postJson(route('api.kiosk.scan-gym-qr'), [
            'qr_token' => $this->gymA->qr_token,
            'force_checkout' => true,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'action' => 'checked_out',
                'member' => [
                    'id' => $this->memberA->id,
                    'code' => 'FF-71001',
                ],
            ]);

        $this->assertDatabaseHas('attendances', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'status' => 'completed',
        ]);

        $this->assertTrue(
            KioskEvent::withoutTenant()
                ->where('gym_id', $this->gymA->id)
                ->where('action', 'checked_out')
                ->where('method', 'gym_qr_scan')
                ->exists()
        );
    }
}
