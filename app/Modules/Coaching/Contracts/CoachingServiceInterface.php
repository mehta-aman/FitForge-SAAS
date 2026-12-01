<?php

namespace App\Modules\Coaching\Contracts;

use App\Models\TrainerMemberAssignment;
use App\Models\User;
use Illuminate\Support\Collection;

interface CoachingServiceInterface
{
    /**
     * Retrieve members assigned to a specific trainer.
     */
    public function getAssignedMembers(User $trainer, ?int $gymId = null): Collection;

    /**
     * Retrieve trainers assigned to a specific member.
     */
    public function getAssignedTrainers(User $member, ?int $gymId = null): Collection;

    /**
     * Check if a trainer is explicitly assigned to a member.
     */
    public function isTrainerAssignedToMember(int|string $trainerId, int|string $memberId, ?int $gymId = null): bool;

    /**
     * Assign a trainer to a member (authorized facility managers/owners only).
     */
    public function assignTrainer(User $actor, User $trainer, User $member, ?int $gymId = null): TrainerMemberAssignment;

    /**
     * Remove a trainer assignment for a member (immediate revocation).
     */
    public function removeTrainerAssignment(User $actor, User $member, ?int $gymId = null): bool;

    /**
     * Retrieve coaching summary, notes, and progression for an athlete.
     *
     * @return array<string, mixed>
     */
    public function getCoachingSummary(User $actor, User $member, ?int $gymId = null): array;

    /**
     * Build a sanitized, least-privilege context array for AI coaching services.
     * Guaranteed to exclude passwords, 2FA tokens, financial/payment data, and other members' information.
     *
     * @return array<string, mixed>
     */
    public function buildAiCoachingContext(User $actor, User $member, ?int $gymId = null): array;

    /**
     * Verify whether an actor is authorized to access coaching services for a member.
     */
    public function canAccessCoaching(User $actor, User $member, ?int $gymId = null): bool;
}
