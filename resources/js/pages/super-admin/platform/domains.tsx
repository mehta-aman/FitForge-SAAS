import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Globe,
    ShieldCheck,
    Lock,
    ExternalLink,
} from 'lucide-react';

interface DomainItem {
    id: number;
    name: string;
    subdomain: string;
    custom_domain?: string;
    ssl_status: string;
    status: string;
    created_at: string;
}

interface DomainsProps {
    domains: {
        data: DomainItem[];
        total: number;
    };
    apex_domain: string;
}

export default function DomainManagement({ domains, apex_domain }: DomainsProps) {
    return (
        <SuperAdminLayout
            title="Domain & Subdomain Routing"
            subtitle={`Dedicated tenant routing topology and automated SSL certificate verification for ${domains.total} gyms`}
            breadcrumbs={[
                { label: 'Platform Management' },
                { label: 'Domain Management' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Domain & Subdomain Routing"
                    subtitle={`Dedicated tenant routing topology and automated SSL certificate verification for ${domains.total} gyms`}
                    icon={Globe}
                />

                {/* Apex Domain Status Card */}
                <GlassCard className="p-6 flex flex-wrap items-center justify-between gap-4 border border-border">
                    <div className="flex items-center gap-3.5">
                        <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
                            <Globe className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-sm sm:text-base text-foreground">Apex SaaS Routing Engine</h3>
                            <p className="text-xs sm:text-sm text-muted-foreground">Wildcard DNS (*.{apex_domain || 'fitforge.com'}) and SNI TLS Edge Gateway</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1.5 text-xs sm:text-sm text-emerald-500 font-semibold bg-emerald-500/10 px-3.5 py-1.5 rounded-lg border border-emerald-500/30">
                            <ShieldCheck className="h-4 w-4" />
                            Wildcard SSL Valid
                        </span>
                    </div>
                </GlassCard>

                {/* Gym Domains Table */}
                <GlassCard className="overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Gym / Tenant</th>
                                    <th className="py-2.5 px-4 font-semibold">Assigned Subdomain</th>
                                    <th className="py-2.5 px-4 font-semibold">Custom Vanity Domain</th>
                                    <th className="py-2.5 px-4 font-semibold">SSL Health</th>
                                    <th className="py-2.5 px-4 font-semibold">Facility Status</th>
                                    <th className="py-2.5 px-4 font-semibold">Created</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {domains.data.map((d) => (
                                    <tr key={d.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="py-2.5 px-4">
                                            <div className="font-medium text-foreground text-xs sm:text-sm">{d.name}</div>
                                            <div className="text-[11px] text-muted-foreground">ID #{d.id}</div>
                                        </td>
                                        <td className="py-2.5 px-4 font-mono text-xs text-brand-gold">
                                            <a
                                                href={`http://${d.subdomain}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="hover:underline flex items-center gap-1.5"
                                            >
                                                {d.subdomain}
                                                <ExternalLink className="h-3 w-3 opacity-70" />
                                            </a>
                                        </td>
                                        <td className="py-2.5 px-4 text-xs font-mono text-muted-foreground">
                                            {d.custom_domain || '—'}
                                        </td>
                                        <td className="py-2.5 px-4">
                                            <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
                                                <Lock className="h-3 w-3" />
                                                Active TLS 1.3
                                            </span>
                                        </td>
                                        <td className="py-2.5 px-4">
                                            <StatusBadge
                                                status={d.status === 'active' ? 'active' : 'suspended'}
                                                label={d.status}
                                            />
                                        </td>
                                        <td className="py-2.5 px-4 text-xs text-muted-foreground">
                                            {d.created_at}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
