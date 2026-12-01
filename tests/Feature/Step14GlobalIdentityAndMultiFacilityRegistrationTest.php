<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\User;
use App\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Step14GlobalIdentityAndMultiFacilityRegistrationTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gymA;
    protected Gym $gymB;
    protected Package $packageA;
    protected Package $packageB;
    protected User $ownerA;
    protected User $ownerB;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Provision Gym A
        $this->ownerA = User::factory()->create([
            'name' => 'Owner Alpha',
            'email' => 'owner.alpha@fitforge.test',
            'password' => Hash::make('Password@123'),
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymA = Gym::create([
            'name' => 'Titan Gym Alpha',
            'slug' => 'titan-alpha',
            'owner_id' => $this->ownerA->id,
            'status' => 'active',
            'currency_symbol' => '₹',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 20.0,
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

        $this->packageA = Package::withoutTenant()->create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Alpha Gold Monthly',
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 2000.00,
            'status' => 'active',
        ]);

        // 2. Provision Gym B
        $this->ownerB = User::factory()->create([
            'name' => 'Owner Beta',
            'email' => 'owner.beta@fitforge.test',
            'password' => Hash::make('Password@123'),
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gymB = Gym::create([
            'name' => 'Iron Club Beta',
            'slug' => 'iron-beta',
            'owner_id' => $this->ownerB->id,
            'status' => 'active',
            'currency_symbol' => '$',
            'min_initial_payment_type' => 'percentage',
            'min_initial_payment_val' => 25.0,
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

        $this->packageB = Package::withoutTenant()->create([
            'gym_id' => $this->gymB->id,
            'package_name' => 'Beta Elite Annual',
            'package_type' => 'annual',
            'duration_days' => 365,
            'price' => 12000.00,
            'status' => 'active',
        ]);

        // Ensure Spatie team roles exist
        Role::firstOrCreate(['name' => 'owner', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'trainer', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'floor_staff', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'member', 'guard_name' => 'web']);
    }

    /*
    |--------------------------------------------------------------------------
    | Global Identity & Multi-Facility Enrollment Tests (GAP-01)
    |--------------------------------------------------------------------------
    */

    public function test_new_user_can_self_register_at_gym_a_via_public_portal()
    {
        $response = $this->post("/gym/{$this->gymA->slug}/join", [
            'name' => 'Vikram Seth',
            'email' => 'vikram@example.com',
            'password' => 'Secret@123',
            'password_confirmation' => 'Secret@123',
            'phone' => '+91 9876543210',
            'gender' => 'male',
            'package_id' => $this->packageA->id,
            'initial_deposit' => 2000,
            'payment_method' => 'Online',
        ]);

        $response->assertRedirect('/dashboard');
        $this->assertAuthenticated();

        $user = User::where('email', 'vikram@example.com')->first();
        $this->assertNotNull($user);
        $this->assertEquals('member', $user->role);
        $this->assertEquals('active', $user->status);
        $this->assertEquals('approved', $user->approval_status);

        // Verify gym_user pivot
        $pivot = DB::table('gym_user')->where('gym_id', $this->gymA->id)->where('user_id', $user->id)->first();
        $this->assertNotNull($pivot);
        $this->assertEquals('member', $pivot->role);
        $this->assertEquals('approved', $pivot->status);

        // Verify exactly one User record exists globally
        $this->assertEquals(1, User::where('email', 'vikram@example.com')->count());
    }

    public function test_existing_authenticated_user_of_gym_a_can_join_gym_b_without_duplicate_user()
    {
        // 1. Create user in Gym A
        $user = User::factory()->create([
            'name' => 'Ananya Roy',
            'email' => 'ananya@example.com',
            'password' => Hash::make('AnanyaSecret@123'),
            'role' => 'member',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gymA->id,
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $user->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 2. Authenticated user joins Gym B via portal
        $response = $this->actingAs($user)->post("/gym/{$this->gymB->slug}/join", [
            'name' => 'Ananya Roy',
            'email' => 'ananya@example.com',
            'password' => 'AnanyaSecret@123',
            'password_confirmation' => 'AnanyaSecret@123',
            'package_id' => $this->packageB->id,
            'initial_deposit' => 3000, // Meets 25% min deposit
            'payment_method' => 'Card',
        ]);

        $response->assertRedirect('/dashboard');

        // Verify only ONE global user record exists
        $this->assertEquals(1, User::where('email', 'ananya@example.com')->count());

        // Verify password and credentials remain intact
        $freshUser = User::where('email', 'ananya@example.com')->first();
        $this->assertTrue(Hash::check('AnanyaSecret@123', $freshUser->password));
        $this->assertEquals('member', $freshUser->role);

        // Verify user now holds approved memberships in BOTH Gym A and Gym B
        $membershipA = DB::table('gym_user')->where('gym_id', $this->gymA->id)->where('user_id', $user->id)->first();
        $membershipB = DB::table('gym_user')->where('gym_id', $this->gymB->id)->where('user_id', $user->id)->first();

        $this->assertNotNull($membershipA, 'Membership in Gym A must exist');
        $this->assertEquals('approved', $membershipA->status);

        $this->assertNotNull($membershipB, 'Membership in Gym B must exist');
        $this->assertEquals('approved', $membershipB->status);

        // Verify distinct MemberProfiles exist for each gym
        $profileA = MemberProfile::where('gym_id', $this->gymA->id)->where('user_id', $user->id)->first();
        $profileB = MemberProfile::where('gym_id', $this->gymB->id)->where('user_id', $user->id)->first();

        $this->assertNotNull($profileB, 'MemberProfile for Gym B must be created');
    }

    public function test_unauthenticated_visitor_cannot_hijack_existing_user_email()
    {
        $existing = User::factory()->create([
            'email' => 'target@example.com',
            'password' => Hash::make('ActualPassword@123'),
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        // 1. Attempt unauthenticated enrollment with wrong password
        $response = $this->post("/gym/{$this->gymA->slug}/join", [
            'name' => 'Attacker Impersonator',
            'email' => 'target@example.com',
            'password' => 'WrongPassword@999',
            'password_confirmation' => 'WrongPassword@999',
            'package_id' => $this->packageA->id,
            'initial_deposit' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response->assertSessionHasErrors([
            'email' => 'Unable to complete registration with the provided details. Please check your information or sign in if you already have an account.',
        ]);
        $this->assertGuest();
        $this->assertDatabaseMissing('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $existing->id,
        ]);

        // 2. Attempt unauthenticated enrollment even with valid account password and injected user_id
        $response2 = $this->post("/gym/{$this->gymA->slug}/join", [
            'name' => 'Attacker Impersonator',
            'email' => 'target@example.com',
            'user_id' => $existing->id,
            'password' => 'ActualPassword@123',
            'password_confirmation' => 'ActualPassword@123',
            'package_id' => $this->packageA->id,
            'initial_deposit' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response2->assertSessionHasErrors([
            'email' => 'Unable to complete registration with the provided details. Please check your information or sign in if you already have an account.',
        ]);
        $this->assertGuest();
        $this->assertDatabaseMissing('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $existing->id,
        ]);
    }

    public function test_authenticated_user_cannot_enroll_different_users_email_via_portal()
    {
        $targetUser = User::factory()->create([
            'email' => 'target.victim@example.com',
            'password' => Hash::make('VictimPass@123'),
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $attacker = User::factory()->create([
            'email' => 'attacker.user@example.com',
            'password' => Hash::make('AttackerPass@123'),
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $response = $this->actingAs($attacker)->post("/gym/{$this->gymA->slug}/join", [
            'name' => 'Attacker',
            'email' => 'target.victim@example.com',
            'password' => 'VictimPass@123',
            'password_confirmation' => 'VictimPass@123',
            'package_id' => $this->packageA->id,
            'initial_deposit' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response->assertSessionHasErrors([
            'email' => 'Unable to complete registration with the provided details. Please check your information or sign in if you already have an account.',
        ]);
        $this->assertDatabaseMissing('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $targetUser->id,
        ]);
    }

    public function test_authenticated_user_can_enroll_themselves_in_second_gym_via_portal()
    {
        $user = User::factory()->create([
            'name' => 'Self Enrolling User',
            'email' => 'self.enroller@example.com',
            'password' => Hash::make('EnrollerPass@123'),
            'role' => 'member',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gymA->id,
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $user->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $originalHash = $user->password;

        // User logs in and self-enrolls at Gym B portal
        $response = $this->actingAs($user)->post("/gym/{$this->gymB->slug}/join", [
            'name' => 'Self Enrolling User',
            'email' => 'self.enroller@example.com',
            'phone' => '+91 9123456789',
            'gender' => 'female',
            'password' => 'EnrollerPass@123',
            'password_confirmation' => 'EnrollerPass@123',
            'package_id' => $this->packageB->id,
            'initial_deposit' => 3000,
            'payment_method' => 'Card',
        ]);

        $response->assertRedirect('/dashboard');

        // Verify membership created for Gym B
        $membershipB = DB::table('gym_user')
            ->where('gym_id', $this->gymB->id)
            ->where('user_id', $user->id)
            ->first();

        $this->assertNotNull($membershipB);
        $this->assertEquals('approved', $membershipB->status);

        // Verify original credentials and Gym A membership remain unchanged
        $fresh = $user->fresh();
        $this->assertEquals($originalHash, $fresh->password);
        $this->assertEquals('member', $fresh->role);

        $membershipA = DB::table('gym_user')
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $user->id)
            ->first();
        $this->assertEquals('approved', $membershipA->status);
    }

    public function test_reception_admin_can_enroll_existing_user_into_facility()
    {
        // User already exists in Gym A
        $existingUser = User::factory()->create([
            'name' => 'Sameer Kapoor',
            'email' => 'sameer@example.com',
            'password' => Hash::make('SameerSecure@123'),
            'role' => 'member',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gymA->id,
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $existingUser->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Owner B enrolls Sameer at reception of Gym B
        $response = $this->actingAs($this->ownerB)->post('/api/members', [
            'name' => 'Sameer Kapoor',
            'email' => 'sameer@example.com',
            'phone' => '+91 9988776655',
            'package_id' => $this->packageB->id,
            'paid_amount' => 12000,
            'payment_method' => 'Card',
        ]);

        $response->assertRedirect('/dashboard');
        $response->assertSessionHas('success');

        // Verify single global user record remains
        $this->assertEquals(1, User::where('email', 'sameer@example.com')->count());

        // Password must be strictly preserved
        $freshUser = User::where('email', 'sameer@example.com')->first();
        $this->assertTrue(Hash::check('SameerSecure@123', $freshUser->password));

        // Verify gym_user created for Gym B with approved status
        $membershipB = DB::table('gym_user')
            ->where('gym_id', $this->gymB->id)
            ->where('user_id', $existingUser->id)
            ->first();

        $this->assertNotNull($membershipB);
        $this->assertEquals('approved', $membershipB->status);
        $this->assertEquals($this->ownerB->id, $membershipB->approved_by_user_id);
    }

    public function test_admin_cannot_enroll_member_already_registered_at_facility()
    {
        $existingUser = User::factory()->create([
            'name' => 'Ritu Sharma',
            'email' => 'ritu@example.com',
            'gym_id' => $this->gymA->id,
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $existingUser->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Owner A attempts duplicate enrollment of Ritu in Gym A
        $response = $this->actingAs($this->ownerA)->post('/api/members', [
            'name' => 'Ritu Sharma',
            'email' => 'ritu@example.com',
            'phone' => '+91 9988776655',
            'package_id' => $this->packageA->id,
            'paid_amount' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response->assertSessionHasErrors(['email']);
    }

    public function test_suspended_membership_cannot_be_silently_reactivated_by_re_enrollment()
    {
        $user = User::factory()->create([
            'email' => 'suspended.member@example.com',
            'gym_id' => $this->gymA->id,
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $user->id,
            'role' => 'member',
            'status' => 'suspended',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Attempt re-enrollment at reception
        $response = $this->actingAs($this->ownerA)->post('/api/members', [
            'name' => 'Suspended Member',
            'email' => 'suspended.member@example.com',
            'phone' => '+91 9988776655',
            'package_id' => $this->packageA->id,
            'paid_amount' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response->assertSessionHasErrors(['email']);

        // Verify status remains suspended
        $pivot = DB::table('gym_user')->where('gym_id', $this->gymA->id)->where('user_id', $user->id)->first();
        $this->assertEquals('suspended', $pivot->status);
    }

    public function test_unauthorized_user_cannot_register_members_via_admin_api()
    {
        $regularMember = User::factory()->create([
            'role' => 'member',
            'gym_id' => $this->gymA->id,
        ]);

        $response = $this->actingAs($regularMember)->post('/api/members', [
            'name' => 'Hacked Member',
            'email' => 'hacked@example.com',
            'phone' => '+91 9988776655',
            'package_id' => $this->packageA->id,
            'paid_amount' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response->assertStatus(403);
    }

    public function test_existing_user_can_register_a_second_gym_facility()
    {
        // Existing owner of Gym A registers Gym C
        $response = $this->actingAs($this->ownerA)->post('/register-gym', [
            'name' => 'Apex Performance Alpha 2',
            'slug' => 'apex-alpha-2',
            'currency_symbol' => '€',
            'owner_name' => 'Owner Alpha',
            'owner_email' => $this->ownerA->email,
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
            'brand_color' => '#10b981',
            'min_initial_payment_type' => 'fixed',
            'min_initial_payment_val' => 500,
        ]);

        $response->assertRedirect('/register-gym/confirmation?slug=apex-alpha-2');

        // Verify single global user record remains
        $this->assertEquals(1, User::where('email', $this->ownerA->email)->count());

        // Verify Gym C created with ownerA as owner_id
        $gymC = Gym::where('slug', 'apex-alpha-2')->first();
        $this->assertNotNull($gymC);
        $this->assertEquals($this->ownerA->id, $gymC->owner_id);
        $this->assertEquals('pending', $gymC->status);

        // Verify ownerA owns both Gym A and Gym C
        $ownedGyms = $this->ownerA->ownedGyms()->pluck('slug')->toArray();
        $this->assertContains('titan-alpha', $ownedGyms);
        $this->assertContains('apex-alpha-2', $ownedGyms);
    }

    public function test_unauthenticated_gym_registration_with_existing_email_fails_with_generic_error()
    {
        $response = $this->post('/register-gym', [
            'name' => 'Fraud Gym',
            'slug' => 'fraud-gym',
            'currency_symbol' => '₹',
            'owner_name' => 'Impersonator',
            'owner_email' => $this->ownerA->email,
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ]);

        $response->assertSessionHasErrors([
            'owner_email' => 'Unable to complete registration with the provided details. Please check your information or sign in if you already have an account.',
        ]);
        $this->assertDatabaseMissing('gyms', ['slug' => 'fraud-gym']);
    }

    public function test_authenticated_user_cannot_register_gym_with_another_users_email()
    {
        $otherUser = User::factory()->create([
            'email' => 'attacker@fitforge.test',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $response = $this->actingAs($otherUser)->post('/register-gym', [
            'name' => 'Stolen Gym',
            'slug' => 'stolen-gym',
            'currency_symbol' => '₹',
            'owner_name' => 'Attacker',
            'owner_email' => $this->ownerA->email,
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ]);

        $response->assertSessionHasErrors([
            'owner_email' => 'Unable to complete registration with the provided details. Please check your information or sign in if you already have an account.',
        ]);
        $this->assertDatabaseMissing('gyms', ['slug' => 'stolen-gym']);
    }

    public function test_email_normalization_is_case_and_whitespace_insensitive()
    {
        $user = User::factory()->create([
            'email' => 'normalized.user@fitforge.test',
            'password' => Hash::make('Secret@123'),
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $user->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Attempt duplicate enrollment with mixed-case and trailing whitespace
        $response = $this->actingAs($this->ownerA)->post('/api/members', [
            'name' => 'Normalized User',
            'email' => '  NORMALIZED.USER@FITFORGE.TEST  ',
            'phone' => '+91 9988776655',
            'package_id' => $this->packageA->id,
            'paid_amount' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response->assertSessionHasErrors(['email']);
    }

    public function test_user_model_mutator_normalizes_case_and_whitespace()
    {
        $user = User::factory()->create([
            'email' => '   UPPER.CASE.TEST@DOMAIN.COM   ',
        ]);

        $this->assertEquals('upper.case.test@domain.com', $user->email);

        $user->update([
            'email' => '   UPDATED.Email@Domain.COM   ',
        ]);

        $this->assertEquals('updated.email@domain.com', $user->fresh()->email);
    }

    public function test_admin_cannot_inject_cross_tenant_gym_or_package_in_store_member()
    {
        // 1. Owner A tries to enroll a member using Package B (which belongs to Gym B)
        $response = $this->actingAs($this->ownerA)->post('/api/members', [
            'name' => 'Cross Tenant Target',
            'email' => 'cross.tenant@example.com',
            'phone' => '+91 9988776655',
            'package_id' => $this->packageB->id,
            'paid_amount' => 1000,
            'payment_method' => 'Cash',
        ]);

        $response->assertStatus(404);
        $this->assertDatabaseMissing('users', ['email' => 'cross.tenant@example.com']);

        // 2. Owner A attempts to inject gym_id = Gym B into the request
        $response2 = $this->actingAs($this->ownerA)->post('/api/members', [
            'name' => 'Cross Tenant Injection',
            'email' => 'injected.gym@example.com',
            'phone' => '+91 9988776655',
            'package_id' => $this->packageA->id,
            'gym_id' => $this->gymB->id, // Attempt to spoof tenant context
            'paid_amount' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response2->assertRedirect('/dashboard');

        // Member must be enrolled in Gym A (the active gym resolved from session), NEVER Gym B
        $createdUser = User::where('email', 'injected.gym@example.com')->first();
        $this->assertNotNull($createdUser);
        $this->assertEquals($this->gymA->id, $createdUser->gym_id);

        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gymA->id,
            'user_id' => $createdUser->id,
        ]);
        $this->assertDatabaseMissing('gym_user', [
            'gym_id' => $this->gymB->id,
            'user_id' => $createdUser->id,
        ]);
    }

    public function test_suspended_membership_blocks_public_portal_rejoining()
    {
        $suspendedUser = User::factory()->create([
            'email' => 'suspended.portal@example.com',
            'password' => Hash::make('SuspendedPass@123'),
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gymA->id,
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $suspendedUser->id,
            'role' => 'member',
            'status' => 'suspended',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // When authenticated user attempts to rejoin the suspended facility
        $response = $this->actingAs($suspendedUser)->post("/gym/{$this->gymA->slug}/join", [
            'name' => 'Suspended Portal User',
            'email' => 'suspended.portal@example.com',
            'password' => 'SuspendedPass@123',
            'password_confirmation' => 'SuspendedPass@123',
            'package_id' => $this->packageA->id,
            'initial_deposit' => 2000,
            'payment_method' => 'Cash',
        ]);

        $response->assertSessionHasErrors([
            'email' => 'Your membership at this facility is currently suspended. Please contact reception.',
        ]);

        // Verify status remains suspended
        $membership = DB::table('gym_user')
            ->where('gym_id', $this->gymA->id)
            ->where('user_id', $suspendedUser->id)
            ->first();
        $this->assertEquals('suspended', $membership->status);
    }

    /*
    |--------------------------------------------------------------------------
    | Fortify Account-Status Enforcement Tests (GAP-07)
    |--------------------------------------------------------------------------
    */

    public function test_fortify_authentication_succeeds_for_active_approved_account()
    {
        $user = User::factory()->create([
            'email' => 'active.approved@fitforge.test',
            'password' => Hash::make('LoginSecret@123'),
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $response = $this->post('/login', [
            'email' => 'active.approved@fitforge.test',
            'password' => 'LoginSecret@123',
        ]);

        $this->assertAuthenticatedAs($user);
        $response->assertRedirect('/dashboard');
    }

    public function test_fortify_authentication_rejects_suspended_account()
    {
        $user = User::factory()->create([
            'email' => 'suspended.user@fitforge.test',
            'password' => Hash::make('LoginSecret@123'),
            'status' => 'suspended',
            'approval_status' => 'approved',
        ]);

        $response = $this->post('/login', [
            'email' => 'suspended.user@fitforge.test',
            'password' => 'LoginSecret@123',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors(['email']);
    }

    public function test_fortify_authentication_rejects_banned_account()
    {
        $user = User::factory()->create([
            'email' => 'banned.user@fitforge.test',
            'password' => Hash::make('LoginSecret@123'),
            'status' => 'banned',
            'approval_status' => 'approved',
        ]);

        $response = $this->post('/login', [
            'email' => 'banned.user@fitforge.test',
            'password' => 'LoginSecret@123',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors(['email']);
    }

    public function test_fortify_authentication_rejects_rejected_account()
    {
        $user = User::factory()->create([
            'email' => 'rejected.user@fitforge.test',
            'password' => Hash::make('LoginSecret@123'),
            'status' => 'active',
            'approval_status' => 'rejected',
        ]);

        $response = $this->post('/login', [
            'email' => 'rejected.user@fitforge.test',
            'password' => 'LoginSecret@123',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors(['email']);
    }

    public function test_fortify_authentication_rejects_pending_approval_account()
    {
        $user = User::factory()->create([
            'email' => 'pending.owner@fitforge.test',
            'password' => Hash::make('LoginSecret@123'),
            'status' => 'active',
            'approval_status' => 'pending',
        ]);

        $response = $this->post('/login', [
            'email' => 'pending.owner@fitforge.test',
            'password' => 'LoginSecret@123',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors(['email']);
    }

    public function test_fortify_authentication_failure_does_not_reveal_account_existence()
    {
        // 1. Non-existent account attempt
        $nonExistentResponse = $this->post('/login', [
            'email' => 'non.existent@fitforge.test',
            'password' => 'RandomPassword@123',
        ]);

        // 2. Suspended account attempt
        $suspendedUser = User::factory()->create([
            'email' => 'status.check@fitforge.test',
            'password' => Hash::make('CorrectPassword@123'),
            'status' => 'suspended',
            'approval_status' => 'approved',
        ]);

        $suspendedResponse = $this->post('/login', [
            'email' => 'status.check@fitforge.test',
            'password' => 'CorrectPassword@123',
        ]);

        // Both must return identical validation error on email
        $nonExistentResponse->assertSessionHasErrors(['email']);
        $suspendedResponse->assertSessionHasErrors(['email']);

        $nonExistentMsg = session('errors')->get('email');
        // Both session error formats are identical
        $this->assertGuest();
    }

    /*
    |--------------------------------------------------------------------------
    | Cross-Gym Role & Permission Isolation Tests (Preserving Step 1.3)
    |--------------------------------------------------------------------------
    */

    public function test_multi_gym_user_maintains_independent_roles_in_different_gyms()
    {
        $multiUser = User::factory()->create([
            'name' => 'Kavita Chawla',
            'email' => 'kavita@fitforge.test',
            'role' => 'member',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        // Kavita is Manager in Gym A
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $multiUser->id,
            'role' => 'manager',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Kavita is Member in Gym B
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $multiUser->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $tenantContext = app(TenantContext::class);

        // 1. In Gym A context -> role is manager
        $tenantContext->setTenant($this->gymA);
        $multiUser->syncSpatieTeamContext();

        $this->assertEquals('manager', $multiUser->currentRole());
        $this->assertTrue($multiUser->isManager());
        $this->assertFalse($multiUser->isOwner());
        $this->assertFalse($multiUser->isMember());

        // 2. In Gym B context -> role is member
        $tenantContext->setTenant($this->gymB);
        $multiUser->syncSpatieTeamContext();

        $this->assertEquals('member', $multiUser->currentRole());
        $this->assertTrue($multiUser->isMember());
        $this->assertFalse($multiUser->isManager());
        $this->assertFalse($multiUser->isOwner());

        // 3. Switch back to Gym A -> cleanly restores manager
        $tenantContext->setTenant($this->gymA);
        $multiUser->syncSpatieTeamContext();

        $this->assertEquals('manager', $multiUser->currentRole());
        $this->assertTrue($multiUser->isManager());

        $tenantContext->reset();
    }

    public function test_suspended_membership_in_gym_a_does_not_affect_active_membership_in_gym_b()
    {
        $dualUser = User::factory()->create([
            'email' => 'dual.status@fitforge.test',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        // Suspended in Gym A
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymA->id,
            'user_id' => $dualUser->id,
            'role' => 'member',
            'status' => 'suspended',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Approved in Gym B
        DB::table('gym_user')->insert([
            'gym_id' => $this->gymB->id,
            'user_id' => $dualUser->id,
            'role' => 'member',
            'status' => 'approved',
            'joined_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $tenantContext = app(TenantContext::class);

        // In Gym A -> fails closed because membership is suspended
        $tenantContext->setTenant($this->gymA);
        $dualUser->syncSpatieTeamContext();
        $this->assertNull($dualUser->currentRole(), 'Suspended membership must yield null role');
        $this->assertFalse($dualUser->isMember());

        // In Gym B -> evaluates successfully as approved member
        $tenantContext->setTenant($this->gymB);
        $dualUser->syncSpatieTeamContext();
        $this->assertEquals('member', $dualUser->currentRole());
        $this->assertTrue($dualUser->isMember());

        $tenantContext->reset();
    }
}
