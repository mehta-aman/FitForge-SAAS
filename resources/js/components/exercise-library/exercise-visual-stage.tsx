import React, { useState } from 'react';
import { AnatomicalMuscleMap } from '@/components/exercise-library/anatomical-muscle-map';
import {
    getExerciseMedia,
    type VisualExerciseInput,
} from '@/lib/exercise-visuals';

interface ExerciseVisualStageProps {
    exercise: VisualExerciseInput;
    variant?: 'card' | 'modal';
    onClick?: () => void;
    topLeftBadge?: React.ReactNode;
    topRightBadge?: React.ReactNode;
    className?: string;
}

/**
 * Displays exact Start & End exercise demonstration photos side-by-side when backed by
 * free-exercise-db, a single custom uploaded image, or an accurate anatomical muscle map.
 */
export function ExerciseVisualStage({
    exercise,
    variant = 'card',
    onClick,
    topLeftBadge,
    topRightBadge,
    className = '',
}: ExerciseVisualStageProps) {
    const media = getExerciseMedia(exercise);
    const [endMissing, setEndMissing] = useState(false);

    const primaryMuscle =
        exercise.muscle_group || exercise.muscle || exercise.targetMuscle;

    return (
        <div
            onClick={onClick}
            className={`relative overflow-hidden bg-zinc-950 ${onClick ? 'cursor-pointer' : ''} ${className}`}
        >
            {media.type === 'start_end' ? (
                <div
                    className={`grid w-full gap-0.5 bg-zinc-900 ${
                        endMissing ? 'grid-cols-1' : 'grid-cols-2'
                    } ${variant === 'modal' ? 'aspect-[16/7]' : 'aspect-[16/9]'}`}
                >
                    <div className="relative overflow-hidden bg-zinc-950">
                        <img
                            src={media.startUrl}
                            alt={`${exercise.name || 'Exercise'} starting position`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute bottom-2 left-2 rounded-md border border-white/15 bg-black/70 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-white/90 uppercase backdrop-blur-sm">
                            {variant === 'modal'
                                ? '1. Start Position'
                                : 'Start'}
                        </span>
                    </div>

                    {!endMissing && (
                        <div className="relative overflow-hidden bg-zinc-950">
                            <img
                                src={media.endUrl}
                                alt={`${exercise.name || 'Exercise'} peak position`}
                                loading="lazy"
                                onError={() => setEndMissing(true)}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                            <span className="absolute right-2 bottom-2 rounded-md border border-white/15 bg-brand-red/85 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-white uppercase backdrop-blur-sm">
                                {variant === 'modal' ? '2. End / Peak' : 'End'}
                            </span>
                        </div>
                    )}
                </div>
            ) : media.type === 'single' ? (
                <div className="aspect-[16/9] w-full bg-zinc-950">
                    <img
                        src={media.url}
                        alt={`${exercise.name || 'Exercise'} demonstration`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                </div>
            ) : (
                <div className="aspect-[16/9] w-full bg-zinc-950">
                    <AnatomicalMuscleMap
                        primaryMuscle={primaryMuscle}
                        secondaryMuscles={exercise.secondary_muscles}
                        className="h-full w-full"
                    />
                </div>
            )}

            {topLeftBadge && (
                <div className="pointer-events-none absolute top-2.5 left-2.5">
                    {topLeftBadge}
                </div>
            )}
            {topRightBadge && (
                <div className="pointer-events-none absolute top-2.5 right-2.5">
                    {topRightBadge}
                </div>
            )}
        </div>
    );
}
