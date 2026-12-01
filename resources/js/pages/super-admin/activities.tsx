import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Activity,
    Shield,
    Building2,
    User,
    Calendar,
    Clock,
    Search,
    Download,
    Filter,
} from 'lucide-react';

interface ActivityItem {
    id: number;
    action: string;
    reason?: string | null;
    gym_name: string;
    gym_slug?: string;
    user_name: string;
    user_email?: string;
    actor_role?: string;
    impersonated_by_name?: string | null;
    entity_type: string;
    entity_id?: number | null;
    old_values?: any;
    new_values?: any;
    ip_address: string;
    created_at: string;
    time_ago: string;
}

interface ActivitiesProps {
    activities: {
        data: ActivityItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
}

export default function Activities({ activities }: ActivitiesProps) {
    return (
        <SuperAdminLayout title="Recent Platform Activities">
            <SuperAdminPageHeader
                title="Platform-Wide Audit Activity Stream"
                subtitle="Comprehensive immutable log of administrative actions, tenant lifecycle transitions, and cross-facility mutations."
                icon={Activity}
                actions={
                    <span className="text-xs sm:text-sm font-mono text-muted-foreground bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                        {activities.total.toLocaleString()} Total Logged Events
                    </span>
                }
            />

            <GlassCard className="p-0 overflow-hidden border border-border">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm text-foreground">
                        <thead className="bg-muted/50 border-b border-border/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-3">Timestamp</th>
                                <th className="px-4 py-3">Action</th>
                                <th className="px-4 py-3">Facility Context</th>
                                <th className="px-4 py-3">Actor / Operator</th>
                                <th className="px-4 py-3">Target Entity</th>
                                <th className="px-4 py-3">IP Address</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {activities.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                        No recent audit records found.
                                    </td>
                                </tr>
                            ) : (
                                activities.data.map((item) => (
                                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="font-mono text-xs sm:text-sm text-foreground font-medium">{item.created_at}</div>
                                            <div className="text-[11px] text-muted-foreground">{item.time_ago}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="inline-flex font-mono font-bold text-xs text-brand-gold bg-brand-gold/10 px-2 py-0.5 rounded border border-brand-gold/20">
                                                {item.action}
                                            </span>
                                            {item.reason && (
                                                <div className="text-[11px] text-muted-foreground mt-0.5 italic">
                                                    Reason: &quot;{item.reason}&quot;
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className="font-medium text-xs sm:text-sm text-foreground">{item.gym_name}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-xs sm:text-sm text-foreground">{item.user_name}</div>
                                            {item.impersonated_by_name && (
                                                <div className="text-[11px] font-mono text-amber-500 font-semibold">
                                                    via SuperAdmin: {item.impersonated_by_name}
                                                </div>
                                            )}
                                            {item.actor_role && (
                                                <div className="text-[11px] text-muted-foreground font-mono">
                                                    Role: {item.actor_role}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5 whitespace-nowrap font-mono text-sm text-muted-foreground">
                                            {item.entity_type} {item.entity_id ? `#${item.entity_id}` : ''}
                                        </td>
                                        <td className="px-5 py-3.5 font-mono text-muted-foreground text-xs">
                                            {item.ip_address}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination footer */}
                {activities.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 flex items-center justify-between text-sm text-muted-foreground">
                        <span>
                            Page <span className="font-medium text-foreground">{activities.current_page}</span> of <span className="font-medium text-foreground">{activities.last_page}</span>
                        </span>
                        <div className="flex items-center gap-1">
                            {activities.links.map((link, i) => (
                                <a
                                    key={i}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                                        link.active
                                            ? 'bg-brand-gold text-black border-brand-gold font-bold'
                                            : link.url
                                            ? 'border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/50'
                                            : 'border-transparent text-muted-foreground/40 pointer-events-none'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </GlassCard>
        </SuperAdminLayout>
    );
}
