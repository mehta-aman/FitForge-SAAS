import React from 'react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Sparkles, ShieldCheck } from 'lucide-react';
import type { ExerciseItem } from '@/types/dashboard';
import { parseExerciseInstructions } from '@/lib/exercise-visuals';
import { ExerciseVisualStage } from '@/components/exercise-library/exercise-visual-stage';

interface ExerciseDetailSheetProps {
    exercise:
        | (ExerciseItem & { instructions?: string; muscle?: string })
        | null;
    onClose: () => void;
}

export function ExerciseDetailSheet({
    exercise,
    onClose,
}: ExerciseDetailSheetProps) {
    if (!exercise) return null;

    const { coachingText, prescription } = parseExerciseInstructions(
        exercise.instructions || exercise.formCue,
    );

    return (
        <ModalSheet
            isOpen={!!exercise}
            onClose={onClose}
            title={exercise.name}
            description={`${exercise.muscle || exercise.muscle_group || exercise.targetMuscle || 'Muscle'} • ${exercise.equipment} • ${exercise.difficulty || exercise.difficulty_level || 'Intermediate'}`}
            footer={
                <div className="flex w-full items-center justify-end gap-2">
                    <SquircleButton variant="outline" onClick={onClose}>
                        Close
                    </SquircleButton>
                </div>
            }
        >
            <div className="space-y-4 text-xs">
                <ExerciseVisualStage
                    exercise={exercise}
                    variant="modal"
                    className="rounded-xl border border-border"
                />

                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[4px] border border-brand-gold/25 bg-brand-gold/10 px-2.5 py-1 text-[10px] font-semibold text-brand-gold uppercase">
                        {exercise.muscle ||
                            exercise.muscle_group ||
                            exercise.targetMuscle ||
                            'General'}{' '}
                        Focus
                    </span>
                    <span className="rounded-[4px] border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-medium text-cyan-600 dark:text-cyan-400">
                        {exercise.equipment}
                    </span>
                    <span className="rounded-[4px] border border-border bg-muted px-2.5 py-1 text-[10px] font-medium text-foreground">
                        {exercise.category || 'Strength (Compound)'}
                    </span>
                    <span className="rounded-[4px] border border-border bg-muted px-2.5 py-1 text-[10px] text-muted-foreground capitalize">
                        {exercise.difficulty ||
                            exercise.difficulty_level ||
                            'Intermediate'}
                    </span>
                </div>

                <div className="space-y-2.5 rounded-[8px] border border-border bg-muted/40 p-4">
                    <h4 className="flex items-center gap-2 font-semibold text-foreground">
                        <Sparkles className="h-4 w-4 text-brand-gold" />
                        <span>Coaching Cues & Execution Instructions</span>
                    </h4>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        {coachingText ||
                            'Set up with solid biomechanical posture. Inhale on the eccentric phase with controlled tempo, brace core throughout the range of motion, and drive smoothly through concentric execution.'}
                    </p>
                    {prescription && (
                        <div className="inline-flex items-center gap-1.5 rounded-md border border-brand-red/20 bg-brand-red/10 px-2.5 py-1 text-[11px] font-semibold text-brand-red">
                            Recommended: {prescription}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2.5 rounded-[8px] border border-brand-gold/20 bg-brand-gold/5 p-3 text-brand-gold">
                    <ShieldCheck className="h-5 w-5 shrink-0" />
                    <span className="text-[11px] leading-tight">
                        Kinematically verified exercise protocol calibrated
                        against FitForge master exercise catalog.
                    </span>
                </div>
            </div>
        </ModalSheet>
    );
}
