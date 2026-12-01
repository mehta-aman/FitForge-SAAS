import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import {
    KeyRound,
} from 'lucide-react';

interface SessionItem {
    id: string;
    user_name: string;
    user_email: string;
    user_role: string;
    ip_address: string;
    user_agent: string;
    last_activity: string;
}

interface LoginsProps {
    sessions: SessionItem[];
}

export default function SecurityLogins({ sessions }: LoginsProps) {
    return (
        <SuperAdminLayout
            title="Login History & Active Sessions"
            subtitle="Real-time persistent HTTP sessions and cryptographic authentication records"
            breadcrumbs={[
                { label: 'Security & System' },
                { label: 'Login History' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Login History & Active Sessions"
                    subtitle="Real-time persistent HTTP sessions and cryptographic authentication records"
                    icon={KeyRound}
                />

                <GlassCard className="overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">User Account</th>
                                    <th className="py-2.5 px-4 font-semibold">Role</th>
                                    <th className="py-2.5 px-4 font-semibold">IP Address</th>
                                    <th className="py-2.5 px-4 font-semibold">Client User Agent</th>
                                    <th className="py-2.5 px-4 font-semibold">Last Active</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {sessions.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                            No active session records found.
                                        </td>
                                    </tr>
                                ) : (
                                    sessions.map((s) => (
                                        <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-2.5 px-4">
                                                <div className="font-medium text-foreground text-xs sm:text-sm">{s.user_name}</div>
                                                <div className="text-[11px] text-muted-foreground">{s.user_email}</div>
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-muted text-foreground border border-border capitalize">
                                                    {s.user_role}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-4 font-mono text-xs text-brand-gold font-semibold">
                                                {s.ip_address}
                                            </td>
                                            <td className="py-2.5 px-4 text-xs text-muted-foreground max-w-sm truncate" title={s.user_agent}>
                                                {s.user_agent}
                                            </td>
                                            <td className="py-3.5 px-5 text-xs sm:text-sm text-muted-foreground">
                                                {s.last_activity}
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
