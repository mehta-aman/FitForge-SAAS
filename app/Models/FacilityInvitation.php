<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * App\Models\FacilityInvitation
 *
 * @property int $id
 * @property string $uuid
 * @property int $gym_id
 * @property int|null $invited_by_user_id
 * @property string|null $inviter_name_snapshot
 * @property string|null $inviter_email_snapshot
 * @property string $email
 * @property string $role
 * @property string $token_hash
 * @property string $status
 * @property Carbon $expires_at
 * @property Carbon|null $accepted_at
 * @property int|null $accepted_by_user_id
 * @property Carbon|null $revoked_at
 * @property int|null $revoked_by_user_id
 * @property Carbon|null $rejected_at
 * @property array|null $metadata
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Gym $gym
 * @property-read User|null $invitedBy
 * @property-read User|null $acceptedBy
 * @property-read User|null $revokedBy
 */
class FacilityInvitation extends Model
{
    use HasFactory;

    protected $fillable = [
        'uuid',
        'gym_id',
        'invited_by_user_id',
        'inviter_name_snapshot',
        'inviter_email_snapshot',
        'email',
        'role',
        'token_hash',
        'status',
        'expires_at',
        'accepted_at',
        'accepted_by_user_id',
        'revoked_at',
        'revoked_by_user_id',
        'rejected_at',
        'metadata',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'accepted_at' => 'datetime',
        'revoked_at' => 'datetime',
        'rejected_at' => 'datetime',
        'metadata' => 'array',
    ];

    protected static function booted(): void
    {
        static::creating(function (FacilityInvitation $model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
            if ($model->email) {
                $model->email = static::normalizeEmail($model->email);
            }
        });
    }

    /**
     * Authoritative Email Normalization Policy.
     *
     * 1. Trims permitted surrounding whitespace strictly: standard spaces (' ', 0x20),
     *    horizontal tabs ('\t', 0x09), newlines ('\n', 0x0A), and carriage returns ('\r', 0x0D).
     * 2. Form-feed ('\f', 0x0C) is EXCLUDED from permitted whitespace and strictly rejected.
     * 3. Strictly REJECTS any internal whitespace instead of silently stripping it, preventing
     *    an invalid input from mutating into another user's valid identity.
     * 4. Converts to canonical lowercase.
     * 5. Enforces strict RFC email validation.
     * 6. Returns the normalized canonical value to be persisted directly to the database.
     *
     * @throws ValidationException
     */
    public static function normalizeEmail(?string $email): ?string
    {
        if ($email === null) {
            return null;
        }

        $raw = (string) $email;

        // 1. Form-feed ('\f' / \x0C) is strictly prohibited anywhere in input
        if (str_contains($raw, "\f") || str_contains($raw, "\x0C")) {
            throw ValidationException::withMessages([
                'email' => 'The email address contains invalid control characters (form-feed).',
            ]);
        }

        // 2. Trim strictly permitted surrounding whitespace (spaces, tabs, newlines, carriage returns)
        $trimmed = trim($raw, " \t\n\r");

        // 3. Reject ANY internal whitespace (spaces, tabs, newlines, carriage returns, vertical tabs)
        if (preg_match('/\s/', $trimmed)) {
            throw ValidationException::withMessages([
                'email' => 'The email address must not contain internal whitespace.',
            ]);
        }

        // 4. Canonical lowercase conversion
        $canonical = strtolower($trimmed);

        // 5. RFC email format validation
        if (!filter_var($canonical, FILTER_VALIDATE_EMAIL)) {
            throw ValidationException::withMessages([
                'email' => 'The email address must be a valid RFC-compliant email address.',
            ]);
        }

        return $canonical;
    }

    /**
     * Set the email attribute, ensuring canonical normalization.
     */
    public function setEmailAttribute($value): void
    {
        $this->attributes['email'] = static::normalizeEmail($value);
    }

    /**
     * Check if the invitation has expired (now >= expires_at).
     */
    public function isExpired(): bool
    {
        return now()->greaterThanOrEqualTo($this->expires_at);
    }

    /**
     * Check if the invitation is currently pending and unexpired.
     */
    public function isPending(): bool
    {
        return $this->status === 'pending' && !$this->isExpired();
    }

    /**
     * Scope query to only pending, unexpired invitations.
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending')
            ->where('expires_at', '>', now());
    }

    /**
     * Scope query to expired invitations.
     */
    public function scopeExpired(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->where('status', 'expired')
                ->orWhere(function (Builder $sq) {
                    $sq->where('status', 'pending')
                        ->where('expires_at', '<=', now());
                });
        });
    }

    /**
     * Gym facility to which the staff member is invited.
     */
    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class);
    }

    /**
     * User who issued the invitation.
     */
    public function invitedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by_user_id');
    }

    /**
     * User who accepted the invitation.
     */
    public function acceptedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'accepted_by_user_id');
    }

    /**
     * User who revoked the invitation.
     */
    public function revokedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revoked_by_user_id');
    }
}
