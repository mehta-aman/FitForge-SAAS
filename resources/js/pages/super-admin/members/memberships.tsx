import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    CreditCard,
    Search,
    Filter,
    Building2,
    Calendar,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

interface MembershipItem {
    id: number;
    booking_number: string;
    gym_name: string;
    user_name: string;
    user_email?: string;
    package_name: string;
    status: string;
    start_date: string;
    expire_date: string;
    total_amount: number;
    paid_amount: number;
    balance_due: number;
}

interface MembershipsProps {
    memberships: {
        data: MembershipItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    filters: {
        status: string;
        search: string;
    };
}

export default function GlobalMemberships({ memberships, filters }: MembershipsProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        router.get('/super-admin/memberships', {
            search: search || undefined,
            status: status || undefined,
        }, { preserveState: true });
    };

    return (
        <SuperAdminLayout
            title="Global Membership Directory"
            subtitle={`Cross-tenant registry of ${memberships.total.toLocaleString()} gym passes and subscriptions`}
            breadcrumbs={[
                { label: 'Business Management', href: '/super-admin/gyms' },
                { label: 'Global Membership Directory' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Global Membership Directory"
                    subtitle={`Cross-tenant registry of ${memberships.total.toLocaleString()} gym passes and subscriptions`}
                    icon={CreditCard}
                    actions={
                        <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                            <span className="font-bold text-foreground">{memberships.total.toLocaleString()}</span> Total Passes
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
                                placeholder="Search by booking # or athlete name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9.5 pr-4 py-2 bg-muted/40 border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                            />
                        </div>

                        <select
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                router.get('/super-admin/memberships', {
                                    search: search || undefined,
                                    status: e.target.value || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-gold"
                        >
                            <option value="">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="expired">Expired</option>
                            <option value="frozen">Frozen</option>
                            <option value="cancelled">Cancelled</option>
                        </select>

                        <SquircleButton type="submit" variant="gold" size="sm" icon={Filter}>
                            Filter Passes
                        </SquircleButton>
                    </form>
                </GlassCard>

                {/* Table */}
                <GlassCard className="p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-3 px-4 font-semibold">Booking #</th>
                                    <th className="py-3 px-4 font-semibold">Athlete</th>
                                    <th className="py-3 px-4 font-semibold">Facility / Gym</th>
                                    <th className="py-3 px-4 font-semibold">Package Pass</th>
                                    <th className="py-3 px-4 font-semibold">Validity</th>
                                    <th className="py-3 px-4 font-semibold">Financials</th>
                                    <th className="py-3 px-4 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {memberships.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-muted-foreground text-xs sm:text-sm">
                                            No membership bookings found.
                                        </td>
                                    </tr>
                                ) : (
                                    memberships.data.map((m) => (
                                        <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3 px-4 font-mono text-xs text-brand-gold font-medium">
                                                {m.booking_number}
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="font-semibold text-foreground text-xs sm:text-sm">{m.user_name}</div>
                                                <div className="text-[11px] text-muted-foreground">{m.user_email}</div>
                                            </td>
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-1.5 text-foreground text-xs sm:text-sm font-medium">
                                                    <Building2 className="h-4 w-4 text-brand-gold" />
                                                    {m.gym_name}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 text-foreground font-semibold text-xs sm:text-sm">
                                                {m.package_name}
                                            </td>
                                            <td className="py-3 px-4 text-[11px] text-muted-foreground font-mono">
                                                {m.start_date} → {m.expire_date}
                                            </td>
                                            <td className="py-3 px-4 font-mono">
                                                <div className="text-xs sm:text-sm font-bold text-foreground">₹{m.total_amount.toLocaleString()}</div>
                                                {m.balance_due > 0 ? (
                                                    <div className="text-[11px] text-amber-500 font-medium">Due: ₹{m.balance_due.toLocaleString()}</div>
                                                ) : (
                                                    <div className="text-[11px] text-emerald-500 font-medium">Paid</div>
                                                )}
                                            </td>
                                            <td className="py-3 px-4">
                                                <StatusBadge
                                                    status={m.status === 'active' ? 'active' : 'suspended'}
                                                    label={m.status}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {memberships.last_page > 1 && (
                        <div className="p-3.5 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                            <div>
                                Page <span className="font-medium text-foreground">{memberships.current_page}</span> of <span className="font-medium text-foreground">{memberships.last_page}</span> ({memberships.total.toLocaleString()} records)
                            </div>
                            <div className="flex gap-2">
                                {memberships.current_page > 1 && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        icon={ChevronLeft}
                                        onClick={() => router.get('/super-admin/memberships', {
                                            search: search || undefined,
                                            status: status || undefined,
                                            page: memberships.current_page - 1,
                                        }, { preserveState: true })}
                                    >
                                        Previous
                                    </SquircleButton>
                                )}
                                {memberships.current_page < memberships.last_page && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.get('/super-admin/memberships', {
                                            search: search || undefined,
                                            status: status || undefined,
                                            page: memberships.current_page + 1,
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
