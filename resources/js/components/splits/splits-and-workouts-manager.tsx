import React, { useState, useEffect, useMemo } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Dumbbell,
    Plus,
    Calendar,
    Clock,
    Flame,
    CheckCircle2,
    Sliders,
    Sparkles,
    Trash2,
    Edit3,
    Copy,
    Eye,
    Shield,
    Activity,
    Info,
    RotateCcw,
    X,
    Building2,
    UserCheck,
    Check,
} from 'lucide-react';
import {
    SplitPreset,
    SplitDay,
    loadSplitPresets,
    saveSplitPresets,
    saveFacilityPreset,
    deleteSplitPreset,
    resetSplitPresetsToDefault,
    getTodayDayIndex,
} from '@/config/workout-split-presets';
import { cn } from '@/lib/utils';
import type { LiveDatabase } from '@/types/dashboard';

interface SplitsAndWorkoutsManagerProps {
    role?: 'owner' | 'trainer' | 'manager';
    liveDatabase?: LiveDatabase;
    currentGym?: any;
    auth?: any;
    openCreateTrigger?: boolean;
    onCloseCreate?: () => void;
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function SplitsAndWorkoutsManager({
    role = 'owner',
    liveDatabase,
    currentGym,
    auth,
    openCreateTrigger = false,
    onCloseCreate,
}: SplitsAndWorkoutsManagerProps) {
    const gymName = currentGym?.name || liveDatabase?.gym?.name || 'FitForge Club';
    const authorName = auth?.user?.name || (role === 'owner' ? 'Gym Owner' : 'Coach');

    // State
    const [presets, setPresets] = useState<SplitPreset[]>(() => {
        if (liveDatabase?.workoutSplits && liveDatabase.workoutSplits.length > 0) {
            return liveDatabase.workoutSplits;
        }
        return loadSplitPresets();
    });
    const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
        if (liveDatabase?.workoutSplits && liveDatabase.workoutSplits.length > 0) {
            return liveDatabase.workoutSplits[0]?.id || 'fitforge_facility_power';
        }
        const loaded = loadSplitPresets();
        return loaded[0]?.id || 'fitforge_facility_power';
    });
    const [activeDayIndex, setActiveDayIndex] = useState<number>(() => getTodayDayIndex());
    const [filterCategory, setFilterCategory] = useState<'all' | 'facility' | 'bundles'>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

    // Modal Editor State
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingPreset, setEditingPreset] = useState<SplitPreset | null>(null);

    // Synchronize presets when liveDatabase or events update
    useEffect(() => {
        if (liveDatabase?.workoutSplits && liveDatabase.workoutSplits.length > 0) {
            setPresets(liveDatabase.workoutSplits);
            saveSplitPresets(liveDatabase.workoutSplits);
        }
    }, [liveDatabase?.workoutSplits]);

    useEffect(() => {
        const handlePresetsUpdated = (e: any) => {
            const updated = e.detail || loadSplitPresets();
            setPresets(updated);
        };
        window.addEventListener('fitforge_presets_updated', handlePresetsUpdated);
        return () => window.removeEventListener('fitforge_presets_updated', handlePresetsUpdated);
    }, []);

    // Respond to external create triggers
    useEffect(() => {
        if (openCreateTrigger) {
            handleOpenCreateModal();
            if (onCloseCreate) onCloseCreate();
        }
    }, [openCreateTrigger]);

    // Toast helper
    const showToast = (msg: string) => {
        setFeedbackToast(msg);
        setTimeout(() => setFeedbackToast(null), 3500);
    };

    // Filtered Presets
    const filteredPresets = useMemo(() => {
        return presets.filter((p) => {
            if (filterCategory === 'facility' && !p.isFacilityPreset) return false;
            if (filterCategory === 'bundles' && p.isFacilityPreset) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const matchName = p.name.toLowerCase().includes(q);
                const matchDesc = p.description.toLowerCase().includes(q);
                const matchTag = p.tagline.toLowerCase().includes(q);
                if (!matchName && !matchDesc && !matchTag) return false;
            }
            return true;
        });
    }, [presets, filterCategory, searchQuery]);

    // Currently inspected preset
    const activePreset = useMemo(() => {
        return presets.find((p) => p.id === selectedPresetId) || presets[0] || null;
    }, [presets, selectedPresetId]);

    const activeDay: SplitDay | null = useMemo(() => {
        if (!activePreset || !activePreset.days) return null;
        return activePreset.days[activeDayIndex] || activePreset.days[0] || null;
    }, [activePreset, activeDayIndex]);

    // Handle create new preset
    const handleOpenCreateModal = (presetToEdit?: SplitPreset) => {
        if (presetToEdit) {
            setEditingPreset(JSON.parse(JSON.stringify(presetToEdit)));
        } else {
            // New blank preset with 7 days
            const newBlankPreset: SplitPreset = {
                id: `facility_split_${Date.now()}`,
                name: `${gymName} Custom Split`,
                tagline: 'Standardized facility hypertrophy and athletic routine',
                frequency: '5 Training Days • 2 Rest Days',
                difficulty: 'Intermediate',
                description: `Standardized coaching split designed by ${authorName} for members of ${gymName}.`,
                isFacilityPreset: true,
                gymName: gymName,
                createdByName: authorName,
                createdByRole: role === 'owner' ? 'Gym Owner' : 'Coach',
                isFeatured: true,
                days: DAYS_OF_WEEK.map((dayName, idx) => {
                    const isRest = idx === 2 || idx === 6; // Wed & Sun default rest
                    return {
                        dayName,
                        isRest,
                        title: isRest ? 'Active Recovery & Mobility' : `${dayName} — Strength Focus`,
                        targetMuscles: isRest ? 'Core Stabilization & Flexibility' : 'Major Compound Muscle Groups',
                        duration: isRest ? '30 mins' : '60 mins',
                        intensity: isRest ? 'Low' : 'High',
                        exercises: isRest
                            ? ['Zone 2 Aerobic Mobility (20 mins)', 'Foam Rolling & Joint Mobility', 'Core Stabilization Planks']
                            : [
                                  'Barbell Primary Compound (4 sets × 8-10 reps)',
                                  'Dumbbell Secondary Compound (3 sets × 10-12 reps)',
                                  'Isolation Movement A (3 sets × 12 reps)',
                                  'Isolation Movement B (3 sets × 15 reps)',
                              ],
                        cues: 'Maintain retracted scapulae and controlled 2-second eccentric phase.',
                    };
                }),
            };
            setEditingPreset(newBlankPreset);
        }
        setIsEditorOpen(true);
    };

    const handleSavePreset = async (presetToSave: SplitPreset) => {
        saveFacilityPreset(presetToSave);
        setSelectedPresetId(presetToSave.id);
        setIsEditorOpen(false);
        setEditingPreset(null);
        showToast(`Publishing "${presetToSave.name}" to facility database...`);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/api/workouts/splits', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    id: isNaN(Number(presetToSave.id)) ? null : Number(presetToSave.id),
                    name: presetToSave.name,
                    slug: presetToSave.slug || presetToSave.id,
                    tagline: presetToSave.tagline,
                    description: presetToSave.description,
                    difficulty: presetToSave.difficulty,
                    frequency: presetToSave.frequency,
                    is_featured: presetToSave.isFeatured,
                    days: presetToSave.days,
                }),
            });
            const data = await res.json();
            if (data.success && data.splits) {
                setPresets(data.splits);
                saveSplitPresets(data.splits);
                showToast(`Split routine "${presetToSave.name}" saved to MySQL and published to Member Portal!`);
            }
        } catch (err) {
            console.error('Failed to sync split to MySQL', err);
            showToast(`Split routine "${presetToSave.name}" saved locally.`);
        }
    };

    const handleDeletePreset = async (id: string, name: string) => {
        if (!confirm(`Are you sure you want to delete the split routine "${name}"?`)) return;
        deleteSplitPreset(id);
        const remaining = loadSplitPresets();
        setPresets(remaining);
        if (remaining.length > 0) {
            setSelectedPresetId(remaining[0].id);
        }
        showToast(`Deleting "${name}" from database...`);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch(`/api/workouts/splits/${id}`, {
                method: 'DELETE',
                headers: {
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
            });
            const data = await res.json();
            if (data.success && data.splits) {
                setPresets(data.splits);
                saveSplitPresets(data.splits);
            }
            showToast(`Removed "${name}" from facility split programs.`);
        } catch (err) {
            console.error('Failed to delete split from MySQL', err);
        }
    };

    const handleRestoreDefaults = () => {
        if (!confirm('Reset all split routines to standard factory bundles? Custom changes will be cleared.')) return;
        const defaults = resetSplitPresetsToDefault();
        setPresets(defaults);
        if (defaults.length > 0) setSelectedPresetId(defaults[0].id);
        showToast('Restored default split programs.');
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Feedback Toast */}
            {feedbackToast && (
                <div className="p-4 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <p className="text-xs sm:text-sm font-bold text-foreground">{feedbackToast}</p>
                </div>
            )}

            {/* KPI / Telemetry Summary Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <GlassCard radius="lg" className="p-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Dumbbell className="w-3.5 h-3.5 text-brand-red" />
                        Available Programs
                    </span>
                    <p className="text-2xl font-black text-foreground">{presets.length}</p>
                    <p className="text-[11px] text-muted-foreground">Standardized splits in repository</p>
                </GlassCard>

                <GlassCard radius="lg" className="p-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-brand-red" />
                        Facility Splits
                    </span>
                    <p className="text-2xl font-black text-foreground">
                        {presets.filter((p) => p.isFacilityPreset).length}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Created for {gymName} athletes</p>
                </GlassCard>

                <GlassCard radius="lg" className="p-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-brand-red" />
                        Day-Wise Schedule
                    </span>
                    <p className="text-2xl font-black text-foreground">7 Days</p>
                    <p className="text-[11px] text-muted-foreground">Mon–Sun structured sets &amp; reps</p>
                </GlassCard>

                <GlassCard radius="lg" className="p-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                        Member Portal Sync
                    </span>
                    <div className="flex items-center gap-2 pt-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-sm font-bold text-foreground">Live &amp; Synchronized</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">Members can follow any split</p>
                </GlassCard>
            </div>

            {/* Filter Pills, Search Bar, and Action Controls */}
            <GlassCard className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Filter Splits:
                        </span>
                        <button
                            type="button"
                            onClick={() => setFilterCategory('all')}
                            className={cn(
                                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                                filterCategory === 'all'
                                    ? 'bg-brand-red text-white shadow-xs'
                                    : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/50'
                            )}
                        >
                            All Splits ({presets.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterCategory('facility')}
                            className={cn(
                                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5',
                                filterCategory === 'facility'
                                    ? 'bg-brand-red text-white shadow-xs'
                                    : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/50'
                            )}
                        >
                            <Building2 className="w-3.5 h-3.5" />
                            Facility Official ({presets.filter((p) => p.isFacilityPreset).length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterCategory('bundles')}
                            className={cn(
                                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                                filterCategory === 'bundles'
                                    ? 'bg-brand-red text-white shadow-xs'
                                    : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/50'
                            )}
                        >
                            Standard Bundles ({presets.filter((p) => !p.isFacilityPreset).length})
                        </button>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <SquircleButton
                            type="button"
                            variant="outline"
                            size="sm"
                            icon={RotateCcw}
                            onClick={handleRestoreDefaults}
                            title="Reset to factory preset bundles"
                        >
                            Restore Defaults
                        </SquircleButton>
                        <SquircleButton
                            type="button"
                            variant="primary"
                            size="sm"
                            icon={Plus}
                            onClick={() => handleOpenCreateModal()}
                        >
                            + Create Split Program
                        </SquircleButton>
                    </div>
                </div>
            </GlassCard>

            {/* Split Presets Showcase Grid (3 Columns on Large Screens) */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                        <Activity className="w-4 h-4 text-brand-red" />
                        <span>Workout Split Programs ({filteredPresets.length})</span>
                    </h3>
                    <span className="text-xs text-muted-foreground">
                        Select a program to inspect or customize its 7-day workout sets
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredPresets.map((preset) => {
                        const isSelected = selectedPresetId === preset.id;
                        return (
                            <GlassCard
                                key={preset.id}
                                className={cn(
                                    'p-5 flex flex-col justify-between space-y-4 hover:border-brand-red/40 transition-all cursor-pointer group shadow-xs relative',
                                    isSelected
                                        ? 'border-brand-red ring-1 ring-brand-red/40 bg-card'
                                        : 'bg-card/60 border-border'
                                )}
                                onClick={() => setSelectedPresetId(preset.id)}
                            >
                                <div className="space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="px-2 py-0.5 rounded-[5px] text-[9px] font-bold uppercase tracking-wider bg-brand-red/10 text-brand-red border border-brand-red/20">
                                                    {preset.difficulty}
                                                </span>
                                                {preset.isFacilityPreset && (
                                                    <span className="px-2 py-0.5 rounded-[5px] text-[9px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                                                        <Building2 className="w-2.5 h-2.5" /> Facility Official
                                                    </span>
                                                )}
                                                {isSelected && (
                                                    <span className="px-2 py-0.5 rounded-[5px] text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                        Selected
                                                    </span>
                                                )}
                                            </div>

                                            <h4 className="font-extrabold text-base text-foreground group-hover:text-brand-red transition-colors mt-1.5 leading-snug">
                                                {preset.name}
                                            </h4>
                                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                                {preset.tagline}
                                            </p>
                                        </div>
                                    </div>

                                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 bg-muted/20 p-2.5 rounded-lg border border-border/40">
                                        {preset.description}
                                    </p>

                                    {/* Mini Day Chips */}
                                    <div className="space-y-1 pt-1">
                                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                                            Weekly Rotation ({preset.frequency}):
                                        </span>
                                        <div className="grid grid-cols-7 gap-1">
                                            {preset.days.map((d, i) => (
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
                                </div>

                                {/* Card Actions */}
                                <div className="flex items-center justify-between pt-3 border-t border-border text-xs gap-2">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedPresetId(preset.id);
                                        }}
                                        className="font-semibold text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer transition-colors"
                                    >
                                        <Eye className="w-3.5 h-3.5 text-brand-red" />
                                        <span>Inspect Schedule</span>
                                    </button>

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenCreateModal(preset);
                                            }}
                                            className="px-2.5 py-1 rounded-md text-xs font-semibold bg-muted/40 hover:bg-muted text-foreground border border-border/60 transition-colors flex items-center gap-1 cursor-pointer"
                                            title="Edit split routine & workout sets"
                                        >
                                            <Edit3 className="w-3 h-3" /> Edit
                                        </button>

                                        {preset.isFacilityPreset && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeletePreset(preset.id, preset.name);
                                                }}
                                                className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                                                title="Delete custom split"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </GlassCard>
                        );
                    })}
                </div>
            </div>

            {/* DAY-WISE WORKOUT SETS INSPECTOR (7 DAYS: MON-SUN) */}
            {activePreset && (
                <div className="space-y-4 pt-4 border-t border-border">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-red block">
                                Day-Wise Training Sets Inspector
                            </span>
                            <h3 className="text-lg font-extrabold text-foreground flex items-center gap-2">
                                <span>{activePreset.name}</span>
                                {activePreset.isFacilityPreset && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                        Facility Official
                                    </span>
                                )}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Detailed exercise volume, prescribed sets, rep schemes, and coach form cues for gym athletes.
                            </p>
                        </div>

                        <SquircleButton
                            type="button"
                            variant="outline"
                            size="sm"
                            icon={Edit3}
                            onClick={() => handleOpenCreateModal(activePreset)}
                        >
                            Edit This Split &amp; Sets
                        </SquircleButton>
                    </div>

                    {/* Day Selection Tabs (Mon–Sun) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                        {DAYS_OF_WEEK.map((dayName, idx) => {
                            const dayData = activePreset.days[idx];
                            const isSelected = activeDayIndex === idx;
                            const isRest = dayData?.isRest;

                            return (
                                <button
                                    key={dayName}
                                    type="button"
                                    onClick={() => setActiveDayIndex(idx)}
                                    className={cn(
                                        'p-3 rounded-[10px] border text-left transition-all cursor-pointer flex flex-col justify-between space-y-1 relative',
                                        isSelected
                                            ? 'bg-card border-brand-red shadow-xs ring-1 ring-brand-red/40'
                                            : 'bg-card/40 border-border hover:bg-card/70 hover:border-border-strong'
                                    )}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-foreground">{dayName}</span>
                                        <span
                                            className={cn(
                                                'px-1.5 py-0.5 rounded text-[9px] font-bold uppercase',
                                                isRest
                                                    ? 'bg-muted text-muted-foreground'
                                                    : 'bg-brand-red/10 text-brand-red'
                                            )}
                                        >
                                            {isRest ? 'Rest' : 'Train'}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground truncate">
                                        {dayData?.title?.split('—')[0] || dayData?.title || 'Rest'}
                                    </p>
                                </button>
                            );
                        })}
                    </div>

                    {/* Active Day Detail Card */}
                    {activeDay && (
                        <GlassCard radius="lg" className="p-6 space-y-5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap mb-1">
                                        <span className="text-xs font-bold uppercase tracking-wider text-brand-red">
                                            {activeDay.dayName} Focus
                                        </span>
                                        <span
                                            className={cn(
                                                'px-2 py-0.5 rounded-[5px] text-[10px] font-bold uppercase',
                                                activeDay.isRest
                                                    ? 'bg-muted text-muted-foreground border border-border'
                                                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                            )}
                                        >
                                            {activeDay.isRest ? 'Scheduled Rest Day' : 'Active Training Session'}
                                        </span>
                                    </div>
                                    <h4 className="text-lg font-black text-foreground">{activeDay.title}</h4>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        🎯 Target Muscles: <strong className="text-foreground">{activeDay.targetMuscles}</strong>
                                    </p>
                                </div>

                                <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0 flex-wrap">
                                    <span className="flex items-center gap-1 bg-muted/30 px-3 py-1.5 rounded-lg border border-border/50">
                                        <Clock className="w-3.5 h-3.5 text-brand-red" />
                                        <span>Duration: {activeDay.duration}</span>
                                    </span>
                                    <span className="flex items-center gap-1 bg-muted/30 px-3 py-1.5 rounded-lg border border-border/50">
                                        <Flame className="w-3.5 h-3.5 text-amber-400" />
                                        <span>Intensity: {activeDay.intensity}</span>
                                    </span>
                                </div>
                            </div>

                            {/* Coach Form Cues */}
                            {activeDay.cues && (
                                <div className="p-3.5 rounded-xl bg-brand-red/5 border border-brand-red/20 flex items-start gap-2.5">
                                    <Info className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                                    <div>
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-red block">
                                            Coach Technique &amp; Execution Notes
                                        </span>
                                        <p className="text-xs text-foreground/90 leading-relaxed mt-0.5">
                                            {activeDay.cues}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Set of Workouts Table */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                                        <Dumbbell className="w-3.5 h-3.5 text-brand-red" />
                                        <span>Prescribed Exercise Sets ({activeDay.exercises.length})</span>
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">
                                        Members will see this exact order in their Train workspace
                                    </span>
                                </div>

                                {activeDay.exercises.length === 0 ? (
                                    <div className="p-8 text-center rounded-xl bg-muted/20 border border-dashed border-border text-xs text-muted-foreground">
                                        No exercises assigned to this day yet. Click &quot;Edit This Split &amp; Sets&quot; to configure.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {activeDay.exercises.map((exString, exIdx) => {
                                            // Parse sets/reps if formatted like "Exercise Name (4 sets × 8-10 reps)"
                                            const match = exString.match(/^(.*?)\s*\((.*?)\)$/);
                                            const exerciseName = match ? match[1].trim() : exString;
                                            const prescription = match ? match[2].trim() : 'Standard Sets & Reps';

                                            return (
                                                <div
                                                    key={exIdx}
                                                    className="p-3.5 rounded-xl bg-muted/20 border border-border/60 hover:border-brand-red/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <span className="w-7 h-7 rounded-lg bg-brand-red/10 border border-brand-red/20 text-brand-red font-mono font-bold text-xs flex items-center justify-center shrink-0">
                                                            {exIdx + 1}
                                                        </span>
                                                        <div className="min-w-0">
                                                            <h5 className="text-xs sm:text-sm font-bold text-foreground group-hover:text-brand-red transition-colors">
                                                                {exerciseName}
                                                            </h5>
                                                            <span className="text-[11px] text-muted-foreground">
                                                                Kinematic standard execution • Full range of motion
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3 shrink-0">
                                                        <span className="px-3 py-1 rounded-lg text-xs font-mono font-bold bg-muted/60 text-foreground border border-border/80">
                                                            {prescription}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </GlassCard>
                    )}
                </div>
            )}

            {/* CREATE / EDIT SPLIT MODAL SHEET */}
            {isEditorOpen && editingPreset && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <GlassCard className="max-w-3xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl border-brand-red/30">
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-border pb-3.5">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-red block">
                                    Split Routine &amp; Sets Builder
                                </span>
                                <h3 className="text-lg font-extrabold text-foreground">
                                    {editingPreset.id.startsWith('facility_') ? 'Create Facility Workout Split' : 'Edit Workout Split Program'}
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Configure program details and 7-day workout sets for {gymName} members.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsEditorOpen(false);
                                    setEditingPreset(null);
                                }}
                                className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/60 transition-colors cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Form Inputs: Basic Meta */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-semibold text-foreground block mb-1">
                                    Split Program Title <span className="text-brand-red">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={editingPreset.name}
                                    onChange={(e) =>
                                        setEditingPreset({ ...editingPreset, name: e.target.value })
                                    }
                                    className="w-full px-3 py-2 rounded-lg bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    placeholder="e.g. FitForge 5-Day Powerbuilding"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-foreground block mb-1">
                                    Difficulty Level
                                </label>
                                <select
                                    value={editingPreset.difficulty}
                                    onChange={(e) =>
                                        setEditingPreset({ ...editingPreset, difficulty: e.target.value })
                                    }
                                    className="w-full px-3 py-2 rounded-lg bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red cursor-pointer"
                                >
                                    <option value="Beginner">Beginner</option>
                                    <option value="Intermediate">Intermediate</option>
                                    <option value="Advanced">Advanced</option>
                                    <option value="Elite">Elite</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-foreground block mb-1">
                                    Tagline / Short Summary
                                </label>
                                <input
                                    type="text"
                                    value={editingPreset.tagline}
                                    onChange={(e) =>
                                        setEditingPreset({ ...editingPreset, tagline: e.target.value })
                                    }
                                    className="w-full px-3 py-2 rounded-lg bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    placeholder="e.g. Gold standard for hypertrophy and progressive overload"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-foreground block mb-1">
                                    Weekly Frequency
                                </label>
                                <input
                                    type="text"
                                    value={editingPreset.frequency}
                                    onChange={(e) =>
                                        setEditingPreset({ ...editingPreset, frequency: e.target.value })
                                    }
                                    className="w-full px-3 py-2 rounded-lg bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    placeholder="e.g. 5 Training Days • 2 Rest Days"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="text-xs font-semibold text-foreground block mb-1">
                                    Description &amp; Coaching Philosophy
                                </label>
                                <textarea
                                    rows={2}
                                    value={editingPreset.description}
                                    onChange={(e) =>
                                        setEditingPreset({ ...editingPreset, description: e.target.value })
                                    }
                                    className="w-full px-3 py-2 rounded-lg bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    placeholder="Detailed overview of who this program is calibrated for and expected progression."
                                />
                            </div>
                        </div>

                        {/* 7-Day Day-Wise Routine Editor */}
                        <div className="space-y-4 pt-3 border-t border-border">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-brand-red" />
                                    <span>7-Day Schedule &amp; Exercise Sets Editor</span>
                                </h4>
                                <span className="text-[11px] text-muted-foreground">
                                    Configure workouts for each day of the week
                                </span>
                            </div>

                            <div className="space-y-3">
                                {editingPreset.days.map((day, dIdx) => (
                                    <div
                                        key={day.dayName}
                                        className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-3"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="font-extrabold text-xs text-foreground w-20">
                                                    {day.dayName}
                                                </span>
                                                <input
                                                    type="text"
                                                    value={day.title}
                                                    onChange={(e) => {
                                                        const updatedDays = [...editingPreset.days];
                                                        updatedDays[dIdx].title = e.target.value;
                                                        setEditingPreset({ ...editingPreset, days: updatedDays });
                                                    }}
                                                    className="px-2.5 py-1 rounded bg-background border border-input text-xs text-foreground w-48 sm:w-64 focus:outline-none focus:border-brand-red"
                                                    placeholder="Day focus title"
                                                />
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={day.isRest}
                                                        onChange={(e) => {
                                                            const updatedDays = [...editingPreset.days];
                                                            updatedDays[dIdx].isRest = e.target.checked;
                                                            setEditingPreset({ ...editingPreset, days: updatedDays });
                                                        }}
                                                        className="rounded text-brand-red focus:ring-brand-red cursor-pointer"
                                                    />
                                                    <span>Rest Day</span>
                                                </label>

                                                <input
                                                    type="text"
                                                    value={day.duration}
                                                    onChange={(e) => {
                                                        const updatedDays = [...editingPreset.days];
                                                        updatedDays[dIdx].duration = e.target.value;
                                                        setEditingPreset({ ...editingPreset, days: updatedDays });
                                                    }}
                                                    className="px-2 py-1 rounded bg-background border border-input text-[11px] text-foreground w-20 text-center focus:outline-none focus:border-brand-red"
                                                    placeholder="Duration"
                                                />
                                            </div>
                                        </div>

                                        {/* Exercises Editor for this Day */}
                                        <div className="space-y-1.5 pl-2 border-l-2 border-border/70">
                                            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                                <span>Workouts &amp; Set Schemes (one per line or formatted as Name (Sets × Reps)):</span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const updatedDays = [...editingPreset.days];
                                                        updatedDays[dIdx].exercises.push('New Movement (3 sets × 10-12 reps)');
                                                        setEditingPreset({ ...editingPreset, days: updatedDays });
                                                    }}
                                                    className="text-brand-red hover:underline font-semibold cursor-pointer"
                                                >
                                                    + Add Set
                                                </button>
                                            </div>

                                            {day.exercises.map((ex, exIdx) => (
                                                <div key={exIdx} className="flex items-center gap-2">
                                                    <input
                                                        type="text"
                                                        value={ex}
                                                        onChange={(e) => {
                                                            const updatedDays = [...editingPreset.days];
                                                            updatedDays[dIdx].exercises[exIdx] = e.target.value;
                                                            setEditingPreset({ ...editingPreset, days: updatedDays });
                                                        }}
                                                        className="flex-1 px-2.5 py-1 rounded bg-background border border-input text-xs text-foreground focus:outline-none focus:border-brand-red"
                                                        placeholder="Exercise Name (e.g. Incline Bench Press (4 sets × 8-10 reps))"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const updatedDays = [...editingPreset.days];
                                                            updatedDays[dIdx].exercises.splice(exIdx, 1);
                                                            setEditingPreset({ ...editingPreset, days: updatedDays });
                                                        }}
                                                        className="text-muted-foreground hover:text-destructive p-1 cursor-pointer"
                                                        title="Remove movement"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Modal Action Footer */}
                        <div className="flex items-center justify-between pt-4 border-t border-border">
                            <span className="text-[11px] text-muted-foreground">
                                Will be automatically published to all {gymName} members
                            </span>
                            <div className="flex items-center gap-2">
                                <SquircleButton
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setIsEditorOpen(false);
                                        setEditingPreset(null);
                                    }}
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    icon={Check}
                                    onClick={() => handleSavePreset(editingPreset)}
                                >
                                    Save &amp; Publish Split
                                </SquircleButton>
                            </div>
                        </div>
                    </GlassCard>
                </div>
            )}
        </div>
    );
}
