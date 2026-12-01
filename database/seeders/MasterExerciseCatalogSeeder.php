<?php

namespace Database\Seeders;

use App\Models\Exercise;
use App\Models\Gym;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MasterExerciseCatalogSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        app(\App\Services\TenantContext::class)->runWithoutTenant(function () {
            $this->seedCatalog();
        });
    }

    protected function seedCatalog(): void
    {
        $gym = Gym::first();
        $gymId = $gym?->id ?? 1;
        $creatorId = $gym?->owner_id ?? \App\Models\User::first()?->id;

        // 1. Load legacy catalog file
        $catalogPath = '/Users/amanmehta/Downloads/GYM-Management-System-using-PHP/gym/include/exercise_catalog.php';
        if (file_exists($catalogPath)) {
            require_once $catalogPath;
        }

        $catalog = function_exists('get_master_exercise_catalog') ? get_master_exercise_catalog() : [];

        // Exercise mapping by exact name for preset split linkage
        $exerciseNameMap = [];

        foreach ($catalog as $item) {
            $instructions = ($item['form_cue'] ?? '') . ' Recommended: ' . ($item['recommended_sets'] ?? 3) . ' sets of ' . ($item['recommended_reps'] ?? '10-12 reps') . '.';

            $exercise = Exercise::updateOrCreate(
                [
                    'name' => $item['name'],
                ],
                [
                    'gym_id' => null, // Global Master catalog syndicated to all gym facilities
                    'slug' => \Illuminate\Support\Str::slug($item['name']),
                    'category' => $item['category'] ?? 'Free Weights',
                    'muscle_group' => $item['muscle_group'] ?? 'General',
                    'equipment' => $item['equipment'] ?? 'Gym Equipment',
                    'instructions' => trim($instructions),
                    'video_url' => 'https://www.youtube.com/results?search_query=' . urlencode($item['name'] . ' exercise form'),
                    'is_published' => true,
                    'status' => 'published',
                ]
            );

            $exerciseNameMap[strtolower(trim($item['name']))] = $exercise->id;
        }

        // 2. Load and seed System Workout Presets
        $presetsPath = '/Users/amanmehta/Downloads/GYM-Management-System-using-PHP/gym/include/workout_presets.php';
        if (file_exists($presetsPath)) {
            require_once $presetsPath;
        }

        $presets = function_exists('get_system_workout_presets') ? get_system_workout_presets() : [];

        foreach ($presets as $slug => $preset) {
            // Group exercises by day
            $exercisesByDay = [];
            foreach ($preset['exercises'] as $ex) {
                $day = $ex['day'] ?? 'Monday';
                $exercisesByDay[$day][] = $ex;
            }

            foreach ($exercisesByDay as $day => $dayExercises) {
                $muscleFocus = implode(', ', array_unique(array_column($dayExercises, 'muscle')));
                $workoutName = "{$preset['title']} — {$day} ({$muscleFocus})";

                $rawDiff = strtolower($preset['difficulty'] ?? 'intermediate');
                $difficulty = match (true) {
                    str_contains($rawDiff, 'adv') => 'advanced',
                    str_contains($rawDiff, 'beg') => 'beginner',
                    default => 'intermediate',
                };

                $workout = Workout::updateOrCreate(
                    [
                        'gym_id' => $gymId,
                        'preset_slug' => $slug,
                        'day_of_week' => $day,
                        'is_preset' => true,
                    ],
                    [
                        'user_id' => null, // Gym-wide preset available to all members
                        'creator_id' => $creatorId,
                        'name' => $workoutName,
                        'difficulty' => $difficulty,
                        'goal' => $preset['tag'] ?? 'General Fitness',
                        'target_muscle' => $muscleFocus,
                        'duration_minutes' => 50,
                        'notes' => $preset['description'] ?? 'Official FitForge system preset routine.',
                    ]
                );

                // Clear previous workout exercises if any and recreate
                WorkoutExercise::where('workout_id', $workout->id)->delete();

                $order = 1;
                foreach ($dayExercises as $ex) {
                    $lookupName = strtolower(trim($ex['name']));
                    $exerciseId = $exerciseNameMap[$lookupName] ?? null;

                    // Fallback search if exact name didn't match
                    if (!$exerciseId) {
                        $found = Exercise::where('name', 'LIKE', '%' . $ex['name'] . '%')->first();
                        $exerciseId = $found?->id;
                    }

                    // If still not found, create a fallback exercise
                    if (!$exerciseId) {
                        $newEx = Exercise::create([
                            'gym_id' => $gymId,
                            'name' => $ex['name'],
                            'category' => 'Free Weights',
                            'muscle_group' => $ex['muscle'] ?? 'General',
                            'equipment' => 'Gym Equipment',
                            'instructions' => $ex['notes'] ?? 'Follow strict form with controlled cadence.',
                        ]);
                        $exerciseId = $newEx->id;
                        $exerciseNameMap[$lookupName] = $exerciseId;
                    }

                    // Parse reps (e.g. '8-10 reps' -> 10)
                    preg_match('/\d+/', $ex['reps'] ?? '10', $matches);
                    $repsCount = isset($matches[0]) ? (int) $matches[0] : 10;

                    WorkoutExercise::create([
                        'workout_id' => $workout->id,
                        'exercise_id' => $exerciseId,
                        'sets' => $ex['sets'] ?? 3,
                        'reps' => $repsCount,
                        'rest_seconds' => 75,
                        'order' => $order++,
                    ]);
                }
            }
        }
    }
}
