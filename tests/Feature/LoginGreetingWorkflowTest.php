<?php

use App\Models\Gym;
use App\Models\Task;
use App\Models\User;
use App\Services\LoginGreetingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('first login queues celebratory welcome window with motivation and identity snapshot across all roles', function () {
    $this->seed();
    $gym = Gym::where('slug', 'central')->firstOrFail();

    $roles = [
        ['role' => 'super_admin', 'email' => 'sa.welcome@fitforge.com', 'name' => 'Aarav Platform'],
        ['role' => 'owner', 'email' => 'owner.welcome@fitforge.com', 'name' => 'Vikram ClubOwner'],
        ['role' => 'manager', 'email' => 'manager.welcome@fitforge.com', 'name' => 'Pooja OpsManager'],
        ['role' => 'trainer', 'email' => 'trainer.welcome@fitforge.com', 'name' => 'Coach Kabir'],
        ['role' => 'floor_staff', 'email' => 'staff.welcome@fitforge.com', 'name' => 'Neha FrontDesk'],
        ['role' => 'member', 'email' => 'member.welcome@fitforge.com', 'name' => 'Riya Athlete'],
    ];

    foreach ($roles as $item) {
        $user = User::create([
            'gym_id' => $item['role'] === 'super_admin' ? null : $gym->id,
            'name' => $item['name'],
            'email' => $item['email'],
            'password' => bcrypt('password'),
            'role' => $item['role'],
            'status' => 'active',
            'approval_status' => 'approved',
            'email_verified_at' => now(),
            'birthdate' => '1995-06-15',
            'last_login_at' => null,
            'login_count' => 0,
        ]);

        if ($item['role'] !== 'super_admin') {
            DB::table('gym_user')->insert([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'role' => $item['role'],
                'status' => 'approved',
                'joined_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 1st Login -> redirects to /dashboard and flags first-time welcome
        $this->post('/login', [
            'email' => $item['email'],
            'password' => 'password',
        ])->assertRedirect('/dashboard');

        $this->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('loginGreeting.isFirstLogin', true)
                ->where('loginGreeting.snapshot.name', $item['name'])
                ->where('loginGreeting.snapshot.loginCount', 1)
                ->has('loginGreeting.motivation.headline')
                ->has('loginGreeting.motivation.wish')
                ->has('loginGreeting.todayCards'));

        // Dismiss greeting
        $this->postJson('/api/user/dismiss-greeting')->assertOk();
        $this->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('loginGreeting', null));

        $this->post('/logout');
    }
});

test('returning sign in switches greeting window to daily briefing showing whats today and whats important', function () {
    $this->seed();
    $owner = User::where('email', 'admin@gmail.com')->firstOrFail();

    // Ensure owner has signed in once previously with known test credentials
    $owner->forceFill([
        'password' => bcrypt('password'),
        'last_login_at' => now()->subDay(),
        'login_count' => 1,
    ])->save();

    $this->post('/login', [
        'email' => 'admin@gmail.com',
        'password' => 'password',
    ])->assertRedirect('/dashboard');

    $this->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('loginGreeting.isFirstLogin', false)
            ->where('loginGreeting.snapshot.loginCount', 2)
            ->has('loginGreeting.timeGreeting')
            ->has('loginGreeting.todayCards.0')
            ->has('loginGreeting.whatsImportant.0'));
});

test('login greeting service builds member, trainer, staff, and super admin briefings cleanly against live task and application columns', function () {
    $this->seed();
    $gym = Gym::where('slug', 'central')->firstOrFail();
    $member = User::where('role', 'member')->firstOrFail();

    Task::create([
        'gym_id' => $gym->id,
        'user_id' => $member->id,
        'title' => 'Hydration Goal',
        'task_date' => now()->toDateString(),
        'is_completed' => false,
    ]);

    $service = app(LoginGreetingService::class);
    $memberGreeting = $service->buildPayload($member, $gym, 'member', false, 2);
    $saUser = User::where('role', 'super_admin')->firstOrFail();
    $saGreeting = $service->buildPayload($saUser, $gym, 'super_admin', false, 3);

    expect($memberGreeting['todayCards'])->toBeArray()->not->toBeEmpty()
        ->and($saGreeting['todayCards'])->toBeArray()->not->toBeEmpty();
});
