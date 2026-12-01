import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { PortalLayout } from '@/layouts/portal-layout';
import { useWorkspaceTab } from '@/hooks/use-workspace-tab';
import {
    TrendingUp,
    Users,
    Briefcase,
    Layers,
    QrCode,
    Dumbbell,
    Shield,
    Sparkles,
    Settings,
} from 'lucide-react';
import type { LiveDatabase, DashboardTab } from '@/types/dashboard';

// Decomposed Owner Domain Components
import {
    OwnerOverview,
    OwnerMembers,
    OwnerStaff,
    OwnerMemberships,
    OwnerAttendance,
    OwnerFitness,
    OwnerFinance,
    OwnerLostFound,
    OwnerSettings,
} from './owner/index';
import { QrPosterSheet } from './overview/qr-poster-sheet';
import { ExerciseLibraryHub } from '@/components/exercise-library/exercise-library-hub';

const VALID_OWNER_TABS = [
    'overview',
    'members',
    'staff',
    'memberships',
    'attendance',
    'fitness',
    'exercises',
    'finance',
    'lostfound',
    'settings',
];

export default function OwnerWorkspace() {
    const { auth, liveDatabase, currentGym } = usePage().props as any;

    const { activeTab, setActiveTab } = useWorkspaceTab({
        defaultTab: 'overview',
        validTabs: VALID_OWNER_TABS,
        role: 'owner',
    });

    // Modals & Sheets
    const [addMemberOpen, setAddMemberOpen] = useState(false);
    const [collectPaymentOpen, setCollectPaymentOpen] = useState(false);
    const [qrPosterOpen, setQrPosterOpen] = useState(false);
    const [addMeasurementOpen, setAddMeasurementOpen] = useState(false);
    const [requestRefundData, setRequestRefundData] = useState<{ bookingId: number; memberName: string; maxAmount: number } | null>(null);

    const gymName = currentGym?.name || liveDatabase?.gym?.name || 'FitForge Club';

    return (
        <PortalLayout role="owner" gymName={gymName} title={`${gymName} — Executive Owner Workspace`}>
            {/* DECOMPOSED DOMAIN TAB CONTENT */}
            {activeTab === 'overview' && (
                <OwnerOverview
                    liveDatabase={liveDatabase}
                    auth={auth}
                    onNavigateTab={(tab: DashboardTab) => {
                        setActiveTab(tab);
                    }}
                    onOpenAddMember={() => setAddMemberOpen(true)}
                    onOpenCollectDues={() => setCollectPaymentOpen(true)}
                    onOpenQrPoster={() => setQrPosterOpen(true)}
                />
            )}

            {activeTab === 'members' && (
                <OwnerMembers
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
                <OwnerStaff facilityName={gymName} />
            )}

            {activeTab === 'memberships' && (
                <OwnerMemberships liveDatabase={liveDatabase} />
            )}

            {activeTab === 'attendance' && (
                <OwnerAttendance
                    liveDatabase={liveDatabase}
                    onOpenQrPoster={() => setQrPosterOpen(true)}
                />
            )}

            {activeTab === 'exercises' && (
                <ExerciseLibraryHub
                    exercises={liveDatabase?.exercises || []}
                    title="Exercise Library"
                    eyebrow="EXERCISE REPOSITORY"
                    subtitle="Standardized kinematic movement directory for athletic training and coaching."
                />
            )}

            {activeTab === 'fitness' && (
                <OwnerFitness
                    liveDatabase={liveDatabase}
                    currentGym={currentGym || liveDatabase?.gym}
                    auth={auth}
                    isAddMeasurementOpen={addMeasurementOpen}
                    onCloseAddMeasurement={() => setAddMeasurementOpen(false)}
                    onOpenAddMeasurement={() => setAddMeasurementOpen(true)}
                />
            )}

            {activeTab === 'finance' && (
                <OwnerFinance
                    liveDatabase={liveDatabase}
                    isCollectPaymentOpen={collectPaymentOpen}
                    onCloseCollectPayment={() => setCollectPaymentOpen(false)}
                    onOpenCollectPayment={() => setCollectPaymentOpen(true)}
                    requestRefundData={requestRefundData}
                    onCloseRequestRefund={() => setRequestRefundData(null)}
                />
            )}

            {activeTab === 'lostfound' && (
                <OwnerLostFound liveDatabase={liveDatabase} />
            )}

            {activeTab === 'settings' && (
                <OwnerSettings liveDatabase={liveDatabase} />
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
