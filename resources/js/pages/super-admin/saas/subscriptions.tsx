import React, { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    CalendarCheck,
    Search,
    CreditCard,
    Building2,
    Clock,
    AlertTriangle,
    Edit3,
    X,
} from 'lucide-react';

interface SubscriptionItem {
    id: number;
    subscription_code: string;
    gym_id: number;
    gym_name: string;
    gym_slug?: string;
    owner_name: string;
    plan_name: string;
    plan_code?: string;
    billing_interval: string;
    status: string;
    current_period_starts_at: string;
    current_period_ends_at: string;
    is_expiring_soon: boolean;
    custom_monthly_price?: number | null;
    effective_price: number;
}

interface SubscriptionsProps {
    subscriptions: {
        data: SubscriptionItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    saasPlans: { id: number; name: string; code: string; price_monthly: number }[];
    filters: { search: string; status: string };
}

export default function Subscriptions({ subscriptions, saasPlans, filters }: SubscriptionsProps) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [selectedSub, setSelectedSub] = useState<SubscriptionItem | null>(null);
    const [showAssignModal, setShowAssignModal] = useState(false);

    const assignForm = useForm({
        plan_id: saasPlans[0]?.id || 1,
        billing_interval: 'monthly',
        status: 'active',
        custom_monthly_price: '',
        extend_months: 1,
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/super-admin/saas/subscriptions', { search: searchTerm, status: statusFilter }, { preserveState: true });
    };

    const handleStatusFilter = (st: string) => {
        setStatusFilter(st);
        router.get('/super-admin/saas/subscriptions', { search: searchTerm, status: st }, { preserveState: true });
    };

    const openAssign = (sub: SubscriptionItem) => {
        setSelectedSub(sub);
        const currentPlan = saasPlans.find((p) => p.code === sub.plan_code) || saasPlans[0];
        assignForm.setData({
            plan_id: currentPlan.id,
            billing_interval: sub.billing_interval,
            status: sub.status,
            custom_monthly_price: sub.custom_monthly_price ? String(sub.custom_monthly_price) : '',
            extend_months: 1,
        });
        setShowAssignModal(true);
    };

    const submitAssign = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSub) return;

