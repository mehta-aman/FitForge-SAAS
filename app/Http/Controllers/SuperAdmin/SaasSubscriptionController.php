<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Gym;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Services\PlatformAuditService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SaasSubscriptionController extends Controller
{
    /**
     * Display SaaS Management Dashboard.
     */
    public function dashboard(): Response
    {
        $subscriptions = SaasSubscription::with(['gym', 'plan'])->get();

        $activeCount = $subscriptions->where('status', 'active')->count();
        $trialingCount = $subscriptions->where('status', 'trialing')->count();
        $pastDueCount = $subscriptions->where('status', 'past_due')->count();

        $totalMrr = 0;
        foreach ($subscriptions->where('status', 'active') as $sub) {
            $monthlyRate = $sub->custom_monthly_price ?? ($sub->plan?->price_monthly ?? 7999);
            $totalMrr += (float) $monthlyRate;
        }

        $upcomingExpirations = SaasSubscription::with(['gym', 'plan'])
            ->where('current_period_ends_at', '<=', now()->addDays(14)->toDateString())
            ->where('status', 'active')
            ->get();

        $plans = SaasPlan::withCount(['subscriptions as active_count' => function ($q) {
            $q->where('status', 'active');
        }])->get();

        return Inertia::render('super-admin/saas/dashboard', [
            'metrics' => [
                'active_count' => $activeCount,
                'trialing_count' => $trialingCount,
                'past_due_count' => $pastDueCount,
                'total_mrr' => $totalMrr,
                'total_mrr_formatted' => '₹' . number_format($totalMrr),
                'total_arr_formatted' => '₹' . number_format($totalMrr * 12),
            ],
            'upcomingExpirations' => $upcomingExpirations,
            'plans' => $plans,
        ]);
    }

    /**
     * Master directory of all gym SaaS subscriptions.
     */
    public function index(Request $request): Response
    {
        $search = $request->query('search', '');
        $status = $request->query('status', '');

        $query = SaasSubscription::with(['gym.owner', 'plan', 'assignedBy'])->latest('id');

        if (!empty($search)) {
            $query->whereHas('gym', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if (!empty($status)) {
            $query->where('status', $status);
        }

        $subscriptions = $query->paginate(20)->withQueryString()->through(fn ($s) => [
            'id' => $s->id,
            'subscription_code' => $s->subscription_code,
            'gym_id' => $s->gym_id,
            'gym_name' => $s->gym?->name ?? 'Unknown',
            'gym_slug' => $s->gym?->slug,
            'owner_name' => $s->gym?->owner?->name ?? 'N/A',
            'plan_name' => $s->plan?->name ?? 'N/A',
            'plan_code' => $s->plan?->code,
            'billing_interval' => $s->billing_interval,
            'status' => $s->status,
            'current_period_starts_at' => $s->current_period_starts_at->format('d M Y'),
            'current_period_ends_at' => $s->current_period_ends_at->format('d M Y'),
            'is_expiring_soon' => $s->current_period_ends_at->diffInDays(now()) <= 7,
            'custom_monthly_price' => $s->custom_monthly_price,
            'effective_price' => (float) ($s->custom_monthly_price ?? ($s->plan?->price_monthly ?? 0)),
        ]);

        $saasPlans = SaasPlan::where('status', 'active')->get(['id', 'name', 'code', 'price_monthly']);

        return Inertia::render('super-admin/saas/subscriptions', [
            'subscriptions' => $subscriptions,
            'saasPlans' => $saasPlans,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Assign or Upgrade a Gym's SaaS Subscription Plan.
     */
    public function assign(Request $request, Gym $gym): RedirectResponse
    {
        $validated = $request->validate([
            'plan_id' => 'required|exists:saas_plans,id',
            'billing_interval' => 'required|in:monthly,quarterly,yearly',
            'status' => 'required|in:active,trialing,past_due,paused,suspended',
            'custom_monthly_price' => 'nullable|numeric|min:0',
            'extend_months' => 'nullable|integer|min:1|max:36',
        ]);

        $canonicalStatus = \App\Modules\SaasBilling\Services\SaasSubscriptionLifecycleService::normalizeState($validated['status']);
        $extendMonths = (int) ($validated['extend_months'] ?? 1);
        $plan = SaasPlan::findOrFail($validated['plan_id']);

        $subscription = SaasSubscription::updateOrCreate(
            ['gym_id' => $gym->id],
            [
                'saas_plan_id' => $plan->id,
                'subscription_code' => $gym->saasSubscription?->subscription_code ?? ('SUB-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(6))),
                'billing_interval' => $validated['billing_interval'],
                'status' => $canonicalStatus,
                'starts_at' => $gym->saasSubscription?->starts_at ?? now()->toDateString(),
                'current_period_starts_at' => now()->toDateString(),
                'current_period_ends_at' => now()->addMonths($extendMonths)->toDateString(),
                'custom_monthly_price' => $validated['custom_monthly_price'] ?? null,
                'assigned_by_user_id' => $request->user()->id,
            ]
        );

        PlatformAuditService::log(
            action: 'saas_subscription.updated',
            gymId: $gym->id,
            entity: $subscription,
            newValues: $validated,
            reason: "SaaS plan updated to {$plan->name} for {$gym->name}",
            request: $request
        );

        return back()->with('status', "SaaS Subscription for {$gym->name} updated to {$plan->name}.");
    }

    /**
     * Extend a gym's trial period.
     */
    public function extendTrial(Request $request, Gym $gym): RedirectResponse
    {
        $validated = $request->validate([
            'days' => 'required|integer|min:1|max:90',
        ]);

        $subscription = $gym->saasSubscription;
        if (!$subscription) {
            return back()->withErrors(['message' => 'No subscription found for this facility.']);
        }

        $newEndDate = Carbon::parse($subscription->current_period_ends_at)->addDays($validated['days'])->toDateString();
        $subscription->update([
            'status' => 'trialing',
            'trial_ends_at' => $newEndDate,
            'current_period_ends_at' => $newEndDate,
        ]);

        PlatformAuditService::log(
            action: 'saas_subscription.trial_extended',
            gymId: $gym->id,
            entity: $subscription,
            newValues: ['new_period_end' => $newEndDate, 'days_added' => $validated['days']],
            reason: "Trial extended by {$validated['days']} days",
            request: $request
        );

        return back()->with('status', "Trial period for {$gym->name} extended by {$validated['days']} days.");
    }
}
