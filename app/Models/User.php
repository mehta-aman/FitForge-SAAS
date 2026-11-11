<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Traits\HasRoles;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string $role
 * @property string|null $phone
 * @property string|null $avatar_url
 * @property string $status
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable, HasRoles;

    protected $fillable = [
        'gym_id',
        'name',
        'email',
        'password',
        'role',
        'phone',
        'gender',
        'birthdate',
        'avatar_url',
        'status',
        'approval_status',
        'email_verified_at',
    ];

    protected $hidden = [
        'password',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'remember_token',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var array<int, string>
     */
    protected $appends = ['role'];

    /**
     * Determine role dynamically for UI portal routing and Spatie team context.
     */
    public function getRoleAttribute(): string
    {
        $rawRole = $this->attributes['role'] ?? null;
        if (!empty($rawRole)) {
            return $rawRole;
        }

        if (str_contains($this->email, 'superadmin') || str_contains($this->email, 'admin@fitforge')) {
            return 'super_admin';
        }
        if (str_contains($this->email, 'manager')) {
            return 'manager';
        }
        if (str_contains($this->email, 'trainer') || str_contains($this->email, 'coach')) {
            return 'trainer';
        }
        if (str_contains($this->email, 'member') || str_contains($this->email, 'atul') || str_contains($this->email, 'alex') || str_contains($this->email, 'elena')) {
            return 'member';
        }

        return 'owner';
    }

    /**
     * Role and Permission Convenience Helpers (Spatie Team-Aware)
     */
    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin' || str_contains($this->email, 'superadmin');
    }

    public function isOwner(): bool
    {
        return $this->isSuperAdmin() || $this->role === 'owner' || $this->hasRole('gym_owner');
    }

    public function isManager(): bool
    {
        return $this->role === 'manager' || $this->hasRole('gym_manager');
    }

    public function isTrainer(): bool
    {
        return $this->role === 'trainer' || $this->hasRole('trainer');
    }

    public function isStaff(): bool
    {
        return $this->role === 'floor_staff' || $this->role === 'staff' || $this->hasRole('floor_staff');
    }

    public function isMember(): bool
    {
        return $this->role === 'member' || $this->hasRole('member');
    }

    public function canAccessFinancials(): bool
    {
        return $this->isOwner();
    }

    /**
     * Relationships
     */
    public function gym(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function gyms(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Gym::class, 'gym_user')
            ->withPivot('role', 'status', 'joined_at')
            ->withTimestamps();
    }

    public function ownedGyms(): HasMany
    {
        return $this->hasMany(Gym::class, 'owner_id');
    }

    public function memberProfile(): HasOne
    {
        return $this->hasOne(MemberProfile::class, 'user_id');
    }

    public function employeeProfile(): HasOne
    {
        return $this->hasOne(EmployeeProfile::class, 'user_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'user_id');
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class, 'user_id');
    }

    public function measurements(): HasMany
    {
        return $this->hasMany(Measurement::class, 'user_id');
    }

    public function workouts(): HasMany
    {
        return $this->hasMany(Workout::class, 'user_id');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }
}
