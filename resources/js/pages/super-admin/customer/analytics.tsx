import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import {
    BarChart3,
    Clock,
    TrendingUp,
    ShieldCheck,
    AlertCircle,
} from 'lucide-react';

interface CategoryCount {
    name: string;
    count: number;
}

interface AnalyticsProps {
    metrics: {
        total_tickets: number;
        open_tickets: number;
        resolved_tickets: number;
        avg_resolution_hours: number;
        sla_compliance_rate: number;
        categories: CategoryCount[];
    };
}

export default function SupportAnalyticsView({ metrics }: AnalyticsProps) {
    return (
        <SuperAdminLayout
            title="Customer Support & SLA Analytics"
            subtitle="Resolution speed, SLA compliance metrics, and inquiry categorization"
            breadcrumbs={[
                { label: 'Customer Operations' },
                { label: 'Support Analytics' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Customer Support & SLA Analytics"
                    subtitle="Resolution speed, SLA compliance metrics, and inquiry categorization"
                    icon={BarChart3}
                />

                {/* Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <GlassCard className="p-4 sm:p-5 min-h-[128px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Inquiries</span>
                            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
                                <BarChart3 className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold font-mono text-foreground mt-2">{metrics.total_tickets}</div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[128px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">Avg Resolution</span>
                            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                <Clock className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold font-mono text-emerald-500 mt-2">
                            {metrics.avg_resolution_hours} <span className="text-xs font-normal text-muted-foreground">Hours</span>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[128px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-gold">SLA Compliance</span>
                            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-brand-gold/10 flex items-center justify-center text-brand-gold">
                                <ShieldCheck className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold font-mono text-brand-gold mt-2">
                            {metrics.sla_compliance_rate}%
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[128px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-500">Open Backlog</span>
                            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                                <AlertCircle className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold font-mono text-amber-500 mt-2">
                            {metrics.open_tickets}
                        </div>
                    </GlassCard>
                </div>

                {/* Categories breakdown */}
                <GlassCard className="p-6 sm:p-8 space-y-6 border border-border">
                    <div className="flex items-center justify-between border-b border-border pb-4">
                        <h3 className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2">
                            <BarChart3 className="h-5 w-5 text-brand-gold" />
                            Inquiry Distribution by Category
                        </h3>
                        <span className="text-xs text-muted-foreground font-mono">100% Breakdown</span>
                    </div>

                    <div className="space-y-4">
                        {metrics.categories.map((cat) => {
                            const pct = metrics.total_tickets > 0 ? Math.round((cat.count / metrics.total_tickets) * 100) : 0;
                            return (
                                <div key={cat.name} className="space-y-2">
                                    <div className="flex justify-between text-xs sm:text-sm">
                                        <span className="text-foreground font-medium">{cat.name}</span>
                                        <div className="flex items-center gap-3">
                                            <span className="font-mono text-muted-foreground">{cat.count} inquiries</span>
                                            <span className="font-mono font-semibold text-brand-gold text-xs">{pct}%</span>
                                        </div>
                                    </div>
                                    <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-brand-gold rounded-full transition-all duration-500"
                                            style={{
                                                width: `${pct}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
