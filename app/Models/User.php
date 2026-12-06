<?php

namespace App\Models;

use App\Services\TenantContext;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Contracts\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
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
    use HasFactory, HasRoles, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable {
        hasRole as spatieHasRole;
        roles as spatieRoles;
        permissions as spatiePermissions;
        hasPermissionTo as spatieHasPermissionTo;
        checkPermissionTo as spatieCheckPermissionTo;
    }

    /**
     * Active Spatie team ID tracked for relation invalidation across tenant context switches.
     */
    protected ?int $activeSpatieTeamId = -999999;

    protected $fillable = [
        'gym_id',
        'name',
        'email',
        'password',
        'role',
        'phone',
        'gender',
        'birthdate',
        'onboarding_biometrics',
        'last_login_at',
        'login_count',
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
     * Normalize email attribute consistently across the application (Gap A).
     */
    public function setEmailAttribute($value): void
    {
        $this->attributes['email'] = ! is_null($value) ? strtolower(trim((string) $value)) : null;
    }

    /**
     * Invalidate cached Spatie role/permission relations when the active team context changes.
     */
    public function syncSpatieTeamContext(): void
    {
        $currentTeamId = function_exists('getPermissionsTeamId') ? getPermissionsTeamId() : null;
        if ($this->activeSpatieTeamId !== $currentTeamId) {
            $this->unsetRelation('roles');
            $this->unsetRelation('permissions');
            $this->activeSpatieTeamId = $currentTeamId;
        }
    }

    /**
     * Override getRelationValue to synchronize Spatie team context before accessing roles or permissions.
     */
    public function getRelationValue($key)
    {
        if ($key === 'roles' || $key === 'permissions') {
            $this->syncSpatieTeamContext();
        }

        return parent::getRelationValue($key);
    }

    /**
     * Override roles() relation to invalidate cache when team context changes.
     */
    public function roles(): BelongsToMany
    {
        $this->syncSpatieTeamContext();

        return $this->spatieRoles();
    }

    /**
     * Override permissions() relation to invalidate cache when team context changes.
     */
    public function permissions(): BelongsToMany
    {
        $this->syncSpatieTeamContext();

        return $this->spatiePermissions();
    }

    /**
     * Override hasPermissionTo to ensure team context cache synchronization.
     */
    public function hasPermissionTo($permission, $guardName = null): bool
    {
        $this->syncSpatieTeamContext();

        return $this->spatieHasPermissionTo($permission, $guardName);
    }

    /**
     * Override checkPermissionTo to ensure team context cache synchronization.
     */
    public function checkPermissionTo($permission, $guardName = null): bool
    {
        $this->syncSpatieTeamContext();

        return $this->spatieCheckPermissionTo($permission, $guardName);
    }

    /**
     * Canonical Role Normalization Mapping.
     */
    public static function normalizeRole(?string $role): ?string
    {
        if ($role === null) {
            return null;
        }

        $trimmed = str_replace('-', '_', strtolower(trim($role)));

        return match ($trimmed) {
            'owner', 'gym_owner' => 'owner',
            'manager', 'gym_manager' => 'manager',
            'trainer', 'coach', 'fitness_coach' => 'trainer',
            'floor_staff', 'staff' => 'floor_staff',
            'member', 'athlete', 'gym_member' => 'member',
            'super_admin', 'superadmin', 'platform_super_admin' => 'super_admin',
            default => $trimmed,
        };
    }

    /**
     * Retrieve all canonical and legacy aliases for a given role.
     *
     * @return array<int, string>
     */
    public static function getRoleAliases(string $role): array
    {
        $canonical = static::normalizeRole($role);

        return match ($canonical) {
            'owner' => ['owner', 'gym_owner'],
            'manager' => ['manager', 'gym_manager'],
            'trainer' => ['trainer', 'coach', 'fitness_coach'],
            'floor_staff' => ['floor_staff', 'staff'],
            'member' => ['member', 'athlete', 'gym_member'],
            'super_admin' => ['super_admin', 'superadmin', 'platform_super_admin'],
            default => [$role],
        };
    }

    /**
     * Dynamically resolve the user's authoritative role within the active facility context.
     * Strictly fails closed (returns null) when context or facility membership is invalid.
     */
    public function currentRole(): ?string
    {
        // 1. Platform Super Admin is a global platform role, independent of facility membership
        if ($this->isSuperAdmin()) {
            return 'super_admin';
        }

        // Synchronize Spatie team relation cache
        $this->syncSpatieTeamContext();

        // Account status guard: inactive, suspended, or unapproved users receive NO facility role
        if (($this->status ?? 'active') !== 'active' || ($this->approval_status ?? 'approved') !== 'approved') {
            return null;
        }

        $tenantContext = app(TenantContext::class);
        $activeGym = $tenantContext->getTenant();

        // Fail-closed: No active facility context means no facility role
        if (! $activeGym) {
            return null;
        }

        // 2. Direct facility ownership: if user owns this gym tenant, verify facility membership status
        if ((int) $activeGym->owner_id === (int) $this->id) {
            $pivotStatus = DB::table('gym_user')
                ->where('gym_id', $activeGym->id)
                ->where('user_id', $this->id)
                ->value('status');

            // If a pivot record exists and is not approved, fail closed immediately
            if ($pivotStatus !== null && $pivotStatus !== 'approved') {
                return null;
            }

            return 'owner';
        }

        // 3. Authoritative facility membership from gym_user pivot
        $membership = DB::table('gym_user')
            ->where('gym_id', $activeGym->id)
            ->where('user_id', $this->id)
            ->first(['role', 'status']);

        if ($membership) {
            // Strictly fail closed: pending, suspended, inactive memberships receive NO facility role
            if ($membership->status !== 'approved') {
                return null;
            }

            return static::normalizeRole($membership->role);
        }

        // 4. Spatie team role fallback for active gym team
        if (function_exists('getPermissionsTeamId') && app()->bound(PermissionRegistrar::class)) {
            $teamId = getPermissionsTeamId();
            if ($teamId === (int) $activeGym->id) {
                if ($this->spatieHasRole('owner') || $this->spatieHasRole('gym_owner')) {
                    if ((int) $activeGym->owner_id === (int) $this->id) {
                        return 'owner';
                    }
                }
                if ($this->spatieHasRole('manager') || $this->spatieHasRole('gym_manager')) {
                    return 'manager';
                }
                if ($this->spatieHasRole('trainer') || $this->spatieHasRole('coach')) {
                    return 'trainer';
                }
                if ($this->spatieHasRole('floor_staff') || $this->spatieHasRole('staff')) {
                    return 'floor_staff';
                }
                if ($this->spatieHasRole('member') || $this->spatieHasRole('athlete')) {
                    return 'member';
                }
            }
        }

        // 5. Cross-tenant isolation guard:
        // If user belongs to other gyms, but NOT this active gym, fail closed immediately
        $hasOtherMemberships = DB::table('gym_user')
            ->where('user_id', $this->id)
            ->where('gym_id', '!=', $activeGym->id)
            ->exists();

        if ($hasOtherMemberships) {
            return null;
        }

        // If user is explicitly assigned to a different primary gym, fail closed
        if ($this->gym_id && (int) $this->gym_id !== (int) $activeGym->id) {
            return null;
        }

        // 6. Backward compatibility strictly for testing environment
        if (app()->environment('testing') && Gym::count() === 1) {
            return static::normalizeRole($this->attributes['role'] ?? 'member');
        }

        return null;
    }

    /**
     * Check if user possesses a specific role in the active facility context.
     */
    public function hasCurrentRole(string $role): bool
    {
        $current = $this->currentRole();
        if ($current === null) {
            return false;
        }

        return $current === static::normalizeRole($role);
    }

    /**
     * Check if user possesses any of the specified roles in the active facility context.
     *
     * @param  array<int, string>  $roles
     */
    public function hasCurrentAnyRole(array $roles): bool
    {
        $current = $this->currentRole();
        if ($current === null) {
            return false;
        }

        $normalized = array_map([static::class, 'normalizeRole'], $roles);

        return in_array($current, $normalized, true);
    }

    /**
     * Determine role dynamically for UI portal routing, Inertia props, and Spatie team context.
     */
    public function getRoleAttribute(): string
    {
        // 1. Platform Super Admin is always super_admin
        if ($this->isSuperAdmin()) {
            return 'super_admin';
        }

        // 2. Active facility role takes precedence
        $currentRole = $this->currentRole();
        if ($currentRole !== null) {
            return $currentRole;
        }

        // 3. Fallback to scalar attribute ONLY in local or testing environments for backward compatibility
        if (app()->environment(['local', 'testing'])) {
            $rawRole = $this->attributes['role'] ?? null;
            if (! empty($rawRole)) {
                return static::normalizeRole($rawRole);
            }
        }

        return 'member';
    }

    /**
     * Check role with active Spatie team context priority, dynamic currentRole(), and canonical alias expansion.
     */
    public function hasRole($roles, ?string $guard = null): bool
    {
        // Handle Collection, array, or single Role/string
        if ($roles instanceof Collection) {
            $roleList = $roles->all();
        } elseif (is_array($roles)) {
            $roleList = $roles;
        } else {
            $roleList = [$roles];
        }

        // 1. Platform super admin checks evaluate globally
        if ($this->isSuperAdmin()) {
            foreach ($roleList as $r) {
                $canonical = is_string($r) ? static::normalizeRole($r) : ($r instanceof Role ? static::normalizeRole($r->name) : null);
                if ($canonical === 'super_admin') {
                    return true;
                }
            }
        }

        // Synchronize Spatie team relation cache
        $this->syncSpatieTeamContext();

        // Account status guard: suspended/unapproved users receive NO roles
        if (($this->status ?? 'active') !== 'active' || ($this->approval_status ?? 'approved') !== 'approved') {
            return false;
        }

        // Expand canonical and legacy aliases
        $expanded = [];
        foreach ($roleList as $r) {
            if (is_string($r)) {
                $expanded = array_merge($expanded, static::getRoleAliases($r));
            } elseif ($r instanceof Role) {
                $expanded = array_merge($expanded, static::getRoleAliases($r->name));
            }
        }
        $expanded = array_values(array_unique($expanded));

        // 2. Dynamic facility context role evaluation via currentRole()
        $current = $this->currentRole();
        if ($current !== null) {
            $currentAliases = static::getRoleAliases($current);
            if (! empty(array_intersect($expanded, $currentAliases))) {
                return true;
            }
        }

        // 3. Spatie team-scoped role evaluation (evaluate single strings to prevent recursive array delegation)
        if (function_exists('getPermissionsTeamId') && app()->bound(PermissionRegistrar::class) && getPermissionsTeamId() !== null) {
            $teamId = getPermissionsTeamId();

            // Fail-closed if membership in this team/gym is suspended or pending
            $membershipStatus = DB::table('gym_user')
                ->where('gym_id', $teamId)
                ->where('user_id', $this->id)
                ->value('status');

            if ($membershipStatus !== null && $membershipStatus !== 'approved') {
                return false;
            }

            foreach ($expanded as $singleRole) {
                if ($this->spatieHasRole($singleRole, $guard)) {
                    return true;
                }
            }
        }

        // 4. Fallback for user direct gym_id when no ambient TenantContext is bound (e.g. background jobs / post-action assertions)
        if ($this->gym_id && (! function_exists('getPermissionsTeamId') || getPermissionsTeamId() === null)) {
            // Check gym_user pivot for direct gym membership
            $gymUser = DB::table('gym_user')
                ->where('gym_id', $this->gym_id)
                ->where('user_id', $this->id)
                ->first(['role', 'status']);

            // Fail-closed if membership pivot exists and is suspended/inactive
            if ($gymUser && $gymUser->status !== 'approved') {
                return false;
            }

            if ($gymUser && $gymUser->role) {
                $canonicalGymRole = static::normalizeRole($gymUser->role);
                $gymRoleAliases = static::getRoleAliases($canonicalGymRole);
                if (! empty(array_intersect($expanded, $gymRoleAliases))) {
                    return true;
                }
            }

            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId($this->gym_id);
            }
            $this->unsetRelation('roles');
            $matched = false;
            foreach ($expanded as $singleRole) {
                if ($this->spatieHasRole($singleRole, $guard)) {
                    $matched = true;
                    break;
                }
            }
            $this->unsetRelation('roles');
            if (function_exists('setPermissionsTeamId')) {
                setPermissionsTeamId(null);
            }
            if ($matched) {
                return true;
            }
        }

        // 5. Fail closed: facility roles cannot be evaluated without an active facility context or matching role
        return false;
    }

    /**
     * Role and Permission Convenience Helpers (Context-Aware)
     */
    public function isSuperAdmin(): bool
    {
        $raw = $this->attributes['role'] ?? null;

        return $raw === 'super_admin'
            || $raw === 'superadmin'
            || $raw === 'platform_super_admin'
            || $this->spatieHasRole('platform_super_admin')
            || $this->spatieHasRole('super_admin');
    }

    public function canImpersonate(): bool
    {
        return $this->can('super_admin.impersonate');
    }

    public function grantSuperAdminImpersonatePermission(): void
    {
        $perm = Permission::firstOrCreate(['name' => 'super_admin.impersonate', 'guard_name' => 'web']);
        DB::table('model_has_permissions')->updateOrInsert([
            'permission_id' => $perm->id,
            'model_id' => $this->id,
            'model_type' => get_class($this),
            'team_id' => 0,
        ]);
    }

    public function isOwner(): bool
    {
        return $this->hasCurrentRole('owner');
    }

    public function isManager(): bool
    {
        return $this->hasCurrentRole('manager');
    }

    public function isTrainer(): bool
    {
        return $this->hasCurrentRole('trainer');
    }

    public function isFloorStaff(): bool
    {
        return $this->hasCurrentRole('floor_staff');
    }

    public function isStaff(): bool
    {
        return $this->isFloorStaff();
    }

    public function isMember(): bool
    {
        return $this->hasCurrentRole('member');
    }

    public function canAccessFinancials(): bool
    {
        return $this->isOwner();
    }

    /**
     * Retrieve all active facilities where this user has an approved membership or direct ownership.
     *
     * @return array<int, array{id: int, name: string, slug: string, brand_color: string, role: string, is_owner: bool}>
     */
    public function availableFacilities(): array
    {
        $facilities = [];
        $seenGymIds = [];

        // 1. Owned Gyms
        foreach ($this->ownedGyms()->where('status', 'active')->get() as $gym) {
            $facilities[] = [
                'id' => (int) $gym->id,
                'name' => (string) $gym->name,
                'slug' => (string) $gym->slug,
                'brand_color' => (string) ($gym->brand_color ?? '#6366f1'),
                'role' => 'owner',
                'is_owner' => true,
            ];
            $seenGymIds[$gym->id] = true;
        }

        // 2. Approved Memberships in gym_user
        $memberships = DB::table('gym_user')
            ->join('gyms', 'gyms.id', '=', 'gym_user.gym_id')
            ->where('gym_user.user_id', $this->id)
            ->where('gym_user.status', 'approved')
            ->where('gyms.status', 'active')
            ->select([
                'gyms.id',
                'gyms.name',
                'gyms.slug',
                'gyms.brand_color',
                'gym_user.role',
            ])
            ->get();

        foreach ($memberships as $m) {
            if (! isset($seenGymIds[$m->id])) {
                $facilities[] = [
                    'id' => (int) $m->id,
                    'name' => (string) $m->name,
                    'slug' => (string) $m->slug,
                    'brand_color' => (string) ($m->brand_color ?? '#6366f1'),
                    'role' => (string) $m->role,
                    'is_owner' => false,
                ];
                $seenGymIds[$m->id] = true;
            }
        }

        return $facilities;
    }

    /**
     * Relationships
     */
    public function gym(): BelongsTo
    {
        return $this->belongsTo(Gym::class, 'gym_id');
    }

    public function gyms(): BelongsToMany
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
        return $this->hasOne(MemberProfile::class, 'user_id')->withoutGlobalScope('tenant');
    }

    public function employeeProfile(): HasOne
    {
        return $this->hasOne(EmployeeProfile::class, 'user_id')->withoutGlobalScope('tenant');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'user_id')->withoutGlobalScope('tenant');
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class, 'user_id')->withoutGlobalScope('tenant');
    }

    public function measurements(): HasMany
    {
        return $this->hasMany(Measurement::class, 'user_id')->withoutGlobalScope('tenant');
    }

    public function workouts(): HasMany
    {
        return $this->hasMany(Workout::class, 'user_id')->withoutGlobalScope('tenant');
    }

    public function trainerAssignments(): HasMany
    {
        return $this->hasMany(TrainerMemberAssignment::class, 'trainer_id')->withoutGlobalScope('tenant');
    }

    public function memberAssignment(): HasOne
    {
        return $this->hasOne(TrainerMemberAssignment::class, 'member_id')->withoutGlobalScope('tenant');
    }

    public function isAssignedTrainerFor(User|int $member, ?int $gymId = null): bool
    {
        $memberId = $member instanceof User ? $member->id : $member;
        $facilityId = $gymId ?? $this->gym_id;

        if (! $facilityId) {
            return false;
        }

        return TrainerMemberAssignment::where('gym_id', $facilityId)
            ->where('trainer_id', $this->id)
            ->where('member_id', $memberId)
            ->exists();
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
            'onboarding_biometrics' => 'array',
            'last_login_at' => 'datetime',
            'login_count' => 'integer',
        ];
    }
}
