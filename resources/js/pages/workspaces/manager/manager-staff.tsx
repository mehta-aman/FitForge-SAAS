import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Briefcase } from 'lucide-react';
import { FacilityStaffTab } from '@/components/facility-staff-tab';

interface ManagerStaffProps {
    facilityName: string;
}

export function ManagerStaff({ facilityName }: ManagerStaffProps) {
    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Facility Staff Directory"
                subtitle="Staff team roster, coaching schedules, and trainer coverage (View-only coordination)"
                eyebrow="STAFF COORDINATION"
                icon={Briefcase}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        MANAGER VIEW-ONLY
                    </span>
                }
            />

            <FacilityStaffTab currentUserRole="manager" facilityName={facilityName} />
        </div>
    );
}
