import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    PackageCheck,
    Search,
    Filter,
    Building2,
    Edit3,
    Users,
    Clock,
    X,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

interface PackageItem {
    id: number;
    package_name: string;
    gym_id: number;
    gym_name: string;
    package_type: string;
    duration_days: number;
    price: number;
    status: string;
    description?: string;
    category: string;
    active_subscribers: number;
    created_at: string;
}

interface GymOption {
    id: number;
    name: string;
}

interface PackagesIndexProps {
    packages: {
        data: PackageItem[];
        current_page: number;
        last_page: number;
        total: number;
    };
    gyms: GymOption[];
    filters: {
        search: string;
        gym_id: string;
        status: string;
    };
}

export default function PackagesIndex({ packages, gyms, filters }: PackagesIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [gymId, setGymId] = useState(filters.gym_id || '');
    const [status, setStatus] = useState(filters.status || '');
    const [editingPackage, setEditingPackage] = useState<PackageItem | null>(null);

    const editForm = useForm({
        package_name: '',
        price: 0,
        duration_days: 30,
        status: 'active',
        description: '',
    });

    const handleOpenEdit = (pkg: PackageItem) => {
        setEditingPackage(pkg);
        editForm.setData({
            package_name: pkg.package_name,
            price: pkg.price,
            duration_days: pkg.duration_days,
            status: pkg.status,
            description: pkg.description || '',
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingPackage) return;
        editForm.put(`/super-admin/packages/${editingPackage.id}`, {
            onSuccess: () => setEditingPackage(null),
        });
    };

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        router.get('/super-admin/packages', {
            search: search || undefined,
            gym_id: gymId || undefined,
            status: status || undefined,
        }, { preserveState: true });
    };

    return (
        <SuperAdminLayout
            title="Gym Membership Packages"
            subtitle={`Catalog of ${packages.total.toLocaleString()} gym membership tiers across all facilities`}
            breadcrumbs={[
                { label: 'Business Management', href: '/super-admin/gyms' },
                { label: 'Gym Packages' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Gym Membership Packages"
                    subtitle={`Catalog of ${packages.total.toLocaleString()} gym membership tiers across all facilities`}
                    icon={PackageCheck}
                    actions={
                        <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                            <span className="font-bold text-foreground">{packages.total.toLocaleString()}</span> Total Packages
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
                                placeholder="Search by package name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9.5 pr-4 py-2.5 bg-muted/40 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                            />
                        </div>

                        <select
                            value={gymId}
                            onChange={(e) => {
                                setGymId(e.target.value);
                                router.get('/super-admin/packages', {
                                    search: search || undefined,
                                    gym_id: e.target.value || undefined,
                                    status: status || undefined,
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
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                router.get('/super-admin/packages', {
                                    search: search || undefined,
                                    gym_id: gymId || undefined,
                                    status: e.target.value || undefined,
                                }, { preserveState: true });
                            }}
                            className="bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-gold"
                        >
                            <option value="">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>

                        <SquircleButton type="submit" variant="gold" size="sm" icon={Filter}>
                            Filter Packages
                        </SquircleButton>
                    </form>
                </GlassCard>

                {/* Table */}
                <GlassCard className="p-0 overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Package Name</th>
                                    <th className="py-2.5 px-4 font-semibold">Facility / Gym</th>
                                    <th className="py-2.5 px-4 font-semibold">Duration</th>
                                    <th className="py-2.5 px-4 font-semibold">Catalog Price</th>
                                    <th className="py-2.5 px-4 font-semibold">Active Athletes</th>
                                    <th className="py-2.5 px-4 font-semibold">Status</th>
                                    <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {packages.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                            No membership packages found matching criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    packages.data.map((p) => (
                                        <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-2.5 px-4">
                                                <div className="font-medium text-foreground text-xs sm:text-sm">{p.package_name}</div>
                                                <div className="text-[11px] text-muted-foreground">{p.category}</div>
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <div className="flex items-center gap-1.5 text-foreground text-xs sm:text-sm font-medium">
                                                    <Building2 className="h-3.5 w-3.5 text-brand-gold" />
                                                    {p.gym_name}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-4 text-xs text-muted-foreground">
                                                {p.duration_days} Days
                                            </td>
                                            <td className="py-2.5 px-4 font-mono font-bold text-foreground text-xs sm:text-sm">
                                                ₹{p.price.toLocaleString()}
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <span className="inline-flex items-center gap-1 text-[11px] text-foreground bg-muted px-2 py-0.5 rounded-md border border-border font-medium">
                                                    <Users className="h-3 w-3 text-brand-gold" />
                                                    {p.active_subscribers}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <StatusBadge
                                                    status={p.status === 'active' ? 'active' : 'suspended'}
                                                    label={p.status}
                                                />
                                            </td>
                                            <td className="py-3.5 px-5 text-right">
                                                <SquircleButton
                                                    variant="outline"
                                                    size="sm"
                                                    icon={Edit3}
                                                    onClick={() => handleOpenEdit(p)}
                                                >
                                                    Edit Tier
                                                </SquircleButton>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {packages.last_page > 1 && (
                        <div className="p-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
                            <div>
                                Page <span className="font-medium text-foreground">{packages.current_page}</span> of <span className="font-medium text-foreground">{packages.last_page}</span> ({packages.total.toLocaleString()} records)
                            </div>
                            <div className="flex gap-2">
                                {packages.current_page > 1 && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        icon={ChevronLeft}
                                        onClick={() => router.get('/super-admin/packages', {
                                            search: search || undefined,
                                            gym_id: gymId || undefined,
                                            status: status || undefined,
                                            page: packages.current_page - 1,
                                        }, { preserveState: true })}
                                    >
                                        Previous
                                    </SquircleButton>
                                )}
                                {packages.current_page < packages.last_page && (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.get('/super-admin/packages', {
                                            search: search || undefined,
                                            gym_id: gymId || undefined,
                                            status: status || undefined,
                                            page: packages.current_page + 1,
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

            {/* Edit Modal */}
            {editingPackage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <GlassCard className="max-w-md w-full p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="font-bold text-foreground text-lg">Edit Package Tier</h3>
                            <button onClick={() => setEditingPackage(null)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Package Name</label>
                                <input
                                    type="text"
                                    value={editForm.data.package_name}
                                    onChange={(e) => editForm.setData('package_name', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-gold"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Catalog Price (₹)</label>
                                    <input
                                        type="number"
                                        value={editForm.data.price}
                                        onChange={(e) => editForm.setData('price', parseFloat(e.target.value) || 0)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground font-mono focus:outline-none focus:border-brand-gold"
                                        required
                                        min="0"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Duration (Days)</label>
                                    <input
                                        type="number"
                                        value={editForm.data.duration_days}
                                        onChange={(e) => editForm.setData('duration_days', parseInt(e.target.value) || 1)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground font-mono focus:outline-none focus:border-brand-gold"
                                        required
                                        min="1"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Status</label>
                                <select
                                    value={editForm.data.status}
                                    onChange={(e) => editForm.setData('status', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-gold"
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Description / Perks</label>
                                <textarea
                                    value={editForm.data.description}
                                    onChange={(e) => editForm.setData('description', e.target.value)}
                                    rows={2}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-gold"
                                />
                            </div>

                            <div className="text-xs text-muted-foreground bg-muted/60 p-3 rounded-xl border border-border">
                                ℹ️ Note: Updating catalog price alters future memberships only. Existing active athlete contracts are protected and preserved unchanged.
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <SquircleButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setEditingPackage(null)}
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton type="submit" variant="gold" size="sm" disabled={editForm.processing}>
                                    Save Package
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            )}
        </SuperAdminLayout>
    );
}
