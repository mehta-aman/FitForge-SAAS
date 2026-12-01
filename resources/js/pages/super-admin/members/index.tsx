import React, { useState } from 'react';
import { router, Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Users,
    Search,
    Filter,
    Building2,
    Eye,
    ChevronLeft,
    ChevronRight,
    UserCheck,
    CreditCard,
    QrCode,
} from 'lucide-react';

interface MemberItem {
    id: number;
    name: string;
    email: string;
    phone?: string;
    gym_id: number;
    gym_name: string;
    member_code: string;
    status: string;
    active_pass: string;
    created_at: string;
}

interface GymOption {
    id: number;
    name: string;
    slug: string;
}

interface MembersIndexProps {
    members: {
        data: MemberItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: any[];
    };
    gyms: GymOption[];
    filters: {
        search: string;
        gym_id: string;
    };
}

export default function MembersIndex({ members, gyms, filters }: MembersIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedGym, setSelectedGym] = useState(filters.gym_id || '');

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        router.get('/super-admin/members', {
            search: search || undefined,
            gym_id: selectedGym || undefined,
        }, { preserveState: true });
    };

    return (
        <SuperAdminLayout
            title="Global Member Directory"
            subtitle={`Cross-tenant visibility of all ${members.total.toLocaleString()} gym athletes`}
            breadcrumbs={[
                { label: 'Business Management', href: '/super-admin/gyms' },
                { label: 'All Gym Members' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Global Member Directory"
                    subtitle={`Cross-tenant visibility of all ${members.total.toLocaleString()} gym athletes`}
                    icon={Users}
                    actions={
                        <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                            <span className="font-bold text-foreground">{members.total.toLocaleString()}</span> Athletes Registered
                        </div>
                    }
                />

                {/* Search & Filter Bar */}
                <GlassCard className="p-4">
                    <form onSubmit={handleFilter} className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[240px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search by name, email, phone, or member code..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9.5 pr-4 py-2.5 bg-muted/40 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                            />
                        </div>

                        <select
                            value={selectedGym}
                            onChange={(e) => {
                                setSelectedGym(e.target.value);
                                router.get('/super-admin/members', {
                                    search: search || undefined,
                                    gym_id: e.target.value || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-gold"
                        >
                            <option value="">All Gyms & Facilities</option>
                            {gyms.map((g) => (
                                <option key={g.id} value={g.id}>{g.name}</option>
                            ))}
                        </select>

                        <SquircleButton type="submit" variant="gold" size="sm" icon={Filter}>
                            Apply Filter
                        </SquircleButton>
                    </form>
                </GlassCard>

                {/* Member Table */}
                <GlassCard className="p-0 overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Member</th>
                                    <th className="py-2.5 px-4 font-semibold">Code</th>
                                    <th className="py-2.5 px-4 font-semibold">Facility / Gym</th>
                                    <th className="py-2.5 px-4 font-semibold">Active Pass</th>
                                    <th className="py-2.5 px-4 font-semibold">Status</th>
                                    <th className="py-2.5 px-4 font-semibold">Joined</th>
                                    <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {members.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                            No gym members found matching criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    members.data.map((m) => (
                                        <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-2.5 px-4">
                                                <div className="font-medium text-foreground text-xs sm:text-sm">{m.name}</div>
                                                <div className="text-[11px] text-muted-foreground">{m.email} {m.phone && `• ${m.phone}`}</div>
                                            </td>
                                            <td className="py-2.5 px-4 font-mono text-xs text-brand-gold font-medium">
                                                {m.member_code}
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <div className="flex items-center gap-1.5 text-foreground text-xs sm:text-sm font-medium">
                                                    <Building2 className="h-3.5 w-3.5 text-brand-gold" />
                                                    {m.gym_name}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <span className="inline-flex items-center gap-1 text-[11px] text-foreground bg-muted px-2 py-0.5 rounded-md border border-border font-medium">
                                                    <CreditCard className="h-3 w-3 text-brand-gold" />
                                                    {m.active_pass}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <StatusBadge
                                                    status={m.status === 'active' ? 'active' : 'suspended'}
                                                    label={m.status}
                                                />
                                            </td>
                                            <td className="py-2.5 px-4 text-[11px] text-muted-foreground font-mono">
                                                {m.created_at}
                                            </td>
                                            <td className="py-2.5 px-4 text-right">
                                                <Link
                                                    href={`/super-admin/members/${m.id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-brand-gold bg-brand-gold/10 hover:bg-brand-gold/20 rounded-lg transition-colors border border-brand-gold/20"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    View Details
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {members.last_page > 1 && (
                        <div className="p-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
                            <div>
                                Page <span className="font-medium text-foreground">{members.current_page}</span> of <span className="font-medium text-foreground">{members.last_page}</span> ({members.total.toLocaleString()} records)
                            </div>
                            <div className="flex gap-2">
                                {members.current_page > 1 && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        icon={ChevronLeft}
                                        onClick={() => router.get('/super-admin/members', {
                                            search: search || undefined,
                                            gym_id: selectedGym || undefined,
                                            page: members.current_page - 1,
                                        }, { preserveState: true })}
                                    >
                                        Previous
                                    </SquircleButton>
                                )}
                                {members.current_page < members.last_page && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.get('/super-admin/members', {
                                            search: search || undefined,
                                            gym_id: selectedGym || undefined,
                                            page: members.current_page + 1,
                                        }, { preserveState: true })}
                                    >
                                        Next
                                    </SquircleButton>
                                )}
                            </div>
                        </div>
                    )}
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
