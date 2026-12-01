import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Flag,
    Check,
    X,
    Shield,
    Sparkles,
} from 'lucide-react';

interface EntitlementsProps {
    plans: { id: number; name: string; code: string }[];
    entitlements: {
        feature: string;
        description: string;
        category: string;
        plans: Record<string, boolean>;
    }[];
}

export default function Entitlements({ plans, entitlements }: EntitlementsProps) {
    return (
        <SuperAdminLayout title="Feature Entitlements Engine">
            <SuperAdminPageHeader
                title="Platform Feature Entitlements Engine"
                subtitle="Central matrix mapping SaaS tiers to enabled platform modules, access capabilities, and hardware gates."
                icon={Flag}
            />

            <GlassCard className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm text-foreground">
                        <thead className="bg-muted/50 border-b border-border/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-3">Platform Capability / Module</th>
                                <th className="px-4 py-3">Category</th>
                                {plans.map((p) => (
                                    <th key={p.id} className="px-4 py-3 text-center font-mono">
                                        {p.name}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {entitlements.map((item, idx) => (
                                <tr key={idx} className="hover:bg-muted/30 transition-colors">
                                    <td className="px-4 py-3">
                                        <div className="font-bold text-foreground text-xs sm:text-sm">{item.feature}</div>
                                        <div className="text-xs text-muted-foreground">{item.description}</div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <span className="text-[11px] uppercase font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                                            {item.category}
                                        </span>
                                    </td>
                                    {plans.map((p) => {
                                        const isAllowed = item.plans[p.code] ?? false;
                                        return (
                                            <td key={p.id} className="px-4 py-3 text-center whitespace-nowrap">
                                                {isAllowed ? (
                                                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-emerald-500/15 text-emerald-500">
                                                        <Check className="h-4 w-4" />
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-muted/60 text-muted-foreground/40">
                                                        <X className="h-4 w-4" />
                                                    </span>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </GlassCard>
        </SuperAdminLayout>
    );
}
