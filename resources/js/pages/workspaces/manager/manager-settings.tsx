import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Settings } from 'lucide-react';
import { SettingsTab } from '../settings/settings-tab';
import type { LiveDatabase } from '@/types/dashboard';

interface ManagerSettingsProps {
    liveDatabase: LiveDatabase;
}

export function ManagerSettings({ liveDatabase }: ManagerSettingsProps) {
    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Front Desk Deposit Policies"
                subtitle="Authorized deposit thresholds, Rule C compliance, and member registration approval policies"
                eyebrow="FACILITY POLICIES"
                icon={Settings}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        MANAGER ACCESS
                    </span>
                }
            />

            <SettingsTab liveDatabase={liveDatabase} userRole="manager" />
        </div>
    );
}
