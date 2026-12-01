export interface SplitDay {
    dayName: string;
    isRest: boolean;
    title: string;
    targetMuscles: string;
    duration: string;
    intensity: string;
    exercises: string[];
    cues?: string;
}

export interface SplitPreset {
    id: string;
    slug?: string;
    name: string;
    tagline: string;
    frequency: string;
    difficulty: string;
    description: string;
    days: SplitDay[];
    isFacilityPreset?: boolean;
    gymId?: number;
    gymName?: string;
    createdByName?: string;
    createdByRole?: string;
    createdAt?: string;
    isFeatured?: boolean;
}

export const DEFAULT_SPLIT_PRESETS: SplitPreset[] = [
    {
        id: 'fitforge_facility_power',
        name: 'FitForge Athletic Conditioning & Power',
        tagline: 'Facility-Standardized Periodized Split for Power & Lean Mass',
        frequency: '5 Training Days • 2 Rest Days',
        difficulty: 'Intermediate / Advanced',
        description: 'Standardized coaching split curated by FitForge facility head trainers. Combines compound acceleration with targeted hypertrophy and core stability.',
        isFacilityPreset: true,
        createdByName: 'Gym Owner',
        createdByRole: 'Gym Owner',
        gymName: 'FitForge Club',
        isFeatured: true,
        days: [
            {
                dayName: 'Monday',
                isRest: false,
                title: 'Upper Compound Power & Chest Focus',
                targetMuscles: 'Pectoralis Major, Anterior Deltoids, Triceps Brachii',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Barbell Bench Press (4 sets × 6-8 reps)',
                    'Incline Dumbbell Press (3 sets × 8-10 reps)',
                    'Weighted Dips (3 sets × 10 reps)',
                    'Standing Barbell Overhead Press (3 sets × 8 reps)',
                    'Cable Overhead Triceps Extensions (3 sets × 12 reps)',
                ],
                cues: 'Drive feet firmly into floor; bar path straight over mid-sternum.',
            },
            {
                dayName: 'Tuesday',
                isRest: false,
                title: 'Posterior Chain Explosiveness & Back Width',
                targetMuscles: 'Latissimus Dorsi, Posterior Deltoids, Spinal Erectors, Biceps',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Conventional Barbell Deadlifts (4 sets × 5 reps)',
                    'Wide-Grip Pull-Ups (4 sets × 8-10 reps)',
                    'Pendlay Rows (3 sets × 8 reps)',
                    'Rear Delt Dumbbell Flyes (4 sets × 15 reps)',
                    'Barbell Bicep Curls (3 sets × 10 reps)',
                ],
                cues: 'Brace core before pulling bar off the floor. Keep lats packed.',
            },
            {
                dayName: 'Wednesday',
                isRest: true,
                title: 'Active Mobility & Regeneration',
                targetMuscles: 'Full Body Mobility & Core Stabilization',
                duration: '30 mins',
                intensity: 'Low',
                exercises: [
                    'Foam Rolling & Thoracic Spine Extensions',
                    'Dynamic Hip Flexor & Hamstring Stretches',
                    'Zone 2 Aerobic Walk or Cycling (20-30 mins)',
                ],
                cues: 'Focus on diaphragmatic breathing and joint decompression.',
            },
            {
                dayName: 'Thursday',
                isRest: false,
                title: 'Quad Dominance & Athletic Leg Power',
                targetMuscles: 'Quadriceps, Glutes, Adductors, Calves',
                duration: '65 mins',
                intensity: 'Very High',
                exercises: [
                    'Barbell Back Squats (4 sets × 6 reps)',
                    'Bulgarian Split Squats (3 sets × 10 reps/leg)',
                    'Leg Press (3 sets × 12 reps)',
                    'Standing Calf Raises (4 sets × 15 reps)',
                    'Hanging Knee Raises (3 sets × 15 reps)',
                ],
                cues: 'Maintain upright torso and stable knee tracking over second toe.',
            },
            {
                dayName: 'Friday',
                isRest: false,
                title: 'Upper Hypertrophy & Arm Sculpting',
                targetMuscles: 'Deltoids, Upper Chest, Biceps, Triceps',
                duration: '55 mins',
                intensity: 'High',
                exercises: [
                    'Incline Dumbbell Flyes (3 sets × 12 reps)',
                    'Lateral Cable Raises (4 sets × 15 reps)',
                    'Close-Grip Bench Press (3 sets × 10 reps)',
                    'Hammer Curls with Dumbbells (3 sets × 12 reps)',
                    'Cable Face Pulls (3 sets × 15 reps)',
                ],
                cues: 'Control the eccentric phase for 2-3 seconds on arm isolations.',
            },
            {
                dayName: 'Saturday',
                isRest: false,
                title: 'Hamstring Density & Functional Core',
                targetMuscles: 'Hamstrings, Gluteus Medius, Core & Obliques',
                duration: '50 mins',
                intensity: 'Moderate',
                exercises: [
                    'Romanian Deadlifts (4 sets × 8-10 reps)',
                    'Lying Leg Curls (3 sets × 12 reps)',
                    'Barbell Hip Thrusts (3 sets × 10 reps)',
                    'Plank Hold (3 sets × 60 secs)',
                ],
                cues: 'Feel maximum hamstring stretch at the bottom of the hip hinge.',
            },
            {
                dayName: 'Sunday',
                isRest: true,
                title: 'Full Day Rest & Meal Preparation',
                targetMuscles: 'Systemic Nervous System Recovery',
                duration: '0 mins',
                intensity: 'Rest',
                exercises: [
                    'Full Day Rest & Regeneration',
                    'Weekly Athletic Nutrition Prep',
                    'Hydration Baseline: 3-4 Liters',
                ],
                cues: 'Sleep 8+ hours to prepare for next training microcycle.',
            },
        ],
    },
    {
        id: 'ppl',
        name: 'Push / Pull / Legs (PPL)',
        tagline: 'The Gold Standard for Hypertrophy & Progressive Overload',
        frequency: '6 Training Days • 1 Rest Day',
        difficulty: 'Intermediate / Advanced',
        description: 'Hits every primary muscle group twice per week with dedicated push, pull, and leg days for optimal frequency and volume.',
        days: [
            {
                dayName: 'Monday',
                isRest: false,
                title: 'Push A — Chest, Shoulders & Triceps',
                targetMuscles: 'Pectoralis Major, Anterior Deltoids, Triceps Brachii',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Incline Barbell Bench Press (4 sets × 8-10 reps)',
                    'Flat Dumbbell Chest Press (3 sets × 10-12 reps)',
                    'Standing Dumbbell Overhead Press (3 sets × 8-10 reps)',
                    'Cable Lateral Raises (4 sets × 15 reps)',
                    'Triceps Rope Pushdowns (3 sets × 12 reps)',
                ],
                cues: 'Maintain retracted scapula on all pressing movements. Control eccentric tempo.',
            },
            {
                dayName: 'Tuesday',
                isRest: false,
                title: 'Pull A — Lats, Upper Back & Biceps',
                targetMuscles: 'Latissimus Dorsi, Rhomboids, Biceps Brachii',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Conventional Barbell Deadlift (3 sets × 6 reps)',
                    'Wide-Grip Lat Pulldown (4 sets × 10-12 reps)',
                    'Chest-Supported T-Bar Row (3 sets × 10 reps)',
                    'Face Pulls with External Rotation (4 sets × 15 reps)',
                    'Incline Dumbbell Bicep Curls (3 sets × 12 reps)',
                ],
                cues: 'Initiate all rowing movements by driving elbows back towards the hips.',
            },
            {
                dayName: 'Wednesday',
                isRest: false,
                title: 'Legs A — Quads, Hamstrings & Calves',
                targetMuscles: 'Quadriceps, Hamstrings, Gluteus Maximus, Gastrocnemius',
                duration: '65 mins',
                intensity: 'Very High',
                exercises: [
                    'Barbell Back Squats (4 sets × 8 reps)',
                    'Romanian Deadlifts (4 sets × 10 reps)',
                    'Bulgarian Split Squats (3 sets × 12 reps/leg)',
                    'Leg Press Machine (3 sets × 12 reps)',
                    'Standing Calf Raises (4 sets × 15 reps)',
                ],
                cues: 'Hit parallel depth on squats with stable foot tripod. Hinge deeply on RDLs.',
            },
            {
                dayName: 'Thursday',
                isRest: false,
                title: 'Push B — Upper Chest & Lateral Delts',
                targetMuscles: 'Clavicular Pectorals, Lateral Deltoids, Long-Head Triceps',
                duration: '55 mins',
                intensity: 'High',
                exercises: [
                    'Incline Dumbbell Press (4 sets × 10 reps)',
                    'Seated Dumbbell Shoulder Press (4 sets × 8 reps)',
                    'Low-to-High Cable Flyes (3 sets × 15 reps)',
                    'Lean-Away Cable Lateral Raises (4 sets × 15 reps)',
                    'Lying EZ-Bar Skull Crushers (3 sets × 12 reps)',
                ],
                cues: 'Focus on maximum chest contraction at the apex of flyes.',
            },
            {
                dayName: 'Friday',
                isRest: false,
                title: 'Pull B — Mid-Back Density & Arm Focus',
                targetMuscles: 'Trapezius, Posterior Delts, Brachialis, Biceps',
                duration: '55 mins',
                intensity: 'High',
                exercises: [
                    'Neutral-Grip Weighted Pull-Ups (4 sets × 8 reps)',
                    'Barbell Bent-Over Rows (4 sets × 8-10 reps)',
                    'Single-Arm Cable Rows (3 sets × 12 reps)',
                    'Cross-Body Hammer Curls (4 sets × 12 reps)',
                    'Preacher Machine Curls (3 sets × 12 reps)',
                ],
                cues: 'Full extension at the bottom of curls; avoid shoulder shrugging.',
            },
            {
                dayName: 'Saturday',
                isRest: false,
                title: 'Legs B — Posterior Chain & Abdominals',
                targetMuscles: 'Hamstrings, Glute Medius, Core Abdominals, Soleus',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Hack Squats / Front Squats (4 sets × 10 reps)',
                    'Lying Hamstring Curls (4 sets × 12 reps)',
                    'Leg Extensions with 2s Squeeze (3 sets × 15 reps)',
                    'Seated Calf Raises (4 sets × 15 reps)',
                    'Hanging Captain Chair Leg Raises (4 sets × 15 reps)',
                ],
                cues: 'Hold 2-second peak contraction at the top of leg extensions.',
            },
            {
                dayName: 'Sunday',
                isRest: true,
                title: 'Active Recovery & Systemic Rest',
                targetMuscles: 'CNS Restoration, Muscular Tissue Repair',
                duration: '20 mins',
                intensity: 'Low',
                exercises: [
                    'Hydration Baseline: 3.2L Clean Water + Electrolytes',
                    '20-Minute Light Mobility Walk or Gentle Stretching',
                    'Tissue Foam Rolling (IT Bands, Quads & Thoracic Spine)',
                    '8+ Hours Restorative Sleep Target',
                ],
                cues: 'Rest day is when muscle proteins synthesize. Prioritize whole-food protein and restorative sleep.',
            },
        ],
    },
    {
        id: 'upper_lower',
        name: 'Upper / Lower Split',
        tagline: 'Maximum Strength Progression with Generous Recovery',
        frequency: '4 Training Days • 3 Rest Days',
        difficulty: 'All Athletic Levels',
        description: 'Ideal balance between heavy compound intensity and muscular recovery. Perfect for athletes balancing busy schedules.',
        days: [
            {
                dayName: 'Monday',
                isRest: false,
                title: 'Upper Body Power — Heavy Compounds',
                targetMuscles: 'Chest, Upper Back, Shoulders, Triceps',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Barbell Bench Press (4 sets × 5 reps)',
                    'Barbell Bent-Over Row (4 sets × 6 reps)',
                    'Standing Barbell Overhead Press (3 sets × 6 reps)',
                    'Bodyweight Pull-Ups (3 sets × 8 reps)',
                    'Barbell Bicep Curls (3 sets × 10 reps)',
                ],
                cues: 'Focus on pure force production and controlled eccentric bars.',
            },
            {
                dayName: 'Tuesday',
                isRest: false,
                title: 'Lower Body Power — Squat & Hinge',
                targetMuscles: 'Quadriceps, Posterior Chain, Calves, Core',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Barbell Back Squat (4 sets × 6 reps)',
                    'Romanian Deadlift (4 sets × 6 reps)',
                    'Leg Press (3 sets × 10 reps)',
                    'Standing Calf Raises (4 sets × 12 reps)',
                    'Ab Wheel Rollouts (3 sets × 12 reps)',
                ],
                cues: 'Brace core firmly with Valsalva maneuver before initiating descent.',
            },
            {
                dayName: 'Wednesday',
                isRest: true,
                title: 'Rest & Functional Mobility',
                targetMuscles: 'Joint Decompression & Soft Tissue Recovery',
                duration: '25 mins',
                intensity: 'Low',
                exercises: [
                    'Hip Flexor & Hamstring Dynamic Stretches',
                    'Thoracic Spine Foam Rolling & Arm Openers',
                    '30-Minute Low-Intensity Walk',
                ],
                cues: 'Decompress spine, hydrate, and maintain caloric protein intake.',
            },
            {
                dayName: 'Thursday',
                isRest: false,
                title: 'Upper Body Hypertrophy — Volume Focus',
                targetMuscles: 'Pectorals, Lats, Deltoids, Arms',
                duration: '55 mins',
                intensity: 'Moderate-High',
                exercises: [
                    'Incline Dumbbell Press (4 sets × 10 reps)',
                    'Chest-Supported T-Bar Row (4 sets × 10 reps)',
                    'Dumbbell Lateral Raises (4 sets × 15 reps)',
                    'Cable Chest Crossovers (3 sets × 15 reps)',
                    'Triceps Cable Pushdowns (3 sets × 12 reps)',
                ],
                cues: 'Target muscular fatigue and pump without compromising form.',
            },
            {
                dayName: 'Friday',
                isRest: false,
                title: 'Lower Body Hypertrophy — Unilateral Work',
                targetMuscles: 'Quads, Glutes, Hamstrings, Core',
                duration: '55 mins',
                intensity: 'Moderate-High',
                exercises: [
                    'Barbell Front Squats (4 sets × 8 reps)',
                    'Walking Dumbbell Lunges (3 sets × 12 reps/leg)',
                    'Lying Leg Curls (4 sets × 12 reps)',
                    'Seated Calf Raises (4 sets × 15 reps)',
                    'Cable Woodchoppers (3 sets × 15 reps/side)',
                ],
                cues: 'Focus on knee tracking over toes during lunges.',
            },
            {
                dayName: 'Saturday',
                isRest: true,
                title: 'Active Recovery & Cardio Conditioning',
                targetMuscles: 'Cardiovascular Restoration',
                duration: '30 mins',
                intensity: 'Low-Moderate',
                exercises: [
                    '20-Minute Zone 2 Low-Intensity Cycling or Incline Walk',
                    'Full-Body Static Mobility & Hip Openers',
                ],
                cues: 'Flush out lactic acid with steady aerobic movement.',
            },
            {
                dayName: 'Sunday',
                isRest: true,
                title: 'Full Rest & Weekly Restoration',
                targetMuscles: 'CNS Restoration',
                duration: '0 mins',
                intensity: 'Rest',
                exercises: [
                    'Full Day Rest and Muscle Synthesis',
                    'Meal Preparation for the Upcoming Athletic Week',
                    '8+ Hours Restorative Sleep',
                ],
                cues: 'Prepare nutrition and mentally prime for heavy Monday squats and benches.',
            },
        ],
    },
    {
        id: 'arnold',
        name: 'Arnold Golden Era Split',
        tagline: 'Classic Antagonistic Muscle Pairings by Arnold Schwarzenegger',
        frequency: '6 Training Days • 1 Rest Day',
        difficulty: 'Advanced Bodybuilder',
        description: 'Super-sets opposing muscle groups (Chest with Back, Biceps with Triceps) for extreme blood flow, time efficiency, and upper-body density.',
        days: [
            {
                dayName: 'Monday',
                isRest: false,
                title: 'Chest & Back — Antagonistic Supersets',
                targetMuscles: 'Pectoralis Major, Latissimus Dorsi, Rhomboids',
                duration: '65 mins',
                intensity: 'Very High',
                exercises: [
                    'Flat Barbell Bench Press superset with Wide Chins (4 sets × 10 reps)',
                    'Incline Dumbbell Press superset with Barbell Rows (4 sets × 10 reps)',
                    'Dumbbell Chest Flyes superset with Straight-Arm Pulldowns (3 sets × 12 reps)',
                    'Dumbbell Pullovers across bench (3 sets × 15 reps)',
                ],
                cues: 'Alternate sets without rest between chest and back movements for maximum pump.',
            },
            {
                dayName: 'Tuesday',
                isRest: false,
                title: 'Shoulders & Arms — Gun Blaster',
                targetMuscles: 'Deltoids, Biceps Brachii, Triceps Brachii',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Standing Barbell Military Press (4 sets × 8 reps)',
                    'Dumbbell Lateral Raises (4 sets × 12-15 reps)',
                    'Barbell Curls superset with Close-Grip Bench Press (4 sets × 10 reps)',
                    'Incline Dumbbell Curls superset with Overhead Triceps Ext (3 sets × 12 reps)',
                    'Reverse Barbell Forearm Curls (3 sets × 15 reps)',
                ],
                cues: 'Lock elbows during curls to prevent swinging momentum.',
            },
            {
                dayName: 'Wednesday',
                isRest: false,
                title: 'Legs & Lower Back — Heavy Foundation',
                targetMuscles: 'Quads, Hamstrings, Erector Spinae, Calves',
                duration: '65 mins',
                intensity: 'Very High',
                exercises: [
                    'Barbell Back Squats (5 sets × 8 reps)',
                    'Stiff-Legged Deadlifts (4 sets × 10 reps)',
                    'Leg Extension Machine (4 sets × 12 reps)',
                    'Lying Leg Curls (4 sets × 12 reps)',
                    'Standing Calf Raises (5 sets × 15 reps)',
                ],
                cues: 'Descend under control for 3 seconds on squats; explode on ascent.',
            },
            {
                dayName: 'Thursday',
                isRest: false,
                title: 'Chest & Back Volume — Aesthetic Shape',
                targetMuscles: 'Upper Chest, Lat Width, Mid-Back',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Incline Barbell Bench Press (4 sets × 10 reps)',
                    'Seated Cable Rows with V-Bar (4 sets × 12 reps)',
                    'Flat Dumbbell Flyes (3 sets × 12 reps)',
                    'Close-Grip Lat Pulldowns (3 sets × 12 reps)',
                    'Dumbbell Pullovers (3 sets × 15 reps)',
                ],
                cues: 'Deep chest stretch on pullovers with elevated ribcage.',
            },
            {
                dayName: 'Friday',
                isRest: false,
                title: 'Shoulders & Arms Volume — High Pump',
                targetMuscles: 'Lateral & Rear Delts, Biceps Peak, Triceps',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Seated Dumbbell Shoulder Press (4 sets × 10 reps)',
                    'Cable Face Pulls with External Rotation (4 sets × 15 reps)',
                    'Preacher Machine Curls (4 sets × 12 reps)',
                    'Triceps Rope Pushdowns (4 sets × 12 reps)',
                    'Hammer Strength Machine Dips (3 sets × 12 reps)',
                ],
                cues: 'Hold peak contraction for 1 full second on lateral raises and face pulls.',
            },
            {
                dayName: 'Saturday',
                isRest: false,
                title: 'Legs & Core — Quad Shred & Abdominals',
                targetMuscles: 'Quadriceps, Calves, Rectus Abdominis, Obliques',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Hack Squats (4 sets × 10 reps)',
                    'Bulgarian Split Squats (3 sets × 12 reps/leg)',
                    'Lying Hamstring Curls (4 sets × 12 reps)',
                    'Donkey / Leg Press Calf Raises (4 sets × 15 reps)',
                    'Hanging Roman Chair Leg Raises (4 sets × 20 reps)',
                ],
                cues: 'Keep tension continuous throughout the hack squat movement.',
            },
            {
                dayName: 'Sunday',
                isRest: true,
                title: 'Full Rest & Muscle Synthesis',
                targetMuscles: 'Central Nervous System & Muscle Repair',
                duration: '0 mins',
                intensity: 'Rest',
                exercises: [
                    'Complete Muscular & Joint Rest',
                    'Optimal Protein Synthesis Nutrition',
                    'Gentle 15-Minute Recovery Walk',
                ],
                cues: 'High volume requires disciplined rest. Stay hydrated and avoid strenuous activities.',
            },
        ],
    },
    {
        id: 'bro_split',
        name: 'Classic Body-Part "Bro Split"',
        tagline: 'Dedicated Muscle Focus for Maximum Volume & Full Isolation',
        frequency: '5 Training Days • 2 Rest Days',
        difficulty: 'Beginner / Intermediate',
        description: 'Focuses on one primary muscle group per day, enabling maximal localized volume and long recovery periods between sessions.',
        days: [
            {
                dayName: 'Monday',
                isRest: false,
                title: 'Chest Day — International Chest Focus',
                targetMuscles: 'Pectoralis Major, Minor & Anterior Delts',
                duration: '55 mins',
                intensity: 'High',
                exercises: [
                    'Flat Barbell Bench Press (4 sets × 8 reps)',
                    'Incline Dumbbell Press (4 sets × 10 reps)',
                    'Decline Hammer Strength Press (3 sets × 10 reps)',
                    'Cable Chest Flyes (4 sets × 15 reps)',
                    'Push-Ups to Technical Failure (3 sets × Max)',
                ],
                cues: 'Maintain chest arch and squeeze pectorals at top of every rep.',
            },
            {
                dayName: 'Tuesday',
                isRest: false,
                title: 'Back Day — Lats & Posterior Thickness',
                targetMuscles: 'Latissimus Dorsi, Rhomboids, Lower Back',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Conventional Deadlifts (4 sets × 6 reps)',
                    'Barbell Bent-Over Rows (4 sets × 8 reps)',
                    'Wide Lat Pulldowns (4 sets × 10 reps)',
                    'Seated Cable Rows (3 sets × 12 reps)',
                    'Straight-Arm Rope Pulldowns (3 sets × 15 reps)',
                ],
                cues: 'Keep flat spine on deadlifts; engage lats prior to bar lift-off.',
            },
            {
                dayName: 'Wednesday',
                isRest: false,
                title: 'Shoulders & Traps — Boulder Shoulders',
                targetMuscles: 'Deltoids (All 3 Heads) & Trapezius',
                duration: '50 mins',
                intensity: 'High',
                exercises: [
                    'Seated Dumbbell Overhead Press (4 sets × 8-10 reps)',
                    'Dumbbell Lateral Raises (5 sets × 12-15 reps)',
                    'Standing Barbell Front Raises (3 sets × 12 reps)',
                    'Reverse Pec Deck Rear Delt Flyes (4 sets × 15 reps)',
                    'Heavy Dumbbell Shrugs with 2s Squeeze (4 sets × 12 reps)',
                ],
                cues: 'Slightly bend elbows on lateral raises and lead with pinkies.',
            },
            {
                dayName: 'Thursday',
                isRest: false,
                title: 'Leg Day — Quad & Hamstring Destruction',
                targetMuscles: 'Quadriceps, Hamstrings, Glutes, Calves',
                duration: '65 mins',
                intensity: 'Very High',
                exercises: [
                    'Barbell Back Squats (5 sets × 8 reps)',
                    'Incline Leg Press (4 sets × 12 reps)',
                    'Walking Dumbbell Lunges (3 sets × 15 reps/leg)',
                    'Lying Hamstring Curls (4 sets × 12 reps)',
                    'Standing Calf Raises (5 sets × 15 reps)',
                ],
                cues: 'Do not lock out knees on leg press. Protect joint cartilage.',
            },
            {
                dayName: 'Friday',
                isRest: false,
                title: 'Arms & Core Day — Biceps & Triceps Blast',
                targetMuscles: 'Biceps Brachii, Triceps, Forearms, Core',
                duration: '50 mins',
                intensity: 'Moderate-High',
                exercises: [
                    'Barbell EZ-Curl (4 sets × 10 reps)',
                    'Lying Skull Crushers (4 sets × 10 reps)',
                    'Cross-Body Hammer Curls (3 sets × 12 reps)',
                    'Cable Triceps Pushdowns (4 sets × 12 reps)',
                    'Hanging Leg Raises (4 sets × 15 reps)',
                    'Plank Hold (3 sets × 60 secs)',
                ],
                cues: 'Keep elbows tucked into sides for isolated arm recruitment.',
            },
            {
                dayName: 'Saturday',
                isRest: true,
                title: 'Active Rest & Recovery',
                targetMuscles: 'Muscular Recovery & Soft Tissue Healing',
                duration: '20 mins',
                intensity: 'Low',
                exercises: [
                    'Light Outdoor Walking or Casual Cycling',
                    'Lower Back & Hip Mobility Stretches',
                    '3.0L Water Hydration Baseline',
                ],
                cues: 'Gentle aerobic flow accelerates recovery by flushing out metabolic byproducts.',
            },
            {
                dayName: 'Sunday',
                isRest: true,
                title: 'Full Rest & Weekly Meal Prep',
                targetMuscles: 'CNS Restoration',
                duration: '0 mins',
                intensity: 'Rest',
                exercises: [
                    'Full Day Rest and Regeneration',
                    'Weekly Nutritional Goal Planning',
                    '8+ Hours Restorative Sleep',
                ],
                cues: 'Recharge for another intense week of dedicated body-part training.',
            },
        ],
    },
    {
        id: 'full_body',
        name: 'Full Body 3-Day Foundational',
        tagline: 'High-Frequency Heavy Compound Movements for Total Athleticism',
        frequency: '3 Training Days • 4 Rest Days',
        difficulty: 'Beginner / Athletic Longevity',
        description: 'Hits major movement patterns (squat, hinge, push, pull) 3 times weekly. Maximizes neuromuscular adaptation while providing 4 full recovery days.',
        days: [
            {
                dayName: 'Monday',
                isRest: false,
                title: 'Full Body Workout A — Squat & Press Foundation',
                targetMuscles: 'Quads, Chest, Back, Triceps, Core',
                duration: '55 mins',
                intensity: 'High',
                exercises: [
                    'Barbell Back Squat (4 sets × 6 reps)',
                    'Flat Barbell Bench Press (4 sets × 6 reps)',
                    'Barbell Bent-Over Row (4 sets × 8 reps)',
                    'Overhead Dumbbell Triceps Extension (3 sets × 10 reps)',
                    'Hanging Knee Raises (3 sets × 15 reps)',
                ],
                cues: 'Rest 2-3 minutes between primary compound lifts for complete ATP replenishment.',
            },
            {
                dayName: 'Tuesday',
                isRest: true,
                title: 'Rest & Active Recovery',
                targetMuscles: 'Full Muscular Recovery',
                duration: '20 mins',
                intensity: 'Low',
                exercises: [
                    'Low-Intensity 20-Minute Incline Walk',
                    'Thoracic & Hamstring Dynamic Stretching',
                    '3.0L Water Intake',
                ],
                cues: 'Rest is where adaptation occurs. Keep activity strictly restorative.',
            },
            {
                dayName: 'Wednesday',
                isRest: false,
                title: 'Full Body Workout B — Deadlift & Overhead Power',
                targetMuscles: 'Posterior Chain, Shoulders, Lats, Biceps, Core',
                duration: '55 mins',
                intensity: 'High',
                exercises: [
                    'Conventional Barbell Deadlift (3 sets × 5 reps)',
                    'Standing Barbell Military Press (4 sets × 6 reps)',
                    'Wide Lat Pulldowns / Pull-Ups (4 sets × 8 reps)',
                    'Incline Dumbbell Bicep Curls (3 sets × 10 reps)',
                    'Weighted Plank Holds (3 sets × 60 secs)',
                ],
                cues: 'Reset breath and brace after every deadlift repetition on the floor.',
            },
            {
                dayName: 'Thursday',
                isRest: true,
                title: 'Rest Day — Joint Decompression',
                targetMuscles: 'CNS Restoration',
                duration: '15 mins',
                intensity: 'Low',
                exercises: [
                    'Spine Hanging & Hip Decompression',
                    'Quad & Calves Foam Rolling',
                    'Hydration and Electrolyte Replenishment',
                ],
                cues: 'Focus on full range mobility to prepare for Friday workout.',
            },
            {
                dayName: 'Friday',
                isRest: false,
                title: 'Full Body Workout C — Hypertrophy & Unilateral Work',
                targetMuscles: 'Legs, Upper Chest, Mid-Back, Deltoids',
                duration: '55 mins',
                intensity: 'Moderate-High',
                exercises: [
                    'Barbell Front Squat or Leg Press (4 sets × 8 reps)',
                    'Incline Dumbbell Chest Press (4 sets × 10 reps)',
                    'Seated Cable Rows with Neutral Grip (4 sets × 10 reps)',
                    'Romanian Deadlifts (3 sets × 10 reps)',
                    'Dumbbell Lateral Raises (3 sets × 15 reps)',
                ],
                cues: 'Control negative motion for 2 seconds on every repetition.',
            },
            {
                dayName: 'Saturday',
                isRest: true,
                title: 'Rest & Active Recreation',
                targetMuscles: 'Muscular Recovery',
                duration: '25 mins',
                intensity: 'Low',
                exercises: [
                    'Casual Outdoor Walk or Leisure Swimming',
                    'Full Body Stretching Routine',
                ],
                cues: 'Enjoy outdoor movement while muscles repair.',
            },
            {
                dayName: 'Sunday',
                isRest: true,
                title: 'Rest & Weekly Nutrition Planning',
                targetMuscles: 'Systemic Regeneration',
                duration: '0 mins',
                intensity: 'Rest',
                exercises: [
                    'Full Day Rest and Regeneration',
                    'Weekly Athletic Meal Preparation',
                    '8+ Hours Restorative Sleep',
                ],
                cues: 'Prepare nutrition and sleep soundly for Monday compound squat progression.',
            },
        ],
    },
];

