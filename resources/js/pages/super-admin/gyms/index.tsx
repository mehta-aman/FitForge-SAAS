import React, { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Building2,
    Search,
    Plus,
    Filter,
    ExternalLink,
    Clock,
    CheckCircle2,
    Ban,
    RefreshCw,
    Users,
    Layers,
    Shield,
    X,
    QrCode,
    Settings,
    Edit3,
} from 'lucide-react';

interface GymItem {
    id: number;
    name: string;
    slug: string;
    custom_domain?: string | null;
    status: string;
    brand_color: string;
    currency_symbol: string;
    qr_token?: string;
    plan_name: string;
    subscription_status: string;
    next_billing_date: string;
    members_count: number;
    staff_count: number;
    bookings_count: number;
    owner?: {
        id: number;
        name: string;
        email: string;
        phone?: string;
    } | null;
    created_at: string;
}

interface GymsIndexProps {
    gyms: {
        data: GymItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    filters: {
        search: string;
        status: string;
        plan: string;
    };
    saasPlans: { id: number; name: string; code: string; price_monthly: number }[];
}

export default function GymsIndex({ gyms, filters, saasPlans }: GymsIndexProps) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [showProvisionModal, setShowProvisionModal] = useState(false);

    // Manual Provision Form
    const provisionForm = useForm({
        name: '',
        slug: '',
        custom_domain: '',
        owner_name: '',
        owner_email: '',
        owner_password: '',
        owner_phone: '',
        plan_code: 'pro',
        currency_symbol: '₹',
        brand_color: '#D99518',
        min_initial_payment_type: 'percentage',
        min_initial_payment_val: 50,
        address: '',
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/super-admin/gyms', { search: searchTerm, status: statusFilter }, { preserveState: true });
    };

    const handleStatusChange = (newStatus: string) => {
        setStatusFilter(newStatus);
        router.get('/super-admin/gyms', { search: searchTerm, status: newStatus }, { preserveState: true });
    };

    const submitProvision = (e: React.FormEvent) => {
        e.preventDefault();
        provisionForm.post('/super-admin/gyms', {
            onSuccess: () => {
                setShowProvisionModal(false);
                provisionForm.reset();
            },
        });
    };

    const handleAction = (gymId: number, action: 'suspend' | 'reactivate' | 'regenerate-qr' | 'impersonate') => {
        if (action === 'suspend') {
            const reason = prompt('Please enter administrative reason for suspending this facility:');
            if (reason) {
                router.post(`/super-admin/gyms/${gymId}/suspend`, { reason });
            }
        } else if (action === 'reactivate') {
            if (confirm('Reactivate this facility to operational status?')) {
                router.post(`/super-admin/gyms/${gymId}/reactivate`);
            }
        } else if (action === 'regenerate-qr') {
            if (confirm('Rotate Kiosk QR check-in token for this facility?')) {
                router.post(`/super-admin/gyms/${gymId}/regenerate-qr`);
            }
        } else if (action === 'impersonate') {
            const reason = prompt('Reason for support impersonation session:');
            if (reason !== null) {
                router.post(`/super-admin/gyms/${gymId}/impersonate`, { reason });
            }
        }
    };

    return (
        <SuperAdminLayout title="All Gyms & Studios">
            {/* Header */}
            <SuperAdminPageHeader
                title="Gym Facilities & Tenant Studios"
                subtitle="Central registry of all registered multi-tenant gym instances on FitForge platform."
                icon={Building2}
                actions={
                    <>
                        <Link href="/super-admin/gyms/pending">
                            <SquircleButton variant="outline" size="sm" icon={Clock}>
                                Pending Queue
                            </SquircleButton>
                        </Link>
                        <SquircleButton
                            variant="gold"
                            size="sm"
                            icon={Plus}
                            onClick={() => setShowProvisionModal(true)}
                        >
                            Provision New Facility
                        </SquircleButton>
                    </>
                }
            />

            {/* Filter Bar */}
            <GlassCard className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 max-w-md">
                        <Search className="h-4.5 w-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search facility name, slug, owner, email..."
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
                    {['', 'active', 'pending', 'suspended'].map((st) => (
                        <button
                            key={st}
                            onClick={() => handleStatusChange(st)}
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

            {/* Data Table */}
            <GlassCard className="p-0 overflow-hidden border border-border">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm text-foreground">
                        <thead className="bg-muted/50 border-b border-border/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-2.5">Facility</th>
                                <th className="px-4 py-2.5">Domain / Slug</th>
                                <th className="px-4 py-2.5">Owner Contact</th>
                                <th className="px-4 py-2.5">SaaS Subscription</th>
                                <th className="px-4 py-2.5">Capacity</th>
                                <th className="px-4 py-2.5">Status</th>
                                <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {gyms.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                        No facilities match current filters.
                                    </td>
                                </tr>
                            ) : (
                                gyms.data.map((gym) => (
                                    <tr key={gym.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-2.5 whitespace-nowrap">
                                            <div className="flex items-center gap-2.5">
                                                <div
                                                    style={{ backgroundColor: gym.brand_color || '#D99518' }}
                                                    className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-950 font-bold text-xs flex-shrink-0 shadow-sm"
                                                >
                                                    {gym.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <Link
                                                        href={`/super-admin/gyms/${gym.id}`}
                                                        className="font-semibold text-foreground hover:text-brand-gold hover:underline text-xs sm:text-sm"
                                                    >
                                                        {gym.name}
                                                    </Link>
                                                    <div className="text-[11px] text-muted-foreground">ID #{gym.id} • Registered {gym.created_at}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap font-mono text-xs">
                                            <div className="text-brand-gold font-medium">{gym.slug}.fitforge.com</div>
                                            {gym.custom_domain && (
                                                <div className="text-muted-foreground text-[11px]">{gym.custom_domain}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <div className="font-medium text-foreground text-xs sm:text-sm">{gym.owner?.name ?? 'Unassigned'}</div>
                                            <div className="text-[11px] text-muted-foreground truncate max-w-[180px]">{gym.owner?.email}</div>
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap">
                                            <span className="font-medium text-foreground text-xs sm:text-sm block">{gym.plan_name}</span>
                                            <span className="text-[11px] text-muted-foreground font-mono">
                                                Next: {gym.next_billing_date}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap font-mono text-xs">
                                            <span className="font-bold text-foreground">{gym.members_count}</span>
                                            <span className="text-muted-foreground text-[11px] ml-1">athletes</span>
                                            <div className="text-[11px] text-muted-foreground">{gym.staff_count} staff</div>
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap">
                                            <StatusBadge status={gym.status} />
                                        </td>
                                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Link href={`/super-admin/gyms/${gym.id}`}>
                                                    <SquircleButton variant="outline" size="sm">
                                                        Workspace
                                                    </SquircleButton>
                                                </Link>

                                                <SquircleButton
                                                    variant="gold"
                                                    size="sm"
                                                    title="1-Click Impersonate Owner"
                                                    onClick={() => handleAction(gym.id, 'impersonate')}
                                                >
                                                    Support Mode
                                                </SquircleButton>

                                                {gym.status === 'active' ? (
                                                    <button
                                                        onClick={() => handleAction(gym.id, 'suspend')}
                                                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                                                        title="Suspend facility"
                                                    >
                                                        <Ban className="h-4 w-4" />
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handleAction(gym.id, 'reactivate')}
                                                        className="p-1.5 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors"
                                                        title="Reactivate facility"
                                                    >
                                                        <CheckCircle2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {gyms.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                            Showing page {gyms.current_page} of {gyms.last_page} ({gyms.total} facilities)
                        </span>
                        <div className="flex items-center gap-1">
                            {gyms.links.map((link, i) => (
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

            {/* Manual Provisioning Modal */}
            {showProvisionModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-background border border-border/80 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border/60 pb-4">
                            <div>
                                <h3 className="text-lg font-bold text-foreground">Turnkey Provision New Facility</h3>
                                <p className="text-xs text-muted-foreground">
                                    Directly instantiates gym, tenant owner account, Spatie team roles & starter membership packages.
                                </p>
                            </div>
                            <button
                                onClick={() => setShowProvisionModal(false)}
                                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={submitProvision} className="space-y-4 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Facility Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={provisionForm.data.name}
                                        onChange={(e) => provisionForm.setData('name', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                        placeholder="Titan Iron Fitness"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Subdomain Slug *</label>
                                    <input
                                        type="text"
                                        required
                                        value={provisionForm.data.slug}
                                        onChange={(e) => provisionForm.setData('slug', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                        placeholder="titan-iron"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Custom Domain (Optional)</label>
                                    <input
                                        type="text"
                                        value={provisionForm.data.custom_domain}
                                        onChange={(e) => provisionForm.setData('custom_domain', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                        placeholder="titanfitness.com"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">SaaS Plan Tier *</label>
                                    <select
                                        value={provisionForm.data.plan_code}
                                        onChange={(e) => provisionForm.setData('plan_code', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                    >
                                        {saasPlans.map((p) => (
                                            <option key={p.id} value={p.code}>
                                                {p.name} (₹{p.price_monthly}/mo)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="border-t border-border/60 pt-3">
                                <h4 className="font-bold text-xs text-brand-gold uppercase tracking-wider mb-2">
                                    Owner Credentials
                                </h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="font-semibold block mb-1">Owner Full Name *</label>
                                        <input
                                            type="text"
                                            required
                                            value={provisionForm.data.owner_name}
                                            onChange={(e) => provisionForm.setData('owner_name', e.target.value)}
                                            className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                            placeholder="Marcus Vance"
                                        />
                                    </div>
                                    <div>
                                        <label className="font-semibold block mb-1">Owner Email *</label>
                                        <input
                                            type="email"
                                            required
                                            value={provisionForm.data.owner_email}
                                            onChange={(e) => provisionForm.setData('owner_email', e.target.value)}
                                            className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                            placeholder="marcus@titaniron.com"
                                        />
                                    </div>
                                    <div>
                                        <label className="font-semibold block mb-1">Initial Password *</label>
                                        <input
                                            type="password"
                                            required
                                            value={provisionForm.data.owner_password}
                                            onChange={(e) => provisionForm.setData('owner_password', e.target.value)}
                                            className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                            placeholder="Min 8 characters"
                                        />
                                    </div>
                                    <div>
                                        <label className="font-semibold block mb-1">Phone Number</label>
                                        <input
                                            type="text"
                                            value={provisionForm.data.owner_phone}
                                            onChange={(e) => provisionForm.setData('owner_phone', e.target.value)}
                                            className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                            placeholder="+91 98765 43210"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3 border-t border-border/60 pt-3">
                                <div>
                                    <label className="font-semibold block mb-1">Currency Symbol</label>
                                    <input
                                        type="text"
                                        value={provisionForm.data.currency_symbol}
                                        onChange={(e) => provisionForm.setData('currency_symbol', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Down-Payment Rule</label>
                                    <select
                                        value={provisionForm.data.min_initial_payment_type}
                                        onChange={(e) => provisionForm.setData('min_initial_payment_type', e.target.value as any)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                    >
                                        <option value="percentage">Percentage (%)</option>
                                        <option value="fixed">Fixed Amount</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Min Down-Payment Value</label>
                                    <input
                                        type="number"
                                        value={provisionForm.data.min_initial_payment_val}
                                        onChange={(e) => provisionForm.setData('min_initial_payment_val', parseFloat(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/60">
                                <SquircleButton
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowProvisionModal(false)}
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton
                                    type="submit"
                                    variant="gold"
                                    size="sm"
                                    disabled={provisionForm.processing}
                                >
                                    {provisionForm.processing ? 'Provisioning...' : 'Provision Facility Now'}
                                </SquircleButton>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </SuperAdminLayout>
    );
}
