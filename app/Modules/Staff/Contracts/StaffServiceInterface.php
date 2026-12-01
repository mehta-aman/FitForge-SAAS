<?php

namespace App\Modules\Staff\Contracts;

use App\Models\EmployeeProfile;
use App\Models\Gym;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

interface StaffServiceInterface
{
    /**
     * Retrieve the staff roster for a facility.
     *
     * @param array<string, mixed> $filters
     */
    public function getStaffRoster(Gym $gym, array $filters = []): Collection|LengthAwarePaginator;

    /**
     * Retrieve employee profile for staff member in a facility.
     */
    public function getEmployeeProfile(User $staff, Gym $gym): ?EmployeeProfile;

    /**
     * Update or create employee profile for staff member.
     *
     * @param array<string, mixed> $data
     */
    public function updateEmployeeProfile(User $staff, Gym $gym, array $data, ?User $actor = null): EmployeeProfile;

    /**
     * Update staff member's role within a facility.
     * Strictly enforces privilege hierarchy (managers cannot promote to owner or promote themselves).
     */
    public function updateStaffRole(User $staff, Gym $gym, string $newRole, User $actor): bool;

    /**
     * Deactivate a staff member within a facility.
     */
    public function deactivateStaff(User $staff, Gym $gym, User $actor): bool;

    /**
     * Reactivate a staff member within a facility.
     */
    public function activateStaff(User $staff, Gym $gym, User $actor): bool;

    /**
     * Assign or reassign an eligible trainer to a member within a facility.
     * Enforces Step 2.4-R explicit assignment security.
     */
    public function assignTrainerToMember(Gym $gym, User $trainer, User $member, User $actor): TrainerMemberAssignment;

    /**
     * Remove a trainer assignment for a member (immediate revocation).
     */
    public function removeTrainerAssignment(Gym $gym, User $member, User $actor): bool;

    /**
     * Check if a trainer is explicitly assigned to a member.
     */
    public function isTrainerAssignedToMember(Gym $gym, User $trainer, User $member): bool;
}
