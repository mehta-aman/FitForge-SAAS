<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Exercise;
use App\Services\PlatformAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ExerciseController extends Controller
{
    /**
     * Display the Central Master Exercise Catalog.
     */
    public function index(Request $request): Response
    {
        $search = trim($request->query('search', ''));
        $muscle = $request->query('muscle', '');
        $category = $request->query('category', '');
        $equipment = $request->query('equipment', '');
        $difficulty = $request->query('difficulty', '');
        $status = $request->query('status', '');

        $query = Exercise::whereNull('gym_id')->latest('id');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('equipment', 'like', "%{$search}%")
                  ->orWhere('movement_pattern', 'like', "%{$search}%");
            });
        }

        if (!empty($muscle)) {
            $query->where('muscle_group', $muscle);
        }

        if (!empty($category)) {
            $query->where('category', $category);
        }

        if (!empty($equipment)) {
            $query->where('equipment', $equipment);
        }

        if (!empty($difficulty)) {
            $query->where('difficulty_level', $difficulty);
        }

        if (!empty($status)) {
            $query->where('status', $status);
        }

        $exercises = $query->paginate(24)->withQueryString()->through(fn ($e) => [
            'id' => $e->id,
            'name' => $e->name,
            'slug' => $e->slug,
            'category' => $e->category ?? 'General',
            'muscle_group' => $e->muscle_group,
            'secondary_muscles' => $e->secondary_muscles ?? [],
            'equipment' => $e->equipment ?? 'Bodyweight',
            'difficulty_level' => $e->difficulty_level ?? 'intermediate',
            'movement_pattern' => $e->movement_pattern ?? 'General Movement',
            'instructions' => $e->instructions,
            'safety_notes' => $e->safety_notes,
            'video_url' => $e->video_url,
            'thumbnail_url' => $e->thumbnail_url,
            'is_published' => (bool) $e->is_published,
            'status' => $e->status ?? 'published',
            'is_global' => true,
        ]);

        $stats = [
            'total_exercises' => Exercise::whereNull('gym_id')->count(),
            'published_count' => Exercise::whereNull('gym_id')->where('status', 'published')->count(),
            'draft_count' => Exercise::whereNull('gym_id')->where('status', 'draft')->count(),
            'archived_count' => Exercise::whereNull('gym_id')->where('status', 'archived')->count(),
        ];

        $muscleGroups = [
            'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms',
            'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Cardio', 'Full Body', 'Mobility',
        ];

        $equipmentList = [
            'Barbell', 'Dumbbell', 'Cable', 'Machine', 'Smith Machine',
            'Kettlebell', 'Resistance Band', 'Bodyweight', 'Bench', 'Cardio Machine', 'Other',
        ];

        $categories = [
            'Compound', 'Isolation', 'Olympic', 'Plyometric', 'Powerlifting', 'Calisthenics', 'Cardio', 'Stretching',
        ];

        return Inertia::render('super-admin/platform/exercises', [
            'exercises' => $exercises,
            'stats' => $stats,
            'muscle_groups' => $muscleGroups,
            'equipment_list' => $equipmentList,
            'categories' => $categories,
            'filters' => [
                'search' => $search,
                'muscle' => $muscle,
                'category' => $category,
                'equipment' => $equipment,
                'difficulty' => $difficulty,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Create a new Master Platform Exercise (available globally to all gyms).
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'category' => 'nullable|string|max:100',
            'muscle_group' => 'required|string|max:100',
            'secondary_muscles' => 'nullable|array',
            'equipment' => 'nullable|string|max:100',
            'difficulty_level' => 'nullable|in:beginner,intermediate,advanced,elite',
            'movement_pattern' => 'nullable|string|max:80',
            'instructions' => 'nullable|string',
            'safety_notes' => 'nullable|string',
            'video_url' => 'nullable|url|max:500',
            'thumbnail_url' => 'nullable|url|max:500',
            'status' => 'nullable|in:published,draft,archived',
        ]);

        $exercise = Exercise::create([
            ...$validated,
            'gym_id' => null, // Global Master Platform Catalog
            'is_published' => ($validated['status'] ?? 'published') === 'published',
            'status' => $validated['status'] ?? 'published',
        ]);

        PlatformAuditService::log(
            action: 'exercise.created',
            gymId: null,
            entity: $exercise,
            newValues: $validated,
            reason: 'Added new master exercise to central catalog',
            request: $request
        );

        return redirect()->route('super-admin.exercises.index')->with('status', "Master exercise '{$exercise->name}' added to global catalog.");
    }

    /**
     * Update an exercise entry.
     */
    public function update(Request $request, Exercise $exercise): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'category' => 'nullable|string|max:100',
            'muscle_group' => 'required|string|max:100',
            'secondary_muscles' => 'nullable|array',
            'equipment' => 'nullable|string|max:100',
            'difficulty_level' => 'nullable|in:beginner,intermediate,advanced,elite',
            'movement_pattern' => 'nullable|string|max:80',
            'instructions' => 'nullable|string',
            'safety_notes' => 'nullable|string',
            'video_url' => 'nullable|url|max:500',
            'thumbnail_url' => 'nullable|url|max:500',
            'status' => 'nullable|in:published,draft,archived',
        ]);

        $old = $exercise->only(['name', 'category', 'muscle_group', 'equipment', 'instructions', 'video_url', 'status']);
        
        $exercise->update([
            ...$validated,
            'is_published' => ($validated['status'] ?? $exercise->status) === 'published',
        ]);

        PlatformAuditService::log(
            action: 'exercise.updated',
            gymId: $exercise->gym_id,
            entity: $exercise,
            oldValues: $old,
            newValues: $validated,
            reason: 'Updated master platform exercise metadata',
            request: $request
        );

        return redirect()->route('super-admin.exercises.index')->with('status', "Exercise '{$exercise->name}' updated.");
    }

    /**
     * Archive or delete an exercise entry.
     */
    public function destroy(Request $request, Exercise $exercise): RedirectResponse
    {
        $name = $exercise->name;

        // If exercise is linked to historical workout exercises, soft-archive instead of hard-deleting
        if ($exercise->workoutExercises()->exists()) {
            $exercise->update(['status' => 'archived', 'is_published' => false]);
            $msg = "Exercise '{$name}' has historical workout logs; archived safely without breaking athlete history.";
        } else {
            $exercise->delete();
            $msg = "Exercise '{$name}' deleted from global catalog.";
        }

        PlatformAuditService::log(
            action: 'exercise.deleted',
            gymId: $exercise->gym_id,
            reason: "Deleted/Archived exercise '{$name}' from platform catalog",
            request: $request
        );

        return redirect()->route('super-admin.exercises.index')->with('status', $msg);
    }
}
