<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\Booking;
use App\Models\Category;
use App\Models\EmployeeProfile;
use App\Models\Exercise;
use App\Models\Gym;
use App\Models\Measurement;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\User;
use App\Models\Workout;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Render the unified role-based dashboard with live data from MySQL fitforge_dev.
     */
    public function index(Request $request): Response
    {
        $gym = Gym::first();

        // 1. KPI Counts
        $totalMembers = User::where('role', 'member')->count();
        $activeFloor = Attendance::where('status', 'active_on_floor')->count();
        $totalPackages = Package::count();
        $revenueMTD = Payment::sum('amount');
        $outstandingDues = Booking::sum('balance_due');
        $pendingRefunds = RefundRequest::where('status', 'pending')->count();

        // 2. Members with Profile and Active Booking
        $members = User::where('role', 'member')
            ->with(['memberProfile', 'bookings.package'])
            ->latest()
            ->get()
            ->map(function ($u) {
                $profile = $u->memberProfile;
                $activeBooking = $u->bookings->first();

                return [
                    'id' => $u->id,
                    'code' => $profile?->member_code ?? 'FF-' . str_pad($u->id, 5, '0', STR_PAD_LEFT),
                    'name' => $u->name,
                    'email' => $u->email,
                    'phone' => $u->phone ?? '+91 9800000000',
                    'plan' => $activeBooking?->package?->package_name ?? 'Basic Monthly Pass',
                    'status' => $activeBooking?->status ?? 'active',
                    'expiryDate' => $activeBooking?->expire_date ?? Carbon::now()->addMonths(3)->format('Y-m-d'),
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

        // 3. Attendance Logs
        $attendanceLogs = Attendance::with('user.memberProfile')
            ->latest('check_in_time')
            ->limit(25)
            ->get()
            ->map(function ($a) {
                return [
                    'id' => $a->id,
                    'memberCode' => $a->user?->memberProfile?->member_code ?? 'FF-84920',
                    'name' => $a->user?->name ?? 'Guest Member',
                    'time' => Carbon::parse($a->check_in_time)->format('H:i'),
                    'method' => $a->method,
                    'passStatus' => 'active',
                ];
            });

        // 4. Payment Transactions Ledger
        $payments = Payment::with(['user', 'booking.package'])
            ->latest('payment_date')
            ->limit(20)
            ->get()
            ->map(function ($p) {
                return [
                    'id' => $p->id,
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

        // 5. Refund Requests (Option A Review Flow)
        $refundRequests = RefundRequest::with(['user', 'booking.package', 'requestedBy'])
            ->latest()
            ->get()
            ->map(function ($r) {
                return [
                    'id' => $r->id,
                    'memberName' => $r->user?->name ?? 'Member',
                    'memberCode' => $r->user?->memberProfile?->member_code ?? 'FF-' . $r->user_id,
                    'plan' => $r->booking?->package?->package_name ?? 'Membership Pass',
                    'requestedAmount' => '₹' . number_format($r->requested_amount, 2),
                    'requestedBy' => $r->requestedBy?->name ?? 'Front Desk Staff',
                    'reason' => $r->reason,
                    'date' => Carbon::parse($r->created_at)->format('Y-m-d'),
                    'status' => $r->status,
                ];
            });

        // 6. Packages
        $packages = Package::where('status', 'active')->get();

        // 7. Workouts & Exercises
        $workouts = Workout::with('workoutExercises.exercise')->get();
        $exercises = Exercise::all();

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
                ],
                'members' => $members,
                'attendanceLogs' => $attendanceLogs,
                'payments' => $payments,
                'refundRequests' => $refundRequests,
                'packages' => $packages,
                'workouts' => $workouts,
                'exercises' => $exercises,
            ],
        ]);
    }

    /**
     * Record a member check-in (Fast QR scanner or Kiosk).
     */
    public function checkIn(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'member_code' => 'required|string',
            'method' => 'in:qr_scan,kiosk,manual',
        ]);

        $profile = MemberProfile::where('member_code', $validated['member_code'])
            ->orWhere('qr_checkin_token', $validated['member_code'])
            ->first();

        if (!$profile) {
            return response()->json([
                'success' => false,
                'message' => 'Member code or QR pass not recognized.',
            ], 404);
        }

        $gym = Gym::first();

        $attendance = Attendance::create([
            'gym_id' => $gym->id,
            'user_id' => $profile->user_id,
            'check_in_time' => Carbon::now(),
            'method' => $validated['method'] ?? 'qr_scan',
            'status' => 'active_on_floor',
        ]);

        $activeCount = Attendance::where('status', 'active_on_floor')->count();

        return response()->json([
            'success' => true,
            'message' => "Welcome {$profile->user->name}! Access granted.",
            'attendance' => $attendance,
            'active_on_floor' => $activeCount,
        ]);
    }

    /**
     * Register a new member with profile and initial package booking.
     */
    public function storeMember(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:30',
            'package_id' => 'required|exists:packages,id',
            'gender' => 'nullable|string',
            'height' => 'nullable|string',
            'weight' => 'nullable|string',
            'emergency_name' => 'nullable|string',
            'emergency_phone' => 'nullable|string',
            'medical_notes' => 'nullable|string',
        ]);

        $gym = Gym::first();
        $package = Package::findOrFail($validated['package_id']);

        DB::transaction(function () use ($validated, $gym, $package) {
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

            Booking::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'package_id' => $package->id,
                'booking_number' => 'BK-' . strtoupper(Str::random(8)),
                'status' => 'active',
                'start_date' => Carbon::now()->format('Y-m-d'),
                'expire_date' => Carbon::now()->addDays($package->duration_days)->format('Y-m-d'),
                'total_amount' => $package->price,
                'paid_amount' => $package->price,
                'balance_due' => 0.00,
                'payment_status' => 'full',
            ]);
        });

        return redirect()->route('dashboard')->with('success', 'New member enrolled successfully!');
    }

    /**
     * Record an installment or full payment.
     */
    public function recordPayment(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'booking_id' => 'required|exists:bookings,id',
            'amount' => 'required|numeric|min:1',
            'payment_method' => 'required|in:Cash,Card,UPI,Bank Transfer',
            'note' => 'nullable|string',
        ]);

        $booking = Booking::findOrFail($validated['booking_id']);
        $gym = Gym::first();

        DB::transaction(function () use ($validated, $booking, $gym) {
            $receiptNo = 'REC-' . strtoupper(Str::random(8));

            Payment::create([
                'gym_id' => $gym->id,
                'booking_id' => $booking->id,
                'user_id' => $booking->user_id,
                'receipt_no' => $receiptNo,
                'amount' => $validated['amount'],
                'payment_method' => $validated['payment_method'],
                'payment_date' => Carbon::now(),
                'note' => $validated['note'] ?? 'Installment payment recorded at counter.',
                'recorded_by_user_id' => auth()->id() ?? 1,
            ]);

            $newPaid = $booking->paid_amount + $validated['amount'];
            $newBalance = max(0, $booking->total_amount - $newPaid);
            $paymentStatus = $newBalance <= 0 ? 'full' : 'partial';

            $booking->update([
                'paid_amount' => $newPaid,
                'balance_due' => $newBalance,
                'payment_status' => $paymentStatus,
            ]);
        });

        return redirect()->route('dashboard')->with('success', 'Payment logged and balance updated.');
    }

    /**
     * Handle refund action under Option A rules.
     */
    public function handleRefund(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'refund_id' => 'required|exists:refund_requests,id',
            'action' => 'required|in:approve,reject,process',
            'review_note' => 'nullable|string',
        ]);

        $refund = RefundRequest::findOrFail($validated['refund_id']);

        $status = match ($validated['action']) {
            'approve' => 'approved',
            'reject' => 'rejected',
            'process' => 'processed',
        };

        $refund->update([
            'status' => $status,
            'review_note' => $validated['review_note'] ?? $refund->review_note,
            'processed_at' => $status === 'processed' ? Carbon::now() : null,
        ]);

        return redirect()->route('dashboard')->with('success', "Refund case updated to {$status}.");
    }
}
