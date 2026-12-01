import React, { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { CameraQrScannerModal } from '@/components/camera-qr-scanner-modal';
import {
    Sparkles,
    Dumbbell,
    Flame,
    QrCode,
    Camera,
    Timer,
    CheckCircle2,
    Calendar,
    Activity,
    CreditCard,
    ArrowRight,
    Copy,
    Check,
    CheckSquare,
    Square,
    AlertCircle,
    Building2,
    Shield,
    Clock,
    Scale,
    Zap,
    Heart,
} from 'lucide-react';
import type { LiveDatabase } from '@/types/dashboard';

interface MemberOverviewProps {
    liveDatabase: LiveDatabase;
    auth: any;
    onNavigateTab?: (tab: string) => void;
    onOpenAddMeasurement?: () => void;
}

export function MemberOverview({
    liveDatabase,
    auth,
    onNavigateTab,
    onOpenAddMeasurement,
}: MemberOverviewProps) {
    const user = auth?.user;
    const gym = liveDatabase?.gym;
    const pass = liveDatabase?.memberPass || null;
    const activeWorkout = liveDatabase?.dayWorkout || null;
    const attendanceSummary = liveDatabase?.memberAttendanceSummary || null;
    const lostAndFound = liveDatabase?.lostAndFound || [];

    const presets = liveDatabase?.presetSplits || [
        { slug: 'ppl', title: 'Push / Pull / Legs' },
        { slug: 'upper_lower', title: 'Upper / Lower' },
        { slug: 'arnold', title: 'Arnold Split' },
        { slug: 'full_body', title: 'Full Body' },
    ];

    // Interactive states
    const [cameraScannerOpen, setCameraScannerOpen] = useState(false);
    const [copiedToken, setCopiedToken] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);

    // Workout routine states
    const [completedSets, setCompletedSets] = useState<Record<number, boolean>>({});
    const [setInputs, setSetInputs] = useState<Record<number, { weight: string; reps: string }>>({});
    const [selectedPreset, setSelectedPreset] = useState<string>('ppl');
    const [isResting, setIsResting] = useState(false);
    const [restSecondsLeft, setRestSecondsLeft] = useState<number | null>(null);
    const [sessionVolume, setSessionVolume] = useState<number>(liveDatabase?.todayVolume ?? 0);

    // Habits & Tasks states
    const initialTasks = liveDatabase?.memberTasks && liveDatabase.memberTasks.length > 0
        ? liveDatabase.memberTasks
        : [
            { id: 1, title: 'Hit 3.0 Liters Hydration Goal', is_completed: true },
            { id: 2, title: "Complete Today's Scheduled Training Split", is_completed: false },
            { id: 3, title: 'Post-Workout Protein & Nutrient Timing', is_completed: false },
            { id: 4, title: '10-Minute Mobility & Hip Flexor Stretch', is_completed: false },
            { id: 5, title: '8 Hours Restorative Sleep Target', is_completed: false },
        ];
    const [memberTasksState, setMemberTasksState] = useState<any[]>(initialTasks);
    const activeStreak = liveDatabase?.memberStreak?.current ?? 4;

    // Nutrition & Metabolic Engine telemetry
    const nutrition = liveDatabase?.memberNutrition || {
        weightKg: 80,
        heightCm: 180,
        bodyFat: 15.0,
        bmr: 1780,
        tdee: 2480,
        macros: {
            calories: 2680,
            proteinGrams: 170,
            fatGrams: 75,
            carbGrams: 330,
            proteinPct: 25,
            fatPct: 25,
            carbPct: 50,
        },
        bmi: 24.7,
        bmiCategory: 'Athletic Normal',
    };

    // Rest countdown timer
    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        if (isResting && restSecondsLeft !== null && restSecondsLeft > 0) {
            interval = setInterval(() => {
                setRestSecondsLeft((prev) => {
                    if (prev === null || prev <= 1) {
                        setIsResting(false);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isResting, restSecondsLeft]);

    const handleLogSet = (exerciseId: number, targetWeight: number, reps: number, restSeconds: number = 60) => {
        const isAlreadyDone = !!completedSets[exerciseId];
        const nextState = !isAlreadyDone;

        setCompletedSets((prev) => ({ ...prev, [exerciseId]: nextState }));

        const addedVol = targetWeight * reps;
        setSessionVolume((prev) => (nextState ? prev + addedVol : Math.max(0, prev - addedVol)));

        if (nextState) {
            setIsResting(true);
            setRestSecondsLeft(restSeconds);

            router.post(
                '/api/workouts/log-set',
                {
                    workout_exercise_id: exerciseId,
                    weight_kg: targetWeight,
                    reps: reps,
                    rest_seconds: restSeconds,
                },
                { preserveScroll: true, preserveState: true }
            );
        }
    };

    const handleSwitchPreset = (presetSlug: string) => {
        setSelectedPreset(presetSlug);
        router.get(
            window.location.pathname,
            { preset: presetSlug },
            {
                preserveState: true,
                preserveScroll: true,
                only: ['liveDatabase'],
            }
        );
    };

    const handleToggleTask = (taskId: number, currentStatus: boolean) => {
        const nextStatus = !currentStatus;
        setMemberTasksState((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, is_completed: nextStatus } : t))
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
            }
        );
    };

    // Derived metric values
    const memberCode = pass?.memberCode || `FF-${String(user?.id || 1).padStart(5, '0')}`;
    const qrToken = pass?.qrToken || `QR-PASS-${user?.id || 1}`;
    const daysRemaining = pass?.daysRemaining !== undefined ? pass.daysRemaining : 30;
    const planName = pass?.planName || 'Active Fitness Pass';
    const passStatus = pass?.status || 'active';

    // Split target info
    const splitTitle = activeWorkout?.workout?.name || 'Push Day Conditioning';
    const muscleGroup = activeWorkout?.workout?.targetMuscle || 'Chest, Shoulders & Triceps';

    // Last check-in info
    const lastCheckInTime = attendanceSummary?.lastCheckIn?.time
        ? `${attendanceSummary.lastCheckIn.time} (${attendanceSummary.lastCheckIn.date})`
        : liveDatabase?.attendanceLogs?.[0]?.checkInTime
        ? `Today at ${liveDatabase.attendanceLogs[0].checkInTime}`
        : 'No visits recorded yet';

    // Monthly visits count
    const monthlyVisits = attendanceSummary?.visitsThisMonth !== undefined
        ? attendanceSummary.visitsThisMonth
        : liveDatabase?.attendanceLogs?.length || 0;

    const handleCopyToken = () => {
        navigator.clipboard.writeText(qrToken);
        setCopiedToken(true);
        setTimeout(() => setCopiedToken(false), 2000);
    };

    const handleCopyCode = () => {
        navigator.clipboard.writeText(memberCode);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
    };

    // Tasks calculation
    const completedTasksCount = memberTasksState.filter((t: any) => t.is_completed).length;
    const totalTasksCount = memberTasksState.length;
    const taskCompletionPct = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

    // Recent 4 Lost & Found posts
    const recentLostFound = lostAndFound.slice(0, 4);

    return (
        <div className="space-y-7 animate-in fade-in duration-300">
            {/* 1. Welcome Screen Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-[16px] bg-gradient-to-r from-card via-card/90 to-background border border-border shadow-xs">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-brand-red/10 text-brand-red border border-brand-red/20">
                            FitForge Athlete Home
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-brand-red" />
                            {gym?.name || 'FitForge Club'}
                        </span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                        Welcome back, {user?.name?.split(' ')[0] || 'Athlete'}! 👋
                    </h1>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                        Here is your athletic briefing for today. Review your workout target, scan in at the desk, and log your progress.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                    <div className="px-3.5 py-2 rounded-[10px] bg-card border border-border text-left">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                            Today's Date
                        </span>
                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5 mt-0.5">
                            <Calendar className="w-3.5 h-3.5 text-brand-red" />
                            {new Date().toLocaleDateString('en-US', {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                            })}
                        </span>
                    </div>
                </div>
            </div>

            {/* 2. Important Metric Cards (4 Cards Grid) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Card 1: Today's Exercise / Split Target */}
                <GlassCard radius="lg" className="p-5 flex flex-col justify-between space-y-3 relative overflow-hidden group">
                    <div className="flex items-start justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Today's Split Target
                        </span>
                        <div className="w-8 h-8 rounded-[8px] bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red group-hover:scale-105 transition-transform">
                            <Dumbbell className="w-4 h-4" />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-base font-extrabold text-foreground line-clamp-1">
                            {splitTitle}
                        </h3>
                        <p className="text-xs font-semibold text-brand-red mt-0.5 line-clamp-1">
                            {muscleGroup}
                        </p>
                    </div>
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Scheduled Routine</span>
                        <span className="font-semibold text-foreground">
                            {activeWorkout?.exercises?.length || 5} movements
                        </span>
                    </div>
                </GlassCard>

                {/* Card 2: Pass Validity / Days Left */}
                <GlassCard radius="lg" className="p-5 flex flex-col justify-between space-y-3 relative overflow-hidden group">
                    <div className="flex items-start justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Pass Validity
                        </span>
                        <div className="w-8 h-8 rounded-[8px] bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform">
                            <CreditCard className="w-4 h-4" />
                        </div>
                    </div>
                    <div>
                        <div className="flex items-baseline gap-2">
                            <h3 className="text-2xl font-black text-foreground">
                                {daysRemaining}
                            </h3>
                            <span className="text-xs font-bold text-muted-foreground">Days Left</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                            {pass?.expiryDate ? `Expires ${pass.expiryDate}` : planName}
                        </p>
                    </div>
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                        <span className="text-[11px] text-muted-foreground truncate max-w-[120px]">{planName}</span>
                        <StatusBadge status={passStatus} size="sm" />
                    </div>
                </GlassCard>

                {/* Card 3: Last Check-In */}
                <GlassCard radius="lg" className="p-5 flex flex-col justify-between space-y-3 relative overflow-hidden group">
                    <div className="flex items-start justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Last Check-In
                        </span>
                        <div className="w-8 h-8 rounded-[8px] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                            <CheckCircle2 className="w-4 h-4" />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-base font-extrabold text-foreground line-clamp-1">
                            {lastCheckInTime}
                        </h3>
                        <p className="text-xs text-emerald-400 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {attendanceSummary?.lastCheckIn?.human || 'Floor verified'}
                        </p>
                    </div>
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Reception Turnstile</span>
                        <span className="font-semibold text-emerald-400">Recorded</span>
                    </div>
                </GlassCard>

                {/* Card 4: Visits This Month */}
                <GlassCard radius="lg" className="p-5 flex flex-col justify-between space-y-3 relative overflow-hidden group">
                    <div className="flex items-start justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Visits This Month
                        </span>
                        <div className="w-8 h-8 rounded-[8px] bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 group-hover:scale-105 transition-transform">
                            <Flame className="w-4 h-4" />
                        </div>
                    </div>
                    <div>
                        <div className="flex items-baseline gap-2">
                            <h3 className="text-2xl font-black text-foreground">
                                {monthlyVisits}
                            </h3>
                            <span className="text-xs font-bold text-muted-foreground">Check-ins</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {monthlyVisits >= 12 ? '🔥 High consistency athlete' : 'Consistent habit builder'}
                        </p>
                    </div>
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Monthly Target</span>
                        <span className="font-semibold text-amber-500">16+ Goal</span>
                    </div>
                </GlassCard>
            </div>

            {/* 3. Member Digital Pass & Entry QR Camera Scanner */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                {/* 3A: Member Pass QR Code Display (6 cols) */}
                <div className="md:col-span-6">
                    <div className="h-full p-6 rounded-[16px] bg-card border border-border shadow-xs flex flex-col sm:flex-row items-center gap-6 justify-between">
                        {/* QR Code Frame */}
                        <div className="flex flex-col items-center justify-center shrink-0">
                            <div className="w-36 h-36 bg-white p-3 rounded-[12px] shadow-md flex items-center justify-center relative group">
                                <QrCode className="w-full h-full text-black stroke-[1.5]" />
                                <div className="absolute inset-0 bg-black/80 rounded-[12px] opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity text-white text-[11px] font-bold p-2 text-center">
                                    <span>Member Pass</span>
                                    <span className="text-brand-red text-[10px] mt-1">Tap To Copy</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleCopyToken}
                                className="mt-2.5 text-[11px] font-mono font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
                                title="Click to copy QR Token"
                            >
                                <span>{copiedToken ? 'Token Copied!' : qrToken.substring(0, 14) + '...'}</span>
                                {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                        </div>

                        {/* Member Pass Details */}
                        <div className="space-y-3 text-center sm:text-left flex-1">
                            <div>
                                <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground block">
                                    Digital Pass Token
                                </span>
                                <h3 className="text-lg font-black text-foreground mt-0.5">
                                    Digital Member Pass
                                </h3>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Present this scannable token to the gym reception scanner or turnstile reader for instant floor access.
                                </p>
                            </div>

                            <div className="p-3 rounded-[10px] bg-muted/50 border border-border space-y-1">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                    Member Identifier
                                </span>
                                <div className="flex items-center justify-center sm:justify-start gap-2">
                                    <span className="font-mono text-xs font-bold text-brand-red">{memberCode}</span>
                                    <button
                                        type="button"
                                        onClick={handleCopyCode}
                                        className="text-muted-foreground hover:text-foreground transition-colors"
                                        title="Copy member code"
                                    >
                                        {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center justify-center sm:justify-start gap-2 pt-1">
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Active for Turnstile Scan
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3B: Connect to Camera & Scan QR Action (6 cols) */}
                <div className="md:col-span-6">
                    <div className="h-full p-6 rounded-[16px] bg-gradient-to-br from-brand-red/10 via-card to-card border border-brand-red/25 shadow-xs flex flex-col justify-between space-y-4">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="w-10 h-10 rounded-[10px] bg-brand-red flex items-center justify-center text-white shadow-md shadow-brand-red/30">
                                    <Camera className="w-5 h-5" />
                                </div>
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-brand-red text-white">
                                    Live Scanner
                                </span>
                            </div>

                            <div>
                                <h3 className="text-lg font-black text-foreground tracking-tight">
                                    Scan Facility QR Code
                                </h3>
                                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                                    Standing at the facility entry point or equipment station? Launch your device's camera to scan the facility code and check in instantly.
                                </p>
                            </div>

                            <div className="pt-2 flex items-center gap-3 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1.5 font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Instant verification
                                </span>
                                <span className="flex items-center gap-1.5 font-medium">
                                    <Shield className="w-3.5 h-3.5 text-brand-red" /> Secure camera feed
                                </span>
                            </div>
                        </div>

                        {/* Scanner Launch Button */}
                        <div>
                            <SquircleButton
                                variant="primary"
                                size="lg"
                                icon={Camera}
                                onClick={() => setCameraScannerOpen(true)}
                                className="w-full font-bold shadow-lg shadow-brand-red/25 justify-center py-3"
                            >
                                Connect Camera & Scan QR
                            </SquircleButton>
                        </div>
                    </div>
                </div>
            </div>

            {/* 4. Today's Routine Section (Bottom of QR Section) */}
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-[8px] bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red">
                            <Dumbbell className="w-4 h-4" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black tracking-tight text-foreground">
                                Today's Scheduled Routine
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Complete your planned sets, log weights lifted, and track rest timers in real time.
                            </p>
                        </div>
                    </div>

                    {/* Split preset selector pills */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {presets.map((p) => {
                            const isCurrent = selectedPreset === p.slug;
                            return (
                                <button
                                    key={p.slug}
                                    type="button"
                                    onClick={() => handleSwitchPreset(p.slug)}
                                    className={`px-2.5 py-1 rounded-[6px] text-xs font-semibold transition-all ${
                                        isCurrent
                                            ? 'bg-brand-red text-white shadow-xs'
                                            : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    {p.title.split(' ')[0]}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Rest Timer Banner */}
                {isResting && restSecondsLeft !== null && (
                    <div className="p-3.5 rounded-[12px] bg-brand-red/10 border border-brand-red/30 flex items-center justify-between animate-pulse">
                        <div className="flex items-center gap-2.5">
                            <Timer className="w-5 h-5 text-brand-red animate-spin" />
                            <div>
                                <span className="text-xs font-bold text-foreground">Rest Interval Active</span>
                                <p className="text-[11px] text-muted-foreground">Catch your breath before next working set</p>
                            </div>
                        </div>
                        <div className="font-mono text-xl font-black text-brand-red">
                            0:{String(restSecondsLeft).padStart(2, '0')}
                        </div>
                    </div>
                )}

                {/* Exercises Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {activeWorkout?.exercises && activeWorkout.exercises.length > 0 ? (
                        activeWorkout.exercises.map((ex: any, idx: number) => {
                            const isDone = !!completedSets[ex.id];
                            const currentInput = setInputs[ex.id] || {
                                weight: String(ex.targetWeightKg || 60),
                                reps: String(ex.reps || 10),
                            };

                            return (
                                <GlassCard
                                    key={ex.id || idx}
                                    radius="lg"
                                    className={`p-5 flex flex-col justify-between space-y-4 transition-all ${
                                        isDone ? 'border-emerald-500/30 bg-emerald-500/5' : 'hover:border-border'
                                    }`}
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <span className="text-[10px] uppercase font-bold text-brand-red tracking-wider">
                                                    Movement {idx + 1} • {ex.muscleGroup || 'Synergy'}
                                                </span>
                                                <h4 className="text-sm font-black text-foreground mt-0.5">
                                                    {ex.name}
                                                </h4>
                                            </div>
                                            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-[6px] bg-muted text-foreground shrink-0">
                                                {ex.sets || 3} × {ex.reps || 10}
                                            </span>
                                        </div>

                                        <p className="text-xs text-muted-foreground line-clamp-2">
                                            {ex.formCue || 'Maintain upright posture, tight core, and controlled eccentric descent.'}
                                        </p>
                                    </div>

                                    {/* Set completion controls */}
                                    <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <span className="font-mono font-bold text-foreground">{currentInput.weight}</span> kg
                                            </div>
                                            <span className="text-muted-foreground">•</span>
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <span className="font-mono font-bold text-foreground">{currentInput.reps}</span> reps
                                            </div>
                                        </div>

                                        <SquircleButton
                                            variant={isDone ? 'outline' : 'primary'}
                                            size="sm"
                                            icon={isDone ? CheckCircle2 : Check}
                                            onClick={() =>
                                                handleLogSet(
                                                    ex.id,
                                                    parseFloat(currentInput.weight) || 60,
                                                    parseInt(currentInput.reps) || 10,
                                                    ex.restSeconds || 60
                                                )
                                            }
                                            className={isDone ? 'border-emerald-500/40 text-emerald-400' : ''}
                                        >
                                            {isDone ? 'Set Logged' : 'Complete Set'}
                                        </SquircleButton>
                                    </div>
                                </GlassCard>
                            );
                        })
                    ) : (
                        <div className="col-span-full p-8 text-center rounded-[12px] bg-card border border-border text-muted-foreground text-xs space-y-2">
                            <p className="font-semibold text-foreground">Scheduled Recovery Day</p>
                            <p>No high-intensity exercises assigned for today in this split. Enjoy restorative rest or light mobility.</p>
                        </div>
                    )}
                </div>

                {/* Session volume summary pill */}
                {sessionVolume > 0 && (
                    <div className="flex items-center justify-between p-3.5 rounded-[12px] bg-card border border-border text-xs">
                        <span className="text-muted-foreground">Cumulative Volume Lifted Today:</span>
                        <span className="font-mono font-black text-brand-red text-sm">
                            {sessionVolume.toLocaleString()} kg
                        </span>
                    </div>
                )}
            </div>

            {/* 5. RESTORED IMPORTANT CARDS: Daily Habits & Metabolic Nutrition Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* 5A: Daily Athletic Discipline & Habits (6 cols) */}
                <GlassCard radius="lg" className="lg:col-span-6 p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-[8px] bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                                    <Flame className="h-4 w-4" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-foreground">
                                        Daily Athletic Discipline & Habits
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        Consistent hydration, split execution, and restorative recovery.
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-brand-red/10 border border-brand-red/25 text-brand-red font-mono text-xs font-bold">
                                <Flame className="h-3.5 w-3.5 text-brand-red" />
                                <span>{activeStreak} Days Streak</span>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-muted-foreground">Completion Progress</span>
                                <span className="font-mono font-bold text-foreground">
                                    {completedTasksCount} of {totalTasksCount} ({taskCompletionPct}%)
                                </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-brand-red to-emerald-500 transition-all duration-300"
                                    style={{ width: `${taskCompletionPct}%` }}
                                />
                            </div>
                        </div>

                        {/* Interactive Tasks Checklist */}
                        <div className="space-y-2 mt-2">
                            {memberTasksState.map((task: any) => (
                                <button
                                    key={task.id}
                                    type="button"
                                    onClick={() => handleToggleTask(task.id, task.is_completed)}
                                    className={`w-full p-3 rounded-[8px] border transition-all flex items-center justify-between text-left cursor-pointer ${
                                        task.is_completed
                                            ? 'bg-emerald-500/10 border-emerald-500/25 text-foreground'
                                            : 'bg-card border-border hover:border-brand-red/30 text-muted-foreground'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div
                                            className={`h-5 w-5 rounded-[4px] flex items-center justify-center text-xs font-bold transition-colors ${
                                                task.is_completed
                                                    ? 'bg-emerald-500 text-slate-950 shadow-xs'
                                                    : 'border border-border text-transparent'
                                            }`}
                                        >
                                            ✓
                                        </div>
                                        <span
                                            className={`text-xs font-medium transition-colors ${
                                                task.is_completed ? 'line-through text-muted-foreground' : 'text-foreground'
                                            }`}
                                        >
                                            {task.title}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-mono font-bold uppercase text-muted-foreground">
                                        {task.is_completed ? 'Completed' : 'Pending'}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                </GlassCard>

                {/* 5B: Nutrition Hub & Mifflin-St Jeor Metabolic Engine (6 cols) */}
                <GlassCard radius="lg" className="lg:col-span-6 p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-[8px] bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                                    <Scale className="h-4 w-4" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-foreground">
                                        Mifflin–St Jeor Metabolic Engine
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        Calibrated to weight ({nutrition.weightKg} kg) and height ({nutrition.heightCm} cm).
                                    </p>
                                </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-[6px] bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 font-mono text-xs font-bold">
                                BMI: {nutrition.bmi} ({nutrition.bmiCategory})
                            </span>
                        </div>

                        {/* Three Telemetry Boxes: BMR, TDEE, Target kcal */}
                        <div className="grid grid-cols-3 gap-3">
                            <div className="p-3 rounded-[8px] bg-muted/40 border border-border text-center space-y-0.5">
                                <div className="text-[11px] text-muted-foreground font-semibold">Basal (BMR)</div>
                                <div className="text-base sm:text-lg font-black font-mono text-foreground">{nutrition.bmr}</div>
                                <div className="text-[9px] text-muted-foreground font-mono">base kcal</div>
                            </div>

                            <div className="p-3 rounded-[8px] bg-muted/40 border border-border text-center space-y-0.5">
                                <div className="text-[11px] text-muted-foreground font-semibold">Maintenance</div>
                                <div className="text-base sm:text-lg font-black font-mono text-cyan-400">{nutrition.tdee}</div>
                                <div className="text-[9px] text-muted-foreground font-mono">TDEE kcal</div>
                            </div>

                            <div className="p-3 rounded-[8px] bg-brand-red/10 border border-brand-red/25 text-center space-y-0.5">
                                <div className="text-[11px] text-brand-red font-semibold">Target Goal</div>
                                <div className="text-base sm:text-lg font-black font-mono text-brand-red">
                                    {nutrition.macros?.calories || nutrition.tdee}
                                </div>
                                <div className="text-[9px] text-brand-red/80 font-mono">target kcal</div>
                            </div>
                        </div>

                        {/* Macronutrient Stacked Progress Bar */}
                        <div className="space-y-2.5 pt-1">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-foreground">Macronutrient Target Distribution</span>
                                <span className="text-muted-foreground font-mono font-bold">
                                    {nutrition.macros?.calories || nutrition.tdee} kcal total
                                </span>
                            </div>

                            <div className="h-3 w-full rounded-full bg-muted overflow-hidden flex">
                                <div
                                    style={{ width: `${nutrition.macros?.proteinPct || 25}%` }}
                                    className="bg-brand-red h-full transition-all"
                                    title="Protein"
                                />
                                <div
                                    style={{ width: `${nutrition.macros?.carbPct || 50}%` }}
                                    className="bg-cyan-500 h-full transition-all"
                                    title="Carbohydrates"
                                />
                                <div
                                    style={{ width: `${nutrition.macros?.fatPct || 25}%` }}
                                    className="bg-emerald-500 h-full transition-all"
                                    title="Fats"
                                />
                            </div>

                            {/* Macro Breakdown Pills */}
                            <div className="flex flex-wrap items-center justify-between text-[11px] text-muted-foreground pt-1 gap-2">
                                <span className="flex items-center gap-1.5 font-medium">
                                    <span className="h-2 w-2 rounded-full bg-brand-red shrink-0" />
                                    Protein: <strong className="text-foreground">{nutrition.macros?.proteinGrams || 165}g</strong> ({nutrition.macros?.proteinPct || 25}%)
                                </span>
                                <span className="flex items-center gap-1.5 font-medium">
                                    <span className="h-2 w-2 rounded-full bg-cyan-500 shrink-0" />
                                    Carbs: <strong className="text-foreground">{nutrition.macros?.carbGrams || 330}g</strong> ({nutrition.macros?.carbPct || 50}%)
                                </span>
                                <span className="flex items-center gap-1.5 font-medium">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                                    Fats: <strong className="text-foreground">{nutrition.macros?.fatGrams || 75}g</strong> ({nutrition.macros?.fatPct || 25}%)
                                </span>
                            </div>
                        </div>

                        {/* Quick action to open measurement recorder */}
                        {onOpenAddMeasurement && (
                            <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">Recorded new scale weight?</span>
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    icon={Scale}
                                    onClick={onOpenAddMeasurement}
                                >
                                    Log Measurement
                                </SquircleButton>
                            </div>
                        )}
                    </div>
                </GlassCard>
            </div>

            {/* 6. Quick Look to Lost and Found Recent Posts */}
            <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-[8px] bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                            <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black tracking-tight text-foreground">
                                Lost & Found — Recent Facility Posts
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Misplaced workout gear, bottles, or accessories? Check recently turned-in items.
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
                            View All Items
                        </SquircleButton>
                    )}
                </div>

                {/* Recent Lost & Found Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {recentLostFound && recentLostFound.length > 0 ? (
                        recentLostFound.map((item) => (
                            <GlassCard
                                key={item.id}
                                radius="lg"
                                className="p-4 flex flex-col justify-between space-y-3 hover:border-border transition-all"
                            >
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase bg-muted text-muted-foreground">
                                            {item.category || 'Gear'}
                                        </span>
                                        <StatusBadge status={item.status === 'claimed' ? 'approved' : 'pending'} size="sm" />
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground line-clamp-1 mt-1">
                                        {item.itemName}
                                    </h4>
                                    {item.description && (
                                        <p className="text-xs text-muted-foreground line-clamp-2">
                                            {item.description}
                                        </p>
                                    )}
                                </div>

                                <div className="pt-2 border-t border-border/60 text-[11px] text-muted-foreground flex items-center justify-between">
                                    <span className="truncate max-w-[120px]">
                                        📍 {item.locationFound || 'Main Floor'}
                                    </span>
                                    <span className="font-mono text-[10px]">
                                        {item.foundDate}
                                    </span>
                                </div>
                            </GlassCard>
                        ))
                    ) : (
                        <div className="col-span-full p-6 text-center rounded-[12px] bg-card border border-border text-xs text-muted-foreground space-y-1">
                            <p className="font-semibold text-foreground">No Unclaimed Items</p>
                            <p>No missing belongings have been reported in the facility lost & found this week.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Interactive Camera QR Scanner Modal */}
            <CameraQrScannerModal
                isOpen={cameraScannerOpen}
                onClose={() => setCameraScannerOpen(false)}
                memberCode={memberCode}
                qrToken={qrToken}
            />
        </div>
    );
}
