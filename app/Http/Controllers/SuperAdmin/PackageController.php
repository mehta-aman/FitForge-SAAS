<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Gym;
use App\Models\Package;
use App\Services\PlatformAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PackageController extends Controller
{
    /**
     * Display all gym membership packages across all facilities.
     */
    public function index(Request $request): Response
    {
        $search = $request->query('search', '');
        $gymId = $request->query('gym_id', '');
        $status = $request->query('status', '');

        $query = Package::withoutTenant()->with(['gym', 'category'])->withCount('bookings')->latest('id');

        if (!empty($search)) {
            $query->where('package_name', 'like', "%{$search}%");
        }

        if (!empty($gymId)) {
            $query->where('gym_id', $gymId);
        }

        if (!empty($status)) {
            $query->where('status', $status);
        }

        $packages = $query->paginate(20)->withQueryString()->through(fn ($p) => [
            'id' => $p->id,
            'package_name' => $p->package_name,
            'gym_id' => $p->gym_id,
            'gym_name' => $p->gym?->name ?? 'Global/All',
            'package_type' => $p->package_type,
            'duration_days' => $p->duration_days,
            'price' => (float) $p->price,
            'status' => $p->status,
            'description' => $p->description,
            'category' => $p->category?->category_name ?? 'General',
            'active_subscribers' => $p->bookings_count,
            'created_at' => $p->created_at ? $p->created_at->format('d M Y') : 'N/A',
        ]);

        $gyms = Gym::where('status', 'active')->get(['id', 'name']);

        return Inertia::render('super-admin/packages/index', [
            'packages' => $packages,
            'gyms' => $gyms,
            'filters' => [
                'search' => $search,
                'gym_id' => $gymId,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Update package catalog entry without modifying existing member booking agreements.
     */
    public function update(Request $request, Package $package): RedirectResponse
    {
        $validated = $request->validate([
            'package_name' => 'required|string|max:150',
            'price' => 'required|numeric|min:0',
            'duration_days' => 'required|integer|min:1',
            'status' => 'required|string|in:active,inactive',
            'description' => 'nullable|string',
        ]);

        $old = $package->only(['package_name', 'price', 'duration_days', 'status', 'description']);
        $package->update($validated);

        PlatformAuditService::log(
            action: 'package.updated',
            gymId: $package->gym_id,
            entity: $package,
            oldValues: $old,
            newValues: $validated,
            reason: 'Administrative catalog price/status modification by Super Admin (does not alter existing contracts)',
            request: $request
        );

        return back()->with('status', "Package '{$package->package_name}' updated successfully.");
    }
}
