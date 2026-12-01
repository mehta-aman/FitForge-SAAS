import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Users,
    Search,
    Building2,
    Mail,
    Phone,
    Shield,
    Calendar,
} from 'lucide-react';

interface OwnerItem {
    id: number;
    name: string;
    email: string;
    phone?: string;
    status: string;
    approval_status: string;
    gyms: { id: number; name: string; slug: string }[];
    created_at: string;
}

interface OwnersProps {
    owners: {
        data: OwnerItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    search?: string;
}

export default function Owners({ owners, search = '' }: OwnersProps) {
    const [searchTerm, setSearchTerm] = useState(search);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/super-admin/owners', { search: searchTerm }, { preserveState: true });
    };

    return (
        <SuperAdminLayout title="Gym Owners Directory">
            <SuperAdminPageHeader
                title="Gym Owners Directory"
                subtitle="Central directory of registered facility owners and franchise partners across the FitForge network."
                icon={Users}
                actions={
                    <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                        <span className="font-bold text-foreground">{owners.total}</span> Registered Owners
                    </div>
                }
            />

            <GlassCard className="p-4">
                <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-md">
                    <div className="relative flex-1">
                        <Search className="h-4.5 w-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search owner name, email, phone..."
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
                                <th className="px-4 py-3">Owner Name</th>
                                <th className="px-4 py-3">Contact</th>
                                <th className="px-4 py-3">Owned Facilities</th>
                                <th className="px-4 py-3">Account Status</th>
                                <th className="px-4 py-3">Registered</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {owners.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground text-xs sm:text-sm">
                                        No gym owners found.
                                    </td>
                                </tr>
                            ) : (
                                owners.data.map((owner) => (
                                    <tr key={owner.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="font-bold text-foreground text-xs sm:text-sm">{owner.name}</div>
                                            <div className="text-[11px] text-muted-foreground font-mono">User ID #{owner.id}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-foreground text-xs sm:text-sm">{owner.email}</div>
                                            {owner.phone && (
                                                <div className="text-[11px] text-muted-foreground">{owner.phone}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                {owner.gyms.map((g) => (
                                                    <Link
                                                        key={g.id}
                                                        href={`/super-admin/gyms/${g.id}`}
                                                        className="text-xs font-semibold text-brand-gold bg-brand-gold/10 px-2 py-0.5 rounded border border-brand-gold/20 hover:underline"
                                                    >
                                                        {g.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <StatusBadge status={owner.approval_status || owner.status} />
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground font-mono text-[11px]">
                                            {owner.created_at}
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            {owner.gyms[0] && (
                                                <Link href={`/super-admin/gyms/${owner.gyms[0].id}`}>
                                                    <SquircleButton variant="outline" size="sm">
                                                        Inspect Facility
                                                    </SquircleButton>
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {owners.last_page > 1 && (
                    <div className="p-3.5 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                            Page <span className="font-medium text-foreground">{owners.current_page}</span> of <span className="font-medium text-foreground">{owners.last_page}</span>
                        </span>
                        <div className="flex items-center gap-1">
                            {owners.links.map((link, i) => (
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
