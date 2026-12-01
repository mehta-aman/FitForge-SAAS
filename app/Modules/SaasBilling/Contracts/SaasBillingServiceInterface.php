<?php

namespace App\Modules\SaasBilling\Contracts;

use App\Models\Gym;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

interface SaasBillingServiceInterface
{
    /**
     * Retrieve all platform SaaS plans.
     */
    public function getPlans(bool $activeOnly = false): Collection;

    /**
     * Create a new platform SaaS plan tier (Super Admin only).
     */
    public function createPlan(array $data, ?User $actor = null): SaasPlan;

    /**
     * Update an existing platform SaaS plan tier (Super Admin only).
     */
    public function updatePlan(SaasPlan $plan, array $data, ?User $actor = null): SaasPlan;

    /**
     * Retrieve a gym's active SaaS subscription (Owner of this gym or Super Admin).
     */
    public function getGymSubscription(Gym|int $gym, ?User $actor = null): ?SaasSubscription;

    /**
     * Retrieve a gym's SaaS invoices (Owner of this gym or Super Admin).
     */
    public function getGymInvoices(Gym|int $gym, ?User $actor = null): Collection;

    /**
     * Retrieve a gym's SaaS payments (Owner of this gym or Super Admin).
     */
    public function getGymPayments(Gym|int $gym, ?User $actor = null): Collection;

    /**
     * Assign or upgrade a gym's SaaS subscription (Super Admin only).
     */
    public function assignSubscription(Gym $gym, SaasPlan|int $plan, array $options, ?User $actor = null): SaasSubscription;

    /**
     * Record a platform B2B SaaS payment from a gym customer (Super Admin only).
     */
    public function recordPlatformPayment(Gym $gym, array $paymentData, ?User $actor = null): SaasPayment;

    /**
     * Generate a platform B2B SaaS invoice for a gym customer (Super Admin only).
     */
    public function generateInvoice(SaasSubscription $subscription, array $invoiceData, ?User $actor = null): SaasInvoice;

    /**
     * Authorize gym billing access under Option A security policies.
     *
     * @throws \App\Modules\SaasBilling\Exceptions\SaasBillingException
     */
    public function authorizeGymAccess(?User $actor, Gym|int $gym, string $ability = 'view'): void;
}
