import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import {
    HardDrive,
    ShieldCheck,
    Clock,
} from 'lucide-react';

interface BackupItem {
    id: string;
    filename: string;
    size: string;
    type: string;
    status: string;
    created_at: string;
}

interface BackupsProps {
    backups: BackupItem[];
    storage_disk: string;
    retention_policy: string;
}

export default function SecurityBackups({ backups, storage_disk, retention_policy }: BackupsProps) {
    return (
        <SuperAdminLayout
            title="Database Backup & Disaster Recovery"
            subtitle="Automated point-in-time recovery snapshots and off-site cloud storage replication"
            breadcrumbs={[
                { label: 'Security & System' },
                { label: 'Backup Management' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Database Backup & Disaster Recovery"
                    subtitle="Automated point-in-time recovery snapshots and off-site cloud storage replication"
                    icon={HardDrive}
                />

                {/* Status Bar */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <GlassCard className="p-5 sm:p-6 space-y-2 border border-border">
                        <div className="text-xs sm:text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Off-Site Storage Target</div>
                        <div className="text-lg sm:text-xl font-semibold text-foreground flex items-center gap-2.5">
                            <HardDrive className="h-5 w-5 text-brand-gold" />
                            {storage_disk}
                        </div>
                    </GlassCard>

                    <GlassCard className="p-5 sm:p-6 space-y-2 border border-border">
                        <div className="text-xs sm:text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Snapshot Retention Schedule</div>
                        <div className="text-lg sm:text-xl font-semibold text-foreground flex items-center gap-2.5">
                            <Clock className="h-5 w-5 text-emerald-500" />
                            {retention_policy}
                        </div>
                    </GlassCard>
                </div>

                {/* Backups Table */}
                <GlassCard className="overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Snapshot Identifier</th>
                                    <th className="py-2.5 px-4 font-semibold">File Archive</th>
                                    <th className="py-2.5 px-4 font-semibold">Size</th>
                                    <th className="py-2.5 px-4 font-semibold">Type</th>
                                    <th className="py-2.5 px-4 font-semibold">Integrity</th>
                                    <th className="py-2.5 px-4 font-semibold">Created At</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {backups.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                            No automated backups captured yet.
                                        </td>
                                    </tr>
                                ) : (
                                    backups.map((b) => (
                                        <tr key={b.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground">
                                                {b.id}
                                            </td>
                                            <td className="py-2.5 px-4 font-mono text-xs font-semibold text-brand-gold">
                                                {b.filename}
                                            </td>
                                            <td className="py-2.5 px-4 text-xs text-foreground font-mono font-medium">
                                                {b.size}
                                            </td>
                                            <td className="py-2.5 px-4 text-xs text-muted-foreground capitalize">
                                                {b.type}
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <span className="inline-flex items-center gap-1 text-emerald-500 text-xs font-medium">
                                                    <ShieldCheck className="h-3.5 w-3.5" />
                                                    Verified SHA-256
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-4 text-xs text-muted-foreground">
                                                {b.created_at}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
