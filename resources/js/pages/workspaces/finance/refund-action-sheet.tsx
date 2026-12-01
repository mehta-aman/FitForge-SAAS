import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { RefundRequest } from '@/types/dashboard';

interface RefundActionSheetProps {
    refund: RefundRequest | null;
    onClose: () => void;
}

export function RefundActionSheet({ refund, onClose }: RefundActionSheetProps) {
    const [auditNote, setAuditNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!refund) return null;

    const handleAction = (action: 'approve' | 'reject') => {
        if (!confirm(`Are you sure you want to ${action} this refund request for ${refund.requestedAmount}?`)) return;
        setIsSubmitting(true);
        router.post('/api/refunds/action', {
            refund_id: refund.id,
            action,
            owner_note: auditNote || `Owner ${action} decision at console`,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setAuditNote('');
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={!!refund}
            onClose={onClose}
            title={`Audit Refund Application: REF-${refund.id}`}
            description="Owner-only review of manager refund request. Direct disbursal authority."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton
                        variant="danger"
                        icon={XCircle}
                        disabled={isSubmitting}
                        onClick={() => handleAction('reject')}
                    >
                        Reject Refund
                    </SquircleButton>
                    <SquircleButton
                        variant="primary"
                        icon={CheckCircle2}
                        disabled={isSubmitting}
                        onClick={() => handleAction('approve')}
                    >
                        {isSubmitting ? 'Processing...' : 'Approve & Adjust Ledger'}
                    </SquircleButton>
                </div>
            }
        >
            <div className="space-y-4 text-xs">
                <div className="p-3 rounded-[8px] bg-muted/40 border border-border space-y-2">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Member:</span>
                        <span className="font-semibold text-foreground">{refund.memberName} ({refund.memberCode})</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Requested Amount:</span>
                        <span className="font-mono font-bold text-red-500 text-sm">{refund.requestedAmount}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Submitted By:</span>
                        <span className="text-foreground">{refund.requestedBy}</span>
                    </div>
                </div>
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Operational Justification</label>
                    <p className="p-3 rounded-[8px] bg-card border border-border text-foreground leading-relaxed">
                        {refund.reason}
                    </p>
                </div>
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Owner Audit Note / Decision</label>
                    <textarea
                        value={auditNote}
                        onChange={(e) => setAuditNote(e.target.value)}
                        placeholder="Document justification for approval or operational reason for rejection..."
                        rows={3}
                        className="w-full rounded-[8px] border border-border bg-background p-2.5 text-foreground focus:border-brand-red focus:outline-none"
                    />
                </div>
            </div>
        </ModalSheet>
    );
}
