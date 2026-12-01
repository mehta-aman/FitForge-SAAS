import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { PortalLayout } from '@/layouts/portal-layout';
import { useWorkspaceTab } from '@/hooks/use-workspace-tab';
import type { LiveDatabase, DashboardTab } from '@/types/dashboard';

// Decomposed Manager Domain Components
import {
    ManagerOverview,
    ManagerMembers,
    ManagerStaff,
    ManagerMemberships,
    ManagerAttendance,
    ManagerFinance,
    ManagerLostFound,
    ManagerSettings,
} from './manager/index';
import { QrPosterSheet } from './overview/qr-poster-sheet';
import { ExerciseLibraryHub } from '@/components/exercise-library/exercise-library-hub';
import { SplitsAndWorkoutsManager } from '@/components/splits/splits-and-workouts-manager';

const VALID_MANAGER_TABS = [
    'overview',
    'members',
    'staff',
    'exercises',
    'fitness',
    'memberships',
    'attendance',
    'finance',
    'lostfound',
    'settings',
];

export default function ManagerWorkspace() {
    const { auth, liveDatabase, currentGym } = usePage().props as any;

    const { activeTab, setActiveTab } = useWorkspaceTab({
        defaultTab: 'overview',
        validTabs: VALID_MANAGER_TABS,
        role: 'manager',
    });

    // Modals & Sheets
    const [addMemberOpen, setAddMemberOpen] = useState(false);
    const [collectPaymentOpen, setCollectPaymentOpen] = useState(false);
    const [qrPosterOpen, setQrPosterOpen] = useState(false);
    const [requestRefundData, setRequestRefundData] = useState<{ bookingId: number; memberName: string; maxAmount: number } | null>(null);

    const gymName = currentGym?.name || liveDatabase?.gym?.name || 'FitForge Club';

    return (
        <PortalLayout role="manager" gymName={gymName} title={`${gymName} — Front Desk Operations Console`}>
            {/* DECOMPOSED DOMAIN TAB CONTENT */}
            {activeTab === 'overview' && (
                <ManagerOverview
                    liveDatabase={liveDatabase}
                    auth={auth}
                    onNavigateTab={(tab: DashboardTab) => {
                        setActiveTab(tab);
                    }}
                    onOpenAddMember={() => setAddMemberOpen(true)}
                    onOpenQrPoster={() => setQrPosterOpen(true)}
                />
            )}

            {activeTab === 'members' && (
                <ManagerMembers
                    liveDatabase={liveDatabase}
                    isAddMemberOpen={addMemberOpen}
                    onCloseAddMember={() => setAddMemberOpen(false)}
                    onOpenAddMember={() => setAddMemberOpen(true)}
                    onRequestRefund={(bookingId, memberName, maxAmount) => {
                        setRequestRefundData({ bookingId, memberName, maxAmount });
                    }}
                />
            )}

            {activeTab === 'staff' && (
                <ManagerStaff facilityName={gymName} />
            )}

            {activeTab === 'exercises' && (
                <ExerciseLibraryHub
                    exercises={liveDatabase?.exercises || []}
                    roleTitle="Front Desk Manager"
                    eyebrow="EXERCISE REPOSITORY"
                    title="Exercise Library"
                    subtitle="Full verified kinematic exercise library and cues for member routine guidance."
                />
            )}

            {activeTab === 'fitness' && (
                <SplitsAndWorkoutsManager
                    role="manager"
                    liveDatabase={liveDatabase}
                    currentGym={currentGym || liveDatabase?.gym}
                    auth={auth}
                />
            )}

            {activeTab === 'memberships' && (
                <ManagerMemberships liveDatabase={liveDatabase} />
            )}

            {activeTab === 'attendance' && (
                <ManagerAttendance
                    liveDatabase={liveDatabase}
                    onOpenQrPoster={() => setQrPosterOpen(true)}
                />
            )}

            {activeTab === 'finance' && (
                <ManagerFinance
                    liveDatabase={liveDatabase}
                    isCollectPaymentOpen={collectPaymentOpen}
                    onCloseCollectPayment={() => setCollectPaymentOpen(false)}
                    onOpenCollectPayment={() => setCollectPaymentOpen(true)}
                    requestRefundData={requestRefundData}
                    onCloseRequestRefund={() => setRequestRefundData(null)}
                />
            )}

            {activeTab === 'lostfound' && (
                <ManagerLostFound liveDatabase={liveDatabase} />
            )}

            {activeTab === 'settings' && (
                <ManagerSettings liveDatabase={liveDatabase} />
            )}

            {/* Modals & Sheets */}
            <QrPosterSheet
                isOpen={qrPosterOpen}
                onClose={() => setQrPosterOpen(false)}
                gym={currentGym || liveDatabase?.gym}
            />
        </PortalLayout>
    );
}
