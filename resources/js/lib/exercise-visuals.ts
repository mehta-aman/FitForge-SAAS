export interface VisualExerciseInput {
    name?: string;
    category?: string;
    muscle_group?: string;
    targetMuscle?: string;
    muscle?: string;
    secondary_muscles?: string[] | string | null;
    movement_pattern?: string;
    thumbnail_url?: string | null;
}

export type ExerciseMedia =
    | { type: 'start_end'; startUrl: string; endUrl: string }
    | { type: 'single'; url: string }
    | { type: 'muscle_map' };

/**
 * Resolves exact Start/End photo pairs for free-exercise-db entries (`/images/exercises/fedb/<id>/0.jpg`),
 * single custom uploaded thumbnails, or the accurate anatomical muscle-target diagram when no photo exists.
 */
export function getExerciseMedia(exercise: VisualExerciseInput): ExerciseMedia {
    const raw = (exercise.thumbnail_url || '').trim();
    if (!raw) {
        return { type: 'muscle_map' };
    }

    if (/^\/images\/exercises\/fedb\/.+\/0\.jpg$/i.test(raw)) {
        return {
            type: 'start_end',
            startUrl: raw,
            endUrl: raw.replace(/\/0\.jpg$/i, '/1.jpg'),
        };
    }

    return { type: 'single', url: raw };
}

/**
 * Splits stored coaching instructions into readable execution prose and an optional
 * recommended volume/prescription tag.
 */
export function parseExerciseInstructions(raw?: string | null): {
    coachingText: string;
    prescription: string | null;
} {
    const trimmed = (raw || '').trim();
    if (!trimmed) {
        return { coachingText: '', prescription: null };
    }

    const match = trimmed.match(/(?:Recommended:\s*)(.+)$/i);
    if (!match) {
        return { coachingText: trimmed, prescription: null };
    }

    const coachingText = trimmed.slice(0, match.index).trim();
    const prescription = match[1].replace(/\.$/, '').trim();
    return {
        coachingText: coachingText || trimmed,
        prescription: prescription || null,
    };
}
