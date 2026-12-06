<?php

namespace App\Services;

class ExerciseTaxonomyService
{
    /**
     * Canonical 14 primary anatomy / training groups.
     *
     * @var array<int, string>
     */
    public const MUSCLE_GROUPS = [
        'Chest',
        'Back',
        'Shoulders',
        'Biceps',
        'Triceps',
        'Forearms',
        'Quads',
        'Hamstrings',
        'Glutes',
        'Calves',
        'Abs & Core',
        'Full Body',
        'Cardio & Conditioning',
        'Mobility & Flexibility',
    ];

    /**
     * Canonical 8 industry-standard training categories.
     *
     * @var array<int, string>
     */
    public const CATEGORIES = [
        'Strength (Compound)',
        'Strength (Isolation)',
        'Powerlifting & Olympic',
        'Calisthenics & Bodyweight',
        'Functional & HIIT',
        'Cardio & Conditioning',
        'Pilates',
        'Yoga & Mobility',
    ];

    /**
     * Canonical 11 standardized equipment classifications.
     *
     * @var array<int, string>
     */
    public const EQUIPMENT_LIST = [
        'Barbell',
        'Dumbbell',
        'Cable & Pulley',
        'Machine & Smith',
        'Kettlebell',
        'Resistance Band',
        'Bodyweight & Mat',
        'Pilates Reformer & Props',
        'Yoga Mat & Blocks',
        'Cardio Machine',
        'Functional & Turf',
    ];

