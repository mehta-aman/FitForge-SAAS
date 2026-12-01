import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Archive,
    Building2,
    Users,
    PackageCheck,
    Clock,
    AlertTriangle,
} from 'lucide-react';

interface ArchivedProps {
    suspended_gyms: any[];
    suspended_users: any[];
    inactive_packages: any[];
}

export default function ArchivedRecords({
    suspended_gyms,
    suspended_users,
    inactive_packages,
}: ArchivedProps) {
    return (
        <SuperAdminLayout
            title="Archived & Suspended Records"
            subtitle="Centralized management of dormant, suspended, and soft-deactivated tenant assets"
            breadcrumbs={[
                { label: 'Central Data Management' },
                { label: 'Archived Records' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Archived & Suspended Records"
                    subtitle="Centralized management of dormant, suspended, and soft-deactivated tenant assets"
                    icon={Archive}
                />

                {/* Suspended Gyms */}
                <GlassCard className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Building2 className="h-4.5 w-4.5 text-amber-500" />
                            <span>Suspended Gym Facilities ({suspended_gyms.length})</span>
                        </h3>
                    </div>

                    {suspended_gyms.length === 0 ? (
                        <p className="text-xs sm:text-sm text-muted-foreground py-4">No suspended gym facilities on platform.</p>
                    ) : (
                        <div className="divide-y divide-border">
                            {suspended_gyms.map((g) => (
                                <div key={g.id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                                    <div>
                                        <div className="font-bold text-foreground text-xs sm:text-sm">{g.name}</div>
                                        <div className="text-xs text-muted-foreground">{g.email}</div>
                                    </div>
                                    <div className="text-right">
                                        <StatusBadge status="suspended" label="Suspended" />
                                        <div className="text-[11px] text-muted-foreground mt-1 font-mono">Modified: {new Date(g.updated_at).toLocaleDateString()}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </GlassCard>

                {/* Suspended Users */}
                <GlassCard className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Users className="h-4.5 w-4.5 text-rose-500" />
                            <span>Suspended User Accounts ({suspended_users.length})</span>
                        </h3>
                    </div>

                    {suspended_users.length === 0 ? (
                        <p className="text-xs sm:text-sm text-muted-foreground py-4">No suspended user accounts on platform.</p>
                    ) : (
                        <div className="divide-y divide-border">
                            {suspended_users.map((u) => (
                                <div key={u.id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                                    <div>
                                        <div className="font-bold text-foreground text-xs sm:text-sm">{u.name}</div>
                                        <div className="text-xs text-muted-foreground">{u.email} • Role: {u.role} • {u.gym?.name}</div>
                                    </div>
                                    <StatusBadge status="suspended" label="Suspended" />
                                </div>
                            ))}
                        </div>
                    )}
                </GlassCard>

                {/* Inactive Packages */}
                <GlassCard className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <PackageCheck className="h-4.5 w-4.5 text-brand-gold" />
                            <span>Inactive Membership Packages ({inactive_packages.length})</span>
                        </h3>
                    </div>

                    {inactive_packages.length === 0 ? (
                        <p className="text-xs sm:text-sm text-muted-foreground py-4">No inactive packages in catalog.</p>
                    ) : (
                        <div className="divide-y divide-border">
                            {inactive_packages.map((p) => (
                                <div key={p.id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                                    <div>
                                        <div className="font-bold text-foreground text-xs sm:text-sm">{p.package_name}</div>
                                        <div className="text-xs text-muted-foreground">{p.gym?.name ?? 'Global'} • ₹{p.price}</div>
                                    </div>
                                    <span className="text-muted-foreground text-xs font-medium">Inactive Tier</span>
                                </div>
                            ))}
                        </div>
                    )}
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
