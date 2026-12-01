<?php

namespace Tests\Feature;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\LostAndFound;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MemberPortalRedesignTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gym;
    protected User $owner;
    protected User $member;
    protected Package $package;
    protected Booking $booking;
    protected MemberProfile $memberProfile;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Facility Owner & Gym
        $this->owner = User::factory()->create([
            'role' => 'owner',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gym = Gym::create([
            'owner_id' => $this->owner->id,
            'name' => 'Titan Athletic Club',
            'slug' => 'titan-club',
            'status' => 'active',
            'currency_symbol' => '₹',
            'address' => 'Titan Complex, Bandra, Mumbai',
        ]);

        $this->owner->update(['gym_id' => $this->gym->id]);

        // 2. Member Athlete
        $this->member = User::factory()->create([
            'role' => 'member',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gym->id,
            'name' => 'Marcus Aurelius',
            'email' => 'marcus@fitforge.test',
            'phone' => '+91 98765 43210',
            'gender' => 'male',
            'birthdate' => '1995-04-26',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 3. Package & Active Booking
        $this->package = Package::create([
            'gym_id' => $this->gym->id,
            'package_name' => 'Titan Pro Annual Pass',
            'price' => 15000.00,
            'duration_days' => 365,
            'package_type' => 'annual',
            'status' => 'active',
        ]);

        $this->booking = Booking::create([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'package_id' => $this->package->id,
            'booking_number' => 'BKG-TITAN-001',
            'start_date' => Carbon::now()->subMonths(2)->format('Y-m-d'),
            'expire_date' => Carbon::now()->addMonths(10)->format('Y-m-d'),
            'status' => 'active',
            'paid_amount' => 15000,
            'total_amount' => 15000,
            'balance_due' => 0,
            'payment_status' => 'full',
        ]);

        // 4. Member Profile with QR checkin token & emergency safeguards
        $this->memberProfile = MemberProfile::create([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'member_code' => 'FF-00099',
            'qr_checkin_token' => 'QR-TITAN-ATHLETE-99',
            'emergency_contact_name' => 'Faustina Aurelia',
            'emergency_contact_phone' => '+91 99887 76655',
            'fitness_goals' => 'Hypertrophy & Functional Stature',
            'medical_conditions' => 'Previous left shoulder strain',
            'height' => '182 cm',
            'weight' => '84 kg',
            'date_of_birth' => '1995-04-26',
            'gender' => 'male',
        ]);

        // 5. Historical Attendances
        Attendance::create([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'check_in_time' => Carbon::now()->subDays(2)->setHour(8)->setMinute(15),
            'check_out_time' => Carbon::now()->subDays(2)->setHour(9)->setMinute(30),
            'method' => 'qr_scan',
            'status' => 'completed',
        ]);

        Attendance::create([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'check_in_time' => Carbon::now()->subHours(4),
            'check_out_time' => Carbon::now()->subHours(3),
            'method' => 'qr_scan',
            'status' => 'completed',
        ]);

        // 6. Recent Lost & Found post
        LostAndFound::create([
            'gym_id' => $this->gym->id,
            'reported_by_user_id' => $this->owner->id,
            'item_name' => 'Titanium Shaker Bottle',
            'category' => 'Accessories',
            'description' => 'Black matte shaker found near dumbbell rack 4',
            'location_found' => 'Free Weights Zone',
            'found_date' => Carbon::now()->subDay()->format('Y-m-d'),
            'status' => 'found',
        ]);
    }

    /** 1. Member portal renders consumer homepage with clean metrics and data props */
    public function test_member_portal_homepage_provides_full_attendance_pass_and_routine_props(): void
    {
        $response = $this->actingAs($this->member)->get('/workspace/member');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('activeRole', 'member')
            ->where('canViewGrossFinancials', false)
            ->where('liveDatabase.memberPass.memberCode', 'FF-00099')
            ->where('liveDatabase.memberPass.qrToken', 'QR-TITAN-ATHLETE-99')
            ->where('liveDatabase.memberPass.status', 'active')
            ->has('liveDatabase.memberPass.daysRemaining')
            ->where('liveDatabase.memberAttendanceSummary.visitsThisMonth', 2)
            ->where('liveDatabase.memberAttendanceSummary.lastCheckIn', fn ($last) => 
                $last !== null && isset($last['time']) && isset($last['human'])
            )
            ->has('liveDatabase.dayWorkout')
            ->has('liveDatabase.lostAndFound')
            ->has('liveDatabase.memberNutrition')
            ->has('liveDatabase.memberTasks')
            ->has('liveDatabase.memberStreak')
            ->where('liveDatabase.lostAndFound.0.itemName', 'Titanium Shaker Bottle')
            ->where('liveDatabase.memberProfile.member_code', 'FF-00099')
            ->where('liveDatabase.memberProfile.emergency_contact_name', 'Faustina Aurelia')
            ->where('liveDatabase.memberProfile.height', '182 cm')
            ->where('liveDatabase.memberProfile.weight', '84 kg')
        );
    }

    /** 2. Member can navigate to profile tab */
    public function test_member_can_access_profile_tab(): void
    {
        $response = $this->actingAs($this->member)->get('/workspace/member?tab=profile');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('workspaces/member')
            ->where('liveDatabase.memberProfile.member_code', 'FF-00099')
            ->where('liveDatabase.memberProfile.fitness_goals', 'Hypertrophy & Functional Stature')
        );
    }

    /** 3. Member can update their telemetry, biometrics and emergency contacts */
    public function test_member_can_update_profile_telemetry_and_emergency_safeguards(): void
    {
        $response = $this->actingAs($this->member)
            ->from('/workspace/member?tab=profile')
            ->patch('/settings/profile', [
                'name' => 'Marcus Aurelius Imperator',
                'email' => 'marcus@fitforge.test',
                'phone' => '+91 99999 88888',
                'gender' => 'male',
                'birthdate' => '1995-04-26',
                'height' => '183 cm',
                'weight' => '86 kg',
                'fitness_goals' => 'Sub-18min 5K and 140kg bench press',
                'medical_conditions' => 'No acute conditions. Cleared for heavy compounds.',
                'emergency_contact_name' => 'Faustina Senior',
                'emergency_contact_phone' => '+91 91111 22222',
                'redirect_to' => '/workspace/member?tab=profile',
            ]);

        $response->assertRedirect('/workspace/member?tab=profile');

        // Verify user account updated
        $this->member->refresh();
        $this->assertSame('Marcus Aurelius Imperator', $this->member->name);
        $this->assertSame('+91 99999 88888', $this->member->phone);

        // Verify MemberProfile updated
        $profile = MemberProfile::withoutTenant()->where('user_id', $this->member->id)->first();
        $this->assertNotNull($profile);
        $this->assertSame('183 cm', $profile->height);
        $this->assertSame('86 kg', $profile->weight);
        $this->assertSame('Sub-18min 5K and 140kg bench press', $profile->fitness_goals);
        $this->assertSame('No acute conditions. Cleared for heavy compounds.', $profile->medical_conditions);
        $this->assertSame('Faustina Senior', $profile->emergency_contact_name);
        $this->assertSame('+91 91111 22222', $profile->emergency_contact_phone);
    }

    /** 4. Check-in endpoint successfully logs member via QR code or token */
    public function test_camera_scanner_checkin_endpoint_verifies_and_logs_athlete(): void
    {
        $initialCount = Attendance::withoutTenant()->where('user_id', $this->member->id)->count();

        $response = $this->actingAs($this->member)->postJson('/api/check-in', [
            'member_code' => 'QR-TITAN-ATHLETE-99',
            'method' => 'qr_scan',
        ]);

        $response->assertOk();
        $response->assertJson([
            'success' => true,
        ]);

        $newCount = Attendance::withoutTenant()->where('user_id', $this->member->id)->count();
        $this->assertSame($initialCount + 1, $newCount);
    }

    /** 5. Check-in fails gracefully when invalid token is provided */
    public function test_camera_scanner_checkin_fails_with_invalid_code(): void
    {
        $response = $this->actingAs($this->member)->postJson('/api/check-in', [
            'member_code' => 'INVALID-TOKEN-999999',
            'method' => 'qr_scan',
        ]);

        $response->assertStatus(404);
        $response->assertJson([
            'success' => false,
        ]);
    }

    /** 6. Member can toggle daily discipline habit tasks */
    public function test_member_can_toggle_daily_discipline_habit_task(): void
    {
        $task = \App\Models\Task::create([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'title' => 'Hit 3.0 Liters Hydration Goal',
            'task_date' => Carbon::today(),
            'is_completed' => false,
        ]);

        $response = $this->actingAs($this->member)->postJson('/api/tasks/toggle', [
            'task_id' => $task->id,
            'is_completed' => true,
        ]);

        $response->assertOk();
        $this->assertDatabaseHas('tasks', [
            'id' => $task->id,
            'is_completed' => true,
        ]);
    }
}
