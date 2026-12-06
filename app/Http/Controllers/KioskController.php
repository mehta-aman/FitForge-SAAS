<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\Kiosk;
use App\Models\KioskEvent;
use App\Models\MemberProfile;
use App\Models\User;
use App\Modules\Membership\Services\MembershipLifecycleService;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Real-Time Multi-Tenant Reception Kiosk & Gym-QR Attendance Controller.
 *
 * Supports:
 * - Kiosk display (/kiosk/{gym_slug}) showing the facility's scannable Gym QR + keypad
 * - Real-time database event streaming (/api/kiosk/{gym_slug}/live)
 * - Member smartphone QR scanning (/kiosk/scan/{qr_token} & POST /api/kiosk/scan-gym-qr)
 * - Keypad / USB barcode check-in (/api/kiosk/{gym_slug}/check-in & /api/check-in)
 */
class KioskController extends Controller
{
    /**
     * Render the Kiosk terminal interface.
     */
    public function show(Request $request, ?string $gymSlug = null): Response|RedirectResponse
    {
        $isDemoRequested = $gymSlug === 'demo' || $request->query('demo') === '1' || $request->query('demo') === 'true';

        if ($isDemoRequested) {
            return $this->renderDemoKiosk();
        }

        $gym = null;
        if (! empty($gymSlug)) {
            $gym = Gym::where('slug', $gymSlug)->first();
            if (! $gym) {
                abort(404, "Gym facility '{$gymSlug}' was not found.");
            }
        } else {
            $currentUser = auth()->user();
            if ($currentUser) {
                $gym = $currentUser->gym
                    ?? $currentUser->gyms()->first()
                    ?? $currentUser->ownedGyms()->first()
                    ?? Gym::first();

                if ($gym) {
                    return redirect()->route('kiosk.gym', ['gym_slug' => $gym->slug]);
                }
            }

            return $this->renderDemoKiosk();
        }

        // Bind tenant context to guarantee fail-closed multi-tenancy
        app(TenantContext::class)->setTenant($gym);

        // Guarantee every gym has a scannable QR token stored in the database
        $qrToken = $this->ensureGymQrToken($gym);

        // Ensure an active Kiosk Station record exists for this gym
        $kiosk = Kiosk::withoutTenant()->firstOrCreate(
            ['gym_id' => $gym->id],
            [
                'name' => "{$gym->name} Reception Terminal #1",
                'station_code' => 'KSK-'.strtoupper(substr((string) preg_replace('/[^A-Za-z0-9]/', '', $gym->slug), 0, 8)).'-01',
                'kiosk_key' => Str::random(32),
                'status' => 'active',
                'sound_enabled' => true,
                'camera_scanner_enabled' => true,
                'keypad_enabled' => true,
                'auto_checkout_hours' => 2,
                'anti_double_tap_seconds' => 30,
            ]
        );
        $kiosk->touchHeartbeat($request->ip());

        $snapshot = $this->buildLiveSnapshot($gym);

        return Inertia::render('kiosk', [
            'isDemo' => false,
            'gym' => [
                'id' => $gym->id,
                'name' => $gym->name,
                'slug' => $gym->slug,
                'brand_color' => $gym->brand_color ?? '#F01824',
                'currency_symbol' => $gym->currency_symbol ?? '₹',
                'logo_url' => $gym->logo_url,
                'secondary_logo_url' => $gym->secondary_logo_url,
                'favicon_url' => $gym->favicon_url,
                'address' => $gym->address,
                'phone' => $gym->phone,
                'qr_token' => $qrToken,
                'operating_hours' => ($gym->opening_time && $gym->closing_time) ? "{$gym->opening_time} - {$gym->closing_time}" : null,
            ],
            'kioskScanUrl' => url("/kiosk/scan/{$qrToken}"),
            'latestEventId' => $snapshot['latestEventId'],
            'kiosk' => [
                'id' => $kiosk->id,
                'name' => $kiosk->name,
                'station_code' => $kiosk->station_code,
                'status' => $kiosk->status,
                'sound_enabled' => (bool) $kiosk->sound_enabled,
                'keypad_enabled' => (bool) $kiosk->keypad_enabled,
                'camera_scanner_enabled' => (bool) $kiosk->camera_scanner_enabled,
            ],
            'dailyStats' => $snapshot['dailyStats'],
            'recentCheckIns' => $snapshot['recentCheckIns'],
            'auth' => auth()->user() ? [
                'id' => auth()->id(),
                'name' => auth()->user()->name,
                'role' => auth()->user()->role,
            ] : null,
        ]);
    }

