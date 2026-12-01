import React from 'react';
import type { LiveDatabase } from '@/types/dashboard';
import { ExerciseLibraryHub } from '@/components/exercise-library/exercise-library-hub';

interface FitnessTabProps {
    liveDatabase: LiveDatabase;
    isAddMeasurementOpen?: boolean;
    onCloseAddMeasurement?: () => void;
    onOpenAddMeasurement?: () => void;
}

export function FitnessTab({
    liveDatabase,
}: FitnessTabProps) {
    const exercises = liveDatabase?.exercises || [];

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Master Exercise Library Section with 3-Card Grid & Smart Pagination */}
            <ExerciseLibraryHub
                exercises={exercises}
                title="Exercise Library"
                subtitle="Complete standardized movement repository with kinematic form cues, target anatomy, and equipment specifications."
                eyebrow="EXERCISE REPOSITORY"
            />
        </div>
    );
}
