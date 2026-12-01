<?php

namespace App\Modules\Membership\Contracts;

use App\Models\Booking;
use App\Models\Gym;
use App\Models\MembershipFreeze;
use App\Models\Package;
use App\Models\User;

interface MembershipLifecycleServiceInterface
{
    /**
     * Renew a membership pass with chained early renewal support.
     */
    public function renew(
        User $user,
        Package $package,
        array $paymentData = [],
        ?User $actor = null,
        ?Gym $gym = null
    ): Booking;

    /**
     * Freeze an active membership pass.
     */
    public function freeze(
        Booking $booking,
        array $freezeData = [],
        ?User $actor = null
    ): MembershipFreeze;

    /**
     * Unfreeze / Resume a frozen membership pass.
     */
    public function unfreeze(
        Booking|MembershipFreeze $target,
        ?User $actor = null,
        ?string $resumptionReason = null
    ): array;

    /**
     * Evaluate initial payment threshold.
     */
    public function evaluatePaymentThreshold(Package $package, float $paidAmount, ?Gym $gym = null): array;

    /**
     * Validate whether a member is eligible for floor check-in access.
     */
    public function validateAccessForCheckIn(User $user, ?Gym $gym = null): array;

    /**
     * Process expired membership freezes and automatically resume passes.
     */
    public function processExpiredFreezes(?Gym $gym = null): array;

    /**
     * Process scheduled memberships activation and expired pass transitions.
     */
    public function processScheduledTransitions(?Gym $gym = null): array;
}
