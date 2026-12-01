<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MemberProfileUpdateTest extends TestCase
{
    use RefreshDatabase;

    protected Gym $gym;
    protected User $owner;
    protected User $member;
    protected MemberProfile $profile;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');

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

        $this->member = User::factory()->create([
            'role' => 'member',
            'status' => 'active',
            'approval_status' => 'approved',
            'gym_id' => $this->gym->id,
            'name' => 'Aman Mehta',
            'email' => 'atul@gmail.com',
            'phone' => '9983665673',
            'gender' => 'male',
            'birthdate' => '2002-01-23',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'role' => 'member',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->profile = MemberProfile::create([
            'gym_id' => $this->gym->id,
            'user_id' => $this->member->id,
            'member_code' => 'FF-00001',
            'qr_checkin_token' => 'QR-TOKEN-00001',
            'first_name' => 'Aman',
            'last_name' => 'Mehta',
            'date_of_birth' => '2002-01-23',
            'gender' => 'male',
            'height' => '178.00',
            'fitness_goals' => 'Muscle Gain (Hypertrophy Split)',
            'activity_level' => 'Very Active (6-7 training days)',
            'unit_preference' => 'metric',
            'target_weight' => '80.00',
            'target_date' => '2027-01-03',
            'emergency_contact_name' => 'Umesh Mehta',
            'emergency_contact_phone' => '9950506514',
            'city' => 'Manglwad',
            'state' => 'Rajasthan',
            'address' => 'Mehta Restaurant',
        ]);
    }

    public function test_member_can_update_extended_profile_details(): void
    {
        $response = $this->actingAs($this->member)
            ->post('/settings/profile', [
                'first_name' => 'Aman',
                'last_name' => 'Mehta Updated',
                'email' => 'atul.updated@gmail.com',
                'phone' => '9983665699',
                'date_of_birth' => '2002-01-23',
                'gender' => 'Male',
                'height' => '180.50',
                'fitness_goals' => 'Fat Loss / Leaning',
                'activity_level' => 'Extremely Active / Athlete',
                'unit_preference' => 'Metric (kg, cm)',
                'target_weight' => '75.00',
                'target_date' => '2027-06-15',
                'emergency_contact_name' => 'Umesh Mehta Sr.',
                'emergency_contact_phone' => '9950506500',
                'city' => 'Udaipur',
                'state' => 'Rajasthan',
                'address' => 'Lake City Boulevard 42',
                'redirect_to' => '/workspace/member?tab=profile',
            ]);

        $response->assertSessionHasNoErrors();
        $response->assertRedirect('/workspace/member?tab=profile');

        // Verify User was synchronized
        $this->member->refresh();
        $this->assertSame('Aman Mehta Updated', $this->member->name);
        $this->assertSame('atul.updated@gmail.com', $this->member->email);
        $this->assertSame('9983665699', $this->member->phone);
        $this->assertSame('male', $this->member->gender);

        // Verify MemberProfile was synchronized
        $this->profile->refresh();
        $this->assertSame('Aman', $this->profile->first_name);
        $this->assertSame('Mehta Updated', $this->profile->last_name);
        $this->assertSame('180.50', $this->profile->height);
        $this->assertSame('Fat Loss / Leaning', $this->profile->fitness_goals);
        $this->assertSame('Extremely Active / Athlete', $this->profile->activity_level);
        $this->assertSame('metric', $this->profile->unit_preference);
        $this->assertSame('75.00', $this->profile->target_weight);
        $this->assertSame('2027-06-15', $this->profile->target_date->format('Y-m-d'));
        $this->assertSame('Umesh Mehta Sr.', $this->profile->emergency_contact_name);
        $this->assertSame('9950506500', $this->profile->emergency_contact_phone);
        $this->assertSame('Udaipur', $this->profile->city);
        $this->assertSame('Rajasthan', $this->profile->state);
        $this->assertSame('Lake City Boulevard 42', $this->profile->address);
    }

    public function test_member_can_upload_avatar_image(): void
    {
        $fakeImage = UploadedFile::fake()->image('profile_photo.jpg', 600, 600);

        $response = $this->actingAs($this->member)
            ->post('/settings/profile', [
                'first_name' => 'Aman',
                'last_name' => 'Mehta',
                'email' => 'atul@gmail.com',
                'phone' => '9983665673',
                'avatar' => $fakeImage,
            ]);

        $response->assertSessionHasNoErrors();

        $this->member->refresh();
        $this->assertNotNull($this->member->avatar_url);
        $this->assertStringContainsString('/storage/avatars/', $this->member->avatar_url);

        // Verify file was saved in avatars disk
        $filename = basename($this->member->avatar_url);
        Storage::disk('public')->assertExists('avatars/' . $filename);
    }

    public function test_avatar_upload_rejects_non_image_files(): void
    {
        $fakeFile = UploadedFile::fake()->create('document.pdf', 1000);

        $response = $this->actingAs($this->member)
            ->post('/settings/profile', [
                'first_name' => 'Aman',
                'last_name' => 'Mehta',
                'email' => 'atul@gmail.com',
                'avatar' => $fakeFile,
            ]);

        $response->assertSessionHasErrors(['avatar']);
    }

    public function test_dashboard_workspace_passes_extended_member_profile_payload(): void
    {
        $response = $this->actingAs($this->member)->get('/dashboard');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->has('liveDatabase.memberProfile', fn (Assert $profile) => $profile
                ->where('first_name', 'Aman')
                ->where('last_name', 'Mehta')
                ->where('height', '178.00')
                ->where('activity_level', 'Very Active (6-7 training days)')
                ->where('unit_preference', 'metric')
                ->where('target_weight', '80.00')
                ->where('target_date', '2027-01-03')
                ->where('city', 'Manglwad')
                ->where('state', 'Rajasthan')
                ->where('address', 'Mehta Restaurant')
                ->etc()
            )
        );
    }

    public function test_member_profile_component_contains_subtabs_and_workout_split_presets(): void
    {
        $filePath = resource_path('js/pages/workspaces/member/member-profile.tsx');
        $this->assertFileExists($filePath);

        $content = file_get_contents($filePath);

        // Verify the 5 subtabs exist
        $this->assertStringContainsString("'overview'", $content);
        $this->assertStringContainsString("'profile_info'", $content);
        $this->assertStringContainsString("'workout_routine'", $content);
        $this->assertStringContainsString("'body_measurements'", $content);
        $this->assertStringContainsString("'fitness_matrices'", $content);

        // Verify split preset bundles exist in profile or imported preset config
        $presetPath = resource_path('js/config/workout-split-presets.ts');
        $presetContent = file_exists($presetPath) ? file_get_contents($presetPath) : '';
        $combinedContent = $content . "\n" . $presetContent;

        $this->assertStringContainsString('Push / Pull / Legs (PPL)', $combinedContent);
        $this->assertStringContainsString('Upper / Lower Split', $combinedContent);
        $this->assertStringContainsString('Arnold Golden Era Split', $combinedContent);
        $this->assertStringContainsString('Classic Body-Part "Bro Split"', $combinedContent);
        $this->assertStringContainsString('Full Body 3-Day Foundational', $combinedContent);

        // Verify 7-day schedule with rest days
        $this->assertStringContainsString('Active Recovery & Systemic Rest', $combinedContent);
        $this->assertStringContainsString('isRest', $combinedContent);
    }
}
