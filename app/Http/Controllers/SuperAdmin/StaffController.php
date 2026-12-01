<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Gym;
use App\Models\User;
use App\Services\PlatformAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    /**
     * Display all gym staff, coaches, managers and trainers across all facilities.
     */
    public function index(Request $request): Response
    {
        $search = $request->query('search', '');
        $gymId = $request->query('gym_id', '');
        $role = $request->query('role', '');

        $query = User::whereIn('role', ['trainer', 'staff', 'manager'])
            ->with(['gym'])
            ->latest('id');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if (!empty($gymId)) {
            $query->where('gym_id', $gymId);
        }

        if (!empty($role)) {
            $query->where('role', $role);
        }

        $staff = $query->paginate(20)->withQueryString()->through(fn ($s) => [
            'id' => $s->id,
            'name' => $s->name,
            'email' => $s->email,
            'phone' => $s->phone,
            'role' => $s->role,
            'status' => $s->status,
            'gym_id' => $s->gym_id,
            'gym_name' => $s->gym?->name ?? 'Unassigned',
            'designation' => ucfirst($s->role),
            'specialization' => 'General Fitness',
            'created_at' => $s->created_at ? $s->created_at->format('d M Y') : 'N/A',
        ]);

        $gyms = Gym::where('status', 'active')->get(['id', 'name']);

        return Inertia::render('super-admin/staff/index', [
            'staff' => $staff,
            'gyms' => $gyms,
            'filters' => [
                'search' => $search,
                'gym_id' => $gymId,
                'role' => $role,
            ],
        ]);
    }

    /**
     * Update staff member's administrative status.
     */
    public function update(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:255|unique:users,email,' . $user->id,
            'phone' => 'nullable|string|max:30',
            'role' => 'required|string|in:trainer,staff,manager',
            'status' => 'required|string|in:active,inactive,suspended',
        ]);

        $old = $user->only(['name', 'email', 'phone', 'role', 'status']);
        $user->update($validated);

        PlatformAuditService::log(
            action: 'staff.updated',
            gymId: $user->gym_id,
            entity: $user,
            oldValues: $old,
            newValues: $validated,
            reason: 'Administrative staff modification by Super Admin',
            request: $request
        );

        return back()->with('status', "Staff member '{$user->name}' updated.");
    }
}
