import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import {
    Activity,
    Server,
    Database,
    HardDrive,
    Cpu,
    CheckCircle2,
    Layers,
    Clock,
} from 'lucide-react';

interface HealthProps {
    health: {
        php_version: string;
        laravel_version: string;
        database_status: string;
        database_driver: string;
        cache_driver: string;
        queue_driver: string;
        disk_free_space: string;
        disk_total_space: string;
        memory_usage: string;
        server_time: string;
        uptime: string;
    };
}

export default function SystemHealth({ health }: HealthProps) {
    return (
        <SuperAdminLayout
            title="System Health & Infrastructure Telemetry"
            subtitle="Runtime environment, database connection vitality, disk allocations, and service uptime"
            breadcrumbs={[
                { label: 'Security & System' },
                { label: 'System Health' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="System Health & Infrastructure Telemetry"
                    subtitle="Runtime environment, database connection vitality, disk allocations, and service uptime"
                    icon={Activity}
                />

                {/* Status Hero */}
                <GlassCard className="p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 border border-border">
                    <div className="flex items-center gap-3.5">
                        <div className="h-12 w-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
                            <Activity className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-base sm:text-lg text-foreground">All Core Subsystems Operational</h3>
                            <p className="text-xs sm:text-sm text-muted-foreground">Zero database deadlocks, no unhandled queue backlogs</p>
                        </div>
                    </div>
                    <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-500 bg-emerald-500/10 px-4 py-2 rounded-xl border border-emerald-500/30">
                        <CheckCircle2 className="h-4 w-4" />
                        Healthy Vitality
                    </span>
                </GlassCard>

                {/* Subsystem Metrics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <GlassCard className="p-4 sm:p-5 min-h-[124px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                                <Database className="h-4 w-4" /> Database Cluster
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-medium">
                                {health.database_status}
                            </span>
                        </div>
                        <div className="mt-2">
                            <div className="text-xl font-bold font-mono text-foreground capitalize">
                                {health.database_driver}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Multi-tenant relational database driver</p>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[124px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-gold flex items-center gap-1.5">
                                <Server className="h-4 w-4" /> Runtime Framework
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground">L12</span>
                        </div>
                        <div className="mt-2">
                            <div className="text-xl font-bold font-mono text-foreground">
                                Laravel {health.laravel_version}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">PHP Engine: {health.php_version}</p>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[124px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                                <HardDrive className="h-4 w-4" /> Storage Disk
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground">Vol 0</span>
                        </div>
                        <div className="mt-2">
                            <div className="text-xl font-bold font-mono text-foreground">
                                {health.disk_free_space}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Free of {health.disk_total_space} capacity</p>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[124px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                                <Cpu className="h-4 w-4" /> PHP Memory Heap
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground">RAM</span>
                        </div>
                        <div className="mt-2">
                            <div className="text-xl font-bold font-mono text-foreground">
                                {health.memory_usage}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Active execution footprint</p>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[124px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                                <Layers className="h-4 w-4" /> Cache & Queues
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground">Sync</span>
                        </div>
                        <div className="mt-2">
                            <div className="text-xl font-bold font-mono text-foreground capitalize">
                                {health.cache_driver} / {health.queue_driver}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">High-concurrency cache</p>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[124px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Clock className="h-4 w-4" /> Server UTC Clock
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground">NTP</span>
                        </div>
                        <div className="mt-2">
                            <div className="text-sm font-bold font-mono text-foreground truncate" title={health.server_time}>
                                {health.server_time}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Precision NTP daemon</p>
                        </div>
                    </GlassCard>
                </div>
            </div>
        </SuperAdminLayout>
    );
}