    /**
     * Mobile Member Scan Landing Page (/kiosk/scan/{qr_token}).
     * Authenticated members scanning the Kiosk QR with their phone camera land here;
     * unauthenticated members are redirected through /login and returned automatically.
     */
    public function showScanPage(Request $request, string $qrToken): Response
    {
        $gym = Gym::where('qr_token', trim($qrToken))->first();
        if (! $gym) {
            abort(404, 'Invalid or expired gym kiosk QR code.');
        }

        $user = $request->user();

        return Inertia::render('kiosk-scan', [
            'gym' => [
                'id' => $gym->id,
                'name' => $gym->name,
                'slug' => $gym->slug,
                'brand_color' => $gym->brand_color ?? '#F01824',
                'currency_symbol' => $gym->currency_symbol ?? '₹',
                'logo_url' => $gym->logo_url,
                'qr_token' => $gym->qr_token,
            ],
            'member' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }

    /**
     * Real-time polling feed for an active Kiosk display (/api/kiosk/{gym_slug}/live).
     * Returns newly logged KioskEvents since `after_id` plus live attendance counters.
     */
    public function live(Request $request, string $gymSlug): JsonResponse
    {
        $gym = Gym::where('slug', $gymSlug)->first();
        if (! $gym) {
            return response()->json([
                'success' => false,
                'message' => 'Gym facility not found.',
            ], 404);
        }

        app(TenantContext::class)->setTenant($gym);

        // Throttle heartbeat writes to at most once every 30s
        $kiosk = Kiosk::withoutTenant()->where('gym_id', $gym->id)->first();
        if ($kiosk && (! $kiosk->last_heartbeat_at || $kiosk->last_heartbeat_at->lt(now()->subSeconds(30)))) {
            $kiosk->touchHeartbeat($request->ip());
        }

        $afterId = max(0, (int) $request->query('after_id', 0));
        $events = KioskEvent::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('id', '>', $afterId)
            ->orderBy('id')
            ->limit(15)
            ->get()
            ->map(fn (KioskEvent $event) => [
                'id' => $event->id,
                'action' => $event->action,
                'method' => $event->method,
                'member' => [
                    'id' => $event->user_id,
                    'name' => $event->member_name ?: 'Member',
                    'code' => $event->member_code ?: '',
                    'plan' => $event->plan_name,
                ],
                'message' => $event->message,
                'errorMessage' => $event->action === 'error' ? $event->message : null,
                'hasDues' => (bool) $event->has_dues,
                'duesAmount' => (float) $event->dues_amount,
                'monthlyVisits' => (int) $event->monthly_visits,
                'streak' => (int) $event->streak,
                'durationMinutes' => $event->duration_minutes,
                'timestamp' => $event->created_at?->format('h:i A') ?? now()->format('h:i A'),
            ])
            ->values();

        $snapshot = $this->buildLiveSnapshot($gym);

        return response()->json([
            'success' => true,
            'latestEventId' => $snapshot['latestEventId'],
            'events' => $events,
            'dailyStats' => $snapshot['dailyStats'],
            'recentCheckIns' => $snapshot['recentCheckIns'],
            'qrToken' => $this->ensureGymQrToken($gym),
        ]);
    }

    /**
     * Authenticated Member scans the Gym's Kiosk QR code on their phone (POST /api/kiosk/scan-gym-qr).
     * Marks attendance in the database and writes a KioskEvent so the Kiosk screen updates in real time.
     */
    public function scanGymQr(Request $request, ?MembershipLifecycleService $lifecycleService = null): JsonResponse
    {
        $validated = $request->validate([
            'qr_token' => 'required|string',
            'force_checkout' => 'nullable|boolean',
        ]);

        $user = $request->user();
        if (! $user) {
            return response()->json([
                'success' => false,
                'code' => 'UNAUTHENTICATED',
                'message' => 'Please sign in to scan the gym kiosk QR code.',
            ], 401);
        }

        $token = $this->extractGymQrToken($validated['qr_token']);
        if (! $token) {
            return response()->json([
                'success' => false,
                'code' => 'INVALID_GYM_QR',
                'message' => 'Invalid kiosk QR code format.',
            ], 422);
        }

        $gym = Gym::where('qr_token', $token)->first();
        if (! $gym) {
            return response()->json([
                'success' => false,
                'code' => 'GYM_QR_NOT_FOUND',
                'message' => 'This QR code is not linked to an active gym station.',
            ], 404);
        }

        app(TenantContext::class)->setTenant($gym);

        // Locate or safely provision member profile if the user already holds an active relationship to this gym
        $profile = MemberProfile::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->with(['user.bookings' => fn ($b) => $b->where('gym_id', $gym->id)->with('package')])
            ->first();

        if (! $profile) {
            $belongsToGym = (int) $user->gym_id === (int) $gym->id
                || (int) $gym->owner_id === (int) $user->id
                || $user->ownedGyms()->where('gyms.id', $gym->id)->exists()
                || DB::table('gym_user')
                    ->where('gym_id', $gym->id)
                    ->where('user_id', $user->id)
                    ->where('status', 'approved')
                    ->exists();

            if ($belongsToGym) {
                $profile = MemberProfile::withoutTenant()->create([
                    'user_id' => $user->id,
                    'gym_id' => $gym->id,
                    'status' => 'active',
                ]);
                $profile->load(['user.bookings' => fn ($b) => $b->where('gym_id', $gym->id)->with('package')]);
            } else {
                $otherProfile = MemberProfile::withoutTenant()
                    ->where('user_id', $user->id)
                    ->with('gym')
                    ->first();
                $otherGymName = $otherProfile?->gym?->name ?? $user->gym?->name ?? 'another fitness facility';
                $deniedMsg = "Access Restricted: You are registered at {$otherGymName}. This turnstile station only accepts registered members of {$gym->name}.";

                $this->recordKioskEvent($gym, [
                    'user_id' => $user->id,
                    'action' => 'error',
                    'method' => 'gym_qr_scan',
                    'member_name' => $user->name,
                    'member_code' => $otherProfile?->member_code ?? '',
                    'message' => $deniedMsg,
                ]);

                return response()->json([
                    'success' => false,
                    'code' => 'CROSS_GYM_ACCESS_DENIED',
                    'message' => $deniedMsg,
                ], 403);
            }
        }

        return $this->processTurnstileForProfile(
            gym: $gym,
            profile: $profile,
            user: $user,
            method: 'gym_qr_scan',
            forceCheckout: (bool) ($validated['force_checkout'] ?? false),
            lifecycleService: $lifecycleService,
        );
    }

    /**
     * Render the Interactive Sandbox Demo Kiosk.
     */
    protected function renderDemoKiosk(): Response
    {
        return Inertia::render('kiosk', [
            'isDemo' => true,
            'gym' => [
                'id' => 0,
                'name' => 'FitForge Elite Gym (Demo Sandbox)',
                'slug' => 'demo',
                'brand_color' => '#F01824',
                'currency_symbol' => '₹',
                'logo_url' => null,
                'address' => 'Interactive Demo Kiosk Station',
                'phone' => '+1 (800) FIT-FORGE',
                'qr_token' => 'GYM-QR-DEMO-SANDBOX',
            ],
            'kioskScanUrl' => url('/kiosk/demo?scan=1'),
            'latestEventId' => 0,
            'kiosk' => [
                'id' => 0,
                'name' => 'Demo Sandbox Station #1',
                'station_code' => 'KSK-DEMO-01',
                'status' => 'active',
                'sound_enabled' => true,
                'keypad_enabled' => true,
                'camera_scanner_enabled' => true,
            ],
            'dailyStats' => [
                'todayCheckIns' => 88,
                'activeOnFloor' => 14,
                'systemUptime' => '100%',
            ],
            'recentCheckIns' => [
                ['name' => 'Sarah Connor', 'code' => 'FF-77291', 'plan' => 'Elite Annual VIP', 'time' => '10:45 AM', 'status' => 'active'],
                ['name' => 'Alex Rivera', 'code' => 'FF-88192', 'plan' => 'Basic Monthly Pass', 'time' => '10:30 AM', 'status' => 'active'],
                ['name' => 'Marcus Vance', 'code' => 'FF-10245', 'plan' => 'Elite Annual VIP', 'time' => '10:12 AM', 'status' => 'active'],
            ],
            'auth' => auth()->user() ? [
                'id' => auth()->id(),
                'name' => auth()->user()->name,
                'role' => auth()->user()->role,
            ] : null,
        ]);
    }

    /**
     * Process a real-time QR code or numeric keypad check-in / check-out.
     * Enforces strict multi-tenant gym boundary: member must belong to the active gym.
     */
    public function checkIn(Request $request, ?string $gymSlug = null, ?MembershipLifecycleService $lifecycleService = null): JsonResponse
    {
        $validated = $request->validate([
            'member_code' => 'required|string',
            'gym_slug' => 'nullable|string',
            'gym_id' => 'nullable|integer',
            'method' => 'nullable|in:qr_scan,kiosk,manual,gym_qr_scan',
            'force_checkout' => 'nullable|boolean',
            'is_demo' => 'nullable|boolean',
        ]);

        $isDemo = (bool) ($validated['is_demo'] ?? false) || $gymSlug === 'demo';

        if ($isDemo) {
            return $this->handleDemoCheckIn($validated['member_code'], (bool) ($validated['force_checkout'] ?? false));
        }

        // If a member accidentally scans or pastes a Gym QR token into the generic check-in endpoint,
        // route it seamlessly into the authenticated Gym QR check-in pipeline.
        $rawCode = trim($validated['member_code']);
        if (str_contains($rawCode, '/kiosk/scan/') || str_starts_with(strtoupper($rawCode), 'GYM-QR-')) {
            if ($request->user()) {
                $request->merge(['qr_token' => $rawCode]);

                return $this->scanGymQr($request, $lifecycleService);
            }
        }

        $targetSlug = $gymSlug ?: ($validated['gym_slug'] ?? null);
        $targetId = $validated['gym_id'] ?? null;

        $gym = null;
        if ($targetSlug && $targetSlug !== 'demo') {
            $gym = Gym::where('slug', $targetSlug)->first();
        } elseif ($targetId) {
            $gym = Gym::find($targetId);
        }

        if (! $gym) {
            $currentUser = auth()->user();
            $gym = $currentUser?->gym ?? $currentUser?->gyms()->first() ?? Gym::first();
        }

        if (! $gym) {
            return response()->json([
                'success' => false,
                'code' => 'GYM_NOT_SPECIFIED',
                'message' => 'No target gym facility could be resolved for this kiosk station.',
            ], 400);
        }

        app(TenantContext::class)->setTenant($gym);

        // Strict gym isolation lookup
        $profile = $this->findProfileByCode($rawCode, $gym->id);

        if (! $profile) {
            $otherProfile = $this->findProfileByCode($rawCode, null);

            if ($otherProfile && (int) $otherProfile->gym_id !== (int) $gym->id) {
                $otherGymName = $otherProfile->gym?->name ?? 'another fitness facility';
                $msg = "Access Restricted: You are registered at {$otherGymName}. This turnstile station only accepts registered athletes of {$gym->name}.";

                $this->recordKioskEvent($gym, [
                    'user_id' => $otherProfile->user_id,
                    'action' => 'error',
                    'method' => $validated['method'] ?? 'kiosk',
                    'member_name' => $otherProfile->user?->name ?? 'Unauthorized Member',
                    'member_code' => $otherProfile->member_code ?? $rawCode,
                    'message' => $msg,
                ]);

                return response()->json([
                    'success' => false,
                    'code' => 'CROSS_GYM_ACCESS_DENIED',
                    'message' => $msg,
                ], 403);
            }

            $notFoundMsg = "Member code '{$rawCode}' is not recognized at {$gym->name}. Please register at reception.";
            $this->recordKioskEvent($gym, [
                'action' => 'error',
                'method' => $validated['method'] ?? 'kiosk',
                'member_name' => 'Unknown Code',
                'member_code' => $rawCode,
                'message' => $notFoundMsg,
            ]);

            return response()->json([
                'success' => false,
                'code' => 'MEMBER_NOT_FOUND',
                'message' => $notFoundMsg,
            ], 404);
        }

        $user = $profile->user;
        if (! $user) {
            return response()->json([
                'success' => false,
                'code' => 'USER_NOT_FOUND',
                'message' => 'Member record has no registered user account.',
            ], 404);
        }

        return $this->processTurnstileForProfile(
            gym: $gym,
            profile: $profile,
            user: $user,
            method: $validated['method'] ?? 'kiosk',
            forceCheckout: (bool) ($validated['force_checkout'] ?? false),
            lifecycleService: $lifecycleService,
        );
    }

    /**
     * Unified, transaction-safe turnstile check-in / check-out processor.
     * Shared across Gym QR scans, member QR scans, and numeric keypad check-ins.
     */
    protected function processTurnstileForProfile(
        Gym $gym,
        MemberProfile $profile,
        User $user,
        string $method,
        bool $forceCheckout,
        ?MembershipLifecycleService $lifecycleService = null
    ): JsonResponse {
        $activeAttendance = Attendance::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->where('status', 'active_on_floor')
            ->whereNull('check_out_time')
            ->latest('check_in_time')
            ->first();

        if ($activeAttendance) {
            $secondsSinceCheckIn = Carbon::parse($activeAttendance->check_in_time)->diffInSeconds(now());

            // Anti-double-tap cooldown (30 seconds)
            if ($secondsSinceCheckIn < 30 && ! $forceCheckout) {
                $cooldownMsg = "Already Checked In! Welcome, {$user->name}. You entered ".Carbon::parse($activeAttendance->check_in_time)->diffForHumans().'.';
                $activeOnFloor = Attendance::withoutTenant()->where('gym_id', $gym->id)->where('status', 'active_on_floor')->count();

                $this->recordKioskEvent($gym, [
                    'user_id' => $user->id,
                    'attendance_id' => $activeAttendance->id,
                    'action' => 'already_checked_in',
                    'method' => $method,
                    'member_name' => $user->name,
                    'member_code' => $profile->member_code,
                    'message' => $cooldownMsg,
                ]);

                return response()->json([
                    'success' => true,
                    'action' => 'already_checked_in',
                    'message' => $cooldownMsg,
                    'check_in_time' => Carbon::parse($activeAttendance->check_in_time)->format('H:i'),
                    'elapsed_seconds' => $secondsSinceCheckIn,
                    'active_on_floor' => $activeOnFloor,
                    'gym' => ['id' => $gym->id, 'name' => $gym->name, 'slug' => $gym->slug],
                    'member' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'code' => $profile->member_code,
                    ],
                ]);
            }

            // Execute Check-Out
            $durationMinutes = max(1, (int) round(Carbon::parse($activeAttendance->check_in_time)->diffInMinutes(now())));
            $activeAttendance->update([
                'check_out_time' => now(),
                'status' => 'completed',
            ]);

            $metrics = $this->computeAttendanceMetrics($gym, $user);
            $checkoutMsg = "Workout Completed! Great session, {$user->name}. Trained for {$durationMinutes} mins today.";

            $this->recordKioskEvent($gym, [
                'user_id' => $user->id,
                'attendance_id' => $activeAttendance->id,
                'action' => 'checked_out',
                'method' => $method,
                'member_name' => $user->name,
                'member_code' => $profile->member_code,
                'message' => $checkoutMsg,
                'monthly_visits' => $metrics['monthly_visits'],
                'streak' => $metrics['streak'],
                'duration_minutes' => $durationMinutes,
            ]);

            return response()->json([
                'success' => true,
                'action' => 'checked_out',
                'message' => $checkoutMsg,
                'session_duration_minutes' => $durationMinutes,
                'check_out_time' => now()->format('H:i'),
                'monthly_visits' => $metrics['monthly_visits'],
                'streak' => $metrics['streak'],
                'active_on_floor' => $metrics['active_on_floor'],
                'today_check_ins' => $metrics['today_check_ins'],
                'gym' => ['id' => $gym->id, 'name' => $gym->name, 'slug' => $gym->slug],
                'member' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'code' => $profile->member_code,
                ],
            ]);
        }

        // Fresh Check-In eligibility guard (Rules A, B, C)
        $lifecycleService = $lifecycleService ?? app(MembershipLifecycleService::class);
        $access = $lifecycleService->validateAccessForCheckIn($user, $gym);

        if (! $access['eligible']) {
            $this->recordKioskEvent($gym, [
                'user_id' => $user->id,
                'action' => 'error',
                'method' => $method,
                'member_name' => $user->name,
                'member_code' => $profile->member_code,
                'message' => $access['message'],
            ]);

            return response()->json([
                'success' => false,
                'code' => $access['code'],
                'message' => $access['message'],
            ], 403);
        }

        $activeBooking = Booking::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->whereIn('status', ['active', 'scheduled'])
            ->with('package')
            ->latest('id')
            ->first();

        $balanceDue = $activeBooking ? (float) $activeBooking->balance_due : 0.0;
        $planName = $activeBooking?->package?->package_name ?? 'Active Pass';

        $attendanceMethod = in_array($method, ['qr_scan', 'kiosk', 'manual'], true) ? $method : 'qr_scan';

        $attendance = Attendance::withoutTenant()->create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'check_in_time' => now(),
            'method' => $attendanceMethod,
            'status' => 'active_on_floor',
        ]);

        Kiosk::withoutTenant()->where('gym_id', $gym->id)->update(['last_checkin_at' => now()]);

        $metrics = $this->computeAttendanceMetrics($gym, $user);
        $welcomeMsg = "Welcome to {$gym->name}, {$user->name}! Access granted.";

        $this->recordKioskEvent($gym, [
            'user_id' => $user->id,
            'attendance_id' => $attendance->id,
            'action' => 'checked_in',
            'method' => $method,
            'member_name' => $user->name,
            'member_code' => $profile->member_code,
            'plan_name' => $planName,
            'message' => $welcomeMsg,
            'has_dues' => $balanceDue > 0,
            'dues_amount' => $balanceDue,
            'monthly_visits' => $metrics['monthly_visits'],
            'streak' => $metrics['streak'],
        ]);

        return response()->json([
            'success' => true,
            'action' => 'checked_in',
            'message' => $welcomeMsg,
            'has_dues' => $balanceDue > 0,
            'dues_amount' => $balanceDue,
            'attendance' => $attendance,
            'check_in_time' => now()->format('H:i'),
            'monthly_visits' => $metrics['monthly_visits'],
            'streak' => $metrics['streak'],
            'today_check_ins' => $metrics['today_check_ins'],
            'active_on_floor' => $metrics['active_on_floor'],
            'gym' => ['id' => $gym->id, 'name' => $gym->name, 'slug' => $gym->slug],
            'member' => [
                'id' => $user->id,
                'name' => $user->name,
                'code' => $profile->member_code,
                'plan' => $planName,
            ],
        ]);
    }

    /**
     * Build real-time daily turnstile stats, recent check-ins, and latest KioskEvent cursor.
     */
    protected function buildLiveSnapshot(Gym $gym): array
    {
        $today = Carbon::today();
        $todayCheckIns = Attendance::withoutTenant()
            ->where('gym_id', $gym->id)
            ->whereDate('check_in_time', $today)
            ->count();

        $activeOnFloor = Attendance::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('status', 'active_on_floor')
            ->count();

        $recentAttendances = Attendance::withoutTenant()
            ->where('gym_id', $gym->id)
            ->whereDate('check_in_time', $today)
            ->with([
                'user.memberProfile',
                'user.bookings' => fn ($b) => $b->where('gym_id', $gym->id)->with('package'),
            ])
            ->latest('check_in_time')
            ->limit(6)
            ->get();

        $recentCheckIns = $recentAttendances->map(function ($att) {
            $user = $att->user;
            $activeBooking = $user?->bookings?->firstWhere('status', 'active') ?? $user?->bookings?->first();

            return [
                'name' => $user?->name ?? 'Member',
                'code' => $user?->memberProfile?->member_code ?? 'FF-'.str_pad((string) $att->user_id, 5, '0', STR_PAD_LEFT),
                'plan' => $activeBooking?->package?->package_name ?? 'Active Pass',
                'time' => Carbon::parse($att->check_in_time)->format('h:i A'),
                'status' => $att->status === 'completed' ? 'checked_out' : 'active',
            ];
        })->values()->toArray();

        $latestEventId = (int) (KioskEvent::withoutTenant()
            ->where('gym_id', $gym->id)
            ->max('id') ?? 0);

        return [
            'latestEventId' => $latestEventId,
            'dailyStats' => [
                'todayCheckIns' => $todayCheckIns,
                'activeOnFloor' => $activeOnFloor,
                'systemUptime' => '100%',
            ],
            'recentCheckIns' => $recentCheckIns,
        ];
    }

    /**
     * Compute member visit count, streak, and facility counters.
     */
    protected function computeAttendanceMetrics(Gym $gym, User $user): array
    {
        $monthlyVisits = Attendance::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->whereMonth('check_in_time', now()->month)
            ->whereYear('check_in_time', now()->year)
            ->count();

        $streak = Attendance::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->where('check_in_time', '>=', now()->subDays(30))
            ->distinct()
            ->count(DB::raw('DATE(check_in_time)'));

        $todayCheckIns = Attendance::withoutTenant()
            ->where('gym_id', $gym->id)
            ->whereDate('check_in_time', Carbon::today())
            ->count();

        $activeOnFloor = Attendance::withoutTenant()
            ->where('gym_id', $gym->id)
            ->where('status', 'active_on_floor')
            ->count();

        return [
            'monthly_visits' => $monthlyVisits,
            'streak' => max(1, $streak),
            'today_check_ins' => $todayCheckIns,
            'active_on_floor' => $activeOnFloor,
        ];
    }

    /**
     * Persist a KioskEvent record for real-time display synchronization.
     */
    protected function recordKioskEvent(Gym $gym, array $attributes): void
    {
        try {
            KioskEvent::withoutTenant()->create(array_merge([
                'gym_id' => $gym->id,
            ], $attributes));
        } catch (\Throwable) {
            // Do not fail check-in if event telemetry insert fails
        }
    }

    /**
     * Ensure the gym has a persistent scannable QR token.
     */
    protected function ensureGymQrToken(Gym $gym): string
    {
        if (! empty($gym->qr_token)) {
            return $gym->qr_token;
        }

        $token = 'GYM-QR-'.strtoupper(Str::slug($gym->slug ?? 'gym')).'-'.strtoupper(Str::random(6));
        $gym->update(['qr_token' => $token]);

        return $token;
    }

    /**
     * Extract a gym QR token from either a scanned URL (/kiosk/scan/{token}) or raw token string.
     */
    protected function extractGymQrToken(string $raw): string
    {
        $trimmed = trim($raw);
        if (str_contains($trimmed, '/kiosk/scan/')) {
            $path = (string) parse_url($trimmed, PHP_URL_PATH);
            $parts = explode('/kiosk/scan/', $path);
            if (! empty($parts[1])) {
                return trim(explode('/', $parts[1])[0]);
            }
        }

        return $trimmed;
    }

    /**
     * Handle Demo Mode simulation check-in.
     */
    protected function handleDemoCheckIn(string $memberCode, bool $forceCheckout): JsonResponse
    {
        $demoMembers = [
            '77291' => ['name' => 'Sarah Connor', 'code' => 'FF-77291', 'plan' => 'Elite Annual VIP', 'status' => 'active'],
            '88192' => ['name' => 'Alex Rivera', 'code' => 'FF-88192', 'plan' => 'Basic Monthly Pass', 'status' => 'active'],
            '10245' => ['name' => 'Marcus Vance', 'code' => 'FF-10245', 'plan' => 'Elite Annual VIP', 'status' => 'active'],
            '99014' => ['name' => 'Elena Rostova', 'code' => 'FF-99014', 'plan' => 'Premium Quarterly Pass', 'status' => 'expired'],
        ];

        $clean = (string) preg_replace('/[^0-9]/', '', $memberCode);
        $member = $demoMembers[$clean] ?? [
            'name' => "Demo Member #{$memberCode}",
            'code' => "FF-{$memberCode}",
            'plan' => 'Demo Pass',
            'status' => 'active',
        ];

        if ($member['status'] === 'expired') {
            return response()->json([
                'success' => false,
                'code' => 'PASS_EXPIRED',
                'message' => "Your {$member['plan']} expired on file. Please visit the reception desk to settle renewal dues.",
            ], 403);
        }

        return response()->json([
            'success' => true,
            'action' => 'checked_in',
            'message' => "Welcome {$member['name']}! Access granted in Sandbox Demo Mode.",
            'has_dues' => false,
            'dues_amount' => 0.0,
            'check_in_time' => now()->format('H:i'),
            'monthly_visits' => 12,
            'streak' => 8,
            'today_check_ins' => 89,
            'active_on_floor' => 15,
            'member' => $member,
        ]);
    }

    /**
     * Resolve a MemberProfile by exact code/token or numeric keypad digits.
     */
    protected function findProfileByCode(string $searchCode, ?int $gymId): ?MemberProfile
    {
        $buildBase = function () use ($gymId) {
            $query = MemberProfile::withoutTenant();
            if ($gymId !== null) {
                $query->where('gym_id', $gymId)
                    ->with(['user.bookings' => fn ($b) => $b->where('gym_id', $gymId)->with('package')]);
            } else {
                $query->with('gym');
            }

            return $query;
        };

        $profile = $buildBase()
            ->where(function ($q) use ($searchCode) {
                $q->where('member_code', $searchCode)
                    ->orWhere('qr_checkin_token', $searchCode);
            })
            ->first();

        if ($profile) {
            return $profile;
        }

        $numericCode = (string) preg_replace('/[^0-9]/', '', $searchCode);
        if ($numericCode === '') {
            return null;
        }

        $padded = str_pad($numericCode, 5, '0', STR_PAD_LEFT);
        $profile = $buildBase()
            ->whereIn('member_code', array_unique(["FF-{$numericCode}", "FF-{$padded}"]))
            ->first();

        if ($profile) {
            return $profile;
        }

        if (strlen($numericCode) >= 4) {
            return $buildBase()
                ->where('member_code', 'LIKE', "%{$numericCode}%")
                ->first();
        }

        return null;
    }
}
