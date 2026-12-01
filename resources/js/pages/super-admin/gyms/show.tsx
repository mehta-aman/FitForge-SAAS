import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Building2,
    Users,
    Briefcase,
    CreditCard,
    Settings,
    Activity,
    LifeBuoy,
    QrCode,
    HardDrive,
    Database,
    Globe,
    Palette,
    Sparkles,
    UserCheck,
    Check,
    CheckCircle2,
    Calendar,
    Phone,
    Mail,
    MapPin,
    DollarSign,
    Shield,
    Receipt,
    Lock,
    Download,
    TrendingUp,
    AlertCircle,
} from 'lucide-react';

interface ShowProps {
    gym: {
        id: number;
        uuid: string;
        name: string;
        slug: string;
        custom_domain?: string | null;
        logo_url?: string | null;
        brand_color: string;
        currency_symbol: string;
        min_initial_payment_type: string;
        min_initial_payment_val: number;
        address?: string;
        phone?: string;
        email?: string;
        status: string;
        qr_token?: string;
        created_at: string;
        owner?: {
            id: number;
            name: string;
            email: string;
            phone?: string;
        } | null;
        subscription?: {
            id: number;
            subscription_code: string;
            plan_name: string;
            plan_code: string;
            status: string;
            billing_interval: string;
            current_period_starts_at: string;
            current_period_ends_at: string;
            custom_monthly_price?: number;
        } | null;
    };
    counts: {
        members: number;
        staff: number;
        administrators: number;
        packages: number;
    };
    administrators: any[];
    staff: any[];
    memberInventory?: {
        total_members: number;
        active_members: number;
        pending_members: number;
        inactive_members: number;
        monthly_trends: Array<{ month_label: string; new_members: number }>;
        data_volume_mb: number;
        retention_status: string;
    };
    packages: any[];
    saasInvoices: any[];
    saasPayments: any[];
    supportTickets: any[];
    activityLogs: any[];
    saasPlans: any[];
}

