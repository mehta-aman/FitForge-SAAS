import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Dumbbell,
    Sparkles,
    Calendar,
    Clock,
    Flame,
    ArrowRight,
    CheckCircle2,
    Sliders,
    CheckSquare,
    Square,
    Building2,
    Check,
    Eye,
    Shield,
    Activity,
    UserCheck,
} from 'lucide-react';
import { router } from '@inertiajs/react';
import type { LiveDatabase } from '@/types/dashboard';
import {
    loadSplitPresets,
    saveSplitPresets,
    loadActivePresetId,
    saveActivePresetId,
    getTodaySplitDay,
    getTodayDayIndex,
    SplitPreset,
} from '@/config/workout-split-presets';
import { cn } from '@/lib/utils';

interface MemberFitnessProps {
    liveDatabase: LiveDatabase;
    auth?: any;
    currentGym?: any;
    onNavigateTab?: (tab: string) => void;
    isAddMeasurementOpen?: boolean;
    onCloseAddMeasurement?: () => void;
    onOpenAddMeasurement?: () => void;
}

export function MemberFitness({
    liveDatabase,
    auth,
    currentGym,
    onNavigateTab,
}: MemberFitnessProps) {
    const gymName = currentGym?.name || liveDatabase?.gym?.name || 'FitForge Club';

    // Split Routine state loaded from shared preset configuration and database
    const [presets, setPresets] = useState<SplitPreset[]>(() => {
        if (liveDatabase?.workoutSplits && liveDatabase.workoutSplits.length > 0) {
            return liveDatabase.workoutSplits;
        }
        return loadSplitPresets();
    });
    const [activePresetId, setActivePresetId] = useState<string>(() => {
        return liveDatabase?.activeSplitSlug || loadActivePresetId();
    });
    const [completedSets, setCompletedSets] = useState<Record<number, boolean>>({});
    const [followToast, setFollowToast] = useState<string | null>(null);
    const [inspectedSplitId, setInspectedSplitId] = useState<string | null>(null);

    // Sync database splits if available
    useEffect(() => {
        if (liveDatabase?.workoutSplits && liveDatabase.workoutSplits.length > 0) {
            setPresets(liveDatabase.workoutSplits);
            saveSplitPresets(liveDatabase.workoutSplits);
        }
        if (liveDatabase?.activeSplitSlug) {
            setActivePresetId(liveDatabase.activeSplitSlug);
            saveActivePresetId(liveDatabase.activeSplitSlug);
        }
    }, [liveDatabase?.workoutSplits, liveDatabase?.activeSplitSlug]);

    // Listen for preset updates across tabs
    useEffect(() => {
        const handlePresetsUpdated = () => {
            setPresets(loadSplitPresets());
        };
        const handleActiveChanged = (e: any) => {
            setActivePresetId(e.detail || loadActivePresetId());
        };

        window.addEventListener('fitforge_presets_updated', handlePresetsUpdated);
        window.addEventListener('fitforge_active_preset_changed', handleActiveChanged);

        return () => {
            window.removeEventListener('fitforge_presets_updated', handlePresetsUpdated);
            window.removeEventListener('fitforge_active_preset_changed', handleActiveChanged);
        };
    }, []);

    // Active preset and today's workout resolution
    const activePreset = presets.find((p) => p.id === activePresetId || p.slug === activePresetId) || presets[0];
    const todayIndex = getTodayDayIndex();
    const { day: todaySplitDay } = getTodaySplitDay(activePreset);

    const toggleSetCompleted = (index: number) => {
        setCompletedSets((prev) => ({
            ...prev,
            [index]: !prev[index],
        }));
    };

    const handleFollowSplit = async (split: SplitPreset) => {
        saveActivePresetId(split.id);
        setActivePresetId(split.id);
        setFollowToast(`Now following "${split.name}"! Today's scheduled training has been updated.`);
        setTimeout(() => setFollowToast(null), 4000);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            await fetch('/api/member/active-split', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    split_slug: split.slug || split.id,
                    split_id: isNaN(Number(split.id)) ? null : Number(split.id),
                }),
            });
        } catch (err) {
            console.error('Failed to sync active split to database', err);
        }
    };

    const handleNavigateToRoutineEditor = () => {
        if (onNavigateTab) {
            onNavigateTab('profile?subtab=workout_routine');
        } else {
            router.visit('/workspace/member?tab=profile&subtab=workout_routine');
        }
    };

    // Split Presets filtered into Facility Official vs Standard Bundles
    const facilitySplits = presets.filter((p) => p.isFacilityPreset || p.id === 'fitforge_facility_power');
    const standardBundles = presets.filter((p) => !p.isFacilityPreset && p.id !== 'fitforge_facility_power');

    return (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="Today's Workout"
                subtitle="Your scheduled daily training routine, active split program, and prescribed exercise sets."
                eyebrow="TRAINING & WORKOUTS"
                icon={Dumbbell}
                badge={
                    <span className="px-2.5 py-0.5 rounded-[6px] text-xs font-bold uppercase tracking-wider bg-brand-red/10 text-brand-red border border-brand-red/20">
                        {todaySplitDay.dayName} • {todaySplitDay.isRest ? 'REST DAY' : 'ACTIVE SESSION'}
                    </span>
                }
                actions={
                    <SquircleButton
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Sliders}
                        onClick={handleNavigateToRoutineEditor}
                        className="font-semibold shadow-xs"
                    >
                        Routine Editor in Profile
                    </SquircleButton>
                }
            />

            {/* Feedback Confirmation Toast */}
            {followToast && (
                <div className="p-4 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <p className="text-xs sm:text-sm font-bold text-foreground">{followToast}</p>
                </div>
            )}

            {/* 1. TODAY'S SCHEDULED WORKOUT (FIRST) */}
            <div className="space-y-4">
                <GlassCard radius="lg" className="p-6 space-y-5">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wider bg-brand-red text-white">
                                    Today&apos;s Workout
                                </span>
                                <span className="text-xs text-muted-foreground font-mono">
                                    {todaySplitDay.dayName} • {activePreset.name}
                                </span>
                            </div>
                            <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                                {todaySplitDay.title}
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                🎯 Target: <strong className="text-foreground">{todaySplitDay.targetMuscles}</strong>
                            </p>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                            <span className="flex items-center gap-1 bg-muted/40 px-2.5 py-1 rounded-[6px]">
                                <Clock className="w-3.5 h-3.5 text-brand-red" />
                                <span>{todaySplitDay.duration}</span>
                            </span>
                            <span className="flex items-center gap-1 bg-muted/40 px-2.5 py-1 rounded-[6px]">
                                <Flame className="w-3.5 h-3.5 text-brand-red" />
                                <span>{todaySplitDay.intensity} Intensity</span>
                            </span>
                        </div>
                    </div>

                    {/* Technique Cues */}
                    {todaySplitDay.cues && (
                        <div className="p-3.5 rounded-[10px] bg-muted/40 border border-border/80 flex items-start gap-2.5">
                            <Sparkles className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                            <p className="text-xs text-foreground/90 leading-relaxed">
                                <strong className="text-brand-red font-semibold">Coach Cue:</strong> {todaySplitDay.cues}
                            </p>
                        </div>
                    )}

                    {/* Exercises List for Today with Set Checkbox */}
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground">
                                Prescribed Exercises ({todaySplitDay.exercises.length}):
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                                Check off sets as you complete them
                            </span>
                        </div>

                        {todaySplitDay.isRest ? (
                            <div className="p-8 text-center rounded-[12px] bg-muted/20 border border-dashed border-border text-xs text-muted-foreground space-y-2">
                                <p className="font-bold text-sm text-foreground">Rest &amp; Regeneration Day</p>
                                <p className="max-w-md mx-auto">
                                    No compound lifting scheduled for today. Prioritize nutrient-dense whole foods, hydration, and 8+ hours restorative sleep.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {todaySplitDay.exercises.map((exerciseStr, idx) => {
                                    const isDone = completedSets[idx] || false;
                                    return (
                                        <div
                                            key={idx}
                                            onClick={() => toggleSetCompleted(idx)}
                                            className={cn(
                                                'p-3.5 rounded-[10px] border transition-all cursor-pointer flex items-center justify-between gap-3',
                                                isDone
                                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                                    : 'bg-card border-border hover:border-border-strong text-foreground'
                                            )}
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <button
                                                    type="button"
                                                    className="shrink-0 text-muted-foreground hover:text-foreground"
                                                >
                                                    {isDone ? (
                                                        <CheckSquare className="w-5 h-5 text-emerald-400" />
                                                    ) : (
                                                        <Square className="w-5 h-5 text-muted-foreground" />
                                                    )}
                                                </button>
                                                <span className={cn('text-xs sm:text-sm font-semibold truncate', isDone && 'line-through text-muted-foreground')}>
                                                    {exerciseStr}
                                                </span>
                                            </div>

                                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted/60 text-muted-foreground shrink-0">
                                                Set #{idx + 1}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </GlassCard>
            </div>

            {/* 2. CURRENT ACTIVE SPLIT INFO (WITH JUMP BUTTON TO ROUTINE EDITOR) */}
            <div className="space-y-3">
                <GlassCard radius="lg" className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-brand-red" />
                                <span className="text-xs font-bold uppercase tracking-wider text-brand-red">
                                    Current Active Split Routine
                                </span>
                            </div>
                            <h3 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                                {activePreset.name}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {activePreset.frequency} • {activePreset.difficulty}
                            </p>
                        </div>

                        {/* Button Navigates to Routine Editor in Menu */}
                        <SquircleButton
                            type="button"
                            variant="primary"
                            size="md"
                            icon={Sliders}
                            onClick={handleNavigateToRoutineEditor}
                            className="font-semibold shrink-0 shadow-xs"
                        >
                            Open Routine Editor in Menu
                        </SquircleButton>
                    </div>

                    <p className="text-xs text-muted-foreground">
                        {activePreset.description}
                    </p>

                    {/* 7-Day Mini Schedule Strip */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground">7-Day Weekly Split Distribution:</span>
                            <button
                                type="button"
                                onClick={handleNavigateToRoutineEditor}
                                className="text-brand-red hover:underline text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                                <span>Customize Day Routines</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                            {activePreset.days.map((day, idx) => {
                                const isToday = todayIndex === idx;
                                return (
                                    <div
                                        key={idx}
                                        className={cn(
                                            'p-3 rounded-[10px] border text-left space-y-1 relative',
                                            isToday
                                                ? 'bg-card border-brand-red shadow-sm ring-1 ring-brand-red/50'
                                                : day.isRest
                                                ? 'bg-muted/30 border-border text-muted-foreground'
                                                : 'bg-card border-border text-foreground'
                                        )}
                                    >
                                        {isToday && (
                                            <span className="absolute -top-2 right-2 px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase bg-brand-red text-white">
                                                Today
                                            </span>
                                        )}
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-foreground">
                                                {day.dayName.substring(0, 3)}
                                            </span>
                                            <span
                                                className={cn(
                                                    'text-[8px] font-bold uppercase px-1.5 py-0.2 rounded-full',
                                                    day.isRest
                                                        ? 'bg-muted text-muted-foreground'
                                                        : 'bg-brand-red/10 text-brand-red'
                                                )}
                                            >
                                                {day.isRest ? 'Rest' : 'Train'}
                                            </span>
                                        </div>
                                        <p className="text-[10px] text-muted-foreground line-clamp-1">
                                            {day.title.split('—')[0] || day.title}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </GlassCard>
            </div>

            {/* 3. GYM OFFICIAL WORKOUT SPLITS (CREATED BY OWNER & COACHES) */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-brand-red" />
                            <span className="text-xs font-bold uppercase tracking-wider text-brand-red">
                                Facility Standardized Programming
                            </span>
                        </div>
                        <h3 className="text-lg font-black text-foreground">
                            {gymName} Official Workout Splits
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Calibrated training programs designed by your gym owner and head trainers. Choose any split to follow it daily.
                        </p>
                    </div>

                    <span className="hidden sm:inline-flex px-2.5 py-1 rounded-[6px] text-[10px] font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        {facilitySplits.length} Facility Splits
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {facilitySplits.map((split) => {
                        const isActive = activePresetId === split.id;
                        const isInspected = inspectedSplitId === split.id;

                        return (
                            <GlassCard
                                key={split.id}
                                className={cn(
                                    'p-5 flex flex-col justify-between space-y-4 transition-all hover:border-brand-red/40 group relative',
                                    isActive
                                        ? 'border-brand-red ring-1 ring-brand-red/40 bg-card'
                                        : 'bg-card/60 border-border'
                                )}
                            >
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                                <span className="px-2 py-0.5 rounded-[4px] text-[9px] font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                                                    <Building2 className="w-2.5 h-2.5" /> Gym Official
                                                </span>
                                                <span className="px-2 py-0.5 rounded-[4px] text-[9px] font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                                                    {split.difficulty}
                                                </span>
                                            </div>
                                            <h4 className="font-extrabold text-base text-foreground group-hover:text-brand-red transition-colors leading-snug">
                                                {split.name}
                                            </h4>
                                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                                {split.tagline}
                                            </p>
                                        </div>
                                    </div>

                                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 bg-muted/20 p-2.5 rounded-lg border border-border/40">
                                        {split.description}
                                    </p>

                                    {/* 7-Day Day-Wise Overview */}
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold uppercase">
                                            <span>Weekly Schedule ({split.frequency}):</span>
                                            <button
                                                type="button"
                                                onClick={() => setInspectedSplitId(isInspected ? null : split.id)}
                                                className="text-brand-red hover:underline cursor-pointer"
                                            >
                                                {isInspected ? 'Hide Details' : 'View Workouts'}
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-7 gap-1">
                                            {split.days.map((d, i) => (
                                                <div
                                                    key={i}
                                                    title={`${d.dayName}: ${d.title}`}
                                                    className={cn(
                                                        'py-1 rounded text-center text-[9px] font-bold truncate',
                                                        d.isRest
                                                            ? 'bg-muted/40 text-muted-foreground border border-border/50'
                                                            : 'bg-brand-red/15 text-brand-red border border-brand-red/25'
                                                    )}
                                                >
                                                    {d.dayName.substring(0, 3)}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Expanded Day Details Inspector */}
                                    {isInspected && (
                                        <div className="pt-2 border-t border-border/60 space-y-2 animate-in fade-in duration-200">
                                            <span className="text-[11px] font-bold text-foreground block">
                                                Day-by-Day Sets &amp; Exercises:
                                            </span>
                                            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                                {split.days.map((d, i) => (
                                                    <div key={i} className="p-2 rounded-lg bg-muted/30 text-[11px] space-y-1 border border-border/50">
                                                        <div className="flex items-center justify-between font-bold text-foreground">
                                                            <span>{d.dayName}: {d.title.split('—')[0]}</span>
                                                            <span className="text-[9px] text-muted-foreground uppercase">{d.duration}</span>
                                                        </div>
                                                        <ul className="list-disc list-inside text-muted-foreground text-[10px] space-y-0.5">
                                                            {d.exercises.slice(0, 3).map((ex, exI) => (
                                                                <li key={exI} className="truncate">{ex}</li>
                                                            ))}
                                                            {d.exercises.length > 3 && (
                                                                <li className="text-brand-red">+{d.exercises.length - 3} more sets</li>
                                                            )}
                                                        </ul>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Follow Routine Button */}
                                <div className="pt-3 border-t border-border flex items-center justify-between">
                                    <span className="text-[10px] text-muted-foreground">
                                        {split.createdByName ? `By ${split.createdByName}` : `Curated for ${gymName}`}
                                    </span>

                                    {isActive ? (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                            <Check className="w-3.5 h-3.5" /> Following Now
                                        </span>
                                    ) : (
                                        <SquircleButton
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            icon={UserCheck}
                                            onClick={() => handleFollowSplit(split)}
                                            className="font-semibold shadow-xs"
                                        >
                                            Follow This Routine
                                        </SquircleButton>
                                    )}
                                </div>
                            </GlassCard>
                        );
                    })}
                </div>
            </div>

            {/* 4. STANDARD CALIBRATED SPLIT BUNDLES */}
            <div className="space-y-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Standard Athletic Bundles
                        </span>
                        <h3 className="text-base font-bold text-foreground">
                            Classic Bodybuilding &amp; Strength Presets
                        </h3>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {standardBundles.map((split) => {
                        const isActive = activePresetId === split.id;
                        return (
                            <GlassCard
                                key={split.id}
                                className={cn(
                                    'p-4 flex flex-col justify-between space-y-3 hover:border-brand-red/40 transition-all',
                                    isActive ? 'border-brand-red ring-1 ring-brand-red/40 bg-card' : 'bg-card/40 border-border'
                                )}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-brand-red/10 text-brand-red">
                                            {split.difficulty}
                                        </span>
                                        <span className="text-[10px] font-mono text-muted-foreground">
                                            {split.frequency}
                                        </span>
                                    </div>
                                    <h4 className="font-bold text-sm text-foreground">{split.name}</h4>
                                    <p className="text-xs text-muted-foreground line-clamp-2">{split.description}</p>
                                </div>

                                <div className="pt-2 border-t border-border flex items-center justify-end">
                                    {isActive ? (
                                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                                            <Check className="w-3.5 h-3.5" /> Active Routine
                                        </span>
                                    ) : (
                                        <SquircleButton
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleFollowSplit(split)}
                                        >
                                            Switch to Split
                                        </SquircleButton>
                                    )}
                                </div>
                            </GlassCard>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