const STORAGE_PRESETS_KEY = 'fitforge_workout_presets';
const STORAGE_ACTIVE_ID_KEY = 'fitforge_active_preset_id';

/**
 * Load all presets (with user additions and day modifications) from localStorage,
 * falling back to DEFAULT_SPLIT_PRESETS.
 */
export function loadSplitPresets(): SplitPreset[] {
    if (typeof window === 'undefined') return DEFAULT_SPLIT_PRESETS;
    try {
        const raw = localStorage.getItem(STORAGE_PRESETS_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        }
    } catch {
        // Fallback to default presets on parse error
    }
    return DEFAULT_SPLIT_PRESETS;
}

/**
 * Persist presets to localStorage.
 */
export function saveSplitPresets(presets: SplitPreset[]): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(presets));
        window.dispatchEvent(new CustomEvent('fitforge_presets_updated', { detail: presets }));
    } catch {
        // Storage quota or error safe
    }
}

/**
 * Load the active preset ID from localStorage, defaulting to 'ppl'.
 */
export function loadActivePresetId(): string {
    if (typeof window === 'undefined') return 'ppl';
    try {
        return localStorage.getItem(STORAGE_ACTIVE_ID_KEY) || 'ppl';
    } catch {
        return 'ppl';
    }
}

/**
 * Save active preset ID and notify listeners across tabs and workspaces.
 */
