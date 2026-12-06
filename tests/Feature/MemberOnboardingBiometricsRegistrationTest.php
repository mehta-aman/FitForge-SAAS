<?php

use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\User;
use App\Modules\Biometrics\Services\FitnessMetricsService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('public fortify registration persists onboarding biometrics and hydrates profile on gym join', function () {
    $this->seed();
    $gym = Gym::where('status', 'active')->firstOrFail();

    $response = $this->post(route('register.store'), [
        'name' => 'Priya Sharma',
        'email' => 'priya.onboarding@example.com',
        'phone' => '+91 98111 22334',
        'password' => 'StrongPass#2026',
        'password_confirmation' => 'StrongPass#2026',
        'gender' => 'female',
        'date_of_birth' => '1997-04-12',
        'unit_preference' => 'metric',
        'height_cm' => 165,
        'weight_kg' => 60,
        'target_weight' => 56,
        'target_date' => now()->addMonths(3)->toDateString(),
        'fitness_goals' => 'Fat Loss / Leaning',
        'activity_level' => 'Moderately Active (3-5 days)',
        'body_fat_percentage' => 22.5,
        'chest_cm' => 88,
        'waist_cm' => 68,
        'hips_cm' => 94,
        'arms_cm' => 29,
        'thighs_cm' => 53,
        'emergency_contact_name' => 'Karan Sharma',
        'emergency_contact_phone' => '+91 98111 99887',
        'medical_conditions' => 'None',
        'city' => 'Bengaluru',
    ]);

    $response->assertRedirect(route('dashboard', absolute: false));

    $user = User::where('email', 'priya.onboarding@example.com')->firstOrFail();
    expect($user->gender)->toBe('female')
        ->and($user->birthdate)->toBe('1997-04-12')
        ->and($user->onboarding_biometrics)->toBeArray()
        ->and((float) $user->onboarding_biometrics['height_cm'])->toBe(165.0)
        ->and((float) $user->onboarding_biometrics['weight_kg'])->toBe(60.0);

    // Join facility after standalone registration: profile + baseline measurement hydrate automatically
    $this->actingAs($user)
        ->post("/api/member/gyms/{$gym->id}/request-join")
        ->assertRedirect();

    $profile = MemberProfile::withoutTenant()->where('user_id', $user->id)->firstOrFail();
    expect($profile->gender)->toBe('female')
        ->and($profile->fitness_goals)->toBe('Fat Loss / Leaning')
        ->and($profile->activity_level)->toBe('Moderately Active (3-5 days)')
        ->and((float) $profile->target_weight)->toBe(56.0)
        ->and($profile->city)->toBe('Bengaluru');

    $measurement = Measurement::withoutTenant()->where('user_id', $user->id)->firstOrFail();
    expect((float) $measurement->weight_kg)->toBe(60.0)
        ->and((float) $measurement->height_cm)->toBe(165.0)
        ->and((float) $measurement->waist_cm)->toBe(68.0)
        ->and((float) $measurement->chest_cm)->toBe(88.0)
        ->and((float) $measurement->body_fat_percentage)->toBe(22.5);
});

test('public gym portal enrollment creates full biometrics profile, baseline measurement, and calibrated calories', function () {
    $this->seed();
    $gym = Gym::where('slug', 'central')->firstOrFail();
    $package = Package::withoutTenant()->where('gym_id', $gym->id)->where('status', 'active')->firstOrFail();

    $dob = now()->subYears(32)->toDateString();

    $response = $this->post("/gym/{$gym->slug}/join", [
        'name' => 'Ananya Verma',
        'email' => 'ananya.portal@example.com',
        'phone' => '+91 99887 76655',
        'password' => 'AthletePass#99',
        'password_confirmation' => 'AthletePass#99',
        'gender' => 'female',
        'date_of_birth' => $dob,
        'unit_preference' => 'metric',
        'height_cm' => 168,
        'weight_kg' => 62,
        'target_weight' => 58,
        'fitness_goals' => 'Fat Loss / Leaning',
        'activity_level' => 'Very Active (6-7 training days)',
        'waist_cm' => 70,
        'body_fat_percentage' => 21,
        'package_id' => $package->id,
        'initial_deposit' => (float) $package->price,
        'payment_method' => 'UPI',
    ]);

    $response->assertRedirect();

    $user = User::where('email', 'ananya.portal@example.com')->firstOrFail();
    $profile = MemberProfile::withoutTenant()->where('user_id', $user->id)->firstOrFail();
    $measurement = Measurement::withoutTenant()->where('user_id', $user->id)->firstOrFail();

    expect($profile->gender)->toBe('female')
        ->and($profile->activity_level)->toBe('Very Active (6-7 training days)')
        ->and($profile->fitness_goals)->toBe('Fat Loss / Leaning')
        ->and((float) $measurement->weight_kg)->toBe(62.0)
        ->and((float) $measurement->height_cm)->toBe(168.0)
        ->and((float) $measurement->waist_cm)->toBe(70.0);

    $metrics = app(FitnessMetricsService::class);
    $expectedBmr = $metrics->calculateBmr(62.0, 168.0, 32, 'female');
    $expectedTdee = $metrics->calculateTdee($expectedBmr, 'Very Active (6-7 training days)');
    $expectedGoalCalories = (int) $metrics->calculateGoalCalories($expectedTdee, 'Fat Loss / Leaning');

    $this->actingAs($user)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('liveDatabase.memberNutrition.bmr', fn ($bmr) => round((float) $bmr, 2) === round($expectedBmr, 2))
            ->where('liveDatabase.memberNutrition.tdee', fn ($tdee) => (float) $tdee === (float) $expectedTdee)
            ->where('liveDatabase.memberNutrition.macros.calories', $expectedGoalCalories));
});

