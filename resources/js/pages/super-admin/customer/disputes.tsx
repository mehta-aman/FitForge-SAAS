import React from 'react';
import { Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Scale,
    Eye,
    Building2,
} from 'lucide-react';

interface DisputeItem {
    id: number;
    ticket_number: string;
    subject: string;
    gym_name: string;
    category: string;
    priority: string;
    status: string;
    created_at: string;
}

interface DisputesProps {
    disputes: {
        data: DisputeItem[];
        total: number;
    };
}

export default function CustomerDisputes({ disputes }: DisputesProps) {
    return (
        <SuperAdminLayout
            title="Complaints & Billing Disputes"
            subtitle={`Escalated subscriber grievances, charge disputes, and mediation queue (${disputes.total} records)`}
            breadcrumbs={[
                { label: 'Customer Operations' },
                { label: 'Complaints & Disputes' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Complaints & Billing Disputes"
                    subtitle={`Escalated subscriber grievances, charge disputes, and mediation queue (${disputes.total} records)`}
                    icon={Scale}
                />

                <GlassCard className="overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Dispute #</th>
                                    <th className="py-2.5 px-4 font-semibold">Subject Matter</th>
                                    <th className="py-2.5 px-4 font-semibold">Facility / Gym</th>
                                    <th className="py-2.5 px-4 font-semibold">Classification</th>
                                    <th className="py-2.5 px-4 font-semibold">Priority</th>
                                    <th className="py-2.5 px-4 font-semibold">Status</th>
                                    <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {disputes.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                            No open complaints or charge disputes.
                                        </td>
                                    </tr>
                                ) : (
                                    disputes.data.map((d) => (
                                        <tr key={d.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-2.5 px-4 font-mono text-xs font-semibold text-amber-500">
                                                {d.ticket_number}
                                            </td>
                                            <td className="py-2.5 px-4 font-medium text-foreground text-xs sm:text-sm">
                                                {d.subject}
                                            </td>
                                            <td className="py-2.5 px-4 text-xs sm:text-sm text-foreground font-medium">
                                                <div className="flex items-center gap-1.5">
                                                    <Building2 className="h-3.5 w-3.5 text-brand-gold" />
                                                    {d.gym_name}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-4 text-xs capitalize text-muted-foreground">
                                                {d.category}
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/20 text-amber-400 capitalize">
                                                    {d.priority}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <StatusBadge
                                                    status={d.status === 'resolved' ? 'active' : 'pending'}
                                                    label={d.status}
                                                />
                                            </td>
                                            <td className="py-3.5 px-5 text-right">
                                                <Link
                                                    href={`/super-admin/customer/tickets/${d.id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-500 bg-amber-500/10 hover:bg-amber-500/20 rounded-md transition-colors"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    Mediate
                                                </Link>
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
