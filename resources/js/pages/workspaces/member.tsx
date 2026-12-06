import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { AthleteLayout } from '@/layouts/athlete-layout';
import { CameraQrScannerModal } from '@/components/camera-qr-scanner-modal';
import { useWorkspaceTab } from '@/hooks/use-workspace-tab';
import {
    MemberOverview,
    MemberFitness,
    MemberBiometrics,
    MemberFinance,
    MemberLostFound,
    MemberProfile,
    MemberMyGym,
} from './member/index';
import { ExerciseLibraryHub } from '@/components/exercise-library/exercise-library-hub';

const VALID_MEMBER_TABS = [
    'overview',
    'mygym',
    'fitness',
    'exercises',
    'biometrics',
    'members',
    'finance',
    'lostfound',
    'profile',
];

export default function MemberWorkspace() {
    const { auth, liveDatabase, currentGym } = usePage().props as any;

    const { activeTab, setActiveTab } = useWorkspaceTab({
        defaultTab: 'overview',
        validTabs: VALID_MEMBER_TABS,
        role: 'member',
    });

    const [addMeasurementOpen, setAddMeasurementOpen] = useState(false);
    const [qrScannerOpen, setQrScannerOpen] = useState(false);

    const handleNavigateTab = (tab: string) => {
        if (tab.includes('?')) {
            const [mainTab, queryString] = tab.split('?');
            const params = new URLSearchParams(queryString);
            const sub = params.get('subtab');
            if (sub && typeof window !== 'undefined') {
                window.sessionStorage.setItem('fitforge_member_profile_subtab', sub);
            }
            setActiveTab(mainTab);
        } else {
            setActiveTab(tab);
        }
    };

    const gymName = currentGym?.name || liveDatabase?.gym?.name || 'FitForge Club';
    const gymSlug = currentGym?.slug || liveDatabase?.gym?.slug;
    const passStatus = liveDatabase?.memberPass?.status || 'active';
    const memberCode = liveDatabase?.memberPass?.memberCode;
    const qrToken = liveDatabase?.memberPass?.qrToken;
    const gymQrToken = currentGym?.qr_token || liveDatabase?.gym?.qr_token;

    return (
        <>
            <AthleteLayout
                title={gymName}
                gymName={gymName}
                gymSlug={gymSlug}
                user={auth?.user}
                activeTab={activeTab}
                onSelectTab={(tabId) => setActiveTab(tabId)}
                passStatus={passStatus}
                onOpenQrPass={() => setQrScannerOpen(true)}
            >
                {/* TAB CONTENT */}
                {activeTab === 'overview' && (
                    <MemberOverview
                        liveDatabase={liveDatabase}
                        auth={auth}
                        onNavigateTab={handleNavigateTab}
                        onOpenAddMeasurement={() => setAddMeasurementOpen(true)}
                        onOpenQrScanner={() => setQrScannerOpen(true)}
                    />
                )}

            {activeTab === 'mygym' && (
                <MemberMyGym
                    liveDatabase={liveDatabase}
                    auth={auth}
                    onNavigateTab={handleNavigateTab}
                />
            )}

            {activeTab === 'exercises' && (
                <ExerciseLibraryHub
                    exercises={liveDatabase?.exercises || []}
                    title="Exercise Library"
                    eyebrow="EXERCISE REPOSITORY"
                    subtitle="Standardized movement library with kinematic form cues, target anatomy, and video demonstrations."
                />
            )}

            {activeTab === 'fitness' && (
                <MemberFitness
                    liveDatabase={liveDatabase}
                    auth={auth}
                    currentGym={currentGym || liveDatabase?.gym}
                    onNavigateTab={handleNavigateTab}
                    isAddMeasurementOpen={addMeasurementOpen}
                    onCloseAddMeasurement={() => setAddMeasurementOpen(false)}
                    onOpenAddMeasurement={() => setAddMeasurementOpen(true)}
                />
            )}

            {(activeTab === 'biometrics' || activeTab === 'members') && (
                <MemberBiometrics
                    liveDatabase={liveDatabase}
                    auth={auth}
                />
            )}

            {activeTab === 'finance' && (
                <MemberFinance
                    liveDatabase={liveDatabase}
                />
            )}

            {activeTab === 'lostfound' && (
                <MemberLostFound
                    liveDatabase={liveDatabase}
                />
            )}

            {activeTab === 'profile' && (
                <MemberProfile
                    liveDatabase={liveDatabase}
                    auth={auth}
                    onNavigateTab={handleNavigateTab}
                />
            )}
            </AthleteLayout>

            <CameraQrScannerModal
                isOpen={qrScannerOpen}
                onClose={() => setQrScannerOpen(false)}
                memberCode={memberCode}
                qrToken={qrToken}
                gymQrToken={gymQrToken}
            />
        </>
    );
}

