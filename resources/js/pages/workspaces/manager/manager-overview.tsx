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
    Calendar,
    Dumbbell,
    Plus,
    QrCode,
    ArrowRight,
    Lock,
    Shield,
    TrendingUp,
} from 'lucide-react';

interface ManagerOverviewProps {
    liveDatabase: LiveDatabase;
    auth: any;
    onNavigateTab: (tab: DashboardTab) => void;
    onOpenAddMember: () => void;
    onOpenQrPoster: () => void;
}

export function ManagerOverview({
    liveDatabase,
    auth,
    onNavigateTab,
    onOpenAddMember,
    onOpenQrPoster,
}: ManagerOverviewProps) {
    const counts = liveDatabase?.counts || {
        totalMembers: 0,
        activeFloor: 0,
        totalPackages: 0,
        activeMemberships: 0,
        scheduledMemberships: 0,
        frozenMemberships: 0,
        expiredMemberships: 0,
    };

    const attendanceLogs = liveDatabase?.attendanceLogs || [];

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="Front Desk & Operations Console"
                subtitle="Live turnstile check-ins, member roster, and desk activity"
                eyebrow="FRONT DESK"
                icon={TrendingUp}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        MANAGER
                    </span>
                }
                actions={
                    <div className="flex items-center gap-2 flex-wrap">
                        <SquircleButton variant="primary" size="sm" icon={Plus} onClick={onOpenAddMember}>
                            Add Member
                        </SquircleButton>
                        <SquircleButton variant="outline" size="sm" icon={QrCode} onClick={onOpenQrPoster}>
                            Print QR Poster
                        </SquircleButton>
                    </div>
                }
            />

            {/* Front Desk Operations KPI Grid */}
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
                    title="Passes Requiring Renewal"
                    value={String(counts.expiredMemberships)}
                    icon={Calendar}
                    accent="rose"
                    description="Expired passes pending desk follow-up"
                />
                <KpiWidget
                    title="Active Package Plans"
                    value={String(counts.totalPackages)}
                    icon={Dumbbell}
                    accent="neutral"
                    description="Available facility memberships"
                />
            </div>

            {/* Option A Financial Governance Security Notice */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[14px] border border-brand-red/30 bg-brand-red/10 p-4 text-foreground backdrop-blur-md">
                <div className="flex items-center gap-3">
                    <div className="rounded-[10px] bg-brand-red/20 p-2.5 text-brand-red">
                        <Lock className="h-5 w-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-brand-red">
                                Option A Financial Governance Active
                            </span>
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Gross collections, receivables aging, and general transaction ledgers are restricted to executive owners. Managers may access assigned refund verification workflows.
                        </p>
                    </div>
                </div>
                <SquircleButton
                    variant="outline"
                    size="sm"
                    icon={Shield}
                    onClick={() => onNavigateTab('finance')}
                >
                    Assigned Refunds
                </SquircleButton>
            </div>

            {/* Recent Check-Ins & Floor Activity */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-semibold text-foreground">Front Desk Live Turnstile Stream</h3>
                        <p className="text-xs text-muted-foreground">Real-time attendance logs processed at the reception kiosk.</p>
                    </div>
                    <SquircleButton variant="outline" size="sm" onClick={() => onNavigateTab('attendance')}>
                        View Full Attendance Log
                    </SquircleButton>
                </div>

                <DataTable headers={['Member', 'Code', 'Check-In', 'Method', 'Status']}>
                    {attendanceLogs.slice(0, 6).map((log) => (
                        <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3.5 font-medium text-foreground">{log.name}</td>
                            <td className="px-5 py-3.5 text-xs font-mono text-muted-foreground">{log.memberCode}</td>
                            <td className="px-5 py-3.5 text-xs font-mono text-foreground">{log.checkInTime || log.time}</td>
                            <td className="px-5 py-3.5 text-xs capitalize text-muted-foreground">{log.method.replace('_', ' ')}</td>
                            <td className="px-5 py-3.5">
                                <StatusBadge
                                    status={log.status === 'active_on_floor' ? 'active' : 'approved'}
                                    label={log.status === 'active_on_floor' ? 'On Floor' : 'Completed'}
                                    size="sm"
                                />
                            </td>
                        </tr>
                    ))}
                    {attendanceLogs.length === 0 && (
                        <tr>
                            <td colSpan={5} className="px-5 py-8 text-center text-xs text-muted-foreground">
                                No check-in activity recorded today. Scan athlete QR codes to start live logging.
                            </td>
                        </tr>
                    )}
                </DataTable>
            </div>
        </div>
    );
}
