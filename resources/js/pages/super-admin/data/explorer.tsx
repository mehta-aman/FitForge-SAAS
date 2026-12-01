import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Database,
    Building2,
    Users,
    HardDrive,
    ShieldCheck,
    FileSpreadsheet,
    Archive,
    Clock,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Lock,
    Eye,
    X,
    FileText,
    Activity,
    Layers,
} from 'lucide-react';

interface TenantInventoryItem {
    id: number;
    uuid: string;
    name: string;
    slug: string;
    city: string;
    status: string;
    plan_name: string;
    members_count: number;
    staff_count: number;
    storage_mb: number;
    retention_policy: string;
    last_active: string;
}

interface ExplorerProps {
    tenantInventory: {
        data: TenantInventoryItem[];
        current_page: number;
        last_page: number;
        total: number;
        per_page: number;
    };
    stats: {
        total_gyms: number;
        total_members_aggregate: number;
        total_staff_aggregate: number;
        total_saas_invoices: number;
        total_audit_logs: number;
        total_storage_mb: number;
    };
}

export default function DataExplorer({ tenantInventory, stats }: ExplorerProps) {
    const [selectedTenantCategories, setSelectedTenantCategories] = useState<TenantInventoryItem | null>(null);

    return (
        <SuperAdminLayout
            title="Central Data Management"
            subtitle="Tenant data governance, aggregate inventory, storage metrics, and strict zero-trust athlete privacy controls"
            breadcrumbs={[
                { label: 'Central Data Management' },
                { label: 'Tenant Data Inventory' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Central Data Management & Inventory"
                    subtitle="Multi-tenant data governance workspace. Monitor storage footprint, verify retention policies, and enforce cross-tenant privacy boundaries."
                    icon={Database}
                    actions={
                        <div className="flex items-center gap-2">
                            <Link href="/super-admin/data/export">
                                <SquircleButton variant="outline" size="sm" icon={FileSpreadsheet}>
                                    Export Center
                                </SquircleButton>
                            </Link>
                            <Link href="/super-admin/data/retention">
                                <SquircleButton variant="outline" size="sm" icon={Clock}>
                                    Retention Policies
                                </SquircleButton>
                            </Link>
                        </div>
                    }
                />

                {/* Privacy & Zero-Trust Architecture Guarantee Banner */}
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl flex items-start gap-3.5">
                    <ShieldCheck className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
                    <div className="text-xs text-foreground space-y-1">
                        <div className="font-bold text-emerald-400 uppercase tracking-wider text-[11px]">
                            Zero-Trust Athlete Privacy Guarantee (Strict Boundary)
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                            The SaaS Owner Control Center restricts Super Admin from querying, previewing, or exporting individual athlete fitness profiles, biometrics, body measurements, workout logs, coach notes, or member billing records. All figures displayed below represent aggregated administrative metadata strictly for platform governance and storage accounting.
                        </p>
                    </div>
                </div>

                {/* Sub-Navigation Navigation Pills */}
                <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
                    <Link
                        href="/super-admin/data/explorer"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-brand-red text-white shadow-xs"
                    >
                        Tenant Inventory
                    </Link>
                    <Link
                        href="/super-admin/data/export"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                    >
                        Export Center
                    </Link>
                    <Link
                        href="/super-admin/data/archived"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                    >
                        Suspended & Archived
                    </Link>
                    <Link
                        href="/super-admin/data/retention"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                    >
                        Retention Schedules
                    </Link>
                </div>

                {/* 1. Platform Aggregate Data Footprint KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                    <GlassCard glow="none" className="p-4 border-l-4 border-l-brand-red">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Gym Tenants</div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-foreground mt-1">{stats.total_gyms}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Active facilities</div>
                    </GlassCard>

                    <GlassCard glow="none" className="p-4 border-l-4 border-l-blue-500">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Aggregate Members</div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-blue-400 mt-1">{stats.total_members_aggregate.toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Across all facilities</div>
                    </GlassCard>

                    <GlassCard glow="none" className="p-4 border-l-4 border-l-cyan-500">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Coaches & Staff</div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-cyan-400 mt-1">{stats.total_staff_aggregate.toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Tenant staff accounts</div>
                    </GlassCard>

                    <GlassCard glow="none" className="p-4 border-l-4 border-l-emerald-500">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">SaaS Invoices</div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400 mt-1">{stats.total_saas_invoices.toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">B2B billing records</div>
                    </GlassCard>

                    <GlassCard glow="none" className="p-4 border-l-4 border-l-amber-500">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Audit Trail Logs</div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-amber-400 mt-1">{stats.total_audit_logs.toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Security log events</div>
                    </GlassCard>

                    <GlassCard glow="none" className="p-4 border-l-4 border-l-neutral-500">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Managed Storage</div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-foreground mt-1">{stats.total_storage_mb.toLocaleString()} MB</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Estimated DB indexes</div>
                    </GlassCard>
                </div>

                {/* 2. Tenant Data Inventory Table */}
                <GlassCard className="overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                                <Layers className="h-4 w-4 text-brand-red" />
                                <span>Tenant Data Inventory Directory</span>
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Showing registered gym organizations and their verified data category footprints.
                            </p>
                        </div>
                        <div className="text-xs font-mono text-muted-foreground">
                            {tenantInventory.total} Tenants Indexed
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-3 px-4">Gym Organization</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">SaaS Tier</th>
                                    <th className="py-3 px-4 text-center">Athletes (Agg.)</th>
                                    <th className="py-3 px-4 text-center">Staff (Agg.)</th>
                                    <th className="py-3 px-4">Storage (Est.)</th>
                                    <th className="py-3 px-4">Retention Policy</th>
                                    <th className="py-3 px-4">Last Activity</th>
                                    <th className="py-3 px-4 text-right">Governance Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {tenantInventory.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="py-12 text-center text-muted-foreground">
                                            No gym tenants indexed in the platform.
                                        </td>
                                    </tr>
                                ) : (
                                    tenantInventory.data.map((tenant) => (
                                        <tr key={tenant.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 px-4">
                                                <div className="font-bold text-foreground flex items-center gap-1.5">
                                                    <Building2 className="h-3.5 w-3.5 text-brand-red shrink-0" />
                                                    <span>{tenant.name}</span>
                                                </div>
                                                <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                                                    ID: #{tenant.id} • {tenant.city} • <span className="text-muted-foreground/80">{tenant.slug}.fitforge.com</span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <StatusBadge status={tenant.status} />
                                            </td>
                                            <td className="py-3.5 px-4 font-medium text-foreground">
                                                <span className="text-xs px-2 py-0.5 rounded-md bg-muted text-foreground border border-border">
                                                    {tenant.plan_name}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-mono font-bold text-blue-400">
                                                {tenant.members_count.toLocaleString()}
                                            </td>
                                            <td className="py-3.5 px-4 text-center font-mono font-bold text-cyan-400">
                                                {tenant.staff_count.toLocaleString()}
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-xs text-foreground">
                                                {tenant.storage_mb} MB
                                            </td>
                                            <td className="py-3.5 px-4 text-xs text-muted-foreground">
                                                {tenant.retention_policy}
                                            </td>
                                            <td className="py-3.5 px-4 text-xs font-mono text-muted-foreground">
                                                {tenant.last_active}
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedTenantCategories(tenant)}
                                                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted border border-border transition-colors flex items-center gap-1"
                                                        title="Inspect Data Categories"
                                                    >
                                                        <Eye className="h-3 w-3" /> Categories
                                                    </button>
                                                    <Link
                                                        href={`/super-admin/gyms/${tenant.id}`}
                                                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-brand-red/10 text-brand-red hover:bg-brand-red/20 border border-brand-red/30 transition-colors flex items-center gap-1"
                                                    >
                                                        Workspace <ExternalLink className="h-3 w-3" />
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {tenantInventory.last_page > 1 && (
                        <div className="p-4 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-muted-foreground">
                            <div>
                                Page <span className="font-bold text-foreground">{tenantInventory.current_page}</span> of <span className="font-bold text-foreground">{tenantInventory.last_page}</span> ({tenantInventory.total} total facilities)
                            </div>
                            <div className="flex gap-2">
                                {tenantInventory.current_page > 1 && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        icon={ChevronLeft}
                                        onClick={() => router.get('/super-admin/data/explorer', { page: tenantInventory.current_page - 1 }, { preserveState: true })}
                                    >
                                        Previous
                                    </SquircleButton>
                                )}
                                {tenantInventory.current_page < tenantInventory.last_page && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.get('/super-admin/data/explorer', { page: tenantInventory.current_page + 1 }, { preserveState: true })}
                                    >
                                        Next
                                    </SquircleButton>
                                )}
                            </div>
                        </div>
                    )}
                </GlassCard>
            </div>

            {/* Inspect Tenant Data Categories Modal */}
            {selectedTenantCategories && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                    <GlassCard className="max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                                <h3 className="font-bold text-foreground text-base sm:text-lg">
                                    {selectedTenantCategories.name} — Data Schema & Governance
                                </h3>
                                <p className="text-xs font-mono text-muted-foreground">
                                    UUID: {selectedTenantCategories.uuid} • Facility ID: #{selectedTenantCategories.id}
                                </p>
                            </div>
                            <button onClick={() => setSelectedTenantCategories(null)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div className="p-3 bg-muted/30 rounded-xl border border-border text-xs space-y-2">
                                <div className="font-semibold text-foreground flex items-center gap-1.5">
                                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                                    <span>Tenant Governance Categories & Isolation Enforcements:</span>
                                </div>
                                <ul className="space-y-1.5 text-muted-foreground list-disc list-inside">
                                    <li>
                                        <strong className="text-foreground">Organization Records:</strong> Legal gym entity, tax identifiers, registered address, operational status.
                                    </li>
                                    <li>
                                        <strong className="text-foreground">Administrator & Owner Accounts:</strong> Primary facility operator credentials and authentication logs.
                                    </li>
                                    <li>
                                        <strong className="text-foreground">Staff Account References:</strong> Total {selectedTenantCategories.staff_count} registered coaches and desk personnel.
                                    </li>
                                    <li>
                                        <strong className="text-foreground">Member Registry (Aggregated):</strong> Total {selectedTenantCategories.members_count} athletes under management.
                                    </li>
                                    <li>
                                        <strong className="text-foreground">Exercise Catalog:</strong> Subscribed to Global Master Exercises with local gym custom additions scoped via <code className="font-mono text-brand-red">gym_id</code>.
                                    </li>
                                    <li>
                                        <strong className="text-foreground">Tenant Configuration & Domains:</strong> Subdomain, vanity domain, and branding preferences.
                                    </li>
                                </ul>
                            </div>

                            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs space-y-1 text-rose-300">
                                <div className="font-bold flex items-center gap-1 text-rose-400">
                                    <Lock className="h-3.5 w-3.5" /> Strictly Restricted Tenant Datasets:
                                </div>
                                <p className="leading-relaxed text-[11px] text-muted-foreground">
                                    Under FitForge SaaS Data Isolation Policy, individual athlete workout splits, exercise PRs, body measurements, medical disclosures, turnstile attendance timestamps, and athlete membership cash receipts are quarantined inside tenant boundaries and are inaccessible to Super Admin.
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-between items-center pt-3 border-t border-border">
                            <Link href={`/super-admin/gyms/${selectedTenantCategories.id}`}>
                                <SquircleButton variant="primary" size="sm">
                                    Open Gym Detail Workspace
                                </SquircleButton>
                            </Link>
                            <SquircleButton variant="outline" size="sm" onClick={() => setSelectedTenantCategories(null)}>
                                Close
                            </SquircleButton>
                        </div>
                    </GlassCard>
                </div>
            )}
        </SuperAdminLayout>
    );
}
