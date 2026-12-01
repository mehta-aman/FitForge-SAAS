<?php

namespace App\Modules\Attendance\Contracts;

use App\Models\Attendance;
use App\Models\User;
use Illuminate\Support\Collection;

interface AttendanceServiceInterface
{
    /**
     * Process a member check-in or checkout action (Fast QR scanner or Reception Kiosk).
     *
     * @return array<string, mixed>
     */
    public function checkIn(string $memberCode, string $method = 'qr_scan', bool $forceCheckout = false, ?int $gymId = null): array;

    /**
     * Process an explicit member check-out.
     *
     * @return array<string, mixed>
     */
    public function checkOut(User $member, ?int $gymId = null): array;

    /**
     * Retrieve attendance records for a specific member.
     */
    public function getMemberAttendanceHistory(User $actor, User $member, ?int $gymId = null): Collection;

    /**
     * Get count of athletes currently active on the gym floor.
     */
    public function getLiveFloorMembersCount(?int $gymId = null): int;

    /**
     * Retrieve gym attendance activity log.
     */
    public function getAttendanceLogs(User $actor, ?int $gymId = null, int $limit = 50): Collection;

    /**
     * Check if an actor is authorized to view an attendance record.
     */
    public function canAccessAttendance(User $actor, Attendance $attendance): bool;
}
