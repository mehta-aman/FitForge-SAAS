import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { CheckCircle2 } from 'lucide-react';
import type { LostAndFoundItem } from '@/types/dashboard';

interface ClaimLostItemSheetProps {
    item: LostAndFoundItem | null;
    onClose: () => void;
}

export function ClaimLostItemSheet({ item, onClose }: ClaimLostItemSheetProps) {
    const [claimantName, setClaimantName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!item) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !claimantName) return;

        setIsSubmitting(true);
        router.post(`/api/lost-found/${item.id}/claim`, {
            claimed_by_name: claimantName,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setClaimantName('');
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={!!item}
            onClose={onClose}
            title={`Claim Belonging: ${item.itemName}`}
            description="Verify member identity and sign off on returned item handover."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton
                        variant="gold"
                        icon={CheckCircle2}
                        disabled={isSubmitting || !claimantName}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Handing Over...' : 'Confirm Handover & Reunited'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="p-3 rounded-[8px] bg-muted/40 border border-border space-y-1">
                    <div className="font-semibold text-foreground">{item.itemName}</div>
                    <div className="text-[11px] text-muted-foreground">Found at: {item.locationFound} on {item.foundDate}</div>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Owner / Claimant Full Name*</label>
                    <input
                        type="text"
                        placeholder="e.g. Deepak Joshi"
                        value={claimantName}
                        onChange={(e) => setClaimantName(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-medium text-foreground focus:border-brand-gold focus:outline-none"
                        required
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
