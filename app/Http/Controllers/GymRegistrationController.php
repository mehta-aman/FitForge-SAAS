<?php

namespace App\Http\Controllers;

use App\Models\Gym;
use App\Models\GymApplication;
use App\Models\SaasPlan;
use App\Models\User;
use App\Services\PlatformAuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class GymRegistrationController extends Controller
{
    /**
     * Render the multi-step gym registration wizard.
     */
    public function create(): Response
    {
        return Inertia::render('auth/register-gym');
    }

    /**
     * Process new gym onboarding application.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            // Step 1: Gym Information
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['required', 'string', 'max:50', 'alpha_dash', 'unique:gyms,slug'],
            'currency_symbol' => ['required', 'string', 'max:10'],
            'gym_phone' => ['nullable', 'string', 'max:30'],
            'gym_email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],

            // Step 2: Owner Account
            'owner_name' => ['required', 'string', 'max:150'],
            'owner_email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'confirmed', Password::default()],
            'owner_phone' => ['nullable', 'string', 'max:30'],
            'owner_birthdate' => ['nullable', 'date', 'before:today'],
            'owner_gender' => ['nullable', 'string', 'in:male,female,other'],

            // Step 3: Personal Branding
            'brand_color' => ['nullable', 'string', 'max:20'],
            'secondary_color' => ['nullable', 'string', 'max:20'],
            'logo' => ['nullable', 'file', 'mimes:jpeg,jpg,png,webp,svg', 'max:2048'],
            'min_initial_payment_type' => ['nullable', 'in:percentage,fixed'],
            'min_initial_payment_val' => ['nullable', 'numeric', 'min:0'],
        ]);

        $slug = strtolower(trim($validated['slug']));
        $currencySymbol = $validated['currency_symbol'] ?? '₹';
        $brandColor = ! empty($validated['brand_color']) ? trim((string) $validated['brand_color']) : '#F01824';
        $secondaryColor = ! empty($validated['secondary_color']) ? trim((string) $validated['secondary_color']) : null;
        $paymentType = $validated['min_initial_payment_type'] ?? 'percentage';
        $paymentVal = (float) ($validated['min_initial_payment_val'] ?? 50.0);
        $normalizedOwnerEmail = strtolower(trim((string) $validated['owner_email']));

        // GAP-01: Multi-Facility Global Identity Check for Gym Owner
        $existingUser = User::where('email', $normalizedOwnerEmail)->first();

        if ($existingUser) {
            // Gap B: Existing global identity enrollment requires authentication as that account
            // An unauthenticated person must never be able to associate an existing account with another gym.
            // Safe generic message avoids disclosing account existence.
            if (! auth()->check() || auth()->user()->id !== $existingUser->id) {
                return back()->withErrors([
                    'owner_email' => 'Unable to complete registration with the provided details. Please check your information or sign in if you already have an account.',
                ])->withInput($request->except(['password', 'password_confirmation']));
            }

            // GAP-07: Account-status guard
            if (($existingUser->status ?? 'active') !== 'active' || ($existingUser->approval_status ?? 'approved') === 'rejected') {
                return back()->withErrors([
                    'owner_email' => 'This account is not eligible to register new facilities.',
                ])->withInput($request->except(['password', 'password_confirmation']));
            }
        }

        $owner = null;
        $gym = null;

        DB::transaction(function () use ($request, $validated, $slug, $currencySymbol, $brandColor, $secondaryColor, $paymentType, $paymentVal, $normalizedOwnerEmail, $existingUser, &$owner, &$gym) {
            if ($existingUser) {
                $owner = $existingUser;
                $updates = array_filter([
                    'birthdate' => empty($owner->birthdate) ? ($validated['owner_birthdate'] ?? null) : null,
                    'gender' => empty($owner->gender) ? ($validated['owner_gender'] ?? null) : null,
                ], static fn ($v) => $v !== null);
                if (! empty($updates)) {
                    $owner->update($updates);
                }
            } else {
                // 1. Create the Gym Owner User
                $owner = User::create([
                    'name' => $validated['owner_name'],
                    'email' => $normalizedOwnerEmail,
                    'password' => Hash::make($validated['password']),
                    'role' => 'owner',
                    'phone' => $validated['owner_phone'] ?? null,
                    'birthdate' => $validated['owner_birthdate'] ?? null,
                    'gender' => $validated['owner_gender'] ?? null,
                    'status' => 'active',
                    'approval_status' => 'pending',
                ]);
            }

            // 2. Create the Gym Tenant in Pending Approval status
            $qrToken = 'GYM-QR-'.strtoupper(Str::slug($slug)).'-'.strtoupper(Str::random(6));

            $settings = [
                'currency_symbol' => $currencySymbol,
                'initial_payment_policy' => [
                    'type' => $paymentType,
                    'value' => $paymentVal,
                ],
                'kiosk_auto_checkout_hours' => 2,
                'qr_refresh_seconds' => 30,
            ];

            if ($secondaryColor) {
                $settings['brand_palette'] = [
                    'primary' => $brandColor,
                    'secondary' => $secondaryColor,
                ];
            }

            $gym = Gym::create([
                'name' => $validated['name'],
                'slug' => $slug,
                'owner_id' => $owner->id,
                'brand_color' => $brandColor,
                'currency_symbol' => $currencySymbol,
                'min_initial_payment_type' => $paymentType,
                'min_initial_payment_val' => $paymentVal,
                'address' => $validated['address'] ?? null,
                'phone' => $validated['gym_phone'] ?? null,
                'email' => $validated['gym_email'] ?? $owner->email,
                'status' => 'pending',
                'qr_token' => $qrToken,
                'settings' => $settings,
            ]);

            if ($request->hasFile('logo')) {
                $logoFile = $request->file('logo');
                $extension = $logoFile->getClientOriginalExtension() ?: 'png';
                $cleanExt = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $extension)) ?: 'png';
                $filename = 'logo_'.Str::random(24).".{$cleanExt}";
                $logoPath = $logoFile->storeAs("gyms/{$gym->id}/branding", $filename, 'public');
                $gym->update([
                    'logo_url' => '/storage/'.ltrim($logoPath, '/'),
                ]);
            }

            // 3. Associate Owner with Gym (only set gym_id if currently null)
            if ($owner->gym_id === null) {
                $owner->update(['gym_id' => $gym->id]);
            }

            DB::table('gym_user')->insert([
                'gym_id' => $gym->id,
                'user_id' => $owner->id,
                'role' => 'owner',
                'status' => 'pending',
                'joined_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // 4. Create formal GymApplication record for Super Admin review queue
            $defaultPlan = SaasPlan::where('code', 'pro')->first() ?? SaasPlan::first();
            GymApplication::create([
                'gym_name' => $validated['name'],
                'slug' => $slug,
                'business_type' => 'fitness_club',
                'owner_name' => $validated['owner_name'],
                'owner_email' => $normalizedOwnerEmail,
                'owner_phone' => $validated['owner_phone'] ?? null,
                'address' => $validated['address'] ?? null,
                'saas_plan_id' => $defaultPlan?->id,
                'billing_cycle' => 'monthly',
                'quoted_price' => $defaultPlan?->price_monthly ?? 7999.00,
                'currency' => $currencySymbol === '₹' ? 'INR' : 'USD',
                'application_status' => 'submitted',
                'payment_status' => 'verification_required',
                'payment_method' => $request->input('payment_method', 'bank_transfer'),
                'transaction_reference' => $request->input('payment_reference') ?? $request->input('transaction_reference') ?? null,
                'created_gym_id' => $gym->id,
                'created_owner_id' => $owner->id,
            ]);

            PlatformAuditService::log(
                action: 'gym.registered',
                gymId: $gym->id,
                entity: $gym,
                newValues: [
                    'owner_id' => $owner->id,
                    'is_existing_user' => (bool) $existingUser,
                    'slug' => $slug,
                ],
                reason: 'Gym application submitted via registration wizard'
            );
        });

        return redirect()->route('register-gym.success', ['slug' => $slug])
            ->with('status', 'Your gym registration application has been received and is pending Super Admin review.');
    }

    /**
     * Show registration confirmation screen.
     */
    public function success(Request $request): Response
    {
        $slug = $request->query('slug');
        $gym = Gym::where('slug', $slug)->first();

        return Inertia::render('auth/register-gym-success', [
            'gym' => $gym ? [
                'name' => $gym->name,
                'slug' => $gym->slug,
                'currency_symbol' => $gym->currency_symbol,
                'brand_color' => $gym->brand_color,
                'logo_url' => $gym->logo_url,
                'status' => $gym->status,
            ] : null,
        ]);
    }

    /**
     * Check subdomain slug availability in real time.
     */
    public function checkSlug(Request $request): JsonResponse
    {
        $raw = $request->query('slug', '');
        $slug = strtolower(trim($raw));

        if (empty($slug)) {
            return response()->json([
                'available' => false,
                'slug' => '',
                'message' => 'Please enter a subdomain slug.',
            ]);
        }

        if (! preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug)) {
            return response()->json([
                'available' => false,
                'slug' => $slug,
                'message' => 'Slug may only contain lowercase letters, numbers, and hyphens.',
            ]);
        }

        if (strlen($slug) < 3 || strlen($slug) > 50) {
            return response()->json([
                'available' => false,
                'slug' => $slug,
                'message' => 'Slug must be between 3 and 50 characters.',
            ]);
        }

        $reserved = [
            'www', 'app', 'admin', 'super-admin', 'api', 'platform', 'localhost',
            'fitforge', 'mail', 'test', 'staging', 'portal', 'dashboard', 'auth',
            'login', 'register', 'kiosk', 'receipt', 'settings',
        ];

        if (in_array($slug, $reserved, true)) {
            return response()->json([
                'available' => false,
                'slug' => $slug,
                'message' => "The subdomain '{$slug}' is a reserved platform keyword.",
            ]);
        }

        $exists = Gym::where('slug', $slug)->exists();

        if ($exists) {
            return response()->json([
                'available' => false,
                'slug' => $slug,
                'message' => "The subdomain '{$slug}.fitforge.app' is already registered.",
            ]);
        }

        return response()->json([
            'available' => true,
            'slug' => $slug,
            'url' => "https://{$slug}.fitforge.app",
            'message' => "The subdomain '{$slug}.fitforge.app' is available!",
        ]);
    }
}
