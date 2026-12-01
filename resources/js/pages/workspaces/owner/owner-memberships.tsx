import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Layers } from 'lucide-react';
import { MembershipsTab } from '../memberships/memberships-tab';
import type { LiveDatabase } from '@/types/dashboard';

interface OwnerMembershipsProps {
    liveDatabase: LiveDatabase;
}

export function OwnerMemberships({ liveDatabase }: OwnerMembershipsProps) {
    const packageCount = liveDatabase?.packages?.length || liveDatabase?.counts?.totalPackages || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Membership Plans & Packages"
                subtitle="Plan pricing tiers, duration structures, and life-cycle freeze policies"
                eyebrow="MEMBERSHIP PRODUCTS"
                icon={Layers}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-mono font-bold bg-muted border border-border text-foreground">
                        {packageCount} PACKAGES
                    </span>
                }
            />

            <MembershipsTab liveDatabase={liveDatabase} />
        </div>
    );
}
