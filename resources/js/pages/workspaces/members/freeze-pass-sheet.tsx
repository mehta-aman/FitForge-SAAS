import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Clock } from 'lucide-react';
import type { MemberRecord } from '@/types/dashboard';

interface FreezePassSheetProps {
    member: MemberRecord | null;
    onClose: () => void;
}

export function FreezePassSheet({ member, onClose }: FreezePassSheetProps) {
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [freezeDays, setFreezeDays] = useState('14');
    const [reason, setReason] = useState('Medical Hold / Travel');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!member) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !member.bookingId) return;

        setIsSubmitting(true);
        router.post('/api/memberships/freeze', {
            booking_id: member.bookingId,
            start_date: startDate,
            freeze_days: Number(freezeDays),
            reason,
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
            isOpen={!!member}
            onClose={onClose}
            title={`Apply Membership Hold: ${member.name}`}
            description="Implements Rule A: Freezes pass and extends expiration by exact hold days upon resumption."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton 
                        variant="gold" 
                        icon={Clock} 
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Freezing...' : 'Apply Membership Freeze'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="p-3 rounded-[8px] bg-cyan-500/10 border border-cyan-500/25 text-cyan-600 dark:text-cyan-400 space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                        <Clock className="h-4 w-4" /> Rule A Guarantee
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        The member will not lose any active days. Upon unfreezing, the expiration date ({member.expiryDate}) will be pushed forward by the calculated hold duration.
                    </p>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Freeze Effective Start Date</label>
                    <input 
                        type="date" 
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-mono focus:border-brand-gold focus:outline-none" 
                    />
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Requested Duration (Days)</label>
                    <input 
                        type="number" 
                        min="1" 
                        max="180" 
                        value={freezeDays}
                        onChange={(e) => setFreezeDays(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-foreground font-bold focus:border-brand-gold focus:outline-none" 
                    />
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Operational / Medical Reason</label>
                    <textarea 
                        rows={3} 
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Document reason (e.g. Orthopedic surgery, travel, relocation)..."
                        className="w-full rounded-[8px] border border-border bg-background p-2.5 text-foreground focus:border-brand-gold focus:outline-none" 
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
