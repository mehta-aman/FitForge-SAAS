<?php

namespace App\Modules\Fitness\Services;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\ProgressLog;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Models\WorkoutSplit;
use App\Models\WorkoutSplitDay;
use App\Services\StreakService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class WorkoutRoutineService
{
    public function __construct(
        protected StreakService $streakService
    ) {}

    /**
     * Resolve the active workout routine for today based on current day of week.
     */
    public function getTodayRoutine(?User $user, ?Gym $gym = null, string $preferredPreset = 'fitforge_facility_power'): array
    {
        $todayDay = Carbon::now()->format('l'); // 'Monday', 'Tuesday', ...
        $gymId = $gym?->id ?? $user?->gym_id ?? Gym::first()?->id;
        if (!$gymId) {
            $owner = User::firstOrCreate(
                ['email' => 'system_owner@fitforge.com'],
                ['name' => 'System Gym Owner', 'password' => bcrypt('password'), 'role' => 'owner', 'email_verified_at' => now()]
            );
            $defaultGym = Gym::firstOrCreate(['slug' => 'central'], ['name' => 'FitForge Central Gym', 'status' => 'active', 'owner_id' => $owner->id]);
            $gymId = $defaultGym->id;
        }

        // Active split slug resolution from database member profile
        $activeSplitSlug = null;
        if ($user) {
            $profile = MemberProfile::withoutTenant()->where('user_id', $user->id)->first();
            $activeSplitSlug = $profile?->active_split_slug;
        }
        $targetSplitSlug = $activeSplitSlug ?: $preferredPreset;

        // 1. Check if user has an active WorkoutSplit in workout_splits database
        $splitQuery = WorkoutSplit::withoutTenant()->where('gym_id', $gymId);
        $split = (clone $splitQuery)->where('slug', $targetSplitSlug)->with('days')->first()
            ?? (clone $splitQuery)->where('is_featured', true)->with('days')->first()
            ?? (clone $splitQuery)->with('days')->first();

        if ($split && $split->days->isNotEmpty()) {
            $splitDay = $split->days->firstWhere('day_name', $todayDay);
            if ($splitDay) {
                return $this->formatSplitDayResponse($split, $splitDay, $todayDay);
            }
        }

        // 2. Check if user has an assigned personalized workout for today (Legacy table)
        $userWorkout = null;
        if ($user) {
            $userWorkout = Workout::forTenant($gymId)
                ->where('user_id', $user->id)
                ->where('day_of_week', $todayDay)
                ->with(['workoutExercises.exercise'])
                ->first();
        }

        if ($userWorkout) {
            return $this->formatWorkoutResponse($userWorkout, false, $todayDay);
        }

        // 3. Check gym preset workout matching today and preferred split
        $presetWorkout = Workout::forTenant($gymId)
            ->where('is_preset', true)
            ->where('preset_slug', $targetSplitSlug)
            ->where('day_of_week', $todayDay)
            ->with(['workoutExercises.exercise'])
            ->first();

        if ($presetWorkout) {
            return $this->formatWorkoutResponse($presetWorkout, false, $todayDay);
        }

        // 4. Fallback: if today is a scheduled rest day in preferred split, find next scheduled day
        $nextWorkout = Workout::forTenant($gymId)
            ->where('is_preset', true)
            ->where('preset_slug', $targetSplitSlug)
            ->with(['workoutExercises.exercise'])
            ->first();

        if ($nextWorkout) {
            return $this->formatWorkoutResponse($nextWorkout, true, $todayDay);
        }

        // 5. Default first workout
        $fallback = Workout::forTenant($gymId)
            ->with(['workoutExercises.exercise'])
            ->first();

        return $fallback ? $this->formatWorkoutResponse($fallback, false, $todayDay) : [
            'isRestDay' => true,
            'dayOfWeek' => $todayDay,
            'workout' => null,
            'exercises' => [],
        ];
    }

    /**
     * Format a database-backed WorkoutSplitDay response.
     */
    protected function formatSplitDayResponse(WorkoutSplit $split, WorkoutSplitDay $day, string $todayDay): array
    {
        $rawExercises = $day->exercises ?? [];
        $exercises = [];

        foreach ($rawExercises as $idx => $exItem) {
            if (is_array($exItem)) {
                $exercises[] = [
                    'id' => $idx + 1,
                    'exerciseId' => $idx + 1,
                    'name' => $exItem['name'] ?? 'Exercise',
                    'category' => $exItem['category'] ?? 'Strength',
                    'muscleGroup' => $exItem['targetMuscle'] ?? $day->target_muscles ?? 'General',
                    'equipment' => $exItem['equipment'] ?? 'Gym Equipment',
                    'sets' => (int) ($exItem['sets'] ?? 3),
                    'reps' => (int) preg_replace('/\D/', '', (string) ($exItem['reps'] ?? '10')) ?: 10,
                    'targetWeightKg' => 60.0,
                    'restSeconds' => (int) ($exItem['restSeconds'] ?? 60),
                    'formCue' => $exItem['cues'] ?? $day->cues ?? 'Maintain strict form and controlled tempo.',
                    'videoUrl' => null,
                    'order' => $idx + 1,
                ];
            } else {
                // String formatted e.g. "Incline Barbell Bench Press (4 sets × 8-10 reps)"
                preg_match('/^(.*?)\s*(?:\((.*?)\))?$/', (string) $exItem, $matches);
                $name = trim($matches[1] ?? (string) $exItem);
                $prescription = $matches[2] ?? '';

                preg_match('/(\d+)\s*sets?/i', $prescription, $setsM);
                preg_match('/(\d+)(?:-\d+)?\s*reps?/i', $prescription, $repsM);

                $sets = isset($setsM[1]) ? (int) $setsM[1] : 3;
                $reps = isset($repsM[1]) ? (int) $repsM[1] : 10;

                $exercises[] = [
                    'id' => $idx + 1,
                    'exerciseId' => $idx + 1,
                    'name' => $name,
                    'category' => 'Strength',
                    'muscleGroup' => $day->target_muscles ?: 'General',
                    'equipment' => 'Gym Equipment',
                    'sets' => $sets,
                    'reps' => $reps,
                    'targetWeightKg' => 60.0,
                    'restSeconds' => 60,
                    'formCue' => $day->cues ?: 'Focus on strict muscle contraction and full ROM.',
                    'videoUrl' => null,
                    'order' => $idx + 1,
                ];
            }
        }

        return [
            'isRestDay' => (bool) $day->is_rest,
            'dayOfWeek' => $todayDay,
            'scheduledDay' => $day->day_name,
            'workout' => [
                'id' => $day->id,
                'name' => $day->title,
                'difficulty' => ucfirst($split->difficulty),
                'goal' => $split->tagline,
                'targetMuscle' => $day->target_muscles,
                'durationMinutes' => (int) preg_replace('/\D/', '', $day->duration) ?: 50,
                'notes' => $day->cues ?: $split->description,
                'presetSlug' => $split->slug,
            ],
            'exercises' => $exercises,
        ];
    }

    /**
     * Format legacy workout model into clean member portal response structure.
     */
    protected function formatWorkoutResponse(Workout $workout, bool $isRestDay, string $todayDay): array
    {
        $exercises = $workout->workoutExercises->map(function (WorkoutExercise $we) {
            $ex = $we->exercise;
            return [
                'id' => $we->id,
                'exerciseId' => $ex->id,
                'name' => $ex->name,
                'category' => $ex->category,
                'muscleGroup' => $ex->muscle_group,
                'equipment' => $ex->equipment,
                'sets' => $we->sets,
                'reps' => $we->reps,
                'targetWeightKg' => 60.0,
                'restSeconds' => $we->rest_seconds ?: 60,
                'formCue' => $ex->instructions ?: 'Maintain steady cadence and controlled eccentric phase.',
                'videoUrl' => $ex->video_url,
                'order' => $we->order,
            ];
        })->values()->toArray();

        return [
            'isRestDay' => $isRestDay,
            'dayOfWeek' => $todayDay,
            'scheduledDay' => $workout->day_of_week,
            'workout' => [
                'id' => $workout->id,
                'name' => $workout->name,
                'difficulty' => ucfirst($workout->difficulty),
                'goal' => $workout->goal,
                'targetMuscle' => $workout->target_muscle,
                'durationMinutes' => $workout->duration_minutes,
                'notes' => $workout->notes,
                'presetSlug' => $workout->preset_slug,
            ],
            'exercises' => $exercises,
        ];
    }

    /**
     * Ensure starter split routines exist in database for the given gym.
     */
    public function ensureGymStarterSplits(Gym $gym, ?User $creator = null): void
    {
        $count = WorkoutSplit::withoutTenant()->where('gym_id', $gym->id)->count();
        if ($count > 0) {
            return;
        }

        $creatorId = $creator?->id ?? $gym->owner_id ?? User::where('role', 'owner')->first()?->id;
        $authorName = $creator?->name ?? 'Gym Owner';

        $starterPresets = [
            [
                'slug' => 'fitforge_facility_power',
                'name' => 'FitForge Athletic Conditioning & Power',
                'tagline' => 'Facility-Standardized Periodized Split for Power & Lean Mass',
                'frequency' => '5 Training Days • 2 Rest Days',
                'difficulty' => 'Intermediate',
                'description' => "Standardized coaching split curated by {$gym->name} head trainers. Combines compound acceleration with targeted hypertrophy and core stability.",
                'is_facility_preset' => true,
                'is_featured' => true,
                'created_by_name' => $authorName,
                'created_by_role' => 'Gym Owner',
                'days' => [
                    [
                        'dayName' => 'Monday',
                        'isRest' => false,
                        'title' => 'Upper Compound Power & Chest Focus',
                        'targetMuscles' => 'Pectoralis Major, Anterior Deltoids, Triceps Brachii',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Barbell Bench Press (4 sets × 6-8 reps)',
                            'Incline Dumbbell Press (3 sets × 8-10 reps)',
                            'Weighted Dips (3 sets × 10 reps)',
                            'Standing Barbell Overhead Press (3 sets × 8 reps)',
                            'Cable Overhead Triceps Extensions (3 sets × 12 reps)',
                        ],
                        'cues' => 'Drive feet firmly into floor; bar path straight over mid-sternum.',
                    ],
                    [
                        'dayName' => 'Tuesday',
                        'isRest' => false,
                        'title' => 'Posterior Chain Explosiveness & Back Width',
                        'targetMuscles' => 'Latissimus Dorsi, Posterior Deltoids, Spinal Erectors, Biceps',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Conventional Barbell Deadlifts (4 sets × 5 reps)',
                            'Wide-Grip Pull-Ups (4 sets × 8-10 reps)',
                            'Pendlay Rows (3 sets × 8 reps)',
                            'Rear Delt Dumbbell Flyes (4 sets × 15 reps)',
                            'Barbell Bicep Curls (3 sets × 10 reps)',
                        ],
                        'cues' => 'Brace core before pulling bar off the floor. Keep lats packed.',
                    ],
                    [
                        'dayName' => 'Wednesday',
                        'isRest' => true,
                        'title' => 'Active Mobility & Regeneration',
                        'targetMuscles' => 'Full Body Mobility & Core Stabilization',
                        'duration' => '30 mins',
                        'intensity' => 'Low',
                        'exercises' => [
                            'Foam Rolling & Thoracic Spine Extensions',
                            'Dynamic Hip Flexor & Hamstring Stretches',
                            'Zone 2 Aerobic Walk or Cycling (20-30 mins)',
                        ],
                        'cues' => 'Focus on diaphragmatic breathing and joint decompression.',
                    ],
                    [
                        'dayName' => 'Thursday',
                        'isRest' => false,
                        'title' => 'Quad Dominance & Athletic Leg Power',
                        'targetMuscles' => 'Quadriceps, Glutes, Adductors, Calves',
                        'duration' => '65 mins',
                        'intensity' => 'Very High',
                        'exercises' => [
                            'Barbell Back Squats (4 sets × 6 reps)',
                            'Bulgarian Split Squats (3 sets × 10 reps/leg)',
                            'Leg Press (3 sets × 12 reps)',
                            'Standing Calf Raises (4 sets × 15 reps)',
                            'Hanging Knee Raises (3 sets × 15 reps)',
                        ],
                        'cues' => 'Maintain upright torso and stable knee tracking over second toe.',
                    ],
                    [
                        'dayName' => 'Friday',
                        'isRest' => false,
                        'title' => 'Upper Hypertrophy & Arm Sculpting',
                        'targetMuscles' => 'Deltoids, Upper Chest, Biceps, Triceps',
                        'duration' => '55 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Incline Dumbbell Flyes (3 sets × 12 reps)',
                            'Lateral Cable Raises (4 sets × 15 reps)',
                            'Close-Grip Bench Press (3 sets × 10 reps)',
                            'Hammer Curls with Dumbbells (3 sets × 12 reps)',
                            'Cable Face Pulls (3 sets × 15 reps)',
                        ],
                        'cues' => 'Control the eccentric phase for 2-3 seconds on arm isolations.',
                    ],
                    [
                        'dayName' => 'Saturday',
                        'isRest' => false,
                        'title' => 'Hamstring Density & Functional Core',
                        'targetMuscles' => 'Hamstrings, Gluteus Medius, Core & Obliques',
                        'duration' => '50 mins',
                        'intensity' => 'Moderate',
                        'exercises' => [
                            'Romanian Deadlifts (4 sets × 8-10 reps)',
                            'Lying Leg Curls (3 sets × 12 reps)',
                            'Barbell Hip Thrusts (3 sets × 10 reps)',
                            'Plank Hold (3 sets × 60 secs)',
                        ],
                        'cues' => 'Feel maximum hamstring stretch at the bottom of the hip hinge.',
                    ],
                    [
                        'dayName' => 'Sunday',
                        'isRest' => true,
                        'title' => 'Full Day Rest & Meal Preparation',
                        'targetMuscles' => 'Systemic Nervous System Recovery',
                        'duration' => '0 mins',
                        'intensity' => 'Rest',
                        'exercises' => [
                            'Full Day Rest & Regeneration',
                            'Weekly Athletic Nutrition Prep',
                            'Hydration Baseline: 3-4 Liters',
                        ],
                        'cues' => 'Sleep 8+ hours to prepare for next training microcycle.',
                    ],
                ],
            ],
            [
                'slug' => 'ppl',
                'name' => 'Push / Pull / Legs (PPL)',
                'tagline' => 'The Gold Standard for Hypertrophy & Progressive Overload',
                'frequency' => '6 Training Days • 1 Rest Day',
                'difficulty' => 'Intermediate',
                'description' => 'Hits every primary muscle group twice per week with dedicated push, pull, and leg days for optimal frequency and volume.',
                'is_facility_preset' => false,
                'is_featured' => false,
                'created_by_name' => 'FitForge Master Catalog',
                'created_by_role' => 'Platform',
                'days' => [
                    [
                        'dayName' => 'Monday',
                        'isRest' => false,
                        'title' => 'Push A — Chest, Shoulders & Triceps',
                        'targetMuscles' => 'Pectoralis Major, Anterior Deltoids, Triceps Brachii',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Incline Barbell Bench Press (4 sets × 8-10 reps)',
                            'Flat Dumbbell Chest Press (3 sets × 10-12 reps)',
                            'Standing Dumbbell Overhead Press (3 sets × 8-10 reps)',
                            'Cable Lateral Raises (4 sets × 15 reps)',
                            'Triceps Rope Pushdowns (3 sets × 12 reps)',
                        ],
                        'cues' => 'Maintain retracted scapula on all pressing movements.',
                    ],
                    [
                        'dayName' => 'Tuesday',
                        'isRest' => false,
                        'title' => 'Pull A — Lats, Upper Back & Biceps',
                        'targetMuscles' => 'Latissimus Dorsi, Rhomboids, Biceps Brachii',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Conventional Barbell Deadlift (3 sets × 6 reps)',
                            'Wide-Grip Lat Pulldown (4 sets × 10-12 reps)',
                            'Chest-Supported T-Bar Row (3 sets × 10 reps)',
                            'Face Pulls with External Rotation (4 sets × 15 reps)',
                            'Incline Dumbbell Bicep Curls (3 sets × 12 reps)',
                        ],
                        'cues' => 'Drive elbows towards the hips on rowing movements.',
                    ],
                    [
                        'dayName' => 'Wednesday',
                        'isRest' => false,
                        'title' => 'Legs A — Quads, Hamstrings & Calves',
                        'targetMuscles' => 'Quadriceps, Hamstrings, Gluteus Maximus, Gastrocnemius',
                        'duration' => '65 mins',
                        'intensity' => 'Very High',
                        'exercises' => [
                            'Barbell Back Squats (4 sets × 8 reps)',
                            'Romanian Deadlifts (4 sets × 10 reps)',
                            'Bulgarian Split Squats (3 sets × 12 reps/leg)',
                            'Leg Press Machine (3 sets × 12 reps)',
                            'Standing Calf Raises (4 sets × 15 reps)',
                        ],
                        'cues' => 'Hit parallel depth on squats with stable foot tripod.',
                    ],
                    [
                        'dayName' => 'Thursday',
                        'isRest' => false,
                        'title' => 'Push B — Upper Chest & Lateral Delts',
                        'targetMuscles' => 'Clavicular Pectorals, Lateral Deltoids, Long-Head Triceps',
                        'duration' => '55 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Incline Dumbbell Press (4 sets × 10 reps)',
                            'Seated Dumbbell Shoulder Press (4 sets × 8 reps)',
                            'Low-to-High Cable Flyes (3 sets × 15 reps)',
                            'Lean-Away Cable Lateral Raises (4 sets × 15 reps)',
                            'Lying EZ-Bar Skull Crushers (3 sets × 12 reps)',
                        ],
                        'cues' => 'Focus on maximum chest contraction at the apex.',
                    ],
                    [
                        'dayName' => 'Friday',
                        'isRest' => false,
                        'title' => 'Pull B — Mid-Back Density & Arm Focus',
                        'targetMuscles' => 'Trapezius, Posterior Delts, Brachialis, Biceps',
                        'duration' => '55 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Barbell Bent-Over Rows (4 sets × 8 reps)',
                            'Single-Arm Dumbbell Rows (3 sets × 10 reps)',
                            'Neutral-Grip Cable Pulldowns (3 sets × 12 reps)',
                            'Preacher Bicep Curls (3 sets × 10 reps)',
                            'Hammer Curls (3 sets × 12 reps)',
                        ],
                        'cues' => 'Squeeze rhomboids hard at peak contraction.',
                    ],
                    [
                        'dayName' => 'Saturday',
                        'isRest' => false,
                        'title' => 'Legs B — Posterior Chain & Hip Power',
                        'targetMuscles' => 'Hamstrings, Glutes, Hip Abductors, Core',
                        'duration' => '60 mins',
                        'intensity' => 'Very High',
                        'exercises' => [
                            'Front Squats (4 sets × 6 reps)',
                            'Barbell Hip Thrusts (4 sets × 10 reps)',
                            'Lying Leg Curls (4 sets × 12 reps)',
                            'Walking Dumbbell Lunges (3 sets × 20 steps)',
                            'Hanging Leg Raises (3 sets × 15 reps)',
                        ],
                        'cues' => 'Drive through mid-foot and engage core continuously.',
                    ],
                    [
                        'dayName' => 'Sunday',
                        'isRest' => true,
                        'title' => 'Rest & Full-Body Regeneration',
                        'targetMuscles' => 'Systemic Nervous System Recovery',
                        'duration' => '0 mins',
                        'intensity' => 'Rest',
                        'exercises' => [
                            'Complete Rest Day',
                            'Weekly Meal Preparation',
                            '8+ Hours Restorative Sleep',
                        ],
                        'cues' => 'Hydrate properly and prepare nutrition for Monday.',
                    ],
                ],
            ],
            [
                'slug' => 'upper_lower',
                'name' => 'Upper / Lower Power Split',
                'tagline' => 'Heavy Compound Volume for Strength & Muscle Mass',
                'frequency' => '4 Training Days • 3 Rest Days',
                'difficulty' => 'Intermediate',
                'description' => 'Alternating upper and lower body power days for balanced mass and functional power output.',
                'is_facility_preset' => false,
                'is_featured' => false,
                'created_by_name' => 'FitForge Master Catalog',
                'created_by_role' => 'Platform',
                'days' => [
                    [
                        'dayName' => 'Monday',
                        'isRest' => false,
                        'title' => 'Upper Body Power Day',
                        'targetMuscles' => 'Chest, Lats, Deltoids, Arms',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Barbell Flat Bench Press (4 sets × 5 reps)',
                            'Barbell Bent-Over Row (4 sets × 6 reps)',
                            'Overhead Military Press (3 sets × 8 reps)',
                            'Weighted Pull-Ups (3 sets × 8 reps)',
                            'Biceps & Triceps Superset (3 sets × 12 reps)',
                        ],
                        'cues' => 'Focus on explosive concentric cadence and solid bracing.',
                    ],
                    [
                        'dayName' => 'Tuesday',
                        'isRest' => false,
                        'title' => 'Lower Body Power Day',
                        'targetMuscles' => 'Quads, Hamstrings, Glutes, Calves',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Barbell Back Squats (4 sets × 5 reps)',
                            'Romanian Deadlifts (4 sets × 6 reps)',
                            'Leg Press (3 sets × 10 reps)',
                            'Calf Raises (4 sets × 15 reps)',
                        ],
                        'cues' => 'Drive knees out and keep feet planted firmly.',
                    ],
                    [
                        'dayName' => 'Wednesday',
                        'isRest' => true,
                        'title' => 'Mid-Week Active Rest',
                        'targetMuscles' => 'Cardiovascular & Joint Recovery',
                        'duration' => '20 mins',
                        'intensity' => 'Low',
                        'exercises' => ['Light Aerobic Walk (30 mins)', 'Full Body Static Stretching'],
                        'cues' => 'Decompress spine and rehydrate.',
                    ],
                    [
                        'dayName' => 'Thursday',
                        'isRest' => false,
                        'title' => 'Upper Body Hypertrophy Day',
                        'targetMuscles' => 'Upper Chest, Mid-Back, Shoulders, Arms',
                        'duration' => '55 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Incline Dumbbell Press (4 sets × 10 reps)',
                            'Cable Seated Rows (4 sets × 10 reps)',
                            'Dumbbell Lateral Raises (4 sets × 15 reps)',
                            'Cable Face Pulls (3 sets × 15 reps)',
                            'Tricep Pushdowns & Hammer Curls (3 sets × 12 reps)',
                        ],
                        'cues' => 'Slow eccentric cadence; feel targeted muscle contraction.',
                    ],
                    [
                        'dayName' => 'Friday',
                        'isRest' => false,
                        'title' => 'Lower Body Hypertrophy Day',
                        'targetMuscles' => 'Hamstrings, Quads, Glutes, Calves',
                        'duration' => '55 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Front Squats or Hack Squats (4 sets × 8 reps)',
                            'Barbell Hip Thrusts (4 sets × 10 reps)',
                            'Lying Hamstring Curls (4 sets × 12 reps)',
                            'Dumbbell Walking Lunges (3 sets × 12 steps/leg)',
                        ],
                        'cues' => 'Maximize time under tension.',
                    ],
                    [
                        'dayName' => 'Saturday',
                        'isRest' => true,
                        'title' => 'Weekend Recovery',
                        'targetMuscles' => 'Systemic Recovery',
                        'duration' => '0 mins',
                        'intensity' => 'Rest',
                        'exercises' => ['Rest Day', 'Active Mobility'],
                        'cues' => 'Prioritize whole-food nutrition and recovery.',
                    ],
                    [
                        'dayName' => 'Sunday',
                        'isRest' => true,
                        'title' => 'Full Day Rest',
                        'targetMuscles' => 'Nervous System Recovery',
                        'duration' => '0 mins',
                        'intensity' => 'Rest',
                        'exercises' => ['Full Day Rest'],
                        'cues' => 'Rest well for Monday compound lifts.',
                    ],
                ],
            ],
            [
                'slug' => 'arnold',
                'name' => 'Arnold Golden Era Split',
                'tagline' => 'Classic Antagonistic Muscle Pairings by Arnold Schwarzenegger',
                'frequency' => '6 Training Days • 1 Rest Day',
                'difficulty' => 'Advanced Bodybuilder',
                'description' => 'Super-sets opposing muscle groups (Chest with Back, Biceps with Triceps) for extreme blood flow, time efficiency, and upper-body density.',
                'is_facility_preset' => true,
                'is_featured' => false,
                'created_by_name' => $authorName,
                'created_by_role' => 'Gym Owner',
                'days' => [
                    [
                        'dayName' => 'Monday',
                        'isRest' => false,
                        'title' => 'Chest & Back Volume Supersets',
                        'targetMuscles' => 'Pectorals, Lats, Rhomboids',
                        'duration' => '70 mins',
                        'intensity' => 'Extreme',
                        'exercises' => [
                            'Barbell Flat Bench Press superset with Wide-Grip Chin-Ups (4 sets × 8-10 reps)',
                            'Incline Dumbbell Press superset with Bent-Over Barbell Rows (4 sets × 10 reps)',
                            'Dumbbell Flyes superset with Straight-Arm Cable Pullovers (3 sets × 12 reps)',
                        ],
                        'cues' => 'Alternate antagonist sets with minimal rest between pairs.',
                    ],
                    [
                        'dayName' => 'Tuesday',
                        'isRest' => false,
                        'title' => 'Shoulders, Biceps & Triceps Gun Show',
                        'targetMuscles' => 'Deltoids, Biceps, Triceps',
                        'duration' => '65 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Seated Arnold Dumbbell Press (4 sets × 10 reps)',
                            'Barbell Standing Military Press (3 sets × 8 reps)',
                            'Standing Barbell Curls superset with Skull Crushers (4 sets × 10 reps)',
                            'Incline Dumbbell Curls superset with Cable Triceps Pressdowns (3 sets × 12 reps)',
                        ],
                        'cues' => 'Maintain strict form without swinging weight.',
                    ],
                    [
                        'dayName' => 'Wednesday',
                        'isRest' => false,
                        'title' => 'Legs, Hamstrings & Calves Power',
                        'targetMuscles' => 'Quadriceps, Hamstrings, Calves, Lower Back',
                        'duration' => '70 mins',
                        'intensity' => 'Extreme',
                        'exercises' => [
                            'Barbell Back Squats (5 sets × 8-12 reps)',
                            'Stiff-Legged Deadlifts (4 sets × 10 reps)',
                            'Leg Press superset with Lying Leg Curls (4 sets × 12 reps)',
                            'Standing & Seated Calf Raises (5 sets × 15 reps)',
                        ],
                        'cues' => 'Drive through the whole foot and descend to parallel.',
                    ],
                    [
                        'dayName' => 'Thursday',
                        'isRest' => false,
                        'title' => 'Chest & Back Density & Thickness',
                        'targetMuscles' => 'Pectorals, Middle Back, Lats',
                        'duration' => '65 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Incline Barbell Bench Press (4 sets × 8 reps)',
                            'T-Bar Rows (4 sets × 10 reps)',
                            'Cable Crossovers superset with Seated Cable Rows (3 sets × 12 reps)',
                            'Parallel Bar Dips to failure (3 sets)',
                        ],
                        'cues' => 'Focus on peak contraction squeeze on all rowing patterns.',
                    ],
                    [
                        'dayName' => 'Friday',
                        'isRest' => false,
                        'title' => 'Delts, Biceps & Triceps Isolation Pump',
                        'targetMuscles' => 'Lateral/Rear Delts, Biceps, Triceps',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Standing Lateral Dumbbell Raises (5 sets × 12-15 reps)',
                            'Rear Delt Face Pulls (4 sets × 15 reps)',
                            'Preacher Curls superset with Overhead Dumbbell Extensions (4 sets × 10 reps)',
                            'Concentration Curls superset with Triceps Kickbacks (3 sets × 12 reps)',
                        ],
                        'cues' => 'Continuous tension and relentless blood-flow.',
                    ],
                    [
                        'dayName' => 'Saturday',
                        'isRest' => false,
                        'title' => 'Leg Hypertrophy & Abdominal Circuit',
                        'targetMuscles' => 'Quadriceps, Glutes, Abs, Calves',
                        'duration' => '65 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Front Squats (4 sets × 10 reps)',
                            'Dumbbell Bulgarian Split Squats (3 sets × 10 reps/side)',
                            'Walking Lunges (3 sets × 20 steps)',
                            'Hanging Leg Raises & Cable Woodchoppers (4 sets × 15 reps)',
                        ],
                        'cues' => 'Complete unilateral movements with controlled pace.',
                    ],
                    [
                        'dayName' => 'Sunday',
                        'isRest' => true,
                        'title' => 'Complete Rest & Regeneration',
                        'targetMuscles' => 'Full Body / CNS Recovery',
                        'duration' => '0 mins',
                        'intensity' => 'Rest',
                        'exercises' => [
                            'Full Rest Day',
                            'Hydration, High-Protein Meals & Sleep',
                        ],
                        'cues' => 'Recharge for another intense week of dedicated body-part training.',
                    ],
                ],
            ],
            [
                'slug' => 'full_body',
                'name' => 'Full Body 3-Day Foundational',
                'tagline' => 'High-Frequency Heavy Compound Movements for Total Athleticism',
                'frequency' => '3 Training Days • 4 Rest Days',
                'difficulty' => 'Beginner / Athletic Longevity',
                'description' => 'Hits major movement patterns (squat, hinge, push, pull) 3 times weekly. Maximizes neuromuscular adaptation while providing 4 full recovery days.',
                'is_facility_preset' => true,
                'is_featured' => false,
                'created_by_name' => $authorName,
                'created_by_role' => 'Gym Owner',
                'days' => [
                    [
                        'dayName' => 'Monday',
                        'isRest' => false,
                        'title' => 'Full Body A — Heavy Squat & Horizontal Push/Pull',
                        'targetMuscles' => 'Quads, Chest, Upper Back, Core',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Barbell Back Squats (4 sets × 6 reps)',
                            'Barbell Flat Bench Press (4 sets × 6 reps)',
                            'Chest-Supported Dumbbell Rows (4 sets × 8 reps)',
                            'Plank with Shoulder Taps (3 sets × 45 secs)',
                        ],
                        'cues' => 'Prioritize load progression with clean, repeatable mechanics.',
                    ],
                    [
                        'dayName' => 'Tuesday',
                        'isRest' => true,
                        'title' => 'Active Mobility & Aerobic Recovery',
                        'targetMuscles' => 'Joints, Soft Tissue, Cardiovascular Base',
                        'duration' => '30 mins',
                        'intensity' => 'Low',
                        'exercises' => [
                            'Zone 2 Incline Walking (25 mins)',
                            '90/90 Hip Mobility & Thoracic Extension Drills (10 mins)',
                        ],
                        'cues' => 'Stay relaxed; nose-breathing only during Zone 2 work.',
                    ],
                    [
                        'dayName' => 'Wednesday',
                        'isRest' => false,
                        'title' => 'Full Body B — Deadlift & Vertical Push/Pull',
                        'targetMuscles' => 'Hamstrings, Glutes, Lats, Shoulders',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Conventional Barbell Deadlifts (4 sets × 5 reps)',
                            'Standing Barbell Overhead Press (4 sets × 6 reps)',
                            'Neutral-Grip Lat Pulldowns or Weighted Pull-Ups (4 sets × 8 reps)',
                            'Hanging Knee Raises (3 sets × 12 reps)',
                        ],
                        'cues' => 'Lock lats in before breaking deadlift off the floor.',
                    ],
                    [
                        'dayName' => 'Thursday',
                        'isRest' => true,
                        'title' => 'Rest & Tissue Restoration',
                        'targetMuscles' => 'Musculoskeletal Recovery',
                        'duration' => '0 mins',
                        'intensity' => 'Rest',
                        'exercises' => [
                            'Full Rest Day',
                            'Hydration & Nutrient Replenishment',
                        ],
                        'cues' => 'Sleep at least 8 hours to facilitate muscle tissue protein synthesis.',
                    ],
                    [
                        'dayName' => 'Friday',
                        'isRest' => false,
                        'title' => 'Full Body C — Unilateral Strength & Hypertrophy Finisher',
                        'targetMuscles' => 'Glutes, Hamstrings, Chest, Delts, Arms',
                        'duration' => '60 mins',
                        'intensity' => 'High',
                        'exercises' => [
                            'Bulgarian Split Squats (3 sets × 8 reps/side)',
                            'Romanian Deadlifts (3 sets × 10 reps)',
                            'Incline Dumbbell Bench Press (3 sets × 10 reps)',
                            'Seated Cable Rows (3 sets × 10 reps)',
                            'Bicep Curl & Tricep Pushdown Superset (3 sets × 12 reps)',
                        ],
                        'cues' => 'Maintain solid posture and strict cadence throughout.',
                    ],
                    [
                        'dayName' => 'Saturday',
                        'isRest' => true,
                        'title' => 'Weekend Active Recreation',
                        'targetMuscles' => 'General Movement & Mental Health',
                        'duration' => '30 mins',
                        'intensity' => 'Low',
                        'exercises' => [
                            'Outdoor Walking, Hiking, or Casual Cycling',
                            'Static Stretching for Hamstrings and Hip Flexors',
                        ],
                        'cues' => 'Enjoy movement outside the gym environment.',
                    ],
                    [
                        'dayName' => 'Sunday',
                        'isRest' => true,
                        'title' => 'System Reset & Mental Preparation',
                        'targetMuscles' => 'CNS & Cellular Recovery',
                        'duration' => '0 mins',
                        'intensity' => 'Rest',
                        'exercises' => [
                            'Full Rest Day',
                            'Hydration & Protein Prep for the Week',
                        ],
                        'cues' => 'Rest completely so you arrive Monday loaded with energy.',
                    ],
                ],
            ],
        ];

        foreach ($starterPresets as $presetData) {
            $days = $presetData['days'];
            unset($presetData['days']);

            $split = WorkoutSplit::withoutTenant()->create(array_merge($presetData, [
                'gym_id' => $gym->id,
                'creator_id' => $creatorId,
                'is_active' => true,
            ]));

            foreach ($days as $idx => $dayData) {
                WorkoutSplitDay::withoutTenant()->create([
                    'workout_split_id' => $split->id,
                    'gym_id' => $gym->id,
                    'day_name' => $dayData['dayName'],
                    'day_index' => $idx,
                    'is_rest' => (bool) $dayData['isRest'],
                    'title' => $dayData['title'],
                    'target_muscles' => $dayData['targetMuscles'] ?? null,
                    'duration' => $dayData['duration'] ?? '60 mins',
                    'intensity' => $dayData['intensity'] ?? 'High',
                    'cues' => $dayData['cues'] ?? null,
                    'exercises' => $dayData['exercises'] ?? [],
                ]);
            }
        }
    }

    /**
     * Get all active splits for the given gym, formatted for frontend consumers.
     */
    public function getGymSplits(Gym $gym): array
    {
        $this->ensureGymStarterSplits($gym);

        $splits = WorkoutSplit::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('is_active', true)
            ->with(['days' => fn ($q) => $q->orderBy('day_index', 'asc')])
            ->orderBy('is_featured', 'desc')
            ->orderBy('id', 'asc')
            ->get();

        return $splits->map(function (WorkoutSplit $split) use ($gym) {
            $days = $split->days->map(function (WorkoutSplitDay $d) {
                return [
                    'dayName' => $d->day_name,
                    'dayIndex' => (int) $d->day_index,
                    'isRest' => (bool) $d->is_rest,
                    'title' => $d->title,
                    'targetMuscles' => $d->target_muscles ?: 'General',
                    'duration' => $d->duration ?: '60 mins',
                    'intensity' => $d->intensity ?: 'High',
                    'cues' => $d->cues ?: '',
                    'exercises' => is_array($d->exercises) ? $d->exercises : [],
                ];
            })->toArray();

            return [
                'id' => (string) $split->id,
                'slug' => $split->slug,
                'name' => $split->name,
                'tagline' => $split->tagline ?: '',
                'frequency' => $split->frequency ?: '5 Training Days • 2 Rest Days',
                'difficulty' => $split->difficulty ?: 'Intermediate',
                'description' => $split->description ?: '',
                'isFacilityPreset' => (bool) $split->is_facility_preset,
                'isFeatured' => (bool) $split->is_featured,
                'createdByName' => $split->created_by_name ?: 'Gym Staff',
                'createdByRole' => $split->created_by_role ?: 'Gym Owner',
                'gymId' => $gym->id,
                'gymName' => $gym->name,
                'createdAt' => $split->created_at?->toISOString() ?: now()->toISOString(),
                'days' => $days,
            ];
        })->toArray();
    }

    /**
     * Store or update a workout split with its 7 days strictly scoped to the active gym.
     */
    public function storeSplit(Gym $gym, User $user, array $data): WorkoutSplit
    {
        $splitId = $data['id'] ?? null;
        $slug = !empty($data['slug']) ? Str::slug($data['slug'], '_') : Str::slug($data['name'], '_') . '_' . substr(uniqid(), -4);

        $splitData = [
            'gym_id' => $gym->id,
            'creator_id' => $user->id,
            'name' => $data['name'],
            'slug' => $slug,
            'tagline' => $data['tagline'] ?? null,
            'description' => $data['description'] ?? null,
            'difficulty' => $data['difficulty'] ?? 'Intermediate',
            'frequency' => $data['frequency'] ?? '5 Training Days • 2 Rest Days',
            'is_facility_preset' => true,
            'is_active' => true,
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'created_by_name' => $user->name,
            'created_by_role' => $user->role === 'owner' ? 'Gym Owner' : 'Coach',
        ];

        if ($splitId && is_numeric($splitId)) {
            $split = WorkoutSplit::withoutTenant()
                ->where('gym_id', $gym->id)
                ->findOrFail((int) $splitId);
            $split->update($splitData);
        } else {
            $split = WorkoutSplit::withoutTenant()->create($splitData);
        }

        // Recreate the 7 days
        if (!empty($data['days']) && is_array($data['days'])) {
            WorkoutSplitDay::withoutTenant()
                ->where('workout_split_id', $split->id)
                ->where('gym_id', $gym->id)
                ->delete();

            $dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
            foreach ($data['days'] as $idx => $dayData) {
                $dayName = $dayData['dayName'] ?? $dayNames[$idx] ?? 'Day ' . ($idx + 1);
                $isRest = (bool) ($dayData['isRest'] ?? false);

                WorkoutSplitDay::withoutTenant()->create([
                    'workout_split_id' => $split->id,
                    'gym_id' => $gym->id,
                    'day_name' => $dayName,
                    'day_index' => (int) $idx,
                    'is_rest' => $isRest,
                    'title' => $dayData['title'] ?? ($isRest ? 'Rest Day' : "{$dayName} Routine"),
                    'target_muscles' => $dayData['targetMuscles'] ?? null,
                    'duration' => $dayData['duration'] ?? ($isRest ? '0 mins' : '60 mins'),
                    'intensity' => $dayData['intensity'] ?? ($isRest ? 'Rest' : 'High'),
                    'cues' => $dayData['cues'] ?? null,
                    'exercises' => $dayData['exercises'] ?? [],
                ]);
            }
        }

        return $split->load('days');
    }

    /**
     * Delete a split strictly scoped to the active gym.
     */
    public function deleteSplit(Gym $gym, int $splitId): bool
    {
        $split = WorkoutSplit::withoutTenant()
            ->where('gym_id', $gym->id)
            ->findOrFail($splitId);

        WorkoutSplitDay::withoutTenant()
            ->where('workout_split_id', $split->id)
            ->where('gym_id', $gym->id)
            ->delete();

        return (bool) $split->delete();
    }

    /**
     * Set member active split in member_profiles table strictly scoped to member and gym.
     */
    public function setMemberActiveSplit(Gym $gym, User $member, string $splitSlug, ?int $splitId = null): MemberProfile
    {
        $profile = MemberProfile::withoutTenant()->firstOrCreate(
            ['user_id' => $member->id, 'gym_id' => $gym->id],
            [
                'first_name' => explode(' ', $member->name)[0] ?? 'Athlete',
                'last_name' => explode(' ', $member->name, 2)[1] ?? '',
                'fitness_goals' => 'Muscle Gain (Hypertrophy Split)',
                'activity_level' => 'Very Active (6-7 training days)',
                'unit_preference' => 'Metric (kg, cm)',
            ]
        );

        $profile->update([
            'active_split_slug' => $splitSlug,
            'active_split_id' => $splitId,
        ]);

        return $profile;
    }

    /**
     * Log a completed set for an exercise, record volume, and update streak.
     */
    public function logSet(User $user, int $workoutExerciseId, float $weightKg, int $reps, ?int $restSeconds = 60): array
    {
        $we = WorkoutExercise::findOrFail($workoutExerciseId);
        $workout = Workout::withoutTenant()->findOrFail($we->workout_id);
        $gymId = $workout->gym_id ?? $user->gym_id ?? 1;

        // Strict cross-tenant check: ensure workout belongs to athlete's gym
        if ($workout && $workout->gym_id) {
            $workoutGymId = (int) $workout->gym_id;

            if ($user->isSuperAdmin()) {
                $supportSession = session('support_session');
                $sessionGymId = $supportSession['gym_id'] ?? session('impersonated_gym_id');
                $expiresAt = $supportSession['expires_at'] ?? 0;
                $hasValidSession = $sessionGymId && ((int) $sessionGymId === $workoutGymId) && ($expiresAt === 0 || now()->timestamp <= $expiresAt);

                if (!$hasValidSession) {
                    abort(403, 'Access denied: Super Admin requires an active audited support session for this facility to log workout routines.');
                }
            } else {
                $userBelongs = ($user->gym_id === $workoutGymId)
                    || $user->gyms()->where('gyms.id', $workoutGymId)->exists()
                    || \Illuminate\Support\Facades\DB::table('gym_user')->where('gym_id', $workoutGymId)->where('user_id', $user->id)->exists();

                if (!$userBelongs) {
                    abort(403, 'Access denied. You cannot log workout sets against another facility\'s routine.');
                }
            }
        }

        $volume = round($weightKg * $reps, 2);

        $log = ProgressLog::create([
            'gym_id' => $gymId,
            'user_id' => $user->id,
            'workout_exercise_id' => $workoutExerciseId,
            'type' => 'volume',
            'value' => $volume,
            'log_date' => Carbon::today(),
            'notes' => "Logged {$weightKg} kg x {$reps} reps.",
        ]);

        // Auto-increment habit streak
        $streak = $this->streakService->recordActivity($user);

        // Calculate today's cumulative volume lifted
        $todayVolume = (float) ProgressLog::where('user_id', $user->id)
            ->whereDate('log_date', Carbon::today())
            ->where('type', 'volume')
            ->sum('value');

        return [
            'logId' => $log->id,
            'volume' => $volume,
            'todayVolume' => $todayVolume,
            'currentStreak' => $streak->current_streak,
            'longestStreak' => $streak->longest_streak,
        ];
    }

    /**
     * Get all available system presets with summary metadata.
     */
    public function getPresetSummaries(): array
    {
        return [
            [
                'slug' => 'fitforge_facility_power',
                'title' => 'FitForge Athletic Conditioning & Power',
                'tag' => '5-Day Hypertrophy & Power',
                'badgeColor' => 'gold',
                'difficulty' => 'Intermediate',
                'days' => ['Monday', 'Tuesday', 'Thursday', 'Friday', 'Saturday'],
                'description' => 'Periodized split combining compound acceleration with targeted hypertrophy and core stability.',
            ],
            [
                'slug' => 'ppl',
                'title' => 'Push / Pull / Legs (PPL)',
                'tag' => '6-Day Hypertrophy',
                'badgeColor' => 'gold',
                'difficulty' => 'Intermediate',
                'days' => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                'description' => 'Classic push-pull-legs sequence that maximizes recovery by grouping synergistic muscle groups together.',
            ],
            [
                'slug' => 'upper_lower',
                'title' => 'Upper / Lower Power Split',
                'tag' => '4-Day Strength & Size',
                'badgeColor' => 'cyan',
                'difficulty' => 'Intermediate',
                'days' => ['Monday', 'Tuesday', 'Thursday', 'Friday'],
                'description' => 'Alternating upper and lower body power days for balanced mass and functional power output.',
            ],
            [
                'slug' => 'arnold',
                'title' => 'Arnold Golden Era Split',
                'tag' => '6-Day High Volume',
                'badgeColor' => 'gold',
                'difficulty' => 'Advanced',
                'days' => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                'description' => 'Antagonistic superset volume pairing Chest & Back together, Delts & Arms, and Legs.',
            ],
            [
                'slug' => 'full_body',
                'title' => 'Full Body Functional Strength',
                'tag' => '3-Day Conditioning',
                'badgeColor' => 'cyan',
                'difficulty' => 'Beginner',
                'days' => ['Monday', 'Wednesday', 'Friday'],
                'description' => 'Compound functional movements hit three times per week. Maximizes caloric expenditure and athletic coordination.',
            ],
        ];
    }
}
