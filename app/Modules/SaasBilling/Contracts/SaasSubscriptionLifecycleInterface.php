<?php

namespace App\Modules\SaasBilling\Contracts;

use App\Models\SaasSubscription;
use App\Models\User;

interface SaasSubscriptionLifecycleInterface
{
    public const STATE_TRIALING = 'trialing';
    public const STATE_ACTIVE = 'active';
    public const STATE_PAST_DUE = 'past_due';
    public const STATE_SUSPENDED = 'suspended'; // Canonical status
    public const STATE_PAUSED = 'suspended';    // Backward-compatible alias
    public const STATE_CANCELLED = 'cancelled';
    public const STATE_EXPIRED = 'expired';

    /**
     * Canonical list of valid SaaS subscription lifecycle states.
     *
     * @var array<string>
     */
    public const CANONICAL_STATES = [
        self::STATE_TRIALING,
        self::STATE_ACTIVE,
        self::STATE_PAST_DUE,
        self::STATE_SUSPENDED,
        self::STATE_CANCELLED,
        self::STATE_EXPIRED,
    ];

    /**
     * Transition a subscription to a new status with server-side validation.
     */
    public function transition(
        SaasSubscription $subscription,
        string $targetState,
        ?User $actor = null,
        ?string $reason = null
    ): SaasSubscription;

    /**
     * Validate whether a transition from one state to another is allowed.
     */
    public function canTransition(string $currentState, string $targetState): bool;

    /**
     * Extend trial period for a gym subscription.
     */
    public function extendTrial(
        SaasSubscription $subscription,
        int $days,
        ?User $actor = null,
        ?string $reason = null
    ): SaasSubscription;
}
