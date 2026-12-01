import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import {
    ShieldCheck,
    Activity,
    CheckCircle2,
    Lock,
    AlertTriangle,
} from 'lucide-react';

interface SecurityAlert {
    id: number;
    severity: string;
    event: string;
    description: string;
    timestamp: string;
}

interface MonitoringProps {
    alerts: SecurityAlert[];
    summary: {
        total_threats_blocked: number;
        failed_logins_24h: number;
        security_posture_score: number;
    };
}

export default function SecurityMonitoring({ alerts, summary }: MonitoringProps) {
    return (
        <SuperAdminLayout
            title="Platform Security Posture & Threat Monitoring"
            subtitle="Real-time security telemetry, firewall barriers, and privilege monitoring"
            breadcrumbs={[
                { label: 'Security & System' },
                { label: 'Security Monitoring' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Platform Security Posture & Threat Monitoring"
                    subtitle="Real-time security telemetry, firewall barriers, and privilege monitoring"
                    icon={Activity}
                />

                {/* Metric Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <GlassCard className="p-4 sm:p-5 min-h-[128px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">Security Posture</span>
                            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                <ShieldCheck className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-2">
                            <div className="text-2xl font-bold font-mono text-emerald-500">
                                {summary.security_posture_score}%
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Cryptographic bcrypt & Fortify 2FA isolation</p>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[128px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Threats Blocked</span>
                            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
                                <Lock className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-2">
                            <div className="text-2xl font-bold font-mono text-foreground">
                                {summary.total_threats_blocked}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">WAF & rate limiter barrier drops</p>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-4 sm:p-5 min-h-[128px] flex flex-col justify-between border border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-gold">Failed Logins (24h)</span>
                            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-brand-gold/10 flex items-center justify-center text-brand-gold">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-2">
                            <div className="text-2xl font-bold font-mono text-brand-gold">
                                {summary.failed_logins_24h}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Normal credential mismatch rate</p>
                        </div>
                    </GlassCard>
                </div>

                {/* Security Event Feed */}
                <GlassCard className="p-6 sm:p-8 space-y-5 border border-border">
                    <div className="flex items-center justify-between border-b border-border pb-4">
                        <h3 className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2.5">
                            <ShieldCheck className="h-5 w-5 text-emerald-500" />
                            Platform Security Guarantees & Real-Time Telemetry
                        </h3>
                        <span className="text-xs font-mono text-muted-foreground">Continuous Integrity Loop</span>
                    </div>

                    <div className="space-y-3.5">
                        {alerts.map((alert) => (
                            <div key={alert.id} className="p-4 sm:p-5 bg-muted/40 border border-border rounded-xl space-y-2 hover:border-border/80 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                        <h4 className="font-semibold text-sm sm:text-base text-foreground">{alert.event}</h4>
                                    </div>
                                    <span className="text-xs text-muted-foreground font-mono">{alert.timestamp}</span>
                                </div>
                                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{alert.description}</p>
                            </div>
                        ))}
                    </div>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
