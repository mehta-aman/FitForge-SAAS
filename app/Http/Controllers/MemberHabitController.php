<?php

namespace App\Http\Controllers;

use App\Models\Gym;
use App\Models\MemberHabit;
use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class MemberHabitController extends Controller
{
    /**
     * Starter habit definitions seeded once per member facility enrollment.
     *
     * @var array<int, array{title: string, category: string, target_label: string}>
     */
    public const DEFAULT_HABITS = [
        ['title' => 'Hit 3.0 Liters Hydration Goal', 'category' => 'hydration', 'target_label' => '3.0 L / day'],
        ['title' => "Complete Today's Scheduled Training Split", 'category' => 'training', 'target_label' => '1 session'],
        ['title' => 'Post-Workout Protein & Nutrient Timing', 'category' => 'nutrition', 'target_label' => 'Within 60m'],
        ['title' => '10-Minute Mobility & Hip Flexor Stretch', 'category' => 'mobility', 'target_label' => '10 mins'],
        ['title' => '8 Hours Restorative Sleep Target', 'category' => 'sleep', 'target_label' => '8 hrs'],
    ];

    /**
     * Ensure member has habit templates initialized in the database.
     *
     * @return Collection<int, MemberHabit>
     */
    public function ensureSeededForUser(User $user, Gym $gym): Collection
    {
        $existing = MemberHabit::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        if ($existing->isNotEmpty()) {
            return $existing;
        }

        foreach (self::DEFAULT_HABITS as $index => $def) {
            MemberHabit::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'title' => $def['title'],
                'category' => $def['category'],
                'target_label' => $def['target_label'],
                'is_active' => true,
                'sort_order' => $index + 1,
            ]);
        }

        return MemberHabit::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    /**
     * Synchronize today's Task checklist records against active MemberHabit templates.
     *
     * @return array<int, array<string, mixed>>
     */
    public function syncTodayTasksForUser(User $user, Gym $gym): array
    {
        $habits = $this->ensureSeededForUser($user, $gym);
        $activeHabits = $habits->where('is_active', true)->values();
        $today = Carbon::today();

        $todayTasks = Task::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->whereDate('task_date', $today)
            ->get();

        $synced = [];

        foreach ($activeHabits as $habit) {
            $task = $todayTasks->firstWhere('habit_id', $habit->id)
                ?? $todayTasks->firstWhere('title', $habit->title);

            if (! $task) {
                $task = Task::create([
                    'gym_id' => $gym->id,
                    'user_id' => $user->id,
                    'habit_id' => $habit->id,
                    'title' => $habit->title,
                    'task_date' => $today,
                    'is_completed' => false,
                ]);
            } elseif ($task->habit_id !== $habit->id || $task->title !== $habit->title) {
                $task->update([
                    'habit_id' => $habit->id,
                    'title' => $habit->title,
                ]);
            }

            $synced[] = [
                'id' => $task->id,
                'habit_id' => $habit->id,
                'title' => $habit->title,
                'category' => $habit->category,
                'target_label' => $habit->target_label,
                'is_completed' => (bool) $task->is_completed,
            ];
        }

        return $synced;
    }

    /**
     * Build database-backed historical adherence analytics for habit reports.
     *
     * @return array<string, mixed>
     */
    public function buildHabitReport(User $user, Gym $gym): array
    {
        $habits = $this->ensureSeededForUser($user, $gym);
        $today = Carbon::today();
        $weekStart = (clone $today)->subDays(6);
        $monthStart = (clone $today)->subDays(29);

        $monthLogs = Task::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->whereDate('task_date', '>=', $monthStart)
            ->whereDate('task_date', '<=', $today)
            ->get();

        $weekLogs = $monthLogs->filter(
            fn (Task $t) => Carbon::parse($t->task_date)->gte($weekStart)
        );

        $weeklyTotal = $weekLogs->count();
        $weeklyCompleted = $weekLogs->where('is_completed', true)->count();
        $monthlyTotal = $monthLogs->count();
        $monthlyCompleted = $monthLogs->where('is_completed', true)->count();

        $dailyBreakdown = [];
        for ($i = 6; $i >= 0; $i--) {
            $d = (clone $today)->subDays($i);
            $dateStr = $d->toDateString();
            $dayTasks = $weekLogs->filter(
                fn (Task $t) => Carbon::parse($t->task_date)->toDateString() === $dateStr
            );
            $dayDone = $dayTasks->where('is_completed', true)->count();
            $dayTotal = $dayTasks->count();

            $dailyBreakdown[] = [
                'date' => $dateStr,
                'day' => $d->format('D'),
                'completed' => $dayDone,
                'total' => $dayTotal,
                'pct' => $dayTotal > 0 ? (int) round(($dayDone / $dayTotal) * 100) : 0,
            ];
        }

        $perHabitStats = $habits->map(function (MemberHabit $habit) use ($monthLogs) {
            $logs = $monthLogs->filter(
                fn (Task $t) => (int) $t->habit_id === (int) $habit->id || $t->title === $habit->title
            );
            $total = $logs->count();
            $done = $logs->where('is_completed', true)->count();

            return [
                'id' => $habit->id,
                'title' => $habit->title,
                'category' => $habit->category,
                'target_label' => $habit->target_label,
                'is_active' => (bool) $habit->is_active,
                'sort_order' => $habit->sort_order,
                'completed_30d' => $done,
                'logged_30d' => $total,
                'adherence_pct' => $total > 0 ? (int) round(($done / $total) * 100) : 0,
            ];
        })->values()->all();

        return [
            'weeklyCompletionPct' => $weeklyTotal > 0 ? (int) round(($weeklyCompleted / $weeklyTotal) * 100) : 0,
            'monthlyCompletionPct' => $monthlyTotal > 0 ? (int) round(($monthlyCompleted / $monthlyTotal) * 100) : 0,
            'totalCompleted30d' => $monthlyCompleted,
            'totalLogged30d' => $monthlyTotal,
            'activeHabitsCount' => $habits->where('is_active', true)->count(),
            'dailyBreakdown' => $dailyBreakdown,
            'habits' => $perHabitStats,
        ];
    }

    /**
     * Store a new customizable daily habit for the authenticated member.
     */
    public function store(Request $request): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            abort(401);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'in:hydration,training,nutrition,mobility,sleep,discipline'],
            'target_label' => ['nullable', 'string', 'max:100'],
        ]);

        $gym = Gym::find($user->gym_id) ?? app(DashboardController::class)->resolveActiveGym($request);
        $maxOrder = (int) MemberHabit::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->max('sort_order');

        $habit = MemberHabit::create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'title' => trim($validated['title']),
            'category' => $validated['category'] ?? 'discipline',
            'target_label' => ! empty($validated['target_label']) ? trim((string) $validated['target_label']) : null,
            'is_active' => true,
            'sort_order' => $maxOrder + 1,
        ]);

        Task::create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'habit_id' => $habit->id,
            'title' => $habit->title,
            'task_date' => Carbon::today(),
            'is_completed' => false,
        ]);

        if ($request->wantsJson()) {
            return response()->json(['success' => true, 'habit' => $habit], 201);
        }

        return redirect()->back()->with('success', 'Daily habit added.');
    }

    /**
     * Update an existing habit template (rename, change target/category, or pause/activate).
     */
    public function update(Request $request, MemberHabit $habit): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        if (! $user || (int) $habit->user_id !== (int) $user->id) {
            abort(403, 'Unauthorized to modify this habit.');
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'category' => ['sometimes', 'nullable', 'string', 'in:hydration,training,nutrition,mobility,sleep,discipline'],
            'target_label' => ['sometimes', 'nullable', 'string', 'max:100'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $oldTitle = $habit->title;
        $habit->update([
            'title' => array_key_exists('title', $validated) ? trim((string) $validated['title']) : $habit->title,
            'category' => $validated['category'] ?? $habit->category,
            'target_label' => array_key_exists('target_label', $validated) ? ($validated['target_label'] ? trim((string) $validated['target_label']) : null) : $habit->target_label,
            'is_active' => $validated['is_active'] ?? $habit->is_active,
        ]);

        // Keep today's checklist synchronized with edited title or paused state
        $todayQuery = Task::withoutTenant()
            ->where('gym_id', $habit->gym_id)
            ->where('user_id', $user->id)
            ->whereDate('task_date', Carbon::today())
            ->where(function ($q) use ($habit, $oldTitle) {
                $q->where('habit_id', $habit->id)->orWhere('title', $oldTitle);
            });

        if (! $habit->is_active) {
            $todayQuery->where('is_completed', false)->delete();
        } else {
            $existingToday = $todayQuery->first();
            if ($existingToday) {
                $existingToday->update(['habit_id' => $habit->id, 'title' => $habit->title]);
            } else {
                Task::create([
                    'gym_id' => $habit->gym_id,
                    'user_id' => $user->id,
                    'habit_id' => $habit->id,
                    'title' => $habit->title,
                    'task_date' => Carbon::today(),
                    'is_completed' => false,
                ]);
            }
        }

        if ($request->wantsJson()) {
            return response()->json(['success' => true, 'habit' => $habit->fresh()]);
        }

        return redirect()->back()->with('success', 'Daily habit updated.');
    }

    /**
     * Delete a custom habit template while preserving completed historical logs for reporting.
     */
    public function destroy(Request $request, MemberHabit $habit): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        if (! $user || (int) $habit->user_id !== (int) $user->id) {
            abort(403, 'Unauthorized to remove this habit.');
        }

        // Remove only uncompleted task for today; historical completed logs remain intact with null habit_id
        Task::withoutTenant()
            ->where('gym_id', $habit->gym_id)
            ->where('user_id', $user->id)
            ->whereDate('task_date', Carbon::today())
            ->where('habit_id', $habit->id)
            ->where('is_completed', false)
            ->delete();

        $habit->delete();

        if ($request->wantsJson()) {
            return response()->json(['success' => true]);
        }

        return redirect()->back()->with('success', 'Habit removed.');
    }
}
