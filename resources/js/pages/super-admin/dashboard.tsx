import React from 'react';
import { Link, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Building2,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Users,
    TrendingUp,
    CreditCard,
    DollarSign,
    Zap,
    LifeBuoy,
    Shield,
    Calendar,
    Activity,
    ArrowUpRight,
    ArrowRight,
    Sparkles,
    Receipt,
    RefreshCw,
    Server,
} from 'lucide-react';

interface DashboardProps {
    stats: {
        total_gyms: number;
        active_gyms: number;
        pending_gyms: number;
        suspended_gyms: number;
        trial_gyms: number;
        expired_subscriptions: number;
        active_subscriptions: number;
        total_platform_users: number;
        total_gym_members: number;
        total_gym_staff: number;
        platform_mrr: number;
        platform_mrr_formatted: string;
        platform_arr_formatted: string;
        total_collected_saas: number;
        total_collected_saas_formatted: string;
        overdue_invoices: number;
        upcoming_renewals: number;
        live_floor_athletes: number;
        open_tickets_count: number;
    };
    revenueTrend: { month: string; amount: number; formatted: string }[];
    plans: { id: number; name: string; code: string; price_monthly: number; active_count: number }[];
    pendingApplications: {
        id: number;
        name: string;
        slug: string;
        owner_name: string;
        owner_email: string;
        owner_phone: string;
        created_at: string;
        is_application?: boolean;
    }[];
    recentSaasPayments: {
        id: number;
        payment_reference: string;
        gym_name: string;
        amount: number;
        amount_formatted: string;
        payment_method: string;
        status: string;
        payment_date: string;
    }[];
    recentActivities: {
        id: number;
        action: string;
        gym_name: string;
        user_name: string;
        impersonated_by_name?: string | null;
        ip_address: string;
        created_at: string;
    }[];
    broadcast?: { message: string; type: string } | null;
}

