import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Shield, CreditCard } from 'lucide-react';

interface RequestRefundSheetProps {
    data: { bookingId: number; memberName: string; maxAmount: number } | null;
    onClose: () => void;
    currencySymbol?: string;
}

export function RequestRefundSheet({ data, onClose, currencySymbol = '₹' }: RequestRefundSheetProps) {
    const [amount, setAmount] = useState(data ? String(data.maxAmount) : '');
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!data) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !amount) return;

        setIsSubmitting(true);
        router.post('/api/refunds/request', {
            booking_id: data.bookingId,
            requested_amount: Number(amount),
            reason,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setAmount('');
                setReason('');
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={!!data}
            onClose={onClose}
            title={`Request Refund: ${data.memberName}`}
            description="Submit membership refund case for Owner evaluation under Option A policy."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton
                        variant="primary"
                        icon={CreditCard}
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Submitting Case...' : 'Submit to Owner Audit Queue'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="p-3 rounded-[8px] bg-brand-red/10 border border-brand-red/25 text-brand-red space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                        <Shield className="h-4 w-4" /> Option A Governance Notice
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        All refunds must be audited and authorized by an executive gym owner. Requested amount cannot exceed the verified paid balance of {currencySymbol}{data.maxAmount.toLocaleString()}.
                    </p>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Refund Amount ({currencySymbol})</label>
                    <input
                        type="number"
                        min="1"
                        max={data.maxAmount}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground focus:border-brand-red focus:outline-none"
                    />
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Reason for Refund Application</label>
                    <textarea
                        rows={3}
                        required
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Document reason (e.g. Relocation, serious injury, medical advice)..."
                        className="w-full rounded-[8px] border border-border bg-background p-2.5 text-foreground focus:border-brand-red focus:outline-none"
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
