<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Gym;
use App\Models\Payment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BillingController extends Controller
{
    /**
     * Show SaaS subscription and billing overview.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();
        $gym = $user->gym ?? ($user->ownedGyms()->first() ?? null);

        $currentPlan = $gym?->settings['plan'] ?? 'pro';

        $saasPlans = [
            [
                'id' => 'starter',
                'name' => 'Starter Club',
                'price_inr' => '₹3,999',
                'price_usd' => '$49',
                'period' => '/ month',
                'features' => [
                    'Up to 200 active gym members',
                    'Contactless QR reception kiosk station',
                    '430+ exercise catalog & routine builder',
                    'Standard payment logging & receipts',
                ],
            ],
            [
                'id' => 'pro',
                'name' => 'Pro Athletic Club',
                'price_inr' => '₹7,999',
                'price_usd' => '$99',
                'period' => '/ month',
                'features' => [
                    'Up to 750 active gym members',
                    'Dedicated cloud subdomain ({your-gym}.fitforge.com)',
                    'Granular Spatie RBAC & Option A Financial Shield',
                    'Rule A, B, C membership lifecycle automation',
                    'Mifflin-St Jeor BMR/TDEE biometric engine',
                ],
            ],
            [
                'id' => 'enterprise',
                'name' => 'Enterprise Network',
                'price_inr' => '₹14,999',
                'price_usd' => '$199',
                'period' => '/ month',
                'features' => [
                    'Unlimited active gym members & facilities',
                    'Custom apex domain SSL support (gym.yourbrand.com)',
                    'Multi-location centralized executive overview',
                    'Dedicated account manager & SLA guarantee',
                ],
            ],
        ];

        // Member bookings history if member
        $memberBookings = [];
        if ($user->isMember()) {
            $memberBookings = $user->bookings()
                ->with(['package', 'payments'])
                ->latest()
                ->get()
                ->map(fn ($b) => [
                    'id' => $b->id,
                    'booking_number' => $b->booking_number,
                    'package_name' => $b->package?->package_name ?? 'Gym Pass',
                    'status' => $b->status,
                    'start_date' => $b->start_date ? $b->start_date->format('d M Y') : 'N/A',
                    'expire_date' => $b->expire_date ? $b->expire_date->format('d M Y') : 'N/A',
                    'total_amount' => (float) $b->total_amount,
                    'paid_amount' => (float) $b->paid_amount,
                    'balance_due' => (float) $b->balance_due,
                    'payment_status' => $b->payment_status,
                ]);
        }

        return Inertia::render('settings/billing', [
            'isOwnerOrAdmin' => $user->isOwner() || $user->isSuperAdmin(),
            'gym' => $gym ? [
                'id' => $gym->id,
                'name' => $gym->name,
                'slug' => $gym->slug,
                'plan' => $currentPlan,
                'currency_symbol' => $gym->currency_symbol,
            ] : null,
            'currentPlan' => $currentPlan,
            'saasPlans' => $saasPlans,
            'memberBookings' => $memberBookings,
        ]);
    }

    /**
     * Upgrade or change facility SaaS tier (for gym owners).
     */
    public function updatePlan(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (!$user->isOwner() && !$user->isSuperAdmin()) {
            abort(403, 'Only gym owners can manage SaaS plan subscriptions.');
        }

        $validated = $request->validate([
            'plan' => 'required|string|in:starter,pro,enterprise',
        ]);

        $gym = $user->gym ?? $user->ownedGyms()->first();
        if (!$gym) {
            abort(404, 'No gym facility found associated with your account.');
        }

        $settings = is_array($gym->settings) ? $gym->settings : [];
        $settings['plan'] = $validated['plan'];
        $settings['plan_updated_at'] = now()->toIso8601String();

        $gym->update(['settings' => $settings]);

        return back()->with('status', "SaaS plan updated to '" . ucfirst($validated['plan']) . "'.");
    }
}
