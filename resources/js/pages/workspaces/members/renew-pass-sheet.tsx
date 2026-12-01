import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import type { MemberRecord, PackageItem } from '@/types/dashboard';

interface RenewPassSheetProps {
    member: MemberRecord | null;
    onClose: () => void;
    packages: PackageItem[];
    currencySymbol?: string;
}

export function RenewPassSheet({
    member,
    onClose,
    packages = [],
    currencySymbol = '₹',
}: RenewPassSheetProps) {
    const [packageId, setPackageId] = useState(String(packages[0]?.id || 1));
    const [paidAmount, setPaidAmount] = useState('');
    const [method, setMethod] = useState<'Cash' | 'Card' | 'UPI' | 'Bank Transfer'>('Cash');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!member) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !packageId) return;

        setIsSubmitting(true);
        router.post('/api/memberships/renew', {
            user_id: member.id,
            package_id: Number(packageId),
            paid_amount: paidAmount !== '' ? Number(paidAmount) : undefined,
            payment_method: method,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setPaidAmount('');
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    return (
        <ModalSheet
            isOpen={!!member}
            onClose={onClose}
            title={`Early Renew Membership: ${member.name}`}
            description="Implements Rule B: Chained start date guarantees zero lost days."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton 
                        variant="gold" 
                        icon={CheckCircle2} 
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Scheduling Renewal...' : 'Authorize Chained Renewal'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div className="p-3 rounded-[8px] bg-brand-gold/10 border border-brand-gold/25 text-brand-gold space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4" /> Rule B Protection
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Active pass expires on <strong className="text-foreground">{member.expiryDate}</strong>. The renewal pass will automatically be scheduled to activate on the very next calendar day.
                    </p>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Select Renewal Package</label>
                    <select 
                        value={packageId} 
                        onChange={(e) => setPackageId(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-gold focus:outline-none"
                    >
                        {packages.map((pkg: any) => (
                            <option key={pkg.id} value={pkg.id}>
                                {pkg.name || pkg.package_name} — {currencySymbol}{Number(pkg.price || pkg.package_price).toLocaleString()} ({pkg.duration_days} Days)
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Initial Payment Amount ({currencySymbol}) [Rule C Threshold]</label>
                    <input 
                        type="number" 
                        placeholder="Leave empty for full package price"
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground focus:border-brand-gold focus:outline-none" 
                    />
                    <span className="text-[10px] text-muted-foreground block mt-1">Minimum 50% deposit required for instant active authorization.</span>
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
                                        ? 'border-brand-gold bg-brand-gold/15 text-brand-gold font-bold' 
                                        : 'border-border bg-card text-foreground hover:bg-muted'
                                }`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>
            </form>
        </ModalSheet>
    );
}