    /**
     * Verified map of preset/common FitForge exercise names to exact free-exercise-db folder IDs.
     *
     * @var array<string, string>
     */
    public const FEDB_SYNONYMS = [
        'barbell bench press' => 'Barbell_Bench_Press_-_Medium_Grip',
        'barbell flat bench press' => 'Barbell_Bench_Press_-_Medium_Grip',
        'incline dumbbell press' => 'Incline_Dumbbell_Press',
        'incline dumbbell bench press (30°)' => 'Incline_Dumbbell_Press',
        'tricep rope pushdown' => 'Triceps_Pushdown_-_Rope_Attachment',
        'cable triceps rope pushdown' => 'Triceps_Pushdown_-_Rope_Attachment',
        'barbell close-grip bench press' => 'Close-Grip_Barbell_Bench_Press',
        'flat dumbbell bench press' => 'Dumbbell_Bench_Press',
        'barbell conventional deadlift' => 'Barbell_Deadlift',
        'barbell bent-over row (overhand)' => 'Bent_Over_Barbell_Row',
        'standing barbell overhead press (ohp)' => 'Standing_Military_Press',
        'overhead shoulder press' => 'Standing_Military_Press',
        'seated dumbbell shoulder press' => 'Dumbbell_Shoulder_Press',
        'standing dumbbell lateral raises' => 'Side_Lateral_Raise',
        'single-arm dumbbell push press' => 'One-Arm_Kettlebell_Push_Press',
        'single-arm cable lateral raise' => 'Cable_Seated_Lateral_Raise',
        'barbell romanian deadlift (rdl)' => 'Romanian_Deadlift',
        'romanian deadlift' => 'Romanian_Deadlift',
        'lying hamstring leg curl machine' => 'Lying_Leg_Curls',
        'standing machine calf raise' => 'Standing_Calf_Raises',
        'dumbbell hammer curls' => 'Hammer_Curls',
        'barbell skull crushers (lying tricep ext)' => 'Lying_Triceps_Press',
        'ab wheel rollouts (from knees)' => 'Ab_Roller',
        'hanging leg raises (straight leg)' => 'Hanging_Leg_Raise',
        'kettlebell russian swings' => 'One-Arm_Kettlebell_Swings',
        'wide-grip lat pulldown' => 'Wide-Grip_Lat_Pulldown',
        'seated cable row (neutral grip)' => 'Seated_Cable_Rows',
        'seated cable row (close v-bar grip)' => 'Seated_Cable_Rows',
        'face pulls (cable rope)' => 'Face_Pull',
        'barbell back squat' => 'Barbell_Full_Squat',
        'barbell high-bar back squat' => 'Barbell_Full_Squat',
        'barbell low-bar back squat' => 'Barbell_Full_Squat',
        'leg press (45° incline)' => 'Leg_Press',
        'barbell standing biceps curl' => 'Barbell_Curl',
        'leg extensions (machine)' => 'Leg_Extensions',
        'neutral-grip lat pulldown' => 'V-Bar_Pulldown',
        'bulgarian split squat (dumbbells)' => 'Split_Squat_with_Dumbbells',
        'bulgarian split squat (dumbbell)' => 'Split_Squat_with_Dumbbells',
        'dumbbell pullover (lying on bench)' => 'Bent-Arm_Dumbbell_Pullover',
        'seated arnold dumbbell press' => 'Arnold_Dumbbell_Press',
        'parallel bar triceps dips (bodyweight/weighted)' => 'Dips_-_Triceps_Version',
        'incline dumbbell biceps curl (45°)' => 'Incline_Dumbbell_Curl',
        'cable overhead rope triceps extension' => 'Cable_Rope_Overhead_Triceps_Extension',
        'overhead cable rope tricep extension' => 'Cable_Rope_Overhead_Triceps_Extension',
        'cable high-to-low crossover fly' => 'Cable_Crossover',
        'cable mid-chest standing fly' => 'Cable_Crossover',
        'one-arm dumbbell row' => 'One-Arm_Dumbbell_Row',
        'cable triceps straight-bar pushdown' => 'Triceps_Pushdown',
        'hack squat (machine)' => 'Hack_Squat',
        'walking dumbbell lunges' => 'Dumbbell_Lunges',
        'cable woodchoppers (high-to-low)' => 'Standing_Cable_Wood_Chop',
        'chest press machine (seated)' => 'Machine_Bench_Press',
        'reverse pec deck / rear delt fly' => 'Reverse_Machine_Flyes',
        'barbell shrugs (standing)' => 'Barbell_Shrug',
        'plank hold (elbows on gym floor)' => 'Plank',
        'hanging knee tucks' => 'Hanging_Leg_Raise',
        'barbell front squat (clean grip)' => 'Front_Barbell_Squat',
        'treadmill incline power sprints (hiit)' => 'Running_Treadmill',
        'standard bodyweight push-ups' => 'Pushups',
        'mountain climbers (gym floor)' => 'Mountain_Climbers',
        'concept2 indoor rower intervals (500m splits)' => 'Rowing_Stationary',
        'goblet squat (dumbbell/kettlebell)' => 'Goblet_Squat',
        'assault airbike high-intensity sprints' => 'Bicycling_Stationary',
        'kettlebell clean and press' => 'Double_Kettlebell_Push_Press',
        'stairmaster stepmill fat-burn intervals' => 'Stairmaster',
        'turkish get-up (kettlebell)' => 'Kettlebell_Turkish_Get-Up_Lunge_style',
        'treadmill zone 2 steady-state incline walk' => 'Walking_Treadmill',
    ];

    public static function fedbThumbnailForId(string $id): ?string
    {
        $relative = "images/exercises/fedb/{$id}/0.jpg";
        if (file_exists(public_path($relative))) {
            return '/'.$relative;
        }

        return null;
    }

    public static function mapFedbMuscle(string $rawMuscle): string
    {
        return match (strtolower(trim($rawMuscle))) {
            'chest' => 'Chest',
            'lats', 'middle back', 'lower back' => 'Back',
            'shoulders', 'traps', 'neck' => 'Shoulders',
            'biceps' => 'Biceps',
            'triceps' => 'Triceps',
            'forearms' => 'Forearms',
            'quadriceps' => 'Quads',
            'hamstrings' => 'Hamstrings',
            'glutes', 'abductors', 'adductors' => 'Glutes',
            'calves' => 'Calves',
            'abdominals' => 'Abs & Core',
            default => 'Full Body',
        };
    }

