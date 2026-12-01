<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Gym;
use App\Models\Package;
use App\Models\SaasInvoice;
use App\Models\User;
use App\Services\PlatformAuditService;
use App\Services\SuperAdminReadService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DataExplorerController extends Controller
{
    /**
     * Display Central Data Management & Tenant Data Inventory.
     * ZERO athlete PII, zero workout logs, zero personal records.
     */
    public function index(Request $request, SuperAdminReadService $readService): Response
    {
        $tenantInventory = $readService->getTenantDataInventory();

        $stats = [
            'total_gyms' => Gym::count(),
            'total_members_aggregate' => User::where('role', 'member')->count(),
            'total_staff_aggregate' => User::whereIn('role', ['manager', 'trainer', 'staff', 'floor_staff'])->count(),
            'total_saas_invoices' => SaasInvoice::count(),
            'total_audit_logs' => AuditLog::withoutTenant()->count(),
            'total_storage_mb' => round((Gym::count() * 15) + (User::where('role', 'member')->count() * 0.05), 2),
        ];

        return Inertia::render('super-admin/data/explorer', [
            'tenantInventory' => $tenantInventory,
            'stats' => $stats,
        ]);
    }

    /**
     * Data export hub view.
     */
    public function exportView(): Response
    {
        return Inertia::render('super-admin/data/export', [
            'stats' => [
                'total_gyms' => Gym::count(),
                'total_members_aggregate' => User::where('role', 'member')->count(),
                'total_saas_invoices' => SaasInvoice::count(),
                'total_audit_logs' => AuditLog::withoutTenant()->count(),
            ],
        ]);
    }

    /**
     * Stream sanitized CSV export of all gym customer organizations.
     * Strictly excludes private member information.
     */
    public function exportGymsCsv(Request $request): StreamedResponse
    {
        PlatformAuditService::log(
            action: 'data.export_gyms_csv',
            gymId: null,
            reason: 'Exported gym organization directory to CSV',
            request: $request
        );

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="fitforge-gyms-' . date('Y-m-d') . '.csv"',
        ];

        return response()->stream(function () {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['ID', 'UUID', 'Name', 'Slug', 'Business Type', 'Email', 'Phone', 'City', 'Status', 'SaaS Plan', 'Created At']);

            Gym::with('saasSubscription.plan')->chunk(100, function ($gyms) use ($handle) {
                foreach ($gyms as $gym) {
                    fputcsv($handle, [
                        $gym->id,
                        $gym->uuid,
                        $gym->name,
                        $gym->slug,
                        $gym->business_type,
                        $gym->email,
                        $gym->phone,
                        $gym->city,
                        $gym->status,
                        $gym->saasSubscription?->plan?->name ?? 'None',
                        $gym->created_at?->toIso8601String(),
                    ]);
                }
            });

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Stream sanitized CSV export of platform audit logs.
     */
    public function exportAuditLogsCsv(Request $request): StreamedResponse
    {
        PlatformAuditService::log(
            action: 'data.export_audit_logs_csv',
            gymId: null,
            reason: 'Exported platform audit logs to CSV',
            request: $request
        );

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="fitforge-audit-logs-' . date('Y-m-d') . '.csv"',
        ];

        return response()->stream(function () {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['ID', 'Gym ID', 'User ID', 'Actor Role', 'Impersonated By ID', 'Action', 'Entity Type', 'Entity ID', 'IP Address', 'Reason', 'Created At']);

            AuditLog::withoutTenant()->orderBy('id', 'desc')->chunk(200, function ($logs) use ($handle) {
                foreach ($logs as $log) {
                    fputcsv($handle, [
                        $log->id,
                        $log->gym_id ?? 'PLATFORM',
                        $log->user_id,
                        $log->actor_role ?? 'unknown',
                        $log->impersonated_by_id ?? 'none',
                        $log->action,
                        $log->entity_type,
                        $log->entity_id,
                        $log->ip_address,
                        $log->reason,
                        $log->created_at?->toIso8601String(),
                    ]);
                }
            });

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Display archived and suspended records for platform lifecycle governance.
     */
    public function archived(): Response
    {
        $suspendedGyms = Gym::where('status', 'suspended')->latest('updated_at')->get(['id', 'name', 'email', 'updated_at']);
        $suspendedUsers = User::where('status', 'suspended')->with('gym:id,name')->latest('updated_at')->get(['id', 'name', 'email', 'role', 'gym_id', 'updated_at']);
        $inactivePackages = Package::withoutTenant()->where('status', 'inactive')->with('gym:id,name')->latest('updated_at')->get(['id', 'package_name', 'gym_id', 'price', 'updated_at']);

        return Inertia::render('super-admin/data/archived', [
            'suspended_gyms' => $suspendedGyms,
            'suspended_users' => $suspendedUsers,
            'inactive_packages' => $inactivePackages,
        ]);
    }

    /**
     * Display Data Retention & Deletion Governance (GDPR / Privacy Compliance).
     */
    public function retention(): Response
    {
        return Inertia::render('super-admin/data/retention', [
            'retention_policy' => [
                'audit_logs_retention_days' => 365 * 7,
                'inactive_accounts_retention_days' => 730,
                'financial_invoices_retention_days' => 365 * 10,
            ],
            'pending_deletions' => [],
        ]);
    }
}
