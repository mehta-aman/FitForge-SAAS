import React, { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    CheckCircle2,
    Sparkles,
    Calendar,
    CreditCard,
    FileText,
    Dumbbell,
    Clock,
    AlertCircle,
} from 'lucide-react';
import type { MemberRecord, PackageItem } from '@/types/dashboard';

interface ApproveMemberSheetProps {
    member: MemberRecord | null;
    isOpen: boolean;
    onClose: () => void;
    packages: PackageItem[];
    currencySymbol?: string;
    onSuccess?: () => void;
}

export function ApproveMemberSheet({
    member,
    isOpen,
    onClose,
    packages = [],
    currencySymbol = '₹',
    onSuccess,
}: ApproveMemberSheetProps) {
    const [selectedPackageId, setSelectedPackageId] = useState<string>('');
    const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
    const [paymentStatus, setPaymentStatus] = useState<'unpaid' | 'full' | 'partial'>('unpaid');
    const [approvalNotes, setApprovalNotes] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Initialize or reset form when member changes
    useEffect(() => {
        if (member) {
            const defaultPkg = member.requestedPackageId
                ? String(member.requestedPackageId)
                : packages[0]?.id
                ? String(packages[0].id)
                : '';
            setSelectedPackageId(defaultPkg);
            setStartDate(new Date().toISOString().split('T')[0]);
            setPaymentStatus('unpaid');
            setApprovalNotes('');
            setErrorMessage(null);
        }
    }, [member, packages]);

    if (!member) return null;

    const currentPackage = packages.find((p) => String(p.id) === selectedPackageId);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        setIsSubmitting(true);
        setErrorMessage(null);

        router.post(
            `/api/members/${member.id}/approve`,
            {
                package_id: selectedPackageId ? Number(selectedPackageId) : undefined,
                start_date: startDate,
                payment_status: paymentStatus,
                notes: approvalNotes || undefined,
            },
            {
                onSuccess: () => {
                    setIsSubmitting(false);
                    onClose();
                    if (onSuccess) onSuccess();
                },
                onError: (errors) => {
                    setIsSubmitting(false);
                    const firstError = Object.values(errors)[0] as string;
                    setErrorMessage(firstError || 'Failed to approve member application.');
                },
            }
        );
    };

    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title={`Approve Membership: ${member.name}`}
            description="Assign an active membership package, set valid floor access dates, and record onboarding notes."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose} disabled={isSubmitting}>
                        Cancel
                    </SquircleButton>
                    <SquircleButton
                        variant="gold"
                        icon={CheckCircle2}
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Approving...' : 'Approve & Activate Pass'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-5 text-xs">
                {errorMessage && (
                    <div className="p-3 rounded-[8px] bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{errorMessage}</span>
                    </div>
                )}

                {/* Member Summary Header */}
                <div className="p-3.5 rounded-[8px] bg-muted/40 border border-border space-y-2">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="font-bold text-sm text-foreground">{member.name}</div>
                            <div className="text-muted-foreground text-[11px] font-mono">
                                {member.email} • {member.phone}
                            </div>
                        </div>
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-brand-gold/10 text-brand-gold font-bold border border-brand-gold/20">
                            {member.code}
                        </span>
                    </div>

                    {member.applicationNotes && (
                        <div className="pt-2 border-t border-border">
                            <span className="text-[10px] font-semibold text-muted-foreground uppercase block mb-1">
                                Applicant Note / Fitness Objective:
                            </span>
                            <div className="p-2 rounded bg-background border border-border text-foreground italic">
                                "{member.applicationNotes}"
                            </div>
                        </div>
                    )}
                </div>

                {/* Package Selection */}
                <div className="space-y-2">
                    <label className="text-muted-foreground font-semibold flex items-center gap-1.5 uppercase text-[10px]">
                        <Dumbbell className="h-3.5 w-3.5 text-brand-gold" />
                        <span>Select Membership Plan / Package *</span>
                    </label>

                    {packages.length === 0 ? (
                        <div className="p-3 rounded-[8px] bg-amber-500/10 border border-amber-500/20 text-amber-600 text-xs">
                            No membership packages found in this facility. You can configure packages in the Plans section.
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <select
                                value={selectedPackageId}
                                onChange={(e) => setSelectedPackageId(e.target.value)}
                                className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-brand-gold focus:outline-none"
                            >
                                {packages.map((pkg) => (
                                    <option key={pkg.id} value={pkg.id}>
                                        {pkg.name} — {pkg.duration_days} Days ({currencySymbol}
                                        {pkg.price.toLocaleString()})
                                    </option>
                                ))}
                            </select>

                            {currentPackage && (
                                <div className="p-3 rounded-[8px] bg-card border border-border space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-semibold text-foreground text-xs">
                                            {currentPackage.name}
                                        </span>
                                        <span className="font-mono font-bold text-brand-gold text-xs">
                                            {currencySymbol}
                                            {currentPackage.price.toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-4 text-muted-foreground text-[11px]">
                                        <span className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" /> {currentPackage.duration_days} Days Validity
                                        </span>
                                        <span className="capitalize">{currentPackage.package_type} tier</span>
                                    </div>
                                    {currentPackage.features && currentPackage.features.length > 0 && (
                                        <div className="pt-1.5 flex flex-wrap gap-1">
                                            {currentPackage.features.map((feat, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-1.5 py-0.5 rounded text-[10px] bg-muted text-muted-foreground border border-border"
                                                >
                                                    {feat}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Pass Start Date */}
                <div className="space-y-1.5">
                    <label className="text-muted-foreground font-semibold flex items-center gap-1.5 uppercase text-[10px]">
                        <Calendar className="h-3.5 w-3.5 text-brand-gold" />
                        <span>Pass Activation Start Date *</span>
                    </label>
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-brand-gold focus:outline-none"
                        required
                    />
                    <p className="text-[10px] text-muted-foreground">
                        Floor access will be valid from this date for {currentPackage?.duration_days || 30} days.
                    </p>
                </div>

                {/* Initial Payment Status */}
                <div className="space-y-2">
                    <label className="text-muted-foreground font-semibold flex items-center gap-1.5 uppercase text-[10px]">
                        <CreditCard className="h-3.5 w-3.5 text-brand-gold" />
                        <span>Payment Collection Status</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { value: 'unpaid', label: 'Unpaid / Counter Due', desc: 'Settle at front desk' },
                            { value: 'full', label: 'Paid in Full', desc: 'Collected offline' },
                            { value: 'partial', label: 'Partial Deposit', desc: 'Initial token paid' },
                        ].map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setPaymentStatus(opt.value as any)}
                                className={`p-2.5 rounded-[8px] text-left border transition-all ${
                                    paymentStatus === opt.value
                                        ? 'border-brand-gold bg-brand-gold/10 text-foreground font-medium'
                                        : 'border-border bg-card text-muted-foreground hover:border-muted-foreground/40'
                                }`}
                            >
                                <div className="text-xs font-semibold text-foreground">{opt.label}</div>
                                <div className="text-[10px] text-muted-foreground mt-0.5">{opt.desc}</div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                    <label className="text-muted-foreground font-semibold flex items-center gap-1.5 uppercase text-[10px]">
                        <FileText className="h-3.5 w-3.5 text-brand-gold" />
                        <span>Reception / Staff Notes (Optional)</span>
                    </label>
                    <textarea
                        rows={2}
                        value={approvalNotes}
                        onChange={(e) => setApprovalNotes(e.target.value)}
                        placeholder="e.g. Identity verified at front desk, locker #14 assigned..."
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-brand-gold focus:outline-none resize-none"
                    />
                </div>
            </form>
        </ModalSheet>
    );
}
