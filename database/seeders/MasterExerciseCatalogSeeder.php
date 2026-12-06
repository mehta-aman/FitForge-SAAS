<?php

namespace Database\Seeders;

use App\Models\Exercise;
use App\Models\Gym;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Services\ExerciseTaxonomyService;
use App\Services\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class MasterExerciseCatalogSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        app(TenantContext::class)->runWithoutTenant(function () {
            $this->seedCatalog();
        });
    }

    protected function seedCatalog(): void
    {
        $gym = Gym::first();
        $gymId = $gym?->id ?? 1;
        $creatorId = $gym?->owner_id ?? User::first()?->id;

        $exerciseNameMap = [];
        $canonicalNames = [];
        $fedbById = [];

        // 1. Seed official free-exercise-db catalog (873+ exercises with exact Start/End photos)
        $fedbPath = database_path('seeders/data/free_exercise_db.json');
        if (file_exists($fedbPath)) {
            $fedbItems = json_decode((string) file_get_contents($fedbPath), true) ?: [];
            foreach ($fedbItems as $rawItem) {
                $id = (string) ($rawItem['id'] ?? '');
                if ($id !== '') {
                    $fedbById[$id] = $rawItem;
                }

                $mapped = ExerciseTaxonomyService::mapFedbExercise($rawItem);
                if (empty($mapped['name']) || empty($mapped['thumbnail_url'])) {
                    continue;
                }

                $name = $mapped['name'];
                $existing = Exercise::where('name', $name)->first();
                $keepCustomThumb = $existing && $existing->thumbnail_url && str_starts_with($existing->thumbnail_url, '/storage/');

                $exercise = Exercise::updateOrCreate(
                    ['name' => $name],
                    [
                        'gym_id' => null,
                        'slug' => Str::slug($name),
                        'category' => $mapped['category'],
                        'muscle_group' => $mapped['muscle_group'],
                        'secondary_muscles' => $mapped['secondary_muscles'],
                        'equipment' => $mapped['equipment'],
                        'difficulty_level' => $mapped['difficulty_level'],
                        'movement_pattern' => $mapped['movement_pattern'],
                        'instructions' => $mapped['instructions'],
                        'safety_notes' => $mapped['safety_notes'],
                        'thumbnail_url' => $keepCustomThumb ? $existing->thumbnail_url : $mapped['thumbnail_url'],
                        'video_url' => 'https://www.youtube.com/results?search_query='.urlencode($name.' exercise form'),
                        'is_published' => true,
                        'status' => 'published',
                    ]
                );

                $lower = strtolower($name);
                $exerciseNameMap[$lower] = $exercise->id;
                $canonicalNames[$lower] = true;
            }
        }

        // 2. Seed curated Pilates, Yoga, Cardio & Complex Strength Industry Catalog
        $industryPath = database_path('seeders/data/industry_exercises.php');
        if (file_exists($industryPath)) {
            $industryExercises = require $industryPath;
            foreach ($industryExercises as $item) {
                $name = trim((string) $item['name']);
                $existing = Exercise::where('name', $name)->first();
                $keepCustomThumb = $existing && $existing->thumbnail_url && str_starts_with($existing->thumbnail_url, '/storage/');

                $exercise = Exercise::updateOrCreate(
                    ['name' => $name],
                    [
                        'gym_id' => null,
                        'slug' => Str::slug($name),
                        'category' => $item['category'],
                        'muscle_group' => $item['muscle_group'],
                        'secondary_muscles' => $item['secondary_muscles'] ?? [],
                        'equipment' => $item['equipment'],
                        'difficulty_level' => $item['difficulty_level'] ?? 'intermediate',
                        'movement_pattern' => $item['movement_pattern'] ?? null,
                        'instructions' => $item['instructions'],
                        'safety_notes' => $item['safety_notes'] ?? null,
                        'thumbnail_url' => $keepCustomThumb ? $existing->thumbnail_url : ($item['thumbnail_url'] ?? null),
                        'video_url' => 'https://www.youtube.com/results?search_query='.urlencode($name.' form demonstration'),
                        'is_published' => true,
                        'status' => 'published',
                    ]
                );

                $lower = strtolower($name);
                $exerciseNameMap[$lower] = $exercise->id;
                $canonicalNames[$lower] = true;
            }
        }

        // 3. Ensure core DatabaseSeeder & synonym-linked exercises get exact free-exercise-db Start/End photos
        foreach (ExerciseTaxonomyService::FEDB_SYNONYMS as $synName => $fedbId) {
            $existing = Exercise::whereRaw('LOWER(name) = ?', [$synName])->first();
            if (! $existing) {
                continue;
            }

            $canonicalNames[strtolower($existing->name)] = true;
            $keepCustomThumb = $existing->thumbnail_url && str_starts_with($existing->thumbnail_url, '/storage/');
            $thumb = $keepCustomThumb ? $existing->thumbnail_url : ExerciseTaxonomyService::fedbThumbnailForId($fedbId);

            if ($thumb) {
                $existing->update(['thumbnail_url' => $thumb]);
            }
            $exerciseNameMap[$synName] = $existing->id;
        }

        // 4. Load and seed System Workout Presets
        $presetsPath = '/Users/amanmehta/Downloads/GYM-Management-System-using-PHP/gym/include/workout_presets.php';
        if (file_exists($presetsPath)) {
            require_once $presetsPath;
        }

        $presets = function_exists('get_system_workout_presets') ? get_system_workout_presets() : [];

        foreach ($presets as $slug => $preset) {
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
                        'user_id' => null,
                        'creator_id' => $creatorId,
                        'name' => $workoutName,
                        'difficulty' => $difficulty,
                        'goal' => $preset['tag'] ?? 'General Fitness',
                        'target_muscle' => $muscleFocus,
                        'duration_minutes' => 50,
                        'notes' => $preset['description'] ?? 'Official FitForge system preset routine.',
                    ]
                );

                WorkoutExercise::where('workout_id', $workout->id)->delete();

                $order = 1;
                foreach ($dayExercises as $ex) {
                    $lookupName = strtolower(trim($ex['name']));
                    $exerciseId = $exerciseNameMap[$lookupName] ?? null;

                    // Resolve via FEDB synonym map if preset name differs slightly from free-exercise-db
                    if (! $exerciseId && isset(ExerciseTaxonomyService::FEDB_SYNONYMS[$lookupName])) {
                        $fedbId = ExerciseTaxonomyService::FEDB_SYNONYMS[$lookupName];
                        if (isset($fedbById[$fedbId])) {
                            $fedbName = strtolower(trim((string) $fedbById[$fedbId]['name']));
                            $exerciseId = $exerciseNameMap[$fedbName] ?? null;
                        }
                    }

                    if (! $exerciseId) {
                        $found = Exercise::where('name', 'LIKE', '%'.$ex['name'].'%')->first();
                        $exerciseId = $found?->id;
                    }

                    if (! $exerciseId) {
                        $fallbackName = trim((string) $ex['name']);
                        $fallbackMuscle = ExerciseTaxonomyService::normalizeMuscleGroup($fallbackName, (string) ($ex['muscle'] ?? ''));
                        $fallbackCategory = ExerciseTaxonomyService::normalizeCategory($fallbackName, '', $fallbackMuscle);
                        $fallbackEquip = ExerciseTaxonomyService::normalizeEquipment($fallbackName);
                        $fallbackPattern = ExerciseTaxonomyService::inferMovementPattern($fallbackName, $fallbackMuscle, $fallbackCategory);
                        $synFedbId = ExerciseTaxonomyService::FEDB_SYNONYMS[$lookupName] ?? null;

                        $newEx = Exercise::create([
                            'gym_id' => $gymId,
                            'name' => $fallbackName,
                            'category' => $fallbackCategory,
                            'muscle_group' => $fallbackMuscle,
                            'secondary_muscles' => ExerciseTaxonomyService::inferSecondaryMuscles($fallbackMuscle, $fallbackPattern),
                            'equipment' => $fallbackEquip,
                            'difficulty_level' => 'intermediate',
                            'movement_pattern' => $fallbackPattern,
                            'instructions' => ExerciseTaxonomyService::refineInstructions(
                                $fallbackName,
                                (string) ($ex['notes'] ?? ''),
                                $fallbackMuscle,
                                $fallbackEquip
                            ),
                            'safety_notes' => ExerciseTaxonomyService::inferSafetyNotes($fallbackMuscle, $fallbackPattern),
                            'thumbnail_url' => $synFedbId ? ExerciseTaxonomyService::fedbThumbnailForId($synFedbId) : null,
                            'is_published' => true,
                            'status' => 'published',
                        ]);
                        $exerciseId = $newEx->id;
                        $exerciseNameMap[$lookupName] = $exerciseId;
                        $canonicalNames[$lookupName] = true;
                    }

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

        // 5. Prune legacy unmatched global entries that have no workout links and no exact visual match
        Exercise::whereNull('gym_id')
            ->whereDoesntHave('workoutExercises')
            ->get()
            ->each(function (Exercise $ex) use ($canonicalNames) {
                $lower = strtolower(trim($ex->name));
                $hasCustomUpload = $ex->thumbnail_url && str_starts_with($ex->thumbnail_url, '/storage/');
                if (! isset($canonicalNames[$lower]) && ! $hasCustomUpload) {
                    $ex->delete();
                }
            });

        // 6. Ensure any remaining workout-linked global exercises have clean taxonomy & valid visuals (never stale old files)
        Exercise::whereHas('workoutExercises')->get()->each(function (Exercise $ex) {
            $lower = strtolower(trim($ex->name));
            $thumb = $ex->thumbnail_url;
            if ($thumb && ! str_starts_with($thumb, '/storage/') && ! str_starts_with($thumb, '/images/exercises/fedb/')) {
                $synId = ExerciseTaxonomyService::FEDB_SYNONYMS[$lower] ?? null;
                $thumb = $synId ? ExerciseTaxonomyService::fedbThumbnailForId($synId) : null;
            }
            $muscleGroup = ExerciseTaxonomyService::normalizeMuscleGroup($ex->name, (string) $ex->muscle_group);
            $category = ExerciseTaxonomyService::normalizeCategory($ex->name, (string) ($ex->category ?? ''), $muscleGroup);
            $equipment = ExerciseTaxonomyService::normalizeEquipment($ex->name, (string) ($ex->equipment ?? ''));
            $ex->update([
                'muscle_group' => $muscleGroup,
                'category' => $category,
                'equipment' => $equipment,
                'thumbnail_url' => $thumb,
                'is_published' => true,
                'status' => 'published',
            ]);
        });
    }
}
