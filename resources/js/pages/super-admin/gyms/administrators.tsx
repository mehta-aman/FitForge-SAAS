import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    UserCheck,
    Search,
    Building2,
    Mail,
    Phone,
} from 'lucide-react';

interface AdminItem {
    id: number;
    name: string;
    email: string;
    phone?: string;
    gym_name: string;
    status: string;
    created_at: string;
}

interface AdministratorsProps {
    administrators: {
        data: AdminItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    search?: string;
}

export default function Administrators({ administrators, search = '' }: AdministratorsProps) {
    const [searchTerm, setSearchTerm] = useState(search);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/super-admin/administrators', { search: searchTerm }, { preserveState: true });
    };

    return (
        <SuperAdminLayout title="Gym Administrators Directory">
            <SuperAdminPageHeader
                title="Gym Administrators & Managers"
                subtitle="Operational club managers and front-desk directors across all multi-tenant gym instances."
                icon={UserCheck}
                actions={
                    <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                        <span className="font-bold text-foreground">{administrators.total}</span> Managers Active
                    </div>
                }
            />

            <GlassCard className="p-4">
                <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-md">
                    <div className="relative flex-1">
                        <Search className="h-4.5 w-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search administrator name, email, facility..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9.5 pr-4 py-2.5 bg-muted/40 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                        />
                    </div>
                    <SquircleButton type="submit" variant="outline" size="sm">
                        Search
                    </SquircleButton>
                </form>
            </GlassCard>

            <GlassCard className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm text-foreground">
                        <thead className="bg-muted/50 border-b border-border/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-3">Manager Name</th>
                                <th className="px-4 py-3">Contact</th>
                                <th className="px-4 py-3">Assigned Facility</th>
                                <th className="px-4 py-3">Account Status</th>
                                <th className="px-4 py-3">Joined Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {administrators.data.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground text-xs sm:text-sm">
                                        No administrators or managers found.
                                    </td>
                                </tr>
                            ) : (
                                administrators.data.map((admin) => (
                                    <tr key={admin.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="font-bold text-foreground text-xs sm:text-sm">{admin.name}</div>
                                            <div className="text-[11px] text-muted-foreground font-mono">ID #{admin.id}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-foreground text-xs sm:text-sm">{admin.email}</div>
                                            {admin.phone && (
                                                <div className="text-[11px] text-muted-foreground">{admin.phone}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className="font-semibold text-xs sm:text-sm text-brand-gold">{admin.gym_name}</span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <StatusBadge status={admin.status} />
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground font-mono text-[11px]">
                                            {admin.created_at}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {administrators.last_page > 1 && (
                    <div className="p-3.5 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                            Page <span className="font-medium text-foreground">{administrators.current_page}</span> of <span className="font-medium text-foreground">{administrators.last_page}</span>
                        </span>
                        <div className="flex items-center gap-1">
                            {administrators.links.map((link, i) => (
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
