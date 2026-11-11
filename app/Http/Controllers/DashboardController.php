<?php

namespace App\Http\Controllers;

use App\Http\Requests\MembershipFreezeRequest;
use App\Http\Requests\MembershipRenewRequest;
use App\Http\Requests\MembershipUnfreezeRequest;
use App\Http\Requests\StorePackageRequest;
use App\Models\Attendance;
use App\Models\AuditLog;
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
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\Finance\Services\FinancialService;
use App\Modules\Finance\Services\ReceiptService;
use App\Modules\Membership\Exceptions\MembershipLifecycleException;
use App\Modules\Membership\Services\MembershipLifecycleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class DashboardController extends Controller
{
    /**
     * Render the unified role-based dashboard with live data from MySQL fitforge_dev.
     */
    public function index(Request $request): Response
    {
        $gym = Gym::first();
        $currentUser = auth()->user();
        $canViewGrossFinancials = in_array($currentUser?->role, ['owner', 'super_admin'], true);

        // 1. KPI Counts (Option A Shielded: Non-owners cannot inspect revenue or general financial metrics)
        $totalMembers = User::where('role', 'member')->count();
        $activeFloor = Attendance::where('status', 'active_on_floor')->count();
        $totalPackages = Package::count();
        $revenueMTD = $canViewGrossFinancials ? (float) Payment::whereMonth('payment_date', Carbon::now()->month)->sum('amount') : 0.0;
        $outstandingDues = $canViewGrossFinancials ? (float) Booking::sum('balance_due') : 0.0;
        $pendingRefunds = $canViewGrossFinancials 
            ? RefundRequest::where('status', 'pending')->count() 
            : ($currentUser?->role === 'manager' ? RefundRequest::where('assigned_to_user_id', $currentUser->id)->where('status', 'pending')->count() : 0);

        // Membership Lifecycle Status Counts
        $activeMemberships = Booking::where('status', 'active')->count();
        $scheduledMemberships = Booking::where('status', 'scheduled')->count();
        $frozenMemberships = Booking::where('status', 'frozen')->count();
        $expiredMemberships = Booking::where('status', 'expired')->count();

        // 2. Members with Profile, Bookings, and Freeze Records
        $members = User::where('role', 'member')
            ->with(['memberProfile', 'bookings.package', 'bookings.freezes'])
            ->latest()
            ->get()
            ->map(function ($u) {
                $profile = $u->memberProfile;

                // Pick current relevant booking: active > frozen > scheduled > first
                $activeBooking = $u->bookings->where('status', 'active')->first()
                    ?? $u->bookings->where('status', 'frozen')->first()
                    ?? $u->bookings->where('status', 'scheduled')->first()
                    ?? $u->bookings->first();

                $activeFreeze = $activeBooking?->freezes
                    ?->where('status', 'active')
                    ?->whereNull('resumed_at')
                    ?->first();

                return [
                    'id' => $u->id,
                    'code' => $profile?->member_code ?? 'FF-' . str_pad((string) $u->id, 5, '0', STR_PAD_LEFT),
                    'name' => $u->name,
                    'email' => $u->email,
                    'phone' => $u->phone ?? '+91 9800000000',
                    'plan' => $activeBooking?->package?->package_name ?? 'Basic Monthly Pass',
                    'status' => $activeBooking?->status ?? 'active',
                    'startDate' => $activeBooking?->start_date ? Carbon::parse($activeBooking->start_date)->format('Y-m-d') : Carbon::now()->format('Y-m-d'),
                    'expiryDate' => $activeBooking?->expire_date ? Carbon::parse($activeBooking->expire_date)->format('Y-m-d') : Carbon::now()->addMonths(3)->format('Y-m-d'),
                    'bookingId' => $activeBooking?->id,
                    'bookingNumber' => $activeBooking?->booking_number,
                    'packageId' => $activeBooking?->package_id,
                    'paidAmount' => $activeBooking?->paid_amount ?? 0,
                    'totalAmount' => $activeBooking?->total_amount ?? 0,
                    'balanceDue' => $activeBooking?->balance_due ?? 0,
                    'isFrozen' => $activeBooking?->status === 'frozen',
                    'freezeInfo' => $activeFreeze ? [
                        'id' => $activeFreeze->id,
                        'startDate' => Carbon::parse($activeFreeze->start_date)->format('Y-m-d'),
                        'endDate' => Carbon::parse($activeFreeze->end_date)->format('Y-m-d'),
                        'reason' => $activeFreeze->reason,
                    ] : null,
                    'gender' => ucfirst($profile?->gender ?? 'male'),
                    'height' => $profile?->height ?? '178 cm',
                    'weight' => $profile?->weight ?? '80 kg',
                    'emergencyContact' => [
                        'name' => $profile?->emergency_contact_name ?? 'Emergency Contact',
                        'phone' => $profile?->emergency_contact_phone ?? '+91 9999999999',
                    ],
                    'medicalNotes' => $profile?->medical_conditions ?? 'None reported.',
                ];
            });

        // 3. Attendance Logs with check-in/out times & durations
        $attendanceLogs = Attendance::with('user.memberProfile')
            ->latest('check_in_time')
            ->limit(35)
            ->get()
            ->map(function ($a) {
                $inTime = Carbon::parse($a->check_in_time);
                $outTime = $a->check_out_time ? Carbon::parse($a->check_out_time) : null;
                $duration = $outTime 
                    ? max(1, (int) round($outTime->diffInMinutes($inTime))) 
                    : max(1, (int) round(Carbon::now()->diffInMinutes($inTime)));

                return [
                    'id' => $a->id,
                    'userId' => $a->user_id,
                    'memberCode' => $a->user?->memberProfile?->member_code ?? 'FF-' . $a->user_id,
                    'name' => $a->user?->name ?? 'Guest Member',
                    'time' => $inTime->format('H:i'),
                    'checkInTime' => $inTime->format('H:i'),
                    'checkOutTime' => $outTime?->format('H:i'),
                    'durationMinutes' => $duration,
                    'method' => $a->method,
                    'status' => $a->status,
                    'passStatus' => 'active',
                ];
            });

        // 4. Payment Transactions Ledger (Option A Protected: Non-owners strictly suppressed)
        if ($canViewGrossFinancials) {
            $payments = Payment::with(['user', 'booking.package'])
                ->latest('payment_date')
                ->limit(25)
                ->get()
                ->map(function ($p) {
                    return [
                        'id' => $p->id,
                        'bookingId' => $p->booking_id,
                        'receiptNo' => $p->receipt_no,
                        'memberName' => $p->user?->name ?? 'Member',
                        'memberCode' => $p->user?->memberProfile?->member_code ?? 'FF-' . $p->user_id,
                        'plan' => $p->booking?->package?->package_name ?? 'Annual VIP',
                        'amount' => '₹' . number_format($p->amount, 2),
                        'method' => $p->payment_method,
                        'date' => Carbon::parse($p->payment_date)->format('Y-m-d'),
                        'status' => 'approved',
                    ];
                });
        } elseif ($currentUser && $currentUser->role === 'member') {
            $payments = Payment::where('user_id', $currentUser->id)
                ->with(['user', 'booking.package'])
                ->latest('payment_date')
                ->limit(25)
                ->get()
                ->map(function ($p) {
                    return [
                        'id' => $p->id,
                        'bookingId' => $p->booking_id,
                        'receiptNo' => $p->receipt_no,
                        'memberName' => $p->user?->name ?? 'Member',
                        'memberCode' => $p->user?->memberProfile?->member_code ?? 'FF-' . $p->user_id,
                        'plan' => $p->booking?->package?->package_name ?? 'Annual VIP',
                        'amount' => '₹' . number_format($p->amount, 2),
                        'method' => $p->payment_method,
                        'date' => Carbon::parse($p->payment_date)->format('Y-m-d'),
                        'status' => 'approved',
                    ];
                });
        } else {
            // Managers, Staff, Trainers receive ZERO general payments under Option A
            $payments = collect([]);
        }

        // 5. Refund Requests (Option A Case-Assigned Query Scoping)
        if ($canViewGrossFinancials) {
            $refundQuery = RefundRequest::with(['user', 'booking.package', 'requestedBy', 'assignedTo'])->latest();
        } elseif ($currentUser && $currentUser->role === 'manager') {
            // Manager sees ONLY explicitly assigned refund cases
            $refundQuery = RefundRequest::where('assigned_to_user_id', $currentUser->id)
                ->with(['user', 'booking.package', 'requestedBy', 'assignedTo'])
                ->latest();
        } else {
            $refundQuery = null;
        }

        $refundRequests = $refundQuery ? $refundQuery->get()->map(function ($r) {
            return [
                'id' => $r->id,
                'bookingId' => $r->booking_id,
                'memberName' => $r->user?->name ?? 'Member',
                'memberCode' => $r->user?->memberProfile?->member_code ?? 'FF-' . $r->user_id,
                'plan' => $r->booking?->package?->package_name ?? 'Membership Pass',
                'requestedAmount' => '₹' . number_format($r->requested_amount, 2),
                'rawAmount' => (float) $r->requested_amount,
                'requestedBy' => $r->requestedBy?->name ?? 'Front Desk Staff',
                'assignedTo' => $r->assignedTo?->name ?? 'Unassigned',
                'assignedToUserId' => $r->assigned_to_user_id,
                'reason' => $r->reason,
                'date' => Carbon::parse($r->created_at)->format('Y-m-d'),
                'status' => $r->status,
                'reviewNote' => $r->review_note,
            ];
        }) : collect([]);

        // Owner Financial Reconciliation Audit
        $financialService = app(FinancialService::class);
        $reconciliation = ($canViewGrossFinancials && $gym) 
            ? $financialService->reconcileGym($gym) 
            : null;

        $managers = $canViewGrossFinancials 
            ? User::where('role', 'manager')->get(['id', 'name', 'email'])->toArray() 
            : [];

        // 6. Packages
        $packages = Package::where('status', 'active')->get();

        // 7. Workouts & Exercises
        $workouts = Workout::with('workoutExercises.exercise')->get();
        $exercises = Exercise::all();

        // 8. Lost and Found Items
        $lostAndFound = LostAndFound::with('reportedBy')
            ->latest('found_date')
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'itemName' => $item->item_name,
                'category' => $item->category,
                'description' => $item->description,
                'locationFound' => $item->location_found,
                'foundDate' => Carbon::parse($item->found_date)->format('Y-m-d'),
                'status' => $item->status,
                'reportedBy' => $item->reportedBy?->name ?? 'Gym Staff',
                'claimedByName' => $item->claimed_by_name,
                'claimedAt' => $item->claimed_at ? Carbon::parse($item->claimed_at)->format('Y-m-d H:i') : null,
            ]);

        // 9. Measurements
        $user = auth()->user();
        $measurementsQuery = Measurement::with('user');
        if ($user && $user->role === 'member') {
            $measurementsQuery->where('user_id', $user->id);
        }
        $measurements = $measurementsQuery->latest('recorded_date')->limit(30)->get()->map(fn ($m) => [
            'id' => $m->id,
            'userId' => $m->user_id,
            'memberName' => $m->user?->name ?? 'Member',
            'weightKg' => (float) $m->weight_kg,
            'heightCm' => (float) $m->height_cm,
            'bodyFatPercentage' => (float) $m->body_fat_percentage,
            'chestCm' => (float) $m->chest_cm,
            'waistCm' => (float) $m->waist_cm,
            'hipsCm' => (float) $m->hips_cm,
            'armsCm' => (float) $m->arms_cm,
            'thighsCm' => (float) $m->thighs_cm,
            'recordedDate' => Carbon::parse($m->recorded_date)->format('Y-m-d'),
            'notes' => $m->notes,
        ]);

        // 10. Member-Specific Live Pass & Day-Specific Workout (Step 8: Member Glass Portal)
        $memberPass = null;
        $dayWorkout = null;

        if ($user && ($user->role === 'member' || request()->query('view_as') === 'member')) {
            $memberBooking = Booking::withoutTenant()
                ->where('user_id', $user->id)
                ->with(['package', 'freezes'])
                ->orderByRaw("CASE status WHEN 'active' THEN 1 WHEN 'frozen' THEN 2 WHEN 'scheduled' THEN 3 WHEN 'pending' THEN 4 ELSE 5 END")
                ->orderBy('expire_date', 'desc')
                ->first();

            $profile = $user->memberProfile;

            if ($memberBooking) {
                $exp = Carbon::parse($memberBooking->expire_date);
                $daysRemaining = max(0, (int) ceil(Carbon::now()->diffInDays($exp, false)));

                $memberPass = [
                    'id' => $memberBooking->id,
                    'bookingNumber' => $memberBooking->booking_number,
                    'status' => $memberBooking->status,
                    'planName' => $memberBooking->package?->package_name ?? 'Athletic Membership Pass',
                    'startDate' => Carbon::parse($memberBooking->start_date)->format('d M Y'),
                    'expiryDate' => $exp->format('d M Y'),
                    'daysRemaining' => $daysRemaining,
                    'paidAmount' => (float) $memberBooking->paid_amount,
                    'balanceDue' => (float) $memberBooking->balance_due,
                    'totalAmount' => (float) $memberBooking->total_amount,
                    'paymentStatus' => $memberBooking->payment_status,
                    'memberCode' => $profile?->member_code ?? 'FF-' . str_pad((string) $user->id, 5, '0', STR_PAD_LEFT),
                    'qrToken' => $profile?->qr_checkin_token ?? 'QR-TOKEN-' . $user->id,
                ];
            }

            // Day-specific workout routine (e.g. Monday: Push, Tuesday: Pull, Wednesday: Legs, etc.)
            $dayOfWeek = Carbon::now()->format('l'); // e.g. "Wednesday"
            $daySplits = [
                'Monday' => ['name' => 'Push Strength & Hypertrophy A', 'focus' => 'Chest, Shoulders & Triceps', 'duration' => '55 mins'],
                'Tuesday' => ['name' => 'Pull Posterior Power B', 'focus' => 'Back, Rear Delts & Biceps', 'duration' => '50 mins'],
                'Wednesday' => ['name' => 'Legs & Core Kinetic Power', 'focus' => 'Quads, Hamstrings, Glutes & Abs', 'duration' => '60 mins'],
                'Thursday' => ['name' => 'Upper Body Hypertrophy Split', 'focus' => 'Incline Chest & Upper Back Lat Width', 'duration' => '45 mins'],
                'Friday' => ['name' => 'Posterior Chain & Arms Volume', 'focus' => 'Deadlifts, Hamstrings & Bicep/Tricep Supersets', 'duration' => '55 mins'],
                'Saturday' => ['name' => 'Athletic Functional Conditioning', 'focus' => 'Kettlebell Complexes, Core & Sled Pushes', 'duration' => '40 mins'],
                'Sunday' => ['name' => 'Active Recovery & Mobility', 'focus' => 'Hip Openers, Foam Rolling & Core Stability', 'duration' => '30 mins'],
            ];

            $split = $daySplits[$dayOfWeek] ?? $daySplits['Monday'];
            $dayWorkout = [
                'day' => $dayOfWeek,
                'splitName' => $split['name'],
                'focus' => $split['focus'],
                'duration' => $split['duration'],
                'exercises' => [
                    ['id' => 'ex-1', 'name' => 'Barbell Bench Press (Heavy Work)', 'sets' => '4 Sets × 8 Reps', 'weight' => '80 kg', 'target' => 'Pectoralis Major'],
                    ['id' => 'ex-2', 'name' => 'Incline Dumbbell Hex Press', 'sets' => '3 Sets × 10 Reps', 'weight' => '28 kg', 'target' => 'Upper Chest'],
                    ['id' => 'ex-3', 'name' => 'Overhead Standing Military Press', 'sets' => '3 Sets × 8 Reps', 'weight' => '50 kg', 'target' => 'Anterior Deltoids'],
                    ['id' => 'ex-4', 'name' => 'Tricep Dual Cable Rope Pushdown', 'sets' => '3 Sets × 12 Reps', 'weight' => '32 kg', 'target' => 'Triceps Lateral Head'],
                ],
            ];
        }

        return Inertia::render('dashboard', [
            'liveDatabase' => [
                'gym' => $gym,
                'counts' => [
                    'totalMembers' => $totalMembers,
                    'activeFloor' => $activeFloor,
                    'totalPackages' => $totalPackages,
                    'revenueMTD' => '₹' . number_format($revenueMTD, 2),
                    'outstandingDues' => '₹' . number_format($outstandingDues, 2),
                    'pendingRefunds' => $pendingRefunds,
                    'activeMemberships' => $activeMemberships,
                    'scheduledMemberships' => $scheduledMemberships,
                    'frozenMemberships' => $frozenMemberships,
                    'expiredMemberships' => $expiredMemberships,
                ],
                'members' => $members,
                'attendanceLogs' => $attendanceLogs,
                'payments' => $payments,
                'refundRequests' => $refundRequests,
                'packages' => $packages,
                'workouts' => $workouts,
                'exercises' => $exercises,
                'lostAndFound' => $lostAndFound,
                'measurements' => $measurements,
                'memberPass' => $memberPass,
                'dayWorkout' => $dayWorkout,
                'reconciliation' => $reconciliation,
                'managers' => $managers,
                'canViewGrossFinancials' => $canViewGrossFinancials,
            ],
        ]);
    }

    /**
     * Record a member check-in or check-out (Fast QR scanner or Reception Kiosk).
     * Enforces pass validity, initial payment threshold, dues alerts, and cooldown.
     */
    public function checkIn(Request $request, MembershipLifecycleService $lifecycleService): JsonResponse
    {
        $validated = $request->validate([
            'member_code' => 'required|string',
            'method' => 'nullable|in:qr_scan,kiosk,manual',
            'force_checkout' => 'nullable|boolean',
        ]);

        $searchCode = trim($validated['member_code']);

        // Find member by exact code, token, or partial suffix
        $profile = MemberProfile::where('member_code', $searchCode)
            ->orWhere('qr_checkin_token', $searchCode)
            ->with(['user.bookings.package'])
            ->first();

        if (!$profile) {
            $numericCode = preg_replace('/[^0-9]/', '', $searchCode);
            if (!empty($numericCode)) {
                $profile = MemberProfile::where('member_code', 'LIKE', "%{$numericCode}%")
                    ->with(['user.bookings.package'])
                    ->first();
            }
        }

        if (!$profile || !$profile->user) {
            return response()->json([
                'success' => false,
                'code' => 'MEMBER_NOT_FOUND',
                'message' => 'Member code or pass not recognized. Please verify with reception.',
            ], 404);
        }

        $user = $profile->user;

        // 1. Check if member is already active on floor today
        $activeAttendance = Attendance::where('user_id', $user->id)
            ->where('status', 'active_on_floor')
            ->whereNull('check_out_time')
            ->latest('check_in_time')
            ->first();

        // 2. CHECK-OUT FLOW
        if ($activeAttendance) {
            $secondsSinceCheckIn = Carbon::parse($activeAttendance->check_in_time)->diffInSeconds(Carbon::now());

            // Anti-double-tap cooldown (30 seconds)
            if ($secondsSinceCheckIn < 30 && empty($validated['force_checkout'])) {
                return response()->json([
                    'success' => true,
                    'action' => 'already_checked_in',
                    'message' => "Already Checked In! Welcome back, {$user->name}. You entered " . Carbon::parse($activeAttendance->check_in_time)->diffForHumans() . ".",
                    'check_in_time' => Carbon::parse($activeAttendance->check_in_time)->format('H:i'),
                    'elapsed_seconds' => $secondsSinceCheckIn,
                    'active_on_floor' => Attendance::where('status', 'active_on_floor')->count(),
                    'member' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'code' => $profile->member_code,
                    ],
                ]);
            }

            // Execute Check-Out
            $durationMinutes = max(1, (int) round(Carbon::parse($activeAttendance->check_in_time)->diffInMinutes(Carbon::now())));
            $activeAttendance->update([
                'check_out_time' => Carbon::now(),
                'status' => 'completed',
            ]);

            $monthlyVisits = Attendance::where('user_id', $user->id)
                ->whereMonth('check_in_time', Carbon::now()->month)
                ->whereYear('check_in_time', Carbon::now()->year)
                ->count();

            $streak = Attendance::where('user_id', $user->id)
                ->where('check_in_time', '>=', Carbon::now()->subDays(30))
                ->distinct()
                ->count(DB::raw('DATE(check_in_time)'));

            return response()->json([
                'success' => true,
                'action' => 'checked_out',
                'message' => "Workout Completed! Great session, {$user->name}. Trained for {$durationMinutes} mins today.",
                'session_duration_minutes' => $durationMinutes,
                'check_out_time' => Carbon::now()->format('H:i'),
                'monthly_visits' => $monthlyVisits,
                'streak' => max(1, $streak),
                'active_on_floor' => Attendance::where('status', 'active_on_floor')->count(),
                'member' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'code' => $profile->member_code,
                ],
            ]);
        }

        // 3. FRESH CHECK-IN FLOW
        // Validate access through membership lifecycle engine (Rule C & Expiration)
        $access = $lifecycleService->validateAccessForCheckIn($user);

        if (!$access['eligible']) {
            return response()->json([
                'success' => false,
                'code' => $access['code'],
                'message' => $access['message'],
            ], 403);
        }

        $gym = Gym::first();

        // Calculate dues
        $activeBooking = Booking::where('user_id', $user->id)
            ->whereIn('status', ['active', 'scheduled'])
            ->latest()
            ->first();

        $balanceDue = $activeBooking ? (float) $activeBooking->balance_due : 0.0;

        $attendance = Attendance::create([
            'gym_id' => $gym->id,
            'user_id' => $user->id,
            'check_in_time' => Carbon::now(),
            'method' => $validated['method'] ?? 'qr_scan',
            'status' => 'active_on_floor',
        ]);

        $monthlyVisits = Attendance::where('user_id', $user->id)
            ->whereMonth('check_in_time', Carbon::now()->month)
            ->whereYear('check_in_time', Carbon::now()->year)
            ->count();

        $streak = Attendance::where('user_id', $user->id)
            ->where('check_in_time', '>=', Carbon::now()->subDays(30))
            ->distinct()
            ->count(DB::raw('DATE(check_in_time)'));

        return response()->json([
            'success' => true,
            'action' => 'checked_in',
            'message' => "Welcome {$user->name}! Access granted.",
            'has_dues' => $balanceDue > 0,
            'dues_amount' => $balanceDue,
            'attendance' => $attendance,
            'check_in_time' => Carbon::now()->format('H:i'),
            'monthly_visits' => $monthlyVisits,
            'streak' => max(1, $streak),
            'active_on_floor' => Attendance::where('status', 'active_on_floor')->count(),
            'member' => [
                'id' => $user->id,
                'name' => $user->name,
                'code' => $profile->member_code,
                'plan' => $activeBooking?->package?->package_name ?? 'Active Pass',
            ],
        ]);
    }

    /**
     * Manual Check-Out Endpoint for Staff Floor Management.
     */
    public function checkOut(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'attendance_id' => 'required|exists:attendances,id',
        ]);

        $attendance = Attendance::with('user')->findOrFail($validated['attendance_id']);

        if ($attendance->status === 'completed' && $attendance->check_out_time) {
            return response()->json(['success' => true, 'message' => 'Member already checked out.']);
        }

        $durationMinutes = max(1, (int) round(Carbon::parse($attendance->check_in_time)->diffInMinutes(Carbon::now())));
        $attendance->update([
            'check_out_time' => Carbon::now(),
            'status' => 'completed',
        ]);

        return response()->json([
            'success' => true,
            'message' => "Checked out {$attendance->user?->name}. Session duration: {$durationMinutes} mins.",
            'duration_minutes' => $durationMinutes,
            'active_on_floor' => Attendance::where('status', 'active_on_floor')->count(),
        ]);
    }

    /**
     * Official Itemized Receipt View (Parity with receipt.php).
     * Option A Authorization: Owner, SuperAdmin, Owning Member, or Assigned Refund Manager.
     */
    public function showReceipt(int $bookingId, Request $request, ReceiptService $receiptService): Response|JsonResponse
    {
        $booking = Booking::findOrFail($bookingId);

        // Strict Option A Access Enforcement
        $receiptService->authorizeReceiptAccess($request->user(), $booking);

        $payId = $request->query('pay') ? (int) $request->query('pay') : null;
        $receiptData = $receiptService->compileReceiptData($booking, $payId);

        if ($request->wantsJson()) {
            return response()->json($receiptData);
        }

        return Inertia::render('receipt', [
            'receipt' => $receiptData,
        ]);
    }

    /**
     * Server-side PDF Invoice and Receipt Generator & Downloader.
     * Option A Authorization: Strictly Owner, Owning Member, or Assigned Refund Manager.
     */
    public function downloadReceiptPdf(int $bookingId, Request $request, ReceiptService $receiptService): SymfonyResponse
    {
        $booking = Booking::findOrFail($bookingId);

        // Strict Option A Access Enforcement
        $receiptService->authorizeReceiptAccess($request->user(), $booking);

        $payId = $request->query('pay') ? (int) $request->query('pay') : null;
        $pdf = $receiptService->generateReceiptPdf($booking, $payId);

        $filename = "fitforge-receipt-{$booking->booking_number}.pdf";

        return $pdf->download($filename);
    }

    /**
     * Renew an existing member's pass.
     * Implements Rule B Chained Early Renewal.
     */
    public function renewMembership(MembershipRenewRequest $request, MembershipLifecycleService $lifecycleService): RedirectResponse
    {
        $user = User::findOrFail($request->user_id);
        $package = Package::findOrFail($request->package_id);

        try {
            $booking = $lifecycleService->renew(
                user: $user,
                package: $package,
                paymentData: [
                    'paid_amount' => $request->paid_amount,
                    'payment_method' => $request->payment_method ?? 'Cash',
                ],
                actor: auth()->user()
            );

            $msg = $booking->status === 'scheduled'
                ? "Early renewal pass scheduled to activate on " . Carbon::parse($booking->start_date)->format('d M Y') . "."
                : "Membership pass renewed and activated successfully.";

            return redirect()->route('dashboard')->with('success', $msg);
        } catch (MembershipLifecycleException $e) {
            return redirect()->route('dashboard')->with('error', $e->getMessage());
        }
    }

    /**
     * Freeze an active membership.
     * Implements Rule A Freeze Hold.
     */
    public function freezeMembership(MembershipFreezeRequest $request, MembershipLifecycleService $lifecycleService): RedirectResponse
    {
        $booking = Booking::findOrFail($request->booking_id);

        try {
            $freeze = $lifecycleService->freeze(
                booking: $booking,
                freezeData: $request->validated(),
                actor: auth()->user()
            );

            return redirect()->route('dashboard')->with('success', "Membership pass frozen until " . Carbon::parse($freeze->end_date)->format('d M Y') . ".");
        } catch (MembershipLifecycleException $e) {
            return redirect()->route('dashboard')->with('error', $e->getMessage());
        }
    }

    /**
     * Unfreeze and resume a frozen membership.
     * Implements Rule A Expiry Extension Math.
     */
    public function unfreezeMembership(MembershipUnfreezeRequest $request, MembershipLifecycleService $lifecycleService): RedirectResponse
    {
        $booking = Booking::findOrFail($request->booking_id);

        try {
            $result = $lifecycleService->unfreeze(
                target: $booking,
                actor: auth()->user(),
                resumptionReason: $request->reason
            );

            return redirect()->route('dashboard')->with('success', "Membership resumed! Expiration extended by {$result['extended_days']} days to " . Carbon::parse($result['new_expire_date'])->format('d M Y') . ".");
        } catch (MembershipLifecycleException $e) {
            return redirect()->route('dashboard')->with('error', $e->getMessage());
        }
    }

    /**
     * Store a new membership package / pricing tier.
     */
    public function storePackage(StorePackageRequest $request): RedirectResponse
    {
        $gym = Gym::first();

        Package::create(array_merge($request->validated(), [
            'gym_id' => $gym->id,
            'status' => 'active',
        ]));

        return redirect()->route('dashboard')->with('success', 'New membership package created successfully.');
    }

    /**
     * Register a new member with profile and initial package booking.
     * Supports Rule C Partial Initial Deposits (OBS-02).
     */
    public function storeMember(
        Request $request,
        MembershipLifecycleService $lifecycleService
    ): RedirectResponse {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:30',
            'package_id' => 'required|exists:packages,id',
            'paid_amount' => 'nullable|numeric|min:0',
            'payment_method' => 'nullable|string|in:Cash,Card,UPI,Bank Transfer,Online',
            'gender' => 'nullable|string',
            'height' => 'nullable|string',
            'weight' => 'nullable|string',
            'emergency_name' => 'nullable|string',
            'emergency_phone' => 'nullable|string',
            'medical_notes' => 'nullable|string',
        ]);

        $package = Package::findOrFail($validated['package_id']);
        $gym = Gym::find($package->gym_id) ?? Gym::first();

        $totalAmount = (float) $package->price;
        $paidAmount = isset($validated['paid_amount']) ? round((float) $validated['paid_amount'], 2) : $totalAmount;
        $paymentMethod = $validated['payment_method'] ?? 'Cash';

        // Evaluate Rule C initial payment policy
        $threshold = $lifecycleService->evaluatePaymentThreshold($package, $paidAmount, $gym);

        // Reject if deposit is below required minimum threshold
        if (!$threshold['eligible'] && $paidAmount < $threshold['required_initial']) {
            return redirect()->back()->withErrors([
                'paid_amount' => $threshold['message'],
            ])->with('error', $threshold['message']);
        }

        $balanceDue = max(0.0, round($totalAmount - $paidAmount, 2));
        $paymentStatus = ($balanceDue <= 0.0) ? 'full' : ($paidAmount > 0.0 ? 'partial' : 'unpaid');
        $status = $threshold['eligible'] ? 'active' : 'pending';

        DB::transaction(function () use ($validated, $gym, $package, $totalAmount, $paidAmount, $balanceDue, $paymentStatus, $status, $paymentMethod) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'],
                'password' => Hash::make('Test@123'),
                'role' => 'member',
                'status' => 'active',
                'email_verified_at' => Carbon::now(),
            ]);

            $memberCode = 'FF-' . rand(10000, 99999);

            MemberProfile::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'member_code' => $memberCode,
                'emergency_contact_name' => $validated['emergency_name'] ?? null,
                'emergency_contact_phone' => $validated['emergency_phone'] ?? null,
                'medical_conditions' => $validated['medical_notes'] ?? null,
                'qr_checkin_token' => 'qr_' . Str::random(24),
                'gender' => $validated['gender'] ?? 'male',
                'height' => $validated['height'] ?? '175 cm',
                'weight' => $validated['weight'] ?? '75 kg',
            ]);

            DB::table('gym_user')->insert([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'role' => 'member',
                'status' => 'approved',
                'joined_at' => Carbon::now(),
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ]);

            $booking = Booking::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'package_id' => $package->id,
                'booking_number' => 'BK-' . strtoupper(Str::random(8)),
                'status' => $status,
                'start_date' => Carbon::now()->format('Y-m-d'),
                'expire_date' => Carbon::now()->addDays($package->duration_days)->format('Y-m-d'),
                'total_amount' => $totalAmount,
                'paid_amount' => $paidAmount,
                'balance_due' => $balanceDue,
                'payment_status' => $paymentStatus,
                'notes' => "Initial enrollment with deposit ₹" . number_format($paidAmount, 2) . ($balanceDue > 0 ? " (Remaining balance due: ₹" . number_format($balanceDue, 2) . ")" : " (Fully Paid)"),
            ]);

            if ($paidAmount > 0.0) {
                Payment::create([
                    'gym_id' => $gym->id,
                    'booking_id' => $booking->id,
                    'user_id' => $user->id,
                    'receipt_no' => 'REC-' . strtoupper(Str::random(8)),
                    'amount' => $paidAmount,
                    'payment_method' => $paymentMethod,
                    'payment_date' => Carbon::now(),
                    'note' => "Initial enrollment deposit for {$package->package_name}.",
                    'recorded_by_user_id' => auth()->id() ?? 1,
                ]);
            }

            AuditLog::create([
                'gym_id' => $gym->id,
                'user_id' => auth()->id() ?? $user->id,
                'action' => 'member.enrolled',
                'entity_type' => User::class,
                'entity_id' => $user->id,
                'old_values' => null,
                'new_values' => [
                    'member_code' => $memberCode,
                    'package_id' => $package->id,
                    'total_amount' => $totalAmount,
                    'paid_amount' => $paidAmount,
                    'balance_due' => $balanceDue,
                    'status' => $status,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);
        });

        $msg = $balanceDue > 0 
            ? "New athlete enrolled with initial deposit of ₹" . number_format($paidAmount, 2) . "! Remaining balance: ₹" . number_format($balanceDue, 2) . "."
            : "New member enrolled successfully with full payment!";

        return redirect()->route('dashboard')->with('success', $msg);
    }

    /**
     * Record an installment or full payment.
     * Enforces duplicate defense, pessimistic locking, and invariant checks.
     */
    public function recordPayment(Request $request, FinancialService $financialService): RedirectResponse
    {
        $validated = $request->validate([
            'booking_id' => 'required|exists:bookings,id',
            'amount' => 'required|numeric|min:1',
            'payment_method' => 'required|in:Cash,Card,UPI,Bank Transfer,Online',
            'note' => 'nullable|string|max:500',
        ]);

        $booking = Booking::findOrFail($validated['booking_id']);

        try {
            $payment = $financialService->recordPayment($booking, $validated, auth()->user());
            return redirect()->route('dashboard')->with('success', "Payment of ₹" . number_format($payment->amount, 2) . " logged successfully. Receipt: {$payment->receipt_no}.");
        } catch (FinancialException $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    /**
     * Submit a new refund request case (Front desk or manager).
     */
    public function storeRefundRequest(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'booking_id' => 'required|exists:bookings,id',
            'requested_amount' => 'required|numeric|min:1',
            'reason' => 'required|string|max:1000',
            'assigned_to_user_id' => 'nullable|exists:users,id',
        ]);

        $booking = Booking::findOrFail($validated['booking_id']);

        if ($validated['requested_amount'] > $booking->paid_amount) {
            return redirect()->back()->with('error', 'Refund amount cannot exceed paid amount of ₹' . number_format($booking->paid_amount, 2));
        }

        $gym = Gym::first();

        $refund = RefundRequest::create([
            'gym_id' => $gym->id,
            'booking_id' => $booking->id,
            'user_id' => $booking->user_id,
            'requested_amount' => $validated['requested_amount'],
            'refundable_balance' => max(0, $booking->paid_amount - $validated['requested_amount']),
            'reason' => $validated['reason'],
            'requested_by_user_id' => auth()->id() ?? 1,
            'assigned_to_user_id' => $validated['assigned_to_user_id'] ?? null,
            'status' => 'pending',
        ]);

        AuditLog::create([
            'gym_id' => $gym->id,
            'user_id' => auth()->id() ?? 1,
            'action' => 'refund.requested',
            'entity_type' => RefundRequest::class,
            'entity_id' => $refund->id,
            'old_values' => null,
            'new_values' => [
                'booking_id' => $booking->id,
                'requested_amount' => $validated['requested_amount'],
                'reason' => $validated['reason'],
                'assigned_to_user_id' => $validated['assigned_to_user_id'] ?? null,
            ],
            'ip_address' => request()->ip() ?? '127.0.0.1',
            'user_agent' => request()->userAgent() ?? 'FitForge System',
            'created_at' => Carbon::now(),
        ]);

        return redirect()->back()->with('success', 'Refund case submitted. Awaiting Owner authorization (Option A).');
    }

    /**
     * Assign a refund request case to a specific manager.
     * Option A Rule: Owner/SuperAdmin only.
     */
    public function assignRefund(Request $request): RedirectResponse
    {
        if (!in_array(auth()->user()?->role, ['owner', 'super_admin'], true)) {
            abort(403, 'Access Restricted: Only executive owners possess authority to assign refund cases to managers.');
        }

        $validated = $request->validate([
            'refund_id' => 'required|exists:refund_requests,id',
            'assigned_to_user_id' => 'required|exists:users,id',
        ]);

        $refund = RefundRequest::findOrFail($validated['refund_id']);
        $manager = User::where('id', $validated['assigned_to_user_id'])->where('role', 'manager')->firstOrFail();

        $refund->update([
            'assigned_to_user_id' => $manager->id,
        ]);

        AuditLog::create([
            'gym_id' => $refund->gym_id,
            'user_id' => auth()->id(),
            'action' => 'refund.assigned',
            'entity_type' => RefundRequest::class,
            'entity_id' => $refund->id,
            'old_values' => ['assigned_to_user_id' => $refund->getOriginal('assigned_to_user_id')],
            'new_values' => [
                'assigned_to_user_id' => $manager->id,
                'manager_name' => $manager->name,
            ],
            'ip_address' => request()->ip() ?? '127.0.0.1',
            'user_agent' => request()->userAgent() ?? 'FitForge System',
            'created_at' => Carbon::now(),
        ]);

        return redirect()->back()->with('success', "Refund case #{$refund->id} assigned to Manager {$manager->name}.");
    }

    /**
     * Handle refund authorization under Option A rules.
     * Restricts execution to Owner / SuperAdmin and automatically adjusts booking dues & audit logs.
     */
    public function handleRefund(Request $request, FinancialService $financialService): RedirectResponse
    {
        if (!in_array(auth()->user()?->role, ['owner', 'super_admin'], true)) {
            abort(403, 'Access Restricted: Only executive owners possess authority to authorize or execute refund cases.');
        }

        $validated = $request->validate([
            'refund_id' => 'required|exists:refund_requests,id',
            'action' => 'required|in:approve,reject,process',
            'review_note' => 'nullable|string|max:1000',
        ]);

        $refund = RefundRequest::with('booking')->findOrFail($validated['refund_id']);

        try {
            $result = $financialService->processRefund(
                $refund,
                $validated['action'],
                $validated['review_note'] ?? null,
                auth()->user()
            );

            return redirect()->back()->with('success', "Refund case updated to {$validated['action']}. Ledger adjusted.");
        } catch (FinancialException $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    /**
     * Store a reported Lost & Found item.
     */
    public function storeLostFoundItem(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'item_name' => 'required|string|max:150',
            'category' => 'required|string|max:50',
            'description' => 'nullable|string',
            'location_found' => 'required|string|max:150',
            'found_date' => 'required|date',
            'status' => 'nullable|in:found,claimed,disposed',
        ]);

        $gym = Gym::first();

        LostAndFound::create([
            'gym_id' => $gym->id,
            'item_name' => $validated['item_name'],
            'category' => $validated['category'],
            'description' => $validated['description'] ?? null,
            'location_found' => $validated['location_found'],
            'found_date' => $validated['found_date'],
            'status' => $validated['status'] ?? 'found',
            'reported_by_user_id' => auth()->id(),
        ]);

        return redirect()->back()->with('success', 'Lost & Found item logged successfully.');
    }

    /**
     * Mark a Lost & Found item as claimed.
     */
    public function claimLostFoundItem(Request $request, LostAndFound $item): RedirectResponse
    {
        $validated = $request->validate([
            'claimed_by_name' => 'required|string|max:150',
        ]);

        $item->update([
            'status' => 'claimed',
            'claimed_by_name' => $validated['claimed_by_name'],
            'claimed_at' => Carbon::now(),
        ]);

        return redirect()->back()->with('success', "Item marked as claimed by {$validated['claimed_by_name']}.");
    }

    /**
     * Log a member body measurement record (Parity with profile.php).
     */
    public function storeMeasurement(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'weight_kg' => 'required|numeric|between:20,350',
            'height_cm' => 'nullable|numeric|between:50,260',
            'body_fat_percentage' => 'nullable|numeric|between:3,60',
            'chest_cm' => 'nullable|numeric|between:30,200',
            'waist_cm' => 'nullable|numeric|between:30,200',
            'hips_cm' => 'nullable|numeric|between:30,200',
            'arms_cm' => 'nullable|numeric|between:15,80',
            'thighs_cm' => 'nullable|numeric|between:20,120',
            'recorded_date' => 'required|date',
            'notes' => 'nullable|string',
        ]);

        $gym = Gym::first();
        $targetUserId = $validated['user_id'] ?? auth()->id();

        Measurement::create([
            'gym_id' => $gym->id,
            'user_id' => $targetUserId,
            'recorded_by_user_id' => auth()->id(),
            'weight_kg' => $validated['weight_kg'],
            'height_cm' => $validated['height_cm'] ?? null,
            'body_fat_percentage' => $validated['body_fat_percentage'] ?? null,
            'chest_cm' => $validated['chest_cm'] ?? null,
            'waist_cm' => $validated['waist_cm'] ?? null,
            'hips_cm' => $validated['hips_cm'] ?? null,
            'arms_cm' => $validated['arms_cm'] ?? null,
            'thighs_cm' => $validated['thighs_cm'] ?? null,
            'recorded_date' => $validated['recorded_date'],
            'notes' => $validated['notes'] ?? null,
        ]);

        // Update member profile height/weight for convenience
        $profile = MemberProfile::where('user_id', $targetUserId)->first();
        if ($profile) {
            $profile->update([
                'weight' => $validated['weight_kg'] . ' kg',
                'height' => $validated['height_cm'] ? ($validated['height_cm'] . ' cm') : $profile->height,
            ]);
        }

        return redirect()->back()->with('success', 'Body measurement logged successfully.');
    }

    /**
     * Delete a member body measurement record.
     */
    public function destroyMeasurement(Measurement $measurement): RedirectResponse
    {
        $currentUser = auth()->user();
        if ($currentUser->id !== $measurement->user_id && !in_array($currentUser->role, ['owner', 'trainer', 'super_admin'], true)) {
            abort(403);
        }

        $measurement->delete();

        return redirect()->back()->with('success', 'Measurement entry deleted.');
    }
}
