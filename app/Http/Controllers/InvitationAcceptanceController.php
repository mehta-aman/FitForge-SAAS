<?php

namespace App\Http\Controllers;

use App\Models\EmployeeProfile;
use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\User;
use App\Services\InvitationTokenService;
use App\Services\PlatformAuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class InvitationAcceptanceController extends Controller
{
    /**
     * Standard browser security headers applied to all invitation responses.
     */
    protected array $securityHeaders = [
        'Referrer-Policy' => 'no-referrer',
        'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0, private',
        'Pragma' => 'no-cache',
        'X-Content-Type-Options' => 'nosniff',
        'X-Frame-Options' => 'DENY',
    ];

    /**
     * View invitation details (Strictly Read-Only).
     *
     * Protected against email security gateways (Safe Links, Proofpoint) and browser pre-fetchers.
     * Zero state mutation occurs during GET requests.
     */
    public function show(Request $request, string $token): JsonResponse|InertiaResponse|Response
    {
        $tokenHash = InvitationTokenService::hashToken($token);
        $invitation = FacilityInvitation::with('gym')->where('token_hash', $tokenHash)->first();

        if (!$invitation) {
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => 'Invitation not found.'], 404, $this->securityHeaders);
            }
            abort(404, 'Invitation not found.');
        }

        // Expiry check: safely commit expiry if pending, then return 410 Gone
        if ($invitation->status === 'expired' || ($invitation->status === 'pending' && $invitation->isExpired())) {
            if ($invitation->status === 'pending') {
                InvitationTokenService::expireInvitationSafely($invitation);
            }

            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => 'This invitation has expired.'], 410, $this->securityHeaders);
            }

            return response(
                Inertia::render('auth/invitation', [
                    'status' => 'expired',
                    'message' => 'This invitation has expired.',
                    'gym' => ['name' => $invitation->gym?->name ?? 'FitForge'],
                ])->toResponse($request),
                410,
                $this->securityHeaders
            );
        }

        // Terminal state checks
        if ($invitation->status === 'accepted') {
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => 'This invitation has already been accepted.'], 409, $this->securityHeaders);
            }

            return response(
                Inertia::render('auth/invitation', [
                    'status' => 'accepted',
                    'message' => 'This invitation has already been accepted.',
                    'gym' => ['name' => $invitation->gym?->name ?? 'FitForge'],
                ])->toResponse($request),
                409,
                $this->securityHeaders
            );
        }

        if ($invitation->status === 'revoked' || $invitation->status === 'rejected') {
            $msg = $invitation->status === 'revoked'
                ? 'This invitation has been revoked.'
                : 'This invitation was declined.';

            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => $msg], 410, $this->securityHeaders);
            }

            return response(
                Inertia::render('auth/invitation', [
                    'status' => $invitation->status,
                    'message' => $msg,
                    'gym' => ['name' => $invitation->gym?->name ?? 'FitForge'],
                ])->toResponse($request),
                410,
                $this->securityHeaders
            );
        }

        // Facility status check
        if (($invitation->gym?->status ?? 'active') !== 'active') {
            if ($request->wantsJson()) {
                return response()->json(['success' => false, 'message' => 'This facility is currently inactive.'], 403, $this->securityHeaders);
            }

            return response(
                Inertia::render('auth/invitation', [
                    'status' => 'inactive_gym',
                    'message' => 'This facility is currently inactive.',
                    'gym' => ['name' => $invitation->gym?->name ?? 'FitForge'],
                ])->toResponse($request),
                403,
                $this->securityHeaders
            );
        }

        // Active pending invitation presentation
        $userExists = User::where('email', $invitation->email)->exists();
        $currentUser = Auth::user();

        $payload = [
            'success' => true,
            'invitation' => [
                'uuid' => $invitation->uuid,
                'email' => $invitation->email,
                'role' => $invitation->role,
                'role_label' => ucfirst(str_replace('_', ' ', $invitation->role)),
                'gym_name' => $invitation->gym?->name ?? 'FitForge',
                'gym_slug' => $invitation->gym?->slug,
                'gym_logo' => $invitation->gym?->logo_url,
                'inviter_name' => $invitation->inviter_name_snapshot ?? 'A facility administrator',
                'expires_at' => $invitation->expires_at?->toIso8601String(),
            ],
            'user_exists' => $userExists,
            'is_authenticated' => $currentUser !== null,
            'authenticated_email' => $currentUser?->email,
            'email_matches' => $currentUser ? (strtolower(trim($currentUser->email)) === $invitation->email) : null,
        ];

        if ($request->wantsJson()) {
            return response()->json($payload, 200, $this->securityHeaders);
        }

        return Inertia::render('auth/invitation', $payload)->withHeaders($this->securityHeaders);
    }

    /**
     * CSRF-Protected Invitation Acceptance Endpoint.
     *
     * Supports dual-identity workflows:
     * 1. Authenticated user accepting invitation (verified email match required).
     * 2. Existing account login and acceptance.
     * 3. New account registration and acceptance (provisions into restricted 'Under Review' state).
     */
    public function accept(Request $request, string $token): JsonResponse|RedirectResponse
    {
        $tokenHash = InvitationTokenService::hashToken($token);

        // Pre-transaction validation of inputs if registering as new user
        if (!Auth::check()) {
            $existingUser = User::where('email', function ($query) use ($tokenHash) {
                $query->select('email')->from('facility_invitations')->where('token_hash', $tokenHash)->limit(1);
            })->first();

            if ($existingUser) {
                // Existing account logging in to accept
                $request->validate([
                    'password' => ['required', 'string'],
                ]);

                if (!Hash::check($request->password, $existingUser->password)) {
                    throw ValidationException::withMessages([
                        'password' => 'The provided password is incorrect.',
                    ]);
                }
            } else {
                // New user registration
                $request->validate([
                    'name' => ['required', 'string', 'max:255'],
                    'password' => ['required', 'string', Password::defaults(), 'confirmed'],
                ]);
            }
        }

        // Execute atomic acceptance under pessimistic database lock
        $result = DB::transaction(function () use ($tokenHash, $request) {
            $invitation = FacilityInvitation::where('token_hash', $tokenHash)->lockForUpdate()->first();

            if (!$invitation) {
                return ['status' => 404, 'message' => 'Invitation not found.'];
            }

            if ($invitation->status !== 'pending') {
                if ($invitation->status === 'accepted') {
                    return ['status' => 409, 'message' => 'This invitation has already been accepted.'];
                }

                return ['status' => 410, 'message' => "This invitation is {$invitation->status}."];
            }

            // Expiry check under lock
            if ($invitation->isExpired()) {
                $invitation->update(['status' => 'expired']);

                PlatformAuditService::log(
                    action: 'staff.invitation.expired',
                    gymId: $invitation->gym_id,
                    entity: $invitation,
                    reason: 'Invitation reached expiration threshold during acceptance attempt'
                );

                return ['status' => 410, 'message' => 'This invitation has expired.'];
            }

            // Target facility verification under lock
            $gym = Gym::where('id', $invitation->gym_id)->lockForUpdate()->first();
            if (!$gym || $gym->status !== 'active') {
                return ['status' => 403, 'message' => 'This facility is currently inactive.'];
            }

            // Identity Resolution Pipeline
            $targetUser = null;
            $isNewUser = false;

            if (Auth::check()) {
                // Scenario 1: Currently authenticated user
                $targetUser = $request->user();
                $canonicalAuthEmail = InvitationTokenService::normalizeEmail($targetUser->email);

                if ($canonicalAuthEmail !== $invitation->email) {
                    return [
                        'status' => 403,
                        'message' => 'The authenticated account email does not match the invitation email address.',
                    ];
                }

                if (($targetUser->status ?? 'active') !== 'active') {
                    return [
                        'status' => 403,
                        'message' => 'Your account is suspended.',
                    ];
                }
            } else {
                $existing = User::where('email', $invitation->email)->first();

                if ($existing) {
                    // Scenario 2: Existing user who provided credentials
                    $targetUser = $existing;

                    if (($targetUser->status ?? 'active') !== 'active') {
                        return [
                            'status' => 403,
                            'message' => 'Your account is suspended.',
                        ];
                    }

                    Auth::login($targetUser);
                } else {
                    // Scenario 3: Brand new user registration
                    $isNewUser = true;
                    $targetUser = User::create([
                        'name' => trim($request->name),
                        'email' => $invitation->email, // Derived strictly from canonical invitation email
                        'password' => Hash::make($request->password),
                        'role' => $invitation->role,
                        'status' => 'active',
                        'approval_status' => 'pending', // Global platform approval pending
                    ]);

                    Auth::login($targetUser);
                }
            }

            // Membership duplicate / conflict check
            $existingMembership = DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $targetUser->id)
                ->first();

            if ($existingMembership && $existingMembership->status === 'approved') {
                return [
                    'status' => 409,
                    'message' => 'You already hold an active membership at this facility.',
                ];
            }

            if ($existingMembership && $existingMembership->status === 'suspended') {
                return [
                    'status' => 403,
                    'message' => 'Your membership at this facility is currently suspended.',
                ];
            }

            // Determine facility membership approval status
            // Pre-approved existing users get approved; new users receive pending facility membership
            $facilityMembershipStatus = ($isNewUser || ($targetUser->approval_status ?? 'approved') !== 'approved')
                ? 'pending'
                : 'approved';

            // Upsert gym_user pivot
            DB::table('gym_user')->updateOrInsert(
                ['gym_id' => $gym->id, 'user_id' => $targetUser->id],
                [
                    'role' => $invitation->role,
                    'status' => $facilityMembershipStatus,
                    'joined_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );

            // Upsert EmployeeProfile
            EmployeeProfile::withoutTenant()->updateOrCreate(
                ['gym_id' => $gym->id, 'user_id' => $targetUser->id],
                [
                    'job_title' => ucfirst(str_replace('_', ' ', $invitation->role)),
                    'hire_date' => now()->toDateString(),
                ]
            );

            // Assign Spatie team role
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($gym->id);
                $spatieRole = InvitationTokenService::mapToSpatieRole($invitation->role);
                if (class_exists(\Spatie\Permission\Models\Role::class)) {
                    \Spatie\Permission\Models\Role::firstOrCreate([
                        'team_id' => $gym->id,
                        'name' => $spatieRole,
                        'guard_name' => 'web',
                    ]);
                }
                $targetUser->assignRole($spatieRole);
                if (app()->bound(\Spatie\Permission\PermissionRegistrar::class)) {
                    app(\Spatie\Permission\PermissionRegistrar::class)->forgetCachedPermissions();
                }
                $targetUser->unsetRelation('roles');
                $targetUser->unsetRelation('permissions');
            }

            // Mark invitation accepted
            $invitation->update([
                'status' => 'accepted',
                'accepted_at' => now(),
                'accepted_by_user_id' => $targetUser->id,
            ]);

            // Audit log
            PlatformAuditService::log(
                action: 'staff.invitation.accepted',
                gymId: $gym->id,
                entity: $invitation,
                newValues: [
                    'user_id' => $targetUser->id,
                    'role' => $invitation->role,
                    'status' => 'accepted',
                    'facility_membership_status' => $facilityMembershipStatus,
                    'global_approval_status' => $targetUser->approval_status,
                ],
                reason: "Staff invitation accepted by {$targetUser->email}"
            );

            return [
                'status' => 200,
                'user' => $targetUser,
                'gym' => $gym,
                'is_pending_review' => ($facilityMembershipStatus === 'pending' || $targetUser->approval_status === 'pending'),
            ];
        });

        // Handle error responses outside the transaction
        if ($result['status'] !== 200) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $result['message'],
                ], $result['status'], $this->securityHeaders);
            }

            return redirect()->back()->with('error', $result['message']);
        }

        // Set active facility context in session
        if ($request->hasSession()) {
            $request->session()->put('active_gym_id', $result['gym']->id);
        }

        // Determine destination: Under Review vs Operational Dashboard
        $destination = $result['is_pending_review']
            ? route('application.under-review')
            : route('dashboard');

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $result['is_pending_review']
                    ? 'Invitation accepted. Your application is under review.'
                    : 'Invitation accepted successfully.',
                'redirect' => $destination,
            ], 200, $this->securityHeaders);
        }

        return redirect()->to($destination)->with('success', 'Invitation accepted successfully.');
    }

    /**
     * CSRF-Protected Invitation Decline Endpoint.
     *
     * Transitions invitation status to 'rejected' under pessimistic row lock.
     */
    public function decline(Request $request, string $token): JsonResponse|RedirectResponse
    {
        $tokenHash = InvitationTokenService::hashToken($token);

        $result = DB::transaction(function () use ($tokenHash) {
            $invitation = FacilityInvitation::where('token_hash', $tokenHash)->lockForUpdate()->first();

            if (!$invitation) {
                return ['status' => 404, 'message' => 'Invitation not found.'];
            }

            if ($invitation->status !== 'pending') {
                if ($invitation->status === 'accepted') {
                    return ['status' => 409, 'message' => 'This invitation has already been accepted.'];
                }

                return ['status' => 410, 'message' => "This invitation is {$invitation->status}."];
            }

            if ($invitation->isExpired()) {
                $invitation->update(['status' => 'expired']);

                PlatformAuditService::log(
                    action: 'staff.invitation.expired',
                    gymId: $invitation->gym_id,
                    entity: $invitation,
                    reason: 'Invitation expired during decline attempt'
                );

                return ['status' => 410, 'message' => 'This invitation has expired.'];
            }

            $invitation->update([
                'status' => 'rejected',
                'rejected_at' => now(),
            ]);

            PlatformAuditService::log(
                action: 'staff.invitation.declined',
                gymId: $invitation->gym_id,
                entity: $invitation,
                reason: 'Staff invitation explicitly declined by invitee'
            );

            return ['status' => 200, 'message' => 'Invitation declined successfully.'];
        });

        if ($result['status'] !== 200) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $result['message'],
                ], $result['status'], $this->securityHeaders);
            }

            return redirect()->back()->with('error', $result['message']);
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $result['message'],
            ], 200, $this->securityHeaders);
        }

        return redirect()->route('login')->with('info', 'You have declined the staff invitation.');
    }

    /**
     * Application Under Review Screen.
     *
     * Restricted neutral status screen for staff whose global account or facility membership
     * is pending approval. Connects to ZERO operational APIs and exposes ZERO business metrics.
     */
    public function underReview(Request $request): JsonResponse|InertiaResponse
    {
        $user = $request->user();
        $activeGymId = session('active_gym_id');
        $gym = $activeGymId ? Gym::find($activeGymId) : null;

        $facilityMembership = null;
        if ($gym && $user) {
            $facilityMembership = DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $user->id)
                ->first(['role', 'status']);
        }

        $payload = [
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'global_approval_status' => $user->approval_status,
            ],
            'facility' => $gym ? [
                'name' => $gym->name,
                'slug' => $gym->slug,
                'logo_url' => $gym->logo_url,
                'membership_status' => $facilityMembership?->status ?? 'pending',
                'designated_role' => $facilityMembership?->role ?? $user->role,
            ] : null,
            'message' => 'Your staff application is currently under review by facility administrators.',
        ];

        if ($request->wantsJson()) {
            return response()->json($payload, 200, $this->securityHeaders);
        }

        return Inertia::render('auth/application-under-review', $payload)->withHeaders($this->securityHeaders);
    }
}
