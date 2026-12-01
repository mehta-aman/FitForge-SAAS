import React, { useState } from 'react';
import { router, Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    LifeBuoy,
    Search,
    Filter,
    Building2,
    Eye,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
    CheckCircle2,
    Clock,
} from 'lucide-react';

interface TicketItem {
    id: number;
    ticket_number: string;
    subject: string;
    gym_id: number;
    gym_name: string;
    creator_name: string;
    assigned_name: string;
    category: string;
    priority: string;
    status: string;
    created_at: string;
}

interface TicketsProps {
    tickets: {
        data: TicketItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    counts: {
        total: number;
        open: number;
        in_progress: number;
        resolved: number;
    };
    filters: {
        status: string;
        priority: string;
        category: string;
        search: string;
    };
}

export default function SupportTicketsIndex({ tickets, counts, filters }: TicketsProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [priority, setPriority] = useState(filters.priority || '');
    const [category, setCategory] = useState(filters.category || '');

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        router.get('/super-admin/customer/tickets', {
            search: search || undefined,
            status: status || undefined,
            priority: priority || undefined,
            category: category || undefined,
        }, { preserveState: true });
    };

    return (
        <SuperAdminLayout
            title="Customer Support Tickets"
            subtitle="Centralized tenant support desk and ticketing operations"
            breadcrumbs={[
                { label: 'Customer Operations' },
                { label: 'Support Tickets' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Customer Support Tickets"
                    subtitle="Centralized tenant support desk and ticketing operations"
                    icon={LifeBuoy}
                />

                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <GlassCard className="p-4 sm:p-5 min-h-[110px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Inquiries</span>
                            <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                                <LifeBuoy className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-foreground mt-2">{counts.total}</div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[110px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-500">Open Tickets</span>
                            <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
                                <Clock className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-amber-500 mt-2">{counts.open}</div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[110px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500">In Progress</span>
                            <div className="h-8 w-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                                <AlertCircle className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-indigo-500 mt-2">{counts.in_progress}</div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[110px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">Resolved</span>
                            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                <CheckCircle2 className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-500 mt-2">{counts.resolved}</div>
                    </GlassCard>
                </div>

                {/* Filter Bar */}
                <GlassCard className="p-4 border border-border">
                    <form onSubmit={handleFilter} className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[220px]">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search ticket #, subject, or gym..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-background border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                            />
                        </div>

                        <select
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                router.get('/super-admin/customer/tickets', {
                                    search: search || undefined,
                                    status: e.target.value || undefined,
                                    priority: priority || undefined,
                                    category: category || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-background border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                        >
                            <option value="">All Statuses</option>
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                            <option value="closed">Closed</option>
                        </select>

                        <select
                            value={priority}
                            onChange={(e) => {
                                setPriority(e.target.value);
                                router.get('/super-admin/customer/tickets', {
                                    search: search || undefined,
                                    status: status || undefined,
                                    priority: e.target.value || undefined,
                                    category: category || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-background border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                        >
                            <option value="">All Priorities</option>
                            <option value="critical">Critical</option>
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                        </select>

                        <SquircleButton type="submit" variant="primary" size="md" icon={Filter}>
                            Filter Tickets
                        </SquircleButton>
                    </form>
                </GlassCard>

                {/* Tickets Table */}
                <GlassCard className="overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-foreground">
                            <thead className="bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-3.5 px-5 font-semibold">Ticket #</th>
                                    <th className="py-3.5 px-5 font-semibold">Subject & Customer</th>
                                    <th className="py-3.5 px-5 font-semibold">Facility / Gym</th>
                                    <th className="py-3.5 px-5 font-semibold">Category</th>
                                    <th className="py-3.5 px-5 font-semibold">Priority</th>
                                    <th className="py-3.5 px-5 font-semibold">Status</th>
                                    <th className="py-3.5 px-5 font-semibold">Created</th>
                                    <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {tickets.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-muted-foreground text-sm">
                                            No support tickets found matching criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    tickets.data.map((t) => (
                                        <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 px-5 font-mono text-xs sm:text-sm font-semibold text-brand-gold">
                                                {t.ticket_number}
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <div className="font-semibold text-foreground text-sm">{t.subject}</div>
                                                <div className="text-xs text-muted-foreground">From: {t.creator_name}</div>
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-foreground font-medium">
                                                    <Building2 className="h-4 w-4 text-brand-gold" />
                                                    {t.gym_name}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-5 text-xs sm:text-sm capitalize text-muted-foreground">
                                                {t.category}
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <span
                                                    className={`inline-flex px-2.5 py-0.5 rounded text-xs font-semibold capitalize ${
                                                        t.priority === 'critical'
                                                            ? 'bg-rose-500/20 text-rose-400'
                                                            : t.priority === 'high'
                                                            ? 'bg-amber-500/20 text-amber-400'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {t.priority}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <StatusBadge
                                                    status={t.status === 'resolved' ? 'active' : t.status === 'open' ? 'pending' : 'active'}
                                                    label={t.status.replace(/_/g, ' ')}
                                                />
                                            </td>
                                            <td className="py-3.5 px-5 text-xs sm:text-sm text-muted-foreground">
                                                {t.created_at}
                                            </td>
                                            <td className="py-3.5 px-5 text-right">
                                                <Link
                                                    href={`/super-admin/customer/tickets/${t.id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-brand-gold bg-brand-gold/10 hover:bg-brand-gold/20 rounded-md transition-colors"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    Open
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {tickets.last_page > 1 && (
                        <div className="p-4 border-t border-border flex items-center justify-between text-xs sm:text-sm text-muted-foreground">
                            <div>
                                Page {tickets.current_page} of {tickets.last_page} ({tickets.total} records)
                            </div>
                            <div className="flex gap-2">
                                {tickets.current_page > 1 && (
                                    <button
                                        onClick={() => router.get('/super-admin/customer/tickets', {
                                            search: search || undefined,
                                            status: status || undefined,
                                            priority: priority || undefined,
                                            category: category || undefined,
                                            page: tickets.current_page - 1,
                                        }, { preserveState: true })}
                                        className="px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground rounded-md flex items-center gap-1 font-medium transition-colors"
                                    >
                                        <ChevronLeft className="h-4 w-4" /> Previous
                                    </button>
                                )}
                                {tickets.current_page < tickets.last_page && (
                                    <button
                                        onClick={() => router.get('/super-admin/customer/tickets', {
                                            search: search || undefined,
                                            status: status || undefined,
                                            priority: priority || undefined,
                                            category: category || undefined,
                                            page: tickets.current_page + 1,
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
