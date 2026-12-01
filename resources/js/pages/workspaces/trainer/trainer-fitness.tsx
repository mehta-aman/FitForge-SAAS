import React, { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Dumbbell, Plus } from 'lucide-react';
import { SquircleButton } from '@/components/ui/squircle-button';
import { SplitsAndWorkoutsManager } from '@/components/splits/splits-and-workouts-manager';
import type { LiveDatabase } from '@/types/dashboard';

interface TrainerFitnessProps {
    liveDatabase: LiveDatabase;
    currentGym?: any;
    auth?: any;
    isAddMeasurementOpen?: boolean;
    onCloseAddMeasurement?: () => void;
    onOpenAddMeasurement?: () => void;
}

export function TrainerFitness({
    liveDatabase,
    currentGym,
    auth,
}: TrainerFitnessProps) {
    const [createTrigger, setCreateTrigger] = useState(false);

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Workout Programming & Exercise Catalog"
                subtitle="Athletic routine design, kinematic cues, and day-wise training splits"
                eyebrow="FITNESS PROGRAMMING"
                icon={Dumbbell}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        PROGRAMMING ENGINE
                    </span>
                }
                actions={
                    <SquircleButton
                        variant="primary"
                        size="sm"
                        icon={Plus}
                        onClick={() => setCreateTrigger(true)}
                    >
                        Create Split Routine
                    </SquircleButton>
                }
            />

            <SplitsAndWorkoutsManager
                role="trainer"
                liveDatabase={liveDatabase}
                currentGym={currentGym}
                auth={auth}
                openCreateTrigger={createTrigger}
                onCloseCreate={() => setCreateTrigger(false)}
            />
        </div>
    );
}
