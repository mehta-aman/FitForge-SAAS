import React, { useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Dumbbell, Plus } from 'lucide-react';
import { SquircleButton } from '@/components/ui/squircle-button';
import { SplitsAndWorkoutsManager } from '@/components/splits/splits-and-workouts-manager';
import type { LiveDatabase } from '@/types/dashboard';

interface OwnerFitnessProps {
    liveDatabase: LiveDatabase;
    currentGym?: any;
    auth?: any;
    isAddMeasurementOpen?: boolean;
    onCloseAddMeasurement?: () => void;
    onOpenAddMeasurement?: () => void;
}

export function OwnerFitness({
    liveDatabase,
    currentGym,
    auth,
}: OwnerFitnessProps) {
    const [createTrigger, setCreateTrigger] = useState(false);

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Coaching & Workout Programming"
                subtitle="Design standardized splits, day-wise routines, and workout sets for gym members to follow"
                eyebrow="FACILITY FITNESS PROGRAMMING"
                icon={Dumbbell}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        SPLITS ENGINE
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
                role="owner"
                liveDatabase={liveDatabase}
                currentGym={currentGym}
                auth={auth}
                openCreateTrigger={createTrigger}
                onCloseCreate={() => setCreateTrigger(false)}
            />
        </div>
    );
}
