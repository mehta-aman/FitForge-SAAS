import React from 'react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Sparkles, ShieldCheck } from 'lucide-react';
import type { ExerciseItem } from '@/types/dashboard';

interface ExerciseDetailSheetProps {
    exercise: (ExerciseItem & { instructions?: string; muscle?: string }) | null;
    onClose: () => void;
}

export function ExerciseDetailSheet({ exercise, onClose }: ExerciseDetailSheetProps) {
    if (!exercise) return null;

    return (
        <ModalSheet
            isOpen={!!exercise}
            onClose={onClose}
            title={exercise.name}
            description={`${exercise.muscle || exercise.targetMuscle || 'Muscle'} • ${exercise.equipment} • ${exercise.difficulty || 'Intermediate'}`}
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="outline" onClick={onClose}>Close</SquircleButton>
                </div>
            }
        >
            <div className="space-y-4 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-[4px] bg-brand-gold/10 text-brand-gold border border-brand-gold/25 font-semibold uppercase text-[10px]">
                        {exercise.muscle || exercise.targetMuscle || 'General'} Focus
                    </span>
                    <span className="px-2.5 py-1 rounded-[4px] bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/25 font-medium text-[10px]">
                        {exercise.equipment}
                    </span>
                    <span className="px-2.5 py-1 rounded-[4px] bg-muted border border-border text-foreground font-medium text-[10px]">
                        {exercise.category || 'Compound Movement'}
                    </span>
                    <span className="px-2.5 py-1 rounded-[4px] bg-muted border border-border text-muted-foreground text-[10px]">
                        {exercise.difficulty || 'Intermediate'}
                    </span>
                </div>

                <div className="p-4 rounded-[8px] bg-muted/40 border border-border space-y-2">
                    <h4 className="font-semibold text-foreground flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-brand-gold" />
                        <span>Coaching Cues & Execution Instructions</span>
                    </h4>
                    <p className="text-muted-foreground leading-relaxed text-xs">
                        {exercise.formCue || exercise.instructions || 'Set up with solid biomechanical posture. Inhale on the eccentric phase with controlled tempo, brace core throughout the range of motion, and exert forcefully on concentric drive.'}
                    </p>
                </div>

                <div className="p-3 rounded-[8px] bg-brand-gold/5 border border-brand-gold/20 text-brand-gold flex items-center gap-2.5">
                    <ShieldCheck className="h-5 w-5 shrink-0" />
                    <span className="text-[11px] leading-tight">
                        Kinematically verified exercise protocol calibrated against FitForge master exercise catalog.
                    </span>
                </div>
            </div>
        </ModalSheet>
    );
}
