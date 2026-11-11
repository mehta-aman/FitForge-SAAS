<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class SuperAdminController extends Controller
{
    /**
     * Display the Platform Super Admin Gyms management dashboard.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized. Platform Super Admin credentials required.');
        }

        $pendingGyms = Gym::where('status', 'pending')
            ->with('owner')
            ->latest()
            ->get()
            ->map(fn ($g) => [
                'id' => $g->id,
                'name' => $g->name,
                'slug' => $g->slug,
                'brand_color' => $g->brand_color,
                'currency_symbol' => $g->currency_symbol,
                'address' => $g->address,
                'phone' => $g->phone,
                'email' => $g->email,
                'created_at' => $g->created_at->format('d M Y, h:i A'),
                'owner' => $g->owner ? [
                    'id' => $g->owner->id,
                    'name' => $g->owner->name,
                    'email' => $g->owner->email,
                    'phone' => $g->owner->phone,
                ] : null,
                'min_initial_payment_type' => $g->min_initial_payment_type,
                'min_initial_payment_val' => (float) $g->min_initial_payment_val,
            ]);

        $activeGyms = Gym::where('status', 'active')
            ->with('owner')
            ->withCount(['users', 'bookings'])
            ->latest()
            ->get()
            ->map(fn ($g) => [
                'id' => $g->id,
                'name' => $g->name,
                'slug' => $g->slug,
                'brand_color' => $g->brand_color,
                'currency_symbol' => $g->currency_symbol,
                'qr_token' => $g->qr_token,
                'users_count' => $g->users_count,
                'bookings_count' => $g->bookings_count,
                'created_at' => $g->created_at->format('d M Y'),
                'owner' => $g->owner ? [
                    'name' => $g->owner->name,
                    'email' => $g->owner->email,
                ] : null,
            ]);

        $stats = [
            'total_gyms' => Gym::count(),
            'active_gyms' => Gym::where('status', 'active')->count(),
            'pending_applications' => $pendingGyms->count(),
            'total_platform_users' => User::count(),
        ];

        return Inertia::render('super-admin/gyms', [
            'pendingGyms' => $pendingGyms,
            'activeGyms' => $activeGyms,
            'stats' => $stats,
        ]);
    }

    /**
     * Approve and automatically provision a gym tenant.
     */
    public function approve(Request $request, Gym $gym)
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        DB::transaction(function () use ($gym, $user, $request) {
            // 1. Activate Gym
            $gym->update([
                'status' => 'active',
            ]);

            // 2. Approve Owner
            if ($gym->owner) {
                $gym->owner->update([
                    'approval_status' => 'approved',
                ]);
            }

            // 3. Update gym_user pivot
            DB::table('gym_user')
                ->where('gym_id', $gym->id)
                ->where('user_id', $gym->owner_id)
                ->update(['status' => 'approved']);

            // 4. Provision Spatie Team Roles
            setPermissionsTeamId($gym->id);

            $roleOwner = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_owner', 'guard_name' => 'web']);
            $roleManager = Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'gym_manager', 'guard_name' => 'web']);
            Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'trainer', 'guard_name' => 'web']);
            Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'floor_staff', 'guard_name' => 'web']);
            Role::firstOrCreate(['team_id' => $gym->id, 'name' => 'member', 'guard_name' => 'web']);

            // Sync all permissions to owner
            $permissions = Permission::all();
            $roleOwner->syncPermissions($permissions);

            // Assign owner role to the owner user
            if ($gym->owner) {
                $gym->owner->assignRole($roleOwner);
            }

            // 5. Immutable Audit Log
            AuditLog::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'action' => 'tenant.approved',
                'auditable_type' => Gym::class,
                'auditable_id' => $gym->id,
                'old_values' => ['status' => 'pending'],
                'new_values' => ['status' => 'active'],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);
        });

        return back()->with('status', "Tenant '{$gym->name}' has been successfully approved, provisioned, and activated.");
    }

    /**
     * Reject or suspend a gym application.
     */
    public function reject(Request $request, Gym $gym)
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            abort(403, 'Unauthorized.');
        }

        $reason = $request->input('reason', 'Application did not meet onboarding requirements.');

        DB::transaction(function () use ($gym, $user, $reason, $request) {
            $gym->update([
                'status' => 'suspended',
            ]);

            if ($gym->owner) {
                $gym->owner->update([
                    'approval_status' => 'rejected',
                ]);
            }

            AuditLog::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'action' => 'tenant.rejected',
                'auditable_type' => Gym::class,
                'auditable_id' => $gym->id,
                'old_values' => ['status' => 'pending'],
                'new_values' => ['status' => 'suspended', 'reason' => $reason],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);
        });

        return back()->with('status', "Tenant application for '{$gym->name}' has been rejected.");
    }
}
