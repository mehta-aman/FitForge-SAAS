<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\Package;
use App\Models\Payment;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Modules\Member\Contracts\MemberServiceInterface;
use App\Modules\Member\Exceptions\UnauthorizedMemberAccessException;
use App\Modules\Membership\Services\MembershipLifecycleService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GymMemberController extends Controller
{
    public function __construct(
        protected MemberServiceInterface $memberService,
        protected MembershipLifecycleService $lifecycleService,
        protected DashboardController $dashboardController
    ) {}

    /**
     * Resolve the active gym for the request via DashboardController.
     */
    protected function resolveActiveGym(?Request $request = null): Gym
    {
        return $this->dashboardController->resolveActiveGym($request);
    }

    /**
     * List members with search, status filtering, trainer filtering and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        $filters = $request->only(['search', 'status', 'trainer_id', 'per_page']);
        $paginated = $this->memberService->getGymMembers($gym, $filters);

        $items = collect($paginated->items())->map(function ($u) use ($gym) {
            $profile = $u->memberProfile;
            $assignment = $u->memberAssignment;
            $activeBooking = $u->bookings->where('status', 'active')->first() ?? $u->bookings->first();
            $pivot = $u->gyms->first(fn ($g) => (int) $g->id === (int) $gym->id)?->pivot;

            return [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone,
                'code' => $profile?->member_code ?? ('FF-' . str_pad((string) $u->id, 5, '0', STR_PAD_LEFT)),
                'plan' => $activeBooking?->package?->package_name ?? 'No active pass',
                'status' => $activeBooking?->status ?? ($pivot?->status ?? $u->status ?? 'active'),
                'membership_status' => $pivot?->status ?? $u->status ?? 'active',
                'expiry_date' => $activeBooking?->end_date ? Carbon::parse($activeBooking->end_date)->format('M d, Y') : 'N/A',
                'assigned_trainer' => $assignment?->trainer ? [
                    'id' => $assignment->trainer->id,
                    'name' => $assignment->trainer->name,
                ] : null,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $items,
            'pagination' => [
                'current_page' => $paginated->currentPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
                'last_page' => $paginated->lastPage(),
            ],
        ]);
    }

    /**
     * Retrieve full telemetry, profile, attendance, and fitness summary for a member.
     */
    public function show(Request $request, User $user): JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        try {
            $details = $this->memberService->getMemberDetails($user, $gym, $currentUser);
            return response()->json([
                'success' => true,
                'data' => $details,
            ]);
        } catch (UnauthorizedMemberAccessException $e) {
            abort(403, $e->getMessage());
        }
    }

    /**
     * Register a new member with profile, gym_user affiliation and optional package enrollment.
     */
    public function store(Request $request): RedirectResponse|JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:255',
            'phone' => 'nullable|string|max:30',
            'password' => 'nullable|string|min:6',
            'package_id' => 'nullable|exists:packages,id',
            'paid_amount' => 'nullable|numeric|min:0',
            'payment_method' => 'nullable|string|in:Cash,Card,UPI,Bank Transfer,Online',
            'gender' => 'nullable|string|in:male,female,other',
            'date_of_birth' => 'nullable|date',
            'height' => 'nullable|string|max:20',
            'weight' => 'nullable|string|max:20',
            'target_weight' => 'nullable|numeric|min:20|max:500',
            'activity_level' => 'nullable|string|max:100',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'address' => 'nullable|string|max:255',
            'emergency_name' => 'nullable|string|max:150',
            'emergency_phone' => 'nullable|string|max:30',
            'medical_notes' => 'nullable|string|max:1000',
            'fitness_goals' => 'nullable|string|max:1000',
            'trainer_id' => 'nullable|exists:users,id',
        ]);

        $userData = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => !empty($validated['password']) ? $validated['password'] : 'welcome@123',
        ];

        $profileData = [
            'gender' => $validated['gender'] ?? 'male',
            'date_of_birth' => $validated['date_of_birth'] ?? null,
            'height' => $validated['height'] ?? '175 cm',
            'weight' => $validated['weight'] ?? '75 kg',
            'target_weight' => $validated['target_weight'] ?? null,
            'activity_level' => $validated['activity_level'] ?? null,
            'city' => $validated['city'] ?? null,
            'state' => $validated['state'] ?? null,
            'address' => $validated['address'] ?? null,
            'emergency_contact_name' => $validated['emergency_name'] ?? null,
            'emergency_contact_phone' => $validated['emergency_phone'] ?? null,
            'medical_conditions' => $validated['medical_notes'] ?? null,
            'fitness_goals' => $validated['fitness_goals'] ?? null,
        ];

        $package = null;
        $totalAmount = 0.0;
        $paidAmount = 0.0;
        $paymentMethod = 'Cash';
        $threshold = null;

        try {
            // Pre-validate package ownership and Rule C payment threshold BEFORE user creation
            if (!empty($validated['package_id'])) {
                $package = Package::where('gym_id', $gym->id)->find($validated['package_id']);
                if (!$package) {
                    abort(404, 'Package not found in this facility.');
                }

                $totalAmount = (float) $package->price;
                $paidAmount = isset($validated['paid_amount']) ? round((float) $validated['paid_amount'], 2) : $totalAmount;
                $paymentMethod = $validated['payment_method'] ?? 'Cash';

                // Evaluate Rule C initial payment policy
                $threshold = $this->lifecycleService->evaluatePaymentThreshold($package, $paidAmount, $gym);

                if (!$threshold['eligible'] && $paidAmount < $threshold['required_initial']) {
                    throw ValidationException::withMessages([
                        'paid_amount' => [$threshold['message']],
                    ]);
                }
            }

            $registration = $this->memberService->registerMember($gym, $userData, $profileData, $currentUser);
            $member = $registration['user'];

            // Optional: Trainer Assignment
            if (!empty($validated['trainer_id'])) {
                $trainer = User::find((int) $validated['trainer_id']);
                if ($trainer) {
                    rescue(fn () => $this->memberService->assignTrainer($currentUser, $trainer, $member, $gym));
                }
            }

            // Optional: Initial Package Enrollment with Rule C Deposit Evaluation
            if ($package) {
                $balanceDue = max(0.0, round($totalAmount - $paidAmount, 2));
                $paymentStatus = ($balanceDue <= 0.0) ? 'full' : ($paidAmount > 0.0 ? 'partial' : 'unpaid');
                $status = ($threshold && $threshold['eligible']) ? 'active' : 'pending';

                $booking = Booking::create([
                    'gym_id' => $gym->id,
                    'user_id' => $member->id,
                    'package_id' => $package->id,
                    'booking_number' => 'BK-' . strtoupper(Str::random(8)),
                    'status' => $status,
                    'start_date' => Carbon::now()->toDateString(),
                    'expire_date' => Carbon::now()->addDays($package->duration_days)->toDateString(),
                    'total_amount' => $totalAmount,
                    'paid_amount' => $paidAmount,
                    'balance_due' => $balanceDue,
                    'payment_status' => $paymentStatus,
                ]);

                if ($paidAmount > 0.0) {
                    Payment::create([
                        'gym_id' => $gym->id,
                        'booking_id' => $booking->id,
                        'user_id' => $member->id,
                        'receipt_no' => 'REC-' . strtoupper(Str::random(8)),
                        'amount' => $paidAmount,
                        'payment_method' => $paymentMethod,
                        'payment_date' => Carbon::now(),
                        'note' => "Initial enrollment deposit for {$package->package_name}.",
                        'recorded_by_user_id' => $currentUser->id,
                    ]);
                }
            }

            $message = $registration['is_existing_identity']
                ? "Existing verified athlete '{$member->name}' enrolled into this facility successfully!"
                : "New member '{$member->name}' registered successfully!";

            if ($request->wantsJson() && !$request->header('X-Inertia')) {
                return response()->json([
                    'success' => true,
                    'message' => $message,
                    'data' => $registration,
                ], 201);
            }

            if ($request->header('X-Inertia')) {
                return redirect()->back()->with('success', $message);
            }

            return redirect('/dashboard')->with('success', $message);
        } catch (ValidationException $e) {
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'errors' => $e->errors()], 422);
            }
            return redirect()->back()->withErrors($e->errors())->with('error', $e->getMessage());
        } catch (UnauthorizedMemberAccessException $e) {
            abort(403, $e->getMessage());
        }
    }

    /**
     * Update an existing member's personal information and profile.
     */
    public function update(Request $request, User $user): RedirectResponse|JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        if (!$this->memberService->canAccessMember($currentUser, $user, $gym)) {
            abort(403, 'Unauthorized to edit member profiles.');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'phone' => 'nullable|string|max:30',
            'gender' => 'nullable|string|in:male,female,other',
            'date_of_birth' => 'nullable|date',
            'height' => 'nullable|string|max:20',
            'weight' => 'nullable|string|max:20',
            'emergency_name' => 'nullable|string|max:150',
            'emergency_phone' => 'nullable|string|max:30',
            'medical_notes' => 'nullable|string|max:1000',
            'fitness_goals' => 'nullable|string|max:1000',
            'status' => 'nullable|in:approved,active,inactive,suspended,rejected,pending',
        ]);

        $user->update([
            'name' => $validated['name'],
            'phone' => $validated['phone'] ?? $user->phone,
        ]);

        $this->memberService->updateMemberProfile($user, $gym, [
            'gender' => $validated['gender'] ?? 'male',
            'date_of_birth' => $validated['date_of_birth'] ?? null,
            'height' => $validated['height'] ?? '175 cm',
            'weight' => $validated['weight'] ?? '75 kg',
            'emergency_contact_name' => $validated['emergency_name'] ?? null,
            'emergency_contact_phone' => $validated['emergency_phone'] ?? null,
            'medical_conditions' => $validated['medical_notes'] ?? null,
            'fitness_goals' => $validated['fitness_goals'] ?? null,
        ]);

        if (!empty($validated['status'])) {
            $this->memberService->updateMemberStatus($user, $gym, $validated['status'], $currentUser);
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => "Member profile for '{$user->name}' updated successfully.",
            ]);
        }

        return redirect()->back()->with('success', "Member profile for '{$user->name}' updated successfully.");
    }

    /**
     * Approve a pending member application.
     */
    public function approve(Request $request, User $user): RedirectResponse|JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        $validated = $request->validate([
            'package_id' => 'nullable|integer|exists:packages,id',
            'start_date' => 'nullable|date',
            'payment_status' => 'nullable|in:full,partial,unpaid',
            'notes' => 'nullable|string|max:500',
        ]);

        try {
            $this->memberService->approveMember(
                $user,
                $gym,
                $currentUser,
                $validated['package_id'] ?? null,
                $validated['start_date'] ?? null,
                $validated['payment_status'] ?? 'unpaid',
                $validated['notes'] ?? null
            );

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => "Member '{$user->name}' approved and membership plan assigned successfully.",
                ]);
            }

            return redirect()->back()->with('success', "Member '{$user->name}' approved and membership plan assigned successfully.");
        } catch (UnauthorizedMemberAccessException $e) {
            abort(403, $e->getMessage());
        }
    }

    /**
     * Reject a pending member application.
     */
    public function reject(Request $request, User $user): RedirectResponse|JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);
        $reason = $request->input('reason');

        try {
            $this->memberService->rejectMember($user, $gym, $currentUser, $reason);

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => "Member '{$user->name}' application rejected.",
                ]);
            }

            return redirect()->back()->with('success', "Member '{$user->name}' application rejected.");
        } catch (UnauthorizedMemberAccessException $e) {
            abort(403, $e->getMessage());
        }
    }

    /**
     * Update member lifecycle status (active, inactive, suspended).
     */
    public function updateStatus(Request $request, User $user): RedirectResponse|JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        $validated = $request->validate([
            'status' => 'required|in:approved,active,inactive,suspended,rejected,pending',
            'reason' => 'nullable|string|max:255',
        ]);

        try {
            $this->memberService->updateMemberStatus($user, $gym, $validated['status'], $currentUser, $validated['reason'] ?? null);

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => "Member status updated to '{$validated['status']}'.",
                    'data' => [
                        'status' => $validated['status'],
                    ],
                ]);
            }

            return redirect()->back()->with('success', "Member status updated to '{$validated['status']}'.");
        } catch (UnauthorizedMemberAccessException $e) {
            abort(403, $e->getMessage());
        }
    }

    /**
     * Deactivate a member from this facility without deleting global identity or historical data.
     */
    public function destroy(Request $request, User $user): RedirectResponse|JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        if (!$this->memberService->canAccessMember($currentUser, $user, $gym)) {
            abort(403, 'Unauthorized: Cross-tenant member modification strictly prohibited.');
        }

        try {
            $this->memberService->updateMemberStatus($user, $gym, 'inactive', $currentUser, 'Deactivated by facility administration');

            // Expire active bookings for this user at this gym
            Booking::where('gym_id', $gym->id)
                ->where('user_id', $user->id)
                ->where('status', 'active')
                ->update(['status' => 'expired']);

            // Update user status to inactive if this facility is their primary gym
            if ((int) $user->gym_id === (int) $gym->id) {
                $user->update(['status' => 'inactive']);
            }

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => "Member '{$user->name}' deactivated successfully.",
                ]);
            }

            return redirect()->back()->with('success', "Member '{$user->name}' deactivated successfully.");
        } catch (UnauthorizedMemberAccessException $e) {
            abort(403, $e->getMessage());
        }
    }

    /**
     * Assign or reassign a facility trainer to a member.
     */
    public function assignTrainer(Request $request, User $user): RedirectResponse|JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        $validated = $request->validate([
            'trainer_id' => 'required|exists:users,id',
        ]);

        $trainer = User::findOrFail((int) $validated['trainer_id']);

        try {
            $assignment = $this->memberService->assignTrainer($currentUser, $trainer, $user, $gym);

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => "Trainer '{$trainer->name}' assigned to '{$user->name}'.",
                    'data' => $assignment,
                ]);
            }

            return redirect()->back()->with('success', "Trainer '{$trainer->name}' assigned to '{$user->name}'.");
        } catch (ValidationException $e) {
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'errors' => $e->errors()], 422);
            }
            return redirect()->back()->withErrors($e->errors())->with('error', $e->getMessage());
        } catch (UnauthorizedMemberAccessException $e) {
            abort(403, $e->getMessage());
        }
    }

    /**
     * Remove the assigned trainer from a member.
     */
    public function removeTrainer(Request $request, User $user): RedirectResponse|JsonResponse
    {
        $currentUser = $request->user();
        if (!$currentUser) {
            abort(401);
        }

        $gym = $this->resolveActiveGym($request);

        try {
            $this->memberService->removeTrainer($currentUser, $user, $gym);

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => "Trainer assignment removed for '{$user->name}'.",
                ]);
            }

            return redirect()->back()->with('success', "Trainer assignment removed for '{$user->name}'.");
        } catch (UnauthorizedMemberAccessException $e) {
            abort(403, $e->getMessage());
        }
    }
}
