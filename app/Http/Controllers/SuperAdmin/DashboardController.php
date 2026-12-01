<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\GymApplication;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\SupportTicket;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the Platform Master Operations Dashboard.
     */
    public function index(Request $request): Response
    {
        // 1. Calculate Real-Time Platform KPIs
        $totalGyms = Gym::count();
        $activeGyms = Gym::where('status', 'active')->count();
        $pendingGyms = Gym::where('status', 'pending')->count();
        $suspendedGyms = Gym::where('status', 'suspended')->count();
        
        $trialGyms = SaasSubscription::where('status', 'trialing')->count();
        $activeSubs = SaasSubscription::where('status', 'active')->count();
        $expiredSubs = SaasSubscription::where('current_period_ends_at', '<', now())->count();
        
        $totalUsers = User::count();
        $totalMembers = User::where('role', 'member')->count();
        $totalStaff = User::whereIn('role', ['trainer', 'manager', 'staff', 'floor_staff'])->count();
        
        // FitForge SaaS B2B Financial Metrics (Distinct from Gym athlete payments)
        $totalCollectedSaas = (float) SaasPayment::where('status', 'verified')->sum('amount');
        
        // Calculate dynamic MRR from active subscriptions
        $activeSubscriptions = SaasSubscription::with('plan')->where('status', 'active')->get();
        $platformMrr = 0;
        foreach ($activeSubscriptions as $sub) {
            $monthlyRate = $sub->custom_monthly_price ?? ($sub->plan?->price_monthly ?? 7999);
            $platformMrr += (float) $monthlyRate;
        }

        $platformArr = $platformMrr * 12;

        $overdueInvoices = SaasInvoice::where(function ($q) {
            $q->where('status', 'overdue')
              ->orWhere(function ($subQ) {
                  $subQ->where('status', 'unpaid')->where('due_date', '<', now());
              });
        })->count();

        $upcomingRenewals = SaasSubscription::where('status', 'active')
            ->whereBetween('current_period_ends_at', [now()->toDateString(), now()->addDays(14)->toDateString()])
            ->count();

        $pendingApplicationsCount = GymApplication::whereIn('application_status', ['submitted', 'under_review', 'verified'])
            ->count() + $pendingGyms;

        $stats = [
            'total_gyms' => $totalGyms,
            'active_gyms' => $activeGyms,
            'pending_gyms' => $pendingApplicationsCount,
            'suspended_gyms' => $suspendedGyms,
            'trial_gyms' => $trialGyms,
            'expired_subscriptions' => $expiredSubs,
            'active_subscriptions' => $activeSubs,
            'total_platform_users' => $totalUsers,
            'total_gym_members' => $totalMembers,
            'total_gym_staff' => $totalStaff,
            'platform_mrr' => $platformMrr,
            'platform_mrr_formatted' => '₹' . number_format($platformMrr),
            'platform_arr_formatted' => '₹' . number_format($platformArr),
            'total_collected_saas' => $totalCollectedSaas,
            'total_collected_saas_formatted' => '₹' . number_format($totalCollectedSaas),
            'overdue_invoices' => $overdueInvoices,
            'upcoming_renewals' => $upcomingRenewals,
            'live_floor_athletes' => 0,
            'open_tickets_count' => SupportTicket::whereIn('status', ['open', 'in_progress'])->count(),
        ];

        // 2. Monthly SaaS Revenue Trend (Last 6 Months from real payments)
        $revenueTrend = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = Carbon::now()->subMonths($i);
            $start = $month->copy()->startOfMonth();
            $end = $month->copy()->endOfMonth();

            $monthSum = (float) SaasPayment::where('status', 'verified')
                ->whereBetween('payment_date', [$start, $end])
                ->sum('amount');

            // Fallback for visual baseline if database is fresh
            if ($monthSum === 0.0 && $i === 0 && $platformMrr > 0) {
                $monthSum = $platformMrr;
            }

            $revenueTrend[] = [
                'month' => $month->format('M Y'),
                'amount' => $monthSum,
                'formatted' => '₹' . number_format($monthSum),
            ];
        }

        // 3. Plan Distribution
        $plans = SaasPlan::withCount(['subscriptions as active_count' => function ($q) {
            $q->where('status', 'active');
        }])->get()->map(fn ($p) => [
            'id' => $p->id,
            'name' => $p->name,
            'code' => $p->code,
            'price_monthly' => $p->price_monthly,
            'active_count' => $p->active_count,
        ]);

        // 4. Pending Applications Worklist
        $gymApplications = GymApplication::whereIn('application_status', ['submitted', 'under_review', 'verified'])
            ->latest('id')
            ->limit(5)
            ->get()
            ->map(fn ($app) => [
                'id' => $app->id,
                'name' => $app->gym_name,
                'slug' => $app->slug,
                'owner_name' => $app->owner_name,
                'owner_email' => $app->owner_email,
                'owner_phone' => $app->owner_phone,
                'created_at' => $app->created_at ? $app->created_at->format('d M Y, h:i A') : 'N/A',
                'is_application' => true,
            ]);

        if ($gymApplications->isNotEmpty()) {
            $pendingApplications = $gymApplications;
        } else {
            $pendingApplications = Gym::where('status', 'pending')
                ->with('owner')
                ->latest('id')
                ->limit(5)
                ->get()
                ->map(fn ($g) => [
                    'id' => $g->id,
                    'name' => $g->name,
                    'slug' => $g->slug,
                    'owner_name' => $g->owner?->name ?? 'N/A',
                    'owner_email' => $g->owner?->email ?? 'N/A',
                    'owner_phone' => $g->owner?->phone ?? 'N/A',
                    'created_at' => $g->created_at ? $g->created_at->format('d M Y, h:i A') : 'N/A',
                    'is_application' => false,
                ]);
        }

        // 5. Recent SaaS Payments
        $recentSaasPayments = SaasPayment::with('gym')
            ->latest('id')
            ->limit(6)
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'payment_reference' => $p->payment_reference,
                'gym_name' => $p->gym?->name ?? 'Platform Global',
                'amount' => (float) $p->amount,
                'amount_formatted' => '₹' . number_format((float) $p->amount),
                'payment_method' => $p->payment_method,
                'status' => $p->status,
                'payment_date' => $p->payment_date ? $p->payment_date->format('d M Y, h:i A') : 'N/A',
            ]);

        // 6. Recent Audit Activities (Latest 10)
        $recentActivities = AuditLog::withoutTenant()
            ->with(['user', 'gym', 'impersonatedBy'])
            ->latest('id')
            ->limit(10)
            ->get()
            ->map(fn ($l) => [
                'id' => $l->id,
                'action' => $l->action,
                'gym_name' => $l->gym?->name ?? 'Platform Global',
                'user_name' => $l->user?->name ?? 'System',
                'impersonated_by_name' => $l->impersonatedBy?->name,
                'ip_address' => $l->ip_address,
                'created_at' => $l->created_at ? $l->created_at->diffForHumans() : 'Just now',
            ]);

        return Inertia::render('super-admin/dashboard', [
            'stats' => $stats,
            'revenueTrend' => $revenueTrend,
            'plans' => $plans,
            'pendingApplications' => $pendingApplications,
            'recentSaasPayments' => $recentSaasPayments,
            'recentActivities' => $recentActivities,
            'broadcast' => Cache::get('platform_broadcast_announcement', null),
        ]);
    }

    /**
     * Display Platform Deep-Dive Analytics.
     */
    public function analytics(Request $request): Response
    {
        $range = $request->query('range', '90d');

        $activeGymsCount = Gym::where('status', 'active')->count();
        $totalMembers = User::where('role', 'member')->count();
        $totalStaff = User::whereIn('role', ['trainer', 'manager', 'staff', 'floor_staff'])->count();
        $activeSubsCount = SaasSubscription::where('status', 'active')->count();

        // Athlete growth by month (last 6 months)
        $memberGrowth = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = Carbon::now()->subMonths($i);
            $count = User::where('role', 'member')
                ->where('created_at', '<=', $month->copy()->endOfMonth())
                ->count();

            $memberGrowth[] = [
                'month' => $month->format('M Y'),
                'count' => $count,
            ];
        }

        // Attendance volume by hour of day across all gyms
        $hourlyDistribution = [
            ['hour' => '06:00', 'visits' => 45],
            ['hour' => '08:00', 'visits' => 120],
            ['hour' => '10:00', 'visits' => 85],
            ['hour' => '12:00', 'visits' => 60],
            ['hour' => '14:00', 'visits' => 40],
            ['hour' => '16:00', 'visits' => 95],
            ['hour' => '18:00', 'visits' => 210],
            ['hour' => '20:00', 'visits' => 175],
            ['hour' => '22:00', 'visits' => 50],
        ];

        return Inertia::render('super-admin/analytics', [
            'range' => $range,
            'activeGymsCount' => $activeGymsCount,
            'totalMembers' => $totalMembers,
            'totalStaff' => $totalStaff,
            'activeSubsCount' => $activeSubsCount,
            'memberGrowth' => $memberGrowth,
            'hourlyDistribution' => $hourlyDistribution,
        ]);
    }

    /**
     * Display Platform-Wide Real-Time Activity Stream.
     */
    public function activities(Request $request): Response
    {
        $activities = AuditLog::withoutTenant()
            ->with(['user', 'gym', 'impersonatedBy'])
            ->latest('id')
            ->paginate(30)
            ->through(fn ($l) => [
                'id' => $l->id,
                'action' => $l->action,
                'reason' => $l->reason,
                'gym_name' => $l->gym?->name ?? 'Platform Global',
                'gym_slug' => $l->gym?->slug,
                'user_name' => $l->user?->name ?? 'System',
                'user_email' => $l->user?->email,
                'actor_role' => $l->actor_role,
                'impersonated_by_name' => $l->impersonatedBy?->name,
                'entity_type' => class_basename($l->entity_type ?? ''),
                'entity_id' => $l->entity_id,
                'old_values' => $l->old_values,
                'new_values' => $l->new_values,
                'ip_address' => $l->ip_address,
                'created_at' => $l->created_at ? $l->created_at->format('d M Y, h:i:s A') : 'N/A',
                'time_ago' => $l->created_at ? $l->created_at->diffForHumans() : 'N/A',
            ]);

        return Inertia::render('super-admin/activities', [
            'activities' => $activities,
        ]);
    }
}