export default function Dashboard({
    stats,
    revenueTrend,
    plans,
    pendingApplications,
    recentSaasPayments,
    recentActivities,
    broadcast,
}: DashboardProps) {
    return (
        <SuperAdminLayout title="Platform Operations Dashboard">
            {/* Global Broadcast Banner */}
            {broadcast && (
                <div className="bg-brand-gold/15 border border-brand-gold/30 rounded-2xl p-4 flex items-center justify-between text-xs text-foreground">
                    <div className="flex items-center gap-3">
                        <Sparkles className="h-5 w-5 text-brand-gold flex-shrink-0" />
                        <div>
                            <span className="font-bold uppercase tracking-wider text-[10px] text-brand-gold block">
                                Active Platform Broadcast Announcement
                            </span>
                            <span>{broadcast.message}</span>
                        </div>
                    </div>
                    <Link href="/super-admin/platform/announcements">
                        <SquircleButton variant="outline" size="sm">
                            Manage Broadcast
                        </SquircleButton>
                    </Link>
                </div>
            )}

            {/* Header Title Section */}
            <SuperAdminPageHeader
                title="SaaS Owner Control Center"
                subtitle="Authoritative multi-tenant governance, subscription lifecycle, and revenue telemetry."
                icon={Shield}
                actions={
                    <>
                        <Link href="/super-admin/applications">
                            <SquircleButton variant="primary" size="sm" icon={Clock}>
                                Applications ({stats.pending_gyms})
                            </SquircleButton>
                        </Link>
                        <Link href="/super-admin/gyms">
                            <SquircleButton variant="outline" size="sm" icon={Building2}>
                                Gym Directory ({stats.total_gyms})
                            </SquircleButton>
                        </Link>
                        <Link href="/super-admin/finance/payments">
                            <SquircleButton variant="ghost" size="sm" icon={CreditCard}>
                                Record B2B Payment
                            </SquircleButton>
                        </Link>
                    </>
                }
            />

            {/* 1. Core Platform Telemetry KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                <KpiWidget
                    title="Active Gyms"
                    value={String(stats.active_gyms)}
                    icon={Building2}
                    accent="tenant"
                    description={`${stats.total_gyms} registered facilities`}
                />
                <KpiWidget
                    title="Application Queue"
                    value={String(stats.pending_gyms)}
                    icon={Clock}
                    accent="gold"
                    description="Incoming onboarding queue"
                />
                <KpiWidget
                    title="Active Subscriptions"
                    value={String(stats.active_subscriptions)}
                    icon={Zap}
                    accent="cyan"
                    description={`${stats.trial_gyms} facilities on trial`}
                />
                <KpiWidget
                    title="Platform MRR"
                    value={stats.platform_mrr_formatted}
                    icon={TrendingUp}
                    accent="emerald"
                    description={`ARR: ${stats.platform_arr_formatted}`}
                />
                <KpiWidget
                    title="Total Collected SaaS"
                    value={stats.total_collected_saas_formatted}
                    icon={DollarSign}
                    accent="tenant"
                    description="FitForge B2B cashflow"
                />
            </div>

            {/* 2. Secondary Health KPI Row (Liquid Glass) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                <GlassCard glow="none" className="p-4 hover:border-brand-gold/30 transition-all hover:scale-[1.01]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Total Members</div>
                    <div className="text-xl sm:text-2xl font-bold font-mono text-foreground mt-1">{stats.total_gym_members}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Athletes across clubs</div>
                </GlassCard>
                <GlassCard glow="none" className="p-4 hover:border-brand-gold/30 transition-all hover:scale-[1.01]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Coaches & Staff</div>
                    <div className="text-xl sm:text-2xl font-bold font-mono text-foreground mt-1">{stats.total_gym_staff}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Trainers & managers</div>
                </GlassCard>
                <GlassCard glow="none" className="p-4 hover:border-emerald-500/30 transition-all hover:scale-[1.01]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Active Subscriptions</div>
                    <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-500 mt-1">{stats.active_subscriptions}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{stats.trial_gyms} clubs on trial</div>
                </GlassCard>
                <GlassCard glow="none" className="p-4 hover:border-amber-500/30 transition-all hover:scale-[1.01]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Upcoming Renewals</div>
                    <div className="text-xl sm:text-2xl font-bold font-mono text-amber-500 mt-1">{stats.upcoming_renewals}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Next 14 days</div>
                </GlassCard>
                <GlassCard glow="none" className={`p-4 transition-all hover:scale-[1.01] ${stats.overdue_invoices > 0 ? 'border-rose-500/30 bg-rose-500/5' : ''}`}>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Overdue Invoices</div>
                    <div className={`text-xl sm:text-2xl font-bold font-mono mt-1 ${stats.overdue_invoices > 0 ? 'text-rose-500' : 'text-muted-foreground'}`}>
                        {stats.overdue_invoices}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{stats.overdue_invoices > 0 ? 'Action required' : 'All settled'}</div>
                </GlassCard>
                <GlassCard glow="none" className="p-4 hover:border-brand-gold/30 transition-all hover:scale-[1.01]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">Support Desk</div>
                    <div className="text-xl sm:text-2xl font-bold font-mono text-brand-gold mt-1">{stats.open_tickets_count}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Open tickets</div>
                </GlassCard>
            </div>

            {/* 3. Mid Section: Revenue Trend & Plan Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Monthly SaaS Revenue Trend Chart */}
                <GlassCard className="lg:col-span-2 p-5 sm:p-6 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <TrendingUp className="h-4 w-4 text-brand-gold" />
                                <span>FitForge SaaS Monthly Revenue Trend</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Realized software licensing cashflow collected from gym facilities.
                            </p>
                        </div>
                        <Link href="/super-admin/finance/reports" className="text-xs text-brand-gold hover:underline flex items-center gap-1">
                            <span>Detailed reports</span>
                            <ArrowRight className="h-3 w-3" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 border-t border-border/60">
                        {revenueTrend.map((m, idx) => {
                            const maxVal = Math.max(...revenueTrend.map((t) => t.amount), 10000);
                            const heightPct = Math.max(15, Math.round((m.amount / maxVal) * 100));

                            return (
                                <div key={idx} className="flex flex-col items-center gap-1.5">
                                    <div className="w-full h-32 bg-muted/40 rounded-xl flex items-end p-2 relative group">
                                        <div
                                            style={{ height: `${heightPct}%` }}
                                            className="w-full rounded-lg bg-gradient-to-t from-brand-gold/80 to-amber-500/80 transition-all duration-500 group-hover:brightness-110"
                                        />
                                        <div className="absolute inset-x-0 -top-7 hidden group-hover:flex items-center justify-center z-10">
                                            <span className="text-[11px] font-mono bg-popover text-popover-foreground px-1.5 py-0.5 rounded shadow border border-border">
                                                {m.formatted}
                                            </span>
                                        </div>
                                    </div>
                                    <span className="text-[11px] font-mono text-muted-foreground">{m.month}</span>
                                    <span className="text-xs font-mono font-bold text-foreground">{m.formatted}</span>
                                </div>
                            );
                        })}
                    </div>
                </GlassCard>

                {/* SaaS Plan Distribution */}
                <GlassCard className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Sparkles className="h-4 w-4 text-brand-gold" />
                                <span>Subscription Tiers</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Current active gym tier distribution</p>
                        </div>
                        <Link href="/super-admin/saas/plans" className="text-xs text-brand-gold hover:underline">
                            Manage
                        </Link>
                    </div>

                    <div className="space-y-2.5 pt-1">
                        {plans.map((p) => (
                            <div key={p.id} className="p-3 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between">
                                <div>
                                    <div className="font-medium text-xs sm:text-sm text-foreground">{p.name}</div>
                                    <div className="text-[11px] font-mono text-muted-foreground">₹{p.price_monthly.toLocaleString()} / mo</div>
                                </div>
                                <div className="text-right">
                                    <span className="text-sm font-bold font-mono text-brand-gold">{p.active_count}</span>
                                    <span className="text-[10px] text-muted-foreground block">active clubs</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-between text-xs">
                        <span>Total Monthly ARR Potential</span>
                        <span className="font-bold font-mono">{stats.platform_arr_formatted}</span>
                    </div>
                </GlassCard>
            </div>

            {/* 4. Bottom Grid: Pending Applications & Recent SaaS Payments */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Pending Applications Queue */}
                <GlassCard className="p-5 sm:p-6 space-y-3.5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Clock className="h-4 w-4 text-amber-500" />
                                <span>Pending Tenant Applications</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Incoming onboarding requests from prospective gym owners</p>
                        </div>
                        <Link href="/super-admin/applications" className="text-xs text-brand-red hover:underline flex items-center gap-1 font-semibold">
                            <span>View all queue ({stats.pending_gyms})</span>
                            <ArrowRight className="h-3 w-3" />
                        </Link>
                    </div>

                    {pendingApplications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-muted-foreground rounded-xl border border-dashed border-border/60">
                            No pending tenant applications in queue. All facilities are reviewed.
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {pendingApplications.map((app) => {
                                const reviewUrl = app.is_application
                                    ? `/super-admin/applications/${app.id}`
                                    : `/super-admin/gyms/${app.id}`;
                                return (
                                    <div key={app.id} className="py-2.5 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="font-medium text-xs sm:text-sm text-foreground truncate">{app.name}</div>
                                            <div className="text-[11px] text-muted-foreground truncate">
                                                {app.owner_name} ({app.owner_email})
                                            </div>
                                            <div className="text-[11px] font-mono text-brand-red mt-0.5">{app.slug}.fitforge.com</div>
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <span className="text-[11px] text-muted-foreground">{app.created_at}</span>
                                            <Link href={reviewUrl}>
                                                <SquircleButton variant="primary" size="sm">
                                                    Review
                                                </SquircleButton>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </GlassCard>

                {/* Recent SaaS Payments Ledger */}
                <GlassCard className="p-5 sm:p-6 space-y-3.5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Receipt className="h-4 w-4 text-emerald-500" />
                                <span>Recent FitForge SaaS Payments</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Recent software licensing revenue collected</p>
                        </div>
                        <Link href="/super-admin/finance/payments" className="text-xs text-brand-gold hover:underline flex items-center gap-1">
                            <span>View all ledger</span>
                            <ArrowRight className="h-3 w-3" />
                        </Link>
                    </div>

                    {recentSaasPayments.length === 0 ? (
                        <div className="p-6 text-center text-xs text-muted-foreground rounded-xl border border-dashed border-border/60">
                            No SaaS payments recorded yet. Click &quot;Record B2B Payment&quot; to log fees.
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {recentSaasPayments.map((pay) => (
                                <div key={pay.id} className="py-2.5 flex items-center justify-between gap-3">
                                    <div>
                                        <div className="font-medium text-xs sm:text-sm text-foreground">{pay.gym_name}</div>
                                        <div className="text-[11px] font-mono text-muted-foreground">
                                            {pay.payment_reference} • {pay.payment_method}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs sm:text-sm font-mono font-bold text-emerald-500 block">
                                            {pay.amount_formatted}
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">{pay.payment_date}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </GlassCard>
            </div>

            {/* 5. Recent Platform Activity Stream */}
            <GlassCard className="p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Activity className="h-4 w-4 text-brand-gold" />
                            <span>Real-Time Platform Audit Events</span>
                        </h2>
                        <p className="text-xs text-muted-foreground">Latest audited cross-tenant administrative actions</p>
                    </div>
                    <Link href="/super-admin/activities" className="text-xs text-brand-gold hover:underline flex items-center gap-1">
                        <span>Open activity stream</span>
                        <ArrowRight className="h-3 w-3" />
                    </Link>
                </div>

                <div className="divide-y divide-border/60">
                    {recentActivities.map((act) => (
                        <div key={act.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span className="h-1.5 w-1.5 rounded-full bg-brand-gold flex-shrink-0" />
                                <div className="truncate">
                                    <span className="font-mono font-bold text-brand-gold">{act.action}</span>
                                    <span className="text-muted-foreground mx-1">•</span>
                                    <span className="text-foreground">{act.gym_name}</span>
                                    <span className="text-muted-foreground mx-1">by</span>
                                    <span className="font-semibold text-foreground">{act.user_name}</span>
                                    {act.impersonated_by_name && (
                                        <span className="ml-1 text-[11px] font-mono text-amber-500">
                                            (impersonated by {act.impersonated_by_name})
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="text-[11px] text-muted-foreground font-mono flex-shrink-0">
                                {act.created_at}
                            </div>
                        </div>
                    ))}
                </div>
            </GlassCard>
        </SuperAdminLayout>
    );
}
