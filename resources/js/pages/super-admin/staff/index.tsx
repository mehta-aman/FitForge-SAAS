import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Briefcase,
    Search,
    Filter,
    Building2,
    Award,
    Mail,
    Phone,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

interface StaffItem {
    id: number;
    name: string;
    email: string;
    phone?: string;
    role: string;
    status: string;
    gym_id: number;
    gym_name: string;
    designation: string;
    specialization: string;
    created_at: string;
}

interface GymOption {
    id: number;
    name: string;
}

interface StaffIndexProps {
    staff: {
        data: StaffItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    gyms: GymOption[];
    filters: {
        search: string;
        gym_id: string;
        role: string;
    };
}

export default function StaffIndex({ staff, gyms, filters }: StaffIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [gymId, setGymId] = useState(filters.gym_id || '');
    const [role, setRole] = useState(filters.role || '');

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        router.get('/super-admin/staff', {
            search: search || undefined,
            gym_id: gymId || undefined,
            role: role || undefined,
        }, { preserveState: true });
    };

    return (
        <SuperAdminLayout
            title="All Staff & Coaches"
            subtitle={`Cross-tenant roster of ${staff.total.toLocaleString()} gym trainers, managers and operational personnel`}
            breadcrumbs={[
                { label: 'Business Management', href: '/super-admin/gyms' },
                { label: 'All Staff & Coaches' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="All Staff & Coaches"
                    subtitle={`Cross-tenant roster of ${staff.total.toLocaleString()} gym trainers, managers and operational personnel`}
                    icon={Briefcase}
                    actions={
                        <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                            <span className="font-bold text-foreground">{staff.total.toLocaleString()}</span> Staff Registered
                        </div>
                    }
                />

                {/* Search & Filter Bar */}
                <GlassCard className="p-4">
                    <form onSubmit={handleFilter} className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[220px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search by name, email, or phone..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9.5 pr-4 py-2.5 bg-muted/40 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                            />
                        </div>

                        <select
                            value={gymId}
                            onChange={(e) => {
                                setGymId(e.target.value);
                                router.get('/super-admin/staff', {
                                    search: search || undefined,
                                    gym_id: e.target.value || undefined,
                                    role: role || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-gold"
                        >
                            <option value="">All Gyms</option>
                            {gyms.map((g) => (
                                <option key={g.id} value={g.id}>{g.name}</option>
                            ))}
                        </select>

                        <select
                            value={role}
                            onChange={(e) => {
                                setRole(e.target.value);
                                router.get('/super-admin/staff', {
                                    search: search || undefined,
                                    gym_id: gymId || undefined,
                                    role: e.target.value || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-gold"
                        >
                            <option value="">All Roles</option>
                            <option value="trainer">Trainer / Coach</option>
                            <option value="manager">Gym Manager</option>
                            <option value="staff">Floor Staff</option>
                        </select>

                        <SquircleButton type="submit" variant="gold" size="sm" icon={Filter}>
                            Filter Staff
                        </SquircleButton>
                    </form>
                </GlassCard>

                {/* Table */}
                <GlassCard className="p-0 overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Staff Member</th>
                                    <th className="py-2.5 px-4 font-semibold">Role / Title</th>
                                    <th className="py-2.5 px-4 font-semibold">Specialization</th>
                                    <th className="py-2.5 px-4 font-semibold">Facility / Gym</th>
                                    <th className="py-2.5 px-4 font-semibold">Status</th>
                                    <th className="py-2.5 px-4 font-semibold">Onboarded</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {staff.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                            No staff members found matching criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    staff.data.map((s) => (
                                        <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-2.5 px-4">
                                                <div className="font-medium text-foreground text-xs sm:text-sm">{s.name}</div>
                                                <div className="text-[11px] text-muted-foreground">{s.email} {s.phone && `• ${s.phone}`}</div>
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted text-foreground capitalize border border-border">
                                                    {s.designation}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-4 text-xs text-muted-foreground">
                                                {s.specialization}
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <div className="flex items-center gap-1.5 text-foreground text-xs sm:text-sm font-medium">
                                                    <Building2 className="h-3.5 w-3.5 text-brand-gold" />
                                                    {s.gym_name}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <StatusBadge
                                                    status={s.status === 'active' ? 'active' : 'suspended'}
                                                    label={s.status}
                                                />
                                            </td>
                                            <td className="py-2.5 px-4 text-[11px] text-muted-foreground font-mono">
                                                {s.created_at}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {staff.last_page > 1 && (
                        <div className="p-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
                            <div>
                                Page <span className="font-medium text-foreground">{staff.current_page}</span> of <span className="font-medium text-foreground">{staff.last_page}</span> ({staff.total.toLocaleString()} records)
                            </div>
                            <div className="flex gap-2">
                                {staff.current_page > 1 && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        icon={ChevronLeft}
                                        onClick={() => router.get('/super-admin/staff', {
                                            search: search || undefined,
                                            gym_id: gymId || undefined,
                                            role: role || undefined,
                                            page: staff.current_page - 1,
                                        }, { preserveState: true })}
                                    >
                                        Previous
                                    </SquircleButton>
                                )}
                                {staff.current_page < staff.last_page && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.get('/super-admin/staff', {
                                            search: search || undefined,
                                            gym_id: gymId || undefined,
                                            role: role || undefined,
                                            page: staff.current_page + 1,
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
