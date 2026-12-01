<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\User;
use App\Services\PlatformAuditService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MemberGymController extends Controller
{
    /**
     * Get directory of all active gyms with membership packages and applicant status.
     */
    public function directory(Request $request): JsonResponse
    {
        $user = $request->user();
        $gyms = Gym::where('status', 'active')
            ->orderBy('name', 'asc')
            ->get();

        $userGymPivots = [];
        if ($user) {
            $userGymPivots = DB::table('gym_user')
                ->where('user_id', $user->id)
                ->get()
                ->keyBy('gym_id');
        }

        $directory = $gyms->map(function (Gym $gym) use ($userGymPivots) {
            $packages = Package::withoutTenant()
                ->where('gym_id', $gym->id)
                ->where('status', 'active')
                ->orderBy('price', 'asc')
                ->get()
                ->map(fn ($p) => [
                    'id' => $p->id,
                    'name' => $p->package_name,
                    'package_type' => $p->package_type,
                    'duration_days' => $p->duration_days,
                    'price' => (float) $p->price,
                    'price_formatted' => ($gym->currency_symbol ?? '₹') . number_format((float) $p->price, 2),
                    'description' => $p->description,
                ]);

            $pivot = $userGymPivots[$gym->id] ?? null;

            return [
                'id' => $gym->id,
                'name' => $gym->name,
                'slug' => $gym->slug,
                'city' => $gym->city ?? 'Central Hub',
                'state' => $gym->state ?? 'Metropolitan',
                'address' => $gym->address ?? 'Main Athletic Facility',
                'phone' => $gym->phone ?? '+91 11 4455 6677',
                'email' => $gym->email ?? "contact@{$gym->slug}.fitforge.com",
                'brand_color' => $gym->brand_color ?? '#F01824',
                'logo_url' => $gym->logo_url,
                'description' => $gym->description ?? 'Premier athletic training facility featuring professional strength, cardio, and conditioning equipment.',
                'currency_symbol' => $gym->currency_symbol ?? '₹',
                'opening_time' => $gym->opening_time ?? '05:30:00',
                'closing_time' => $gym->closing_time ?? '22:30:00',
                'packages_count' => $packages->count(),
                'starting_price' => $packages->min('price') ?? 0,
                'starting_price_formatted' => ($gym->currency_symbol ?? '₹') . number_format($packages->min('price') ?? 0, 2),
                'packages' => $packages,
                'my_request_status' => $pivot ? $pivot->status : null,
                'membership_status' => $pivot ? $pivot->status : null,
                'requested_package_id' => $pivot ? $pivot->package_id : null,
                'amenities' => [
                    'Cardio & Functional Training',
                    'Olympic Free Weights & Barbells',
                    'Contactless QR Kiosk Entry',
                    'Steam Rooms & Private Lockers',
                    'Certified Strength Coaches',
                ],
            ];
        });

        return response()->json([
            'success' => true,
            'gyms' => $directory,
        ]);
    }

    /**
     * Submit a request to join a registered gym facility.
     */
    public function requestJoin(Request $request, Gym $gym): JsonResponse|RedirectResponse
    {
        $user = $request->user();
        if (!$user) {
            abort(401);
        }

        if ($gym->status !== 'active') {
            $msg = 'This gym facility is currently not accepting new membership requests.';
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }
            return redirect()->back()->with('error', $msg);
        }

        $validated = $request->validate([
            'package_id' => 'nullable|integer|exists:packages,id',
            'notes' => 'nullable|string|max:500',
            'preferred_start_date' => 'nullable|date',
        ]);

        // Check if user already holds an approved membership at this gym
        $existing = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existing && $existing->status === 'approved') {
            $msg = "You are already a registered and approved member of {$gym->name}.";
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }
            return redirect()->back()->with('info', $msg);
        }

        if ($existing && $existing->status === 'pending') {
            $msg = "You already have a pending membership application at {$gym->name}.";
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }
            return redirect()->back()->with('info', $msg);
        }

        // Insert or update pending gym_user membership record
        DB::table('gym_user')->updateOrInsert(
            [
                'gym_id' => $gym->id,
                'user_id' => $user->id,
            ],
            [
                'role' => 'member',
                'status' => 'pending',
                'package_id' => $validated['package_id'] ?? null,
                'notes' => $validated['notes'] ?? null,
                'joined_at' => now(),
                'updated_at' => now(),
            ]
        );

        // Update default facility context if unset
        if (empty($user->gym_id)) {
            $user->update(['gym_id' => $gym->id]);
        }

        // Ensure a baseline member profile exists
        $profile = MemberProfile::withoutTenant()
            ->where('user_id', $user->id)
            ->first();

        if (!$profile) {
            MemberProfile::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'member_code' => MemberProfile::generateUniqueMemberCode($gym->id),
                'qr_checkin_token' => 'QR-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(10)),
                'emergency_contact_phone' => $user->phone,
                'fitness_goals' => $validated['notes'] ?? 'Strength, conditioning, and physique optimization',
                'gender' => $user->gender,
                'date_of_birth' => $user->birthdate,
            ]);
        }

        PlatformAuditService::log(
            action: 'member.join_requested',
            gymId: $gym->id,
            entity: $user,
            reason: "User {$user->name} ({$user->email}) submitted a membership request to join {$gym->name}",
            request: $request
        );

        $successMsg = "Your request to join {$gym->name} has been submitted! Management will review your request, assign your training plan, and activate your pass.";

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $successMsg,
                'gym_id' => $gym->id,
                'status' => 'pending',
            ]);
        }

        return redirect()->back()->with('success', $successMsg);
    }

    /**
     * Cancel / withdraw a pending membership request.
     */
    public function cancelRequest(Request $request, Gym $gym): JsonResponse|RedirectResponse
    {
        $user = $request->user();
        if (!$user) {
            abort(401);
        }

        $existing = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->first();

        if (!$existing) {
            $msg = 'No pending membership request found for this facility.';
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => $msg], 404);
            }
            return redirect()->back()->with('error', $msg);
        }

        DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->delete();

        PlatformAuditService::log(
            action: 'member.request_cancelled',
            gymId: $gym->id,
            entity: $user,
            reason: "User {$user->name} cancelled their pending membership request for {$gym->name}",
            request: $request
        );

        $successMsg = "Your membership request for {$gym->name} has been withdrawn.";

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $successMsg,
                'gym_id' => $gym->id,
            ]);
        }

        return redirect()->back()->with('success', $successMsg);
    }

    /**
     * Get aggregate data for the member's My Gym view.
     */
    public function myGymData(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            abort(401);
        }

        $payload = $this->buildMyGymPayload($user);

        return response()->json(array_merge([
            'success' => true,
            'data' => $payload,
        ], $payload));
    }

    /**
     * Helper to build complete My Gym data payload for a member.
     */
    public function buildMyGymPayload(User $user): array
    {
        // 1. Look for approved gym membership
        $approvedPivot = DB::table('gym_user')
            ->join('gyms', 'gyms.id', '=', 'gym_user.gym_id')
            ->where('gym_user.user_id', $user->id)
            ->where('gym_user.status', 'approved')
            ->select('gyms.*', 'gym_user.joined_at', 'gym_user.package_id as pivot_package_id')
            ->first();

        $approvedGym = null;
        $activeMembership = null;
        $gymPackages = [];

        if ($approvedPivot) {
            $approvedGym = [
                'id' => $approvedPivot->id,
                'name' => $approvedPivot->name,
                'slug' => $approvedPivot->slug,
                'logo_url' => $approvedPivot->logo_url,
                'secondary_logo_url' => $approvedPivot->secondary_logo_url ?? null,
                'favicon_url' => $approvedPivot->favicon_url ?? null,
                'brand_color' => $approvedPivot->brand_color ?? '#F01824',
                'address' => $approvedPivot->address ?? 'Main Athletic Facility',
                'city' => $approvedPivot->city ?? 'Central Hub',
                'state' => $approvedPivot->state ?? 'Metropolitan',
                'phone' => $approvedPivot->phone ?? '+91 11 4455 6677',
                'email' => $approvedPivot->email ?? "contact@{$approvedPivot->slug}.fitforge.com",
                'description' => $approvedPivot->description ?? 'Premier athletic training facility featuring professional strength, cardio, and conditioning equipment.',
                'opening_time' => $approvedPivot->opening_time ?? '05:30:00',
                'closing_time' => $approvedPivot->closing_time ?? '22:30:00',
                'operating_days' => $approvedPivot->operating_days ?? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                'currency_symbol' => $approvedPivot->currency_symbol ?? '₹',
                'joined_at' => $approvedPivot->joined_at ? Carbon::parse($approvedPivot->joined_at)->format('M d, Y') : null,
                'amenities' => [
                    'Cardio & Functional Training Zone',
                    'Olympic Free Weights & Barbells',
                    'Contactless QR Kiosk Station',
                    'Locker Rooms, Steam & Private Showers',
                    'Certified Strength Coaches',
                ],
            ];

            // Packages offered by this gym
            $gymPackages = Package::withoutTenant()
                ->where('gym_id', $approvedPivot->id)
                ->where('status', 'active')
                ->orderBy('price', 'asc')
                ->get()
                ->map(fn ($p) => [
                    'id' => $p->id,
                    'name' => $p->package_name,
                    'package_type' => $p->package_type,
                    'duration_days' => $p->duration_days,
                    'price' => (float) $p->price,
                    'price_formatted' => ($approvedPivot->currency_symbol ?? '₹') . number_format((float) $p->price, 2),
                    'description' => $p->description,
                ]);

            // Latest active or pending booking for this user at this gym
            $booking = Booking::withoutTenant()
                ->where('gym_id', $approvedPivot->id)
                ->where('user_id', $user->id)
                ->with('package')
                ->latest()
                ->first();

            $profile = MemberProfile::withoutTenant()
                ->where('gym_id', $approvedPivot->id)
                ->where('user_id', $user->id)
                ->first()
                ?? MemberProfile::withoutTenant()->where('user_id', $user->id)->first();

            if ($booking) {
                $expireDate = $booking->expire_date ? Carbon::parse($booking->expire_date) : Carbon::today()->addDays(30);
                $daysRemaining = max(0, (int) Carbon::now()->startOfDay()->diffInDays($expireDate->endOfDay(), false));

                $activeMembership = [
                    'id' => $booking->id,
                    'booking_number' => $booking->booking_number,
                    'package_name' => $booking->package?->package_name ?? 'Gym Membership Pass',
                    'plan_name' => $booking->package?->package_name ?? 'Gym Membership Pass',
                    'package_type' => $booking->package?->package_type ?? 'Standard',
                    'duration_days' => $booking->package?->duration_days ?? 30,
                    'price' => (float) ($booking->package?->price ?? $booking->total_amount),
                    'price_formatted' => ($approvedPivot->currency_symbol ?? '₹') . number_format((float) ($booking->package?->price ?? $booking->total_amount), 2),
                    'start_date' => $booking->start_date ? Carbon::parse($booking->start_date)->format('M d, Y') : Carbon::today()->format('M d, Y'),
                    'expire_date' => $expireDate->format('M d, Y'),
                    'days_remaining' => $daysRemaining,
                    'days_left' => $daysRemaining,
                    'payment_status' => $booking->payment_status ?? 'unpaid',
                    'status' => $booking->status,
                    'member_code' => $profile?->member_code ?? ('FF-' . str_pad((string) $user->id, 5, '0', STR_PAD_LEFT)),
                    'qr_checkin_token' => $profile?->qr_checkin_token ?? 'QR-' . $user->id,
                ];
            }
        }

        // 2. Pending requests
        $pendingPivots = DB::table('gym_user')
            ->join('gyms', 'gyms.id', '=', 'gym_user.gym_id')
            ->leftJoin('packages', 'packages.id', '=', 'gym_user.package_id')
            ->where('gym_user.user_id', $user->id)
            ->where('gym_user.status', 'pending')
            ->select([
                'gyms.id as gym_id',
                'gyms.name as gym_name',
                'gyms.slug',
                'gyms.city',
                'gyms.state',
                'gyms.address',
                'gyms.phone',
                'gyms.email',
                'gyms.brand_color',
                'gyms.currency_symbol',
                'gym_user.joined_at',
                'gym_user.notes',
                'packages.id as package_id',
                'packages.package_name',
                'packages.price as package_price',
                'packages.duration_days',
            ])
            ->get();

        $pendingRequests = $pendingPivots->map(function ($req) {
            return [
                'gym_id' => $req->gym_id,
                'gym_name' => $req->gym_name,
                'slug' => $req->slug,
                'city' => $req->city ?? 'Central Hub',
                'state' => $req->state ?? '',
                'address' => $req->address ?? '',
                'phone' => $req->phone ?? '',
                'email' => $req->email ?? '',
                'brand_color' => $req->brand_color ?? '#F01824',
                'requested_at' => $req->joined_at ? Carbon::parse($req->joined_at)->format('M d, Y H:i') : null,
                'notes' => $req->notes,
                'package' => $req->package_id ? [
                    'id' => $req->package_id,
                    'name' => $req->package_name,
                    'price_formatted' => ($req->currency_symbol ?? '₹') . number_format((float) $req->package_price, 2),
                    'duration_days' => $req->duration_days,
                ] : null,
            ];
        })->toArray();

        // 3. All registered active gyms for exploration
        $allGyms = Gym::where('status', 'active')
            ->orderBy('name', 'asc')
            ->get()
            ->map(function (Gym $g) use ($approvedPivot, $pendingPivots) {
                $packages = Package::withoutTenant()
                    ->where('gym_id', $g->id)
                    ->where('status', 'active')
                    ->orderBy('price', 'asc')
                    ->get()
                    ->map(fn ($p) => [
                        'id' => $p->id,
                        'name' => $p->package_name,
                        'package_type' => $p->package_type,
                        'duration_days' => $p->duration_days,
                        'price' => (float) $p->price,
                        'price_formatted' => ($g->currency_symbol ?? '₹') . number_format((float) $p->price, 2),
                        'description' => $p->description,
                    ]);

                $isApproved = $approvedPivot && (int) $approvedPivot->id === (int) $g->id;
                $isPending = $pendingPivots->contains('gym_id', $g->id);

                return [
                    'id' => $g->id,
                    'name' => $g->name,
                    'slug' => $g->slug,
                    'city' => $g->city ?? 'Central Hub',
                    'state' => $g->state ?? '',
                    'address' => $g->address ?? 'Main Athletic Facility',
                    'phone' => $g->phone ?? '',
                    'email' => $g->email ?? '',
                    'brand_color' => $g->brand_color ?? '#F01824',
                    'logo_url' => $g->logo_url,
                    'secondary_logo_url' => $g->secondary_logo_url,
                    'favicon_url' => $g->favicon_url,
                    'description' => $g->description ?? 'Premier athletic training facility featuring professional strength, cardio, and conditioning equipment.',
                    'currency_symbol' => $g->currency_symbol ?? '₹',
                    'packages_count' => $packages->count(),
                    'starting_price' => $packages->min('price') ?? 0,
                    'starting_price_formatted' => ($g->currency_symbol ?? '₹') . number_format($packages->min('price') ?? 0, 2),
                    'packages' => $packages,
                    'membership_status' => $isApproved ? 'approved' : ($isPending ? 'pending' : null),
                    'amenities' => [
                        'Cardio & Functional Training',
                        'Olympic Free Weights',
                        'QR Kiosk Station',
                        'Locker Rooms & Steam',
                    ],
                ];
            })->toArray();

        return [
            'has_approved_gym' => (bool) $approvedGym,
            'approved_gym' => $approvedGym,
            'active_membership' => $activeMembership,
            'pending_requests' => $pendingRequests,
            'gym_packages' => $gymPackages,
            'all_gyms' => $allGyms,
        ];
    }
}
