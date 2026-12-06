import React, { useEffect, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { CameraQrScannerModal } from '@/components/camera-qr-scanner-modal';
import {
    Activity,
    ArrowRight,
    Building2,
    Calendar,
    Camera,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    Dumbbell,
    Flame,
    Play,
    QrCode,
    Scale,
    Settings2,
    Sparkles,
    Trophy,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LiveDatabase } from '@/types/dashboard';

interface MemberOverviewProps {
    liveDatabase: LiveDatabase;
    auth: any;
    onNavigateTab?: (tab: string) => void;
    onOpenAddMeasurement?: () => void;
    onOpenQrScanner?: () => void;
}

function getTimeBasedGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning,';
    if (hour < 17) return 'Good afternoon,';
    return 'Good evening,';
}

function buildCurrentWeekDays(checkInDates: string[]): Array<{
    dateStr: string;
    dayShort: string;
    dayNum: number;
    isToday: boolean;
    checkedIn: boolean;
}> {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    // Monday-anchored 7-day week
    const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);

    const checkInSet = new Set(checkInDates);
    const shortLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return {
            dateStr,
            dayShort: shortLabels[i],
            dayNum: d.getDate(),
            isToday: dateStr === todayStr,
            checkedIn: checkInSet.has(dateStr),
        };
    });
}

