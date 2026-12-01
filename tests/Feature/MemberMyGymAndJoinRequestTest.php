<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class MemberMyGymAndJoinRequestTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;
    protected User $ownerA;
    protected User $ownerB;
    protected Package $packageA;
    protected Package $packageB;
    protected User $newAthlete;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym A and Owner A
        $this->ownerA = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymA = Gym::create([
            'owner_id' => $this->ownerA->id,
            'name' => 'Olympus Power Club',
            'slug' => 'olympus-club',
            'status' => 'active',
            'currency_symbol' => '₹',
            'address' => 'Olympus Tower, Bandra, Mumbai',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'phone' => '+91 9988776655',
            'email' => 'contact@olympus.test',
        ]);

        $this->ownerA->update(['gym_id' => $this->gymA->id]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->ownerA->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Olympian Quarterly',
            'package_type' => 'pro',
            'duration_days' => 90,
            'price' => 7500.00,
            'status' => 'active',
            'description' => 'Unlimited strength and conditioning access.',
        ]);

        // 2. Gym B and Owner B
        $this->ownerB = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymB = Gym::create([
            'owner_id' => $this->ownerB->id,
            'name' => 'Spartan Fitness Center',
            'slug' => 'spartan-fit',
            'status' => 'active',
            'currency_symbol' => '₹',
            'address' => 'Spartan Arena, Koramangala, Bengaluru',
            'city' => 'Bengaluru',
            'state' => 'Karnataka',
        ]);

        $this->ownerB->update(['gym_id' => $this->gymB->id]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->ownerB->id,
            'role' => 'owner',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->packageB = Package::create([
            'gym_id' => $this->gymB->id,
            'package_name' => 'Spartan Annual Gold',
            'package_type' => 'elite',
            'duration_days' => 365,
            'price' => 18000.00,
            'status' => 'active',
        ]);

        // 3. New registered athlete (no approved gym yet)
        $this->newAthlete = User::factory()->create([
            'name' => 'Vikram Seth',
            'email' => 'vikram@fitforge.test',
            'phone' => '+91 91234 56789',
            'role' => 'member',
            'status' => 'pending',
            'approval_status' => 'pending',
            'gym_id' => null,
        ]);
    }

    /**
     * Test member can view public active gym directory.
     */
    public function test_member_can_view_gym_directory(): void
    {
        $response = $this->actingAs($this->newAthlete)
            ->getJson('/api/member/gym-directory');

        $response->assertOk()
            ->assertJsonStructure([
                'success',
                'gyms' => [
                    '*' => [
                        'id',
                        'name',
                        'slug',
                        'city',
                        'packages',
                        'membership_status',
                    ],
                ],
            ]);

        $gyms = $response->json('gyms');
        $this->assertGreaterThanOrEqual(2, count($gyms));
        $this->assertContains('Olympus Power Club', array_column($gyms, 'name'));
        $this->assertContains('Spartan Fitness Center', array_column($gyms, 'name'));
    }

    /**
     * Test member can submit request to join a gym.
     */
    public function test_member_can_submit_join_request_to_gym(): void
    {
        $response = $this->actingAs($this->newAthlete)
            ->postJson("/api/member/gyms/{$this->gymA->id}/request-join", [
                'package_id' => $this->packageA->id,
                'start_date' => Carbon::now()->addDays(2)->format('Y-m-d'),
                'notes' => 'Looking to focus on strength training and compound lifts.',
            ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
            ]);

        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->newAthlete->id,
            'role' => 'member',
            'status' => 'pending',
            'package_id' => $this->packageA->id,
            'notes' => 'Looking to focus on strength training and compound lifts.',
        ]);

        $this->assertDatabaseHas('member_profiles', [
            'user_id' => $this->newAthlete->id,
            'fitness_goals' => 'Looking to focus on strength training and compound lifts.',
        ]);
    }

    /**
     * Test submitting duplicate join request while pending returns friendly error.
     */
    public function test_duplicate_pending_join_request_is_rejected(): void
    {
        // First request
        $this->actingAs($this->newAthlete)
            ->postJson("/api/member/gyms/{$this->gymA->id}/request-join", [
                'package_id' => $this->packageA->id,
            ])
            ->assertOk();

        // Second duplicate request
        $response = $this->actingAs($this->newAthlete)
            ->postJson("/api/member/gyms/{$this->gymA->id}/request-join", [
                'package_id' => $this->packageA->id,
            ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
            ]);
    }

    /**
     * Test member can cancel a pending join request.
     */
    public function test_member_can_cancel_pending_join_request(): void
    {
        // First submit
        $this->actingAs($this->newAthlete)
            ->postJson("/api/member/gyms/{$this->gymA->id}/request-join", [
                'package_id' => $this->packageA->id,
            ])
            ->assertOk();

        // Cancel
        $response = $this->actingAs($this->newAthlete)
            ->postJson("/api/member/gyms/{$this->gymA->id}/cancel-request");

        $response->assertOk()
            ->assertJson([
                'success' => true,
            ]);

        $this->assertDatabaseMissing('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->newAthlete->id,
            'status' => 'pending',
        ]);
    }

    /**
     * Test gym owner can approve member and assign plan.
     */
    public function test_gym_owner_can_approve_member_and_assign_plan(): void
    {
        // Member applies to Gym A
        $this->actingAs($this->newAthlete)
            ->postJson("/api/member/gyms/{$this->gymA->id}/request-join", [
                'package_id' => $this->packageA->id,
                'notes' => 'Ready to train!',
            ])
            ->assertOk();

        $startDate = Carbon::now()->format('Y-m-d');

        // Owner A approves member
        $response = $this->actingAs($this->ownerA)
            ->postJson("/api/members/{$this->newAthlete->id}/approve", [
                'package_id' => $this->packageA->id,
                'start_date' => $startDate,
                'payment_status' => 'full',
                'notes' => 'Identity verified and welcome pack issued.',
            ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
            ]);

        // Member's global record should be approved and active
        $this->newAthlete->refresh();
        $this->assertEquals($this->gymA->id, $this->newAthlete->gym_id);
        $this->assertEquals('active', $this->newAthlete->status);
        $this->assertEquals('approved', $this->newAthlete->approval_status);

        // gym_user pivot status must be approved
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $this->newAthlete->id,
            'status' => 'approved',
            'package_id' => $this->packageA->id,
        ]);

        // Active booking pass should be created with correct duration
        $expectedExpiry = Carbon::parse($startDate)->addDays($this->packageA->duration_days)->format('Y-m-d');
        $booking = Booking::withoutTenant()
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $this->newAthlete->id)
            ->first();

        $this->assertNotNull($booking);
        $this->assertEquals($this->packageA->id, $booking->package_id);
        $this->assertEquals('active', $booking->status);
        $this->assertEquals('full', $booking->payment_status);
        $this->assertEquals($startDate, Carbon::parse($booking->start_date)->format('Y-m-d'));
        $this->assertEquals($expectedExpiry, Carbon::parse($booking->expire_date)->format('Y-m-d'));

        // Member profile must have QR checkin token and code
        $profile = MemberProfile::withoutTenant()->where('user_id', $this->newAthlete->id)->first();
        $this->assertNotNull($profile);
        $this->assertNotNull($profile->member_code);
        $this->assertNotNull($profile->qr_checkin_token);

        // Member's My Gym endpoint returns full facility and pass telemetry
        $myGymRes = $this->actingAs($this->newAthlete)
            ->getJson('/api/member/my-gym-data');

        $myGymRes->assertOk();
        $this->assertEquals($this->gymA->id, $myGymRes->json('approved_gym.id'));
        $this->assertEquals('Olympus Power Club', $myGymRes->json('approved_gym.name'));
        $this->assertNotNull($myGymRes->json('active_membership'));
        $this->assertEquals('Olympian Quarterly', $myGymRes->json('active_membership.plan_name'));
        $this->assertGreaterThan(0, $myGymRes->json('active_membership.days_left'));
    }

    /**
     * Test unauthorized gym owner cannot approve applicant belonging to another gym.
     */
    public function test_owner_cannot_approve_applicant_for_different_facility(): void
    {
        // Athlete applied to Gym A
        $this->actingAs($this->newAthlete)
            ->postJson("/api/member/gyms/{$this->gymA->id}/request-join", [
                'package_id' => $this->packageA->id,
            ])
            ->assertOk();

        // Owner B (Gym B) attempts to approve the athlete into Gym B without application
        $response = $this->actingAs($this->ownerB)
            ->postJson("/api/members/{$this->newAthlete->id}/approve", [
                'package_id' => $this->packageB->id,
            ]);

        // Should be rejected with 403 Forbidden
        $response->assertStatus(403);
    }
}
