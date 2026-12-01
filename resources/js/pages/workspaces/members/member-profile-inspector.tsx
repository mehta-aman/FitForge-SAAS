import React, { useEffect, useState } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { KpiWidget } from '@/components/ui/kpi-widget';
import {
    ArrowLeft,
    Mail,
    Phone,
    MapPin,
    Calendar,
    QrCode,
    Dumbbell,
    HeartPulse,
    ShieldAlert,
    Clock,
    CheckCircle2,
    Sparkles,
    RefreshCw,
    Receipt as ReceiptIcon,
    Sliders,
    Trash2,
    UserCheck,
    UserX,
    Activity,
    Target,
    CreditCard,
    Loader2,
    Flame,
    Scale,
} from 'lucide-react';
import type { MemberRecord } from '@/types/dashboard';

interface MemberDetailsApiResponse {
    member: {
        id: number;
        name: string;
        email: string;
        phone?: string | null;
        status: string;
        approval_status?: string;
        role: string;
        avatar_url?: string | null;
        joined_at?: string | null;
    };
    profile: {
        id?: number;
        member_code: string;
        qr_token?: string | null;
        first_name?: string | null;
        last_name?: string | null;
        gender?: string | null;
        date_of_birth?: string | null;
        emergency_contact_name?: string | null;
        emergency_contact_phone?: string | null;
        medical_conditions?: string | null;
        fitness_goals?: string | null;
        activity_level?: string | null;
        unit_preference?: string | null;
        height?: string | null;
        weight?: string | null;
        target_weight?: string | number | null;
        target_date?: string | null;
        city?: string | null;
        state?: string | null;
        address?: string | null;
        active_split_slug?: string | null;
        active_split_name?: string | null;
    };
    active_pass: {
        id: number;
        booking_number: string;
        package_name: string;
        package_type?: string;
        status: string;
        start_date: string;
        expire_date: string;
        days_remaining: number;
        total_amount?: number | null;
        paid_amount?: number | null;
        balance_due?: number | null;
        payment_status?: string;
        is_frozen?: boolean;
        freeze_info?: {
            id: number;
            start_date: string;
            end_date: string;
            reason?: string;
        } | null;
    } | null;
    payments?: Array<{
        id: number;
        booking_id: number;
        receipt_no: string;
        amount: number;
        payment_method: string;
        payment_date: string | null;
        note?: string | null;
    }>;
    assigned_trainer: {
        id: number;
        name: string;
        email?: string | null;
        phone?: string | null;
        assigned_at?: string | null;
    } | null;
    attendance_summary: {
        total_check_ins: number;
        check_ins_last_30_days: number;
        currently_on_floor?: boolean;
        last_check_in?: string | null;
        recent_logs?: Array<{
            id: number;
            check_in_time: string | null;
            check_out_time: string | null;
            duration_minutes: number | null;
            method: string;
            status: string;
        }>;
    };
    fitness_summary: {
        total_workouts: number;
        baseline_weight_kg: number;
        latest_weight_kg: number;
        latest_body_fat?: number | null;
        recent_workouts?: Array<{
            id: number;
            title: string;
            workout_date: string | null;
            duration_minutes: number | null;
            calories_burned: number | null;
            status: string;
        }>;
        recent_measurements?: Array<{
            id: number;
            recorded_date: string | null;
            weight_kg: number | null;
            body_fat_pct: number | null;
            chest_cm: number | null;
            waist_cm: number | null;
            arms_cm: number | null;
        }>;
    };
}

interface MemberProfileInspectorProps {
    member: MemberRecord;
    currencySymbol?: string;
    trainers?: Array<{ id: number; name: string }>;
    onBack: () => void;
    onEarlyRenew: (member: MemberRecord) => void;
    onFreeze: (member: MemberRecord) => void;
    onUnfreeze: (bookingId: number) => void;
    onEdit: (member: MemberRecord) => void;
    onDeactivate: (memberId: number, memberName: string) => void;
    onRequestRefund?: (bookingId: number, memberName: string, maxAmount: number) => void;
    onApprove?: (member: MemberRecord) => void;
    onReject?: (memberId: number) => void;
    onAssignTrainer?: (memberId: number, trainerId: number | null) => void;
    isUnfreezing?: boolean;
    isDeactivating?: boolean;
    isProcessingStatus?: boolean;
}

