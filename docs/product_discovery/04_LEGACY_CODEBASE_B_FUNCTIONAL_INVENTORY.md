# FITFORGE PRODUCT DISCOVERY
# 04. Legacy Codebase B: Functional Fitness & Workout Inventory

- **Document ID:** `FITFORGE-DISC-004`
- **Classification:** Forensic Functional Inventory — Fitness Tracking & Workout Engine
- **Repository Location:** `/Users/amanmehta/Desktop/web_d/fitforge` & `/Users/amanmehta/Desktop/web_d/FitForge.info`
- **Database Engine:** MySQL / InnoDB (`fitforlife`) — 16+ Relational Tables
- **Runtime Stack:** Laravel 12.0 (PHP 8.2+) + Laravel Breeze + Tailwind CSS 3.x + Blade
- **Discovery Date:** 2026-11-11
- **Status:** Complete Read-Only Source Audit

---

## 1. Executive Summary & Architecture Baseline

Codebase B is a specialized fitness tracking application designed to help gym members plan, track, and analyze their workout routines. Inspired by premier workout apps like **Hevy**, its architecture prioritizes athlete engagement, exercise mechanics, and biometric tracking.

Key architectural pillars discovered in Codebase B include:
1. **Relational Workout & Exercise Schema:** Granular tracking of routines down to individual sets, target repetitions, weight lifted, and rest intervals (`workouts`, `exercises`, `workout_exercises`).
2. **Comprehensive Exercise Catalog:** A seeded library of exercises classified across primary and secondary muscle groups with difficulty ratings (`ExerciseSeeder.php`).
3. **Biometrics & Body Condition Tracking:** Dedicated measurement engines tracking weight, body fat %, muscle mass, and circumferences with historical logging (`measurements`, `body_condition`, `progress_logs`).
4. **Consistency & Gamification:** Streak counter tracking consecutive attendance days, fitness target goals, and automated reminders (`streaks`, `goals`, `reminders`).
5. **Emerging Tenancy & Staff Approval:** Added during later development sprints, featuring a `Gym` model, `gym_id` references, and an owner staff approval queue (`EnsureApproved.php`, `OwnerStaffController.php`).

---

## 2. Complete Database Schema Taxonomy (Codebase B)

| # | Table Name | Primary Purpose | Key Columns & Foreign Keys |
| :-: | :--- | :--- | :--- |
| **1** | `users` | User accounts & staff roles | `id`, `name`, `email`, `password`, `role` (`owner`, `admin`, `manager`, `trainer`, `floor_trainer`, `user`), `approval_status` (`pending`, `approved`, `rejected`), `requested_role`, `approved_by`, `gym_id`, `age`, `gender`, `height`, `weight`, `activity_level`, `health_conditions`, `goals`, `phone`. |
| **2** | `gyms` | Gym tenant model | `id`, `name`, `address`, `phone`, `email`, `owner_id`, `timings`, `dynamic_qr_enabled`, `created_at`, `updated_at`. |
| **3** | `exercises` | Exercise catalog | `id`, `name`, `description`, `muscle_group` (Chest, Back, Legs, Shoulders, Arms, Core), `secondary_muscle_group`, `equipment_needed`, `difficulty` (Beginner, Intermediate, Advanced), `video_url`, `is_custom`, `user_id`, `gym_id`. |
| **4** | `workouts` | Workout routines / plans | `id`, `user_id`, `gym_id`, `title`, `description`, `day_of_week` (Monday–Sunday), `split_type`, `estimated_duration_minutes`, `is_template`, `created_at`. |
| **5** | `workout_exercises` | Exercises in routine | `id`, `workout_id`, `exercise_id`, `order`, `sets`, `reps`, `target_weight`, `rest_time_seconds`, `notes`. |
| **6** | `workout_logs` | Completed session logs | `id`, `user_id`, `workout_id`, `started_at`, `completed_at`, `duration_minutes`, `total_weight_lifted`, `notes`, `rating`. |
| **7** | `progress_logs` | Performance & weight logs | `id`, `user_id`, `exercise_id`, `type` (reps, weight, time), `value`, `date`, `notes`. |
| **8** | `measurements` | Body biometric logs | `id`, `user_id`, `date`, `weight`, `body_fat_percentage`, `muscle_mass`, `waist`, `chest`, `hips`, `arms`, `calves`, `thighs`, `notes`. |
| **9** | `body_conditions` | Health & injury notes | `id`, `user_id`, `condition_type`, `description`, `severity`, `date_logged`. |
| **10**| `streaks` | Consistency counter | `id`, `user_id`, `current_streak`, `longest_streak`, `last_activity_date`, `created_at`. |
| **11**| `goals` | Fitness milestone targets | `id`, `user_id`, `title`, `target_value`, `target_date`, `status` (`in_progress`, `achieved`, `abandoned`). |
| **12**| `reminders` | Scheduled workout alerts | `id`, `user_id`, `reminder_time`, `days_of_week` (JSON), `is_active`, `notification_type`. |
| **13**| `tasks` | Daily fitness habits | `id`, `user_id`, `title`, `is_completed`, `due_date`. |
| **14**| `attendances` | Gym QR check-ins | `id`, `user_id`, `gym_id`, `date`, `check_in_time`, `check_out_time`, `method`. |

