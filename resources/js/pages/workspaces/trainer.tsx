import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { PortalLayout } from '@/layouts/portal-layout';
import { useWorkspaceTab } from '@/hooks/use-workspace-tab';
import type { LiveDatabase } from '@/types/dashboard';

// Decomposed Trainer Domain Components
import {
    TrainerOverview,
    TrainerMembers,
    TrainerFitness,
} from './trainer/index';
import { ExerciseLibraryHub } from '@/components/exercise-library/exercise-library-hub';

const VALID_TRAINER_TABS = [
    'overview',
    'members',
    'fitness',
    'exercises',
];

export default function TrainerWorkspace() {
    const { auth, liveDatabase, currentGym } = usePage().props as any;

    const { activeTab, setActiveTab } = useWorkspaceTab({
        defaultTab: 'overview',
        validTabs: VALID_TRAINER_TABS,
        role: 'trainer',
    });

    const [addMeasurementOpen, setAddMeasurementOpen] = useState(false);

    const gymName = currentGym?.name || liveDatabase?.gym?.name || 'FitForge Club';

    return (
        <PortalLayout role="trainer" gymName={gymName} title={`${gymName} — Coach & Trainer Hub`}>
            {/* TAB CONTENT: Decomposed Trainer Domains */}
            {activeTab === 'overview' && (
                <TrainerOverview
                    liveDatabase={liveDatabase}
                    auth={auth}
                    onNavigateTab={(tab: string) => {
                        setActiveTab(tab);
                    }}
                    onOpenAddMeasurement={() => setAddMeasurementOpen(true)}
                />
            )}

            {activeTab === 'members' && (
                <TrainerMembers
                    liveDatabase={liveDatabase}
                    onNavigateTab={(tab: string) => {
                        setActiveTab(tab);
                    }}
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
                <TrainerFitness
                    liveDatabase={liveDatabase}
                    currentGym={currentGym || liveDatabase?.gym}
                    auth={auth}
                    isAddMeasurementOpen={addMeasurementOpen}
                    onCloseAddMeasurement={() => setAddMeasurementOpen(false)}
                    onOpenAddMeasurement={() => setAddMeasurementOpen(true)}
                />
            )}
        </PortalLayout>
    );
}