export function MemberProfileInspector({
    member,
    currencySymbol = '₹',
    trainers = [],
    onBack,
    onEarlyRenew,
    onFreeze,
    onUnfreeze,
    onEdit,
    onDeactivate,
    onRequestRefund,
    onApprove,
    onReject,
    onAssignTrainer,
    isUnfreezing = false,
    isDeactivating = false,
    isProcessingStatus = false,
}: MemberProfileInspectorProps) {
    const [details, setDetails] = useState<MemberDetailsApiResponse | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [activeSection, setActiveSection] = useState<'overview' | 'biometrics' | 'attendance' | 'payments'>('overview');
    const [selectedTrainerId, setSelectedTrainerId] = useState<string>(
        member.assignedTrainer ? String(member.assignedTrainer.id) : ''
    );

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError(null);
        setSelectedTrainerId(member.assignedTrainer ? String(member.assignedTrainer.id) : '');

        fetch(`/api/members/${member.id}`, {
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
        })
            .then(async (res) => {
                const json = await res.json();
                if (!res.ok || !json.success) {
                    throw new Error(json.message || 'Unable to load full member profile.');
                }
                if (active) {
                    setDetails(json.data);
                    if (json.data?.assigned_trainer?.id) {
                        setSelectedTrainerId(String(json.data.assigned_trainer.id));
                    }
                }
            })
            .catch((err) => {
                if (active) setLoadError(err.message || 'Failed to fetch full profile telemetry.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [member.id, member.assignedTrainer]);

    const profile = details?.profile;
    const memberInfo = details?.member;
    const activePass = details?.active_pass;
    const attendance = details?.attendance_summary;
    const fitness = details?.fitness_summary;
    const payments = details?.payments || [];

    const displayName = memberInfo?.name || member.name;
    const displayCode = profile?.member_code || member.code;
    const displayEmail = memberInfo?.email || member.email;
    const displayPhone = memberInfo?.phone || member.phone;
    const displayStatus = (activePass?.status || member.status) as MemberRecord['status'];
    const isPending = member.membershipStatus === 'pending' || memberInfo?.status === 'pending';

    const initials = displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();

    const handleTrainerChange = (newTrainerId: string) => {
        setSelectedTrainerId(newTrainerId);
        if (onAssignTrainer) {
            onAssignTrainer(member.id, newTrainerId ? Number(newTrainerId) : null);
        }
    };

    const tabs = [
        { id: 'overview', label: 'Overview & Pass', icon: UserCheck },
        { id: 'biometrics', label: 'Biometrics & Health', icon: HeartPulse },
        { id: 'attendance', label: 'Attendance & Workouts', icon: Clock },
        { id: 'payments', label: 'Payments & Ledger', icon: CreditCard },
    ] as const;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Top Navigation Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <SquircleButton variant="outline" size="sm" icon={ArrowLeft} onClick={onBack}>
                        Back to Member Directory
                    </SquircleButton>
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                        Dedicated Athlete Profile &amp; Telemetry
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <SquircleButton variant="outline" size="sm" icon={Sliders} onClick={() => onEdit(member)}>
                        Edit Profile
                    </SquircleButton>
                    {member.bookingId && (
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            icon={ReceiptIcon}
                            onClick={() => window.open(`/receipt/${member.bookingId}`, '_blank')}
                        >
                            Tax Receipt
                        </SquircleButton>
                    )}
                    {displayStatus === 'active' && (
                        <>
                            <SquircleButton variant="gold" size="sm" icon={Sparkles} onClick={() => onEarlyRenew(member)}>
                                Early Renew
                            </SquircleButton>
                            <SquircleButton variant="outline" size="sm" icon={Clock} onClick={() => onFreeze(member)}>
                                Freeze Hold
                            </SquircleButton>
                        </>
                    )}
                    {displayStatus === 'frozen' && member.bookingId && (
                        <SquircleButton
                            variant="gold"
                            size="sm"
                            icon={RefreshCw}
                            disabled={isUnfreezing}
                            onClick={() => onUnfreeze(member.bookingId!)}
                        >
                            {isUnfreezing ? 'Resuming...' : 'Resume Pass'}
                        </SquircleButton>
                    )}
                    {member.status !== 'inactive' && (
                        <SquircleButton
                            variant="danger"
                            size="sm"
                            icon={Trash2}
                            disabled={isDeactivating}
                            onClick={() => onDeactivate(member.id, displayName)}
                        >
                            {isDeactivating ? 'Deactivating...' : 'Deactivate'}
                        </SquircleButton>
                    )}
                </div>
            </div>

            {/* Hero Profile Identity Card */}
            <GlassCard radius="lg" className="p-6 border border-border/80 relative overflow-hidden">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex items-start sm:items-center gap-4">
                        <div className="h-16 w-16 rounded-2xl bg-brand-red/15 border border-brand-red/30 text-brand-red flex items-center justify-center font-mono text-xl font-black shrink-0">
                            {initials}
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground font-mono">
                                    {displayName}
                                </h2>
                                <span className="px-2.5 py-0.5 rounded-[6px] bg-brand-gold/15 border border-brand-gold/30 text-brand-gold font-mono text-xs font-bold">
                                    {displayCode}
                                </span>
                                <StatusBadge status={displayStatus} />
                                {attendance?.currently_on_floor && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping" />
                                        On Floor Now
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Mail className="h-3.5 w-3.5 text-brand-gold" /> {displayEmail}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Phone className="h-3.5 w-3.5 text-brand-gold" /> {displayPhone || 'No phone'}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5 text-brand-gold" /> Joined {memberInfo?.joined_at || member.startDate}
                                </span>
                                {(profile?.city || profile?.state) && (
                                    <span className="flex items-center gap-1">
                                        <MapPin className="h-3.5 w-3.5 text-brand-gold" />
                                        {[profile.city, profile.state].filter(Boolean).join(', ')}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Digital Pass / Kiosk Token Pill */}
                    <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 shrink-0">
                        <div className="h-10 w-10 rounded-lg bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red">
                            <QrCode className="h-5 w-5" />
                        </div>
                        <div className="text-xs">
                            <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                                Kiosk Keypad &amp; QR Pass
                            </div>
                            <div className="font-mono font-bold text-foreground">
                                ID: {displayCode}
                            </div>
                            <div className="font-mono text-[10px] text-muted-foreground truncate max-w-[180px]">
                                {profile?.qr_token || 'Generating QR token...'}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Pending Application Approval Banner */}
                {isPending && onApprove && onReject && (
                    <div className="mt-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                            <div className="text-xs font-bold text-amber-500 flex items-center gap-1.5">
                                <Clock className="h-4 w-4" /> Pending Membership Approval
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {member.applicationNotes ? `Applicant Note: "${member.applicationNotes}"` : 'Approve this athlete to issue a pass and grant turnstile access.'}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <SquircleButton variant="gold" size="sm" icon={UserCheck} disabled={isProcessingStatus} onClick={() => onApprove(member)}>
                                Approve &amp; Assign Plan
                            </SquircleButton>
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                className="text-red-500 border-red-500/30"
                                icon={UserX}
                                disabled={isProcessingStatus}
                                onClick={() => onReject(member.id)}
                            >
                                Reject
                            </SquircleButton>
                        </div>
                    </div>
                )}
            </GlassCard>

            {/* KPI Summary Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiWidget
                    title="Total Visits / 30d"
                    value={`${attendance?.total_check_ins ?? 0} (${attendance?.check_ins_last_30_days ?? 0} in 30d)`}
                    icon={Clock}
                    accent="cyan"
                    description={attendance?.last_check_in ? `Last visit: ${new Date(attendance.last_check_in).toLocaleDateString()}` : 'No turnstile check-ins yet'}
                />
                <KpiWidget
                    title="Logged Workouts"
                    value={String(fitness?.total_workouts ?? 0)}
                    icon={Flame}
                    accent="gold"
                    description={profile?.active_split_name ? `Split: ${profile.active_split_name}` : 'No active split chosen'}
                />
                <KpiWidget
                    title="Current Stature"
                    value={`${profile?.weight || member.weight || '75 kg'} / ${profile?.height || member.height || '175 cm'}`}
                    icon={Scale}
                    accent="neutral"
                    description={fitness?.latest_body_fat ? `Body fat: ${fitness.latest_body_fat}%` : 'Height & Weight'}
                />
                <KpiWidget
                    title="Pass Days Left"
                    value={activePass ? `${activePass.days_remaining}d` : 'No Pass'}
                    icon={Calendar}
                    accent={activePass?.status === 'active' ? 'emerald' : 'red'}
                    description={activePass ? `${activePass.package_name} (Exp ${activePass.expire_date})` : 'Assign a plan'}
                />
            </div>

            {loading && !details && (
                <div className="flex items-center justify-center gap-2 p-6 rounded-xl border border-border bg-card/50 text-xs text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-brand-gold" />
                    <span>Loading complete member telemetry &amp; profile ledger...</span>
                </div>
            )}

            {loadError && (
                <div className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-rose-400">
                    {loadError}
                </div>
            )}

            {/* Profile Detail Tabs */}
            <div className="flex items-center gap-2 border-b border-border overflow-x-auto pb-1">
                {tabs.map((t) => {
                    const Icon = t.icon;
                    const active = activeSection === t.id;
                    return (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveSection(t.id)}
                            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                    ? 'border-brand-red text-foreground'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{t.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Section 1: Overview & Pass */}
            {activeSection === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <GlassCard radius="lg" className="p-5 space-y-4">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                            <CheckCircle2 className="h-4 w-4 text-brand-gold" />
                            <span>Membership Pass Telemetry</span>
                        </h3>

                        {activePass ? (
                            <div className="space-y-3 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Plan / Package</span>
                                    <span className="font-bold text-foreground">{activePass.package_name}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Booking Reference</span>
                                    <span className="font-mono text-foreground">{activePass.booking_number}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Validity Period</span>
                                    <span className="font-mono text-foreground">{activePass.start_date} → {activePass.expire_date}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Payment Status</span>
                                    <span className="uppercase font-mono font-bold text-emerald-500">
                                        {activePass.payment_status || 'recorded'}
                                    </span>
                                </div>
                                {activePass.total_amount !== null && activePass.total_amount !== undefined && (
                                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                                        <div className="p-2.5 rounded-lg bg-muted/40">
                                            <span className="text-[10px] text-muted-foreground block">Total</span>
                                            <span className="font-mono font-bold text-foreground">
                                                {currencySymbol}{activePass.total_amount.toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="p-2.5 rounded-lg bg-muted/40">
                                            <span className="text-[10px] text-muted-foreground block">Paid</span>
                                            <span className="font-mono font-bold text-emerald-500">
                                                {currencySymbol}{(activePass.paid_amount ?? 0).toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="p-2.5 rounded-lg bg-muted/40">
                                            <span className="text-[10px] text-muted-foreground block">Balance Due</span>
                                            <span className={`font-mono font-bold ${(activePass.balance_due ?? 0) > 0 ? 'text-rose-500' : 'text-foreground'}`}>
                                                {currencySymbol}{(activePass.balance_due ?? 0).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {activePass.status === 'frozen' && activePass.freeze_info && (
                                    <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 space-y-1">
                                        <div className="font-bold">Hold Period: {activePass.freeze_info.start_date} → {activePass.freeze_info.end_date}</div>
                                        <div>Reason: {activePass.freeze_info.reason || 'Medical / Travel'}</div>
                                    </div>
                                )}

                                {onRequestRefund && (
                                    <div className="pt-2">
                                        <SquircleButton
                                            variant="outline"
                                            size="sm"
                                            className="text-red-500 border-red-500/30"
                                            onClick={() => onRequestRefund(activePass.id, displayName, activePass.paid_amount ?? 1000)}
                                        >
                                            Request Refund / Review
                                        </SquircleButton>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-xs text-muted-foreground py-4">
                                No active membership pass assigned yet. Use Early Renew or Approve to assign a plan.
                            </div>
                        )}
                    </GlassCard>

                    <GlassCard radius="lg" className="p-5 space-y-4">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                            <Dumbbell className="h-4 w-4 text-brand-gold" />
                            <span>Dedicated Coach &amp; Personal Identity</span>
                        </h3>

                        <div className="space-y-3 text-xs">
                            <div className="p-3 rounded-lg bg-muted/40 border border-border space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground font-medium">Assigned Trainer</span>
                                    <span className="font-bold text-foreground">
                                        {details?.assigned_trainer?.name || member.assignedTrainer?.name || 'Unassigned'}
                                    </span>
                                </div>
                                {trainers.length > 0 && onAssignTrainer && (
                                    <div className="flex items-center gap-2 pt-2 border-t border-border">
                                        <label className="text-[11px] text-muted-foreground shrink-0">Reassign:</label>
                                        <select
                                            value={selectedTrainerId}
                                            onChange={(e) => handleTrainerChange(e.target.value)}
                                            className="w-full rounded-[6px] border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:border-brand-gold focus:outline-none"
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

                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 rounded-lg bg-card border border-border">
                                    <span className="text-[10px] text-muted-foreground block">Gender</span>
                                    <span className="font-semibold capitalize text-foreground">{profile?.gender || member.gender || 'Male'}</span>
                                </div>
                                <div className="p-3 rounded-lg bg-card border border-border">
                                    <span className="text-[10px] text-muted-foreground block">Date of Birth</span>
                                    <span className="font-semibold font-mono text-foreground">{profile?.date_of_birth || member.dateOfBirth || 'Not provided'}</span>
                                </div>
                                <div className="p-3 rounded-lg bg-card border border-border col-span-2">
                                    <span className="text-[10px] text-muted-foreground block">Address</span>
                                    <span className="font-semibold text-foreground">
                                        {[profile?.address, profile?.city, profile?.state].filter(Boolean).join(', ') || 'Not provided'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Section 2: Biometrics, Health Notes & Goals */}
            {activeSection === 'biometrics' && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <GlassCard radius="lg" className="p-5 space-y-4">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                                <Target className="h-4 w-4 text-brand-gold" />
                                <span>Goals &amp; Physical Targets</span>
                            </h3>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="p-3 rounded-lg bg-muted/40 border border-border col-span-2">
                                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Fitness Goals</span>
                                    <span className="font-semibold text-foreground mt-0.5 block">
                                        {profile?.fitness_goals || member.fitnessGoals || 'General athletic fitness'}
                                    </span>
                                </div>
                                <div className="p-3 rounded-lg bg-card border border-border">
                                    <span className="text-[10px] text-muted-foreground block">Height</span>
                                    <span className="font-mono font-bold text-foreground">{profile?.height || member.height || '175 cm'}</span>
                                </div>
                                <div className="p-3 rounded-lg bg-card border border-border">
                                    <span className="text-[10px] text-muted-foreground block">Weight</span>
                                    <span className="font-mono font-bold text-foreground">{profile?.weight || member.weight || '75 kg'}</span>
                                </div>
                                <div className="p-3 rounded-lg bg-card border border-border">
                                    <span className="text-[10px] text-muted-foreground block">Target Weight</span>
                                    <span className="font-mono font-bold text-foreground">
                                        {profile?.target_weight ? `${profile.target_weight} kg` : 'Not set'}
                                    </span>
                                </div>
                                <div className="p-3 rounded-lg bg-card border border-border">
                                    <span className="text-[10px] text-muted-foreground block">Activity Level</span>
                                    <span className="font-semibold text-foreground">{profile?.activity_level || 'Not set'}</span>
                                </div>
                            </div>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-5 space-y-4">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                                <ShieldAlert className="h-4 w-4 text-rose-500" />
                                <span>Medical Notes &amp; Emergency Contact</span>
                            </h3>
                            <div className="space-y-3 text-xs">
                                <div className="p-3 rounded-lg bg-muted/40 border border-border">
                                    <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">Medical &amp; Injury Notes</span>
                                    <p className="text-foreground leading-relaxed">
                                        {profile?.medical_conditions || member.medicalNotes || 'None reported.'}
                                    </p>
                                </div>
                                <div className="p-3 rounded-lg bg-muted/40 border border-border space-y-1">
                                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Emergency Contact</span>
                                    <div className="font-bold text-foreground">
                                        {profile?.emergency_contact_name || member.emergencyContact?.name || 'Not provided'}
                                    </div>
                                    <div className="font-mono text-muted-foreground">
                                        {profile?.emergency_contact_phone || member.emergencyContact?.phone || '—'}
                                    </div>
                                </div>
                            </div>
                        </GlassCard>
                    </div>

                    <GlassCard radius="lg" className="p-5 space-y-3">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Activity className="h-4 w-4 text-brand-gold" />
                            <span>Recent Body Measurements Ledger</span>
                        </h3>
                        {(fitness?.recent_measurements?.length ?? 0) === 0 ? (
                            <p className="text-xs text-muted-foreground py-2">No biometric measurements logged yet for this member.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-border text-[10px] uppercase text-muted-foreground">
                                        <tr>
                                            <th className="py-2 pr-4">Date</th>
                                            <th className="py-2 pr-4">Weight (kg)</th>
                                            <th className="py-2 pr-4">Body Fat (%)</th>
                                            <th className="py-2 pr-4">Chest (cm)</th>
                                            <th className="py-2 pr-4">Waist (cm)</th>
                                            <th className="py-2">Arms (cm)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/60 font-mono">
                                        {fitness!.recent_measurements!.map((m) => (
                                            <tr key={m.id}>
                                                <td className="py-2 pr-4 text-foreground">{m.recorded_date}</td>
                                                <td className="py-2 pr-4">{m.weight_kg ?? '—'}</td>
                                                <td className="py-2 pr-4">{m.body_fat_pct ?? '—'}</td>
                                                <td className="py-2 pr-4">{m.chest_cm ?? '—'}</td>
                                                <td className="py-2 pr-4">{m.waist_cm ?? '—'}</td>
                                                <td className="py-2">{m.arms_cm ?? '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </GlassCard>
                </div>
            )}

            {/* Section 3: Attendance & Workouts */}
            {activeSection === 'attendance' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <GlassCard radius="lg" className="p-5 space-y-3">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                            <Clock className="h-4 w-4 text-cyan-400" />
                            <span>Recent Turnstile Check-Ins</span>
                        </h3>
                        {(attendance?.recent_logs?.length ?? 0) === 0 ? (
                            <p className="text-xs text-muted-foreground py-2">No attendance records logged yet.</p>
                        ) : (
                            <div className="space-y-2 text-xs">
                                {attendance!.recent_logs!.map((log) => (
                                    <div key={log.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border border-border">
                                        <div>
                                            <div className="font-mono font-semibold text-foreground">{log.check_in_time}</div>
                                            <div className="text-[10px] text-muted-foreground capitalize">
                                                Via {log.method.replace('_', ' ')}
                                                {log.check_out_time ? ` • Out ${log.check_out_time} (${log.duration_minutes}m)` : ''}
                                            </div>
                                        </div>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                            log.status === 'active_on_floor'
                                                ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
                                                : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                        }`}>
                                            {log.status === 'active_on_floor' ? 'On Floor' : 'Completed'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </GlassCard>

                    <GlassCard radius="lg" className="p-5 space-y-3">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                            <Flame className="h-4 w-4 text-brand-gold" />
                            <span>Recent Training Sessions</span>
                        </h3>
                        {profile?.active_split_name && (
                            <div className="p-2.5 rounded-lg bg-brand-gold/10 border border-brand-gold/25 text-xs">
                                <span className="text-muted-foreground">Active Split Routine: </span>
                                <span className="font-bold text-brand-gold">{profile.active_split_name}</span>
                            </div>
                        )}
                        {(fitness?.recent_workouts?.length ?? 0) === 0 ? (
                            <p className="text-xs text-muted-foreground py-2">No workouts logged yet.</p>
                        ) : (
                            <div className="space-y-2 text-xs">
                                {fitness!.recent_workouts!.map((w) => (
                                    <div key={w.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border border-border">
                                        <div>
                                            <div className="font-semibold text-foreground">{w.title}</div>
                                            <div className="text-[10px] text-muted-foreground font-mono">
                                                {w.workout_date} {w.duration_minutes ? `• ${w.duration_minutes} min` : ''}
                                            </div>
                                        </div>
                                        {w.calories_burned ? (
                                            <span className="font-mono text-xs font-bold text-amber-500">{w.calories_burned} kcal</span>
                                        ) : null}
                                    </div>
                                ))}
                            </div>
                        )}
                    </GlassCard>
                </div>
            )}

            {/* Section 4: Payments & Receipts */}
            {activeSection === 'payments' && (
                <GlassCard radius="lg" className="p-5 space-y-3">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                        <CreditCard className="h-4 w-4 text-emerald-500" />
                        <span>Facility Payment Ledger</span>
                    </h3>
                    {payments.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-2">No recorded payments found for this member in this facility.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-border text-[10px] uppercase text-muted-foreground">
                                    <tr>
                                        <th className="py-2 pr-4">Receipt No</th>
                                        <th className="py-2 pr-4">Amount</th>
                                        <th className="py-2 pr-4">Method</th>
                                        <th className="py-2 pr-4">Date</th>
                                        <th className="py-2 pr-4">Note</th>
                                        <th className="py-2 text-right">Receipt</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {payments.map((p) => (
                                        <tr key={p.id}>
                                            <td className="py-2.5 pr-4 font-mono font-semibold text-foreground">{p.receipt_no}</td>
                                            <td className="py-2.5 pr-4 font-mono font-bold text-emerald-500">
                                                {currencySymbol}{p.amount.toLocaleString()}
                                            </td>
                                            <td className="py-2.5 pr-4">{p.payment_method}</td>
                                            <td className="py-2.5 pr-4 font-mono text-muted-foreground">{p.payment_date}</td>
                                            <td className="py-2.5 pr-4 text-muted-foreground">{p.note || '—'}</td>
                                            <td className="py-2.5 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => window.open(`/receipt/${p.booking_id}?payment_id=${p.id}`, '_blank')}
                                                    className="text-xs font-semibold text-brand-gold hover:underline cursor-pointer"
                                                >
                                                    View Receipt
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </GlassCard>
            )}
        </div>
    );
}
