import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    History,
    Search,
    Filter,
    Building2,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

interface AuditLogItem {
    id: number;
    gym_id?: number;
    gym_name: string;
    user_name: string;
    actor_role: string;
    impersonated_by_id?: number;
    action: string;
    entity_type: string;
    entity_id?: number;
    ip_address?: string;
    reason?: string;
    old_values?: any;
    new_values?: any;
    created_at: string;
}

interface GymOption {
    id: number;
    name: string;
}

interface AuditLogsProps {
    logs: {
        data: AuditLogItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    gyms: GymOption[];
    actions: string[];
    filters: {
        search: string;
        gym_id: string;
        action: string;
    };
}

export default function SecurityAuditLogs({ logs, gyms, actions, filters }: AuditLogsProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [gymId, setGymId] = useState(filters.gym_id || '');
    const [action, setAction] = useState(filters.action || '');

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        router.get('/super-admin/security/audit-logs', {
            search: search || undefined,
            gym_id: gymId || undefined,
            action: action || undefined,
        }, { preserveState: true });
    };

    return (
        <SuperAdminLayout
            title="Global Security Audit Logs"
            subtitle={`Immutable cross-tenant audit ledger (${logs.total.toLocaleString()} forensic event records)`}
            breadcrumbs={[
                { label: 'Security & System' },
                { label: 'Global Audit Logs' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Global Security Audit Logs"
                    subtitle={`Immutable cross-tenant audit ledger (${logs.total.toLocaleString()} forensic event records)`}
                    icon={History}
                />

                {/* Search & Filter Bar */}
                <GlassCard className="p-4 border border-border">
                    <form onSubmit={handleFilter} className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[220px]">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search by action, IP, or reason..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-background border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                            />
                        </div>

                        <select
                            value={gymId}
                            onChange={(e) => {
                                setGymId(e.target.value);
                                router.get('/super-admin/security/audit-logs', {
                                    search: search || undefined,
                                    gym_id: e.target.value || undefined,
                                    action: action || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-background border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                        >
                            <option value="">All Scopes (Global & Gyms)</option>
                            {gyms.map((g) => (
                                <option key={g.id} value={g.id}>{g.name}</option>
                            ))}
                        </select>

                        <select
                            value={action}
                            onChange={(e) => {
                                setAction(e.target.value);
                                router.get('/super-admin/security/audit-logs', {
                                    search: search || undefined,
                                    gym_id: gymId || undefined,
                                    action: e.target.value || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-background border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                        >
                            <option value="">All Action Types</option>
                            {actions.map((act) => (
                                <option key={act} value={act}>{act}</option>
                            ))}
                        </select>

                        <SquircleButton type="submit" variant="primary" size="md" icon={Filter}>
                            Filter Logs
                        </SquircleButton>
                    </form>
                </GlassCard>

                {/* Table */}
                <GlassCard className="overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                                    <th className="py-2.5 px-4 font-semibold">Actor / User</th>
                                    <th className="py-2.5 px-4 font-semibold">Action</th>
                                    <th className="py-2.5 px-4 font-semibold">Scope / Gym</th>
                                    <th className="py-2.5 px-4 font-semibold">Entity</th>
                                    <th className="py-2.5 px-4 font-semibold">Reason / Note</th>
                                    <th className="py-2.5 px-4 font-semibold">IP Address</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {logs.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                            No audit logs found matching criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    logs.data.map((l) => (
                                        <tr key={l.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground whitespace-nowrap">
                                                {l.created_at}
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <div className="font-medium text-foreground text-xs sm:text-sm">{l.user_name}</div>
                                                <div className="text-[11px] text-muted-foreground">
                                                    {l.actor_role}
                                                    {l.impersonated_by_id && (
                                                        <span className="text-amber-500 ml-1 font-mono font-medium">
                                                            (impersonated by #{l.impersonated_by_id})
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-4 font-mono text-xs font-semibold text-brand-gold">
                                                {l.action}
                                            </td>
                                            <td className="py-2.5 px-4 text-xs sm:text-sm text-foreground font-medium">
                                                <div className="flex items-center gap-1.5">
                                                    <Building2 className="h-3.5 w-3.5 text-brand-gold" />
                                                    {l.gym_name}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground">
                                                {l.entity_type} {l.entity_id && `#${l.entity_id}`}
                                            </td>
                                            <td className="py-2.5 px-4 text-xs text-foreground max-w-xs truncate" title={l.reason || ''}>
                                                {l.reason || '—'}
                                            </td>
                                            <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground">
                                                {l.ip_address || '—'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {logs.last_page > 1 && (
                        <div className="p-4 border-t border-border flex items-center justify-between text-xs sm:text-sm text-muted-foreground">
                            <div>
                                Page {logs.current_page} of {logs.last_page} ({logs.total} records)
                            </div>
                            <div className="flex gap-2">
                                {logs.current_page > 1 && (
                                    <button
                                        onClick={() => router.get('/super-admin/security/audit-logs', {
                                            search: search || undefined,
                                            gym_id: gymId || undefined,
                                            action: action || undefined,
                                            page: logs.current_page - 1,
                                        }, { preserveState: true })}
                                        className="px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground rounded-md flex items-center gap-1 font-medium transition-colors"
                                    >
                                        <ChevronLeft className="h-4 w-4" /> Previous
                                    </button>
                                )}
                                {logs.current_page < logs.last_page && (
                                    <button
                                        onClick={() => router.get('/super-admin/security/audit-logs', {
                                            search: search || undefined,
                                            gym_id: gymId || undefined,
                                            action: action || undefined,
                                            page: logs.current_page + 1,
                                        }, { preserveState: true })}
                                        className="px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground rounded-md flex items-center gap-1 font-medium transition-colors"
                                    >
                                        Next <ChevronRight className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
