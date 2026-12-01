import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Clock,
    CheckCircle2,
    XCircle,
    Building2,
    Users,
    Mail,
    Phone,
    MapPin,
    Calendar,
    ArrowLeft,
    Sparkles,
    Search,
    CreditCard,
    Eye,
    FileText,
    Check,
} from 'lucide-react';

interface GymAppItem {
    id: number;
    uuid: string;
    gym_name: string;
    slug: string;
    owner_name: string;
    owner_email: string;
    owner_phone?: string;
    city?: string;
    state?: string;
    plan_name: string;
    plan_code: string;
    billing_cycle: string;
    quoted_price: number;
    currency: string;
    application_status: string;
    payment_status: string;
    payment_method: string;
    transaction_reference?: string;
    has_proof: boolean;
    proof_url?: string;
    created_at: string;
    created_gym_id?: number;
}

interface ApplicationsIndexProps {
    applications: {
        data: GymAppItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: any[];
    };
    statusCounts: {
        all: number;
        pending: number;
        awaiting_payment: number;
        approved: number;
        rejected: number;
    };
    saasPlans: Array<{ id: number; name: string; code: string; price_monthly: number }>;
    filters: {
        status?: string;
        payment_status?: string;
        search?: string;
    };
}

export default function ApplicationsIndex({
    applications,
    statusCounts,
    saasPlans,
    filters,
}: ApplicationsIndexProps) {
    const [search, setSearch] = useState(filters.search || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/super-admin/applications', {
            search,
            status: filters.status,
            payment_status: filters.payment_status,
        }, { preserveState: true });
    };

    const handleFilterStatus = (status: string) => {
        router.get('/super-admin/applications', {
            status: status || undefined,
            payment_status: filters.payment_status,
            search,
        }, { preserveState: true });
    };

    const handleApprove = (app: GymAppItem) => {
        if (confirm(`Approve prospective gym '${app.gym_name}' on the '${app.plan_name}' tier and execute turnkey activation?`)) {
            router.post(`/super-admin/applications/${app.id}/approve`, { plan_code: app.plan_code });
        }
    };

    const handleReject = (app: GymAppItem) => {
        const reason = prompt(`Enter formal rejection reason for '${app.gym_name}':`, 'Application details or payment proof could not be verified.');
        if (reason !== null && reason.trim() !== '') {
            router.post(`/super-admin/applications/${app.id}/reject`, { reason });
        }
    };

    const items = applications?.data || [];

    return (
        <SuperAdminLayout title="Gym Onboarding Applications">
            <SuperAdminPageHeader
                title="Prospective Gym Applications Queue"
                subtitle="Review incoming onboarding applications, verify payment proofs, assign SaaS plan tiers, and turnkey provision tenant instances."
                icon={Clock}
                backHref="/super-admin/gyms"
                backLabel="Back to Gym Directory"
                actions={
                    <div className="text-xs font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                        <span className="font-bold text-brand-red">{statusCounts.pending}</span> Awaiting Verification
                    </div>
                }
            />

            {/* Metrics Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                    { id: '', label: 'All Applications', count: statusCounts.all, color: 'text-foreground' },
                    { id: 'submitted', label: 'Pending Review', count: statusCounts.pending, color: 'text-amber-500' },
                    { id: 'awaiting_payment', label: 'Awaiting Payment', count: statusCounts.awaiting_payment, color: 'text-sky-500' },
                    { id: 'approved', label: 'Approved & Active', count: statusCounts.approved, color: 'text-emerald-500' },
                    { id: 'rejected', label: 'Rejected', count: statusCounts.rejected, color: 'text-rose-500' },
                ].map((stat) => {
                    const isSelected = (filters.status || '') === stat.id;
                    return (
                        <button
                            key={stat.id}
                            type="button"
                            onClick={() => handleFilterStatus(stat.id)}
                            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                    ? 'bg-card border-brand-red ring-1 ring-brand-red/30 shadow-xs'
                                    : 'bg-card border-border hover:border-border-strong'
                            }`}
                        >
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold block">{stat.label}</span>
                            <span className={`text-xl font-bold font-mono ${stat.color} mt-1 block`}>{stat.count}</span>
                        </button>
                    );
                })}
            </div>

            {/* Search Filter Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <form onSubmit={handleSearch} className="flex-1 w-full flex items-center gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by gym name, owner email, slug, or UTR transaction reference..."
                            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:border-brand-red focus:outline-none"
                        />
                    </div>
                    <SquircleButton type="submit" variant="primary" size="sm">Search</SquircleButton>
                </form>
            </div>

            {/* Applications Table */}
            <GlassCard className="p-0 overflow-hidden">
                <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 border-b border-border text-[11px] text-muted-foreground uppercase font-semibold">
                        <tr>
                            <th className="px-5 py-3">Facility</th>
                            <th className="px-5 py-3">Owner Contact</th>
                            <th className="px-5 py-3">Requested Plan</th>
                            <th className="px-5 py-3">Quoted Amount</th>
                            <th className="px-5 py-3">Application Status</th>
                            <th className="px-5 py-3">Payment Status</th>
                            <th className="px-5 py-3">Submitted</th>
                            <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {items.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="px-5 py-12 text-center text-muted-foreground">
                                    No gym applications found matching current criteria.
                                </td>
                            </tr>
                        ) : (
                            items.map((app) => (
                                <tr key={app.id} className="hover:bg-muted/20 transition-colors">
                                    <td className="px-5 py-3">
                                        <div className="font-bold text-foreground">{app.gym_name}</div>
                                        <div className="text-[11px] font-mono text-muted-foreground">{app.slug}.fitforge.com</div>
                                    </td>
                                    <td className="px-5 py-3">
                                        <div className="font-medium text-foreground">{app.owner_name}</div>
                                        <div className="text-[11px] font-mono text-muted-foreground">{app.owner_email}</div>
                                    </td>
                                    <td className="px-5 py-3">
                                        <span className="font-semibold text-brand-red font-mono">{app.plan_name}</span>
                                        <span className="text-[10px] text-muted-foreground block uppercase font-mono">{app.billing_cycle}</span>
                                    </td>
                                    <td className="px-5 py-3 font-mono font-bold text-foreground">
                                        ₹{app.quoted_price}
                                    </td>
                                    <td className="px-5 py-3">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                            app.application_status === 'approved'
                                                ? 'bg-emerald-500/15 text-emerald-500'
                                                : app.application_status === 'rejected'
                                                ? 'bg-rose-500/15 text-rose-500'
                                                : 'bg-amber-500/15 text-amber-500'
                                        }`}>
                                            {app.application_status.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                            app.payment_status === 'paid'
                                                ? 'bg-emerald-500/15 text-emerald-500'
                                                : 'bg-muted text-muted-foreground'
                                        }`}>
                                            {app.payment_status.replace('_', ' ')}
                                        </span>
                                        {app.transaction_reference && (
                                            <span className="block font-mono text-[10px] text-muted-foreground mt-0.5 truncate max-w-[120px]">
                                                {app.transaction_reference}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-5 py-3 text-muted-foreground font-mono">
                                        {app.created_at}
                                    </td>
                                    <td className="px-5 py-3 text-right">
                                        <div className="flex items-center justify-end gap-1.5">
                                            <Link
                                                href={`/super-admin/applications/${app.id}`}
                                                className="px-2.5 py-1.5 rounded-md border border-border bg-card text-foreground hover:bg-muted text-xs font-medium inline-flex items-center gap-1"
                                            >
                                                <Eye className="h-3.5 w-3.5" /> Review
                                            </Link>
                                            {app.application_status !== 'approved' && app.application_status !== 'rejected' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleApprove(app)}
                                                    className="px-2.5 py-1.5 rounded-md bg-brand-red text-white hover:bg-brand-red-hover text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Check className="h-3.5 w-3.5" /> Approve
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </GlassCard>
        </SuperAdminLayout>
    );
}
