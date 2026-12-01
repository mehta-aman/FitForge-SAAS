import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Check } from 'lucide-react';
import type { MemberRecord } from '@/types/dashboard';

interface CollectDuesSheetProps {
    isOpen: boolean;
    onClose: () => void;
    members: MemberRecord[];
    currencySymbol?: string;
}

export function CollectDuesSheet({
    isOpen,
    onClose,
    members = [],
    currencySymbol = '₹',
}: CollectDuesSheetProps) {
    const [bookingId, setBookingId] = useState('');
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState<'Cash' | 'Card' | 'UPI' | 'Bank Transfer'>('Cash');
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !bookingId || !amount) return;

        setIsSubmitting(true);
        router.post('/api/payments', {
            booking_id: Number(bookingId),
            amount: Number(amount),
            payment_method: method,
            note: note || 'Installment collected at counter',
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setBookingId('');
                setAmount('');
                setNote('');
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title="Collect Member Payment"
            description="Logs installment or full cash collection into immutable financial ledger."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton 
                        variant="primary" 
                        icon={Check} 
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Logging...' : 'Confirm Receipt'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Select Member & Membership Pass *</label>
                    <select 
                        required
                        value={bookingId}
                        onChange={(e) => {
                            setBookingId(e.target.value);
                            const selectedMember = members.find((m: any) => m.bookingId === Number(e.target.value));
                            if (selectedMember && selectedMember.balanceDue) {
                                setAmount(String(selectedMember.balanceDue));
                            }
                        }}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-red focus:outline-none"
                    >
                        <option value="">-- Choose Member with Booking --</option>
                        {members.map((m: any) => (
                            <option key={m.id} value={m.bookingId || m.id}>
                                {m.name} ({m.code}) — {m.plan} {m.balanceDue ? `(Due: ${currencySymbol}${m.balanceDue})` : ''}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Payment Amount ({currencySymbol}) *</label>
                    <input 
                        type="number" 
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Enter payment amount" 
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground focus:border-brand-red focus:outline-none" 
                    />
                </div>
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Payment Method</label>
                    <div className="grid grid-cols-4 gap-2">
                        {(['Cash', 'UPI', 'Card', 'Bank Transfer'] as const).map((m) => (
                            <button 
                                key={m} 
                                type="button" 
                                onClick={() => setMethod(m)}
                                className={`py-2 rounded-[6px] border text-xs font-semibold transition-all ${
                                    method === m 
                                        ? 'border-brand-red bg-brand-red/15 text-brand-red font-bold' 
                                        : 'border-border bg-card text-foreground hover:bg-muted'
                                }`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Transaction Note</label>
                    <input 
                        type="text" 
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Counter installment payment / UPI Ref No." 
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none" 
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
