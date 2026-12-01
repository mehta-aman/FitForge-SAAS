import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import {
    MessageSquare,
    Mail,
    Building2,
} from 'lucide-react';

interface ContactItem {
    id: number;
    name: string;
    email: string;
    phone?: string;
    owner_name?: string;
    city?: string;
}

interface CommunicationProps {
    contacts: {
        data: ContactItem[];
        total: number;
    };
}

export default function CustomerCommunication({ contacts }: CommunicationProps) {
    return (
        <SuperAdminLayout
            title="Customer Communication Directory"
            subtitle={`Direct administrative liaison channels to ${contacts.total} verified gym owners`}
            breadcrumbs={[
                { label: 'Customer Operations' },
                { label: 'Customer Communication' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Customer Communication Directory"
                    subtitle={`Direct administrative liaison channels to ${contacts.total} verified gym owners`}
                    icon={MessageSquare}
                />

                <GlassCard className="overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Facility / Gym</th>
                                    <th className="py-2.5 px-4 font-semibold">Owner / Operator</th>
                                    <th className="py-2.5 px-4 font-semibold">Official Email</th>
                                    <th className="py-2.5 px-3 font-semibold">Phone Contact</th>
                                    <th className="py-2.5 px-3 font-semibold">Location</th>
                                    <th className="py-2.5 px-4 font-semibold text-right">Dispatch</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {contacts.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                            No gym contacts registered in the system.
                                        </td>
                                    </tr>
                                ) : (
                                    contacts.data.map((c) => (
                                        <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-2.5 px-4">
                                                <div className="font-medium text-foreground flex items-center gap-1.5 text-xs sm:text-sm">
                                                    <Building2 className="h-3.5 w-3.5 text-brand-gold" />
                                                    {c.name}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-4 text-foreground font-medium text-xs sm:text-sm">
                                                {c.owner_name || 'Designated Owner'}
                                            </td>
                                            <td className="py-2.5 px-4 text-xs font-mono text-muted-foreground">
                                                {c.email}
                                            </td>
                                            <td className="py-2.5 px-3 text-xs text-muted-foreground">
                                                {c.phone || '—'}
                                            </td>
                                            <td className="py-2.5 px-3 text-xs text-muted-foreground">
                                                {c.city || '—'}
                                            </td>
                                            <td className="py-2.5 px-4 text-right">
                                                <a
                                                    href={`mailto:${c.email}`}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-brand-gold bg-brand-gold/10 hover:bg-brand-gold/20 rounded-md transition-colors"
                                                >
                                                    <Mail className="h-3 w-3" />
                                                    Email
                                                </a>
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