export function saveActivePresetId(id: string): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(STORAGE_ACTIVE_ID_KEY, id);
        window.dispatchEvent(new CustomEvent('fitforge_active_preset_changed', { detail: id }));
    } catch {
        // Storage safe
    }
}

/**
 * Save or update a facility split created by the Owner / Coach.
 */
export function saveFacilityPreset(preset: SplitPreset): SplitPreset[] {
    const existing = loadSplitPresets();
    const index = existing.findIndex((p) => p.id === preset.id);
    let updated: SplitPreset[];
    const stampedPreset: SplitPreset = {
        ...preset,
        isFacilityPreset: true,
        createdAt: preset.createdAt || new Date().toISOString(),
    };
    if (index >= 0) {
        updated = existing.map((p) => (p.id === preset.id ? stampedPreset : p));
    } else {
        updated = [stampedPreset, ...existing];
    }
    saveSplitPresets(updated);
    return updated;
}

/**
 * Delete a custom or facility split preset.
 */
export function deleteSplitPreset(presetId: string): SplitPreset[] {
    const existing = loadSplitPresets();
    const updated = existing.filter((p) => p.id !== presetId);
    saveSplitPresets(updated);
    return updated;
}

/**
 * Restore presets to default bundles.
 */
export function resetSplitPresetsToDefault(): SplitPreset[] {
    if (typeof window !== 'undefined') {
        try {
            localStorage.removeItem(STORAGE_PRESETS_KEY);
            window.dispatchEvent(new CustomEvent('fitforge_presets_updated', { detail: DEFAULT_SPLIT_PRESETS }));
        } catch {
            // Storage safe
        }
    }
    return DEFAULT_SPLIT_PRESETS;
}

/**
 * Get day index for today (0 = Monday, ..., 6 = Sunday).
 */
export function getTodayDayIndex(): number {
    const jsDay = new Date().getDay(); // 0 is Sun, 1 is Mon...
    return jsDay === 0 ? 6 : jsDay - 1;
}

/**
 * Resolve today's scheduled split day from a preset.
 */
export function getTodaySplitDay(preset: SplitPreset): { dayIndex: number; day: SplitDay } {
    const dayIndex = getTodayDayIndex();
    const day = preset.days[dayIndex] || preset.days[0];
    return { dayIndex, day };
}