    /**
     * Transform a raw free-exercise-db record into FitForge's standardized taxonomy and human-readable format.
     *
     * @param  array<string, mixed>  $item
     * @return array<string, mixed>
     */
    public static function mapFedbExercise(array $item): array
    {
        $name = trim((string) ($item['name'] ?? ''));
        $rawCat = strtolower(trim((string) ($item['category'] ?? 'strength')));
        $rawMechanic = strtolower(trim((string) ($item['mechanic'] ?? 'compound')));
        $rawForce = strtolower(trim((string) ($item['force'] ?? '')));
        $rawEquip = strtolower(trim((string) ($item['equipment'] ?? 'body only')));
        $rawLevel = strtolower(trim((string) ($item['level'] ?? 'intermediate')));
        $primaryList = is_array($item['primaryMuscles'] ?? null) ? $item['primaryMuscles'] : [];
        $secondaryList = is_array($item['secondaryMuscles'] ?? null) ? $item['secondaryMuscles'] : [];

        $muscleGroup = match ($rawCat) {
            'cardio' => 'Cardio & Conditioning',
            'stretching' => 'Mobility & Flexibility',
            default => self::mapFedbMuscle((string) ($primaryList[0] ?? 'full body')),
        };

        $secondaryMuscles = [];
        foreach ($secondaryList as $sec) {
            $mapped = self::mapFedbMuscle((string) $sec);
            if ($mapped !== $muscleGroup && ! in_array($mapped, $secondaryMuscles, true)) {
                $secondaryMuscles[] = $mapped;
            }
        }
        if ($rawCat === 'cardio' || $rawCat === 'stretching') {
            foreach ($primaryList as $prim) {
                $mapped = self::mapFedbMuscle((string) $prim);
                if ($mapped !== $muscleGroup && ! in_array($mapped, $secondaryMuscles, true)) {
                    $secondaryMuscles[] = $mapped;
                }
            }
        }

        $category = match (true) {
            $rawCat === 'cardio' => 'Cardio & Conditioning',
            $rawCat === 'stretching' => 'Yoga & Mobility',
            $rawCat === 'powerlifting', $rawCat === 'olympic weightlifting' => 'Powerlifting & Olympic',
            $rawCat === 'plyometrics', $rawCat === 'strongman' => 'Functional & HIIT',
            $rawEquip === 'body only' || $rawEquip === 'none' => 'Calisthenics & Bodyweight',
            $rawMechanic === 'isolation' => 'Strength (Isolation)',
            default => 'Strength (Compound)',
        };

        $equipment = match (true) {
            $rawCat === 'cardio' && in_array($rawEquip, ['machine', 'other', 'none'], true) => 'Cardio Machine',
            $rawEquip === 'barbell' || $rawEquip === 'e-z curl bar' => 'Barbell',
            $rawEquip === 'dumbbell' => 'Dumbbell',
            $rawEquip === 'cable' => 'Cable & Pulley',
            $rawEquip === 'machine' => 'Machine & Smith',
            $rawEquip === 'kettlebells' => 'Kettlebell',
            $rawEquip === 'bands' => 'Resistance Band',
            $rawEquip === 'foam roll' || ($rawCat === 'stretching' && in_array($rawEquip, ['body only', 'none'], true)) => 'Yoga Mat & Blocks',
            $rawEquip === 'body only' || $rawEquip === 'none' => 'Bodyweight & Mat',
            default => 'Functional & Turf',
        };

        $difficulty = match ($rawLevel) {
            'beginner' => 'beginner',
            'expert' => 'advanced',
            default => 'intermediate',
        };

        $movementPattern = self::inferMovementPattern($name, $muscleGroup, $category, $rawForce);

        $rawSteps = is_array($item['instructions'] ?? null) ? $item['instructions'] : [];
        $cleanSteps = [];
        foreach ($rawSteps as $step) {
            $s = trim(preg_replace('/\s+/', ' ', (string) $step) ?? '');
            if ($s !== '') {
                $cleanSteps[] = rtrim($s, '.').'.';
            }
        }

        $recommendation = match (true) {
            $category === 'Cardio & Conditioning' => 'Recommended: 15–30 minutes steady pace or 6–8 interval rounds.',
            $category === 'Yoga & Mobility' => 'Recommended: Hold 30–45 seconds per side or 8–10 slow controlled reps.',
            $category === 'Powerlifting & Olympic' => 'Recommended: 4 sets of 3–6 controlled reps.',
            $category === 'Strength (Isolation)' => 'Recommended: 3 sets of 10–15 reps.',
            $category === 'Functional & HIIT' => 'Recommended: 3–4 sets of 8–12 explosive reps or 30s intervals.',
            default => 'Recommended: 3–4 sets of 8–12 reps.',
        };

        $instructions = count($cleanSteps) > 0
            ? implode(' ', $cleanSteps).' '.$recommendation
            : self::refineInstructions($name, '', $muscleGroup, $equipment);

        $id = (string) ($item['id'] ?? '');
        $thumbnailUrl = $id !== '' ? self::fedbThumbnailForId($id) : null;

        return [
            'name' => $name,
            'category' => $category,
            'muscle_group' => $muscleGroup,
            'secondary_muscles' => $secondaryMuscles,
            'equipment' => $equipment,
            'difficulty_level' => $difficulty,
            'movement_pattern' => $movementPattern,
            'instructions' => trim($instructions),
            'safety_notes' => self::inferSafetyNotes($muscleGroup, $movementPattern),
            'thumbnail_url' => $thumbnailUrl,
        ];
    }

