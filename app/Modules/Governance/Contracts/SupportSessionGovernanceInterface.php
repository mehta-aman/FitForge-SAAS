<?php

namespace App\Modules\Governance\Contracts;

use App\Models\Gym;
use App\Models\User;
use Illuminate\Http\Request;

interface SupportSessionGovernanceInterface
{
    /**
     * Determine whether the actor is authorized to start a support session.
     */
    public function canStartSession(User $actor, Gym $gym, ?User $targetUser = null): bool;

    /**
     * Start an audited, time-boxed support session.
     *
     * @return array<string, mixed> The initialized session payload
     */
    public function startSession(User $actor, Gym $gym, string $reason, ?User $targetUser = null): array;

    /**
     * Validate the active support session for the incoming request.
     */
    public function validateSession(Request $request): bool;

    /**
     * Safely terminate the active support session and restore actor context.
     */
    public function terminateSession(?Request $request = null): void;

    /**
     * Determine if the incoming request constitutes a prohibited destructive or financial mutation.
     */
    public function isRestrictedOperation(Request $request): bool;

    /**
     * Check if a support session has exceeded its 30-minute hard expiry lease.
     *
     * @param array<string, mixed> $sessionData
     */
    public function isSessionExpired(array $sessionData): bool;
}
