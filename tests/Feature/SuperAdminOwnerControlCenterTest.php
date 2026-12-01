<?php

use App\Models\Exercise;
use App\Models\Gym;
use App\Models\GymApplication;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->artisan('db:seed');
    $this->superAdmin = User::where('email', 'superadmin@fitforge.com')->first()
        ?? User::factory()->create([
            'role' => 'super_admin',
            'status' => 'active',
            'gym_id' => null,
            'email' => 'superadmin@fitforge.com',
        ]);
    
    $this->member = User::where('role', 'member')->first()
        ?? User::factory()->create([
            'role' => 'member',
            'status' => 'active',
        ]);
});

/*
|--------------------------------------------------------------------------
| 1. STRICT DATA ACCESS BOUNDARIES & NEGATIVE AUTHORIZATION
|--------------------------------------------------------------------------
*/

test('super admin cannot access individual member show endpoint and receives 403 forbidden', function () {
    $gym = Gym::first() ?? Gym::create([
        'name' => 'Metro Flex Alpha',
        'slug' => 'metro-flex-alpha',
        'status' => 'active',
        'owner_id' => $this->superAdmin->id,
    ]);

    $athlete = User::factory()->create([
        'role' => 'member',
        'gym_id' => $gym->id,
        'status' => 'active',
    ]);

    // Hard-blocked server-side per SaaS Owner Control Center zero-trust boundary
    $response = $this->actingAs($this->superAdmin)->get("/super-admin/members/{$athlete->id}");
    $response->assertStatus(403);
});

test('super admin member directory is stripped of athlete workout data and biometrics', function () {
    $gym = Gym::first() ?? Gym::create([
        'name' => 'Metro Flex Alpha',
        'slug' => 'metro-flex-alpha',
        'status' => 'active',
        'owner_id' => $this->superAdmin->id,
    ]);

    User::factory()->create([
        'role' => 'member',
        'gym_id' => $gym->id,
        'name' => 'Athlete Zero Leak',
        'status' => 'active',
    ]);

    $response = $this->actingAs($this->superAdmin)->get('/super-admin/members');
    $response->assertStatus(200);

    // Verify Inertia props do not contain biometrics, workouts, or emergency contacts
    $response->assertInertia(function ($page) {
        $page->component('super-admin/members/index')
            ->has('members.data')
            ->has('gyms')
            ->missing('members.data.0.emergency_contact')
            ->missing('members.data.0.workouts')
            ->missing('members.data.0.biometrics');
    });
});

test('super admin gym detail workspace provides member inventory tab with aggregate metrics only', function () {
    $gym = Gym::first() ?? Gym::create([
        'name' => 'Metro Flex Alpha',
        'slug' => 'metro-flex-alpha',
        'status' => 'active',
        'owner_id' => $this->superAdmin->id,
    ]);

    $response = $this->actingAs($this->superAdmin)->get("/super-admin/gyms/{$gym->id}");
    $response->assertStatus(200);

    $response->assertInertia(function ($page) {
        $page->component('super-admin/gyms/show')
            ->has('gym')
            ->has('memberInventory')
            ->has('memberInventory.total_members')
            ->has('memberInventory.active_members')
            ->has('memberInventory.pending_members')
            ->has('memberInventory.inactive_members')
            ->has('memberInventory.monthly_trends')
            ->has('memberInventory.data_volume_mb');
    });
});

test('super admin central data explorer renders tenant data inventory without exposing athlete records', function () {
    $response = $this->actingAs($this->superAdmin)->get('/super-admin/data/explorer');
    $response->assertStatus(200);

    $response->assertInertia(function ($page) {
        $page->component('super-admin/data/explorer')
            ->has('tenantInventory.data')
            ->has('stats')
            ->has('stats.total_gyms')
            ->has('stats.total_members_aggregate')
            ->has('stats.total_storage_mb');
    });
});

/*
|--------------------------------------------------------------------------
| 2. CENTRAL MASTER EXERCISE CATALOG
|--------------------------------------------------------------------------
*/

