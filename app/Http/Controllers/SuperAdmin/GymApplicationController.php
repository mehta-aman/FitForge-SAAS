<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\GymApplication;
use App\Models\SaasPlan;
use App\Services\GymActivationService;
use App\Services\PlatformAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GymApplicationController extends Controller
{
    /**
     * Display the Gym Applications Review Queue.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', '');
        $paymentStatus = $request->query('payment_status', '');
        $search = trim($request->query('search', ''));

        $query = GymApplication::with(['saasPlan', 'verifiedBy', 'createdGym'])
            ->latest('id');

        if (!empty($status)) {
            $query->where('application_status', $status);
        }

        if (!empty($paymentStatus)) {
            $query->where('payment_status', $paymentStatus);
        }

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('gym_name', 'like', "%{$search}%")
                  ->orWhere('owner_name', 'like', "%{$search}%")
                  ->orWhere('owner_email', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%")
                  ->orWhere('transaction_reference', 'like', "%{$search}%");
            });
        }

        $applications = $query->paginate(20)->withQueryString()->through(fn ($app) => [
            'id' => $app->id,
            'uuid' => $app->uuid,
            'gym_name' => $app->gym_name,
            'slug' => $app->slug,
            'owner_name' => $app->owner_name,
            'owner_email' => $app->owner_email,
            'owner_phone' => $app->owner_phone,
            'city' => $app->city ?? 'Main',
            'state' => $app->state,
            'plan_name' => $app->saasPlan?->name ?? 'Pro Athletic Club',
            'plan_code' => $app->saasPlan?->code ?? 'pro',
            'billing_cycle' => $app->billing_cycle,
            'quoted_price' => (float) $app->quoted_price,
            'currency' => $app->currency,
            'application_status' => $app->application_status,
            'payment_status' => $app->payment_status,
            'payment_method' => $app->payment_method,
            'transaction_reference' => $app->transaction_reference,
            'has_proof' => !empty($app->proof_attachment_url),
            'proof_url' => $app->proof_attachment_url,
            'created_at' => $app->created_at ? $app->created_at->format('d M Y, h:i A') : 'N/A',
            'created_gym_id' => $app->created_gym_id,
        ]);

        $statusCounts = [
            'all' => GymApplication::count(),
            'pending' => GymApplication::whereIn('application_status', ['submitted', 'under_review', 'payment_verification'])->count(),
            'awaiting_payment' => GymApplication::where('application_status', 'awaiting_payment')->count(),
            'approved' => GymApplication::where('application_status', 'approved')->count(),
            'rejected' => GymApplication::where('application_status', 'rejected')->count(),
        ];

        $saasPlans = SaasPlan::where('status', 'active')->orderBy('sort_order')->get();

        return Inertia::render('super-admin/applications/index', [
            'applications' => $applications,
            'statusCounts' => $statusCounts,
            'saasPlans' => $saasPlans,
            'filters' => [
                'status' => $status,
                'payment_status' => $paymentStatus,
                'search' => $search,
            ],
        ]);
    }

    /**
     * Display detailed prospective gym application record.
     */
    public function show(GymApplication $application): Response
    {
        $application->load(['saasPlan', 'verifiedBy', 'createdGym']);
        $saasPlans = SaasPlan::where('status', 'active')->orderBy('sort_order')->get();

        return Inertia::render('super-admin/applications/show', [
            'application' => [
                'id' => $application->id,
                'uuid' => $application->uuid,
                'gym_name' => $application->gym_name,
                'slug' => $application->slug,
                'business_type' => $application->business_type,
                'owner_name' => $application->owner_name,
                'owner_email' => $application->owner_email,
                'owner_phone' => $application->owner_phone,
                'address' => $application->address,
                'city' => $application->city,
                'state' => $application->state,
                'country' => $application->country,
                'postal_code' => $application->postal_code,
                'plan_name' => $application->saasPlan?->name ?? 'Pro Athletic Club',
                'plan_code' => $application->saasPlan?->code ?? 'pro',
                'billing_cycle' => $application->billing_cycle,
                'quoted_price' => (float) $application->quoted_price,
                'currency' => $application->currency,
                'application_status' => $application->application_status,
                'payment_status' => $application->payment_status,
                'payment_method' => $application->payment_method,
                'transaction_reference' => $application->transaction_reference,
                'proof_attachment_url' => $application->proof_attachment_url,
                'admin_notes' => $application->admin_notes,
                'rejection_reason' => $application->rejection_reason,
                'verified_by_name' => $application->verifiedBy?->name,
                'created_gym_id' => $application->created_gym_id,
                'created_at' => $application->created_at ? $application->created_at->format('d M Y, h:i A') : 'N/A',
                'reviewed_at' => $application->reviewed_at ? $application->reviewed_at->format('d M Y, h:i A') : null,
            ],
            'saasPlans' => $saasPlans,
        ]);
    }

    /**
     * Confirm and verify offline manual bank transfer or UPI payment.
     */
    public function verifyPayment(Request $request, GymApplication $application): RedirectResponse
    {
        $user = $request->user();

        $application->update([
            'payment_status' => 'paid',
            'application_status' => 'payment_verification',
            'verified_by_user_id' => $user->id,
            'reviewed_at' => now(),
            'admin_notes' => ($application->admin_notes ? $application->admin_notes . "\n" : '') .
                "Payment verified by {$user->name} on " . now()->toIso8601String(),
        ]);

        PlatformAuditService::log(
            action: 'application.payment_verified',
            gymId: null,
            entity: $application,
            reason: "Super Admin verified payment for application #{$application->id} ({$application->gym_name})",
            request: $request
        );

        return back()->with('status', "Payment for application '{$application->gym_name}' verified.");
    }

    /**
     * Approve application and trigger the 13-step atomic activation workflow.
     */
    public function approve(Request $request, GymApplication $application, GymActivationService $activationService): RedirectResponse
    {
        $planCode = $request->input('plan_code');
        $result = $activationService->activateFromApplication($application, $request->user(), $planCode);

        return redirect()->route('super-admin.applications.index')
            ->with('status', $result['message']);
    }

    /**
     * Reject application with formal reason.
     */
    public function reject(Request $request, GymApplication $application): RedirectResponse
    {
        $validated = $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        $application->update([
            'application_status' => 'rejected',
            'rejection_reason' => $validated['reason'],
            'reviewed_at' => now(),
            'verified_by_user_id' => $request->user()->id,
        ]);

        PlatformAuditService::log(
            action: 'application.rejected',
            gymId: null,
            entity: $application,
            reason: "Application #{$application->id} rejected: {$validated['reason']}",
            request: $request
        );

        return back()->with('status', "Application '{$application->gym_name}' has been rejected.");
    }
}
