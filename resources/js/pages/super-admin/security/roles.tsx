import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import {
    ShieldCheck,
    Key,
    Lock,
} from 'lucide-react';

interface RoleItem {
    id: number;
    name: string;
    team_id?: number;
    scope: string;
    guard_name: string;
    permissions_count: number;
    permissions: string[];
}

interface PermissionItem {
    id: number;
    name: string;
    guard_name: string;
}

interface RolesProps {
    roles: RoleItem[];
    permissions: PermissionItem[];
}

export default function SecurityRoles({ roles, permissions }: RolesProps) {
    return (
        <SuperAdminLayout
            title="Spatie Multi-Tenant Roles & Permissions"
            subtitle={`RBAC architecture: ${roles.length} roles, ${permissions.length} granular permissions`}
            breadcrumbs={[
                { label: 'Security & System' },
                { label: 'Roles & Permissions' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Spatie Multi-Tenant Roles & Permissions"
                    subtitle={`RBAC architecture: ${roles.length} roles, ${permissions.length} granular permissions across tenant scopes`}
                    icon={Key}
                />

                <div className="flex items-center justify-between bg-muted/30 border border-border/60 rounded-xl px-4 py-3">
                    <p className="text-xs text-muted-foreground">
                        Spatie Permission engine scoping authorization across platform and team boundaries.
                    </p>
                    <span className="text-[11px] font-mono text-brand-gold font-medium">{roles.length} Roles Defined</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {roles.map((r) => (
                        <GlassCard key={r.id} className="p-5 sm:p-6 space-y-4 border border-border">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="h-8 w-8 rounded-lg bg-brand-gold/15 flex items-center justify-center text-brand-gold">
                                        <ShieldCheck className="h-4 w-4" />
                                    </div>
                                    <h4 className="font-mono text-xs sm:text-sm font-bold text-foreground">{r.name}</h4>
                                </div>
                                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
                                    {r.scope}
                                </span>
                            </div>

                            <div className="space-y-2">
                                <span className="text-xs font-medium text-muted-foreground block">
                                    Granted Capabilities ({r.permissions_count}):
                                </span>
                                {r.permissions.length === 0 ? (
                                    <span className="text-xs text-brand-gold font-semibold italic flex items-center gap-1.5">
                                        <Lock className="h-3.5 w-3.5" /> Universal Platform Superuser (Root Authorization)
                                    </span>
                                ) : (
                                    <div className="flex flex-wrap gap-1.5">
                                        {r.permissions.map((p) => (
                                            <span
                                                key={p}
                                                className="text-[11px] font-mono px-2 py-0.5 rounded bg-muted text-foreground border border-border hover:border-brand-gold/40 transition-colors"
                                            >
                                                {p}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </GlassCard>
                    ))}
                </div>
            </div>
        </SuperAdminLayout>
    );
}
