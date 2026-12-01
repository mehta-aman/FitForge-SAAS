<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Gym;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MemberController extends Controller
{
    /**
     * Display Tenant Member Data Inventory (Administrative Identifiers Only).
     * Strictly zero fitness data, zero biometrics, zero emergency contacts, zero financial dues.
     */
    public function index(Request $request): Response
    {
        $search = trim($request->query('search', ''));
        $gymId = $request->query('gym_id', '');

        $query = User::where('role', 'member')
            ->with('gym:id,name,slug')
            ->latest('id');

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('id', $search)
                  ->orWhereHas('gym', fn ($gymQ) => $gymQ->where('name', 'like', "%{$search}%"));
            });
        }

        if (!empty($gymId)) {
            $query->where('gym_id', $gymId);
        }

        $members = $query->paginate(20)->withQueryString()->through(fn ($m) => [
            'id' => $m->id,
            'reference_id' => 'MBR-' . str_pad((string) $m->id, 5, '0', STR_PAD_LEFT),
            'gym_id' => $m->gym_id,
            'gym_name' => $m->gym?->name ?? 'Unassigned Facility',
            'status' => $m->status ?? 'active',
            'created_at' => $m->created_at ? $m->created_at->format('d M Y') : 'N/A',
        ]);

        $gyms = Gym::where('status', 'active')->get(['id', 'name', 'slug']);

        return Inertia::render('super-admin/members/index', [
            'members' => $members,
            'gyms' => $gyms,
            'filters' => [
                'search' => $search,
                'gym_id' => $gymId,
            ],
        ]);
    }

    /**
     * Detail view blocked: Zero-trust privacy boundary.
     * Super Admin must never inspect individual member fitness records or PII.
     */
    public function show(User $user)
    {
        abort(403, 'Access Restricted: Super Admins are prohibited from inspecting individual member personal, fitness, biometric, or medical information.');
    }

    /**
     * Member pass ledger redirected: Super Admin does not manage individual athlete pass sales.
     */
    public function memberships(Request $request)
    {
        return redirect()->route('super-admin.data.explorer')
            ->with('status', 'Athlete pass records are managed at the facility tenant level.');
    }
}
