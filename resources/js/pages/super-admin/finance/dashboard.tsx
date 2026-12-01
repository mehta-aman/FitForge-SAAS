import React from 'react';
import { Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { KpiWidget } from '@/components/ui/kpi-widget';
import {
    TrendingUp,
    CreditCard,
    DollarSign,
    Receipt,
    FileText,
    AlertTriangle,
    RotateCcw,
    Clock,
    Plus,
    Building2,
} from 'lucide-react';

interface FinanceDashboardProps {
    metrics: {
        total_revenue_formatted: string;
        today_collection_formatted: string;
        month_collection_formatted: string;
        year_collection_formatted: string;
        pending_invoices: number;
        outstanding_dues_formatted: string;
        overdue_payments: number;
    };
    recentPayments: any[];
}

export default function FinanceDashboard({ metrics, recentPayments }: FinanceDashboardProps) {
    return (
        <SuperAdminLayout title="SaaS Financial Dashboard">
            <SuperAdminPageHeader
                title="FitForge SaaS Financial Operations"
                subtitle="Platform revenue accounting, software licensing collections, receivables ledger, and overdue dues management."
                icon={TrendingUp}
                actions={
                    <>
                        <Link href="/super-admin/finance/payments">
                            <SquircleButton variant="gold" size="sm" icon={Receipt}>
                                All Payments Ledger
                            </SquircleButton>
                        </Link>
                        <Link href="/super-admin/finance/invoices">
                            <SquircleButton variant="outline" size="sm" icon={FileText}>
                                Tax Invoices
                            </SquircleButton>
                        </Link>
                    </>
                }
            />

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiWidget
                    title="Total SaaS Collections"
                    value={metrics.total_revenue_formatted}
                    icon={DollarSign}
                    accent="gold"
                    description="All-time platform revenue"
                />
                <KpiWidget
                    title="This Month Cashflow"
                    value={metrics.month_collection_formatted}
                    icon={TrendingUp}
                    accent="emerald"
                    description="Current month realized"
                />
                <KpiWidget
                    title="Today's Collections"
                    value={metrics.today_collection_formatted}
                    icon={Receipt}
                    accent="cyan"
                    description="Collected in last 24h"
                />
                <KpiWidget
                    title="Outstanding Receivables"
                    value={metrics.outstanding_dues_formatted}
                    icon={AlertTriangle}
                    accent="gold"
                    description={`${metrics.overdue_payments} overdue invoices`}
                />
            </div>

            {/* Recent Payments Section */}
            <GlassCard className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <CreditCard className="h-4 w-4 text-brand-gold" />
                            <span>Recent SaaS Collections Ledger</span>
                        </h2>
                        <p className="text-xs text-muted-foreground">Latest transactions credited to FitForge account</p>
                    </div>
                    <Link href="/super-admin/finance/payments" className="text-xs text-brand-gold hover:underline font-medium">
                        View Complete Ledger →
                    </Link>
                </div>

                {recentPayments.length === 0 ? (
                    <div className="p-8 text-center text-sm text-muted-foreground border border-dashed border-border/60 rounded-xl">
                        No transactions recorded yet.
                    </div>
                ) : (
                    <div className="divide-y divide-border/60">
                        {recentPayments.map((p) => (
                            <div key={p.id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                                <div>
                                    <div className="font-semibold text-foreground text-sm">{p.gym?.name ?? 'Platform Global'}</div>
                                    <div className="text-xs font-mono text-muted-foreground">
                                        Ref: {p.payment_reference} • Method: {p.payment_method}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="font-mono font-bold text-emerald-500 block text-sm sm:text-base">
                                        ₹{parseFloat(p.amount).toLocaleString()}
                                    </span>
                                    <span className="text-xs text-muted-foreground font-mono">{p.payment_date}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </GlassCard>
        </SuperAdminLayout>
    );
}