    public static function normalizeMuscleGroup(string $name, string $rawMuscle = ''): string
    {
        $n = strtolower($name);
        $raw = strtolower(trim($rawMuscle));

        if (str_contains($n, 'pilates') && (str_contains($n, 'bridge') || str_contains($n, 'side-kick'))) {
            return 'Glutes';
        }
        if (str_contains($n, 'yoga') || str_contains($n, 'stretch') || str_contains($n, 'mobility') || str_contains($n, 'pigeon') || str_contains($n, "child's pose") || str_contains($n, 'cat-cow') || str_contains($n, 'foam roll') || str_contains($n, 'thoracic')) {
            return 'Mobility & Flexibility';
        }
        if ($raw === 'cardio' || str_contains($n, 'treadmill') || str_contains($n, 'elliptical') || str_contains($n, 'stair') || str_contains($n, 'airbike') || str_contains($n, 'skierg') || str_contains($n, 'rowing') || str_contains($n, 'sprint') || str_contains($n, 'spin bike') || str_contains($n, 'jump rope') || str_contains($n, 'jogging') || str_contains($n, 'incline walk')) {
            return 'Cardio & Conditioning';
        }
        if (str_contains($n, 'glute') || str_contains($n, 'hip thrust') || str_contains($n, 'kickback') || str_contains($n, 'abductor')) {
            return 'Glutes';
        }
        if (str_contains($n, 'calf') || str_contains($n, 'calves') || str_contains($n, 'soleus') || str_contains($n, 'gastroc')) {
            return 'Calves';
        }
        if (str_contains($n, 'hamstring') || str_contains($n, 'romanian') || str_contains($n, 'rdl') || str_contains($n, 'good morning') || str_contains($n, 'leg curl') || str_contains($n, 'nordic') || str_contains($n, 'stiff-leg')) {
            return 'Hamstrings';
        }
        if ($raw === 'legs' || $raw === 'quads' || str_contains($n, 'squat') || str_contains($n, 'lunge') || str_contains($n, 'leg press') || str_contains($n, 'leg extension') || str_contains($n, 'hack') || str_contains($n, 'step-up') || str_contains($n, 'quad')) {
            return 'Quads';
        }
        if (str_contains($n, 'forearm') || str_contains($n, 'wrist curl') || str_contains($n, 'farmer') || str_contains($n, 'grip')) {
            return 'Forearms';
        }
        if ($raw === 'biceps' || str_contains($n, 'bicep') || (str_contains($n, 'curl') && ! str_contains($n, 'leg curl') && ! str_contains($n, 'nordic'))) {
            return 'Biceps';
        }
        if ($raw === 'triceps' || str_contains($n, 'tricep') || str_contains($n, 'pushdown') || str_contains($n, 'skull crusher') || str_contains($n, 'skullcrusher') || str_contains($n, 'close-grip') || (str_contains($n, 'kickback') && str_contains($n, 'tricep'))) {
            return 'Triceps';
        }
        if ($raw === 'chest' || str_contains($n, 'bench press') || str_contains($n, 'chest') || str_contains($n, 'pec') || str_contains($n, 'fly') || str_contains($n, 'push-up') || str_contains($n, 'pushup')) {
            return 'Chest';
        }
        if ($raw === 'shoulders' || str_contains($n, 'shoulder') || str_contains($n, 'delt') || str_contains($n, 'overhead press') || str_contains($n, 'military press') || str_contains($n, 'arnold') || str_contains($n, 'lateral raise') || str_contains($n, 'upright row') || str_contains($n, 'face pull') || str_contains($n, 'shrug')) {
            return 'Shoulders';
        }
        if ($raw === 'back' || str_contains($n, 'row') || str_contains($n, 'pulldown') || str_contains($n, 'pull-up') || str_contains($n, 'chin-up') || str_contains($n, 'lat ') || str_contains($n, 'deadlift') || str_contains($n, 'pullover') || str_contains($n, 'back extension')) {
            return 'Back';
        }
        if (str_contains($raw, 'core') || str_contains($raw, 'ab') || str_contains($n, 'plank') || str_contains($n, 'crunch') || str_contains($n, 'sit-up') || str_contains($n, 'ab ') || str_contains($n, 'pallof') || str_contains($n, 'woodchop') || str_contains($n, 'russian twist') || str_contains($n, 'leg raise') || str_contains($n, 'knee tuck') || str_contains($n, 'hollow')) {
            return 'Abs & Core';
        }
        if (str_contains($raw, 'functional') || str_contains($n, 'kettlebell') || str_contains($n, 'clean') || str_contains($n, 'snatch') || str_contains($n, 'thruster') || str_contains($n, 'burpee') || str_contains($n, 'sled') || str_contains($n, 'turkish')) {
            return 'Full Body';
        }

        return in_array($rawMuscle, self::MUSCLE_GROUPS, true) ? $rawMuscle : 'Full Body';
    }

