<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Modules\Member\Contracts\MemberServiceInterface;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Phase4Milestone42MemberManagementTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;

    protected User $ownerA;
    protected User $ownerB;
    protected User $managerA;
    protected User $trainerA1;
    protected User $trainerA2;
    protected User $trainerB;
    protected User $memberA1;
    protected User $memberA2;
    protected User $memberB;

    protected Package $packageA;
    protected Package $packageB;

    protected MemberServiceInterface $memberService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->memberService = app(MemberServiceInterface::class);

        // 1. Gym A & Owner A
        $this->ownerA = User::factory()->create([
            'email' => 'owner.a@gym.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Apex Athletics Central',
            'slug' => 'apex-athletics',
            'owner_id' => $this->ownerA->id,
            'address' => '100 Fitness Way',
            'city' => 'Metropolis',
            'state' => 'NY',
            'postal_code' => '10001',
            'phone' => '+1 555 111 2222',
            'email' => 'contact@apexfit.com',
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

        // Manager A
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

        // Trainer A1 & A2
        $this->trainerA1 = User::factory()->create([
            'name' => 'Coach Marcus',
            'email' => 'trainer1.a@gym.com',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA1->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->trainerA2 = User::factory()->create([
            'name' => 'Coach Elena',
            'email' => 'trainer2.a@gym.com',
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->trainerA2->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Member A1 & A2
        $this->memberA1 = User::factory()->create([
            'name' => 'John Doe',
            'email' => 'john.doe@example.com',
            'phone' => '+1 555 987 0001',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        MemberProfile::create([
            'user_id' => $this->memberA1->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'FF-0001',
            'qr_checkin_token' => \Illuminate\Support\Str::random(32),
            'gender' => 'male',
            'height' => '180 cm',
            'weight' => '82 kg',
            'fitness_goals' => 'Strength & Muscle Hypertrophy',
            'date_of_birth' => '1995-05-15',
        ]);

        $this->memberA2 = User::factory()->create([
            'name' => 'Jane Smith',
            'email' => 'jane.smith@example.com',
            'phone' => '+1 555 987 0002',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'pending',
            'approval_status' => 'pending',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA2->id,
            'role' => 'member',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        MemberProfile::create([
            'user_id' => $this->memberA2->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'FF-0002',
            'qr_checkin_token' => \Illuminate\Support\Str::random(32),
            'fitness_goals' => 'Fat loss',
            'date_of_birth' => '1998-10-20',
        ]);

        // Packages for Gym A
        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Annual Gold Pass',
            'price' => 12000.00,
            'duration_days' => 365,
            'status' => 'active',
        ]);

        // 2. Gym B, Owner B, Trainer B, Member B
        $this->ownerB = User::factory()->create([
            'email' => 'owner.b@gym.com',
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Titan Forge Gym',
            'slug' => 'titan-forge',
            'owner_id' => $this->ownerB->id,
            'address' => '200 Iron Road',
            'city' => 'Gotham',
            'state' => 'NJ',
            'postal_code' => '07001',
            'phone' => '+1 555 333 4444',
            'email' => 'contact@titanforge.com',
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

        $this->trainerB = User::factory()->create([
            'name' => 'Coach Bruce',
            'email' => 'trainer.b@gym.com',
            'role' => 'trainer',
            'gym_id' => $this->gymB->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->trainerB->id,
            'role' => 'trainer',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->memberB = User::factory()->create([
            'name' => 'Bob Gotham',
            'email' => 'bob@gotham.com',
            'role' => 'member',
            'gym_id' => $this->gymB->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $this->memberB->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->packageB = Package::create([
            'gym_id' => $this->gymB->id,
            'package_name' => 'Titan Monthly',
            'price' => 2000.00,
            'duration_days' => 30,
            'status' => 'active',
        ]);

        // Default set tenant context to Gym A
        app(TenantContext::class)->setTenant($this->gymA);
    }

    /**
     * 1. Member directory retrieval with search, filters (status, trainer), and pagination.
     */
    public function test_01_member_directory_search_and_filters_and_pagination(): void
    {
        $this->actingAs($this->ownerA);

        // List members with no filters (should see John Doe and Jane Smith, but NOT Bob Gotham from Gym B)
        $response = $this->getJson('/api/members');
        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $memberNames = collect($response->json('data'))->pluck('name')->all();
        $this->assertContains('John Doe', $memberNames);
        $this->assertContains('Jane Smith', $memberNames);
        $this->assertNotContains('Bob Gotham', $memberNames);

        // Search by name
        $searchResponse = $this->getJson('/api/members?search=Jane');
        $searchResponse->assertStatus(200);
        $searchNames = collect($searchResponse->json('data'))->pluck('name')->all();
        $this->assertContains('Jane Smith', $searchNames);
        $this->assertNotContains('John Doe', $searchNames);

        // Filter by status: pending
        $statusResponse = $this->getJson('/api/members?status=pending');
        $statusResponse->assertStatus(200);
        $statusNames = collect($statusResponse->json('data'))->pluck('name')->all();
        $this->assertContains('Jane Smith', $statusNames);
        $this->assertNotContains('John Doe', $statusNames);
    }

    /**
     * 2. New member registration creates User, MemberProfile, gym_user, and pass booking.
     */
    public function test_02_new_member_registration_creates_profile_and_gym_user_and_booking(): void
    {
        $this->actingAs($this->ownerA);

        $payload = [
            'name' => 'Samantha Ray',
            'email' => 'samantha.ray@example.com',
            'phone' => '+1 555 444 8888',
            'date_of_birth' => '1997-04-12',
            'fitness_goals' => 'Cardio endurance and marathon prep',
            'package_id' => $this->packageA->id,
            'paid_amount' => 12000.00,
            'payment_method' => 'Card',
        ];

        $response = $this->postJson('/api/members', $payload);
        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.name', 'Samantha Ray')
            ->assertJsonPath('data.user.email', 'samantha.ray@example.com');

        $newUser = User::where('email', 'samantha.ray@example.com')->first();
        $this->assertNotNull($newUser);

        // Verify gym_user pivot
        $pivot = DB::table('gym_user')
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $newUser->id)
            ->first();
        $this->assertNotNull($pivot);
        $this->assertEquals('approved', $pivot->status);

        // Verify MemberProfile
        $profile = MemberProfile::where('user_id', $newUser->id)->where('gym_id', $this->gymA->id)->first();
        $this->assertNotNull($profile);
        $this->assertStringContainsString('1997-04-12', (string) $profile->date_of_birth);
        $this->assertEquals('Cardio endurance and marathon prep', $profile->fitness_goals);

        // Verify Booking was created
        $booking = Booking::where('user_id', $newUser->id)->where('gym_id', $this->gymA->id)->first();
        $this->assertNotNull($booking);
        $this->assertEquals($this->packageA->id, $booking->package_id);
    }

    /**
     * 3. Existing global identity enrolling into a second gym does NOT duplicate users table.
     */
    public function test_03_existing_global_identity_joining_second_gym_does_not_duplicate_users_table(): void
    {
        // memberA1 belongs to gymA. Now let's enroll memberA1 into gymB.
        app(TenantContext::class)->setTenant($this->gymB);
        $this->actingAs($this->ownerB);

        $initialUserCount = User::where('email', $this->memberA1->email)->count();
        $this->assertEquals(1, $initialUserCount);

        $payload = [
            'name' => $this->memberA1->name,
            'email' => $this->memberA1->email,
            'phone' => '+1 555 987 0001',
            'package_id' => $this->packageB->id,
            'paid_amount' => 2000.00,
            'payment_method' => 'Cash',
        ];

        $response = $this->postJson('/api/members', $payload);
        $response->assertStatus(201)
            ->assertJsonPath('success', true);

        // Global users table must still have exactly 1 record with this email
        $finalUserCount = User::where('email', $this->memberA1->email)->count();
        $this->assertEquals(1, $finalUserCount);

        // User must now have gym_user records in BOTH gyms
        $gymAPivot = DB::table('gym_user')->where('gym_id', $this->gymA->id)->where('user_id', $this->memberA1->id)->first();
        $gymBPivot = DB::table('gym_user')->where('gym_id', $this->gymB->id)->where('user_id', $this->memberA1->id)->first();

        $this->assertNotNull($gymAPivot);
        $this->assertNotNull($gymBPivot);
        $this->assertEquals('approved', $gymAPivot->status);
        $this->assertEquals('approved', $gymBPivot->status);
    }

    /**
     * 4. Duplicate active or pending registration in the same gym is rejected.
     */
    public function test_04_duplicate_active_or_pending_registration_in_same_gym_is_rejected(): void
    {
        $this->actingAs($this->ownerA);

        $payload = [
            'name' => 'John Duplicate',
            'email' => $this->memberA1->email, // Already an active member of gym A
            'phone' => '+1 555 123 9999',
            'package_id' => $this->packageA->id,
        ];

        $response = $this->postJson('/api/members', $payload);
        $response->assertStatus(422);
    }

    /**
     * 5. Member application approval by owner or manager.
     */
    public function test_05_member_application_approval_by_owner_or_manager(): void
    {
        // Member A2 is pending
        $this->actingAs($this->managerA);

        $response = $this->postJson("/api/members/{$this->memberA2->id}/approve");
        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        // Verify status is approved in gym_user and approved_by_user_id is recorded
        $pivot = DB::table('gym_user')
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $this->memberA2->id)
            ->first();

        $this->assertEquals('approved', $pivot->status);
        $this->assertEquals($this->managerA->id, $pivot->approved_by_user_id);
    }

    /**
     * 6. Member application rejection by owner or manager.
     */
    public function test_06_member_application_rejection_by_owner_or_manager(): void
    {
        $this->actingAs($this->ownerA);

        $response = $this->postJson("/api/members/{$this->memberA2->id}/reject", [
            'rejection_reason' => 'Duplicate identification unverified',
        ]);
        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $pivot = DB::table('gym_user')
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $this->memberA2->id)
            ->first();

        $this->assertEquals('inactive', $pivot->status);
        $this->assertEquals('rejected', $this->memberA2->fresh()->approval_status);
    }

    /**
     * 7. Membership lifecycle status updates (active, inactive, suspended).
     */
    public function test_07_membership_lifecycle_status_updates(): void
    {
        $this->actingAs($this->ownerA);

        // Suspend member
        $response = $this->patchJson("/api/members/{$this->memberA1->id}/status", [
            'status' => 'suspended',
            'reason' => 'Floor policy violation pending disciplinary review',
        ]);
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'suspended');

        // Reactive member
        $response = $this->patchJson("/api/members/{$this->memberA1->id}/status", [
            'status' => 'active',
            'reason' => 'Disciplinary review resolved',
        ]);
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'active');

        // Invalid status rejected
        $invalidResponse = $this->patchJson("/api/members/{$this->memberA1->id}/status", [
            'status' => 'banned_permanently',
        ]);
        $invalidResponse->assertStatus(422);
    }

    /**
     * 8. Deactivation does not delete global User or historical bookings and payments.
     */
    public function test_08_deactivation_does_not_delete_global_user_or_historical_bookings_payments(): void
    {
        $this->actingAs($this->ownerA);

        // Create booking & payment for member A1
        $booking = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-' . uniqid(),
            'start_date' => Carbon::now()->toDateString(),
            'expire_date' => Carbon::now()->addYear()->toDateString(),
            'status' => 'active',
            'total_amount' => 12000.00,
            'paid_amount' => 12000.00,
        ]);

        $payment = Payment::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA1->id,
            'booking_id' => $booking->id,
            'receipt_no' => 'RCP-' . uniqid(),
            'amount' => 12000.00,
            'payment_method' => 'Card',
            'status' => 'completed',
            'payment_date' => Carbon::now()->toDateString(),
        ]);

        // Deactivate member
        $response = $this->deleteJson("/api/members/{$this->memberA1->id}");
        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        // Global User MUST still exist!
        $this->assertDatabaseHas('users', ['id' => $this->memberA1->id]);

        // gym_user status is inactive
        $pivot = DB::table('gym_user')
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $this->memberA1->id)
            ->first();
        $this->assertEquals('inactive', $pivot->status);

        // Historical Booking & Payment records MUST remain intact!
        $this->assertDatabaseHas('bookings', ['id' => $booking->id]);
        $this->assertDatabaseHas('payments', ['id' => $payment->id]);
    }

    /**
     * 9. Member details endpoint returns full profile without financial leakage.
     */
    public function test_09_member_details_endpoint_returns_biometrics_and_pass_without_financial_leakage(): void
    {
        $this->actingAs($this->ownerA);

        // Assign trainer Elena
        $this->memberService->assignTrainer($this->ownerA, $this->trainerA2, $this->memberA1, $this->gymA);

        $response = $this->getJson("/api/members/{$this->memberA1->id}");
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.member.name', 'John Doe')
            ->assertJsonPath('data.profile.member_code', 'FF-0001')
            ->assertJsonPath('data.profile.date_of_birth', '1995-05-15')
            ->assertJsonPath('data.profile.fitness_goals', 'Strength & Muscle Hypertrophy')
            ->assertJsonPath('data.assigned_trainer.id', $this->trainerA2->id)
            ->assertJsonPath('data.assigned_trainer.name', 'Coach Elena');

        // Confirm financial internal platform metrics are not leaked in general details
        $json = $response->json('data');
        $this->assertArrayNotHasKey('stripe_customer_id', $json);
        $this->assertArrayNotHasKey('platform_mrr', $json);
    }

    /**
     * 10. Trainer assignment and removal by authorized staff.
     */
    public function test_10_trainer_assignment_and_removal_by_authorized_staff(): void
    {
        $this->actingAs($this->managerA);

        // Assign Coach Marcus (trainerA1)
        $assignResponse = $this->postJson("/api/members/{$this->memberA1->id}/trainer", [
            'trainer_id' => $this->trainerA1->id,
        ]);
        $assignResponse->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('trainer_member_assignments', [
            'gym_id' => $this->gymA->id,
            'trainer_id' => $this->trainerA1->id,
            'member_id' => $this->memberA1->id,
        ]);

        // Remove trainer
        $removeResponse = $this->deleteJson("/api/members/{$this->memberA1->id}/trainer");
        $removeResponse->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('trainer_member_assignments', [
            'gym_id' => $this->gymA->id,
            'member_id' => $this->memberA1->id,
        ]);
    }

    /**
     * 11. Self-assignment by trainer is blocked.
     */
    public function test_11_trainer_self_assignment_is_blocked(): void
    {
        $this->actingAs($this->ownerA);

        // Try assigning trainer Marcus to himself
        $response = $this->postJson("/api/members/{$this->trainerA1->id}/trainer", [
            'trainer_id' => $this->trainerA1->id,
        ]);

        $response->assertStatus(422);
    }

    /**
     * 12. Cross-facility trainer assignment is blocked.
     */
    public function test_12_cross_facility_trainer_assignment_is_blocked(): void
    {
        $this->actingAs($this->ownerA);

        // Try assigning trainer Bruce (from gym B) to member A1 in gym A
        $response = $this->postJson("/api/members/{$this->memberA1->id}/trainer", [
            'trainer_id' => $this->trainerB->id,
        ]);

        $response->assertStatus(422);
    }

    /**
     * 13. Regular member and trainer are denied administrative member operations.
     */
    public function test_13_member_and_trainer_denied_administrative_member_operations(): void
    {
        // Member trying to approve another member
        $this->actingAs($this->memberA1);
        $res1 = $this->postJson("/api/members/{$this->memberA2->id}/approve");
        $res1->assertStatus(403);

        // Trainer trying to deactivate a member
        $this->actingAs($this->trainerA1);
        $res2 = $this->deleteJson("/api/members/{$this->memberA1->id}");
        $res2->assertStatus(403);

        // Trainer trying to change membership status
        $res3 = $this->patchJson("/api/members/{$this->memberA1->id}/status", [
            'status' => 'suspended',
        ]);
        $res3->assertStatus(403);
    }

    /**
     * 14. Cross-tenant member access is blocked.
     */
    public function test_14_cross_tenant_member_access_is_blocked(): void
    {
        // Owner A tries to access Member B (Titan Forge Gym)
        $this->actingAs($this->ownerA);

        $response = $this->getJson("/api/members/{$this->memberB->id}");
        $response->assertStatus(403);

        $updateResponse = $this->putJson("/api/members/{$this->memberB->id}", [
            'name' => 'Hacked Bob',
        ]);
        $updateResponse->assertStatus(403);
    }

    /**
     * 15. Forged gym_id payload cannot override TenantContext.
     */
    public function test_15_forged_gym_id_cannot_override_tenant_context(): void
    {
        $this->actingAs($this->ownerA);

        $payload = [
            'name' => 'Sneaky Tenant Infiltration',
            'email' => 'sneaky@example.com',
            'phone' => '+1 555 999 1111',
            'gym_id' => $this->gymB->id, // Forged gym_id targeting gym B!
            'package_id' => $this->packageA->id,
        ];

        $response = $this->postJson('/api/members', $payload);
        $response->assertStatus(201);

        $newUser = User::where('email', 'sneaky@example.com')->first();
        $this->assertNotNull($newUser);

        // Member MUST belong to gymA (active tenant context), NOT gymB
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $newUser->id,
        ]);
        $this->assertDatabaseMissing('gym_user', [
            'gym_id' => $this->gymB->id,
            'user_id' => $newUser->id,
        ]);
    }

    /**
     * 16. Missing tenant context fails closed.
     */
    public function test_16_missing_tenant_context_fails_closed(): void
    {
        // Clear tenant context
        app(TenantContext::class)->setTenant(null);

        // Create an unassociated user
        $unaffiliatedUser = User::factory()->create([
            'email' => 'orphan@example.com',
            'role' => 'owner',
            'gym_id' => null,
        ]);

        $this->actingAs($unaffiliatedUser);

        $response = $this->getJson('/api/members');
        // Must fail closed with 403 / 401 or redirect
        $this->assertTrue(in_array($response->getStatusCode(), [401, 403, 404, 302]));
    }

    /**
     * 17. Owner creating member sets default password to welcome@123 and creates dedicated numeric profile.
     */
    public function test_17_owner_creating_member_uses_welcome_default_password_and_dedicated_profile(): void
    {
        $this->actingAs($this->ownerA);

        $response = $this->postJson('/api/members', [
            'name' => 'Vikram Patel',
            'email' => 'vikram.patel@example.com',
            'phone' => '+91 9811122233',
            'package_id' => $this->packageA->id,
            'paid_amount' => $this->packageA->price,
            'payment_method' => 'UPI',
            'fitness_goals' => 'Strength & Conditioning',
            'emergency_name' => 'Rajesh Patel',
            'emergency_phone' => '+91 9811100000',
        ]);

        $response->assertStatus(201)->assertJsonPath('success', true);

        $newUser = User::where('email', 'vikram.patel@example.com')->first();
        $this->assertNotNull($newUser);
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('welcome@123', $newUser->password));

        $profile = MemberProfile::withoutTenant()
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $newUser->id)
            ->first();

        $this->assertNotNull($profile);
        $this->assertMatchesRegularExpression('/^FF-\d{5}$/', $profile->member_code);
        $this->assertEquals('Rajesh Patel', $profile->emergency_contact_name);
    }

    /**
     * 18. Inspecting a member without a profile auto-generates dedicated profile and returns full telemetry.
     */
    public function test_18_inspecting_member_auto_generates_profile_and_returns_full_telemetry(): void
    {
        $this->actingAs($this->ownerA);

        $legacyUser = User::factory()->create([
            'name' => 'Legacy Athlete',
            'email' => 'legacy.athlete@example.com',
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $legacyUser->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Ensure no profile exists prior to inspection
        $this->assertDatabaseMissing('member_profiles', [
            'gym_id' => $this->gymA->id,
            'user_id' => $legacyUser->id,
        ]);

        $response = $this->getJson("/api/members/{$legacyUser->id}");
        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.member.email', 'legacy.athlete@example.com')
            ->assertJsonStructure([
                'data' => [
                    'member' => ['id', 'name', 'email', 'phone', 'status', 'joined_at'],
                    'profile' => ['id', 'member_code', 'qr_token', 'gender', 'height', 'weight'],
                    'payments',
                    'attendance_summary' => ['total_check_ins', 'check_ins_last_30_days', 'recent_logs'],
                    'fitness_summary' => ['total_workouts', 'recent_workouts', 'recent_measurements'],
                ],
            ]);

        $generatedCode = $response->json('data.profile.member_code');
        $this->assertMatchesRegularExpression('/^FF-\d{5}$/', $generatedCode);

        $this->assertDatabaseHas('member_profiles', [
            'gym_id' => $this->gymA->id,
            'user_id' => $legacyUser->id,
            'member_code' => $generatedCode,
        ]);
    }
}
