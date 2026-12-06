<?php

namespace Database\Seeders;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Category;
use App\Models\EmployeeProfile;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\LostAndFound;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutExercise;
use App\Services\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        app(TenantContext::class)->runWithoutTenant(function () {
            $this->seedDatabase();
        });
    }

    protected function seedDatabase(): void
    {
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // 1. Seed 28 Granular Permissions from Codebase A
        $permissions = [
            // Financial (Owner-Only)
            'financial.dashboard',
            'financial.reports',
            'financial.ledger',
            'financial.dues',
            'financial.receipts_general',
            'financial.exports',
            'view_financials',
            'manage_bookings',
            'payments.record',
            // Administration
            'manage_settings',
            'manage_staff',
            // Memberships
            'manage_plans',
            'manage_categories',
            'manage_members',
            'view_members',
            'manage_freezes',
            'manage_financial_policies',
            // Refunds
            'refunds.view_assigned',
            'refunds.request',
            'refunds.approve',
            'refunds.reject',
            'refunds.process',
            // Operations
            'view_member_profile',
            'manage_routines',
            'manage_measurements',
            // Attendance
            'manage_attendance',
            'view_attendance',
            'view_qr_poster',
            // Platform Super Admin
            'super_admin.impersonate',
        ];

        foreach ($permissions as $perm) {
            Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
        }

        // 2. Create Global Platform Super Admin
        $superAdmin = User::firstOrCreate(
            ['email' => 'superadmin@fitforge.com'],
            [
                'name' => 'Platform Super Admin',
                'password' => Hash::make('Test@123'),
                'role' => 'super_admin',
                'phone' => '+91 9999900000',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]
        );
        $superAdmin->grantSuperAdminImpersonatePermission();

        // 3. Create Gym Owner (Aman Mehta)
        $owner = User::firstOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name' => 'Aman Mehta',
                'password' => Hash::make('Test@123'),
                'role' => 'owner',
                'phone' => '+91 9811223344',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]
        );

        // 4. Create Gym Tenant "FitForge Central Club"
        $gym = Gym::firstOrCreate(
            ['slug' => 'central'],
            [
                'name' => 'FitForge Central Club',
                'owner_id' => $owner->id,
                'brand_color' => '#6366f1',
                'currency_symbol' => '₹',
                'min_initial_payment_type' => 'percentage',
                'min_initial_payment_val' => 30.00,
                'qr_token' => 'GYM-QR-CENTRAL-001',
                'address' => 'Connaught Place, Central Wing, New Delhi',
                'phone' => '+91 11 4455 6677',
                'email' => 'central@fitforge.com',
                'status' => 'active',
                'settings' => [
                    'currency' => 'INR',
                    'currency_symbol' => '₹',
                    'initial_payment_min_percent' => 30,
                    'kiosk_auto_checkout_hours' => 2,
                    'qr_refresh_seconds' => 30,
                ],
            ]
        );

        // 5. Create Operations Manager
        $manager = User::firstOrCreate(
            ['email' => 'manager@fitforge.com'],
            [
                'name' => 'Vikram Malhotra',
                'password' => Hash::make('Test@123'),
                'role' => 'manager',
                'phone' => '+91 9822334455',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]
        );

        // 6. Create Fitness Coach / Trainer
        $trainer = User::firstOrCreate(
            ['email' => 'trainer@fitforge.com'],
            [
                'name' => 'Rohan Verma',
                'password' => Hash::make('Test@123'),
                'role' => 'trainer',
                'phone' => '+91 9833445566',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]
        );

        // 7. Create Floor Staff / Front Desk
        $staff = User::firstOrCreate(
            ['email' => 'staff@fitforge.com'],
            [
                'name' => 'Pooja Sharma',
                'password' => Hash::make('Test@123'),
                'role' => 'floor_staff',
                'phone' => '+91 9844556677',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]
        );

        // 8. Create Primary Gym Member (Atul Sharma)
        $member = User::firstOrCreate(
            ['email' => 'member@fitforge.com'],
            [
                'name' => 'Atul Sharma',
                'password' => Hash::make('Test@123'),
                'role' => 'member',
                'phone' => '+91 9855667788',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]
        );

        // Additional Members
        $member2 = User::firstOrCreate(
            ['email' => 'pooja.verma@example.com'],
            [
                'name' => 'Pooja Verma',
                'password' => Hash::make('Test@123'),
                'role' => 'member',
                'phone' => '+91 9866778899',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]
        );

        $member3 = User::firstOrCreate(
            ['email' => 'rohan.m@example.com'],
            [
                'name' => 'Rohan Malhotra',
                'password' => Hash::make('Test@123'),
                'role' => 'member',
                'phone' => '+91 9877889900',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]
        );

        // 9. Assign Gym-User Pivot relations and direct tenant foreign key
        $users = [$owner, $manager, $trainer, $staff, $member, $member2, $member3];
        foreach ($users as $u) {
            $u->update(['gym_id' => $gym->id]);
            DB::table('gym_user')->updateOrInsert(
                ['gym_id' => $gym->id, 'user_id' => $u->id],
                ['role' => $u->role, 'status' => 'approved', 'joined_at' => Carbon::now()]
            );
        }

        // 10. Configure Spatie Roles with team_id
        setPermissionsTeamId($gym->id);

        $roleOwner = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_owner', 'guard_name' => 'web']);
        $roleManager = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_manager', 'guard_name' => 'web']);
        $roleTrainer = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'trainer', 'guard_name' => 'web']);
        $roleStaff = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'floor_staff', 'guard_name' => 'web']);
        $roleMember = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'member', 'guard_name' => 'web']);

        // Owner gets ALL permissions
        $roleOwner->syncPermissions($permissions);

        // Manager gets operational + assigned refund review, NO gross financial permissions (Option A)
        $roleManager->syncPermissions([
            'manage_plans',
            'manage_categories',
            'manage_members',
            'view_members',
            'manage_freezes',
            'manage_financial_policies',
            'refunds.view_assigned',
            'refunds.request',
            'view_member_profile',
            'manage_routines',
            'manage_measurements',
            'manage_attendance',
            'view_attendance',
            'view_qr_poster',
        ]);

        // Trainer gets coaching permissions
        $roleTrainer->syncPermissions([
            'view_members',
            'view_member_profile',
            'manage_routines',
            'manage_measurements',
            'manage_attendance',
            'view_attendance',
            'view_qr_poster',
            'refunds.request',
        ]);

        // Floor staff gets check-in and member directory
        $roleStaff->syncPermissions([
            'manage_members',
            'view_members',
            'manage_attendance',
            'view_attendance',
            'view_qr_poster',
            'refunds.request',
        ]);

        // Assign Spatie Roles to Users
        $owner->assignRole($roleOwner);
        $manager->assignRole($roleManager);
        $trainer->assignRole($roleTrainer);
        $staff->assignRole($roleStaff);
        $member->assignRole($roleMember);
        $member2->assignRole($roleMember);
        $member3->assignRole($roleMember);

        // 11. Seed Profiles
        MemberProfile::updateOrCreate(
            ['gym_id' => $gym->id, 'user_id' => $member->id],
            [
                'member_code' => 'FF-84920',
                'emergency_contact_name' => 'Sunita Sharma',
                'emergency_contact_phone' => '+91 9811229988',
                'medical_conditions' => 'Mild lower back strain; avoid heavy conventional deadlifts.',
                'fitness_goals' => 'Hypertrophy and core strength; target 12% body fat.',
                'qr_checkin_token' => 'qr_token_atul_84920',
                'gender' => 'male',
                'height' => '178 cm',
                'weight' => '82.5 kg',
                'date_of_birth' => '1995-05-12',
            ]
        );

        MemberProfile::updateOrCreate(
            ['gym_id' => $gym->id, 'user_id' => $member2->id],
            [
                'member_code' => 'FF-84921',
                'emergency_contact_name' => 'Kavita Verma',
                'emergency_contact_phone' => '+91 9822331122',
                'medical_conditions' => 'Ankle ligament sprain recovery; low-impact cardio only.',
                'fitness_goals' => 'Cardiovascular endurance and rehabilitation.',
                'qr_checkin_token' => 'qr_token_pooja_84921',
                'gender' => 'female',
                'height' => '165 cm',
                'weight' => '58.0 kg',
                'date_of_birth' => '1998-09-23',
            ]
        );

        EmployeeProfile::updateOrCreate(
            ['gym_id' => $gym->id, 'user_id' => $trainer->id],
            [
                'job_title' => 'Senior Strength & Conditioning Coach',
                'specialization' => 'Hypertrophy, Powerlifting & Biomechanics',
                'bio' => 'Certified CSCS coach with 8+ years experience training competitive athletes.',
                'hourly_rate' => 1200.00,
                'commission_rate' => 20.00,
                'hire_date' => '2022-03-01',
            ]
        );

        EmployeeProfile::updateOrCreate(
            ['gym_id' => $gym->id, 'user_id' => $staff->id],
            [
                'job_title' => 'Front Desk Lead & Operations Assistant',
                'specialization' => 'Customer Experience & Kiosk Supervision',
                'bio' => 'Manages guest relations, onboarding check-ins, and membership pass administration.',
                'hourly_rate' => 450.00,
                'commission_rate' => 5.00,
                'hire_date' => '2023-08-15',
            ]
        );

        // 12. Seed Categories & Packages
        $catStandard = Category::firstOrCreate(['gym_id' => $gym->id, 'category_name' => 'Standard Access', 'type' => 'package']);
        $catVip = Category::firstOrCreate(['gym_id' => $gym->id, 'category_name' => 'Elite VIP', 'type' => 'package']);
        $catTransform = Category::firstOrCreate(['gym_id' => $gym->id, 'category_name' => 'Transformation Bootcamps', 'type' => 'package']);

        $pkgAnnual = Package::firstOrCreate(
            ['gym_id' => $gym->id, 'package_name' => 'Elite Annual VIP Pass'],
            [
                'category_id' => $catVip->id,
                'package_type' => 'annual',
                'duration_days' => 365,
                'price' => 24000.00,
                'description' => 'Unlimited 24/7 access, personal coach assessment, locker, steam bath & smoothie bar pass.',
                'status' => 'active',
            ]
        );

        $pkgQuarterly = Package::firstOrCreate(
            ['gym_id' => $gym->id, 'package_name' => 'Premium Quarterly Fitness'],
            [
                'category_id' => $catStandard->id,
                'package_type' => 'quarterly',
                'duration_days' => 90,
                'price' => 7500.00,
                'description' => 'All gym floors, functional fitness zone, and group classes included.',
                'status' => 'active',
            ]
        );

        $pkgMonthly = Package::firstOrCreate(
            ['gym_id' => $gym->id, 'package_name' => 'Basic Monthly Pass'],
            [
                'category_id' => $catStandard->id,
                'package_type' => 'monthly',
                'duration_days' => 30,
                'price' => 2500.00,
                'description' => 'Full access to weight room and cardio deck during standard operating hours.',
                'status' => 'active',
            ]
        );

        // 13. Seed Bookings & Payments
        $booking1 = Booking::firstOrCreate(
            ['booking_number' => 'BK-2026-001'],
            [
                'gym_id' => $gym->id,
                'user_id' => $member->id,
                'package_id' => $pkgAnnual->id,
                'status' => 'active',
                'start_date' => Carbon::now()->subMonths(2)->format('Y-m-d'),
                'expire_date' => Carbon::now()->addMonths(10)->format('Y-m-d'),
                'total_amount' => 24000.00,
                'paid_amount' => 24000.00,
                'balance_due' => 0.00,
                'payment_status' => 'full',
            ]
        );

        Payment::firstOrCreate(
            ['receipt_no' => 'REC-2026-001'],
            [
                'gym_id' => $gym->id,
                'booking_id' => $booking1->id,
                'user_id' => $member->id,
                'amount' => 24000.00,
                'payment_method' => 'UPI',
                'payment_date' => Carbon::now()->subMonths(2),
                'note' => 'Annual full payment via UPI QR at front desk.',
                'recorded_by_user_id' => $owner->id,
            ]
        );

        $booking2 = Booking::firstOrCreate(
            ['booking_number' => 'BK-2026-002'],
            [
                'gym_id' => $gym->id,
                'user_id' => $member2->id,
                'package_id' => $pkgQuarterly->id,
                'status' => 'frozen',
                'start_date' => Carbon::now()->subMonths(1)->format('Y-m-d'),
                'expire_date' => Carbon::now()->addMonths(2)->format('Y-m-d'),
                'total_amount' => 7500.00,
                'paid_amount' => 7500.00,
                'balance_due' => 0.00,
                'payment_status' => 'full',
            ]
        );

        $booking3 = Booking::firstOrCreate(
            ['booking_number' => 'BK-2026-003'],
            [
                'gym_id' => $gym->id,
                'user_id' => $member3->id,
                'package_id' => $pkgMonthly->id,
                'status' => 'active',
                'start_date' => Carbon::now()->format('Y-m-d'),
                'expire_date' => Carbon::now()->addDays(30)->format('Y-m-d'),
                'total_amount' => 2500.00,
                'paid_amount' => 1500.00,
                'balance_due' => 1000.00,
                'payment_status' => 'partial',
            ]
        );

        Payment::firstOrCreate(
            ['receipt_no' => 'REC-2026-003'],
            [
                'gym_id' => $gym->id,
                'booking_id' => $booking3->id,
                'user_id' => $member3->id,
                'amount' => 1500.00,
                'payment_method' => 'Cash',
                'payment_date' => Carbon::now(),
                'note' => 'Partial installment collected. ₹1,000 balance due in 7 days.',
                'recorded_by_user_id' => $staff->id,
            ]
        );

        // 14. Seed Refund Request (Option A Review Flow)
        RefundRequest::firstOrCreate(
            ['gym_id' => $gym->id, 'booking_id' => $booking2->id],
            [
                'user_id' => $member2->id,
                'requested_amount' => 2500.00,
                'refundable_balance' => 5000.00,
                'reason' => 'Relocating to another city for workplace assignment.',
                'requested_by_user_id' => $staff->id,
                'assigned_to_user_id' => $manager->id,
                'status' => 'pending',
                'review_note' => 'Awaiting manager case verification against 14-day refund policy window.',
            ]
        );

        // 15. Seed Live Floor Attendance
        Attendance::firstOrCreate(
            ['gym_id' => $gym->id, 'user_id' => $member->id, 'status' => 'active_on_floor'],
            [
                'check_in_time' => Carbon::now()->subMinutes(42),
                'method' => 'qr_scan',
            ]
        );

        Attendance::firstOrCreate(
            ['gym_id' => $gym->id, 'user_id' => $member3->id, 'status' => 'active_on_floor'],
            [
                'check_in_time' => Carbon::now()->subMinutes(18),
                'method' => 'kiosk',
            ]
        );

        // 16. Seed Exercises & Workouts (Codebase B integration)
        $ex1 = Exercise::updateOrCreate(
            ['name' => 'Barbell Bench Press'],
            [
                'muscle_group' => 'Chest',
                'secondary_muscles' => ['Shoulders', 'Triceps'],
                'category' => 'Strength (Compound)',
                'equipment' => 'Barbell',
                'difficulty_level' => 'intermediate',
                'movement_pattern' => 'Horizontal Push',
                'instructions' => 'Lie flat with your feet planted firmly and shoulder blades pinched together onto the bench. Lower the barbell under control to your mid-sternum, pause briefly, and press powerfully to lockout. Recommended: 4 sets of 6–8 reps.',
                'safety_notes' => 'Keep wrists stacked directly over elbows and maintain slight scapular retraction throughout.',
                'thumbnail_url' => '/images/exercises/fedb/Barbell_Bench_Press_-_Medium_Grip/0.jpg',
                'is_published' => true,
                'status' => 'published',
            ]
        );
        $ex2 = Exercise::updateOrCreate(
            ['name' => 'Incline Dumbbell Press'],
            [
                'muscle_group' => 'Chest',
                'secondary_muscles' => ['Shoulders', 'Triceps'],
                'category' => 'Strength (Compound)',
                'equipment' => 'Dumbbell',
                'difficulty_level' => 'intermediate',
                'movement_pattern' => 'Horizontal Push',
                'instructions' => 'Set an adjustable bench to a 30-degree incline and press dumbbells upward over your upper chest. Lower the weights smoothly until your elbows are slightly below shoulder level for a deep upper-pec stretch, then drive back up together. Recommended: 3 sets of 8–10 reps.',
                'safety_notes' => 'Avoid flaring elbows past 45 degrees and keep your upper back pinned to the pad.',
                'thumbnail_url' => '/images/exercises/fedb/Incline_Dumbbell_Press/0.jpg',
                'is_published' => true,
                'status' => 'published',
            ]
        );
        $ex3 = Exercise::updateOrCreate(
            ['name' => 'Tricep Rope Pushdown'],
            [
                'muscle_group' => 'Triceps',
                'secondary_muscles' => ['Shoulders'],
                'category' => 'Strength (Isolation)',
                'equipment' => 'Cable & Pulley',
                'difficulty_level' => 'beginner',
                'movement_pattern' => 'Elbow Extension',
                'instructions' => 'Stand tall facing a high cable pulley with elbows pinned close to your ribcage. Push the rope downward and subtly split the ends apart at the bottom for a strong tricep contraction, then return under control without letting elbows drift forward. Recommended: 3 sets of 12–15 reps.',
                'safety_notes' => 'Keep your torso steady without leaning your bodyweight onto the rope.',
                'thumbnail_url' => '/images/exercises/fedb/Triceps_Pushdown_-_Rope_Attachment/0.jpg',
                'is_published' => true,
                'status' => 'published',
            ]
        );
        $ex4 = Exercise::updateOrCreate(
            ['name' => 'Barbell Back Squat'],
            [
                'muscle_group' => 'Quads',
                'secondary_muscles' => ['Glutes', 'Abs & Core'],
                'category' => 'Powerlifting & Olympic',
                'equipment' => 'Barbell',
                'difficulty_level' => 'intermediate',
                'movement_pattern' => 'Squat',
                'instructions' => 'Rest the barbell across your upper traps, brace your core deeply, and sit down and back between your knees until your hip crease passes parallel. Drive cleanly through your full mid-foot to stand tall without caving your knees inward. Recommended: 4 sets of 6–8 reps.',
                'safety_notes' => 'Always set safety pins in the rack and keep your chest proud with neutral lumbar posture.',
                'thumbnail_url' => '/images/exercises/fedb/Barbell_Full_Squat/0.jpg',
                'is_published' => true,
                'status' => 'published',
            ]
        );
        $ex5 = Exercise::updateOrCreate(
            ['name' => 'Romanian Deadlift'],
            [
                'muscle_group' => 'Hamstrings',
                'secondary_muscles' => ['Glutes', 'Back'],
                'category' => 'Strength (Compound)',
                'equipment' => 'Barbell',
                'difficulty_level' => 'intermediate',
                'movement_pattern' => 'Hip Hinge',
                'instructions' => 'Hold the barbell at hip height with soft knees and lats engaged. Push your hips straight backward while keeping the bar gliding close to your thighs until you feel a strong hamstring stretch below the knees, then snap hips forward to stand tall. Recommended: 4 sets of 8–10 reps.',
                'safety_notes' => 'Stop the hinge as soon as your hips stop traveling backward so your lower back stays flat.',
                'thumbnail_url' => '/images/exercises/fedb/Romanian_Deadlift/0.jpg',
                'is_published' => true,
                'status' => 'published',
            ]
        );
        $ex6 = Exercise::updateOrCreate(
            ['name' => 'Overhead Shoulder Press'],
            [
                'muscle_group' => 'Shoulders',
                'secondary_muscles' => ['Triceps', 'Abs & Core'],
                'category' => 'Strength (Compound)',
                'equipment' => 'Barbell',
                'difficulty_level' => 'intermediate',
                'movement_pattern' => 'Vertical Push',
                'instructions' => 'Grip the barbell just outside shoulder width resting on your front delts, squeeze your glutes and abs, and press the bar straight overhead as your head clears slightly back and forward at lockout. Lower smoothly back to your collarbones with stacked wrists. Recommended: 4 sets of 6–8 reps.',
                'safety_notes' => 'Keep your ribcage stacked over your pelvis rather than arching your lower back.',
                'thumbnail_url' => '/images/exercises/fedb/Standing_Military_Press/0.jpg',
                'is_published' => true,
                'status' => 'published',
            ]
        );

        $workout = Workout::firstOrCreate(
            ['gym_id' => $gym->id, 'name' => 'Push Strength & Hypertrophy A'],
            [
                'creator_id' => $trainer->id,
                'difficulty' => 'intermediate',
                'goal' => 'Upper Body Hypertrophy',
                'target_muscle' => 'Chest, Delts & Triceps',
                'duration_minutes' => 55,
                'notes' => 'Warm up rotator cuffs thoroughly. Perform 2 warm-up sets before work sets.',
            ]
        );

        WorkoutExercise::firstOrCreate(['workout_id' => $workout->id, 'exercise_id' => $ex1->id], ['sets' => 4, 'reps' => 8, 'rest_seconds' => 90, 'order' => 1]);
        WorkoutExercise::firstOrCreate(['workout_id' => $workout->id, 'exercise_id' => $ex2->id], ['sets' => 3, 'reps' => 10, 'rest_seconds' => 75, 'order' => 2]);
        WorkoutExercise::firstOrCreate(['workout_id' => $workout->id, 'exercise_id' => $ex3->id], ['sets' => 3, 'reps' => 12, 'rest_seconds' => 60, 'order' => 3]);
        WorkoutExercise::firstOrCreate(['workout_id' => $workout->id, 'exercise_id' => $ex6->id], ['sets' => 4, 'reps' => 8, 'rest_seconds' => 90, 'order' => 4]);

        // 17. Seed Body Measurements History
        Measurement::firstOrCreate(
            ['gym_id' => $gym->id, 'user_id' => $member->id, 'recorded_date' => Carbon::now()->subMonths(1)->format('Y-m-d')],
            [
                'recorded_by_user_id' => $trainer->id,
                'weight_kg' => 85.00,
                'height_cm' => 178.00,
                'body_fat_percentage' => 18.5,
                'chest_cm' => 106.0,
                'waist_cm' => 88.0,
                'arms_cm' => 37.5,
                'notes' => 'Baseline measurement recorded at enrollment.',
            ]
        );

        Measurement::firstOrCreate(
            ['gym_id' => $gym->id, 'user_id' => $member->id, 'recorded_date' => Carbon::now()->format('Y-m-d')],
            [
                'recorded_by_user_id' => $trainer->id,
                'weight_kg' => 82.50,
                'height_cm' => 178.00,
                'body_fat_percentage' => 16.2,
                'chest_cm' => 107.5,
                'waist_cm' => 84.0,
                'arms_cm' => 38.5,
                'notes' => 'Great 2.5kg fat drop; waist circumference down 4cm.',
            ]
        );

        // 18. Seed Lost & Found
        LostAndFound::firstOrCreate(
            ['gym_id' => $gym->id, 'item_name' => 'Fitbit Charge 5 Black Band'],
            [
                'category' => 'Electronics',
                'description' => 'Turned in by janitor from Treadmill #4.',
                'location_found' => 'Cardio Deck Treadmill 4',
                'found_date' => Carbon::now()->subDays(2)->format('Y-m-d'),
                'status' => 'found',
                'reported_by_user_id' => $staff->id,
            ]
        );

        LostAndFound::firstOrCreate(
            ['gym_id' => $gym->id, 'item_name' => 'Nike 700ml Gym Shaker Bottle'],
            [
                'category' => 'Accessories',
                'description' => 'Grey bottle with blue lid left in locker 14.',
                'location_found' => 'Men\'s Locker Room',
                'found_date' => Carbon::now()->subDays(5)->format('Y-m-d'),
                'status' => 'claimed',
                'reported_by_user_id' => $staff->id,
                'claimed_by_name' => 'Deepak Joshi',
                'claimed_at' => Carbon::now()->subDays(1),
            ]
        );

        // 19. Seed 430-Exercise Catalog and Preset Workout Splits
        $this->call(MasterExerciseCatalogSeeder::class);
    }
}