    public static function normalizeCategory(string $name, string $rawCategory = '', string $muscleGroup = ''): string
    {
        $n = strtolower($name);
        $raw = strtolower($rawCategory);

        if (str_contains($n, 'pilates') || $raw === 'pilates') {
            return 'Pilates';
        }
        if (str_contains($n, 'yoga') || str_contains($n, 'asana') || str_contains($n, 'salutation') || str_contains($n, 'stretch') || str_contains($n, 'mobility') || str_contains($n, 'foam roll') || str_contains($n, 'cat-cow') || str_contains($n, 'pigeon') || str_contains($n, "child's pose") || $muscleGroup === 'Mobility & Flexibility') {
            return 'Yoga & Mobility';
        }
        if ($muscleGroup === 'Cardio & Conditioning' || str_contains($raw, 'cardio')) {
            return 'Cardio & Conditioning';
        }
        if ((str_contains($n, 'snatch') && ! str_contains($n, 'rdl')) || str_contains($n, 'clean &') || str_contains($n, 'clean and') || str_contains($n, 'power clean') || (str_contains($n, 'deadlift') && ! str_contains($n, 'dumbbell')) || str_contains($n, 'spoto') || str_contains($n, 'paused bench') || str_contains($n, 'pin press') || str_contains($n, 'larsen')) {
            return 'Powerlifting & Olympic';
        }
        if (str_contains($n, 'kettlebell') || str_contains($n, 'battle rope') || str_contains($n, 'sled') || str_contains($n, 'prowler') || str_contains($n, 'burpee') || str_contains($n, 'box jump') || str_contains($n, 'medicine ball') || str_contains($n, 'farmer') || str_contains($n, 'turkish') || str_contains($n, 'pallof') || str_contains($n, 'thruster') || str_contains($n, 'landmine')) {
            return 'Functional & HIIT';
        }
        if (str_contains($raw, 'calisthenics') || str_contains($n, 'bodyweight') || str_contains($n, 'push-up') || str_contains($n, 'pushup') || str_contains($n, 'pull-up') || str_contains($n, 'chin-up') || str_contains($n, 'muscle-up') || (str_contains($n, 'dip') && ! str_contains($n, 'machine')) || str_contains($n, 'plank') || str_contains($n, 'dragon flag') || str_contains($n, 'hanging ')) {
            return 'Calisthenics & Bodyweight';
        }

        $isolationKeywords = ['fly', 'flye', 'crossover', 'curl', 'pushdown', 'extension', 'kickback', 'lateral raise', 'front raise', 'rear delt', 'shrug', 'calf raise', 'adduction', 'abduction', 'pullover', 'crunch', 'twist', 'face pull', 'y-raise', 'lu raise', 'woodchop'];
        foreach ($isolationKeywords as $kw) {
            if (str_contains($n, $kw)) {
                return 'Strength (Isolation)';
            }
        }

        return 'Strength (Compound)';
    }