        assignForm.post(`/super-admin/saas/subscriptions/${selectedSub.gym_id}/assign`, {
            onSuccess: () => setShowAssignModal(false),
        });
    };

    const handleExtendTrial = (gymId: number) => {
        const days = prompt('Enter number of days to extend trial period:', '14');
        if (days && !isNaN(parseInt(days))) {
            router.post(`/super-admin/saas/subscriptions/${gymId}/extend-trial`, { days: parseInt(days) });
        }
    };

    return (
        <SuperAdminLayout title="SaaS Subscription Contracts">
            <SuperAdminPageHeader
                title="Gym SaaS Subscription Contracts"
                subtitle="Active B2B software licensing agreements, renewal schedules, and contract extensions across all facilities."
                icon={CalendarCheck}
                actions={
                    <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                        <span className="font-bold text-foreground">{subscriptions.total}</span> Active Contracts
                    </div>
                }
            />

            {/* Filter Bar */}
            <GlassCard className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 max-w-md">
                        <Search className="h-4.5 w-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search facility name, slug..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9.5 pr-4 py-2.5 bg-muted/40 border border-border/60 rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                        />
                    </div>
                    <SquircleButton type="submit" variant="outline" size="sm">
                        Search
                    </SquircleButton>
                </form>

                <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end text-xs font-mono">
                    {['', 'active', 'trialing', 'past_due', 'suspended', 'paused'].map((st) => (
                        <button
                            key={st}
                            onClick={() => handleStatusFilter(st)}
                            className={`px-3 py-1.5 rounded-lg border transition-colors font-medium ${
                                statusFilter === st
                                    ? 'bg-brand-gold text-slate-950 border-brand-gold font-bold shadow-sm'
                                    : 'border-border/60 text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {st === '' ? 'ALL' : st.toUpperCase()}
                        </button>
                    ))}
                </div>
            </GlassCard>

            {/* Subscriptions Table */}
            <GlassCard className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm text-foreground">
                        <thead className="bg-muted/50 border-b border-border/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-3">Contract Code</th>
                                <th className="px-4 py-3">Facility</th>
                                <th className="px-4 py-3">SaaS Plan Tier</th>
                                <th className="px-4 py-3">Monthly Rate</th>
                                <th className="px-4 py-3">Billing Period</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {subscriptions.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground text-xs sm:text-sm">
                                        No subscription contracts match filters.
                                    </td>
                                </tr>
                            ) : (
                                subscriptions.data.map((sub) => (
                                    <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-brand-gold text-xs">
                                            {sub.subscription_code}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <Link
                                                href={`/super-admin/gyms/${sub.gym_id}`}
                                                className="font-bold text-foreground hover:text-brand-gold hover:underline text-xs sm:text-sm"
                                            >
                                                {sub.gym_name}
                                            </Link>
                                            <div className="text-[11px] text-muted-foreground">{sub.owner_name}</div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className="font-semibold text-foreground text-xs sm:text-sm">{sub.plan_name}</span>
                                            <span className="text-[11px] text-muted-foreground block capitalize font-mono">
                                                {sub.billing_interval}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-foreground text-xs sm:text-sm">
                                            ₹{sub.effective_price.toLocaleString()} / mo
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="font-mono text-foreground text-xs">{sub.current_period_ends_at}</div>
                                            <div className="text-[10px] text-muted-foreground">
                                                Started {sub.current_period_starts_at}
                                            </div>
                                            {sub.is_expiring_soon && (
                                                <span className="text-[10px] text-amber-500 font-bold flex items-center gap-1 mt-0.5">
                                                    <AlertTriangle className="h-3 w-3" />
                                                    Expiring soon
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <StatusBadge status={sub.status} />
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                {sub.status === 'trialing' && (
                                                    <SquircleButton
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleExtendTrial(sub.gym_id)}
                                                    >
                                                        + Trial
                                                    </SquircleButton>
                                                )}
                                                <SquircleButton variant="gold" size="sm" icon={Edit3} onClick={() => openAssign(sub)}>
                                                    Adjust
                                                </SquircleButton>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {subscriptions.last_page > 1 && (
                    <div className="p-3.5 border-t border-border/60 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                            Page {subscriptions.current_page} of {subscriptions.last_page}
                        </span>
                        <div className="flex items-center gap-1">
                            {subscriptions.links.map((link, i) => (
                                <a
                                    key={i}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                                        link.active
                                            ? 'bg-brand-gold text-black border-brand-gold font-bold'
                                            : link.url
                                            ? 'border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/50'
                                            : 'border-transparent text-muted-foreground/40 pointer-events-none'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </GlassCard>

            {/* Adjust / Upgrade Modal */}
            {showAssignModal && selectedSub && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <div className="bg-background border border-border rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <h3 className="font-bold text-base text-foreground">
                                Adjust Subscription: {selectedSub.gym_name}
                            </h3>
                            <button onClick={() => setShowAssignModal(false)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={submitAssign} className="space-y-4 text-xs">
                            <div>
                                <label className="font-semibold block mb-1">Target SaaS Plan</label>
                                <select
                                    value={assignForm.data.plan_id}
                                    onChange={(e) => assignForm.setData('plan_id', parseInt(e.target.value))}
                                    className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                >
                                    {saasPlans.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} (₹{p.price_monthly.toLocaleString()}/mo)
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Billing Interval</label>
                                    <select
                                        value={assignForm.data.billing_interval}
                                        onChange={(e) => assignForm.setData('billing_interval', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                    >
                                        <option value="monthly">Monthly</option>
                                        <option value="quarterly">Quarterly</option>
                                        <option value="yearly">Yearly</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Contract Status</label>
                                    <select
                                        value={assignForm.data.status}
                                        onChange={(e) => assignForm.setData('status', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                    >
                                        <option value="active">Active</option>
                                        <option value="trialing">Trialing</option>
                                        <option value="past_due">Past Due</option>
                                        <option value="suspended">Suspended</option>
                                        <option value="paused">Paused (Legacy)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Custom Monthly Price (₹)</label>
                                    <input
                                        type="number"
                                        placeholder="Optional override"
                                        value={assignForm.data.custom_monthly_price}
                                        onChange={(e) => assignForm.setData('custom_monthly_price', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Extend Validity (Months)</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={36}
                                        value={assignForm.data.extend_months}
                                        onChange={(e) => assignForm.setData('extend_months', parseInt(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
                                <SquircleButton type="button" variant="outline" size="sm" onClick={() => setShowAssignModal(false)}>
                                    Cancel
                                </SquircleButton>
                                <SquircleButton type="submit" variant="gold" size="sm" disabled={assignForm.processing}>
                                    {assignForm.processing ? 'Saving...' : 'Update Contract'}
                                </SquircleButton>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </SuperAdminLayout>
    );
}
