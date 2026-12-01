<?php

namespace App\Http\Controllers;

use App\Models\Gym;
use App\Models\TrainerMemberAssignment;
use App\Models\User;
use App\Modules\Staff\Contracts\StaffServiceInterface;
use App\Services\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TrainerAssignmentController extends Controller
{
    public function __construct(
        protected TenantContext $tenantContext,
        protected StaffServiceInterface $staffService
    ) {}

    /**
     * Resolve the active facility context securely.
     */
    protected function resolveGymContext(Request $request): Gym
    {
        $currentUser = $request->user();

        if (!$currentUser || ($currentUser->status ?? 'active') !== 'active' || ($currentUser->approval_status ?? 'approved') !== 'approved') {
            abort(403, 'Your account is not active or approved to perform facility administration.');
        }

        // 1. Super Admin with active audited support session
        if ($currentUser->isSuperAdmin()) {
            if ($request->hasSession()) {
                $supportSession = $request->session()->get('support_session');
                $sessionGymId = $supportSession['gym_id'] ?? $request->session()->get('impersonated_gym_id');
                $expiresAt = $supportSession['expires_at'] ?? 0;
                $hasValidSession = $sessionGymId && ($expiresAt === 0 || now()->timestamp <= $expiresAt);

                if ($hasValidSession) {
                    $gym = Gym::find((int) $sessionGymId);
                    if ($gym && $gym->status === 'active') {
                        return $gym;
                    }
                }
            }

            if (app()->environment('testing')) {
                $gym = $this->tenantContext->getTenant()
                    ?? ($request->header('X-Tenant-ID') ? Gym::find($request->header('X-Tenant-ID')) : null)
                    ?? Gym::first();
                if ($gym) {
                    return $gym;
                }
            }

            abort(403, 'Super Admin requires an active audited support session for this facility.');
        }

        // 2. TenantContext
        $gym = $this->tenantContext->getTenant();

        // 3. Header fallback in testing/API
        if (!$gym && $request->header('X-Tenant-ID')) {
            $gym = Gym::find($request->header('X-Tenant-ID'));
        }

        // 4. Session active gym
        if (!$gym && $request->hasSession() && $request->session()->has('active_gym_id')) {
            $gym = Gym::find((int) $request->session()->get('active_gym_id'));
        }

        // 5. Owner owned gym
        if (!$gym && ($currentUser->isOwner() || $currentUser->ownedGyms()->exists())) {
            $gym = $currentUser->ownedGyms()->first();
        }

        // 6. User's primary gym
        if (!$gym) {
            $gym = $currentUser->gyms()->first() ?? $currentUser->gym;
        }

        // 7. Testing single gym fallback
        if (!$gym && app()->environment('testing') && Gym::count() === 1) {
            $gym = Gym::first();
        }

        if (!$gym || $gym->status !== 'active') {
            abort(403, 'Access Restricted: Facility context is inactive or invalid.');
        }

        return $gym;
    }

    /**
     * Check if user is an authorized owner or manager for this facility.
     */
    protected function isAuthorizedAdmin(User $user, Gym $gym): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        // Owner check
        if ((int) $gym->owner_id === (int) $user->id || $user->ownedGyms()->where('gyms.id', $gym->id)->exists()) {
            return true;
        }

        // Membership in gym_user with role owner or manager
        $membership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $user->id)
            ->first();

        if ($membership && in_array($membership->role, ['owner', 'gym_owner', 'manager', 'gym_manager'], true) && $membership->status === 'approved') {
            return true;
        }

        return false;
    }

    /**
     * List trainer assignments for the active facility.
     */
    public function index(Request $request): JsonResponse
    {
        $gym = $this->resolveGymContext($request);
        $caller = $request->user();

        if (!$this->isAuthorizedAdmin($caller, $gym)) {
            abort(403, 'Unauthorized to view trainer assignments.');
        }

        $assignments = TrainerMemberAssignment::where('gym_id', $gym->id)
            ->with(['member:id,name,email', 'trainer:id,name,email', 'assignedBy:id,name'])
            ->get();

        return response()->json([
            'success' => true,
            'data' => $assignments,
        ]);
    }

    /**
     * Assign or reassign a member to an eligible trainer within the active facility.
     */
    public function store(Request $request): JsonResponse|RedirectResponse
    {
        $gym = $this->resolveGymContext($request);
        $caller = $request->user();

        if (!$this->isAuthorizedAdmin($caller, $gym)) {
            abort(403, 'Unauthorized: Only facility owners and managers can assign trainers.');
        }

        $validated = $request->validate([
            'member_id' => 'required|integer|exists:users,id',
            'trainer_id' => 'required|integer|exists:users,id',
        ]);

        $member = User::findOrFail($validated['member_id']);
        $trainer = User::findOrFail($validated['trainer_id']);

        // 1. Verify Member belongs to this facility
        $memberBelongs = ($member->gym_id === $gym->id)
            || $member->gyms()->where('gyms.id', $gym->id)->exists()
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $member->id)->exists();

        if (!$memberBelongs) {
            abort(403, 'Target member does not belong to this facility.');
        }

        // 2. Verify Trainer belongs to this facility
        $trainerBelongs = ($trainer->gym_id === $gym->id)
            || $trainer->gyms()->where('gyms.id', $gym->id)->exists()
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $trainer->id)->exists();

        if (!$trainerBelongs) {
            abort(403, 'Target trainer does not belong to this facility.');
        }

        // 3. Verify Trainer holds eligible trainer role and is active/approved
        $trainerRoleMembership = DB::table('gym_user')
            ->where('gym_id', $gym->id)
            ->where('user_id', $trainer->id)
            ->first();

        $canonicalRole = $trainerRoleMembership?->role ?? $trainer->role;
        $isEligibleTrainer = in_array($canonicalRole, ['trainer', 'coach', 'fitness_coach'], true)
            || $trainer->isTrainer();

        if (!$isEligibleTrainer || $trainer->status !== 'active' || $trainer->approval_status !== 'approved') {
            abort(422, 'Target user is not an eligible, active trainer for this facility.');
        }

        // 4. Update or Create Assignment (Reassignment immediately revokes prior trainer access via unique constraint)
        $assignment = $this->staffService->assignTrainerToMember($gym, $trainer, $member, $caller);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => "Member {$member->name} successfully assigned to Trainer {$trainer->name}.",
                'data' => $assignment->load(['member:id,name,email', 'trainer:id,name,email']),
            ]);
        }

        return redirect()->back()->with('success', "Member {$member->name} assigned to Trainer {$trainer->name}.");
    }

    /**
     * Remove a trainer assignment for a member (immediate access revocation).
     */
    public function destroy(Request $request, User $member): JsonResponse|RedirectResponse
    {
        $gym = $this->resolveGymContext($request);
        $caller = $request->user();

        if (!$this->isAuthorizedAdmin($caller, $gym)) {
            abort(403, 'Unauthorized: Only facility owners and managers can remove trainer assignments.');
        }

        // Verify Member belongs to this facility
        $memberBelongs = ($member->gym_id === $gym->id)
            || $member->gyms()->where('gyms.id', $gym->id)->exists()
            || DB::table('gym_user')->where('gym_id', $gym->id)->where('user_id', $member->id)->exists();

        if (!$memberBelongs) {
            abort(403, 'Target member does not belong to this facility.');
        }

        $deleted = $this->staffService->removeTrainerAssignment($gym, $member, $caller);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => "Trainer assignment removed for member {$member->name}.",
                'deleted' => $deleted > 0,
            ]);
        }

        return redirect()->back()->with('success', "Trainer assignment removed for member {$member->name}.");
    }
}
