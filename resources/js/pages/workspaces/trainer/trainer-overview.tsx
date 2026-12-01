import React from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable } from '@/components/ui/data-table';
import {
    Users,
    Dumbbell,
    Sparkles,
    Scale,
    Plus,
    ArrowRight,
    TrendingUp,
} from 'lucide-react';
import type { LiveDatabase } from '@/types/dashboard';

interface TrainerOverviewProps {
    liveDatabase: LiveDatabase;
    auth: any;
    onNavigateTab: (tab: string) => void;
    onOpenAddMeasurement: () => void;
}

export function TrainerOverview({
    liveDatabase,
    auth,
    onNavigateTab,
    onOpenAddMeasurement,
}: TrainerOverviewProps) {
    const members = liveDatabase?.members || [];
    const workouts = liveDatabase?.workouts || [];
    const exercises = liveDatabase?.exercises || [];
    const measurements = liveDatabase?.measurements || [];

    const assignedCount = members.length;
    const workoutCount = workouts.length;
    const exerciseCount = exercises.length;
    const measurementCount = measurements.length;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="Coach & Personal Trainer Hub"
                subtitle="Assigned athletes, workout routines, and biometric tracking"
                eyebrow="COACH HUB"
                icon={TrendingUp}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        COACH
                    </span>
                }
                actions={
                    <div className="flex items-center gap-2 flex-wrap">
                        <SquircleButton
                            variant="primary"
                            size="sm"
                            icon={Plus}
                            onClick={onOpenAddMeasurement}
                        >
                            Log Measurement
                        </SquircleButton>
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            icon={Dumbbell}
                            onClick={() => onNavigateTab('fitness')}
                        >
                            Workouts
                        </SquircleButton>
                    </div>
                }
            />

            {/* KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiWidget
                    title="Assigned Athletes"
                    value={String(assignedCount)}
                    icon={Users}
                    accent="red"
                    description="Athletes under active coaching"
                />
                <KpiWidget
                    title="Exercise Splits & Workouts"
                    value={String(workoutCount)}
                    icon={Dumbbell}
                    accent="cyan"
                    description="Active presets & personalized splits"
                />
                <KpiWidget
                    title="Master Exercise Catalog"
                    value={String(exerciseCount > 0 ? exerciseCount : 430)}
                    icon={Sparkles}
                    accent="emerald"
                    description="Kinematic cues & movement library"
                />
                <KpiWidget
                    title="Biometrics Logged"
                    value={String(measurementCount)}
                    icon={Scale}
                    accent="neutral"
                    description="Historical anthropometric entries"
                />
            </div>

            {/* Two-Column Grid: Assigned Roster & Recent Measurements */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Assigned Athlete Coaching Roster */}
                <div className="lg:col-span-7 space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                                <Users className="h-4 w-4 text-brand-red" />
                                <span>Assigned Athlete Coaching Roster</span>
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Athletes assigned to your coaching and workout programming.
                            </p>
                        </div>
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            icon={ArrowRight}
                            onClick={() => onNavigateTab('members')}
                        >
                            View All
                        </SquircleButton>
                    </div>

                    <DataTable headers={['Athlete', 'Plan', 'Status', 'Action']}>
                        {members.slice(0, 5).map((m) => (
                            <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3.5">
                                    <div className="font-semibold text-foreground">{m.name}</div>
                                    <div className="text-xs text-muted-foreground font-mono">{m.code}</div>
                                </td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">{m.plan}</td>
                                <td className="px-5 py-3.5">
                                    <StatusBadge status={m.status} />
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onNavigateTab('members')}
                                    >
                                        Inspect
                                    </SquircleButton>
                                </td>
                            </tr>
                        ))}
                        {members.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-5 py-8 text-center text-xs text-muted-foreground">
                                    No athletes currently assigned. Contact your facility owner or manager to assign athletes to your coaching roster.
                                </td>
                            </tr>
                        )}
                    </DataTable>
                </div>

                {/* Recent Anthropometric Measurements Highlight */}
                <GlassCard radius="lg" className="lg:col-span-5 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                                <Scale className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                                <span>Recent Biometrics Log</span>
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Latest body measurements recorded for assigned athletes.
                            </p>
                        </div>
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            icon={Plus}
                            onClick={onOpenAddMeasurement}
                        >
                            Log
                        </SquircleButton>
                    </div>

                    {measurements.length === 0 ? (
                        <div className="p-8 text-center rounded-[8px] bg-muted/20 border border-dashed border-border">
                            <Scale className="h-8 w-8 mx-auto text-muted-foreground/60 mb-2" />
                            <h4 className="text-sm font-semibold text-foreground">No Measurements Recorded</h4>
                            <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                                Log baseline weight, body fat %, and circumferences for your athletes.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {measurements.slice(0, 4).map((m: any) => (
                                <div
                                    key={m.id}
                                    className="p-3 rounded-[8px] border border-border bg-card/60 flex items-center justify-between"
                                >
                                    <div>
                                        <div className="text-xs font-semibold text-foreground">{m.memberName}</div>
                                        <div className="text-[11px] text-muted-foreground font-mono">{m.recordedDate}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-sm font-bold font-mono text-brand-red">
                                            {m.weightKg} kg
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">
                                            {m.bodyFatPercentage ? `${m.bodyFatPercentage}% BF` : 'Waist: ' + (m.waistCm ? `${m.waistCm}cm` : '—')}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </GlassCard>
            </div>
        </div>
    );
}
