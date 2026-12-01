<?php

namespace App\Modules\Member\Contracts;

use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface MemberServiceInterface
{
    /**
     * Retrieve a member within a facility context.
     */
    public function getMember(int $userId, Gym $gym): ?User;

    /**
     * Retrieve a member's profile within a facility context.
     */
    public function getMemberProfile(User $member, Gym $gym): ?MemberProfile;

    /**
     * Update or create a member's profile within a facility context.
     *
     * @param array<string, mixed> $data
     */
    public function updateMemberProfile(User $member, Gym $gym, array $data): MemberProfile;

    /**
     * Register a new member or link an existing global identity to this facility.
     *
     * @param array<string, mixed> $userData
     * @param array<string, mixed> $profileData
     * @return array<string, mixed>
     */
    public function registerMember(Gym $gym, array $userData, array $profileData = [], ?User $actor = null): array;

    /**
     * Approve a pending member within a facility context, optionally assigning a membership package plan.
     */
    public function approveMember(User $member, Gym $gym, User $actor, ?int $packageId = null, ?string $startDate = null, ?string $paymentStatus = 'unpaid', ?string $notes = null): bool;

    /**
     * Reject a pending member application within a facility context.
     */
    public function rejectMember(User $member, Gym $gym, User $actor, ?string $reason = null): bool;

    /**
     * Update the facility-specific membership status of a member.
     */
    public function updateMemberStatus(User $member, Gym $gym, string $status, User $actor, ?string $reason = null): bool;

    /**
     * Check if a member is active and approved in a facility.
     */
    public function isMemberApproved(User $member, Gym $gym): bool;

    /**
     * Query facility members, strictly scoped to the active tenant gym.
     *
     * @param array<string, mixed> $filters
     */
    public function getGymMembers(Gym $gym, array $filters = []): LengthAwarePaginator;

    /**
     * Determine whether an actor is authorized to view a target member's records.
     */
    public function canAccessMember(User $actor, User $targetMember, Gym $gym): bool;

    /**
     * Get comprehensive member details across personal, membership pass, attendance and fitness domains.
     *
     * @return array<string, mixed>
     */
    public function getMemberDetails(User $member, Gym $gym, User $actor): array;

    /**
     * Assign a facility trainer to a gym member.
     */
    public function assignTrainer(User $actor, User $trainer, User $member, Gym $gym): TrainerMemberAssignment;

    /**
     * Remove the assigned trainer from a gym member.
     */
    public function removeTrainer(User $actor, User $member, Gym $gym): bool;
}
