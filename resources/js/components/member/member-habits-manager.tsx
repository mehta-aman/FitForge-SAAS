import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Activity,
    BarChart3,
    Check,
    CheckCircle2,
    Edit3,
    Flame,
    PauseCircle,
    PlayCircle,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LiveDatabase } from '@/types/dashboard';

interface MemberHabitsManagerProps {
    liveDatabase: LiveDatabase;
}

const HABIT_CATEGORIES = [
    { value: 'hydration', label: 'Hydration' },
    { value: 'training', label: 'Training' },
    { value: 'nutrition', label: 'Nutrition' },
    { value: 'mobility', label: 'Mobility' },
    { value: 'sleep', label: 'Sleep' },
    { value: 'discipline', label: 'Discipline' },
] as const;

/**
 * Editable & database-backed daily habit manager with 7-day / 30-day adherence reporting.
 */
export function MemberHabitsManager({
    liveDatabase,
}: MemberHabitsManagerProps) {
    const report = liveDatabase?.memberHabitReport || null;
    const habits = report?.habits || liveDatabase?.memberHabits || [];
    const dailyBreakdown = report?.dailyBreakdown || [];

    const [newTitle, setNewTitle] = useState('');
    const [newCategory, setNewCategory] = useState('discipline');
    const [newTarget, setNewTarget] = useState('');
    const [creating, setCreating] = useState(false);

    const [editingId, setEditingId] = useState<number | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editCategory, setEditCategory] = useState('discipline');
    const [editTarget, setEditTarget] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim() || creating) return;

        setCreating(true);
        router.post(
            '/api/member/habits',
            {
                title: newTitle.trim(),
                category: newCategory,
                target_label: newTarget.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setNewTitle('');
                    setNewTarget('');
                    setNewCategory('discipline');
                    setCreating(false);
                },
                onError: () => setCreating(false),
            },
        );
    };

    const startEdit = (habit: any) => {
        setEditingId(habit.id);
        setEditTitle(habit.title);
        setEditCategory(habit.category || 'discipline');
        setEditTarget(habit.target_label || '');
    };

    const handleSaveEdit = (habitId: number) => {
        if (!editTitle.trim() || busyId === habitId) return;
        setBusyId(habitId);
        router.put(
            `/api/member/habits/${habitId}`,
            {
                title: editTitle.trim(),
                category: editCategory,
                target_label: editTarget.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingId(null);
                    setBusyId(null);
                },
                onError: () => setBusyId(null),
            },
        );
    };

    const handleToggleActive = (habit: any) => {
        if (busyId === habit.id) return;
        setBusyId(habit.id);
        router.put(
            `/api/member/habits/${habit.id}`,
            {
                is_active: !habit.is_active,
            },
            {
                preserveScroll: true,
                onFinish: () => setBusyId(null),
            },
        );
    };

    const handleDelete = (habitId: number) => {
        if (busyId === habitId) return;
        setBusyId(habitId);
        router.delete(`/api/member/habits/${habitId}`, {
            preserveScroll: true,
            onFinish: () => setBusyId(null),
        });
    };

    return (
        <div className="animate-in space-y-6 duration-200 fade-in">
            {/* Habit Analytics & Reports Header Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <GlassCard radius="lg" className="space-y-1.5 p-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>7-Day Consistency</span>
                        <Flame className="h-4 w-4 text-brand-red" />
                    </div>
                    <div className="font-mono text-2xl font-black text-foreground">
                        {report?.weeklyCompletionPct ?? 0}%
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Weekly habit completion rate
                    </p>
                </GlassCard>

                <GlassCard radius="lg" className="space-y-1.5 p-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>30-Day Adherence</span>
                        <BarChart3 className="h-4 w-4 text-emerald-500" />
                    </div>
                    <div className="font-mono text-2xl font-black text-emerald-500">
                        {report?.monthlyCompletionPct ?? 0}%
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Stored in DB for monthly reports
                    </p>
                </GlassCard>

                <GlassCard radius="lg" className="space-y-1.5 p-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Completed (30d)</span>
                        <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                    </div>
                    <div className="font-mono text-2xl font-black text-foreground">
                        {report?.totalCompleted30d ?? 0}{' '}
                        <span className="text-xs font-semibold text-muted-foreground">
                            / {report?.totalLogged30d ?? 0}
                        </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Logged habit check-offs
                    </p>
                </GlassCard>

                <GlassCard radius="lg" className="space-y-1.5 p-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Active Habits</span>
                        <Activity className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="font-mono text-2xl font-black text-foreground">
                        {report?.activeHabitsCount ??
                            habits.filter((h) => h.is_active).length}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Synced to Member Home
                    </p>
                </GlassCard>
            </div>

            {/* 7-Day Adherence Bar Breakdown */}
            {dailyBreakdown.length > 0 && (
                <GlassCard radius="lg" className="space-y-3 p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-extrabold text-foreground">
                                7-Day Habit Completion Report
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Daily completion percentages aggregated from
                                persistent database logs.
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-7 gap-2 pt-2">
                        {dailyBreakdown.map((d) => (
                            <div
                                key={d.date}
                                className="flex flex-col items-center gap-1.5"
                            >
                                <div className="flex h-20 w-full items-end justify-center rounded-xl border border-border/60 bg-muted/30 p-1.5">
                                    <div
                                        style={{
                                            height: `${Math.max(8, d.pct)}%`,
                                        }}
                                        className={cn(
                                            'w-full rounded-lg transition-all',
                                            d.pct >= 80
                                                ? 'bg-emerald-500'
                                                : d.pct >= 40
                                                  ? 'bg-amber-500'
                                                  : 'bg-brand-red/70',
                                        )}
                                    />
                                </div>
                                <span className="font-mono text-[10px] font-bold text-foreground">
                                    {d.pct}%
                                </span>
                                <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                                    {d.day}
                                </span>
                            </div>
                        ))}
                    </div>
                </GlassCard>
            )}

            {/* Add New Daily Habit Form */}
            <GlassCard radius="lg" className="p-5">
                <form onSubmit={handleCreate} className="space-y-3">
                    <div>
                        <h3 className="text-sm font-extrabold text-foreground">
                            Add Custom Daily Habit
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Custom habits appear immediately on your Home screen
                            checklist and track into habit reports.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                            <input
                                type="text"
                                required
                                value={newTitle}
                                onChange={(e) => setNewTitle(e.target.value)}
                                placeholder="e.g. Walk 10,000 steps or Take Creatine 5g"
                                className="h-10 w-full rounded-[10px] border border-input bg-background px-3.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand-red focus:outline-none"
                            />
                        </div>
                        <div className="sm:col-span-3">
                            <select
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                                className="h-10 w-full rounded-[10px] border border-input bg-background px-3 text-xs text-foreground focus:border-brand-red focus:outline-none"
                            >
                                {HABIT_CATEGORIES.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="sm:col-span-2">
                            <input
                                type="text"
                                value={newTarget}
                                onChange={(e) => setNewTarget(e.target.value)}
                                placeholder="Target (e.g. 5g)"
                                className="h-10 w-full rounded-[10px] border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand-red focus:outline-none"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <SquircleButton
                                type="submit"
                                variant="primary"
                                icon={Plus}
                                disabled={creating || !newTitle.trim()}
                                className="h-10 w-full justify-center text-xs font-bold"
                            >
                                {creating ? 'Adding...' : 'Add Habit'}
                            </SquircleButton>
                        </div>
                    </div>
                </form>
            </GlassCard>

            {/* Editable Habits List */}
            <GlassCard radius="lg" className="space-y-3 p-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                    <div>
                        <h3 className="text-sm font-extrabold text-foreground">
                            Manage &amp; Edit Daily Habits
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Rename targets, pause temporary habits, or remove
                            ones you no longer track.
                        </p>
                    </div>
                </div>

                <div className="space-y-2.5">
                    {habits.map((habit: any) => {
                        const isEditing = editingId === habit.id;

                        return (
                            <div
                                key={habit.id}
                                className={cn(
                                    'rounded-xl border p-3.5 transition-all',
                                    habit.is_active
                                        ? 'border-border bg-card/70'
                                        : 'border-border/50 bg-muted/20 opacity-75',
                                )}
                            >
                                {isEditing ? (
                                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center">
                                        <input
                                            type="text"
                                            value={editTitle}
                                            onChange={(e) =>
                                                setEditTitle(e.target.value)
                                            }
                                            className="h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground sm:col-span-5"
                                        />
                                        <select
                                            value={editCategory}
                                            onChange={(e) =>
                                                setEditCategory(e.target.value)
                                            }
                                            className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground sm:col-span-3"
                                        >
                                            {HABIT_CATEGORIES.map((c) => (
                                                <option
                                                    key={c.value}
                                                    value={c.value}
                                                >
                                                    {c.label}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="text"
                                            value={editTarget}
                                            onChange={(e) =>
                                                setEditTarget(e.target.value)
                                            }
                                            placeholder="Target"
                                            className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground sm:col-span-2"
                                        />
                                        <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
                                            <button
                                                type="button"
                                                disabled={busyId === habit.id}
                                                onClick={() =>
                                                    handleSaveEdit(habit.id)
                                                }
                                                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500"
                                            >
                                                <Check className="h-3.5 w-3.5" />
                                                <span>Save</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setEditingId(null)
                                                }
                                                aria-label="Cancel edit"
                                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-xs font-bold text-foreground">
                                                    {habit.title}
                                                </span>
                                                <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground uppercase">
                                                    {habit.category ||
                                                        'discipline'}
                                                </span>
                                                {habit.target_label && (
                                                    <span className="rounded bg-brand-red/10 px-2 py-0.5 font-mono text-[10px] font-bold text-brand-red">
                                                        {habit.target_label}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-muted-foreground">
                                                30d Adherence:{' '}
                                                <strong className="font-mono text-foreground">
                                                    {habit.adherence_pct ?? 0}%
                                                </strong>{' '}
                                                ({habit.completed_30d ?? 0}/
                                                {habit.logged_30d ?? 0} days)
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={busyId === habit.id}
                                                onClick={() =>
                                                    handleToggleActive(habit)
                                                }
                                                className={cn(
                                                    'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors',
                                                    habit.is_active
                                                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                                                        : 'border-border bg-muted text-muted-foreground hover:text-foreground',
                                                )}
                                            >
                                                {habit.is_active ? (
                                                    <>
                                                        <PlayCircle className="h-3.5 w-3.5" />
                                                        <span>Active</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <PauseCircle className="h-3.5 w-3.5" />
                                                        <span>Paused</span>
                                                    </>
                                                )}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => startEdit(habit)}
                                                aria-label={`Edit ${habit.title}`}
                                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-brand-red/40 hover:text-foreground"
                                            >
                                                <Edit3 className="h-3.5 w-3.5" />
                                            </button>

                                            <button
                                                type="button"
                                                disabled={busyId === habit.id}
                                                onClick={() =>
                                                    handleDelete(habit.id)
                                                }
                                                aria-label={`Delete ${habit.title}`}
                                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </GlassCard>
        </div>
    );
}
