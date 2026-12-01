import React from 'react';
import { Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Download,
    Building2,
    Users,
    FileSpreadsheet,
    ShieldAlert,
    History,
    CheckCircle2,
    Lock,
    Clock,
    Layers,
} from 'lucide-react';

interface ExportStats {
    total_gyms: number;
    total_members_aggregate?: number;
    total_saas_invoices: number;
    total_audit_logs: number;
}

interface ExportProps {
    stats: ExportStats;
}

export default function DataExport({ stats }: ExportProps) {
    return (
        <SuperAdminLayout
            title="Data Export Center"
            subtitle="Regulated, auditable data extraction for compliance, backup, and external analytics"
            breadcrumbs={[
                { label: 'Central Data Management' },
                { label: 'Data Export Center' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Platform Data Export Workstation"
                    subtitle="Regulated, auditable data extraction for compliance, backup, and multi-tenant reporting."
                    icon={Download}
                    actions={
                        <Link href="/super-admin/data/explorer">
                            <SquircleButton variant="outline" size="sm" icon={Layers}>
                                Back to Inventory
                            </SquircleButton>
                        </Link>
                    }
                />

                {/* Sub-Navigation Navigation Pills */}
                <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
                    <Link
                        href="/super-admin/data/explorer"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                    >
                        Tenant Inventory
                    </Link>
                    <Link
                        href="/super-admin/data/export"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-brand-red text-white shadow-xs"
                    >
                        Export Center
                    </Link>
                    <Link
                        href="/super-admin/data/archived"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                    >
                        Suspended & Archived
                    </Link>
                    <Link
                        href="/super-admin/data/retention"
                        className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                    >
                        Retention Schedules
                    </Link>
                </div>

                {/* Security Compliance Notice */}
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start gap-3.5">
                    <ShieldAlert className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                    <div className="text-xs text-foreground space-y-1">
                        <div className="font-bold text-amber-500 uppercase tracking-wider text-[11px]">
                            Mandatory Audit & Privacy Enforcement Notice
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                            All data export operations trigger an immutable audit event recording administrator identity, IP address, and timestamp. Per FitForge data governance boundaries, export packages strictly exclude private member fitness profiles, workout logs, biometrics, and member personal payments.
                        </p>
                    </div>
                </div>

                {/* Export Options Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Gym Directory Export */}
                    <GlassCard className="p-6 space-y-4 border-t-4 border-t-brand-red flex flex-col justify-between">
                        <div className="space-y-3">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red">
                                        <Building2 className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-foreground text-sm">Gym & Tenant Directory</h3>
                                        <p className="text-xs text-muted-foreground">Facility profiles, contacts, statuses, and plans</p>
                                    </div>
                                </div>
                                <span className="text-[11px] font-mono text-muted-foreground px-2 py-0.5 rounded-full bg-muted border border-border">
                                    {stats.total_gyms} records
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Includes gym identifiers, business types, primary email/phone, city locations, operational statuses, and assigned SaaS tiers.
                            </p>
                            <div className="p-2.5 bg-muted/30 rounded-xl border border-border text-[11px] text-muted-foreground flex items-center gap-2">
                                <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                <span>Zero-PII Sanitized: No athlete medical or training records included.</span>
                            </div>
                        </div>
                        <a
                            href="/super-admin/data/export/gyms"
                            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-brand-red hover:bg-brand-red-hover text-white transition-colors shadow-xs"
                        >
                            <Download className="h-4 w-4" />
                            Download Gyms CSV (UTF-8)
                        </a>
                    </GlassCard>

                    {/* Audit Logs Export */}
                    <GlassCard className="p-6 space-y-4 border-t-4 border-t-blue-500 flex flex-col justify-between">
                        <div className="space-y-3">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                                        <History className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-foreground text-sm">Platform Audit Trail</h3>
                                        <p className="text-xs text-muted-foreground">Cross-tenant immutable security & activity events</p>
                                    </div>
                                </div>
                                <span className="text-[11px] font-mono text-muted-foreground px-2 py-0.5 rounded-full bg-muted border border-border">
                                    {stats.total_audit_logs} records
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Includes actor user IDs, roles, impersonation contexts, target entity details, IP addresses, justification reasons, and ISO timestamps.
                            </p>
                            <div className="p-2.5 bg-muted/30 rounded-xl border border-border text-[11px] text-muted-foreground flex items-center gap-2">
                                <CheckCircle2 className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                                <span>Cryptographically sequenced ledger for compliance audits.</span>
                            </div>
                        </div>
                        <a
                            href="/super-admin/data/export/audit-logs"
                            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border transition-colors shadow-xs"
                        >
                            <Download className="h-4 w-4" />
                            Download Audit Trail CSV (UTF-8)
                        </a>
                    </GlassCard>
                </div>
            </div>
        </SuperAdminLayout>
    );
}
