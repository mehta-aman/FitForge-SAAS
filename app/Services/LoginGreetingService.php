<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\GymApplication;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\Streak;
use App\Models\SupportTicket;
use App\Models\Task;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Modules\Biometrics\Services\FitnessMetricsService;
use App\Modules\Fitness\Services\WorkoutRoutineService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Generates first-time motivational onboarding greetings and subsequent daily
 * "What's Today & What's Important" operational briefings across all platform roles.
 */
class LoginGreetingService
{
    public const SESSION_KEY = 'login_greeting_pending';

    public function __construct(
        protected FitnessMetricsService $metricsService,
    ) {}

    /**
     * Record authentication event on User and store pending greeting metadata in session.
     */
    public function recordSignInAndQueueGreeting(User $user, bool $isFreshRegistration = false): void
    {
        if (request()->attributes->get('fitforge.greeting_recorded_for_user') === $user->id) {
            return;
        }
        request()->attributes->set('fitforge.greeting_recorded_for_user', $user->id);

        $isFirstLogin = $isFreshRegistration || ($user->last_login_at === null && (int) ($user->login_count ?? 0) === 0);
        $nextCount = ((int) ($user->login_count ?? 0)) + 1;

        $user->forceFill([
            'last_login_at' => now(),
            'login_count' => $nextCount,
        ])->saveQuietly();

        if (! app()->runningInConsole() || app()->runningUnitTests()) {
            if (request()->hasSession()) {
                request()->session()->put(self::SESSION_KEY, [
                    'user_id' => $user->id,
                    'is_first_login' => $isFirstLogin,
                    'login_count' => $nextCount,
                    'queued_at' => now()->toIso8601String(),
                ]);
            }
        }
    }

    /**
     * Clear any pending sign-in greeting window for the current session.
     */
    public function dismissPendingGreeting(): void
    {
        if (request()->hasSession()) {
            request()->session()->forget(self::SESSION_KEY);
        }
    }

    /**
     * Build the full greeting payload if a pending login greeting exists for this user.
     *
     * @return array<string, mixed>|null
     */
    public function resolvePendingGreetingPayload(?User $user, ?Gym $activeGym = null): ?array
    {
        if (! $user || ! request()->hasSession()) {
            return null;
        }

        $pending = request()->session()->get(self::SESSION_KEY);
        if (! is_array($pending) || (int) ($pending['user_id'] ?? 0) !== (int) $user->id) {
            return null;
        }

        $gym = $activeGym ?? $this->resolveUserGym($user);
        $role = $this->resolveEffectiveRole($user, $gym);
        $isFirstLogin = (bool) ($pending['is_first_login'] ?? false);

        return $this->buildPayload($user, $gym, $role, $isFirstLogin, (int) ($pending['login_count'] ?? 1));
    }

