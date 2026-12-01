import React from 'react';
import { Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    CreditCard,
    TrendingUp,
    CalendarCheck,
    Clock,
    AlertTriangle,
    Sparkles,
    ArrowRight,
    Building2,
} from 'lucide-react';

interface SaasDashboardProps {
    metrics: {
        active_count: number;
        trialing_count: number;
        past_due_count: number;
        total_mrr: number;
        total_mrr_formatted: string;
        total_arr_formatted: string;
    };
    upcomingExpirations: any[];
    plans: any[];
}

export default function SaasDashboard({ metrics, upcomingExpirations, plans }: SaasDashboardProps) {
    return (
        <SuperAdminLayout title="SaaS Management Dashboard">
            <SuperAdminPageHeader
                title="SaaS Subscription & Licensing Dashboard"
                subtitle="Platform MRR telemetry, active subscription contracts, trial conversions, and upcoming renewal schedules."
                icon={CreditCard}
                actions={
                    <>
                        <Link href="/super-admin/saas/subscriptions">
                            <SquircleButton variant="gold" size="sm" icon={CalendarCheck}>
                                All Contracts ({metrics.active_count + metrics.trialing_count})
                            </SquircleButton>
                        </Link>
                        <Link href="/super-admin/saas/plans">
                            <SquircleButton variant="outline" size="sm" icon={Sparkles}>
                                Plans & Tiers
                            </SquircleButton>
                        </Link>
                    </>
                }
            />

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiWidget
                    title="Platform MRR"
                    value={metrics.total_mrr_formatted}
                    icon={TrendingUp}
                    accent="gold"
                    description={`Annual Run Rate: ${metrics.total_arr_formatted}`}
                />
                <KpiWidget
                    title="Active Paying Clubs"
                    value={String(metrics.active_count)}
                    icon={CalendarCheck}
                    accent="emerald"
                    description="Licensed facilities"
                />
                <KpiWidget
                    title="Active Trials"
                    value={String(metrics.trialing_count)}
                    icon={Clock}
                    accent="cyan"
                    description="Clubs in 14-day evaluation"
                />
                <KpiWidget
                    title="Past Due Accounts"
                    value={String(metrics.past_due_count)}
                    icon={AlertTriangle}
                    accent="gold"
                    description="Delinquent renewals"
                />
            </div>

            {/* Content Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Expiring Subscriptions Next 14 Days */}
                <GlassCard className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Clock className="h-4 w-4 text-amber-500" />
                                <span>Upcoming Renewals (Next 14 Days)</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Gym contracts approaching renewal threshold</p>
                        </div>
                    </div>

                    {upcomingExpirations.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground border border-dashed border-border/60 rounded-xl">
                            No subscriptions expiring within the next 14 days.
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {upcomingExpirations.map((sub) => (
                                <div key={sub.id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                                    <div>
                                        <div className="font-semibold text-foreground text-sm">{sub.gym?.name}</div>
                                        <div className="text-xs font-mono text-muted-foreground">
                                            {sub.plan?.name} • Code: {sub.subscription_code}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="font-mono font-bold text-brand-gold text-sm block">
                                            Expires {sub.current_period_ends_at}
                                        </span>
                                        <Link
                                            href={`/super-admin/saas/subscriptions`}
                                            className="text-xs text-brand-gold hover:underline font-medium"
                                        >
                                            Extend or Renew →
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </GlassCard>

                {/* Plan Distribution */}
                <GlassCard className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Sparkles className="h-4 w-4 text-brand-gold" />
                                <span>Plan Tier Distribution</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Active client count by subscription tier</p>
                        </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        {plans.map((p) => (
                            <div key={p.id} className="p-3.5 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between text-sm">
                                <div>
                                    <div className="font-semibold text-foreground text-sm">{p.name}</div>
                                    <div className="text-xs font-mono text-muted-foreground">₹{p.price_monthly.toLocaleString()} / mo</div>
                                </div>
                                <div className="text-right font-mono">
                                    <span className="text-base font-bold text-brand-gold">{p.active_count}</span>
                                    <span className="text-xs text-muted-foreground block">gyms enrolled</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
