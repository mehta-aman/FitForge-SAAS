<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Gym;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasSubscription;
use App\Services\PlatformAuditService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SaasBillingController extends Controller
{
    /**
     * Display the SaaS Financial Operations Dashboard.
     */
    public function dashboard(): Response
    {
        $todayStart = Carbon::today();
        $monthStart = Carbon::now()->startOfMonth();
        $yearStart = Carbon::now()->startOfYear();

        $totalRevenue = (float) SaasPayment::where('status', 'verified')->sum('amount');
        $todayCollection = (float) SaasPayment::where('status', 'verified')->where('payment_date', '>=', $todayStart)->sum('amount');
        $monthCollection = (float) SaasPayment::where('status', 'verified')->where('payment_date', '>=', $monthStart)->sum('amount');
        $yearCollection = (float) SaasPayment::where('status', 'verified')->where('payment_date', '>=', $yearStart)->sum('amount');

        $pendingInvoices = SaasInvoice::where('status', 'unpaid')->count();
        $outstandingDues = (float) SaasInvoice::where('status', 'unpaid')->sum('total_amount');
        $overduePayments = SaasInvoice::where('status', 'overdue')
            ->orWhere(function ($q) {
                $q->where('status', 'unpaid')->where('due_date', '<', now());
            })->count();

        $recentPayments = SaasPayment::with(['gym', 'recordedBy'])
            ->latest('id')
            ->limit(10)
            ->get();

        return Inertia::render('super-admin/finance/dashboard', [
            'metrics' => [
                'total_revenue' => $totalRevenue,
                'total_revenue_formatted' => '₹' . number_format($totalRevenue),
                'today_collection' => $todayCollection,
                'today_collection_formatted' => '₹' . number_format($todayCollection),
                'month_collection' => $monthCollection,
                'month_collection_formatted' => '₹' . number_format($monthCollection),
                'year_collection' => $yearCollection,
                'year_collection_formatted' => '₹' . number_format($yearCollection),
                'pending_invoices' => $pendingInvoices,
                'outstanding_dues' => $outstandingDues,
                'outstanding_dues_formatted' => '₹' . number_format($outstandingDues),
                'overdue_payments' => $overduePayments,
            ],
            'recentPayments' => $recentPayments,
        ]);
    }

    /**
     * Display Master Directory of All SaaS Payments.
     */
    public function payments(Request $request): Response
    {
        $search = $request->query('search', '');
        $status = $request->query('status', '');
        $method = $request->query('method', '');

        $query = SaasPayment::with(['gym', 'recordedBy', 'invoice'])->latest('id');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('payment_reference', 'like', "%{$search}%")
                  ->orWhere('transaction_id', 'like', "%{$search}%")
                  ->orWhereHas('gym', function ($gymQ) use ($search) {
                      $gymQ->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if (!empty($status)) {
            $query->where('status', $status);
        }

        if (!empty($method)) {
            $query->where('payment_method', $method);
        }

        $payments = $query->paginate(20)->withQueryString()->through(fn ($p) => [
            'id' => $p->id,
            'payment_reference' => $p->payment_reference,
            'gym_id' => $p->gym_id,
            'gym_name' => $p->gym?->name ?? 'Platform Global',
            'amount' => (float) $p->amount,
            'amount_formatted' => '₹' . number_format((float) $p->amount),
            'payment_method' => $p->payment_method,
            'transaction_id' => $p->transaction_id ?? 'N/A',
            'status' => $p->status,
            'payment_date' => $p->payment_date ? $p->payment_date->format('d M Y, h:i A') : 'N/A',
            'recorded_by' => $p->recordedBy?->name ?? 'System',
            'notes' => $p->notes,
        ]);

        $gyms = Gym::where('status', 'active')->get(['id', 'name', 'slug']);

        return Inertia::render('super-admin/finance/payments', [
            'payments' => $payments,
            'gyms' => $gyms,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'method' => $method,
            ],
        ]);
    }

    /**
     * Record a manual FitForge SaaS payment from a gym tenant.
     */
    public function recordPayment(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'gym_id' => 'required|exists:gyms,id',
            'amount' => 'required|numeric|min:1',
            'payment_method' => 'required|string|in:Bank Transfer,Stripe,Razorpay,Cash,Cheque,UPI',
            'transaction_id' => 'nullable|string|max:150',
            'billing_period' => 'nullable|string|max:80',
            'extend_months' => 'required|integer|min:1|max:36',
            'notes' => 'nullable|string|max:500',
        ]);

        $gym = Gym::findOrFail($validated['gym_id']);

        DB::transaction(function () use ($gym, $validated, $request) {
            $user = $request->user();
            $paymentRef = 'PAY-FF-' . date('Ymd') . '-' . strtoupper(Str::random(6));

            // 1. Create SaaS Payment Record
            $payment = SaasPayment::create([
                'payment_reference' => $paymentRef,
                'gym_id' => $gym->id,
                'amount' => $validated['amount'],
                'payment_method' => $validated['payment_method'],
                'transaction_id' => $validated['transaction_id'] ?? ('REF-' . rand(100000, 999999)),
                'payment_date' => now(),
                'status' => 'verified',
                'recorded_by_user_id' => $user->id,
                'verified_by_user_id' => $user->id,
                'notes' => $validated['notes'] ?? null,
            ]);

            // 2. Extend SaaS Subscription
            $sub = $gym->saasSubscription;
            if ($sub) {
                $currentEnd = Carbon::parse($sub->current_period_ends_at);
                if ($currentEnd->isPast()) {
                    $currentEnd = now();
                }
                $newEnd = $currentEnd->addMonths((int) $validated['extend_months'])->toDateString();

                $sub->update([
                    'status' => 'active',
                    'current_period_ends_at' => $newEnd,
                ]);
            }

            // 3. Audit Log
            PlatformAuditService::log(
                action: 'saas_billing.payment_recorded',
                gymId: $gym->id,
                entity: $payment,
                newValues: ['amount' => $validated['amount'], 'reference' => $paymentRef],
                reason: "Recorded SaaS payment of ₹{$validated['amount']} for {$gym->name}",
                request: $request
            );
        });

        return back()->with('status', "SaaS payment of ₹{$validated['amount']} recorded for {$gym->name}.");
    }

    /**
     * Display all B2B SaaS Invoices.
     */
    public function invoices(Request $request): Response
    {
        $search = $request->query('search', '');
        $status = $request->query('status', '');

        $query = SaasInvoice::with('gym')->latest('id');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('invoice_number', 'like', "%{$search}%")
                  ->orWhereHas('gym', function ($gymQ) use ($search) {
                      $gymQ->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if (!empty($status)) {
            $query->where('status', $status);
        }

        $invoices = $query->paginate(20)->withQueryString()->through(fn ($inv) => [
            'id' => $inv->id,
            'invoice_number' => $inv->invoice_number,
            'gym_id' => $inv->gym_id,
            'gym_name' => $inv->gym?->name ?? 'Unknown',
            'billing_period' => $inv->billing_period_start->format('d M Y') . ' - ' . $inv->billing_period_end->format('d M Y'),
            'total_amount' => (float) $inv->total_amount,
            'total_formatted' => '₹' . number_format((float) $inv->total_amount),
            'paid_amount' => (float) $inv->paid_amount,
            'due_date' => $inv->due_date->format('d M Y'),
            'is_overdue' => $inv->due_date->isPast() && $inv->status !== 'paid',
            'status' => $inv->status,
        ]);

        return Inertia::render('super-admin/finance/invoices', [
            'invoices' => $invoices,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Display Overdue Invoices & Delinquent Accounts.
     */
    public function overdue(): Response
    {
        $overdueInvoices = SaasInvoice::with(['gym.owner', 'subscription.plan'])
            ->where(function ($q) {
                $q->where('status', 'overdue')
                  ->orWhere(function ($subQ) {
                      $subQ->where('status', 'unpaid')->where('due_date', '<', now());
                  });
            })
            ->latest('due_date')
            ->get()
            ->map(fn ($inv) => [
                'id' => $inv->id,
                'invoice_number' => $inv->invoice_number,
                'gym_id' => $inv->gym_id,
                'gym_name' => $inv->gym?->name ?? 'Unknown',
                'owner_name' => $inv->gym?->owner?->name ?? 'N/A',
                'owner_email' => $inv->gym?->owner?->email ?? 'N/A',
                'owner_phone' => $inv->gym?->owner?->phone ?? 'N/A',
                'total_amount' => (float) $inv->total_amount,
                'total_formatted' => '₹' . number_format((float) $inv->total_amount),
                'due_date' => $inv->due_date->format('d M Y'),
                'days_overdue' => now()->diffInDays($inv->due_date),
            ]);

        return Inertia::render('super-admin/finance/overdue', [
            'overdueInvoices' => $overdueInvoices,
        ]);
    }

    /**
     * Display Refund Management.
     */
    public function refunds(): Response
    {
        return Inertia::render('super-admin/finance/refunds', [
            'refunds' => [],
        ]);
    }

    /**
     * Display Revenue Reports & Analytics.
     */
    public function reports(): Response
    {
        $totalCollected = (float) SaasPayment::where('status', 'verified')->sum('amount');
        $paymentMethods = SaasPayment::select('payment_method', DB::raw('SUM(amount) as total_amount'))
            ->where('status', 'verified')
            ->groupBy('payment_method')
            ->get();

        return Inertia::render('super-admin/finance/reports', [
            'totalCollected' => $totalCollected,
            'totalCollectedFormatted' => '₹' . number_format($totalCollected),
            'paymentMethods' => $paymentMethods,
        ]);
    }
}
