import React, { useState } from 'react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    RefreshCw,
    Clock,
    XCircle,
    Sparkles,
    Receipt as ReceiptIcon,
    Sliders,
    UserCheck,
    UserX,
    User,
    Dumbbell,
    Calendar,
    Target,
} from 'lucide-react';
import type { MemberRecord } from '@/types/dashboard';

interface MemberDetailSheetProps {
    member: MemberRecord | null;
    onClose: () => void;
    onEarlyRenew: (member: MemberRecord) => void;
    onFreeze: (member: MemberRecord) => void;
    onUnfreeze: (bookingId: number) => void;
    onEdit: (member: MemberRecord) => void;
    onDeactivate: (memberId: number, memberName: string) => void;
    onRequestRefund?: (bookingId: number, memberName: string, maxAmount: number) => void;
    onApprove?: (member: MemberRecord) => void;
    onReject?: (memberId: number) => void;
    onAssignTrainer?: (memberId: number, trainerId: number | null) => void;
    trainers?: Array<{ id: number; name: string }>;
    isUnfreezing?: boolean;
    isDeactivating?: boolean;
    isProcessingStatus?: boolean;
}

export function MemberDetailSheet({
    member,
    onClose,
    onEarlyRenew,
    onFreeze,
    onUnfreeze,
    onEdit,
    onDeactivate,
    onRequestRefund,
    onApprove,
    onReject,
    onAssignTrainer,
    trainers = [],
    isUnfreezing = false,
    isDeactivating = false,
    isProcessingStatus = false,
}: MemberDetailSheetProps) {
    const [selectedTrainerId, setSelectedTrainerId] = useState<string>('');

    if (!member) return null;

    const isPending = member.membershipStatus === 'pending';

    const handleTrainerChange = (newTrainerId: string) => {
        setSelectedTrainerId(newTrainerId);
        if (onAssignTrainer) {
            onAssignTrainer(member.id, newTrainerId ? Number(newTrainerId) : null);
        }
    };

    return (
        <ModalSheet
            isOpen={!!member}
            onClose={onClose}
            title={`${member.name} (${member.code})`}
            description="Member health notes, biometrics, lifecycle status, and active pass telemetry."
        >
            <div className="space-y-4 text-xs">
                {/* Pending Application Review Banner */}
                {isPending && onApprove && onReject && (
                    <div className="p-3.5 rounded-[8px] bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 space-y-2">
                        <div className="flex items-center justify-between font-bold">
                            <span className="flex items-center gap-1.5">
                                <Clock className="h-4 w-4" /> Application Awaiting Approval
                            </span>
                            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-[4px] bg-amber-500/20">
                                Review Required
                            </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                            This member has applied to join this facility. Review and approve their membership to assign an active pass and grant facility access.
                        </p>
                        {member.applicationNotes && (
                            <div className="p-2 rounded bg-background/80 border border-amber-500/20 text-foreground text-[11px] italic">
                                <span className="font-semibold text-amber-500 not-italic block text-[10px] uppercase">Applicant Note:</span>
                                "{member.applicationNotes}"
                            </div>
                        )}
                        <div className="pt-1 grid grid-cols-2 gap-2">
                            <SquircleButton
                                variant="gold"
                                size="sm"
                                icon={UserCheck}
                                disabled={isProcessingStatus}
                                onClick={() => onApprove(member)}
                            >
                                Approve & Assign Plan
                            </SquircleButton>
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                className="text-red-500 hover:text-red-600 border-red-500/30"
                                icon={UserX}
                                disabled={isProcessingStatus}
                                onClick={() => onReject(member.id)}
                            >
                                {isProcessingStatus ? 'Rejecting...' : 'Reject Application'}
                            </SquircleButton>
                        </div>
                    </div>
                )}

                {/* Membership & Current Pass Status Card */}
                <div className="flex items-center justify-between p-3 rounded-[8px] bg-muted/40 border border-border">
                    <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Current Pass</span>
                        <span className="font-semibold text-foreground text-sm">{member.plan}</span>
                        <span className="text-[11px] font-mono text-muted-foreground block">
                            Expires: {member.expiryDate}
                        </span>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                        <StatusBadge status={member.status} />
                        {member.membershipStatus && (
                            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                                Gym: {member.membershipStatus}
                            </span>
                        )}
                    </div>
                </div>

                {/* Assigned Dedicated Trainer */}
                <div className="p-3 rounded-[8px] bg-card border border-border space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground flex items-center gap-1.5 text-[10px] uppercase font-semibold">
                            <Dumbbell className="h-3.5 w-3.5 text-brand-gold" /> Dedicated Coach / Trainer
                        </span>
                        <span className="font-semibold text-foreground">
                            {member.assignedTrainer ? member.assignedTrainer.name : 'Unassigned'}
                        </span>
                    </div>

                    {trainers.length > 0 && onAssignTrainer && (
                        <div className="flex items-center gap-2 pt-1 border-t border-border">
                            <label className="text-muted-foreground text-[10px] shrink-0 font-medium">Reassign:</label>
                            <select
                                value={selectedTrainerId || (member.assignedTrainer ? String(member.assignedTrainer.id) : '')}
                                onChange={(e) => handleTrainerChange(e.target.value)}
                                className="w-full rounded-[6px] border border-border bg-background px-2 py-1 text-foreground focus:border-brand-gold focus:outline-none text-[11px]"
                            >
                                <option value="">-- No Coach Assigned --</option>
                                {trainers.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {/* Personal & Fitness Metadata */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-[8px] bg-card border border-border">
                        <span className="text-muted-foreground text-[10px] flex items-center gap-1 font-medium">
                            <Calendar className="h-3 w-3" /> Date of Birth
                        </span>
                        <span className="font-semibold text-foreground font-mono mt-0.5 block">
                            {member.dateOfBirth || 'Not provided'}
                        </span>
                    </div>
                    <div className="p-3 rounded-[8px] bg-card border border-border">
                        <span className="text-muted-foreground text-[10px] flex items-center gap-1 font-medium">
                            <Target className="h-3 w-3" /> Fitness Goals
                        </span>
                        <span className="font-semibold text-foreground truncate mt-0.5 block">
                            {member.fitnessGoals || 'General Fitness'}
                        </span>
                    </div>
                </div>

                {/* Frozen State Alert */}
                {member.status === 'frozen' && (
                    <div className="p-3.5 rounded-[8px] bg-cyan-500/10 border border-cyan-500/25 text-cyan-600 dark:text-cyan-400 space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="font-bold flex items-center gap-1.5">
                                <RefreshCw className="h-4 w-4" /> Medical / Vacation Hold Active
                            </span>
                            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-[4px] bg-cyan-500/20">Rule A</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Upon resumption, membership expiration date will be automatically extended by the exact duration of this hold.
                        </p>
                        {member.freezeInfo && (
                            <div className="text-[10px] font-mono p-2 rounded-[6px] bg-background/50 border border-border space-y-0.5">
                                <div>Hold Period: {member.freezeInfo.startDate} to {member.freezeInfo.endDate}</div>
                                <div>Reason: {member.freezeInfo.reason || 'Medical / Travel'}</div>
                            </div>
                        )}
                        <div className="pt-1">
                            <SquircleButton 
                                variant="gold" 
                                size="sm" 
                                className="w-full" 
                                icon={RefreshCw}
                                disabled={isUnfreezing}
                                onClick={() => member.bookingId && onUnfreeze(member.bookingId)}
                            >
                                {isUnfreezing ? 'Resuming Pass...' : 'Resume / Unfreeze Membership (Rule A)'}
                            </SquircleButton>
                        </div>
                    </div>
                )}

                {/* Scheduled State Alert */}
                {member.status === 'scheduled' && (
                    <div className="p-3.5 rounded-[8px] bg-sky-500/10 border border-sky-500/25 text-sky-600 dark:text-sky-400 space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                            <Clock className="h-4 w-4" /> Chained Early Renewal Scheduled (Rule B)
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            This pass starts automatically on <strong className="text-foreground">{member.startDate}</strong> (one calendar day after active pass expires). Zero paid days lost.
                        </p>
                    </div>
                )}

                {/* Expired State Alert */}
                {member.status === 'expired' && (
                    <div className="p-3.5 rounded-[8px] bg-red-500/10 border border-red-500/25 text-red-500 space-y-2">
                        <div className="font-bold flex items-center gap-1.5">
                            <XCircle className="h-4 w-4" /> Membership Expired
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            Pass expired on {member.expiryDate}. Floor kiosk access is currently denied.
                        </p>
                        <SquircleButton 
                            variant="gold" 
                            size="sm" 
                            className="w-full" 
                            icon={Sparkles}
                            onClick={() => onEarlyRenew(member)}
                        >
                            Renew Membership Now
                        </SquircleButton>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-[8px] bg-card border border-border">
                        <span className="text-muted-foreground text-[10px] block font-medium">Height</span>
                        <span className="font-bold text-foreground font-mono">{member.height}</span>
                    </div>
                    <div className="p-3 rounded-[8px] bg-card border border-border">
                        <span className="text-muted-foreground text-[10px] block font-medium">Weight</span>
                        <span className="font-bold text-foreground font-mono">{member.weight}</span>
                    </div>
                </div>

                <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold mb-1">Medical & Injury Notes</span>
                    <div className="p-3 rounded-[8px] bg-muted/40 border border-border text-foreground">
                        {member.medicalNotes || 'None reported.'}
                    </div>
                </div>

                <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold mb-1">Emergency Contact</span>
                    <div className="p-3 rounded-[8px] bg-muted/40 border border-border text-foreground space-y-1">
                        <div className="font-semibold">{member.emergencyContact?.name || 'Not provided'}</div>
                        <div className="font-mono text-muted-foreground">{member.emergencyContact?.phone || '-'}</div>
                    </div>
                </div>

                {/* Lifecycle Action Buttons */}
                {member.status === 'active' && (
                    <div className="pt-2 grid grid-cols-2 gap-2">
                        <SquircleButton 
                            variant="gold" 
                            size="sm" 
                            icon={Sparkles}
                            onClick={() => onEarlyRenew(member)}
                        >
                            Early Renew (Rule B)
                        </SquircleButton>
                        <SquircleButton 
                            variant="outline" 
                            size="sm" 
                            icon={Clock}
                            onClick={() => onFreeze(member)}
                        >
                            Freeze Hold (Rule A)
                        </SquircleButton>
                    </div>
                )}

                {/* Financial Receipt & Refund Actions */}
                {member.bookingId && (
                    <div className="pt-2 grid grid-cols-2 gap-2 border-t border-border">
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            icon={ReceiptIcon}
                            onClick={() => window.open(`/receipt/${member.bookingId}`, '_blank')}
                        >
                            Tax Receipt
                        </SquircleButton>
                        {onRequestRefund && (
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                className="text-red-500 hover:text-red-600 border-red-500/30"
                                onClick={() => onRequestRefund(member.bookingId!, member.name, member.paidAmount || 1000)}
                            >
                                Request Refund
                            </SquircleButton>
                        )}
                    </div>
                )}

                {/* Member Profile Editing & Deactivation */}
                <div className="pt-2 grid grid-cols-2 gap-2 border-t border-border">
                    <SquircleButton
                        variant="secondary"
                        size="sm"
                        icon={Sliders}
                        onClick={() => onEdit(member)}
                    >
                        Edit Profile
                    </SquircleButton>
                    <SquircleButton
                        variant="outline"
                        size="sm"
                        className="text-red-500 hover:text-red-600 border-red-500/30"
                        disabled={isDeactivating}
                        onClick={() => onDeactivate(member.id, member.name)}
                    >
                        {isDeactivating ? 'Deactivating...' : 'Deactivate'}
                    </SquircleButton>
                </div>
            </div>
        </ModalSheet>
    );
}
