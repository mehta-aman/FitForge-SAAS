<?php

namespace App\Modules\SaasBilling\Services;

use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\User;
use App\Modules\SaasBilling\Contracts\SaasBillingServiceInterface;
use App\Modules\SaasBilling\Contracts\SaasSubscriptionLifecycleInterface;
use App\Modules\SaasBilling\Exceptions\SaasBillingException;
use App\Modules\SaasBilling\Policies\SaasBillingPolicy;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SaasBillingService implements SaasBillingServiceInterface
{
    public function __construct(
        protected SaasBillingPolicy $policy,
        protected SaasSubscriptionLifecycleInterface $lifecycleService
    ) {}

    /**
     * Retrieve all platform SaaS plans.
     */
    public function getPlans(bool $activeOnly = false): Collection
    {
        $query = SaasPlan::query()->orderBy('sort_order');
        if ($activeOnly) {
            $query->where('status', 'active');
        }

        return $query->get();
    }

    /**
     * Create a new platform SaaS plan tier (Super Admin only).
     */
    public function createPlan(array $data, ?User $actor = null): SaasPlan
    {
        $actor = $actor ?? auth()->user();
        if (!$this->policy->managePlans($actor)) {
            throw new SaasBillingException('Access Denied: Only Platform Super Administrators can create SaaS plans.', 403);
        }

        return DB::transaction(function () use ($data, $actor) {
            $plan = SaasPlan::create($data);

            AuditLog::create([
                'user_id' => $actor->id,
                'action' => 'saas_plan.created',
                'entity_type' => SaasPlan::class,
                'entity_id' => $plan->id,
                'new_values' => $data,
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return $plan;
        });
    }

    /**
     * Update an existing platform SaaS plan tier (Super Admin only).
     */
    public function updatePlan(SaasPlan $plan, array $data, ?User $actor = null): SaasPlan
    {
        $actor = $actor ?? auth()->user();
        if (!$this->policy->managePlans($actor)) {
            throw new SaasBillingException('Access Denied: Only Platform Super Administrators can modify SaaS plans.', 403);
        }

        return DB::transaction(function () use ($plan, $data, $actor) {
            $oldValues = $plan->toArray();
            $plan->update($data);

            AuditLog::create([
                'user_id' => $actor->id,
                'action' => 'saas_plan.updated',
                'entity_type' => SaasPlan::class,
                'entity_id' => $plan->id,
                'old_values' => $oldValues,
                'new_values' => $data,
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return $plan->fresh();
        });
    }

    /**
     * Retrieve a gym's active SaaS subscription (Owner of this gym or Super Admin).
     */
    public function getGymSubscription(Gym|int $gym, ?User $actor = null): ?SaasSubscription
    {
        $gymId = $gym instanceof Gym ? (int) $gym->id : (int) $gym;
        $this->authorizeGymAccess($actor, $gymId);

        return SaasSubscription::with('plan')
            ->where('gym_id', $gymId)
            ->latest('id')
            ->first();
    }

    /**
     * Retrieve a gym's SaaS invoices (Owner of this gym or Super Admin).
     */
    public function getGymInvoices(Gym|int $gym, ?User $actor = null): Collection
    {
        $gymId = $gym instanceof Gym ? (int) $gym->id : (int) $gym;
        $this->authorizeGymAccess($actor, $gymId);

        return SaasInvoice::where('gym_id', $gymId)
            ->latest('due_date')
            ->get();
    }

    /**
     * Retrieve a gym's SaaS payments (Owner of this gym or Super Admin).
     */
    public function getGymPayments(Gym|int $gym, ?User $actor = null): Collection
    {
        $gymId = $gym instanceof Gym ? (int) $gym->id : (int) $gym;
        $this->authorizeGymAccess($actor, $gymId);

        return SaasPayment::where('gym_id', $gymId)
            ->latest('payment_date')
            ->get();
    }

    /**
     * Assign or upgrade a gym's SaaS subscription (Super Admin only).
     */
    public function assignSubscription(Gym $gym, SaasPlan|int $plan, array $options, ?User $actor = null): SaasSubscription
    {
        $actor = $actor ?? auth()->user();
        if (!$this->policy->manageSubscriptions($actor)) {
            throw new SaasBillingException('Access Denied: Only Platform Super Administrators can assign SaaS subscriptions.', 403);
        }

        $planModel = $plan instanceof SaasPlan ? $plan : SaasPlan::findOrFail($plan);
        $extendMonths = max(1, (int) ($options['extend_months'] ?? 1));
        $interval = (string) ($options['billing_interval'] ?? 'monthly');
        $status = (string) ($options['status'] ?? 'active');

        return DB::transaction(function () use ($gym, $planModel, $extendMonths, $interval, $status, $options, $actor) {
            $existingSub = SaasSubscription::where('gym_id', $gym->id)->latest('id')->first();
            $subCode = $existingSub?->subscription_code ?? ('SUB-' . strtoupper(Str::slug($gym->slug ?? $gym->name)) . '-' . strtoupper(Str::random(6)));

            $subscription = SaasSubscription::updateOrCreate(
                ['gym_id' => $gym->id],
                [
                    'saas_plan_id' => $planModel->id,
                    'subscription_code' => $subCode,
                    'billing_interval' => $interval,
                    'status' => $status,
                    'starts_at' => $existingSub?->starts_at ?? now()->toDateString(),
                    'current_period_starts_at' => now()->toDateString(),
                    'current_period_ends_at' => now()->addMonths($extendMonths)->toDateString(),
                    'custom_monthly_price' => isset($options['custom_monthly_price']) ? (float) $options['custom_monthly_price'] : null,
                    'assigned_by_user_id' => $actor->id,
                    'notes' => $options['notes'] ?? null,
                ]
            );

            // Synchronize gym settings
            $settings = is_array($gym->settings) ? $gym->settings : [];
            $settings['plan'] = $planModel->code;
            $settings['subscription_status'] = $status;
            $gym->update(['settings' => $settings]);

            AuditLog::create([
                'gym_id' => $gym->id,
                'user_id' => $actor->id,
                'action' => 'saas_subscription.assigned',
                'entity_type' => SaasSubscription::class,
                'entity_id' => $subscription->id,
                'new_values' => [
                    'plan_id' => $planModel->id,
                    'plan_code' => $planModel->code,
                    'status' => $status,
                    'extend_months' => $extendMonths,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return $subscription;
        });
    }

    /**
     * Record a platform B2B SaaS payment from a gym customer (Super Admin only).
     */
    public function recordPlatformPayment(Gym $gym, array $paymentData, ?User $actor = null): SaasPayment
    {
        $actor = $actor ?? auth()->user();
        if (!$this->policy->manageBilling($actor)) {
            throw new SaasBillingException('Access Denied: Only Platform Super Administrators can record platform SaaS payments.', 403);
        }

        $amount = (float) ($paymentData['amount'] ?? 0);
        if ($amount <= 0) {
            throw new SaasBillingException('Payment amount must be greater than zero.', 422);
        }

        return DB::transaction(function () use ($gym, $paymentData, $amount, $actor) {
            $paymentRef = 'SAAS-PAY-' . strtoupper(Str::random(10));
            $invoiceId = $paymentData['saas_invoice_id'] ?? null;

            $payment = SaasPayment::create([
                'gym_id' => $gym->id,
                'saas_invoice_id' => $invoiceId,
                'payment_reference' => $paymentRef,
                'amount' => $amount,
                'payment_method' => $paymentData['payment_method'] ?? 'Bank Transfer',
                'transaction_id' => $paymentData['transaction_id'] ?? null,
                'payment_date' => $paymentData['payment_date'] ?? now(),
                'status' => $paymentData['status'] ?? 'verified',
                'proof_attachment_url' => $paymentData['proof_attachment_url'] ?? null,
                'recorded_by_user_id' => $actor->id,
                'verified_by_user_id' => $actor->id,
                'notes' => $paymentData['notes'] ?? 'Platform B2B SaaS payment recorded.',
            ]);

            // If attached to an invoice, update invoice paid amount and status
            if ($invoiceId) {
                $invoice = SaasInvoice::find($invoiceId);
                if ($invoice) {
                    $newPaid = round((float) $invoice->paid_amount + $amount, 2);
                    $newStatus = ($newPaid >= (float) $invoice->total_amount) ? 'paid' : 'partially_paid';
                    $invoice->update([
                        'paid_amount' => $newPaid,
                        'status' => $newStatus,
                    ]);
                }
            }

            AuditLog::create([
                'gym_id' => $gym->id,
                'user_id' => $actor->id,
                'action' => 'saas_payment.recorded',
                'entity_type' => SaasPayment::class,
                'entity_id' => $payment->id,
                'new_values' => [
                    'amount' => $amount,
                    'reference' => $paymentRef,
                    'gym_id' => $gym->id,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return $payment;
        });
    }

    /**
     * Generate a platform B2B SaaS invoice for a gym customer (Super Admin only).
     */
    public function generateInvoice(SaasSubscription $subscription, array $invoiceData, ?User $actor = null): SaasInvoice
    {
        $actor = $actor ?? auth()->user();
        if (!$this->policy->manageBilling($actor)) {
            throw new SaasBillingException('Access Denied: Only Platform Super Administrators can generate SaaS invoices.', 403);
        }

        return DB::transaction(function () use ($subscription, $invoiceData, $actor) {
            $invoiceNumber = 'SAAS-INV-' . strtoupper(Str::random(8));
            $subtotal = (float) ($invoiceData['subtotal'] ?? 0);
            $discount = (float) ($invoiceData['discount_amount'] ?? 0);
            $tax = (float) ($invoiceData['tax_amount'] ?? 0);
            $total = round($subtotal - $discount + $tax, 2);

            $invoice = SaasInvoice::create([
                'invoice_number' => $invoiceNumber,
                'gym_id' => $subscription->gym_id,
                'saas_subscription_id' => $subscription->id,
                'billing_period_start' => $invoiceData['billing_period_start'] ?? now()->toDateString(),
                'billing_period_end' => $invoiceData['billing_period_end'] ?? now()->addMonth()->toDateString(),
                'subtotal' => $subtotal,
                'discount_amount' => $discount,
                'tax_amount' => $tax,
                'total_amount' => $total,
                'paid_amount' => 0.00,
                'due_date' => $invoiceData['due_date'] ?? now()->addDays(14)->toDateString(),
                'status' => 'unpaid',
                'notes' => $invoiceData['notes'] ?? null,
            ]);

            AuditLog::create([
                'gym_id' => $subscription->gym_id,
                'user_id' => $actor->id,
                'action' => 'saas_invoice.generated',
                'entity_type' => SaasInvoice::class,
                'entity_id' => $invoice->id,
                'new_values' => [
                    'invoice_number' => $invoiceNumber,
                    'total_amount' => $total,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return $invoice;
        });
    }

    /**
     * Authorize gym billing access under Option A security policies.
     */
    public function authorizeGymAccess(?User $actor, Gym|int $gym, string $ability = 'view'): void
    {
        $gymId = $gym instanceof Gym ? (int) $gym->id : (int) $gym;

        if (!$actor) {
            throw new SaasBillingException('Unauthenticated: Access requires a verified login session.', 401);
        }

        if (!$this->policy->canAccessGymBilling($actor, $gymId)) {
            throw new SaasBillingException(
                "Access Denied: User #{$actor->id} with role '{$actor->role}' is not authorized to access SaaS billing for Gym #{$gymId}.",
                403
            );
        }
    }
}
