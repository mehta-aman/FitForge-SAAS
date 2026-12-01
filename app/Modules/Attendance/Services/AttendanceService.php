<?php

namespace App\Modules\Attendance\Services;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\User;
use App\Modules\Attendance\Contracts\AttendanceServiceInterface;
use App\Modules\Attendance\Exceptions\AttendanceDomainException;
use App\Modules\Attendance\Exceptions\UnauthorizedAttendanceAccessException;
use App\Modules\Attendance\Policies\AttendancePolicy;
use App\Modules\Membership\Contracts\MembershipLifecycleServiceInterface;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AttendanceService implements AttendanceServiceInterface
{
    public function __construct(
        protected MembershipLifecycleServiceInterface $lifecycleService,
        protected AttendancePolicy $policy
    ) {}

    /**
     * Resolve the active gym ID for the context.
     */
    protected function resolveGymId(?int $gymId, User $actor): int
    {
        if ($gymId) {
            return $gymId;
        }

        $tenantContext = app(TenantContext::class);
        if ($tenantContext->hasTenant()) {
            return (int) $tenantContext->getTenantId();
        }

        if ($actor->gym_id) {
            return (int) $actor->gym_id;
        }

        throw new AttendanceDomainException('Tenant context is required for attendance operations.', 400);
    }

    /**
     * Check if a member belongs to a facility.
     */
    protected function memberBelongsToGym(User $member, int $gymId): bool
    {
        return ((int) $member->gym_id === $gymId)
            || $member->gyms()->where('gyms.id', $gymId)->exists()
            || DB::table('gym_user')->where('gym_id', $gymId)->where('user_id', $member->id)->exists();
    }

    /**
     * Process a member check-in or checkout action (Fast QR scanner or Reception Kiosk).
     */
    public function checkIn(string $memberCode, string $method = 'qr_scan', bool $forceCheckout = false, ?int $gymId = null): array
    {
        $searchCode = trim($memberCode);

        // Find member by exact code, token, or partial suffix
        $profile = MemberProfile::withoutTenant()->where(function ($q) use ($searchCode) {
            $q->where('member_code', $searchCode)
              ->orWhere('qr_checkin_token', $searchCode);
        })->with(['user.bookings.package'])->first();

        if (!$profile) {
            $numericCode = preg_replace('/[^0-9]/', '', $searchCode);
            if (!empty($numericCode)) {
                $profile = MemberProfile::withoutTenant()->where('member_code', 'LIKE', "%{$numericCode}%")
                    ->with(['user.bookings.package'])
                    ->first();
            }
        }

        if (!$profile || !$profile->user) {
            throw new AttendanceDomainException('Member code or pass not recognized. Please verify with reception.', 404);
        }

        $user = $profile->user;
        $resolvedGymId = $gymId ?? (int) ($profile->gym_id ?? $user->gym_id);

        if (!$resolvedGymId) {
            throw new AttendanceDomainException('Facility context could not be resolved for attendance.', 400);
        }

        // 1. Check if member is already active on floor today
        $activeAttendance = Attendance::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $user->id)
            ->where('status', 'active_on_floor')
            ->whereNull('check_out_time')
            ->latest('check_in_time')
            ->first();

        // 2. CHECK-OUT FLOW
        if ($activeAttendance) {
            $secondsSinceCheckIn = Carbon::parse($activeAttendance->check_in_time)->diffInSeconds(Carbon::now());

            // Anti-double-tap cooldown (30 seconds)
            if ($secondsSinceCheckIn < 30 && !$forceCheckout) {
                return [
                    'success' => true,
                    'action' => 'already_checked_in',
                    'message' => "Already Checked In! Welcome back, {$user->name}. You entered " . Carbon::parse($activeAttendance->check_in_time)->diffForHumans() . ".",
                    'check_in_time' => Carbon::parse($activeAttendance->check_in_time)->format('H:i'),
                    'elapsed_seconds' => $secondsSinceCheckIn,
                    'active_on_floor' => $this->getLiveFloorMembersCount($resolvedGymId),
                    'member' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'code' => $profile->member_code,
                    ],
                ];
            }

            // Execute Check-Out
            $durationMinutes = max(1, (int) round(Carbon::parse($activeAttendance->check_in_time)->diffInMinutes(Carbon::now())));
            $activeAttendance->update([
                'check_out_time' => Carbon::now(),
                'status' => 'completed',
            ]);

            $monthlyVisits = Attendance::withoutTenant()
                ->where('gym_id', $resolvedGymId)
                ->where('user_id', $user->id)
                ->whereMonth('check_in_time', Carbon::now()->month)
                ->whereYear('check_in_time', Carbon::now()->year)
                ->count();

            $streak = Attendance::withoutTenant()
                ->where('gym_id', $resolvedGymId)
                ->where('user_id', $user->id)
                ->where('check_in_time', '>=', Carbon::now()->subDays(30))
                ->distinct()
                ->count(DB::raw('DATE(check_in_time)'));

            PlatformAuditService::log(
                action: 'attendance.check_out',
                gymId: $resolvedGymId,
                entity: $activeAttendance,
                reason: "Check-out completed for {$user->name} (duration: {$durationMinutes} mins)",
                request: request()
            );

            return [
                'success' => true,
                'action' => 'checked_out',
                'message' => "Workout Completed! Great session, {$user->name}. Trained for {$durationMinutes} mins today.",
                'session_duration_minutes' => $durationMinutes,
                'check_out_time' => Carbon::now()->format('H:i'),
                'monthly_visits' => $monthlyVisits,
                'streak' => max(1, $streak),
                'active_on_floor' => $this->getLiveFloorMembersCount($resolvedGymId),
                'member' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'code' => $profile->member_code,
                ],
            ];
        }

        // 3. FRESH CHECK-IN FLOW
        $access = $this->lifecycleService->validateAccessForCheckIn($user);

        if (!$access['eligible']) {
            throw new UnauthorizedAttendanceAccessException($access['message'] ?? 'Access denied: Membership inactive.');
        }

        // Calculate dues
        $activeBooking = Booking::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $user->id)
            ->whereIn('status', ['active', 'scheduled'])
            ->latest()
            ->first();

        $balanceDue = $activeBooking ? (float) $activeBooking->balance_due : 0.0;

        $attendance = Attendance::withoutTenant()->create([
            'gym_id' => $resolvedGymId,
            'user_id' => $user->id,
            'check_in_time' => Carbon::now(),
            'method' => $method,
            'status' => 'active_on_floor',
        ]);

        $monthlyVisits = Attendance::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $user->id)
            ->whereMonth('check_in_time', Carbon::now()->month)
            ->whereYear('check_in_time', Carbon::now()->year)
            ->count();

        $streak = Attendance::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $user->id)
            ->where('check_in_time', '>=', Carbon::now()->subDays(30))
            ->distinct()
            ->count(DB::raw('DATE(check_in_time)'));

        PlatformAuditService::log(
            action: 'attendance.check_in',
            gymId: $resolvedGymId,
            entity: $attendance,
            reason: "Check-in recorded for {$user->name} via {$method}",
            request: request()
        );

        return [
            'success' => true,
            'action' => 'checked_in',
            'message' => "Welcome {$user->name}! Access granted.",
            'has_dues' => $balanceDue > 0,
            'dues_amount' => $balanceDue,
            'attendance' => $attendance,
            'check_in_time' => Carbon::now()->format('H:i'),
            'monthly_visits' => $monthlyVisits,
            'streak' => max(1, $streak),
            'active_on_floor' => $this->getLiveFloorMembersCount($resolvedGymId),
            'member' => [
                'id' => $user->id,
                'name' => $user->name,
                'code' => $profile->member_code,
            ],
        ];
    }

    /**
     * Process an explicit member check-out.
     */
    public function checkOut(User $member, ?int $gymId = null): array
    {
        $profile = MemberProfile::withoutTenant()->where('user_id', $member->id)->first();
        $code = $profile?->member_code ?? (string) $member->id;

        return $this->checkIn($code, 'manual', true, $gymId);
    }

    /**
     * Retrieve attendance records for a specific member.
     */
    public function getMemberAttendanceHistory(User $actor, User $member, ?int $gymId = null): Collection
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        if (!$this->memberBelongsToGym($member, $resolvedGymId)) {
            throw new UnauthorizedAttendanceAccessException('Access denied: Athlete does not belong to this facility.');
        }

        $isSelf = (int) $actor->id === (int) $member->id;
        $isOwnerOrManager = $actor->isSuperAdmin()
            || DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->whereIn('role', ['owner', 'gym_owner', 'manager', 'gym_manager'])->exists()
            || ((int) $actor->gym_id === $resolvedGymId && ($actor->isOwner() || $actor->isManager()));

        $actorRole = DB::table('gym_user')->where('gym_id', $resolvedGymId)->where('user_id', $actor->id)->value('role') ?? $actor->role;
        $isTrainer = in_array($actorRole, ['trainer', 'coach', 'fitness_coach'], true) || $actor->isTrainer();

        $isAssignedTrainer = false;
        if ($isTrainer) {
            $isAssignedTrainer = \App\Models\TrainerMemberAssignment::isTrainerAssignedToMember($resolvedGymId, $actor->id, $member->id);
        }

        if (!$isSelf && !$isOwnerOrManager && !$isAssignedTrainer) {
            throw new UnauthorizedAttendanceAccessException('Access denied: You are not authorized to view this athlete\'s attendance history.');
        }

        return Attendance::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->where('user_id', $member->id)
            ->latest('check_in_time')
            ->get();
    }

    /**
     * Get count of athletes currently active on the gym floor.
     */
    public function getLiveFloorMembersCount(?int $gymId = null): int
    {
        return Attendance::withoutTenant()
            ->when($gymId, fn ($q) => $q->where('gym_id', $gymId))
            ->where('status', 'active_on_floor')
            ->count();
    }

    /**
     * Retrieve gym attendance activity log.
     */
    public function getAttendanceLogs(User $actor, ?int $gymId = null, int $limit = 50): Collection
    {
        $resolvedGymId = $this->resolveGymId($gymId, $actor);

        if (!$this->policy->viewFloorLogs($actor, $resolvedGymId)) {
            throw new UnauthorizedAttendanceAccessException('Access denied: You do not have permission to view facility attendance logs.');
        }

        return Attendance::withoutTenant()
            ->where('gym_id', $resolvedGymId)
            ->with('user')
            ->latest('check_in_time')
            ->limit($limit)
            ->get();
    }

    /**
     * Check if an actor is authorized to view an attendance record.
     */
    public function canAccessAttendance(User $actor, Attendance $attendance): bool
    {
        return $this->policy->view($actor, $attendance);
    }
}
