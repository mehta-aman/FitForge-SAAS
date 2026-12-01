import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Scale } from 'lucide-react';

interface AddMeasurementSheetProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AddMeasurementSheet({ isOpen, onClose }: AddMeasurementSheetProps) {
    const [weight, setWeight] = useState('80.0');
    const [height, setHeight] = useState('178');
    const [bodyFat, setBodyFat] = useState('16.5');
    const [waist, setWaist] = useState('84');
    const [chest, setChest] = useState('106');
    const [hips, setHips] = useState('100');
    const [arms, setArms] = useState('38');
    const [notes, setNotes] = useState('Routine progress measurement check.');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !weight) return;

        setIsSubmitting(true);
        router.post('/api/measurements', {
            weight_kg: Number(weight),
            height_cm: height ? Number(height) : undefined,
            body_fat_percentage: bodyFat ? Number(bodyFat) : undefined,
            waist_cm: waist ? Number(waist) : undefined,
            chest_cm: chest ? Number(chest) : undefined,
            hips_cm: hips ? Number(hips) : undefined,
            arms_cm: arms ? Number(arms) : undefined,
            notes,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title="Log Anthropometric Measurement"
            description="Record weight, circumferences, and body fat percentage."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton
                        variant="gold"
                        icon={Scale}
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Saving...' : 'Save Measurement'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Weight (kg)*</label>
                        <input
                            type="number"
                            step="0.1"
                            min="20"
                            max="350"
                            value={weight}
                            onChange={(e) => setWeight(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono font-bold text-foreground focus:border-brand-gold focus:outline-none"
                            required
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Height (cm)</label>
                        <input
                            type="number"
                            step="0.5"
                            value={height}
                            onChange={(e) => setHeight(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Body Fat %</label>
                        <input
                            type="number"
                            step="0.1"
                            value={bodyFat}
                            onChange={(e) => setBodyFat(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Waist (cm)</label>
                        <input
                            type="number"
                            step="0.5"
                            value={waist}
                            onChange={(e) => setWaist(e.target.value)}
                            className="w-full rounded-[6px] border border-border bg-background px-2.5 py-1.5 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Chest (cm)</label>
                        <input
                            type="number"
                            step="0.5"
                            value={chest}
                            onChange={(e) => setChest(e.target.value)}
                            className="w-full rounded-[6px] border border-border bg-background px-2.5 py-1.5 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Hips (cm)</label>
                        <input
                            type="number"
                            step="0.5"
                            value={hips}
                            onChange={(e) => setHips(e.target.value)}
                            className="w-full rounded-[6px] border border-border bg-background px-2.5 py-1.5 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Arms (cm)</label>
                        <input
                            type="number"
                            step="0.5"
                            value={arms}
                            onChange={(e) => setArms(e.target.value)}
                            className="w-full rounded-[6px] border border-border bg-background px-2.5 py-1.5 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Session Progress Notes</label>
                    <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Progress reflections, post-cardio weigh-in..."
                        className="w-full rounded-[8px] border border-border bg-background p-2.5 text-foreground focus:border-brand-gold focus:outline-none"
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