    public static function normalizeEquipment(string $name, string $rawEquipment = ''): string
    {
        $combined = strtolower($name.' '.$rawEquipment);

        if (str_contains($combined, 'reformer') || str_contains($combined, 'magic circle')) {
            return 'Pilates Reformer & Props';
        }
        if (str_contains($combined, 'yoga') || str_contains($combined, 'asana') || str_contains($combined, 'salutation')) {
            return 'Yoga Mat & Blocks';
        }
        if (str_contains($combined, 'kettlebell')) {
            return 'Kettlebell';
        }
        if (str_contains($combined, 'band')) {
            return 'Resistance Band';
        }
        if (str_contains($combined, 'treadmill') || str_contains($combined, 'elliptical') || str_contains($combined, 'airbike') || str_contains($combined, 'assault') || str_contains($combined, 'concept2') || str_contains($combined, 'skierg') || str_contains($combined, 'stair') || str_contains($combined, 'spin bike') || str_contains($combined, 'ergometer') || str_contains($combined, 'cardio machine') || str_contains($combined, 'stationary bike')) {
            return 'Cardio Machine';
        }
        if (str_contains($combined, 'sled') || str_contains($combined, 'prowler') || str_contains($combined, 'battle rope') || str_contains($combined, 'plyo') || str_contains($combined, 'medicine ball') || str_contains($combined, 'jump rope') || str_contains($combined, 'turf')) {
            return 'Functional & Turf';
        }
        if (str_contains($combined, 'cable') || str_contains($combined, 'pulley') || str_contains($combined, 'rope pushdown') || str_contains($combined, 'crossover') || str_contains($combined, 'lat bar')) {
            return 'Cable & Pulley';
        }
        if (str_contains($combined, 'smith') || str_contains($combined, 'machine') || str_contains($combined, 'pec deck') || str_contains($combined, 'leg press') || str_contains($combined, 'hack squat') || str_contains($combined, 'reverse hyper')) {
            return 'Machine & Smith';
        }
        if (str_contains($combined, 'dumbbell') || str_contains($combined, 'db ')) {
            return 'Dumbbell';
        }
        if (str_contains($combined, 'barbell') || str_contains($combined, 'ez-bar') || str_contains($combined, 'ez bar') || str_contains($combined, 'swiss') || str_contains($combined, 'trap bar') || str_contains($combined, 'landmine') || str_contains($combined, 'olympic')) {
            return 'Barbell';
        }

        return 'Bodyweight & Mat';
    }