export default function GymShow({
    gym,
    counts,
    administrators = [],
    staff = [],
    memberInventory,
    packages = [],
    saasInvoices = [],
    saasPayments = [],
    supportTickets = [],
    activityLogs = [],
    saasPlans = [],
}: ShowProps) {
    const [activeTab, setActiveTab] = useState<string>('overview');

    // Edit Settings Form
    const editForm = useForm({
        name: gym.name,
        slug: gym.slug,
        custom_domain: gym.custom_domain || '',
        currency_symbol: gym.currency_symbol || '₹',
        plan: gym.subscription?.plan_code || 'pro',
        min_initial_payment_type: gym.min_initial_payment_type || 'percentage',
        min_initial_payment_val: gym.min_initial_payment_val ?? 50,
        phone: gym.phone || '',
        email: gym.email || '',
        address: gym.address || '',
    });

    const submitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        editForm.put(`/super-admin/gyms/${gym.id}`, {
            preserveScroll: true,
        });
    };

    const handleImpersonate = () => {
        const reason = prompt(`Enter reason for entering support impersonation mode for ${gym.name}:`);
        if (reason !== null && reason.trim() !== '') {
            router.post(`/super-admin/gyms/${gym.id}/impersonate`, { reason });
        }
    };

    const handleRotateQr = () => {
        if (confirm(`Rotate the front-desk QR kiosk check-in token for ${gym.name}?`)) {
            router.post(`/super-admin/gyms/${gym.id}/regenerate-qr`);
        }
    };

    const handleToggleSuspend = () => {
        if (gym.status === 'active') {
            const reason = prompt(`Enter formal suspension reason for '${gym.name}':`, 'Billing compliance hold');
            if (reason !== null && reason.trim() !== '') {
                router.post(`/super-admin/gyms/${gym.id}/suspend`, { reason });
            }
        } else {
            if (confirm(`Reactivate tenant access for '${gym.name}'?`)) {
                router.post(`/super-admin/gyms/${gym.id}/reactivate`);
            }
        }
    };

    const inventory = memberInventory || {
        total_members: counts.members,
        active_members: counts.members,
        pending_members: 0,
        inactive_members: 0,
        monthly_trends: [],
        data_volume_mb: roundToTwo(counts.members * 0.015 + 1.2),
        retention_status: 'Compliant (Standard 7-Year Ledger Retention)',
    };

    function roundToTwo(num: number) {
        return Math.round((num + Number.EPSILON) * 100) / 100;
    }

    const tabs = [
        { id: 'overview', label: 'Overview', icon: Building2 },
        { id: 'profile', label: 'Organization Profile', icon: Building2 },
        { id: 'owner', label: 'Owner & Admins', icon: Users, count: administrators.length },
        { id: 'staff', label: 'Staff Headcount', icon: Briefcase, count: staff.length },
        { id: 'members', label: 'Member Inventory', icon: Users, count: inventory.total_members },
        { id: 'subscription', label: 'SaaS Subscription', icon: CreditCard },
        { id: 'invoices', label: 'SaaS Invoices', icon: Receipt, count: saasInvoices.length },
        { id: 'payments', label: 'SaaS Payments', icon: DollarSign, count: saasPayments.length },
        { id: 'entitlements', label: 'Features & Limits', icon: Sparkles },
        { id: 'storage', label: 'Storage & Usage', icon: HardDrive },
        { id: 'branding', label: 'Branding & Domains', icon: Globe },
        { id: 'activity', label: 'Activity History', icon: Activity, count: activityLogs.length },
        { id: 'data', label: 'Data Management', icon: Database },
    ];

    return (
        <SuperAdminLayout title={`${gym.name} Workspace`}>
            {/* Top Bar Navigation & Actions */}
            <SuperAdminPageHeader
                title={gym.name}
                subtitle={`${gym.slug}.fitforge.com • ID #${gym.id} • Registered ${gym.created_at}`}
                icon={Building2}
                backHref="/super-admin/gyms"
                backLabel="Back to Gym Directory"
                badge={<StatusBadge status={gym.status} />}
                actions={
                    <div className="flex items-center gap-2 flex-wrap">
                        <SquircleButton variant="primary" size="sm" onClick={handleImpersonate}>
                            Impersonate Owner
                        </SquircleButton>
                        <SquircleButton variant="outline" size="sm" icon={QrCode} onClick={handleRotateQr}>
                            Rotate QR Token
                        </SquircleButton>
                        <SquircleButton
                            variant={gym.status === 'active' ? 'destructive' : 'outline'}
                            size="sm"
                            onClick={handleToggleSuspend}
                        >
                            {gym.status === 'active' ? 'Suspend Tenant' : 'Reactivate Tenant'}
                        </SquircleButton>
                    </div>
                }
            />

            {/* 13 Tabs Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none border-b border-border/60 text-xs">
                {tabs.map((t) => {
                    const active = activeTab === t.id;
                    const Icon = t.icon;

                    return (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveTab(t.id)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all cursor-pointer ${
                                active
                                    ? 'bg-brand-red text-white font-semibold shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                            }`}
                        >
                            <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-muted-foreground'}`} />
                            <span>{t.label}</span>
                            {t.count !== undefined && (
                                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'}`}>
                                    {t.count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* TAB CONTENTS */}

            {/* 1. OVERVIEW TAB */}
            {activeTab === 'overview' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div className="p-4 rounded-xl bg-card border border-border">
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold">Total Members</span>
                            <div className="text-2xl font-bold font-mono text-foreground mt-1">{inventory.total_members}</div>
                            <span className="text-[10px] text-muted-foreground">Aggregated tenant inventory</span>
                        </div>
                        <div className="p-4 rounded-xl bg-card border border-border">
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold">Active Staff</span>
                            <div className="text-2xl font-bold font-mono text-foreground mt-1">{staff.length}</div>
                            <span className="text-[10px] text-muted-foreground">Coaches & managers</span>
                        </div>
                        <div className="p-4 rounded-xl bg-card border border-border">
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold">Operating Tier</span>
                            <div className="text-2xl font-bold font-mono text-brand-red mt-1">
                                {gym.subscription?.plan_name || 'Pro Athletic Club'}
                            </div>
                            <span className="text-[10px] text-muted-foreground">Active SaaS License</span>
                        </div>
                        <div className="p-4 rounded-xl bg-card border border-border">
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold">Support Incidents</span>
                            <div className="text-2xl font-bold font-mono text-foreground mt-1">{supportTickets.length}</div>
                            <span className="text-[10px] text-muted-foreground">Platform ticket count</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <GlassCard className="p-5 space-y-4">
                            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-brand-red" />
                                <span>Facility Credentials & Subdomain</span>
                            </h3>
                            <div className="space-y-2.5 text-xs">
                                <div className="flex justify-between py-1.5 border-b border-border/40">
                                    <span className="text-muted-foreground">Cloud Subdomain:</span>
                                    <span className="font-mono font-bold text-foreground">{gym.slug}.fitforge.com</span>
                                </div>
                                <div className="flex justify-between py-1.5 border-b border-border/40">
                                    <span className="text-muted-foreground">Apex Custom Domain:</span>
                                    <span className="font-mono text-foreground">{gym.custom_domain || 'Not Configured'}</span>
                                </div>
                                <div className="flex justify-between py-1.5 border-b border-border/40">
                                    <span className="text-muted-foreground">Contact Email:</span>
                                    <span className="text-foreground">{gym.email || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between py-1.5">
                                    <span className="text-muted-foreground">Physical Location:</span>
                                    <span className="text-foreground">{gym.address || 'Address unlisted'}</span>
                                </div>
                            </div>
                        </GlassCard>

                        <GlassCard className="p-5 space-y-4">
                            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-brand-red" />
                                <span>SaaS Subscription Health</span>
                            </h3>
                            <div className="space-y-2.5 text-xs">
                                <div className="flex justify-between py-1.5 border-b border-border/40">
                                    <span className="text-muted-foreground">Contract Code:</span>
                                    <span className="font-mono font-bold text-foreground">{gym.subscription?.subscription_code || 'SUB-DEFAULT'}</span>
                                </div>
                                <div className="flex justify-between py-1.5 border-b border-border/40">
                                    <span className="text-muted-foreground">Contract Status:</span>
                                    <StatusBadge status={gym.subscription?.status || 'active'} />
                                </div>
                                <div className="flex justify-between py-1.5 border-b border-border/40">
                                    <span className="text-muted-foreground">Renewal Date:</span>
                                    <span className="font-mono text-foreground">{gym.subscription?.current_period_ends_at || 'Annual Renewal'}</span>
                                </div>
                                <div className="flex justify-between py-1.5">
                                    <span className="text-muted-foreground">Billing Interval:</span>
                                    <span className="uppercase font-mono font-bold text-foreground">{gym.subscription?.billing_interval || 'monthly'}</span>
                                </div>
                            </div>
                        </GlassCard>
                    </div>
                </div>
            )}

            {/* 2. ORGANIZATION PROFILE TAB */}
            {activeTab === 'profile' && (
                <GlassCard className="p-6 max-w-3xl space-y-5 animate-in fade-in duration-200">
                    <div>
                        <h3 className="font-bold text-base text-foreground">Facility Profile & Operational Configuration</h3>
                        <p className="text-xs text-muted-foreground">
                            Update official business information, domain routing, currency, and operational rules.
                        </p>
                    </div>

                    <form onSubmit={submitEdit} className="space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Facility Legal Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-red focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Subdomain Slug *</label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.data.slug}
                                    onChange={(e) => editForm.setData('slug', e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Official Contact Email</label>
                                <input
                                    type="email"
                                    value={editForm.data.email}
                                    onChange={(e) => editForm.setData('email', e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Official Contact Phone</label>
                                <input
                                    type="text"
                                    value={editForm.data.phone}
                                    onChange={(e) => editForm.setData('phone', e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1 font-medium">Physical Address</label>
                            <input
                                type="text"
                                value={editForm.data.address}
                                onChange={(e) => editForm.setData('address', e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">SaaS Operating Plan Tier</label>
                                <select
                                    value={editForm.data.plan}
                                    onChange={(e) => editForm.setData('plan', e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground font-semibold focus:border-brand-red focus:outline-none"
                                >
                                    {saasPlans.map((p) => (
                                        <option key={p.id} value={p.code}>
                                            {p.name} (₹{p.price_monthly}/mo)
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Currency Symbol</label>
                                <input
                                    type="text"
                                    value={editForm.data.currency_symbol}
                                    onChange={(e) => editForm.setData('currency_symbol', e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono font-bold text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end pt-3 border-t border-border/40">
                            <SquircleButton type="submit" variant="primary" size="sm" disabled={editForm.processing}>
                                {editForm.processing ? 'Saving...' : 'Save Facility Changes'}
                            </SquircleButton>
                        </div>
                    </form>
                </GlassCard>
            )}

            {/* 3. OWNER & ADMINISTRATORS TAB */}
            {activeTab === 'owner' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                    <GlassCard className="p-6 max-w-2xl space-y-4">
                        <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                            <Users className="h-4 w-4 text-brand-red" />
                            <span>Verified Facility Owner</span>
                        </h3>
                        {gym.owner ? (
                            <div className="space-y-3 text-xs">
                                <div className="flex justify-between py-2 border-b border-border/40">
                                    <span className="text-muted-foreground">Legal Name:</span>
                                    <span className="font-bold text-foreground">{gym.owner.name}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-border/40">
                                    <span className="text-muted-foreground">Corporate Email:</span>
                                    <span className="font-mono text-foreground">{gym.owner.email}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-border/40">
                                    <span className="text-muted-foreground">Phone Number:</span>
                                    <span className="font-mono text-foreground">{gym.owner.phone || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between py-2">
                                    <span className="text-muted-foreground">Account Status:</span>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-500">
                                        Verified Active
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-muted-foreground py-4">No owner account linked to this tenant record.</p>
                        )}
                    </GlassCard>
                </div>
            )}

            {/* 4. STAFF ACCOUNT SUMMARY TAB */}
            {activeTab === 'staff' && (
                <GlassCard className="p-0 overflow-hidden animate-in fade-in duration-200">
                    <div className="p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h3 className="font-bold text-sm text-foreground">Facility Staff & Coaching Roster</h3>
                            <p className="text-xs text-muted-foreground">{staff.length} active employee accounts in this facility</p>
                        </div>
                    </div>
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border/60 text-[11px] text-muted-foreground uppercase">
                            <tr>
                                <th className="px-5 py-3">Staff Name</th>
                                <th className="px-5 py-3">Email Address</th>
                                <th className="px-5 py-3">Assigned Role</th>
                                <th className="px-5 py-3">Job Title</th>
                                <th className="px-5 py-3">Specialization</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {staff.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                                        No staff accounts found in this facility.
                                    </td>
                                </tr>
                            ) : (
                                staff.map((s) => (
                                    <tr key={s.id} className="hover:bg-muted/20">
                                        <td className="px-5 py-3 font-medium text-foreground">{s.name}</td>
                                        <td className="px-5 py-3 text-muted-foreground font-mono">{s.email}</td>
                                        <td className="px-5 py-3">
                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-muted text-muted-foreground">
                                                {s.role}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-foreground">{s.job_title}</td>
                                        <td className="px-5 py-3 text-muted-foreground">{s.specialization || 'General'}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </GlassCard>
            )}

            {/* 5. RESTRICTED MEMBER INVENTORY TAB (ZERO ATHLETE PII / FITNESS DATA) */}
            {activeTab === 'members' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                    {/* Privacy Boundary Banner */}
                    <div className="flex items-start gap-3 p-4 rounded-xl border border-brand-red/30 bg-brand-red/5 text-xs text-foreground">
                        <Lock className="h-5 w-5 text-brand-red shrink-0 mt-0.5" />
                        <div>
                            <h4 className="font-bold text-brand-red uppercase tracking-wider text-[11px]">
                                Zero-Trust Athlete Confidentiality Boundary Enforced
                            </h4>
                            <p className="text-muted-foreground mt-0.5 leading-relaxed">
                                FitForge Super Admin inspects aggregate tenant-level member inventories and storage utilization only. In compliance with strict privacy boundaries, individual athlete fitness profiles, biometrics, workout splits, attendance logs, and payment receipts are isolated exclusively to the gym facility operators.
                            </p>
                        </div>
                    </div>

                    {/* Aggregate Scalar KPIs */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div className="p-4 rounded-xl bg-card border border-border">
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold">Total Members</span>
                            <div className="text-2xl font-bold font-mono text-foreground mt-1">{inventory.total_members}</div>
                            <span className="text-[10px] text-muted-foreground">Total records in tenant DB</span>
                        </div>
                        <div className="p-4 rounded-xl bg-card border border-border">
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold">Active Floor Passes</span>
                            <div className="text-2xl font-bold font-mono text-emerald-500 mt-1">{inventory.active_members}</div>
                            <span className="text-[10px] text-muted-foreground">Approved active accounts</span>
                        </div>
                        <div className="p-4 rounded-xl bg-card border border-border">
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold">Pending Approvals</span>
                            <div className="text-2xl font-bold font-mono text-amber-500 mt-1">{inventory.pending_members}</div>
                            <span className="text-[10px] text-muted-foreground">Awaiting gym desk review</span>
                        </div>
                        <div className="p-4 rounded-xl bg-card border border-border">
                            <span className="text-[11px] text-muted-foreground uppercase font-semibold">Data Volume</span>
                            <div className="text-2xl font-bold font-mono text-foreground mt-1">{inventory.data_volume_mb} MB</div>
                            <span className="text-[10px] text-muted-foreground">Estimated index size</span>
                        </div>
                    </div>

                    {/* Registration Velocity Breakdown */}
                    <GlassCard className="p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4 text-brand-red" />
                                    <span>Monthly Member Registration Velocity</span>
                                </h3>
                                <p className="text-xs text-muted-foreground">Aggregate new athlete registrations over the past 6 billing cycles</p>
                            </div>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                                {inventory.retention_status}
                            </span>
                        </div>

                        {inventory.monthly_trends.length === 0 ? (
                            <p className="text-xs text-muted-foreground py-4 text-center">
                                No recent registration trend data recorded for this tenant.
                            </p>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                                {inventory.monthly_trends.map((trend, idx) => (
                                    <div key={idx} className="p-3 rounded-lg bg-muted/30 border border-border/50 text-center">
                                        <div className="text-xs text-muted-foreground font-medium">{trend.month_label}</div>
                                        <div className="text-xl font-bold font-mono text-foreground mt-1">+{trend.new_members}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </GlassCard>
                </div>
            )}

            {/* 6. SAAS SUBSCRIPTION TAB */}
            {activeTab === 'subscription' && (
                <GlassCard className="p-6 max-w-2xl space-y-5 animate-in fade-in duration-200">
                    <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-brand-red" />
                        <span>Platform SaaS Commercial Contract</span>
                    </h3>
                    <div className="space-y-3 text-xs">
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Current Plan:</span>
                            <span className="font-bold text-brand-red">{gym.subscription?.plan_name || 'Pro Athletic Club'}</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Contract Code:</span>
                            <span className="font-mono text-foreground">{gym.subscription?.subscription_code || 'SUB-DEFAULT'}</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Contract Status:</span>
                            <StatusBadge status={gym.subscription?.status || 'active'} />
                        </div>
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Current Period Ends:</span>
                            <span className="font-mono text-foreground">{gym.subscription?.current_period_ends_at || 'Annual Renewal'}</span>
                        </div>
                        <div className="flex justify-between py-2">
                            <span className="text-muted-foreground">Billing Interval:</span>
                            <span className="uppercase font-mono font-bold text-foreground">{gym.subscription?.billing_interval || 'monthly'}</span>
                        </div>
                    </div>
                </GlassCard>
            )}

            {/* 7. SAAS INVOICES TAB */}
            {activeTab === 'invoices' && (
                <GlassCard className="p-0 overflow-hidden animate-in fade-in duration-200">
                    <div className="p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h3 className="font-bold text-sm text-foreground">SaaS Platform Invoices</h3>
                            <p className="text-xs text-muted-foreground">Invoices billed to {gym.name} for FitForge software licensing</p>
                        </div>
                    </div>
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border/60 text-[11px] text-muted-foreground uppercase">
                            <tr>
                                <th className="px-5 py-3">Invoice #</th>
                                <th className="px-5 py-3">Billing Period</th>
                                <th className="px-5 py-3">Total Amount</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3">Due Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {saasInvoices.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                                        No SaaS invoices generated yet for this facility.
                                    </td>
                                </tr>
                            ) : (
                                saasInvoices.map((inv) => (
                                    <tr key={inv.id} className="hover:bg-muted/20">
                                        <td className="px-5 py-3 font-mono font-bold text-foreground">{inv.invoice_number}</td>
                                        <td className="px-5 py-3 text-muted-foreground font-mono">
                                            {inv.billing_period_start} &rarr; {inv.billing_period_end}
                                        </td>
                                        <td className="px-5 py-3 font-mono font-bold text-foreground">₹{inv.total_amount}</td>
                                        <td className="px-5 py-3">
                                            <StatusBadge status={inv.status} />
                                        </td>
                                        <td className="px-5 py-3 text-muted-foreground font-mono">{inv.due_date}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </GlassCard>
            )}

            {/* 8. SAAS PAYMENTS TAB */}
            {activeTab === 'payments' && (
                <GlassCard className="p-0 overflow-hidden animate-in fade-in duration-200">
                    <div className="p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h3 className="font-bold text-sm text-foreground">B2B SaaS Payments Ledger</h3>
                            <p className="text-xs text-muted-foreground">Subscription payments received from {gym.name}</p>
                        </div>
                    </div>
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border/60 text-[11px] text-muted-foreground uppercase">
                            <tr>
                                <th className="px-5 py-3">Payment Reference</th>
                                <th className="px-5 py-3">Transaction ID</th>
                                <th className="px-5 py-3">Method</th>
                                <th className="px-5 py-3">Amount</th>
                                <th className="px-5 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {saasPayments.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                                        No SaaS payments recorded for this facility yet.
                                    </td>
                                </tr>
                            ) : (
                                saasPayments.map((pay) => (
                                    <tr key={pay.id} className="hover:bg-muted/20">
                                        <td className="px-5 py-3 font-mono font-bold text-foreground">{pay.payment_reference}</td>
                                        <td className="px-5 py-3 font-mono text-muted-foreground">{pay.transaction_id || 'N/A'}</td>
                                        <td className="px-5 py-3 text-foreground">{pay.payment_method}</td>
                                        <td className="px-5 py-3 font-mono font-bold text-foreground">₹{pay.amount}</td>
                                        <td className="px-5 py-3">
                                            <StatusBadge status={pay.status} />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </GlassCard>
            )}

            {/* 9. FEATURES & ENTITLEMENTS TAB */}
            {activeTab === 'entitlements' && (
                <GlassCard className="p-6 max-w-2xl space-y-4 animate-in fade-in duration-200">
                    <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-brand-red" />
                        <span>SaaS Plan Feature Entitlements</span>
                    </h3>
                    <div className="space-y-2.5 text-xs">
                        {[
                            { name: 'Contactless QR Reception Kiosk', active: true },
                            { name: 'Central Master Exercise Library (430+ Exercises)', active: true },
                            { name: 'Option A Financial Shield Isolation', active: true },
                            { name: 'Adaptive Biometrics & TDEE Calculations', active: true },
                            { name: 'Dedicated Cloud Subdomain ({slug}.fitforge.com)', active: true },
                            { name: 'Apex Custom Domain Support', active: Boolean(gym.custom_domain) },
                            { name: 'Public Gym Portal & Online Registrations', active: true },
                        ].map((feat, idx) => (
                            <div key={idx} className="flex items-center justify-between py-2 border-b border-border/40">
                                <span className="text-foreground font-medium">{feat.name}</span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    feat.active ? 'bg-emerald-500/15 text-emerald-500' : 'bg-muted text-muted-foreground'
                                }`}>
                                    {feat.active ? 'Enabled' : 'Disabled'}
                                </span>
                            </div>
                        ))}
                    </div>
                </GlassCard>
            )}

            {/* 10. STORAGE & USAGE TAB */}
            {activeTab === 'storage' && (
                <GlassCard className="p-6 max-w-2xl space-y-4 animate-in fade-in duration-200">
                    <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                        <HardDrive className="h-4 w-4 text-brand-red" />
                        <span>Tenant Storage & Capacity Quota</span>
                    </h3>
                    <div className="space-y-3 text-xs">
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Estimated Storage Used:</span>
                            <span className="font-mono font-bold text-foreground">{inventory.data_volume_mb} MB</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Plan Storage Quota:</span>
                            <span className="font-mono text-foreground">1,024 MB (1.0 GB)</span>
                        </div>
                        <div className="flex justify-between py-2">
                            <span className="text-muted-foreground">Storage Health:</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-500">
                                Normal (&lt; 5% capacity)
                            </span>
                        </div>
                    </div>
                </GlassCard>
            )}

            {/* 11. BRANDING & DOMAINS TAB */}
            {activeTab === 'branding' && (
                <GlassCard className="p-6 max-w-2xl space-y-4 animate-in fade-in duration-200">
                    <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                        <Globe className="h-4 w-4 text-brand-red" />
                        <span>Cloud Domain & Visual Branding</span>
                    </h3>
                    <div className="space-y-3 text-xs">
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Subdomain:</span>
                            <span className="font-mono font-bold text-foreground">{gym.slug}.fitforge.com</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Custom Apex Domain:</span>
                            <span className="font-mono text-foreground">{gym.custom_domain || 'None (Using FitForge Cloud Subdomain)'}</span>
                        </div>
                        <div className="flex justify-between py-2">
                            <span className="text-muted-foreground">Brand Color:</span>
                            <div className="flex items-center gap-2">
                                <div className="h-4 w-4 rounded-full border border-border" style={{ backgroundColor: gym.brand_color }} />
                                <span className="font-mono text-foreground">{gym.brand_color}</span>
                            </div>
                        </div>
                    </div>
                </GlassCard>
            )}

            {/* 12. ACTIVITY HISTORY TAB */}
            {activeTab === 'activity' && (
                <GlassCard className="p-0 overflow-hidden animate-in fade-in duration-200">
                    <div className="p-5 border-b border-border/60 flex items-center justify-between">
                        <div>
                            <h3 className="font-bold text-sm text-foreground">Audited Platform Actions</h3>
                            <p className="text-xs text-muted-foreground">Immutable administrative event log for {gym.name}</p>
                        </div>
                    </div>
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border/60 text-[11px] text-muted-foreground uppercase">
                            <tr>
                                <th className="px-5 py-3">Action</th>
                                <th className="px-5 py-3">Actor</th>
                                <th className="px-5 py-3">Reason / Details</th>
                                <th className="px-5 py-3">Timestamp</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {activityLogs.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">
                                        No platform audit actions recorded for this facility.
                                    </td>
                                </tr>
                            ) : (
                                activityLogs.map((log) => (
                                    <tr key={log.id} className="hover:bg-muted/20">
                                        <td className="px-5 py-3 font-mono font-bold text-brand-red">{log.action}</td>
                                        <td className="px-5 py-3 text-foreground">{log.user?.name || 'Super Admin'}</td>
                                        <td className="px-5 py-3 text-muted-foreground">{log.reason || 'Administrative action'}</td>
                                        <td className="px-5 py-3 text-muted-foreground font-mono">{log.created_at}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </GlassCard>
            )}

            {/* 13. DATA MANAGEMENT TAB */}
            {activeTab === 'data' && (
                <GlassCard className="p-6 max-w-2xl space-y-4 animate-in fade-in duration-200">
                    <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                        <Database className="h-4 w-4 text-brand-red" />
                        <span>Tenant Data Lifecycle & Compliance</span>
                    </h3>
                    <div className="space-y-3 text-xs">
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Data Retention Schedule:</span>
                            <span className="font-mono text-foreground">7-Year Regulatory Financial Ledger</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-border/40">
                            <span className="text-muted-foreground">Sanitized Organization Export:</span>
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                icon={Download}
                                onClick={() => window.open('/api/super-admin/export/gyms', '_blank')}
                            >
                                Export Organization CSV
                            </SquircleButton>
                        </div>
                        <div className="flex justify-between py-2">
                            <span className="text-muted-foreground">Tenant Lifecycle Action:</span>
                            <span className="text-muted-foreground">Tenant deletion requires compliance approval.</span>
                        </div>
                    </div>
                </GlassCard>
            )}
        </SuperAdminLayout>
    );
}