test('staff member registration persists full body measurements, birthday, and activity profile', function () {
    $this->seed();
    $owner = User::where('email', 'admin@gmail.com')->firstOrFail();
    $gym = Gym::where('slug', 'central')->firstOrFail();
    $package = Package::withoutTenant()->where('gym_id', $gym->id)->where('status', 'active')->firstOrFail();

    $this->actingAs($owner)
        ->post('/api/members', [
            'name' => 'Rohan Kapoor',
            'email' => 'rohan.staff@example.com',
            'phone' => '+91 90000 11223',
            'gender' => 'male',
            'date_of_birth' => '1994-08-19',
            'unit_preference' => 'metric',
            'height_cm' => 181,
            'weight_kg' => 82,
            'target_weight' => 78,
            'fitness_goals' => 'Strength & Powerlifting',
            'activity_level' => 'Very Active (6-7 training days)',
            'body_fat_percentage' => 14.5,
            'chest_cm' => 104,
            'waist_cm' => 81,
            'hips_cm' => 97,
            'arms_cm' => 38,
            'thighs_cm' => 60,
            'emergency_contact_name' => 'Meera Kapoor',
            'emergency_contact_phone' => '+91 90000 44556',
            'medical_conditions' => 'Mild left knee meniscus history',
            'city' => 'Delhi',
            'package_id' => $package->id,
            'paid_amount' => (float) $package->price,
            'payment_method' => 'Card',
        ])
        ->assertRedirect();

    $member = User::where('email', 'rohan.staff@example.com')->firstOrFail();
    $profile = MemberProfile::withoutTenant()->where('user_id', $member->id)->firstOrFail();
    $measurement = Measurement::withoutTenant()->where('user_id', $member->id)->firstOrFail();

    expect($member->gender)->toBe('male')
        ->and($member->birthdate)->toBe('1994-08-19')
        ->and($profile->fitness_goals)->toBe('Strength & Powerlifting')
        ->and($profile->activity_level)->toBe('Very Active (6-7 training days)')
        ->and($profile->emergency_contact_name)->toBe('Meera Kapoor')
        ->and($profile->medical_conditions)->toBe('Mild left knee meniscus history')
        ->and((float) $measurement->chest_cm)->toBe(104.0)
        ->and((float) $measurement->waist_cm)->toBe(81.0)
        ->and((float) $measurement->arms_cm)->toBe(38.0)
        ->and((float) $measurement->thighs_cm)->toBe(60.0);
});

test('gym owner registration saves owner birthdate and gender onto users table', function () {
    $this->seed();

    $this->post('/register-gym', [
        'name' => 'Apex Iron Club',
        'slug' => 'apex-iron-club',
        'currency_symbol' => '₹',
        'owner_name' => 'Devendra Rao',
        'owner_email' => 'devendra.owner@example.com',
        'password' => 'OwnerPass#2026',
        'password_confirmation' => 'OwnerPass#2026',
        'owner_phone' => '+91 98222 33445',
        'owner_birthdate' => '1991-11-05',
        'owner_gender' => 'male',
    ])->assertRedirect();

    $owner = User::where('email', 'devendra.owner@example.com')->firstOrFail();
    expect($owner->birthdate)->toBe('1991-11-05')
        ->and($owner->gender)->toBe('male');
});

test('existing users without a birthday can save birthdate via quick endpoint and member editor', function () {
    $this->seed();
    $owner = User::where('email', 'admin@gmail.com')->firstOrFail();
    $owner->update(['birthdate' => null]);

    $this->actingAs($owner)
        ->patch('/api/user/birthdate', ['birthdate' => '1989-02-28'])
        ->assertRedirect();

    expect($owner->fresh()->birthdate)->toBe('1989-02-28');

    $member = User::where('role', 'member')->where('gym_id', $owner->gym_id)->firstOrFail();
    $this->actingAs($owner)
        ->put("/api/members/{$member->id}", [
            'name' => $member->name,
            'phone' => $member->phone,
            'gender' => 'female',
            'date_of_birth' => '1996-07-14',
            'height' => '170 cm',
            'weight' => '64 kg',
        ])
        ->assertRedirect();

    $profile = MemberProfile::withoutTenant()->where('user_id', $member->id)->firstOrFail();
    expect($member->fresh()->birthdate)->toBe('1996-07-14')
        ->and($profile->date_of_birth?->format('Y-m-d'))->toBe('1996-07-14');
});