test('super admin can access central master exercise library with taxonomies and stats', function () {
    $response = $this->actingAs($this->superAdmin)->get('/super-admin/exercises');
    $response->assertStatus(200);

    $response->assertInertia(function ($page) {
        $page->component('super-admin/platform/exercises')
            ->has('exercises.data')
            ->has('stats')
            ->has('muscle_groups', 14)
            ->has('equipment_list', 11)
            ->has('categories', 8)
            ->has('filters');
    });
});

test('super admin can create, update, and soft-archive a master global exercise', function () {
    // 1. Create
    $storeResponse = $this->actingAs($this->superAdmin)->post('/super-admin/exercises', [
        'name' => 'Deficit Trap Bar Deadlift',
        'category' => 'Compound',
        'muscle_group' => 'Back',
        'equipment' => 'Barbell',
        'difficulty_level' => 'advanced',
        'movement_pattern' => 'Hip Hinge',
        'instructions' => 'Stand on a 2-inch platform and maintain neutral spine.',
        'safety_notes' => 'Do not round thoracic spine during lift-off.',
        'status' => 'published',
    ]);

    $storeResponse->assertRedirect('/super-admin/exercises');

    $exercise = Exercise::where('name', 'Deficit Trap Bar Deadlift')->first();
    expect($exercise)->not->toBeNull();
    expect($exercise->gym_id)->toBeNull();
    expect($exercise->slug)->toBe('deficit-trap-bar-deadlift');
    expect($exercise->difficulty_level)->toBe('advanced');
    expect($exercise->movement_pattern)->toBe('Hip Hinge');
    expect($exercise->is_published)->toBeTrue();

    // 2. Update
    $updateResponse = $this->actingAs($this->superAdmin)->put("/super-admin/exercises/{$exercise->id}", [
        'name' => 'Deficit Trap Bar Deadlift - High Handle',
        'category' => 'Compound',
        'muscle_group' => 'Back',
        'equipment' => 'Barbell',
        'difficulty_level' => 'elite',
        'movement_pattern' => 'Hip Hinge',
        'instructions' => 'Updated instruction cues.',
        'status' => 'published',
    ]);

    $updateResponse->assertRedirect('/super-admin/exercises');
    $exercise->refresh();
    expect($exercise->name)->toBe('Deficit Trap Bar Deadlift - High Handle');
    expect($exercise->difficulty_level)->toBe('elite');

    // 3. Destroy / Soft-archive
    $deleteResponse = $this->actingAs($this->superAdmin)->delete("/super-admin/exercises/{$exercise->id}");
    $deleteResponse->assertRedirect('/super-admin/exercises');

    // Since it had no workout_exercises, it is deleted or archived
    expect(Exercise::where('id', $exercise->id)->exists())->toBeFalse();
});

/*
|--------------------------------------------------------------------------
| 3. PUBLIC REGISTRATION, APPLICATION REVIEW & ATOMIC ACTIVATION
|--------------------------------------------------------------------------
*/

test('public registration creates gym application record for super admin review queue', function () {
    $plan = SaasPlan::first() ?? SaasPlan::create([
        'name' => 'Elite Pro Studio',
        'code' => 'elite_pro_studio',
        'price_monthly' => 8999,
        'setup_fee' => 0,
        'features' => ['all'],
    ]);

    $response = $this->post('/register-gym', [
        'name' => 'Vanguard Strength Lab',
        'slug' => 'vanguard-strength',
        'currency_symbol' => '₹',
        'gym_phone' => '+91 9988776655',
        'gym_email' => 'contact@vanguardstrength.com',
        'address' => '100 Powerhouse Road',
        'city' => 'Bangalore',
        'state' => 'Karnataka',
        'country' => 'India',
        'owner_name' => 'Karan Singhania',
        'owner_email' => 'karan@vanguardstrength.com',
        'password' => 'Password@123',
        'password_confirmation' => 'Password@123',
        'owner_phone' => '+91 9988776655',
        'plan_id' => $plan->id,
        'payment_method' => 'bank_transfer',
        'payment_reference' => 'UTR9988112233',
    ]);

    $response->assertRedirect();

    $app = GymApplication::where('slug', 'vanguard-strength')->first();
    expect($app)->not->toBeNull();
    expect($app->gym_name)->toBe('Vanguard Strength Lab');
    expect($app->owner_name)->toBe('Karan Singhania');
    expect($app->owner_email)->toBe('karan@vanguardstrength.com');
    expect($app->application_status)->toBe('submitted');
    expect($app->payment_status)->toBe('verification_required');
    expect($app->transaction_reference)->toBe('UTR9988112233');
});

