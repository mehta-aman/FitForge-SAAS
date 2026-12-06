<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\EmployeeProfile;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\User;
use App\Services\AccessEligibilityService;
use App\Services\MemberOnboardingService;
use App\Services\PaymentLedgerService;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PublicGymPortalController extends Controller
{
    public function __construct(
        protected AccessEligibilityService $eligibilityService,
        protected PaymentLedgerService $ledgerService,
        protected TenantContext $tenantContext
    ) {}

    /**
     * Display the public branded gym portal for any prospective or existing athlete.
     */
    public function show(string $slug): Response
    {
        $gym = Gym::where('slug', $slug)->firstOrFail();

        // Bind tenant context for page session
        $this->tenantContext->setTenant($gym);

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
                'price_formatted' => ($gym->currency_symbol ?? '₹').number_format((float) $p->price, 2),
                'description' => $p->description,
                'min_initial_required' => $this->eligibilityService->calculateRequiredInitialPayment((float) $p->price, $gym),
            ]);

        $trainers = EmployeeProfile::withoutTenant()
            ->where('gym_id', $gym->id)
            ->with('user')
            ->get()
            ->map(fn ($emp) => [
                'id' => $emp->id,
                'name' => $emp->user?->name ?? 'Staff Coach',
                'job_title' => $emp->job_title,
                'specialization' => $emp->specialization,
                'bio' => $emp->bio,
                'hourly_rate' => (float) $emp->hourly_rate,
                'avatar_url' => $emp->user?->avatar_url,
            ]);

        $amenities = [
            'Olympic Weightlifting Platforms & Bumper Plates',
            'Full Cardiovascular Suite & Assault Conditioning',
            'Contactless Fast QR Kiosk Check-In Station',
            'Secure Lockers, Steam Room & Shower Suites',
            'In-App Biometric Tracking & Weight Logs',
            'Day-Specific Workout Routine Assignments',
        ];

        $facilityHours = [
            ['days' => 'Monday – Friday', 'hours' => '05:30 AM – 10:30 PM', 'peak' => '06:00 PM – 08:30 PM'],
            ['days' => 'Saturday', 'hours' => '06:00 AM – 09:30 PM', 'peak' => '08:00 AM – 11:00 AM'],
            ['days' => 'Sunday (Active Recovery)', 'hours' => '07:00 AM – 01:00 PM', 'peak' => '08:30 AM – 11:30 AM'],
        ];

        return Inertia::render('gym/portal', [
            'gym' => [
                'id' => $gym->id,
                'name' => $gym->name,
                'slug' => $gym->slug,
                'brand_color' => $gym->brand_color ?? '#6366f1',
                'currency_symbol' => $gym->currency_symbol ?? '₹',
                'logo_url' => $gym->logo_url,
                'secondary_logo_url' => $gym->secondary_logo_url,
                'favicon_url' => $gym->favicon_url,
                'address' => $gym->address ?? 'Main Athletic Facility',
                'phone' => $gym->phone ?? '+91 11 4455 6677',
                'email' => $gym->email ?? "hello@{$gym->slug}.fitforge.app",
                'status' => $gym->status,
                'min_initial_payment_type' => $gym->min_initial_payment_type,
                'min_initial_payment_val' => (float) $gym->min_initial_payment_val,
            ],
            'packages' => $packages,
            'trainers' => $trainers,
            'amenities' => $amenities,
            'facilityHours' => $facilityHours,
        ]);
    }

    /**
     * Process member self-registration and package enrollment from the public portal.
     */
    public function join(Request $request, string $slug)
    {
        $gym = Gym::where('slug', $slug)->firstOrFail();
        $this->tenantContext->setTenant($gym);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'confirmed', Password::default()],
            'package_id' => ['required', 'exists:packages,id'],
            'initial_deposit' => ['required', 'numeric', 'min:0'],
            'payment_method' => ['required', 'string', 'in:Cash,Card,UPI,Online'],
            ...MemberOnboardingService::validationRules(),
        ]);

        $normalizedEmail = strtolower(trim((string) $validated['email']));

        $package = Package::withoutTenant()->where('gym_id', $gym->id)->findOrFail($validated['package_id']);
        $totalAmount = (float) $package->price;
        $initialDeposit = round((float) $validated['initial_deposit'], 2);

        if ($initialDeposit > $totalAmount) {
            throw ValidationException::withMessages([
                'initial_deposit' => 'Initial deposit cannot exceed package price.',
            ]);
        }

        $requiredInitial = $this->eligibilityService->calculateRequiredInitialPayment($totalAmount, $gym);

        // Determine initial booking pass status based on Rule C policy
        $passStatus = ($initialDeposit >= $requiredInitial && $initialDeposit > 0) ? 'active' : 'pending';
        $paymentStatus = ($initialDeposit >= $totalAmount) ? 'full' : (($initialDeposit > 0) ? 'partial' : 'unpaid');
        $balanceDue = max(0.0, round($totalAmount - $initialDeposit, 2));

        // GAP-01: Multi-Facility Global Identity Check
        $existingUser = User::where('email', $normalizedEmail)->first();

        if ($existingUser) {
            // Check if user already holds a membership at this specific gym
            $existingMembership = DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $existingUser->id)
                ->first();

            if ($existingMembership) {
                $message = match ($existingMembership->status) {
                    'approved' => 'You are already registered at this facility.',
                    'suspended' => 'Your membership at this facility is currently suspended. Please contact reception.',
                    'pending' => 'Your membership registration at this facility is already pending review.',
                    'inactive' => 'Your membership at this facility is inactive. Please contact reception to reactivate.',
                    default => 'A membership record already exists for this facility.',
                };

                throw ValidationException::withMessages(['email' => $message]);
            }

            // Gap B: Existing global identity enrollment requires authentication as that account
            // An unauthenticated person must never be able to associate an existing account with another gym.
            // Generic message avoids disclosing whether an account exists to unauthenticated callers.
            if (! auth()->check() || auth()->user()->id !== $existingUser->id) {
                throw ValidationException::withMessages([
                    'email' => 'Unable to complete registration with the provided details. Please check your information or sign in if you already have an account.',
                ]);
            }

            // GAP-07: Account-status guard
            if (($existingUser->status ?? 'active') !== 'active' || ($existingUser->approval_status ?? 'approved') === 'rejected') {
                throw ValidationException::withMessages([
                    'email' => "Your account is currently {$existingUser->status}. Please contact platform support.",
                ]);
            }
        }

        $user = null;

        $onboarding = app(MemberOnboardingService::class);
        $normalizedBiometrics = $onboarding->normalizePayload($validated);

        DB::transaction(function () use ($validated, $normalizedEmail, $existingUser, $gym, $package, $totalAmount, $initialDeposit, $request, $onboarding, $normalizedBiometrics, &$user) {
            if ($existingUser) {
                $user = $existingUser;
                $userUpdates = array_filter([
                    'gym_id' => $user->gym_id === null ? $gym->id : null,
                    'phone' => empty($user->phone) ? ($normalizedBiometrics['phone'] ?? null) : null,
                    'gender' => empty($user->gender) ? ($normalizedBiometrics['gender'] ?? null) : null,
                    'birthdate' => empty($user->birthdate) ? ($normalizedBiometrics['date_of_birth'] ?? null) : null,
                    'onboarding_biometrics' => ! empty($normalizedBiometrics) ? $normalizedBiometrics : null,
                ], static fn ($v) => $v !== null);

                if (! empty($userUpdates)) {
                    $user->update($userUpdates);
                }
            } else {
                // 1. Create Global User
                $user = User::create([
                    'gym_id' => $gym->id,
                    'name' => $validated['name'],
                    'email' => $normalizedEmail,
                    'password' => Hash::make($validated['password']),
                    'role' => 'member',
                    'phone' => $normalizedBiometrics['phone'] ?? null,
                    'gender' => $normalizedBiometrics['gender'] ?? null,
                    'birthdate' => $normalizedBiometrics['date_of_birth'] ?? null,
                    'onboarding_biometrics' => ! empty($normalizedBiometrics) ? $normalizedBiometrics : null,
                    'status' => 'active',
                    'approval_status' => 'approved',
                ]);
            }

            // 2. Create Complete Member Profile & Initial Baseline Measurement Checkpoint
            $memberCode = MemberProfile::generateUniqueMemberCode($gym->id);
            $qrToken = 'QR-'.strtoupper($gym->slug).'-'.strtoupper(Str::random(10));

            $onboarding->hydrateProfileAndMeasurement(
                user: $user,
                gym: $gym,
                explicitInput: $normalizedBiometrics,
                recordedByUserId: $user->id,
                memberCode: $memberCode,
                qrToken: $qrToken,
            );

            // 3. Assign gym_user pivot
            DB::table('gym_user')->insert([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'role' => 'member',
                'status' => 'approved',
                'joined_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // 4. Assign Spatie member role for this gym team
            rescue(function () use ($user, $gym) {
                if (function_exists('setPermissionsTeamId')) {
                    setPermissionsTeamId($gym->id);
                }
                $user->assignRole('member');
            }, null, false);

            // 5. Create Initial Booking Pass
            $today = Carbon::today();
            $durationDays = $package->duration_days > 0 ? $package->duration_days : 30;
            $expireDate = (clone $today)->addDays($durationDays);

            $booking = Booking::withoutTenant()->create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'package_id' => $package->id,
                'booking_number' => 'BKG-'.strtoupper(Str::random(8)),
                'status' => 'pending',
                'start_date' => $today->format('Y-m-d'),
                'expire_date' => $expireDate->format('Y-m-d'),
                'total_amount' => $totalAmount,
                'paid_amount' => 0.00,
                'balance_due' => $totalAmount,
                'payment_status' => 'unpaid',
                'notes' => 'Self-enrolled via public gym portal.',
            ]);

            // 6. Record Initial Deposit Payment if paid > 0
            if ($initialDeposit > 0) {
                $this->ledgerService->recordPayment(
                    $booking,
                    [
                        'amount' => $initialDeposit,
                        'payment_method' => $validated['payment_method'],
                        'note' => 'Initial enrollment deposit via public portal.',
                    ],
                    $user
                );
            }

            // 7. Audit Log
            PlatformAuditService::log(
                action: 'member.enrolled_portal',
                gymId: $gym->id,
                entity: $booking,
                newValues: [
                    'user_id' => $user->id,
                    'is_existing_user' => (bool) $existingUser,
                    'package_id' => $package->id,
                    'initial_deposit' => $initialDeposit,
                ],
                reason: 'Member self-enrolled via public portal',
                request: $request
            );
        });

        // Automatically log in the member
        auth()->login($user);

        $statusMsg = $passStatus === 'active'
            ? "Welcome to {$gym->name}! Your active digital pass and QR code have been issued."
            : "Welcome to {$gym->name}! Your registration is complete. Please clear remaining dues of {$gym->currency_symbol}{$balanceDue} at reception to activate your pass.";

        return redirect()->route('dashboard')->with('status', $statusMsg);

        return redirect()->route('dashboard')->with('status', $statusMsg);
    }

    /**
     * Handle trial visit / gym access inquiry from the public portal.
     */
    public function requestAccess(Request $request, string $slug)
    {
        $gym = Gym::where('slug', $slug)->firstOrFail();
        $this->tenantContext->setTenant($gym);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'preferred_time' => ['nullable', 'string', 'max:50'],
            'fitness_goal' => ['nullable', 'string', 'max:255'],
        ]);

        return back()->with('status', "Thank you, {$validated['name']}! Your access pass inquiry has been sent to {$gym->name}. Our front desk will contact you shortly.");
    }

    /**
     * Process member self-registration via subdomain context.
     */
    public function joinSubdomain(Request $request)
    {
        $tenant = $this->tenantContext->getTenant();
        if (! $tenant) {
            abort(404, 'Gym tenant not found.');
        }

        return $this->join($request, $tenant->slug);
    }

    /**
     * Handle trial visit / gym access inquiry via subdomain context.
     */
    public function requestAccessSubdomain(Request $request)
    {
        $tenant = $this->tenantContext->getTenant();
        if (! $tenant) {
            abort(404, 'Gym tenant not found.');
        }

        return $this->requestAccess($request, $tenant->slug);
    }
}