export function MemberOverview({
    liveDatabase,
    auth,
    onNavigateTab,
    onOpenAddMeasurement,
    onOpenQrScanner,
}: MemberOverviewProps) {
    const user = auth?.user;
    const gym = liveDatabase?.gym;
    const pass = liveDatabase?.memberPass || null;
    const profile = liveDatabase?.memberProfile || null;
    const activeWorkout = liveDatabase?.dayWorkout || null;
    const attendanceSummary = liveDatabase?.memberAttendanceSummary || null;
    const lostAndFound = liveDatabase?.lostAndFound || [];
    const weekCheckInDates = liveDatabase?.weekCheckInDates || [];

    const [cameraScannerOpen, setCameraScannerOpen] = useState(false);
    const [copiedToken, setCopiedToken] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);

    const [memberTasksState, setMemberTasksState] = useState<any[]>(
        liveDatabase?.memberTasks || [],
    );

    useEffect(() => {
        if (liveDatabase?.memberTasks) {
            setMemberTasksState(liveDatabase.memberTasks);
        }
    }, [liveDatabase?.memberTasks]);

    const activeStreak = liveDatabase?.memberStreak?.current ?? 0;
    const longestStreak = liveDatabase?.memberStreak?.longest ?? activeStreak;

    const nutrition = liveDatabase?.memberNutrition || {
        weightKg: 75,
        heightCm: 175,
        bodyFat: 15.0,
        bmr: 1740,
        tdee: 2450,
        macros: {
            calories: 2450,
            proteinGrams: 165,
            fatGrams: 68,
            carbGrams: 294,
            proteinPct: 27,
            fatPct: 25,
            carbPct: 48,
        },
        bmi: 24.5,
        bmiCategory: 'Normal / Athletic',
    };

    const handleToggleTask = (taskId: number, currentStatus: boolean) => {
        const nextStatus = !currentStatus;
        setMemberTasksState((prev) =>
            prev.map((t) =>
                t.id === taskId ? { ...t, is_completed: nextStatus } : t,
            ),
        );

        router.post(
            '/api/tasks/toggle',
            {
                task_id: taskId,
                is_completed: nextStatus,
            },
            {
                preserveScroll: true,
                preserveState: true,
            },
        );
    };

    const firstName =
        user?.name?.split(' ').filter(Boolean)[0] ||
        profile?.first_name ||
        'Athlete';
    const timeGreeting = getTimeBasedGreeting();
    const weekDays = useMemo(
        () => buildCurrentWeekDays(weekCheckInDates),
        [weekCheckInDates],
    );

    const avatarSrc = user?.avatar_url || profile?.avatar || null;
    const initials = (user?.name || firstName)
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n: string) => n[0]?.toUpperCase())
        .join('');

    const memberCode =
        pass?.memberCode ||
        profile?.member_code ||
        `FF-${String(user?.id || 1).padStart(5, '0')}`;
    const qrToken =
        pass?.qrToken ||
        profile?.qr_checkin_token ||
        `QR-PASS-${user?.id || 1}`;
    const daysRemaining =
        pass?.daysRemaining !== undefined ? pass.daysRemaining : 30;
    const planName = pass?.planName || 'Active Fitness Pass';
    const passStatus = pass?.status || 'active';

    const splitTitle = activeWorkout?.isRestDay
        ? 'Active Recovery Day'
        : activeWorkout?.workout?.name || 'Push Day Conditioning';
    const muscleGroup = activeWorkout?.isRestDay
        ? 'Mobility, Stretching & Cardio'
        : activeWorkout?.workout?.targetMuscle || 'Chest, Shoulders & Triceps';
    const movementCount = activeWorkout?.exercises?.length || 0;

    const lastCheckInTime = attendanceSummary?.lastCheckIn?.time
        ? `${attendanceSummary.lastCheckIn.time} • ${attendanceSummary.lastCheckIn.date}`
        : liveDatabase?.attendanceLogs?.[0]?.checkInTime
          ? `Today at ${liveDatabase.attendanceLogs[0].checkInTime}`
          : 'No visits yet';

    const monthlyVisits =
        attendanceSummary?.visitsThisMonth !== undefined
            ? attendanceSummary.visitsThisMonth
            : liveDatabase?.attendanceLogs?.length || 0;

    const handleCopyToken = () => {
        void navigator.clipboard.writeText(qrToken);
        setCopiedToken(true);
        setTimeout(() => setCopiedToken(false), 2000);
    };

    const handleCopyCode = () => {
        void navigator.clipboard.writeText(memberCode);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
    };

    const completedTasksCount = memberTasksState.filter(
        (t: any) => t.is_completed,
    ).length;
    const totalTasksCount = memberTasksState.length;
    const taskCompletionPct =
        totalTasksCount > 0
            ? Math.round((completedTasksCount / totalTasksCount) * 100)
            : 0;

    const recentLostFound = lostAndFound.slice(0, 4);

    return (
        <div className="animate-in space-y-6 duration-300 fade-in">
            {/* =================================================================
             * 1. HERO STACKED TYPOGRAPHY GREETING (No enclosing box, reference-inspired)
             * ================================================================= */}
            <div className="flex items-start justify-between gap-4 pt-1">
                <div>
                    <h1 className="text-4xl leading-[0.98] font-black tracking-tight text-foreground sm:text-5xl">
                        <span className="block text-foreground/85">
                            {timeGreeting}
                        </span>
                        <span className="mt-1 block text-foreground">
                            {firstName}
                        </span>
                    </h1>
                </div>

                <button
                    type="button"
                    onClick={() => onNavigateTab?.('profile')}
                    title="View Profile Settings"
                    className="group flex shrink-0 cursor-pointer items-center gap-2.5 rounded-full border border-border/70 bg-card/60 p-1.5 pr-3.5 transition-all hover:border-brand-red/40"
                >
                    {avatarSrc ? (
                        <img
                            src={avatarSrc}
                            alt={firstName}
                            className="h-10 w-10 rounded-full object-cover ring-2 ring-brand-red/30"
                        />
                    ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-red text-sm font-black text-white shadow-sm">
                            {initials}
                        </div>
                    )}
                    <div className="hidden text-left sm:block">
                        <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                            {gym?.name || 'FitForge Club'}
                        </span>
                        <span className="block font-mono text-xs font-bold text-foreground">
                            {memberCode}
                        </span>
                    </div>
                </button>
            </div>

            {/* =================================================================
             * 2. WEEKLY 7-DAY DATE STRIP (7 Compact Boxes for Mon-Sun)
             * ================================================================= */}
            <div className="grid grid-cols-7 gap-2">
                {weekDays.map((day) => (
                    <div
                        key={day.dateStr}
                        className={cn(
                            'flex flex-col items-center justify-center rounded-2xl border py-2.5 text-center transition-all',
                            day.isToday
                                ? 'border-brand-red bg-brand-red text-white shadow-md shadow-brand-red/25'
                                : 'border-border/80 bg-card/65 text-foreground',
                        )}
                    >
                        <span
                            className={cn(
                                'text-[10px] font-bold tracking-wider uppercase',
                                day.isToday
                                    ? 'text-white/85'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {day.dayShort}
                        </span>
                        <span className="mt-0.5 font-mono text-base font-black sm:text-lg">
                            {day.dayNum}
                        </span>
                        <span
                            className={cn(
                                'mt-1 h-1.5 w-1.5 rounded-full',
                                day.checkedIn
                                    ? day.isToday
                                        ? 'bg-white'
                                        : 'bg-emerald-500'
                                    : day.isToday
                                      ? 'bg-white/40'
                                      : 'bg-transparent',
                            )}
                        />
                    </div>
                ))}
            </div>

            {/* =================================================================
             * 3. TODAY'S SPLIT + START WORKOUT BUTTON & STREAK CARD
             * ================================================================= */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Today's Split Hero Card (8 cols) */}
                <div className="relative overflow-hidden rounded-[22px] border border-brand-red/25 bg-gradient-to-br from-brand-red/[0.12] via-card to-card p-6 shadow-sm lg:col-span-8">
                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-red/25 bg-brand-red/10 px-3 py-1 text-[10px] font-extrabold tracking-widest text-brand-red uppercase">
                                <Dumbbell className="h-3 w-3" />
                                <span>Today&apos;s Split</span>
                            </div>
                            <h2 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                                {splitTitle}
                            </h2>
                            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-muted-foreground">
                                <span className="text-foreground/90">
                                    {muscleGroup}
                                </span>
                                <span aria-hidden="true">•</span>
                                <span className="font-mono">
                                    {movementCount > 0
                                        ? `${movementCount} movements scheduled`
                                        : 'Recovery & hydration focus'}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => onNavigateTab?.('fitness')}
                            className="liquid-red-button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-sm font-black shadow-lg shadow-brand-red/30 transition-transform active:scale-95"
                        >
                            <Play className="h-4 w-4 fill-current" />
                            <span>Start Workout Tracking</span>
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Streak Card (4 cols) */}
                <div className="relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-br from-[#1b1c22] via-[#14151a] to-[#0c0d11] p-6 text-white shadow-xl lg:col-span-4">
                    <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-amber-500/20 blur-2xl" />
                    <div className="relative flex items-center justify-between">
                        <span className="text-[11px] font-bold tracking-widest text-white/60 uppercase">
                            Training Streak
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                            <Flame className="h-5 w-5" />
                        </span>
                    </div>
                    <div className="relative mt-3 flex items-baseline gap-2">
                        <span className="font-mono text-4xl font-black tracking-tight text-white">
                            {activeStreak}
                        </span>
                        <span className="text-sm font-bold text-amber-400">
                            Days Streak
                        </span>
                    </div>
                    <div className="relative mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-white/65">
                        <span className="flex items-center gap-1.5">
                            <Trophy className="h-3.5 w-3.5 text-amber-400" />
                            Best: {longestStreak} days
                        </span>
                        <span className="font-mono font-semibold text-emerald-400">
                            {monthlyVisits} visits / mo
                        </span>
                    </div>
                </div>
            </div>

            {/* =================================================================
             * 4. REDESIGNED DARK GRADIENT DIGITAL PASS (With Validity, Check-In,
             *    Visits This Month + Integrated Camera Scan Button)
             * ================================================================= */}
            <div className="relative overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-br from-[#1b1c22] via-[#14151a] to-[#0c0d11] p-6 text-white shadow-xl">
                <div className="pointer-events-none absolute top-0 right-0 h-72 w-72 rounded-full bg-brand-red/15 blur-3xl" />
                <div className="pointer-events-none absolute bottom-0 left-0 h-52 w-52 rounded-full bg-amber-500/10 blur-2xl" />

                {/* Pass Header */}
                <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-red text-base font-black text-white shadow-md shadow-brand-red/30">
                            FF
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-extrabold tracking-tight text-white">
                                    {gym?.name || 'FitForge Athletic Club'}
                                </h3>
                                <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white/80 uppercase">
                                    Digital Pass
                                </span>
                            </div>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/60">
                                <Building2 className="h-3.5 w-3.5 text-brand-red" />
                                Official Scannable Member Token
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <StatusBadge status={passStatus} size="sm" />
                        <button
                            type="button"
                            onClick={() =>
                                onOpenQrScanner
                                    ? onOpenQrScanner()
                                    : setCameraScannerOpen(true)
                            }
                            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-red px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-brand-red/30 transition-transform hover:brightness-110 active:scale-95"
                        >
                            <Camera className="h-3.5 w-3.5" />
                            <span>Scan Facility QR</span>
                        </button>
                    </div>
                </div>

                {/* Pass Body */}
                <div className="relative grid grid-cols-1 items-center gap-6 pt-5 lg:grid-cols-12">
                    {/* Left: Pass Quick-Look Stats + Member Code */}
                    <div className="space-y-4 lg:col-span-8">
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                <span className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-white/55 uppercase">
                                    <CreditCard className="h-3 w-3 text-cyan-400" />
                                    Pass Validity
                                </span>
                                <p className="mt-1 font-mono text-base font-black text-white">
                                    {daysRemaining} days
                                </p>
                                <p className="truncate text-[10px] text-white/60">
                                    {pass?.expiryDate
                                        ? `Exp ${pass.expiryDate}`
                                        : planName}
                                </p>
                            </div>

                            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                <span className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-white/55 uppercase">
                                    <Clock className="h-3 w-3 text-emerald-400" />
                                    Last Check-In
                                </span>
                                <p className="mt-1 truncate text-xs font-extrabold text-white">
                                    {lastCheckInTime}
                                </p>
                                <p className="truncate text-[10px] text-emerald-400">
                                    {attendanceSummary?.lastCheckIn?.human ||
                                        'Turnstile ready'}
                                </p>
                            </div>

                            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                <span className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-white/55 uppercase">
                                    <Activity className="h-3 w-3 text-amber-400" />
                                    Visits This Month
                                </span>
                                <p className="mt-1 font-mono text-base font-black text-white">
                                    {monthlyVisits}
                                </p>
                                <p className="truncate text-[10px] text-white/60">
                                    Goal: 16+ visits
                                </p>
                            </div>

                            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                <span className="block text-[10px] font-bold tracking-wider text-white/55 uppercase">
                                    Member ID
                                </span>
                                <button
                                    type="button"
                                    onClick={handleCopyCode}
                                    className="mt-1 flex cursor-pointer items-center gap-1.5 font-mono text-sm font-black text-brand-red hover:underline"
                                    title="Copy member code"
                                >
                                    <span>{memberCode}</span>
                                    {copiedCode ? (
                                        <Check className="h-3 w-3 text-emerald-400" />
                                    ) : (
                                        <Copy className="h-3 w-3 text-white/50" />
                                    )}
                                </button>
                                <p className="truncate text-[10px] text-white/60">
                                    {planName}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/65">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Ready for reception kiosk &amp; turnstile scan
                            </span>
                            <button
                                type="button"
                                onClick={() => onNavigateTab?.('profile')}
                                className="cursor-pointer text-[11px] font-bold text-white/80 underline-offset-4 hover:text-white hover:underline"
                            >
                                View Full Pass Details &rarr;
                            </button>
                        </div>
                    </div>

                    {/* Right: QR Code Token Preview */}
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center lg:col-span-4">
                        <div className="group relative flex h-28 w-28 items-center justify-center rounded-xl bg-white p-2 shadow-lg">
                            <QrCode className="h-full w-full stroke-[1.5] text-black" />
                            <button
                                type="button"
                                onClick={handleCopyToken}
                                className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center rounded-xl bg-black/80 p-1 text-[10px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100"
                            >
                                <span>Turnstile Token</span>
                                <span className="text-[9px] text-brand-red">
                                    Tap to Copy
                                </span>
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={handleCopyToken}
                            className="mt-2.5 flex cursor-pointer items-center gap-1.5 font-mono text-[10px] text-white/75 hover:text-white"
                            title="Copy QR token"
                        >
                            <span>
                                {copiedToken
                                    ? 'Token Copied!'
                                    : `${qrToken.substring(0, 14)}...`}
                            </span>
                            {copiedToken ? (
                                <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                                <Copy className="h-3 w-3 text-white/45" />
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* =================================================================
             * 5. METABOLIC ENGINE CARD (Directly below Streak & Pass sections)
             * ================================================================= */}
            <GlassCard radius="lg" className="space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-400">
                            <Scale className="h-4 w-4" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-foreground">
                                Mifflin–St Jeor Metabolic Engine
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Calibrated to {nutrition.weightKg} kg •{' '}
                                {nutrition.heightCm} cm
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <span className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs font-bold text-cyan-400">
                            BMI: {nutrition.bmi} ({nutrition.bmiCategory})
                        </span>
                        {onOpenAddMeasurement && (
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                icon={Scale}
                                onClick={onOpenAddMeasurement}
                            >
                                Log Measurement
                            </SquircleButton>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
                    <div className="grid grid-cols-3 gap-3 md:col-span-5">
                        <div className="space-y-0.5 rounded-xl border border-border bg-muted/40 p-3 text-center">
                            <div className="text-[11px] font-semibold text-muted-foreground">
                                Basal (BMR)
                            </div>
                            <div className="font-mono text-lg font-black text-foreground">
                                {nutrition.bmr}
                            </div>
                            <div className="font-mono text-[9px] text-muted-foreground">
                                base kcal
                            </div>
                        </div>
                        <div className="space-y-0.5 rounded-xl border border-border bg-muted/40 p-3 text-center">
                            <div className="text-[11px] font-semibold text-muted-foreground">
                                Maintenance
                            </div>
                            <div className="font-mono text-lg font-black text-cyan-400">
                                {nutrition.tdee}
                            </div>
                            <div className="font-mono text-[9px] text-muted-foreground">
                                TDEE kcal
                            </div>
                        </div>
                        <div className="space-y-0.5 rounded-xl border border-brand-red/25 bg-brand-red/10 p-3 text-center">
                            <div className="text-[11px] font-semibold text-brand-red">
                                Target Goal
                            </div>
                            <div className="font-mono text-lg font-black text-brand-red">
                                {nutrition.macros?.calories || nutrition.tdee}
                            </div>
                            <div className="font-mono text-[9px] text-brand-red/80">
                                target kcal
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2.5 md:col-span-7">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground">
                                Daily Macronutrient Distribution
                            </span>
                            <span className="font-mono font-bold text-muted-foreground">
                                {nutrition.macros?.calories || nutrition.tdee}{' '}
                                kcal / day
                            </span>
                        </div>
                        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                style={{
                                    width: `${nutrition.macros?.proteinPct || 25}%`,
                                }}
                                className="h-full bg-brand-red transition-all"
                                title="Protein"
                            />
                            <div
                                style={{
                                    width: `${nutrition.macros?.carbPct || 50}%`,
                                }}
                                className="h-full bg-cyan-500 transition-all"
                                title="Carbohydrates"
                            />
                            <div
                                style={{
                                    width: `${nutrition.macros?.fatPct || 25}%`,
                                }}
                                className="h-full bg-emerald-500 transition-all"
                                title="Fats"
                            />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                            <span className="flex items-center gap-1.5 font-medium">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-brand-red" />
                                Protein:{' '}
                                <strong className="text-foreground">
                                    {nutrition.macros?.proteinGrams || 165}g
                                </strong>{' '}
                                ({nutrition.macros?.proteinPct || 25}%)
                            </span>
                            <span className="flex items-center gap-1.5 font-medium">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-500" />
                                Carbs:{' '}
                                <strong className="text-foreground">
                                    {nutrition.macros?.carbGrams || 300}g
                                </strong>{' '}
                                ({nutrition.macros?.carbPct || 50}%)
                            </span>
                            <span className="flex items-center gap-1.5 font-medium">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                                Fats:{' '}
                                <strong className="text-foreground">
                                    {nutrition.macros?.fatGrams || 75}g
                                </strong>{' '}
                                ({nutrition.macros?.fatPct || 25}%)
                            </span>
                        </div>
                    </div>
                </div>
            </GlassCard>

            {/* =================================================================
             * 6. BOTTOM ATTACHED ROW: DAILY HABITS (DB-Backed) & LOST & FOUND
             * ================================================================= */}
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                {/* 6A: Daily Habits (6 cols) */}
                <GlassCard
                    radius="lg"
                    className="flex flex-col justify-between space-y-4 p-6 lg:col-span-6"
                >
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-500">
                                    <Calendar className="h-4 w-4" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-foreground">
                                        Daily Habits
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        {completedTasksCount} of{' '}
                                        {totalTasksCount} completed today (
                                        {taskCompletionPct}%)
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    onNavigateTab?.('profile?subtab=habits')
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-[11px] font-bold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red"
                            >
                                <Settings2 className="h-3.5 w-3.5" />
                                <span>Manage Habits</span>
                            </button>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full bg-gradient-to-r from-brand-red to-emerald-500 transition-all duration-300"
                                style={{ width: `${taskCompletionPct}%` }}
                            />
                        </div>

                        <div className="space-y-2">
                            {memberTasksState.length > 0 ? (
                                memberTasksState.map((task: any) => (
                                    <button
                                        key={task.id}
                                        type="button"
                                        onClick={() =>
                                            handleToggleTask(
                                                task.id,
                                                task.is_completed,
                                            )
                                        }
                                        className={cn(
                                            'flex w-full cursor-pointer items-center justify-between rounded-xl border p-3 text-left transition-all',
                                            task.is_completed
                                                ? 'border-emerald-500/25 bg-emerald-500/10 text-foreground'
                                                : 'border-border bg-card text-muted-foreground hover:border-brand-red/30',
                                        )}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div
                                                className={cn(
                                                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] text-xs font-bold transition-colors',
                                                    task.is_completed
                                                        ? 'bg-emerald-500 text-slate-950 shadow-xs'
                                                        : 'border border-border text-transparent',
                                                )}
                                            >
                                                ✓
                                            </div>
                                            <div>
                                                <span
                                                    className={cn(
                                                        'block text-xs font-semibold transition-colors',
                                                        task.is_completed
                                                            ? 'text-muted-foreground line-through'
                                                            : 'text-foreground',
                                                    )}
                                                >
                                                    {task.title}
                                                </span>
                                                {task.target_label && (
                                                    <span className="text-[10px] text-muted-foreground">
                                                        Target:{' '}
                                                        {task.target_label}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <span className="font-mono text-[10px] font-bold text-muted-foreground uppercase">
                                            {task.is_completed
                                                ? 'Done'
                                                : 'Pending'}
                                        </span>
                                    </button>
                                ))
                            ) : (
                                <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                                    No active daily habits. Click{' '}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onNavigateTab?.(
                                                'profile?subtab=habits',
                                            )
                                        }
                                        className="cursor-pointer font-bold text-brand-red underline"
                                    >
                                        Manage Habits
                                    </button>{' '}
                                    to add one.
                                </div>
                            )}
                        </div>
                    </div>
                </GlassCard>

                {/* 6B: Lost & Found Recent Posts (6 cols) */}
                <GlassCard
                    radius="lg"
                    className="flex flex-col justify-between space-y-4 p-6 lg:col-span-6"
                >
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-500">
                                    <Sparkles className="h-4 w-4" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-foreground">
                                        Lost &amp; Found
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        Recently turned-in bottles, keys &amp;
                                        gear.
                                    </p>
                                </div>
                            </div>

                            {onNavigateTab && (
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    icon={ArrowRight}
                                    onClick={() => onNavigateTab('lostfound')}
                                >
                                    View All
                                </SquircleButton>
                            )}
                        </div>

                        {recentLostFound && recentLostFound.length > 0 ? (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {recentLostFound.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex flex-col justify-between space-y-2 rounded-xl border border-border bg-muted/25 p-3.5 transition-colors hover:border-border/80"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground uppercase">
                                                    {item.category || 'Gear'}
                                                </span>
                                                <StatusBadge
                                                    status={
                                                        item.status ===
                                                        'claimed'
                                                            ? 'approved'
                                                            : 'pending'
                                                    }
                                                    size="sm"
                                                />
                                            </div>
                                            <h4 className="line-clamp-1 pt-0.5 text-xs font-extrabold text-foreground">
                                                {item.itemName}
                                            </h4>
                                            {item.description && (
                                                <p className="line-clamp-2 text-[11px] text-muted-foreground">
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[10px] text-muted-foreground">
                                            <span className="max-w-[110px] truncate">
                                                {item.locationFound ||
                                                    'Main Floor'}
                                            </span>
                                            <span className="font-mono">
                                                {item.foundDate}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-xl border border-border bg-muted/20 p-8 text-center text-xs text-muted-foreground">
                                <p className="font-semibold text-foreground">
                                    No Unclaimed Items
                                </p>
                                <p className="mt-1">
                                    No missing belongings have been reported in
                                    lost &amp; found recently.
                                </p>
                            </div>
                        )}
                    </div>
                </GlassCard>
            </div>

            {/* Interactive Camera QR Scanner Modal (standalone fallback when mounted without MemberWorkspace) */}
            {!onOpenQrScanner && (
                <CameraQrScannerModal
                    isOpen={cameraScannerOpen}
                    onClose={() => setCameraScannerOpen(false)}
                    memberCode={memberCode}
                    qrToken={qrToken}
                    gymQrToken={(gym as any)?.qr_token}
                />
            )}
        </div>
    );
}
