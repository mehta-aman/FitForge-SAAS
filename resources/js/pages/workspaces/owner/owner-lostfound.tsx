import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Sparkles } from 'lucide-react';
import { LostFoundTab } from '../lostfound/lostfound-tab';
import type { LiveDatabase } from '@/types/dashboard';

interface OwnerLostFoundProps {
    liveDatabase: LiveDatabase;
}

export function OwnerLostFound({ liveDatabase }: OwnerLostFoundProps) {
    const itemCount = liveDatabase?.lostAndFound?.length || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Facility Lost & Found Vault"
                subtitle="Custody log for turned-in athlete belongings, claims verification, and signatures"
                eyebrow="FACILITY OPERATIONS"
                icon={Sparkles}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-mono font-bold bg-muted border border-border text-foreground">
                        {itemCount} RECORDED
                    </span>
                }
            />

            <LostFoundTab liveDatabase={liveDatabase} />
        </div>
    );
}
