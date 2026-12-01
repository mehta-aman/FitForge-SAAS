import React from 'react';
import { Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    AlertTriangle,
    Mail,
    Phone,
    Building2,
    Calendar,
    ArrowLeft,
    CheckCircle2,
} from 'lucide-react';

interface OverdueItem {
    id: number;
    invoice_number: string;
    gym_id: number;
    gym_name: string;
    owner_name: string;
    owner_email: string;
    owner_phone?: string;
    total_amount: number;
    total_formatted: string;
    due_date: string;
    days_overdue: number;
}

interface OverdueProps {
    overdueInvoices: OverdueItem[];
}

export default function OverdueInvoices({ overdueInvoices }: OverdueProps) {
    return (
        <SuperAdminLayout title="Overdue SaaS Invoices">
            <SuperAdminPageHeader
                title="Delinquent Accounts & Overdue Invoices"
                subtitle="Gym facilities with outstanding SaaS licensing fees past due date."
                icon={AlertTriangle}
                actions={
                    <div className="text-xs sm:text-sm font-mono bg-rose-500/10 text-rose-500 px-3.5 py-2 rounded-xl border border-rose-500/20 font-bold">
                        {overdueInvoices.length} Overdue Accounts
                    </div>
                }
            />

            {overdueInvoices.length === 0 ? (
                <GlassCard className="p-12 text-center space-y-3">
                    <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                        <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground">Zero Overdue Accounts</h3>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
                        All active gym facilities have current licensing payments.
                    </p>
                </GlassCard>
            ) : (
                <div className="space-y-4">
                    {overdueInvoices.map((inv) => (
                        <GlassCard key={inv.id} className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2.5">
                                    <h3 className="font-bold text-sm sm:text-base text-foreground">{inv.gym_name}</h3>
                                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500 font-bold border border-rose-500/20">
                                        {inv.days_overdue} days overdue
                                    </span>
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                    Owner: {inv.owner_name} • Email: {inv.owner_email} {inv.owner_phone ? `• ${inv.owner_phone}` : ''}
                                </div>
                                <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                                    Invoice {inv.invoice_number} • Due since {inv.due_date}
                                </div>
                            </div>

                            <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                                <div className="text-right">
                                    <span className="text-sm sm:text-base font-mono font-bold text-rose-500 block">
                                        {inv.total_formatted}
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">Unpaid balance</span>
                                </div>
                                <Link href={`/super-admin/gyms/${inv.gym_id}`}>
                                    <SquircleButton variant="outline" size="sm">
                                        Inspect Facility
                                    </SquircleButton>
                                </Link>
                            </div>
                        </GlassCard>
                    ))}
                </div>
            )}
        </SuperAdminLayout>
    );
}
