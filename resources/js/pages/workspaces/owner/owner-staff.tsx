import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Briefcase } from 'lucide-react';
import { FacilityStaffTab } from '@/components/facility-staff-tab';

interface OwnerStaffProps {
    facilityName: string;
}

export function OwnerStaff({ facilityName }: OwnerStaffProps) {
    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Facility Staff Management"
                subtitle="Staff team roster, active invitations, and coaching staff coverage"
                eyebrow="HUMAN CAPITAL"
                icon={Briefcase}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        OWNER RBAC
                    </span>
                }
            />

            <FacilityStaffTab currentUserRole="owner" facilityName={facilityName} />
        </div>
    );
}
