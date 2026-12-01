<?php

namespace App\Modules\SaasBilling\Services;

use App\Models\AuditLog;
use App\Models\SaasSubscription;
use App\Models\User;
use App\Modules\SaasBilling\Contracts\SaasSubscriptionLifecycleInterface;
use App\Modules\SaasBilling\Exceptions\InvalidSubscriptionTransitionException;
use App\Modules\SaasBilling\Exceptions\SaasBillingException;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class SaasSubscriptionLifecycleService implements SaasSubscriptionLifecycleInterface
{
    /**
     * Permitted state transition Directed Acyclic Graph (DAG).
     *
     * @var array<string, array<string>>
     */
    protected static array $allowedTransitions = [
        self::STATE_TRIALING => [
            self::STATE_ACTIVE,
            self::STATE_PAST_DUE,
            self::STATE_SUSPENDED,
            self::STATE_CANCELLED,
            self::STATE_EXPIRED,
        ],
        self::STATE_ACTIVE => [
            self::STATE_PAST_DUE,
            self::STATE_SUSPENDED,
            self::STATE_CANCELLED,
            self::STATE_EXPIRED,
        ],
        self::STATE_PAST_DUE => [
            self::STATE_ACTIVE,
            self::STATE_SUSPENDED,
            self::STATE_CANCELLED,
            self::STATE_EXPIRED,
        ],
        self::STATE_SUSPENDED => [
            self::STATE_ACTIVE,
            self::STATE_CANCELLED,
            self::STATE_EXPIRED,
        ],
        self::STATE_CANCELLED => [
            self::STATE_ACTIVE, // Reactivation
        ],
        self::STATE_EXPIRED => [
            self::STATE_ACTIVE, // Renewal
            self::STATE_CANCELLED,
        ],
    ];

    /**
     * Normalize status alias to canonical state string.
     */
    public static function normalizeState(string $state): string
    {
        $normalized = strtolower(trim($state));

        return match ($normalized) {
            'trial' => self::STATE_TRIALING,
            'paused' => self::STATE_SUSPENDED, // Backward-compatible alias mapped to canonical 'suspended'
            default => $normalized,
        };
    }

    /**
     * Transition a subscription to a new status with server-side validation.
     *
     * @throws SaasBillingException|InvalidSubscriptionTransitionException
     */
    public function transition(
        SaasSubscription $subscription,
        string $targetState,
        ?User $actor = null,
        ?string $reason = null
    ): SaasSubscription {
        $actor = $actor ?? auth()->user();

        // 1. Authorization guard: Only Platform Super Admin can execute subscription lifecycle changes
        if (!$actor || !$actor->isSuperAdmin()) {
            throw new SaasBillingException(
                'Access Denied: Only Platform Super Administrators are authorized to transition SaaS subscription lifecycle states.',
                403
            );
        }

        $currentState = self::normalizeState($subscription->status);
        $canonicalTarget = self::normalizeState($targetState);

        // 2. Validate target state against recognized canonical vocabulary
        if (!in_array($canonicalTarget, self::CANONICAL_STATES, true)) {
            throw new InvalidSubscriptionTransitionException(
                $currentState,
                $targetState,
                "State '{$targetState}' is not a recognized SaaS subscription lifecycle status."
            );
        }

        // 3. No-op if target equals current
        if ($currentState === $canonicalTarget) {
            return $subscription;
        }

        // 4. Validate transition rule in DAG
        if (!$this->canTransition($currentState, $canonicalTarget)) {
            throw new InvalidSubscriptionTransitionException(
                $currentState,
                $canonicalTarget,
                "State machine policy rejects transition from '{$currentState}' to '{$canonicalTarget}'."
            );
        }

        return DB::transaction(function () use ($subscription, $currentState, $canonicalTarget, $actor, $reason) {
            $oldValues = ['status' => $subscription->status];

            // Update subscription state
            $subscription->update([
                'status' => $canonicalTarget,
                'notes' => trim(($subscription->notes ?? '') . "\n[Status changed from {$currentState} to {$canonicalTarget} on " . now()->toDateString() . " by Super Admin {$actor->name}" . ($reason ? ": {$reason}" : '') . ']'),
            ]);

            // Sync gym settings if present
            $gym = $subscription->gym;
            if ($gym) {
                $settings = is_array($gym->settings) ? $gym->settings : [];
                $settings['subscription_status'] = $canonicalTarget;
                $gym->update(['settings' => $settings]);
            }

            // Immutable audit logging
            AuditLog::create([
                'gym_id' => $subscription->gym_id,
                'user_id' => $actor->id,
                'action' => 'saas_subscription.transitioned',
                'entity_type' => SaasSubscription::class,
                'entity_id' => $subscription->id,
                'old_values' => $oldValues,
                'new_values' => [
                    'status' => $canonicalTarget,
                    'reason' => $reason,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return $subscription->fresh();
        });
    }

    /**
     * Validate whether a transition from one state to another is permitted.
     */
    public function canTransition(string $currentState, string $targetState): bool
    {
        $current = self::normalizeState($currentState);
        $target = self::normalizeState($targetState);

        $allowed = static::$allowedTransitions[$current] ?? [];

        return in_array($target, $allowed, true);
    }

    /**
     * Extend trial period for a gym subscription.
     */
    public function extendTrial(
        SaasSubscription $subscription,
        int $days,
        ?User $actor = null,
        ?string $reason = null
    ): SaasSubscription {
        $actor = $actor ?? auth()->user();

        if (!$actor || !$actor->isSuperAdmin()) {
            throw new SaasBillingException('Access Denied: Only Super Administrators can extend trial periods.', 403);
        }

        if ($days <= 0 || $days > 180) {
            throw new SaasBillingException('Trial extension must be between 1 and 180 days.', 422);
        }

        return DB::transaction(function () use ($subscription, $days, $actor, $reason) {
            $oldEnd = $subscription->current_period_ends_at;
            $newEnd = Carbon::parse($subscription->current_period_ends_at)->addDays($days)->toDateString();

            $subscription->update([
                'status' => self::STATE_TRIALING,
                'trial_ends_at' => $newEnd,
                'current_period_ends_at' => $newEnd,
                'notes' => trim(($subscription->notes ?? '') . "\n[Trial extended by {$days} days to {$newEnd} on " . now()->toDateString() . "]"),
            ]);

            AuditLog::create([
                'gym_id' => $subscription->gym_id,
                'user_id' => $actor->id,
                'action' => 'saas_subscription.trial_extended',
                'entity_type' => SaasSubscription::class,
                'entity_id' => $subscription->id,
                'old_values' => ['current_period_ends_at' => $oldEnd],
                'new_values' => [
                    'current_period_ends_at' => $newEnd,
                    'days_added' => $days,
                    'reason' => $reason,
                ],
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'FitForge System',
                'created_at' => Carbon::now(),
            ]);

            return $subscription->fresh();
        });
    }
}
