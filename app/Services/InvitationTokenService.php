<?php

namespace App\Services;

use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\User;
use App\Notifications\StaffInvitationNotification;
use App\Services\PlatformAuditService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class InvitationTokenService
{
    /**
     * Permitted canonical roles that can be delegated via staff invitations.
     */
    public const ALLOWED_ROLES = ['manager', 'trainer', 'floor_staff'];

    /**
     * Default time-to-live for invitation tokens (72 hours).
     */
    public const DEFAULT_TTL_HOURS = 72;

    /**
     * Generate a 256-bit cryptographically secure token and its SHA-256 hash.
     *
     * @return array{plainText: string, tokenHash: string}
     */
    public static function generateToken(): array
    {
        $plainText = bin2hex(random_bytes(32)); // 64 hex characters, 256 bits of entropy
        $tokenHash = hash('sha256', $plainText);

        return [
            'plainText' => $plainText,
            'tokenHash' => $tokenHash,
        ];
    }

    /**
     * Compute the SHA-256 hash of a plaintext token.
     */
    public static function hashToken(string $plainText): string
    {
        return hash('sha256', $plainText);
    }

    /**
     * Verify a plaintext token against a known SHA-256 hash in constant time.
     */
    public static function verifyToken(string $plainText, string $knownHash): bool
    {
        $computedHash = hash('sha256', $plainText);

        return hash_equals($knownHash, $computedHash);
    }

    /**
     * Find an invitation by its plaintext token.
     */
    public static function findInvitationByToken(string $plainText): ?FacilityInvitation
    {
        $hash = static::hashToken($plainText);

        return FacilityInvitation::where('token_hash', $hash)->first();
    }

    /**
     * Safely commit the expiration of a pending invitation in an isolated transaction.
     * Prevents the rollback-on-abort antipattern.
     */
    public static function expireInvitationSafely(FacilityInvitation $invitation): FacilityInvitation
    {
        return DB::transaction(function () use ($invitation) {
            $locked = FacilityInvitation::where('id', $invitation->id)->lockForUpdate()->first();

            if ($locked && $locked->status === 'pending' && $locked->isExpired()) {
                $locked->update(['status' => 'expired']);

                if (class_exists(PlatformAuditService::class)) {
                    PlatformAuditService::log(
                        action: 'staff.invitation.expired',
                        gymId: $locked->gym_id,
                        entity: $locked,
                        reason: 'Invitation reached expiration threshold'
                    );
                }
            }

            return $locked ?? $invitation;
        });
    }

    /**
     * Authoritative Email Normalization Policy.
     * Delegates to FacilityInvitation model policy for 100% consistency.
     *
     * @throws ValidationException
     */
    public static function normalizeEmail(?string $email): ?string
    {
        return FacilityInvitation::normalizeEmail($email);
    }

    /**
     * Map invitation role to canonical gym_user pivot role string.
     *
     * @throws ValidationException
     */
    public static function mapToCanonicalRole(string $role): string
    {
        $trimmed = str_replace('-', '_', strtolower(trim($role)));

        return match ($trimmed) {
            'manager', 'gym_manager' => 'manager',
            'trainer', 'coach', 'fitness_coach' => 'trainer',
            'floor_staff', 'staff' => 'floor_staff',
            default => throw ValidationException::withMessages([
                'role' => "Invalid staff invitation role: [{$role}]. Permitted roles are manager, trainer, floor_staff.",
            ]),
        };
    }

    /**
     * Map invitation role to seeded Spatie team role name.
     *
     * @throws ValidationException
     */
    public static function mapToSpatieRole(string $role): string
    {
        $trimmed = str_replace('-', '_', strtolower(trim($role)));

        return match ($trimmed) {
            'manager', 'gym_manager' => 'gym_manager',
            'trainer', 'coach', 'fitness_coach' => 'trainer',
            'floor_staff', 'staff' => 'floor_staff',
            default => throw ValidationException::withMessages([
                'role' => "Invalid staff invitation role: [{$role}]. Permitted roles are manager, trainer, floor_staff.",
            ]),
        };
    }

    /**
     * Validate that a role is permitted for staff delegation.
     *
     * @throws ValidationException
     */
    public static function validateRoleForDelegation(string $role): string
    {
        return static::mapToCanonicalRole($role);
    }

    /**
     * Create and persist a new staff invitation with high-entropy token.
     *
     * @throws ValidationException
     * @return array{invitation: FacilityInvitation, plainTextToken: string}
     */
    public static function createInvitation(
        Gym $gym,
        User $inviter,
        string $rawEmail,
        string $role,
        ?array $metadata = null,
        int $ttlHours = self::DEFAULT_TTL_HOURS,
        bool $dispatchNotification = true
    ): array {
        $canonicalRole = static::validateRoleForDelegation($role);
        $canonicalEmail = static::normalizeEmail($rawEmail);

        // 1. Inviter status guard
        if (($inviter->status ?? 'active') !== 'active' || ($inviter->approval_status ?? 'approved') !== 'approved') {
            throw ValidationException::withMessages([
                'inviter' => 'Your account is not active or approved to issue staff invitations.',
            ]);
        }

        // 2. Prevent inviting active or suspended members at this facility
        $existingMembership = DB::table('gym_user')
            ->join('users', 'gym_user.user_id', '=', 'users.id')
            ->where('gym_user.gym_id', $gym->id)
            ->where('users.email', $canonicalEmail)
            ->select('gym_user.status')
            ->first();

        if ($existingMembership) {
            if ($existingMembership->status === 'approved') {
                throw ValidationException::withMessages([
                    'email' => 'User already holds an active membership at this facility.',
                ]);
            }
            if ($existingMembership->status === 'suspended') {
                throw ValidationException::withMessages([
                    'email' => 'User membership is currently suspended at this facility.',
                ]);
            }
        }

        // 3. Prevent inviting suspended or banned global accounts
        $existingUser = User::where('email', $canonicalEmail)->first();
        if ($existingUser && (($existingUser->status ?? 'active') !== 'active' || ($existingUser->approval_status ?? 'approved') === 'rejected')) {
            throw ValidationException::withMessages([
                'email' => "Cannot invite user: User account is {$existingUser->status}.",
            ]);
        }

        // 4. Concurrency-safe pending check & creation under transaction
        return DB::transaction(function () use ($gym, $inviter, $canonicalEmail, $canonicalRole, $metadata, $ttlHours, $dispatchNotification) {
            $existingPending = FacilityInvitation::where('gym_id', $gym->id)
                ->where('email', $canonicalEmail)
                ->where('status', 'pending')
                ->lockForUpdate()
                ->first();

            if ($existingPending && !$existingPending->isExpired()) {
                throw ValidationException::withMessages([
                    'email' => 'An active pending invitation already exists for this email at this facility.',
                ]);
            }

            // If an expired pending invitation row exists, transition it cleanly
            if ($existingPending && $existingPending->isExpired()) {
                $existingPending->update(['status' => 'expired']);
            }

            $tokenData = static::generateToken();

            $invitation = FacilityInvitation::create([
                'uuid' => (string) Str::uuid(),
                'gym_id' => $gym->id,
                'invited_by_user_id' => $inviter->id,
                'inviter_name_snapshot' => $inviter->name,
                'inviter_email_snapshot' => $inviter->email,
                'email' => $canonicalEmail,
                'role' => $canonicalRole,
                'token_hash' => $tokenData['tokenHash'],
                'status' => 'pending',
                'expires_at' => now()->addHours($ttlHours),
                'metadata' => $metadata,
            ]);

            if (class_exists(PlatformAuditService::class)) {
                PlatformAuditService::log(
                    action: 'staff.invitation.created',
                    gymId: $gym->id,
                    entity: $invitation,
                    newValues: [
                        'uuid' => $invitation->uuid,
                        'email' => $invitation->email,
                        'role' => $invitation->role,
                    ],
                    reason: "Staff invitation issued by {$inviter->name}"
                );
            }

            if ($dispatchNotification) {
                DB::afterCommit(function () use ($invitation, $tokenData) {
                    Notification::route('mail', $invitation->email)
                        ->notify(new StaffInvitationNotification($invitation, $tokenData['plainText']));
                });
            }

            return [
                'invitation' => $invitation,
                'plainTextToken' => $tokenData['plainText'],
            ];
        });
    }

    /**
     * Rotate the cryptographic token and extend expiration for a pending invitation.
     *
     * @throws ValidationException
     * @return array{invitation: FacilityInvitation, plainTextToken: string}
     */
    public static function rotateAndResendToken(
        FacilityInvitation $invitation,
        User $resender,
        int $ttlHours = self::DEFAULT_TTL_HOURS,
        bool $dispatchNotification = true
    ): array {
        return DB::transaction(function () use ($invitation, $resender, $ttlHours, $dispatchNotification) {
            $locked = FacilityInvitation::where('id', $invitation->id)->lockForUpdate()->first();

            if (!$locked || $locked->status !== 'pending') {
                throw ValidationException::withMessages([
                    'invitation' => 'Only pending invitations can be resent.',
                ]);
            }

            $newTokenData = static::generateToken();

            $locked->update([
                'token_hash' => $newTokenData['tokenHash'],
                'expires_at' => now()->addHours($ttlHours),
                'updated_at' => now(),
            ]);

            if (class_exists(PlatformAuditService::class)) {
                PlatformAuditService::log(
                    action: 'staff.invitation.resent',
                    gymId: $locked->gym_id,
                    entity: $locked,
                    newValues: [
                        'uuid' => $locked->uuid,
                        'expires_at' => $locked->expires_at->toIso8601String(),
                    ],
                    reason: "Invitation token rotated and resent by {$resender->name}"
                );
            }

            if ($dispatchNotification) {
                DB::afterCommit(function () use ($locked, $newTokenData) {
                    Notification::route('mail', $locked->email)
                        ->notify(new StaffInvitationNotification($locked, $newTokenData['plainText']));
                });
            }

            return [
                'invitation' => $locked,
                'plainTextToken' => $newTokenData['plainText'],
            ];
        });
    }

    /**
     * Revoke a pending invitation, permanently invalidating its token.
     *
     * @throws ValidationException
     */
    public static function revokeInvitation(FacilityInvitation $invitation, User $revoker): FacilityInvitation
    {
        return DB::transaction(function () use ($invitation, $revoker) {
            $locked = FacilityInvitation::where('id', $invitation->id)->lockForUpdate()->first();

            if (!$locked || $locked->status !== 'pending') {
                throw ValidationException::withMessages([
                    'invitation' => 'Only pending invitations can be revoked.',
                ]);
            }

            $locked->update([
                'status' => 'revoked',
                'revoked_at' => now(),
                'revoked_by_user_id' => $revoker->id,
                'updated_at' => now(),
            ]);

            if (class_exists(PlatformAuditService::class)) {
                PlatformAuditService::log(
                    action: 'staff.invitation.revoked',
                    gymId: $locked->gym_id,
                    entity: $locked,
                    oldValues: ['status' => 'pending'],
                    newValues: ['status' => 'revoked', 'revoked_at' => $locked->revoked_at->toIso8601String()],
                    reason: "Invitation revoked by {$revoker->name}"
                );
            }

            return $locked;
        });
    }
}