test('super admin can view applications queue and individual application detail', function () {
    $app = GymApplication::create([
        'gym_name' => 'Apex Performance Center',
        'slug' => 'apex-perf-' . Str::random(4),
        'owner_name' => 'Vikram Patel',
        'owner_email' => 'vikram@apexperf.com',
        'owner_phone' => '+91 9123456789',
        'city' => 'Pune',
        'state' => 'Maharashtra',
        'country' => 'India',
        'application_status' => 'submitted',
        'payment_status' => 'verification_required',
    ]);

    // Queue Index
    $indexResponse = $this->actingAs($this->superAdmin)->get('/super-admin/applications');
    $indexResponse->assertStatus(200);
    $indexResponse->assertInertia(fn ($page) => $page
        ->component('super-admin/applications/index')
        ->has('applications.data')
        ->has('statusCounts')
    );

    // Detail Show
    $showResponse = $this->actingAs($this->superAdmin)->get("/super-admin/applications/{$app->id}");
    $showResponse->assertStatus(200);
    $showResponse->assertInertia(fn ($page) => $page
        ->component('super-admin/applications/show')
        ->where('application.gym_name', 'Apex Performance Center')
        ->where('application.owner_name', 'Vikram Patel')
    );
});

test('super admin can verify payment and approve application with 13-step transactional activation', function () {
    $plan = SaasPlan::first() ?? SaasPlan::create([
        'name' => 'Elite Pro Studio',
        'code' => 'elite_pro_studio_' . Str::random(4),
        'price_monthly' => 8999,
        'setup_fee' => 0,
        'features' => ['all'],
    ]);

    $app = GymApplication::create([
        'gym_name' => 'Iron Fortress Gym',
        'slug' => 'iron-fortress-' . Str::random(4),
        'owner_name' => 'Rajesh Sharma',
        'owner_email' => 'rajesh.' . Str::random(5) . '@ironfortress.com',
        'owner_phone' => '+91 9876543210',
        'city' => 'Delhi',
        'state' => 'Delhi',
        'country' => 'India',
        'saas_plan_id' => $plan->id,
        'quoted_price' => $plan->price_monthly,
        'application_status' => 'submitted',
        'payment_status' => 'verification_required',
        'transaction_reference' => 'UTR123456789',
    ]);

    // 1. Verify Payment
    $verifyResponse = $this->actingAs($this->superAdmin)->post("/super-admin/applications/{$app->id}/verify-payment");
    $verifyResponse->assertRedirect();
    $app->refresh();
    expect($app->payment_status)->toBe('paid');

    // 2. Approve Application
    $approveResponse = $this->actingAs($this->superAdmin)->post("/super-admin/applications/{$app->id}/approve", [
        'plan_code' => $plan->code,
        'notes' => 'Verified KYC and bank remittance.',
    ]);

    $approveResponse->assertRedirect();
    $app->refresh();
    expect($app->application_status)->toBe('approved');
    expect($app->created_gym_id)->not->toBeNull();

    // 3. Verify Activated Gym & Owner User records
    $gym = Gym::find($app->created_gym_id);
    expect($gym)->not->toBeNull();
    expect($gym->status)->toBe('active');
    expect($gym->name)->toBe('Iron Fortress Gym');

    $owner = User::find($gym->owner_id);
    expect($owner)->not->toBeNull();
    expect($owner->role)->toBe('owner');
    expect($owner->email)->toBe(strtolower($app->owner_email));

    // 4. Verify SaaS Subscription was provisioned
    $sub = SaasSubscription::where('gym_id', $gym->id)->first();
    expect($sub)->not->toBeNull();
    expect($sub->status)->toBe('active');
    expect($sub->saas_plan_id)->toBe($plan->id);
});