    public static function normalizeDifficulty(string $rawDifficulty = '', string $name = ''): string
    {
        $raw = strtolower(trim($rawDifficulty));
        if (str_contains($raw, 'elit')) {
            return 'elite';
        }
        if (str_contains($raw, 'adv') || str_contains($raw, 'exp')) {
            return 'advanced';
        }
        if (str_contains($raw, 'beg')) {
            return 'beginner';
        }
        if (str_contains($raw, 'inter')) {
            return 'intermediate';
        }

        $n = strtolower($name);
        if (str_contains($n, 'muscle-up') || str_contains($n, 'dragon flag') || str_contains($n, 'snatch') || str_contains($n, 'pistol')) {
            return 'elite';
        }
        if (str_contains($n, 'deficit') || str_contains($n, 'zercher') || str_contains($n, 'clean') || str_contains($n, 'nordic') || str_contains($n, 'crow')) {
            return 'advanced';
        }
        if (str_contains($n, 'machine') || str_contains($n, 'plank') || str_contains($n, 'walk') || str_contains($n, 'child')) {
            return 'beginner';
        }

        return 'intermediate';
    }

    public static function inferMovementPattern(string $name, string $muscleGroup, string $category, string $force = ''): string
    {
        $n = strtolower($name);

        if ($category === 'Pilates') {
            return 'Pilates Core Control';
        }
        if ($category === 'Yoga & Mobility') {
            return 'Yoga & Mobility Flow';
        }
        if ($category === 'Cardio & Conditioning') {
            return 'Cardiovascular Conditioning';
        }
        if (str_contains($n, 'bench') || str_contains($n, 'push-up') || str_contains($n, 'pushup') || str_contains($n, 'fly') || str_contains($n, 'dip') || str_contains($n, 'crossover')) {
            return 'Horizontal Push';
        }
        if (str_contains($n, 'overhead') || str_contains($n, 'shoulder press') || str_contains($n, 'military') || str_contains($n, 'arnold') || str_contains($n, 'lateral') || str_contains($n, 'raise')) {
            return 'Vertical Push & Shoulder Abduction';
        }
        if (str_contains($n, 'pulldown') || str_contains($n, 'pull-up') || str_contains($n, 'chin-up') || str_contains($n, 'muscle-up')) {
            return 'Vertical Pull';
        }
        if (str_contains($n, 'row') || str_contains($n, 'face pull')) {
            return 'Horizontal Pull';
        }
        if (str_contains($n, 'deadlift') || str_contains($n, 'rdl') || str_contains($n, 'hip thrust') || str_contains($n, 'glute bridge') || str_contains($n, 'good morning') || str_contains($n, 'swing') || str_contains($n, 'hyperextension')) {
            return 'Hip Hinge';
        }
        if (str_contains($n, 'lunge') || str_contains($n, 'split squat') || str_contains($n, 'step-up')) {
            return 'Lunge & Unilateral Drive';
        }
        if (str_contains($n, 'squat') || str_contains($n, 'leg press') || str_contains($n, 'hack')) {
            return 'Squat';
        }
        if (str_contains($n, 'curl') && ! str_contains($n, 'leg curl')) {
            return 'Elbow Flexion';
        }
        if (str_contains($n, 'tricep') || str_contains($n, 'pushdown') || str_contains($n, 'skull')) {
            return 'Elbow Extension';
        }
        if ($muscleGroup === 'Abs & Core') {
            return 'Core Stabilization';
        }
        if ($force === 'push') {
            return 'Push Movement';
        }
        if ($force === 'pull') {
            return 'Pull Movement';
        }

        return 'Targeted Resistance';
    }

