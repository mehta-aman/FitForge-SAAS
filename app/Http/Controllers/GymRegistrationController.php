<?php

namespace App\Http\Controllers;

use App\Models\Gym;
use App\Models\User;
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
            'owner_email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::default()],
            'owner_phone' => ['nullable', 'string', 'max:30'],

            // Step 3: Policies & Branding
            'brand_color' => ['nullable', 'string', 'max:20'],
            'min_initial_payment_type' => ['nullable', 'in:percentage,fixed'],
            'min_initial_payment_val' => ['nullable', 'numeric', 'min:0'],
        ]);

        $slug = strtolower(trim($validated['slug']));
        $currencySymbol = $validated['currency_symbol'] ?? '₹';
        $brandColor = $validated['brand_color'] ?? '#6366f1';
        $paymentType = $validated['min_initial_payment_type'] ?? 'percentage';
        $paymentVal = (float) ($validated['min_initial_payment_val'] ?? 50.0);

        DB::transaction(function () use ($validated, $slug, $currencySymbol, $brandColor, $paymentType, $paymentVal, &$owner, &$gym) {
            // 1. Create the Gym Owner User
            $owner = User::create([
                'name' => $validated['owner_name'],
                'email' => strtolower(trim($validated['owner_email'])),
                'password' => Hash::make($validated['password']),
                'role' => 'owner',
                'phone' => $validated['owner_phone'] ?? null,
                'status' => 'active',
                'approval_status' => 'pending',
            ]);

            // 2. Create the Gym Tenant in Pending Approval status
            $qrToken = 'GYM-QR-' . strtoupper(Str::slug($slug)) . '-' . strtoupper(Str::random(6));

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
                'settings' => [
                    'currency_symbol' => $currencySymbol,
                    'initial_payment_policy' => [
                        'type' => $paymentType,
                        'value' => $paymentVal,
                    ],
                    'kiosk_auto_checkout_hours' => 2,
                    'qr_refresh_seconds' => 30,
                ],
            ]);

            // 3. Associate Owner with Gym
            $owner->update(['gym_id' => $gym->id]);

            DB::table('gym_user')->insert([
                'gym_id' => $gym->id,
                'user_id' => $owner->id,
                'role' => 'owner',
                'status' => 'pending',
                'joined_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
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
                'status' => $gym->status,
            ] : null,
        ]);
    }
}
