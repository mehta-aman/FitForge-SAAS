import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    ShieldCheck,
    Clock,
    UserX,
    FileCheck,
    Trash2,
    AlertCircle,
} from 'lucide-react';

interface RetentionProps {
    retention_policy: {
        audit_logs_retention_days: number;
        inactive_accounts_retention_days: number;
        financial_invoices_retention_days: number;
    };
    pending_deletions: any[];
}

export default function DataRetention({ retention_policy, pending_deletions }: RetentionProps) {
    return (
        <SuperAdminLayout
            title="Data Retention & Deletion Compliance"
            subtitle="GDPR, statutory tax compliance, and automated retention lifecycle schedules"
            breadcrumbs={[
                { label: 'Central Data Management' },
                { label: 'Data Retention & Deletion Requests' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Data Retention & Deletion Compliance"
                    subtitle="GDPR, statutory tax compliance, and automated retention lifecycle schedules"
                    icon={ShieldCheck}
                />

                {/* Policies Overview */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <GlassCard className="p-5 space-y-2">
                        <div className="flex items-center gap-2 text-brand-gold text-[11px] font-semibold uppercase tracking-wider">
                            <ShieldCheck className="h-4 w-4" />
                            Security Audit Trail
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-foreground">
                            {retention_policy.audit_logs_retention_days / 365} Years
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Statutory compliance minimum for immutable security forensics.
                        </p>
                    </GlassCard>

                    <GlassCard className="p-5 space-y-2">
                        <div className="flex items-center gap-2 text-brand-cyan text-[11px] font-semibold uppercase tracking-wider">
                            <FileCheck className="h-4 w-4" />
                            Financial Tax Invoices
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-foreground">
                            {retention_policy.financial_invoices_retention_days / 365} Years
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Legal statutory period for SaaS payment records and tax receipts.
                        </p>
                    </GlassCard>

                    <GlassCard className="p-5 space-y-2">
                        <div className="flex items-center gap-2 text-amber-500 text-[11px] font-semibold uppercase tracking-wider">
                            <Clock className="h-4 w-4" />
                            Dormant Inactive Accounts
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-foreground">
                            {retention_policy.inactive_accounts_retention_days / 365} Years
                        </div>
                        <p className="text-xs text-muted-foreground">
                            GDPR right-to-be-forgotten threshold for dormant accounts.
                        </p>
                    </GlassCard>
                </div>

                {/* Pending Deletion / Review Queue */}
                <GlassCard className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <UserX className="h-4.5 w-4.5 text-rose-500" />
                            <span>Dormant Account Deletion Review Queue ({pending_deletions.length})</span>
                        </h3>
                    </div>

                    {pending_deletions.length === 0 ? (
                        <p className="text-xs sm:text-sm text-muted-foreground py-6 text-center">
                            No dormant records pending statutory deletion.
                        </p>
                    ) : (
                        <div className="divide-y divide-border">
                            {pending_deletions.map((u) => (
                                <div key={u.id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                                    <div>
                                        <div className="font-bold text-foreground text-xs sm:text-sm">{u.name}</div>
                                        <div className="text-xs text-muted-foreground">{u.email} • {u.gym?.name ?? 'Global'} • Inactive since: {new Date(u.created_at).toLocaleDateString()}</div>
                                    </div>
                                    <span className="text-[11px] text-amber-500 font-mono font-medium">Dormant &gt; 2 Years</span>
                                </div>
                            ))}
                        </div>
                    )}
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
