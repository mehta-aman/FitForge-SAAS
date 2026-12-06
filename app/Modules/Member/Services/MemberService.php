<?php

namespace App\Modules\Member\Services;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Models\Workout;
use App\Models\WorkoutSplit;
use App\Modules\Member\Contracts\MemberServiceInterface;
use App\Modules\Member\Exceptions\UnauthorizedMemberAccessException;
use App\Modules\Member\Policies\MemberPolicy;
use App\Services\MemberOnboardingService;
use App\Services\PlatformAuditService;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class MemberService implements MemberServiceInterface
{
    protected MemberPolicy $policy;

    public function __construct(?MemberPolicy $policy = null)
    {
        $this->policy = $policy ?? new MemberPolicy;
    }

    /**
     * Retrieve a member within a facility context.
     */
    public function getMember(int $userId, Gym $gym): ?User
    {
        return User::where('id', $userId)
            ->where(function ($q) use ($gym) {
                $q->where('gym_id', $gym->id)
                    ->orWhereHas('gyms', fn ($gQ) => $gQ->where('gyms.id', $gym->id));
            })
            ->first();
    }

    /**
     * Retrieve a member's profile within a facility context.
     */
    public function getMemberProfile(User $member, Gym $gym): ?MemberProfile
    {
        return MemberProfile::where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->first();
    }

    /**
     * Update or create a member's profile within a facility context.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateMemberProfile(User $member, Gym $gym, array $data): MemberProfile
    {
        $memberCode = $data['member_code'] ?? null;
        if (! $memberCode) {
            $existing = MemberProfile::where('gym_id', $gym->id)
                ->where('user_id', $member->id)
                ->first();
            $memberCode = $existing?->member_code ?: MemberProfile::generateUniqueMemberCode($gym->id);
        }

        $profileData = array_merge($data, [
            'member_code' => $memberCode,
        ]);

        return MemberProfile::updateOrCreate(
            [
                'gym_id' => $gym->id,
                'user_id' => $member->id,
            ],
            $profileData
        );
    }

    /**
     * Register a new member or safely link an existing verified global identity to this facility.
     *
     * @param  array<string, mixed>  $userData
     * @param  array<string, mixed>  $profileData
     * @return array<string, mixed>
     */
    public function registerMember(Gym $gym, array $userData, array $profileData = [], ?User $actor = null): array
    {
        if ($actor && ! $this->policy->create($actor, $gym)) {
            throw new UnauthorizedMemberAccessException('Unauthorized: Only facility owners and managers can register members.');
        }

        $email = strtolower(trim((string) ($userData['email'] ?? '')));
        if (empty($email) || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw ValidationException::withMessages([
                'email' => ['A valid email address is required.'],
            ]);
        }

        $name = trim((string) ($userData['name'] ?? ''));
        if (empty($name)) {
            throw ValidationException::withMessages([
                'name' => ['Member name is required.'],
            ]);
        }

        $phone = trim((string) ($userData['phone'] ?? ''));

        // Check for existing global identity
        $existingUser = User::where('email', $email)->first();
        $isExisting = (bool) $existingUser;

        $targetStatus = $gym->require_member_approval ? 'pending' : 'approved';
        $userStatus = $gym->require_member_approval ? 'pending' : 'active';

        $member = null;

        if ($existingUser) {
            // Check if user already holds a membership at this facility
            $existingMembership = DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $existingUser->id)
                ->first();

            if ($existingMembership) {
                if (in_array($existingMembership->status, ['approved', 'active', 'pending', 'suspended'], true)) {
                    throw ValidationException::withMessages([
                        'email' => ["Member with email '{$email}' already holds an active, pending, or suspended membership at this facility."],
                    ]);
                }

                // If previously inactive or rejected, reactivate
                DB::table('gym_user')
                    ->where('gym_id', $gym->id)
                    ->where('user_id', $existingUser->id)
                    ->update([
                        'status' => $targetStatus,
                        'role' => 'member',
                        'approved_by_user_id' => $actor?->id,
                        'joined_at' => now(),
                        'updated_at' => now(),
                    ]);
            } else {
                // Link existing global identity to this facility without duplicate User creation
                DB::table('gym_user')->insert([
                    'gym_id' => $gym->id,
                    'user_id' => $existingUser->id,
                    'role' => 'member',
                    'status' => $targetStatus,
                    'approved_by_user_id' => $actor?->id,
                    'joined_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                if ($existingUser->gym_id === null) {
                    $existingUser->update(['gym_id' => $gym->id]);
                }
            }

            $member = $existingUser;
        } else {
            // Create brand new global user
            $member = User::create([
                'gym_id' => $gym->id,
                'name' => $name,
                'email' => $email,
                'phone' => $phone ?: null,
                'gender' => $userData['gender'] ?? ($profileData['gender'] ?? null),
                'birthdate' => $userData['birthdate'] ?? ($profileData['date_of_birth'] ?? null),
                'onboarding_biometrics' => $userData['onboarding_biometrics'] ?? null,
                'password' => Hash::make($userData['password'] ?? 'welcome@123'),
                'role' => 'member',
                'status' => $userStatus,
                'approval_status' => $targetStatus,
                'email_verified_at' => now(),
            ]);

            DB::table('gym_user')->insert([
                'gym_id' => $gym->id,
                'user_id' => $member->id,
                'role' => 'member',
                'status' => $targetStatus,
                'approved_by_user_id' => $actor?->id,
                'joined_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Synchronize Spatie role if team context bound
        rescue(function () use ($member, $gym) {
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($gym->id);
            }
            $member->assignRole('member');
        }, null, false);

        // Member Profile (Strictly numeric FF-XXXXX member code for turnstile keypad compatibility)
        $memberCode = ! empty($profileData['member_code'])
            ? $profileData['member_code']
            : MemberProfile::generateUniqueMemberCode($gym->id);
        $qrToken = 'qr_'.Str::random(24);

        $nameParts = preg_split('/\s+/', trim($name), 2);
        $profile = MemberProfile::updateOrCreate(
            [
                'gym_id' => $gym->id,
                'user_id' => $member->id,
            ],
            [
                'member_code' => $memberCode,
                'qr_checkin_token' => $qrToken,
                'first_name' => $profileData['first_name'] ?? ($nameParts[0] ?? $name),
                'last_name' => $profileData['last_name'] ?? ($nameParts[1] ?? null),
                'gender' => $profileData['gender'] ?? 'male',
                'date_of_birth' => $profileData['date_of_birth'] ?? null,
                'emergency_contact_name' => $profileData['emergency_contact_name'] ?? null,
                'emergency_contact_phone' => $profileData['emergency_contact_phone'] ?? null,
                'medical_conditions' => $profileData['medical_conditions'] ?? null,
                'fitness_goals' => $profileData['fitness_goals'] ?? null,
                'activity_level' => $profileData['activity_level'] ?? null,
                'unit_preference' => $profileData['unit_preference'] ?? 'metric',
                'height' => $profileData['height'] ?? '175 cm',
                'weight' => $profileData['weight'] ?? '75 kg',
                'target_weight' => $profileData['target_weight'] ?? null,
                'target_date' => $profileData['target_date'] ?? null,
                'city' => $profileData['city'] ?? null,
                'state' => $profileData['state'] ?? null,
                'address' => $profileData['address'] ?? null,
            ]
        );

        // Persist baseline Measurement checkpoint for matrices & nutrition tracking
        $onboarding = app(MemberOnboardingService::class);
        $normalizedMetrics = $onboarding->normalizePayload($profileData);
        $onboarding->createInitialMeasurementIfPresent(
            user: $member,
            gym: $gym,
            merged: $normalizedMetrics,
            recordedByUserId: $actor?->id ?? $member->id,
        );

        PlatformAuditService::log(
            action: 'member.registered',
            gymId: $gym->id,
            entity: $member,
            newValues: [
                'member_code' => $memberCode,
                'status' => $targetStatus,
                'is_existing_identity' => $isExisting,
            ],
            reason: 'Member registered by '.($actor ? "{$actor->name} ({$actor->role})" : 'self-registration')
        );

        return [
            'user' => $member,
            'profile' => $profile,
            'status' => $targetStatus,
            'is_existing_identity' => $isExisting,
        ];
    }

    /**
     * Approve a pending member within a facility context, optionally assigning a membership package plan.
     */
    public function approveMember(User $member, Gym $gym, User $actor, ?int $packageId = null, ?string $startDate = null, ?string $paymentStatus = 'unpaid', ?string $notes = null): bool
    {
        if (! $this->policy->approve($actor, $member, $gym)) {
            throw new UnauthorizedMemberAccessException('Unauthorized: Only facility owners and managers can approve members.');
        }

        // 1. Resolve package
        $package = null;
        if ($packageId) {
            $package = Package::withoutTenant()->where('gym_id', $gym->id)->find($packageId);
        }
        if (! $package) {
            $requestedPackageId = DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $member->id)->value('package_id');
            if ($requestedPackageId) {
                $package = Package::withoutTenant()->where('gym_id', $gym->id)->find($requestedPackageId);
            }
        }
        if (! $package) {
            $package = Package::withoutTenant()->where('gym_id', $gym->id)->where('status', 'active')->first();
        }

        // 2. Update membership in gym_user
        DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->update([
                'status' => 'approved',
                'approved_by_user_id' => $actor->id,
                'package_id' => $package?->id,
                'updated_at' => now(),
            ]);

        // 3. Update primary user record
        $member->update([
            'gym_id' => $gym->id,
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        // 4. Ensure MemberProfile exists for this facility
        $profile = MemberProfile::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->first();

        if (! $profile) {
            $memberCode = MemberProfile::generateUniqueMemberCode($gym->id);
            $qrToken = 'QR-'.strtoupper(Str::slug($gym->slug ?? 'GYM')).'-'.strtoupper(Str::random(10));
            MemberProfile::create([
                'gym_id' => $gym->id,
                'user_id' => $member->id,
                'member_code' => $memberCode,
                'qr_checkin_token' => $qrToken,
                'emergency_contact_phone' => $member->phone,
                'fitness_goals' => $notes ?? 'Strength, conditioning, and physique optimization',
                'gender' => $member->gender,
                'date_of_birth' => $member->birthdate,
            ]);
        }

        // 5. Assign Active Booking Pass if package resolved
        if ($package) {
            $effectiveStart = $startDate ? Carbon::parse($startDate) : Carbon::today();
            $durationDays = $package->duration_days > 0 ? (int) $package->duration_days : 30;
            $expireDate = (clone $effectiveStart)->addDays($durationDays);
            $totalAmount = (float) $package->price;
            $isPaid = $paymentStatus === 'full';
            $paidAmount = $isPaid ? $totalAmount : 0.0;
            $balanceDue = max(0.0, round($totalAmount - $paidAmount, 2));

            $existingBooking = Booking::withoutTenant()
                ->where('gym_id', $gym->id)
                ->where('user_id', $member->id)
                ->where('status', 'pending')
                ->latest()
                ->first();

            if ($existingBooking) {
                $existingBooking->update([
                    'package_id' => $package->id,
                    'status' => 'active',
                    'start_date' => $effectiveStart->toDateString(),
                    'expire_date' => $expireDate->toDateString(),
                    'total_amount' => $totalAmount,
                    'paid_amount' => $paidAmount,
                    'balance_due' => $balanceDue,
                    'payment_status' => $paymentStatus ?? 'unpaid',
                    'notes' => $notes ?? $existingBooking->notes,
                ]);
            } else {
                Booking::withoutTenant()->create([
                    'gym_id' => $gym->id,
                    'user_id' => $member->id,
                    'package_id' => $package->id,
                    'booking_number' => 'BKG-'.strtoupper(Str::random(8)),
                    'status' => 'active',
                    'start_date' => $effectiveStart->toDateString(),
                    'expire_date' => $expireDate->toDateString(),
                    'total_amount' => $totalAmount,
                    'paid_amount' => $paidAmount,
                    'balance_due' => $balanceDue,
                    'payment_status' => $paymentStatus ?? 'unpaid',
                    'notes' => $notes,
                ]);
            }
        }

        // 6. Assign Spatie member role for this gym team context
        rescue(function () use ($member, $gym) {
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($gym->id);
            }
            $member->assignRole('member');
        }, null, false);

        PlatformAuditService::log(
            action: 'member.approved',
            gymId: $gym->id,
            entity: $member,
            reason: "Member {$member->name} approved and plan assigned by {$actor->name}",
            request: request()
        );

        return true;
    }

    /**
     * Reject a pending member application within a facility context.
     */
    public function rejectMember(User $member, Gym $gym, User $actor, ?string $reason = null): bool
    {
        if (! $this->policy->reject($actor, $member, $gym)) {
            throw new UnauthorizedMemberAccessException('Unauthorized: Only facility owners and managers can reject member applications.');
        }

        DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->update([
                'status' => 'inactive',
                'updated_at' => now(),
            ]);

        if ((int) $member->gym_id === (int) $gym->id) {
            $member->update([
                'approval_status' => 'rejected',
            ]);
        }

        PlatformAuditService::log(
            action: 'member.rejected',
            gymId: $gym->id,
            entity: $member,
            reason: $reason ?? "Member {$member->name} application rejected by {$actor->name}",
            request: request()
        );

        return true;
    }

    /**
     * Update the facility-specific membership status of a member.
     */
    public function updateMemberStatus(User $member, Gym $gym, string $status, User $actor, ?string $reason = null): bool
    {
        if (! $this->policy->updateStatus($actor, $member, $gym)) {
            throw new UnauthorizedMemberAccessException('Unauthorized: Only facility owners and managers can modify member status.');
        }

        $validStatuses = ['approved', 'active', 'inactive', 'suspended', 'rejected', 'pending'];
        if (! in_array($status, $validStatuses, true)) {
            throw ValidationException::withMessages([
                'status' => ["Invalid membership status '{$status}'."],
            ]);
        }

        $dbStatus = $status === 'active' ? 'approved' : $status;

        DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->update([
                'status' => $dbStatus,
                'updated_at' => now(),
            ]);

        // If this is primary gym, synchronize user status without deleting global user
        if ((int) $member->gym_id === (int) $gym->id) {
            $userStatus = in_array($status, ['inactive', 'suspended'], true) ? 'inactive' : 'active';
            $member->update(['status' => $userStatus]);
        }

        PlatformAuditService::log(
            action: 'member.status.updated',
            gymId: $gym->id,
            entity: $member,
            newValues: ['status' => $dbStatus],
            reason: $reason ?? "Member {$member->name} status set to {$dbStatus} by {$actor->name}"
        );

        return true;
    }

    /**
     * Check if a member is active and approved in a facility.
     */
    public function isMemberApproved(User $member, Gym $gym): bool
    {
        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->first();

        if ($membership) {
            return in_array($membership->status, ['approved', 'active'], true);
        }

        if ((int) $member->gym_id === (int) $gym->id) {
            return $member->status === 'active' && $member->approval_status === 'approved';
        }

        return false;
    }

    /**
     * Query facility members, strictly scoped to the active tenant gym.
     *
     * @param  array<string, mixed>  $filters
     */
    public function getGymMembers(Gym $gym, array $filters = []): LengthAwarePaginator
    {
        $query = User::where(function ($q) use ($gym) {
            $q->where('gym_id', $gym->id)
                ->orWhereHas('gyms', fn ($gQ) => $gQ->where('gyms.id', $gym->id));
        })
            ->where(function ($q) use ($gym) {
                $q->where('role', 'member')
                    ->orWhereExists(function ($sub) use ($gym) {
                        $sub->select(DB::raw(1))
                            ->from('gym_user')
                            ->whereColumn('gym_user.user_id', 'users.id')
                            ->where('gym_user.gym_id', $gym->id)
                            ->where('gym_user.role', 'member');
                    });
            })
            ->with([
                'memberProfile' => fn ($pQ) => $pQ->where('gym_id', $gym->id),
                'bookings' => fn ($bQ) => $bQ->where('gym_id', $gym->id)->with('package'),
                'memberAssignment' => fn ($aQ) => $aQ->where('gym_id', $gym->id)->with('trainer'),
            ]);

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search, $gym) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhereExists(function ($sub) use ($search, $gym) {
                        $sub->select(DB::raw(1))
                            ->from('member_profiles')
                            ->whereColumn('member_profiles.user_id', 'users.id')
                            ->where('member_profiles.gym_id', $gym->id)
                            ->where('member_profiles.member_code', 'like', "%{$search}%");
                    });
            });
        }

        if (! empty($filters['status']) && $filters['status'] !== 'all') {
            $status = $filters['status'];
            $query->whereExists(function ($sub) use ($status, $gym) {
                $sub->select(DB::raw(1))
                    ->from('gym_user')
                    ->whereColumn('gym_user.user_id', 'users.id')
                    ->where('gym_user.gym_id', $gym->id)
                    ->where('gym_user.status', $status);
            });
        }

        if (! empty($filters['trainer_id'])) {
            $trainerId = (int) $filters['trainer_id'];
            $query->whereExists(function ($sub) use ($trainerId, $gym) {
                $sub->select(DB::raw(1))
                    ->from('trainer_member_assignments')
                    ->whereColumn('trainer_member_assignments.member_id', 'users.id')
                    ->where('trainer_member_assignments.gym_id', $gym->id)
                    ->where('trainer_member_assignments.trainer_id', $trainerId);
            });
        }

        return $query->latest('id')->paginate($filters['per_page'] ?? 25);
    }

    /**
     * Determine whether an actor is authorized to view a target member's records.
     */
    public function canAccessMember(User $actor, User $targetMember, Gym $gym): bool
    {
        return $this->policy->view($actor, $targetMember, $gym);
    }

    /**
     * Get comprehensive member details across personal, membership pass, attendance and fitness domains.
     *
     * @return array<string, mixed>
     */
    public function getMemberDetails(User $member, Gym $gym, User $actor): array
    {
        if (! $this->canAccessMember($actor, $member, $gym)) {
            throw new UnauthorizedMemberAccessException('Unauthorized: You cannot access this member record.');
        }

        // Ensure every inspected member has a dedicated persisted profile for this gym
        $nameParts = preg_split('/\s+/', trim($member->name ?? ''), 2);
        $profile = MemberProfile::withoutTenant()->where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->first();

        if (! $profile) {
            $profile = MemberProfile::withoutTenant()->create([
                'gym_id' => $gym->id,
                'user_id' => $member->id,
                'member_code' => MemberProfile::generateUniqueMemberCode($gym->id),
                'qr_checkin_token' => 'qr_'.Str::random(24),
                'first_name' => $nameParts[0] ?? $member->name,
                'last_name' => $nameParts[1] ?? null,
                'gender' => $member->gender ?? 'male',
                'date_of_birth' => $member->birthdate,
                'unit_preference' => 'metric',
                'height' => '175 cm',
                'weight' => '75 kg',
            ]);
        }

        $gymUser = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->first();

        $activeBooking = Booking::where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->with(['package', 'freezes'])
            ->orderByRaw("CASE status WHEN 'active' THEN 1 WHEN 'frozen' THEN 2 WHEN 'scheduled' THEN 3 WHEN 'pending' THEN 4 ELSE 5 END")
            ->orderBy('expire_date', 'desc')
            ->first();

        $activeFreeze = $activeBooking?->freezes
            ?->where('status', 'active')
            ?->whereNull('resumed_at')
            ?->first();

        $trainerAssignment = TrainerMemberAssignment::where('gym_id', $gym->id)
            ->where('member_id', $member->id)
            ->with('trainer')
            ->first();

        $attendanceQuery = Attendance::where('gym_id', $gym->id)->where('user_id', $member->id);
        $totalAttendanceCount = (clone $attendanceQuery)->count();
        $attendanceCount30d = (clone $attendanceQuery)
            ->where('check_in_time', '>=', now()->subDays(30))
            ->count();

        $recentAttendances = (clone $attendanceQuery)
            ->latest('check_in_time')
            ->limit(10)
            ->get();

        $lastAttendance = $recentAttendances->first();
        $currentlyOnFloor = $recentAttendances->contains(fn ($a) => $a->status === 'active_on_floor' && ! $a->check_out_time);

        $workoutCount = Workout::where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->count();

        $recentWorkouts = Workout::where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->latest('workout_date')
            ->limit(5)
            ->get()
            ->map(fn ($w) => [
                'id' => $w->id,
                'title' => $w->title ?? $w->workout_type ?? 'Training Session',
                'workout_date' => $w->workout_date ? Carbon::parse($w->workout_date)->toDateString() : null,
                'duration_minutes' => $w->duration_minutes,
                'calories_burned' => $w->calories_burned,
                'status' => $w->status ?? 'completed',
            ])->values()->toArray();

        $recentMeasurements = Measurement::where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->latest('recorded_date')
            ->limit(6)
            ->get();

        $baselineWeight = Measurement::where('gym_id', $gym->id)
            ->where('user_id', $member->id)
            ->oldest('recorded_date')
            ->value('weight_kg');

        $latestMeasurement = $recentMeasurements->first();
        $latestWeight = $latestMeasurement?->weight_kg;

        $activeSplitName = null;
        if ($profile?->active_split_id) {
            $activeSplitName = WorkoutSplit::withoutTenant()->where('id', $profile->active_split_id)->value('name');
        } elseif ($profile?->active_split_slug) {
            $activeSplitName = ucwords(str_replace(['_', '-'], ' ', $profile->active_split_slug));
        }

        // Gym-level payments (only for Owner / Super Admin / Manager, never leaked to Trainer or external)
        $canViewPaymentLedger = $actor->isOwner() || $actor->isSuperAdmin() || ((int) $gym->owner_id === (int) $actor->id);
        $payments = $canViewPaymentLedger
            ? Payment::where('gym_id', $gym->id)
                ->where('user_id', $member->id)
                ->latest('payment_date')
                ->limit(10)
                ->get()
                ->map(fn ($p) => [
                    'id' => $p->id,
                    'booking_id' => $p->booking_id,
                    'receipt_no' => $p->receipt_no,
                    'amount' => (float) $p->amount,
                    'payment_method' => $p->payment_method,
                    'payment_date' => $p->payment_date ? Carbon::parse($p->payment_date)->format('d M Y, h:i A') : null,
                    'note' => $p->note,
                ])->values()->toArray()
            : [];

        return [
            'member' => [
                'id' => $member->id,
                'name' => $member->name,
                'email' => $member->email,
                'phone' => $member->phone,
                'status' => $gymUser?->status ?? $member->status,
                'approval_status' => $member->approval_status ?? 'approved',
                'role' => $gymUser?->role ?? 'member',
                'avatar_url' => $member->avatar_url,
                'joined_at' => $gymUser?->joined_at ? Carbon::parse($gymUser->joined_at)->toDateString() : $member->created_at?->toDateString(),
            ],
            'profile' => [
                'id' => $profile?->id,
                'member_code' => $profile?->member_code ?? ('FF-'.str_pad((string) $member->id, 5, '0', STR_PAD_LEFT)),
                'qr_token' => $profile?->qr_checkin_token,
                'first_name' => $profile?->first_name,
                'last_name' => $profile?->last_name,
                'gender' => $profile?->gender ?? 'male',
                'date_of_birth' => $profile?->date_of_birth ? Carbon::parse($profile->date_of_birth)->toDateString() : null,
                'emergency_contact_name' => $profile?->emergency_contact_name,
                'emergency_contact_phone' => $profile?->emergency_contact_phone,
                'medical_conditions' => $profile?->medical_conditions,
                'fitness_goals' => $profile?->fitness_goals,
                'activity_level' => $profile?->activity_level,
                'unit_preference' => $profile?->unit_preference ?? 'metric',
                'height' => $profile?->height ?? '175 cm',
                'weight' => $profile?->weight ?? '75 kg',
                'target_weight' => $profile?->target_weight,
                'target_date' => $profile?->target_date ? Carbon::parse($profile->target_date)->toDateString() : null,
                'city' => $profile?->city,
                'state' => $profile?->state,
                'address' => $profile?->address,
                'active_split_slug' => $profile?->active_split_slug,
                'active_split_name' => $activeSplitName,
            ],
            'active_pass' => $activeBooking ? [
                'id' => $activeBooking->id,
                'booking_number' => $activeBooking->booking_number,
                'package_name' => $activeBooking->package?->package_name ?? 'Custom Pass',
                'package_type' => $activeBooking->package?->package_type ?? 'membership',
                'status' => $activeBooking->status,
                'start_date' => Carbon::parse($activeBooking->start_date)->toDateString(),
                'expire_date' => Carbon::parse($activeBooking->expire_date)->toDateString(),
                'days_remaining' => max(0, (int) ceil(now()->diffInDays(Carbon::parse($activeBooking->expire_date), false))),
                'total_amount' => $canViewPaymentLedger ? (float) $activeBooking->total_amount : null,
                'paid_amount' => $canViewPaymentLedger ? (float) $activeBooking->paid_amount : null,
                'balance_due' => $canViewPaymentLedger ? (float) $activeBooking->balance_due : null,
                'payment_status' => $activeBooking->payment_status,
                'is_frozen' => $activeBooking->status === 'frozen',
                'freeze_info' => $activeFreeze ? [
                    'id' => $activeFreeze->id,
                    'start_date' => Carbon::parse($activeFreeze->start_date)->toDateString(),
                    'end_date' => Carbon::parse($activeFreeze->end_date)->toDateString(),
                    'reason' => $activeFreeze->reason,
                ] : null,
            ] : null,
            'payments' => $payments,
            'assigned_trainer' => $trainerAssignment?->trainer ? [
                'id' => $trainerAssignment->trainer->id,
                'name' => $trainerAssignment->trainer->name,
                'email' => $trainerAssignment->trainer->email,
                'phone' => $trainerAssignment->trainer->phone,
                'assigned_at' => $trainerAssignment->created_at?->toIso8601String(),
            ] : null,
            'attendance_summary' => [
                'total_check_ins' => $totalAttendanceCount,
                'check_ins_last_30_days' => $attendanceCount30d,
                'currently_on_floor' => $currentlyOnFloor,
                'last_check_in' => $lastAttendance?->check_in_time ? Carbon::parse($lastAttendance->check_in_time)->toIso8601String() : null,
                'recent_logs' => $recentAttendances->map(fn ($a) => [
                    'id' => $a->id,
                    'check_in_time' => $a->check_in_time ? Carbon::parse($a->check_in_time)->format('d M Y, h:i A') : null,
                    'check_out_time' => $a->check_out_time ? Carbon::parse($a->check_out_time)->format('h:i A') : null,
                    'duration_minutes' => ($a->check_in_time && $a->check_out_time) ? max(1, (int) round(Carbon::parse($a->check_in_time)->diffInMinutes(Carbon::parse($a->check_out_time)))) : null,
                    'method' => $a->method ?? 'kiosk',
                    'status' => $a->status,
                ])->values()->toArray(),
            ],
            'fitness_summary' => [
                'total_workouts' => $workoutCount,
                'baseline_weight_kg' => (float) ($baselineWeight ?? 0),
                'latest_weight_kg' => (float) ($latestWeight ?? 0),
                'latest_body_fat' => $latestMeasurement?->body_fat_pct !== null ? (float) $latestMeasurement->body_fat_pct : null,
                'recent_workouts' => $recentWorkouts,
                'recent_measurements' => $recentMeasurements->map(fn ($m) => [
                    'id' => $m->id,
                    'recorded_date' => $m->recorded_date ? Carbon::parse($m->recorded_date)->toDateString() : null,
                    'weight_kg' => $m->weight_kg !== null ? (float) $m->weight_kg : null,
                    'body_fat_pct' => $m->body_fat_pct !== null ? (float) $m->body_fat_pct : null,
                    'chest_cm' => $m->chest_cm !== null ? (float) $m->chest_cm : null,
                    'waist_cm' => $m->waist_cm !== null ? (float) $m->waist_cm : null,
                    'arms_cm' => $m->arms_cm !== null ? (float) $m->arms_cm : null,
                ])->values()->toArray(),
            ],
        ];
    }

    /**
     * Assign a facility trainer to a gym member.
     */
    public function assignTrainer(User $actor, User $trainer, User $member, Gym $gym): TrainerMemberAssignment
    {
        if (! $this->policy->assignTrainer($actor, $member, $gym)) {
            throw new UnauthorizedMemberAccessException('Unauthorized: Only facility owners and managers can assign trainers.');
        }

        // Verify trainer belongs to gym and is trainer
        $trainerBelongs = (int) $trainer->gym_id === (int) $gym->id
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $trainer->id)->where('role', 'trainer')->exists();

        if (! $trainerBelongs) {
            throw ValidationException::withMessages([
                'trainer_id' => ['Target trainer is not affiliated with this facility.'],
            ]);
        }

        // Verify member belongs to gym
        $memberBelongs = (int) $member->gym_id === (int) $gym->id
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $member->id)->exists();

        if (! $memberBelongs) {
            throw ValidationException::withMessages([
                'member_id' => ['Target member is not affiliated with this facility.'],
            ]);
        }

        // Block self-assignment
        if ((int) $trainer->id === (int) $member->id) {
            throw ValidationException::withMessages([
                'trainer_id' => ['A trainer cannot be assigned to themselves.'],
            ]);
        }

        // Block non-manager trainers from assigning themselves
        $actorRole = DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $actor->id)->value('role') ?? $actor->role;
        if (! in_array($actorRole, ['owner', 'gym_owner', 'manager', 'gym_manager', 'admin'], true) && ! $actor->isSuperAdmin()) {
            throw new UnauthorizedMemberAccessException('Unauthorized: Trainers cannot self-assign athlete rosters.');
        }

        $assignment = TrainerMemberAssignment::updateOrCreate(
            [
                'gym_id' => $gym->id,
                'member_id' => $member->id,
            ],
            [
                'trainer_id' => $trainer->id,
                'assigned_by_user_id' => $actor->id,
            ]
        );

        PlatformAuditService::log(
            action: 'trainer.assigned',
            gymId: $gym->id,
            entity: $member,
            newValues: [
                'trainer_id' => $trainer->id,
                'trainer_name' => $trainer->name,
            ],
            reason: "Trainer {$trainer->name} assigned to athlete {$member->name} by {$actor->name}"
        );

        return $assignment;
    }

    /**
     * Remove the assigned trainer from a gym member.
     */
    public function removeTrainer(User $actor, User $member, Gym $gym): bool
    {
        if (! $this->policy->assignTrainer($actor, $member, $gym)) {
            throw new UnauthorizedMemberAccessException('Unauthorized: Only facility owners and managers can modify trainer assignments.');
        }

        TrainerMemberAssignment::where('gym_id', $gym->id)
            ->where('member_id', $member->id)
            ->delete();

        PlatformAuditService::log(
            action: 'trainer.removed',
            gymId: $gym->id,
            entity: $member,
            reason: "Trainer assignment removed from athlete {$member->name} by {$actor->name}"
        );

        return true;
    }
}
