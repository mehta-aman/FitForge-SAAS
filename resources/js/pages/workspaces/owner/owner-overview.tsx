import React from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable } from '@/components/ui/data-table';
import type { LiveDatabase, DashboardTab } from '@/types/dashboard';
import {
    Activity,
    Users,
    DollarSign,
    CreditCard,
    Plus,
    QrCode,
    ArrowRight,
    AlertCircle,
    ShieldAlert,
    RotateCcw,
    LayoutDashboard,
} from 'lucide-react';

interface OwnerOverviewProps {
    liveDatabase: LiveDatabase;
    auth: any;
    onNavigateTab: (tab: DashboardTab) => void;
    onOpenAddMember: () => void;
    onOpenCollectDues: () => void;
    onOpenQrPoster: () => void;
}

export function OwnerOverview({
    liveDatabase,
    auth,
    onNavigateTab,
    onOpenAddMember,
    onOpenCollectDues,
    onOpenQrPoster,
}: OwnerOverviewProps) {
    const currency = liveDatabase?.currencySymbol || '₹';
    const counts = liveDatabase?.counts || {
        totalMembers: 0,
        activeFloor: 0,
        totalPackages: 0,
        revenueMTD: `${currency}0.00`,
        outstandingDues: `${currency}0.00`,
        authorizedRefunds: `${currency}0.00`,
        pendingRefunds: 0,
        activeMemberships: 0,
        scheduledMemberships: 0,
        frozenMemberships: 0,
        expiredMemberships: 0,
    };

    const hasPendingRefunds = Number(counts.pendingRefunds) > 0;
    const hasExpiredPasses = Number(counts.expiredMemberships) > 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="Executive Control Center"
                subtitle="Live gym check-ins, active members, and monthly collections"
                eyebrow="FACILITY OVERVIEW"
                icon={LayoutDashboard}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        OWNER
                    </span>
                }
                actions={
                    <div className="flex items-center gap-2 flex-wrap">
                        <SquircleButton variant="primary" size="sm" icon={Plus} onClick={onOpenAddMember}>
                            Add Member
                        </SquircleButton>
                        <SquircleButton variant="secondary" size="sm" icon={CreditCard} onClick={onOpenCollectDues}>
                            Collect Dues
                        </SquircleButton>
                        <SquircleButton variant="outline" size="sm" icon={QrCode} onClick={onOpenQrPoster}>
                            Print QR Poster
                        </SquircleButton>
                    </div>
                }
            />

            {/* Primary Executive KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiWidget
                    title="Active Floor Athletes"
                    value={String(counts.activeFloor)}
                    icon={Activity}
                    accent="red"
                    description="Real-time checked in at turnstile"
                />
                <KpiWidget
                    title="Total Active Members"
                    value={String(counts.totalMembers)}
                    icon={Users}
                    accent="cyan"
                    description={`${counts.activeMemberships} active / ${counts.expiredMemberships} expired passes`}
                />
                <KpiWidget
                    title="Gross Collections MTD"
                    value={counts.revenueMTD}
                    icon={DollarSign}
                    accent="emerald"
                    trend={{ value: 'Realized Revenue', isPositive: true }}
                    description="Realized cashflow in current month"
                />
                <KpiWidget
                    title="Outstanding Member Dues"
                    value={counts.outstandingDues}
                    icon={CreditCard}
                    accent="rose"
                    trend={{ value: 'Receivables', isPositive: false }}
                    description="Uncollected member contract balances"
                />
            </div>

            {/* Operational & Financial Alert Stream */}
            {(hasPendingRefunds || hasExpiredPasses) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {hasPendingRefunds && (
                        <div className="flex items-center justify-between rounded-[12px] border border-amber-500/30 bg-amber-500/10 p-4 text-foreground">
                            <div className="flex items-center gap-3">
                                <div className="rounded-[8px] bg-amber-500/20 p-2 text-amber-600 dark:text-amber-400 shrink-0">
                                    <ShieldAlert className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                        Pending Refund Cases ({counts.pendingRefunds})
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                        Member refund applications require executive review and authorization.
                                    </p>
                                </div>
                            </div>
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                icon={ArrowRight}
                                onClick={() => onNavigateTab('finance')}
                                className="shrink-0"
                            >
                                Review Cases
                            </SquircleButton>
                        </div>
                    )}

                    {hasExpiredPasses && (
                        <div className="flex items-center justify-between rounded-[12px] border border-rose-500/30 bg-rose-500/10 p-4 text-foreground">
                            <div className="flex items-center gap-3">
                                <div className="rounded-[8px] bg-rose-500/20 p-2 text-rose-600 dark:text-rose-400 shrink-0">
                                    <AlertCircle className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                                        Expired Memberships ({counts.expiredMemberships})
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                        Members with lapsed passes pending front-desk renewal outreach.
                                    </p>
                                </div>
                            </div>
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                icon={RotateCcw}
                                onClick={() => onNavigateTab('memberships')}
                                className="shrink-0"
                            >
                                Manage Plans
                            </SquircleButton>
                        </div>
                    )}
                </div>
            )}

            {/* Recent Check-Ins & Floor Activity Standardized Container */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-bold text-foreground tracking-tight">Live Turnstile & Check-In Stream</h3>
                        <p className="text-xs text-muted-foreground">Real-time attendance logs processed at the reception kiosk.</p>
                    </div>
                    <SquircleButton variant="outline" size="sm" icon={ArrowRight} onClick={() => onNavigateTab('attendance')}>
                        Full Attendance Log
                    </SquircleButton>
                </div>

                <DataTable headers={['Member', 'Code', 'Check-In', 'Method', 'Status']}>
                    {liveDatabase?.attendanceLogs?.slice(0, 6).map((log) => (
                        <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3 font-medium text-foreground">{log.name}</td>
                            <td className="px-4 py-3 text-xs font-mono text-muted-foreground">{log.memberCode}</td>
                            <td className="px-4 py-3 text-xs font-mono">{log.checkInTime || log.time}</td>
                            <td className="px-4 py-3 text-xs capitalize text-muted-foreground">{log.method.replace('_', ' ')}</td>
                            <td className="px-4 py-3">
                                <StatusBadge
                                    status={log.status === 'active_on_floor' ? 'active' : 'approved'}
                                    label={log.status === 'active_on_floor' ? 'On Floor' : 'Completed'}
                                    size="sm"
                                />
                            </td>
                        </tr>
                    ))}
                    {(!liveDatabase?.attendanceLogs || liveDatabase.attendanceLogs.length === 0) && (
                        <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted-foreground">
                                No check-in activity recorded today. Scan athlete QR codes to start live logging.
                            </td>
                        </tr>
                    )}
                </DataTable>
            </div>
        </div>
    );
}