    /**
     * Assemble structured identity snapshot, motivational copy, and role-specific daily briefing.
     *
     * @return array<string, mixed>
     */
    public function buildPayload(User $user, ?Gym $gym, string $role, bool $isFirstLogin, int $loginCount = 1): array
    {
        $now = Carbon::now();
        $hour = (int) $now->format('G');
        $timeGreeting = match (true) {
            $hour < 12 => 'Good morning',
            $hour < 17 => 'Good afternoon',
            default => 'Good evening',
        };

        $firstName = explode(' ', trim((string) $user->name))[0] ?: $user->name;
        $roleLabel = match ($role) {
            'super_admin' => 'Platform Super Admin',
            'owner' => 'Facility Owner',
            'manager' => 'Operations Manager',
            'trainer' => 'Head Coach & Trainer',
            'floor_staff', 'staff' => 'Floor Operations Staff',
            default => 'Registered Athlete',
        };

        $profile = MemberProfile::withoutTenant()->where('user_id', $user->id)->first();
        $birthdate = $profile?->date_of_birth?->format('Y-m-d')
            ?? ($user->birthdate ? Carbon::parse($user->birthdate)->format('Y-m-d') : null);
        $age = $birthdate ? $this->metricsService->resolveAgeFromBirthdate($birthdate, 26) : null;

        $snapshot = [
            'id' => $user->id,
            'name' => $user->name,
            'firstName' => $firstName,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $role,
            'roleLabel' => $roleLabel,
            'avatarUrl' => $user->avatar_url,
            'birthdate' => $birthdate,
            'age' => $age,
            'gymName' => $gym?->name ?? 'FitForge Global Network',
            'gymLogoUrl' => $gym?->logo_url,
            'brandColor' => $gym?->brand_color ?? '#F01824',
            'memberCode' => $profile?->member_code,
            'fitnessGoals' => $profile?->fitness_goals,
            'activityLevel' => $profile?->activity_level,
            'loginCount' => $loginCount,
        ];

        $briefing = match ($role) {
            'super_admin' => $this->buildSuperAdminBriefing($user, $gym),
            'owner', 'manager', 'floor_staff', 'staff' => $this->buildFacilityStaffBriefing($user, $gym, $role),
            'trainer' => $this->buildTrainerBriefing($user, $gym),
            default => $this->buildMemberBriefing($user, $gym, $profile),
        };

        if (! $birthdate) {
            $briefing['important'][] = [
                'title' => 'Birthday missing on account',
                'detail' => 'Add your birthdate so your profile & age metrics stay complete.',
                'tone' => 'amber',
            ];
        }

        return [
            'isFirstLogin' => $isFirstLogin,
            'timeGreeting' => $timeGreeting,
            'dateLabel' => $now->format('l, M j, Y'),
            'queuedAt' => now()->toIso8601String(),
            'snapshot' => $snapshot,
            'motivation' => $this->buildMotivation($role, $firstName, $gym, $profile),
            'todayCards' => $briefing['cards'],
            'whatsImportant' => $briefing['important'],
            'primaryCta' => $briefing['cta'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function buildMotivation(string $role, string $firstName, ?Gym $gym, ?MemberProfile $profile): array
    {
        $gymName = $gym?->name ?? 'FitForge';

        return match ($role) {
            'super_admin' => [
                'headline' => "Welcome to Command, {$firstName}!",
                'wish' => 'Wishing you clarity, decisive governance, and unstoppable platform growth from Day 1.',
                'quote' => 'Great platforms empower every local club to perform at world-class standards.',
                'highlights' => [
                    'Verify facility onboarding applications & tenant health',
                    'Monitor multi-tenant MRR, subscriptions, and live floor metrics',
                    'Step into any club securely via audited Support Sessions',
                ],
            ],
            'owner', 'manager', 'floor_staff', 'staff' => [
                'headline' => "Good luck launching with {$gymName}, {$firstName}!",
                'wish' => 'Wishing you full floors, energized athletes, and seamless club operations from day one!',
                'quote' => 'Consistency on the front desk and clarity on the floor build lifelong members.',
                'highlights' => [
                    'Contactless QR kiosk check-ins and live member rosters are ready',
                    'Approve new applicants, issue digital passes & collect Rule C deposits',
                    'Track daily revenue, attendance, and expiring memberships at a glance',
                ],
            ],
            'trainer' => [
                'headline' => "Welcome to Coaching Hub, Coach {$firstName}!",
                'wish' => 'Wishing you transformative athlete breakthroughs and PR-filled training blocks ahead!',
                'quote' => 'Your guidance turns daily effort into measurable lifelong strength.',
                'highlights' => [
                    'Review assigned athlete profiles, biometrics, and injury notes',
                    'Program progressive training splits from the 1,000+ exercise library',
                    'Monitor check-ins, PR logs, and habit compliance live',
                ],
            ],
            default => [
                'headline' => "Let's forge something great, {$firstName}!",
                'wish' => 'Wishing you relentless consistency, new personal bests, and zero missed Mondays starting today!',
                'quote' => $profile?->fitness_goals
                    ? "Target locked: {$profile->fitness_goals}. Every rep builds momentum."
                    : 'Every champion started with Day 1. Show up, track your sets, trust the process.',
                'highlights' => [
                    'Your digital QR check-in pass and workout split are ready',
                    'Calorie & macro targets calibrated to your body measurements',
                    'Log sets, track body measurements, and build your daily streak',
                ],
            ],
        };
    }

    /**
     * @return array{cards: array<int, array<string, mixed>>, important: array<int, array<string, mixed>>, cta: array<string, string>}
     */
    protected function buildSuperAdminBriefing(User $user, ?Gym $gym): array
    {
        $pendingGyms = rescue(fn () => Gym::where('status', 'pending')->count() + GymApplication::where('application_status', 'pending')->count(), 0, false);
        $activeGyms = rescue(fn () => Gym::where('status', 'active')->count(), 0, false);
        $openTickets = rescue(fn () => SupportTicket::whereIn('status', ['open', 'in_progress'])->count(), 0, false);
        $todayRevenue = rescue(fn () => (float) Payment::withoutTenant()->whereDate('payment_date', Carbon::today())->sum('amount'), 0.0, false);

        $important = [];
        if ($pendingGyms > 0) {
            $important[] = [
                'title' => "{$pendingGyms} facility onboarding application(s) waiting",
                'detail' => 'Review & approve new gyms waiting to go live.',
                'tone' => 'red',
            ];
        }
        if ($openTickets > 0) {
            $important[] = [
                'title' => "{$openTickets} open platform support ticket(s)",
                'detail' => 'Tenant teams are awaiting engineering or admin triage.',
                'tone' => 'amber',
            ];
        }
        if (empty($important)) {
            $important[] = [
                'title' => 'All platform queues healthy',
                'detail' => 'Zero pending applications or urgent support escalations right now.',
                'tone' => 'emerald',
            ];
        }

        return [
            'cards' => [
                ['label' => 'Active Clubs', 'value' => (string) $activeGyms, 'sub' => 'Live tenants'],
                ['label' => 'Pending Apps', 'value' => (string) $pendingGyms, 'sub' => 'Need review'],
                ['label' => 'Open Tickets', 'value' => (string) $openTickets, 'sub' => 'Support queue'],
                ['label' => 'Collected Today', 'value' => '₹'.number_format($todayRevenue, 0), 'sub' => 'Platform payments'],
            ],
            'important' => $important,
            'cta' => [
                'label' => 'Open Super Admin Console',
                'href' => '/super-admin',
            ],
        ];
    }

    /**
     * @return array{cards: array<int, array<string, mixed>>, important: array<int, array<string, mixed>>, cta: array<string, string>}
     */
    protected function buildFacilityStaffBriefing(User $user, ?Gym $gym, string $role): array
    {
        $gymId = $gym?->id;
        $currency = $gym?->currency_symbol ?? '₹';

        $todayCheckins = $gymId
            ? Attendance::where('gym_id', $gymId)->whereDate('check_in_time', Carbon::today())->count()
            : 0;
        $activeOnFloor = $gymId
            ? Attendance::where('gym_id', $gymId)->where('status', 'active_on_floor')->count()
            : 0;
        $pendingApprovals = $gymId
            ? DB::table('gym_user')->where('gym_id', $gymId)->where('status', 'pending')->count()
            : 0;
        $expiringSoon = $gymId
            ? Booking::where('gym_id', $gymId)
                ->where('status', 'active')
                ->whereBetween('expire_date', [Carbon::today(), Carbon::today()->addDays(7)])
                ->count()
            : 0;
        $pendingRefunds = ($gymId && in_array($role, ['owner', 'manager'], true))
            ? RefundRequest::where('gym_id', $gymId)->where('status', 'pending')->count()
            : 0;
        $todayCollected = $gymId
            ? (float) Payment::where('gym_id', $gymId)->whereDate('payment_date', Carbon::today())->sum('amount')
            : 0.0;

        $important = [];
        if ($pendingApprovals > 0) {
            $important[] = [
                'title' => "{$pendingApprovals} pending membership request(s)",
                'detail' => 'Approve new athletes waiting in the facility queue.',
                'tone' => 'red',
            ];
        }
        if ($expiringSoon > 0) {
            $important[] = [
                'title' => "{$expiringSoon} membership pass(es) expiring within 7 days",
                'detail' => 'Reach out early for seamless renewals.',
                'tone' => 'amber',
            ];
        }
        if ($pendingRefunds > 0) {
            $important[] = [
                'title' => "{$pendingRefunds} refund request(s) awaiting decision",
                'detail' => 'Review refund workflows in Finance.',
                'tone' => 'amber',
            ];
        }
        if (empty($important)) {
            $important[] = [
                'title' => 'Floor & reception desk clear',
                'detail' => 'All memberships and approvals are up to date today.',
                'tone' => 'emerald',
            ];
        }

        return [
            'cards' => [
                ['label' => "Today's Check-Ins", 'value' => (string) $todayCheckins, 'sub' => "{$activeOnFloor} on floor now"],
                ['label' => 'Pending Approvals', 'value' => (string) $pendingApprovals, 'sub' => 'Member queue'],
                ['label' => 'Expiring (7d)', 'value' => (string) $expiringSoon, 'sub' => 'Renewal targets'],
                ['label' => 'Collected Today', 'value' => $currency.number_format($todayCollected, 0), 'sub' => 'Facility desk'],
            ],
            'important' => $important,
            'cta' => [
                'label' => 'Enter Facility Workspace',
                'href' => '/dashboard',
            ],
        ];
    }

    /**
     * @return array{cards: array<int, array<string, mixed>>, important: array<int, array<string, mixed>>, cta: array<string, string>}
     */
    protected function buildTrainerBriefing(User $user, ?Gym $gym): array
    {
        $gymId = $gym?->id;
        $assignedIds = TrainerMemberAssignment::query()
            ->when($gymId, fn ($q) => $q->where('gym_id', $gymId))
            ->where('trainer_id', $user->id)
            ->pluck('member_id');

        $assignedCount = $assignedIds->count();
        $checkedInAthletes = ($gymId && $assignedCount > 0)
            ? Attendance::where('gym_id', $gymId)
                ->whereIn('user_id', $assignedIds)
                ->whereDate('check_in_time', Carbon::today())
                ->count()
            : 0;
        $activeOnFloor = ($gymId && $assignedCount > 0)
            ? Attendance::where('gym_id', $gymId)
                ->whereIn('user_id', $assignedIds)
                ->where('status', 'active_on_floor')
                ->count()
            : 0;

        $important = [];
        if ($activeOnFloor > 0) {
            $important[] = [
                'title' => "{$activeOnFloor} of your athletes currently on the floor",
                'detail' => 'Check form cues, progression loads, and live sets.',
                'tone' => 'red',
            ];
        }
        if ($assignedCount > 0) {
            $important[] = [
                'title' => "{$assignedCount} active coaching client(s)",
                'detail' => 'Review recent body measurements & biometric trends.',
                'tone' => 'emerald',
            ];
        } else {
            $important[] = [
                'title' => 'Coaching roster ready',
                'detail' => 'Explore athlete assignments and build custom training splits.',
                'tone' => 'emerald',
            ];
        }

        return [
            'cards' => [
                ['label' => 'Assigned Athletes', 'value' => (string) $assignedCount, 'sub' => 'Active roster'],
                ['label' => 'Checked In Today', 'value' => (string) $checkedInAthletes, 'sub' => 'Roster attendance'],
                ['label' => 'Live on Floor', 'value' => (string) $activeOnFloor, 'sub' => 'Training right now'],
                ['label' => 'Day Focus', 'value' => Carbon::now()->format('D'), 'sub' => 'Session coaching'],
            ],
            'important' => $important,
            'cta' => [
                'label' => 'Open Coaching Hub',
                'href' => '/dashboard',
            ],
        ];
    }

    /**
     * @return array{cards: array<int, array<string, mixed>>, important: array<int, array<string, mixed>>, cta: array<string, string>}
     */
    protected function buildMemberBriefing(User $user, ?Gym $gym, ?MemberProfile $profile): array
    {
        $dayWorkout = $gym
            ? rescue(fn () => app(WorkoutRoutineService::class)->getTodayRoutine($user, $gym), null, false)
            : null;
        $workoutTitle = $dayWorkout['isRestDay'] ?? false
            ? 'Active Recovery / Rest'
            : ($dayWorkout['workout']?->name ?? 'Scheduled Strength Split');
        $exerciseCount = count($dayWorkout['exercises'] ?? []);

        $latestMeasurement = Measurement::withoutTenant()
            ->where('user_id', $user->id)
            ->latest('recorded_date')
            ->latest('id')
            ->first();

        $weightKg = (float) ($latestMeasurement?->weight_kg
            ?? $this->metricsService->parseNumericMeasurement($profile?->weight, 'kg')
            ?? 75.0);
        $heightCm = (float) ($latestMeasurement?->height_cm
            ?? $this->metricsService->parseNumericMeasurement($profile?->height, 'cm')
            ?? 175.0);
        $age = $this->metricsService->resolveAgeFromBirthdate(
            $profile?->date_of_birth?->format('Y-m-d') ?? ($user->birthdate ? (string) $user->birthdate : null),
            26
        );
        $gender = $profile?->gender ?? ($user->gender ? strtolower((string) $user->gender) : 'male');
        $bmr = $this->metricsService->calculateBmr($weightKg, $heightCm, $age, $gender);
        $tdee = $this->metricsService->calculateTdee($bmr, $profile?->activity_level ?? 'moderate');
        $goalCalories = (int) $this->metricsService->calculateGoalCalories($tdee, $profile?->fitness_goals ?? 'muscle_gain');

        $streakCount = (int) (Streak::withoutTenant()
            ->where('user_id', $user->id)
            ->value('current_streak') ?? 0);

        $pendingTasks = rescue(fn () => Task::withoutTenant()
            ->where('user_id', $user->id)
            ->whereDate('task_date', Carbon::today())
            ->where('is_completed', false)
            ->count(), 0, false);

        $activeBooking = Booking::withoutTenant()
            ->where('user_id', $user->id)
            ->when($gym, fn ($q) => $q->where('gym_id', $gym->id))
            ->whereIn('status', ['active', 'frozen'])
            ->orderByDesc('expire_date')
            ->first();
        $daysLeft = $activeBooking
            ? max(0, (int) ceil(Carbon::now()->diffInDays(Carbon::parse($activeBooking->expire_date), false)))
            : null;

        $important = [];
        if ($dayWorkout && ! ($dayWorkout['isRestDay'] ?? false)) {
            $important[] = [
                'title' => "Today's Workout: {$workoutTitle}",
                'detail' => "{$exerciseCount} exercises queued in your training split.",
                'tone' => 'red',
            ];
        } else {
            $important[] = [
                'title' => "Today's Focus: Recovery & Mobility",
                'detail' => 'Hit hydration, step goals, and restorative sleep.',
                'tone' => 'emerald',
            ];
        }

        if ($pendingTasks > 0) {
            $important[] = [
                'title' => "{$pendingTasks} daily habit(s) remaining today",
                'detail' => 'Complete your checklist to extend your training streak.',
                'tone' => 'amber',
            ];
        }

        if ($daysLeft !== null && $daysLeft <= 7) {
            $important[] = [
                'title' => "Membership pass expires in {$daysLeft} day(s)",
                'detail' => 'Renew early so your QR kiosk access never pauses.',
                'tone' => 'red',
            ];
        }

        return [
            'cards' => [
                ['label' => "Today's Training", 'value' => $workoutTitle, 'sub' => $exerciseCount > 0 ? "{$exerciseCount} exercises" : 'Recovery focus'],
                ['label' => 'Calorie Target', 'value' => "{$goalCalories} kcal", 'sub' => 'Daily nutrition goal'],
                ['label' => 'Current Streak', 'value' => "{$streakCount} days", 'sub' => 'Consistency'],
                ['label' => 'Gym Pass', 'value' => $daysLeft !== null ? "{$daysLeft}d left" : 'Explore Clubs', 'sub' => $activeBooking ? ucfirst($activeBooking->status) : 'No active pass'],
            ],
            'important' => $important,
            'cta' => [
                'label' => "Start Today's Session",
                'href' => '/dashboard',
            ],
        ];
    }

    protected function resolveUserGym(User $user): ?Gym
    {
        if ($user->gym_id) {
            return Gym::find($user->gym_id);
        }

        if ($user->isOwner() || $user->ownedGyms()->exists()) {
            return $user->ownedGyms()->first();
        }

        return $user->gyms()->first();
    }

    protected function resolveEffectiveRole(User $user, ?Gym $gym): string
    {
        if ($user->isSuperAdmin()) {
            return 'super_admin';
        }

        if ($gym) {
            if ((int) $gym->owner_id === (int) $user->id) {
                return 'owner';
            }

            $pivotRole = DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $user->id)
                ->value('role');

            if ($pivotRole) {
                return User::normalizeRole((string) $pivotRole) ?? 'member';
            }
        }

        return User::normalizeRole((string) $user->role) ?? 'member';
    }
}
