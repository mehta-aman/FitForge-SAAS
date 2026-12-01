<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('unified login screen renders with inertia component', function () {
    $response = $this->get('/login');

    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('auth/login')
    );
});

test('owner logs in and accesses executive dashboard', function () {
    $owner = User::firstOrCreate(
        ['email' => 'owner@fitforge.com'],
        ['name' => 'Vikram Malhotra', 'role' => 'owner', 'password' => bcrypt('password'), 'email_verified_at' => now()]
    );

    $response = $this->post('/login', [
        'email' => 'owner@fitforge.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($owner);
    $response->assertRedirect('/dashboard');

    $dashboardResponse = $this->actingAs($owner)->get('/dashboard');
    $dashboardResponse->assertOk();
    $dashboardResponse->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.role', 'owner')
    );
});

test('manager logs in and accesses manager operations console with option a shield', function () {
    $manager = User::firstOrCreate(
        ['email' => 'manager@fitforge.com'],
        ['name' => 'Pooja Sharma', 'role' => 'manager', 'password' => bcrypt('password'), 'email_verified_at' => now()]
    );

    $response = $this->post('/login', [
        'email' => 'manager@fitforge.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($manager);
    $response->assertRedirect('/dashboard');

    $dashboardResponse = $this->actingAs($manager)->get('/dashboard');
    $dashboardResponse->assertOk();
    $dashboardResponse->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.role', 'manager')
    );
});

test('trainer logs in and accesses coach hub', function () {
    $trainer = User::firstOrCreate(
        ['email' => 'trainer@fitforge.com'],
        ['name' => 'Rohan Verma', 'role' => 'trainer', 'password' => bcrypt('password'), 'email_verified_at' => now()]
    );

    $response = $this->post('/login', [
        'email' => 'trainer@fitforge.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($trainer);
    $response->assertRedirect('/dashboard');

    $dashboardResponse = $this->actingAs($trainer)->get('/dashboard');
    $dashboardResponse->assertOk();
    $dashboardResponse->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.role', 'trainer')
    );
});

test('member logs in and accesses athlete performance portal', function () {
    $member = User::firstOrCreate(
        ['email' => 'member@fitforge.com'],
        ['name' => 'Sarah Connor', 'password' => bcrypt('password'), 'email_verified_at' => now()]
    );

    $response = $this->post('/login', [
        'email' => 'member@fitforge.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($member);
    $response->assertRedirect('/dashboard');

    $dashboardResponse = $this->actingAs($member)->get('/dashboard');
    $dashboardResponse->assertOk();
    $dashboardResponse->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.role', 'member')
    );
});

test('superadmin logs in and accesses multi-tenant platform console', function () {
    $superadmin = User::firstOrCreate(
        ['email' => 'superadmin@fitforge.com'],
        ['name' => 'Antigravity SuperAdmin', 'role' => 'super_admin', 'password' => bcrypt('password'), 'email_verified_at' => now()]
    );

    $response = $this->post('/login', [
        'email' => 'superadmin@fitforge.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($superadmin);
    $response->assertRedirect('/dashboard');

    $dashboardResponse = $this->actingAs($superadmin)->get('/dashboard');
    $dashboardResponse->assertOk();
    $dashboardResponse->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.role', 'super_admin')
    );
});