    /**
     * @return array<int, string>
     */
    public static function inferSecondaryMuscles(string $muscleGroup, string $movementPattern): array
    {
        return match ($muscleGroup) {
            'Chest' => ['Shoulders', 'Triceps'],
            'Back' => ['Biceps', 'Shoulders'],
            'Shoulders' => ['Triceps', 'Abs & Core'],
            'Quads' => ['Glutes', 'Abs & Core'],
            'Hamstrings' => ['Glutes', 'Back'],
            'Glutes' => ['Hamstrings', 'Abs & Core'],
            'Biceps' => ['Forearms'],
            'Triceps' => ['Shoulders'],
            'Abs & Core' => ['Back', 'Glutes'],
            'Cardio & Conditioning' => ['Quads', 'Calves', 'Abs & Core'],
            'Full Body' => ['Abs & Core', 'Glutes', 'Shoulders'],
            default => [],
        };
    }

    public static function inferSafetyNotes(string $muscleGroup, string $movementPattern): string
    {
        if (str_contains($movementPattern, 'Hip Hinge')) {
            return 'Maintain a neutral spine with braced lats and core throughout the hinge; avoid rounding your lower back under load.';
        }
        if (str_contains($movementPattern, 'Squat') || str_contains($movementPattern, 'Lunge')) {
            return 'Keep your knees tracking smoothly over your toes with a braced torso and balanced mid-foot pressure.';
        }
        if (str_contains($movementPattern, 'Horizontal Push') || str_contains($movementPattern, 'Vertical Push')) {
            return 'Keep shoulder blades packed and avoid flaring elbows past 45–60 degrees to protect the anterior shoulder capsule.';
        }
        if (str_contains($movementPattern, 'Pull')) {
            return 'Initiate each pull by depressing and retracting your shoulder blades rather than shrugging into your neck.';
        }
        if ($muscleGroup === 'Abs & Core') {
            return 'Keep your ribs knitted down and avoid letting the lower back arch off neutral during fatigue.';
        }
        if ($muscleGroup === 'Cardio & Conditioning') {
            return 'Scale pace and intervals to your current fitness level and warm up joints for 3–5 minutes before peak intensity.';
        }

        return 'Use a controlled tempo through the full range of motion and choose a resistance that preserves clean posture on every rep.';
    }

    /**
     * Transform semicolon-separated terse notes into polished, human-readable coaching prose.
     */
    public static function refineInstructions(
        string $name,
        string $rawCue,
        string $muscleGroup,
        string $equipment,
        int|string $sets = 3,
        string $reps = '10-12 reps',
    ): string {
        $cleaned = trim(preg_replace('/\s+/', ' ', $rawCue) ?? '');

        if ($cleaned === '') {
            return "Set up with solid posture using {$equipment} targeting the {$muscleGroup}. Move smoothly through the full range of motion with controlled eccentric lowering, braced core tension, and strong concentric drive. Recommended: {$sets} sets of {$reps}.";
        }

        $recommendedSuffix = '';
        if (preg_match('/(Recommended:.*)$/i', $cleaned, $m)) {
            $recommendedSuffix = trim($m[1]);
            $cleaned = trim(substr($cleaned, 0, -strlen($m[1])));
        }

        $parts = array_values(array_filter(array_map('trim', explode(';', rtrim($cleaned, '.')))));
        $sentences = [];

        foreach ($parts as $part) {
            $part = rtrim($part, '.');
            if ($part === '') {
                continue;
            }
            $sentences[] = ucfirst($part).'.';
        }

        $body = implode(' ', $sentences);
        if ($body !== '' && count($sentences) === 1 && strlen($body) < 85) {
            $body .= " Maintain steady breathing and controlled tempo throughout each repetition targeting the {$muscleGroup}.";
        }

        if ($recommendedSuffix !== '') {
            return trim($body.' '.$recommendedSuffix);
        }

        return trim($body." Recommended: {$sets} sets of {$reps}.");
    }
}
