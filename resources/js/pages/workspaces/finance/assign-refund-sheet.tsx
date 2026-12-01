import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Check } from 'lucide-react';
import type { RefundRequest } from '@/types/dashboard';

interface AssignRefundSheetProps {
    refund: RefundRequest | null;
    onClose: () => void;
    managers: { id: number; name: string; email: string }[];
}

export function AssignRefundSheet({ refund, onClose, managers = [] }: AssignRefundSheetProps) {
    const [managerId, setManagerId] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!refund) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !managerId) return;

        setIsSubmitting(true);
        router.post('/api/refunds/assign', {
            refund_id: refund.id,
            manager_id: Number(managerId),
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setManagerId('');
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={!!refund}
            onClose={onClose}
            title={`Assign Refund Investigation: REF-${refund.id}`}
            description="Option A Delegation: Assign this specific case to an authorized manager for investigation."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton 
                        variant="primary" 
                        icon={Check} 
                        disabled={isSubmitting || !managerId}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Assigning...' : 'Assign Case'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="p-3 rounded-[8px] bg-muted/40 border border-border space-y-1">
                    <div className="text-muted-foreground">Member: <strong className="text-foreground">{refund.memberName} ({refund.memberCode})</strong></div>
                    <div className="text-muted-foreground">Requested Amount: <strong className="text-red-500 font-mono">{refund.requestedAmount}</strong></div>
                    <div className="text-muted-foreground">Reason: <span className="text-foreground">{refund.reason}</span></div>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Select Floor Manager</label>
                    <select 
                        required
                        value={managerId}
                        onChange={(e) => setManagerId(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-red focus:outline-none"
                    >
                        <option value="">-- Choose Authorized Manager --</option>
                        {managers.map((mgr) => (
                            <option key={mgr.id} value={mgr.id}>
                                {mgr.name} ({mgr.email})
                            </option>
                        ))}
                    </select>
                    <span className="text-[10px] text-muted-foreground block mt-1">
                        Under Option A, this manager will receive case-specific access to inspect this refund and its official receipt.
                    </span>
                </div>
            </form>
        </ModalSheet>
    );
}
