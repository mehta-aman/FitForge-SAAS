<?php

use App\Http\Controllers\MemberHabitController;
use App\Models\Attendance;
use App\Models\Gym;
use App\Models\MemberHabit;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('member dashboard seeds persistent daily habits and computes adherence report and weekly checkins', function () {
    $this->seed();
    $gym = Gym::where('slug', 'central')->firstOrFail();
    $member = User::where('role', 'member')->where('gym_id', $gym->id)->firstOrFail();

    Attendance::create([
        'gym_id' => $gym->id,
        'user_id' => $member->id,
        'check_in_time' => now(),
        'method' => 'qr_scan',
        'status' => 'active_on_floor',
    ]);

    $this->actingAs($member)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('liveDatabase.memberTasks', 5)
            ->has('liveDatabase.memberHabits', 5)
            ->has('liveDatabase.memberHabitReport.dailyBreakdown', 7)
            ->has('liveDatabase.weekCheckInDates', 1));
});

test('member can add, edit, toggle, delete, and report custom database habits with ownership isolation', function () {
    $this->seed();
    $gym = Gym::where('slug', 'central')->firstOrFail();
    $member = User::where('role', 'member')->where('gym_id', $gym->id)->firstOrFail();

    $otherMember = User::factory()->create([
        'gym_id' => $gym->id,
        'role' => 'member',
        'status' => 'active',
        'approval_status' => 'approved',
    ]);
    DB::table('gym_user')->insert([
        'gym_id' => $gym->id,
        'user_id' => $otherMember->id,
        'role' => 'member',
        'status' => 'approved',
        'joined_at' => now(),
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    // 1. Add custom habit
    $createRes = $this->actingAs($member)
        ->postJson('/api/member/habits', [
            'title' => 'Creatine 5g Daily',
            'category' => 'nutrition',
            'target_label' => '5g / day',
        ])
        ->assertCreated();

    $habitId = $createRes->json('habit.id');
    $habit = MemberHabit::withoutTenant()->findOrFail($habitId);
    $todayTask = Task::withoutTenant()->where('habit_id', $habitId)->firstOrFail();

    expect($habit->title)->toBe('Creatine 5g Daily')
        ->and($todayTask->is_completed)->toBeFalse();

    // 2. Toggle today's habit completion & verify report reflects it
    $this->actingAs($member)
        ->postJson('/api/tasks/toggle', [
            'task_id' => $todayTask->id,
            'is_completed' => true,
        ])
        ->assertOk();

    $report = app(MemberHabitController::class)->buildHabitReport($member, $gym);
    expect($report['totalCompleted30d'])->toBeGreaterThanOrEqual(1);

    // 3. Edit habit title and pause it
    $this->actingAs($member)
        ->putJson("/api/member/habits/{$habitId}", [
            'title' => 'Creatine Monohydrate 5g',
            'is_active' => false,
        ])
        ->assertOk();

    expect($habit->fresh()->title)->toBe('Creatine Monohydrate 5g')
        ->and($habit->fresh()->is_active)->toBeFalse();

    // 4. Other member cannot modify or delete this habit
    $this->actingAs($otherMember)
        ->putJson("/api/member/habits/{$habitId}", ['title' => 'Hacked'])
        ->assertForbidden();

    $this->actingAs($otherMember)
        ->deleteJson("/api/member/habits/{$habitId}")
        ->assertForbidden();

    // 5. Owner deletes custom habit cleanly while completed historical task log remains intact
    $this->actingAs($member)
        ->deleteJson("/api/member/habits/{$habitId}")
        ->assertOk();

    expect(MemberHabit::withoutTenant()->find($habitId))->toBeNull()
        ->and($todayTask->fresh()->is_completed)->toBeTrue();
});
