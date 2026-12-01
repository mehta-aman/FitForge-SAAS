import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { KpiWidget } from '@/components/ui/kpi-widget';
import {
    BarChart3,
    TrendingUp,
    Users,
    Building2,
    Calendar,
    ArrowUpRight,
    Zap,
    Download,
    Filter,
} from 'lucide-react';

interface AnalyticsProps {
    range: string;
    activeGymsCount: number;
    totalMembers: number;
    totalStaff: number;
    activeSubsCount: number;
    memberGrowth: { month: string; count: number }[];
    hourlyDistribution: { hour: string; visits: number }[];
}

export default function Analytics({
    range,
    activeGymsCount,
    totalMembers,
    totalStaff,
    activeSubsCount,
    memberGrowth,
    hourlyDistribution,
}: AnalyticsProps) {
    const maxVisits = Math.max(...hourlyDistribution.map((h) => h.visits), 100);

    return (
        <SuperAdminLayout title="Platform Analytics">
            <SuperAdminPageHeader
                title="Platform Deep-Dive Telemetry"
                subtitle="Cross-tenant athlete enrollment trends, turnstile utilization patterns, and platform capacity analytics."
                icon={BarChart3}
                actions={
                    <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border text-xs font-mono">
                        {['30d', '90d', '1y'].map((r) => (
                            <button
                                key={r}
                                className={`px-3 py-1.5 rounded-lg transition-colors font-medium ${
                                    range === r ? 'bg-brand-gold text-slate-950 font-bold shadow-sm' : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {r.toUpperCase()}
                            </button>
                        ))}
                    </div>
                }
            />

            {/* KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiWidget title="Active Facilities" value={String(activeGymsCount)} icon={Building2} accent="gold" description="Live licensed clubs" />
                <KpiWidget title="Total Athletes" value={String(totalMembers)} icon={Users} accent="cyan" description="Registered gym members" />
                <KpiWidget title="Active Coaches" value={String(totalStaff)} icon={Zap} accent="emerald" description="Staff & trainers" />
                <KpiWidget title="Active SaaS Subs" value={String(activeSubsCount)} icon={TrendingUp} accent="gold" description="B2B subscriptions" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Athlete Growth Trend */}
                <GlassCard className="p-5 sm:p-6 space-y-3.5">
                    <div>
                        <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-brand-gold" />
                            <span>Cumulative Athlete Registration Growth</span>
                        </h2>
                        <p className="text-xs text-muted-foreground">Historical member enrollment trajectory across all tenant nodes</p>
                    </div>

                    <div className="pt-4 grid grid-cols-3 sm:grid-cols-6 gap-3 border-t border-border/60">
                        {memberGrowth.map((g, idx) => {
                            const maxVal = Math.max(...memberGrowth.map((m) => m.count), 10);
                            const heightPct = Math.max(15, Math.round((g.count / maxVal) * 100));

                            return (
                                <div key={idx} className="flex flex-col items-center gap-2">
                                    <div className="w-full h-40 bg-muted/40 rounded-xl flex items-end p-2 relative group">
                                        <div
                                            style={{ height: `${heightPct}%` }}
                                            className="w-full rounded-lg bg-gradient-to-t from-cyan-600 to-cyan-400 transition-all duration-500 group-hover:brightness-110"
                                        />
                                        <div className="absolute inset-x-0 -top-8 hidden group-hover:flex items-center justify-center z-10">
                                            <span className="text-xs font-mono bg-popover text-popover-foreground px-2 py-0.5 rounded shadow border border-border">
                                                {g.count} members
                                            </span>
                                        </div>
                                    </div>
                                    <span className="text-xs font-mono text-muted-foreground">{g.month}</span>
                                    <span className="text-xs sm:text-sm font-mono font-bold text-foreground">{g.count}</span>
                                </div>
                            );
                        })}
                    </div>
                </GlassCard>

                {/* Kiosk Turnstile Utilization Hourly Distribution */}
                <GlassCard className="p-5 sm:p-6 space-y-3.5">
                    <div>
                        <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Zap className="h-4 w-4 text-amber-500" />
                            <span>Kiosk Check-In Rush Hours (24h Distribution)</span>
                        </h2>
                        <p className="text-xs text-muted-foreground">Peak check-in volume hours aggregated across all gym turnstiles</p>
                    </div>

                    <div className="pt-4 grid grid-cols-4 sm:grid-cols-9 gap-2 border-t border-border/60">
                        {hourlyDistribution.map((h, idx) => {
                            const heightPct = Math.max(15, Math.round((h.visits / maxVisits) * 100));

                            return (
                                <div key={idx} className="flex flex-col items-center gap-1.5">
                                    <div className="w-full h-40 bg-muted/40 rounded-xl flex items-end p-1 relative group">
                                        <div
                                            style={{ height: `${heightPct}%` }}
                                            className="w-full rounded-lg bg-gradient-to-t from-brand-gold to-amber-500 transition-all duration-500 group-hover:brightness-110"
                                        />
                                        <div className="absolute inset-x-0 -top-8 hidden group-hover:flex items-center justify-center z-10">
                                            <span className="text-xs font-mono bg-popover text-popover-foreground px-1.5 py-0.5 rounded shadow border border-border">
                                                {h.visits} visits
                                            </span>
                                        </div>
                                    </div>
                                    <span className="text-[11px] font-mono text-muted-foreground truncate">{h.hour}</span>
                                    <span className="text-xs font-mono font-bold text-foreground">{h.visits}</span>
                                </div>
                            );
                        })}
                    </div>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