---

## 3. Detailed Functional Modules & Implementation References

### 3.1 Exercise Catalog & Pre-Seeded Library
- **Source Files:** `app/Models/Exercise.php`, `app/Http/Controllers/ExerciseController.php`, `database/seeders/ExerciseSeeder.php`.
- **Behavioral Logic:**
  - Seeded catalog of 80+ standard gym exercises classified by primary muscle group (`Chest`, `Back`, `Shoulders`, `Legs`, `Biceps`, `Triceps`, `Abs`, `Cardio`).
  - Predefined equipment attributes (`Barbell`, `Dumbbell`, `Machine`, `Cable`, `Bodyweight`).
  - Supports user-defined custom exercises (`is_custom = true`) scoped to the creator or gym.
  - Video and thumbnail attachment support for exercise form tutorials.

### 3.2 Workout Planner & Multi-Day Splits
- **Source Files:** `app/Models/Workout.php`, `app/Models/WorkoutExercise.php`, `app/Http/Controllers/WorkoutController.php`, `app/Http/Controllers/WorkoutExerciseController.php`.
- **Behavioral Logic:**
  - Daily & Weekly Planner: Users or coaches create workout splits (e.g. Push/Pull/Legs, Upper/Lower, 5-Day Body Part Split).
  - Exercise Ordering: Drag-and-drop sequencing of exercises within a routine.
  - Set & Rep Configuration: Supports distinct sets, target reps, target weight (kg/lbs), and configured rest timers between sets (e.g. 90s for compounds, 60s for isolations).
  - Template Routines: Workouts can be flagged as `is_template = true` to allow repeating or sharing across members.

### 3.3 Active Workout Tracker & Execution Logging
- **Source Files:** `app/Http/Controllers/WorkoutLogController.php`, `resources/views/workouts/show.blade.php`.
- **Behavioral Logic:**
  - Session Start: User starts a workout session; an active session timer begins.
  - Interactive Set Checkbox: Checking off a set logs actual reps and weight lifted.
  - Rest Timer: Countdown timer triggers automatically upon completing a set.
  - Session Summary: Calculates total volume lifted (`SUM(weight * reps)`) and session duration upon completion.

### 3.4 Biometrics, Body Measurements & Progress Logs
- **Source Files:** `app/Models/Measurement.php`, `app/Models/ProgressLog.php`, `app/Http/Controllers/MeasurementController.php`, `app/Http/Controllers/ProgressLogController.php`.
- **Behavioral Logic:**
  - Full biometric tracking across weight, body fat %, muscle mass, and body circumferences (chest, waist, hips, biceps, thighs, calves).
  - Historical Chronological Logs: Measurements are never overwritten; each record has a timestamp, enabling chronological trend charting.
  - Progress Photos: Support for front, side, and back progress photos.

### 3.5 Habit Streaks, Goals & Workout Reminders
- **Source Files:** `app/Models/Streak.php`, `app/Models/Goal.php`, `app/Models/Reminder.php`, `app/Http/Controllers/StreakController.php`, `app/Http/Controllers/GoalController.php`.
- **Behavioral Logic:**
  - **Streak Counter:** Increments by 1 when a member scans attendance or logs a workout on a consecutive day. Enforces grace periods (up to 2 rest days allowed before streak resets).
  - **Milestone Goals:** Users define target weight or 1RM lifts with target completion dates.
  - **Automated Reminders:** Users set preferred workout reminder times (e.g., 6:00 PM on weekdays). System sends email/notification reminders.

### 3.6 Staff Registration & Approval Queue
- **Source Files:** `app/Http/Controllers/Auth/RegisteredUserController.php`, `app/Http/Controllers/OwnerStaffController.php`, `app/Http/Middleware/EnsureApproved.php`.
- **Behavioral Logic:**
  - Registration form includes `account_type` toggle: `member` vs `staff`.
  - If `staff` is selected, user must choose `requested_role` (`manager`, `trainer`, `floor_trainer`, `admin`).
  - Account is immediately created with `approval_status = 'pending'`.
  - Middleware `EnsureApproved` quarantines the pending staff user, redirecting them to `awaiting-approval.blade.php`.
  - Gym Owner views pending applicants in `OwnerStaffController@index` and clicks "Approve" (setting `approved_by = Auth::id()`, `approved_at = now()`) or "Reject".
