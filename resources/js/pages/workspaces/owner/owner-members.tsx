import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Users, Plus } from 'lucide-react';
import { MembersTab } from '../members/members-tab';
import type { LiveDatabase } from '@/types/dashboard';

interface OwnerMembersProps {
    liveDatabase: LiveDatabase;
    isAddMemberOpen: boolean;
    onCloseAddMember: () => void;
    onOpenAddMember: () => void;
    onRequestRefund: (bookingId: number, memberName: string, maxAmount: number) => void;
}

export function OwnerMembers({
    liveDatabase,
    isAddMemberOpen,
    onCloseAddMember,
    onOpenAddMember,
    onRequestRefund,
}: OwnerMembersProps) {
    const memberCount = liveDatabase?.members?.length || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Member Management & Directory"
                subtitle="Athlete registration lifecycle, membership statuses, and trainer assignments"
                eyebrow="FACILITY ROSTER"
                icon={Users}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-mono font-bold bg-muted border border-border text-foreground">
                        {memberCount} ATHLETES
                    </span>
                }
                actions={
                    <SquircleButton variant="primary" size="sm" icon={Plus} onClick={onOpenAddMember}>
                        Add New Member
                    </SquircleButton>
                }
            />

            <MembersTab
                activeRole="owner"
                liveDatabase={liveDatabase}
                isAddMemberOpen={isAddMemberOpen}
                onCloseAddMember={onCloseAddMember}
                onOpenAddMember={onOpenAddMember}
                onRequestRefund={onRequestRefund}
            />
        </div>
    );
}
