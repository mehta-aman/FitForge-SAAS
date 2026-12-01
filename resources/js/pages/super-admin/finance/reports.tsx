import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    BarChart3,
    TrendingUp,
    Download,
    CreditCard,
    DollarSign,
    CheckCircle2,
} from 'lucide-react';

interface ReportsProps {
    totalCollected: number;
    totalCollectedFormatted: string;
    paymentMethods: { payment_method: string; total_amount: number }[];
}

export default function Reports({ totalCollected, totalCollectedFormatted, paymentMethods }: ReportsProps) {
    return (
        <SuperAdminLayout title="Revenue & Tax Reports">
            <SuperAdminPageHeader
                title="SaaS Revenue Accounting & Tax Reports"
                subtitle="Consolidated ledger summaries, payment gateway reconciliation, and financial audit documentation."
                icon={BarChart3}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <GlassCard className="p-6 space-y-2">
                    <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">
                        All-Time B2B Collections
                    </span>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-brand-gold">{totalCollectedFormatted}</div>
                    <span className="text-xs text-emerald-500 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="h-4 w-4" /> Fully verified ledger
                    </span>
                </GlassCard>
            </div>

            <GlassCard className="p-6 space-y-4">
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                    <CreditCard className="h-4.5 w-4.5 text-brand-gold" />
                    <span>Payment Method Breakdown</span>
                </h3>

                <div className="space-y-3">
                    {paymentMethods.length === 0 ? (
                        <div className="p-8 text-center text-xs sm:text-sm text-muted-foreground">
                            No collection records to break down.
                        </div>
                    ) : (
                        paymentMethods.map((pm, i) => (
                            <div key={i} className="p-3.5 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between text-xs sm:text-sm">
                                <span className="font-semibold text-foreground">{pm.payment_method}</span>
                                <span className="font-mono font-bold text-foreground text-xs sm:text-sm">
                                    ₹{parseFloat(String(pm.total_amount)).toLocaleString()}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </GlassCard>
        </SuperAdminLayout>
    );
}
