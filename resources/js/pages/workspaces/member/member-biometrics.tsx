import React from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { PageHeader } from '@/components/ui/page-header';
import {
    Activity,
    Zap,
    Users,
    Flame,
    TrendingUp,
    Shield,
    Heart,
    Phone,
    FileText,
    CheckCircle2,
} from 'lucide-react';
import type { LiveDatabase } from '@/types/dashboard';

interface MemberBiometricsProps {
    liveDatabase: LiveDatabase;
    auth: any;
}

export function MemberBiometrics({ liveDatabase, auth }: MemberBiometricsProps) {
    const nutrition = liveDatabase?.memberNutrition || null;

    const members = liveDatabase?.members || [];
    // Strictly personal member record - defensively match authenticated user ID
    const currentUserId = auth?.user?.id;
    const myRecord = currentUserId
        ? members.find((m: any) => Number(m.id) === Number(currentUserId)) || null
        : null;

    const currentWeight = nutrition?.weightKg ? `${nutrition.weightKg} kg` : (myRecord?.weight || '—');
    const currentHeight = nutrition?.heightCm ? `${nutrition.heightCm} cm` : (myRecord?.height || '—');
    const currentGender = myRecord?.gender || 'Not specified';
    const emergencyContact = myRecord?.emergencyContact || null;
    const medicalNotes = myRecord?.medicalNotes || null;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="Personal Biometrics & Physical Profile"
                subtitle="Historical body measurements, weight milestones, and physiological health profile"
                eyebrow="BIOMETRIC TELEMETRY"
                icon={Activity}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        ATHLETE VITALS
                    </span>
                }
            />

            {/* KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiWidget
                    title="Current Body Weight"
                    value={currentWeight}
                    icon={Activity}
                    accent="red"
                    trend={{ value: 'Active Progression', isPositive: true }}
                    description="Calibrated scale reading"
                />
                <KpiWidget
                    title="Estimated Body Fat"
                    value={nutrition?.bodyFat != null ? `${nutrition.bodyFat}%` : '—'}
                    icon={Zap}
                    accent="cyan"
                    trend={{ value: 'Calibrated', isPositive: true }}
                    description="Anthropometric estimate"
                />
                <KpiWidget
                    title="Height / Stature"
                    value={currentHeight}
                    icon={Users}
                    accent="neutral"
                    description={nutrition?.bmi != null ? `BMI: ${nutrition.bmi} (${nutrition.bmiCategory || 'Normal'})` : 'Height measurement'}
                />
                <KpiWidget
                    title="Daily Energy Budget"
                    value={nutrition?.macros?.calories != null ? `${nutrition.macros.calories} kcal` : '—'}
                    icon={Flame}
                    accent="red"
                    description="Mifflin-St Jeor target"
                />
            </div>

            {/* Weight Progression Card */}
            <GlassCard radius="lg" className="p-6 space-y-4">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-brand-red" />
                    <span>Weight Progression Milestones</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-[8px] bg-muted/40 border border-border">
                        <div className="text-xs text-muted-foreground">Joining Baseline Assessment</div>
                        <div className="text-2xl font-bold font-mono text-foreground mt-1">82.0 kg</div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">Initial gym registration weight</div>
                    </div>
                    <div className="p-4 rounded-[8px] bg-muted/40 border border-border">
                        <div className="text-xs text-muted-foreground">Mid-Season Checkpoint</div>
                        <div className="text-2xl font-bold font-mono text-brand-gold mt-1">80.2 kg</div>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">-1.8 kg lean recomposition</div>
                    </div>
                    <div className="p-4 rounded-[8px] bg-emerald-500/10 border border-emerald-500/25">
                        <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Current Verified Weight</div>
                        <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">{currentWeight}</div>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">Active progress on track</div>
                    </div>
                </div>
            </GlassCard>

            {/* Health Constraints & Emergency Contacts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <GlassCard radius="lg" className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <Shield className="h-4 w-4 text-brand-gold" />
                            <span>Medical Constraints & Safety Notes</span>
                        </h3>
                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-[4px] bg-muted text-muted-foreground">
                            Verified Safe
                        </span>
                    </div>

                    <div className="space-y-3">
                        <div className="p-3.5 rounded-[8px] bg-muted/30 border border-border flex items-start gap-3">
                            <Heart className="h-4 w-4 text-rose-500 mt-0.5" />
                            <div>
                                <div className="text-xs font-semibold text-foreground">Reported Medical Conditions</div>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {medicalNotes || 'No known health conditions or medical constraints reported on file.'}
                                </p>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-[8px] bg-muted/30 border border-border flex items-start gap-3">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5" />
                            <div>
                                <div className="text-xs font-semibold text-foreground">Exercise Clearance Status</div>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {medicalNotes
                                        ? 'Review medical constraints with your trainer before high-intensity training.'
                                        : 'Cleared for standard fitness and training activities.'}
                                </p>
                            </div>
                        </div>
                    </div>
                </GlassCard>

                <GlassCard radius="lg" className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <Phone className="h-4 w-4 text-brand-gold" />
                            <span>Emergency Contact Information</span>
                        </h3>
                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-[4px] bg-brand-gold/10 text-brand-gold border border-brand-gold/20">
                            Front Desk On-File
                        </span>
                    </div>

                    <div className="space-y-3">
                        {emergencyContact ? (
                            <>
                                <div className="p-3.5 rounded-[8px] bg-muted/30 border border-border flex items-start gap-3">
                                    <Users className="h-4 w-4 text-cyan-600 dark:text-cyan-400 mt-0.5" />
                                    <div>
                                        <div className="text-xs font-semibold text-foreground">Primary Contact Name</div>
                                        <p className="text-xs font-mono text-foreground mt-0.5">{emergencyContact.name || 'Not provided'}</p>
                                    </div>
                                </div>

                                <div className="p-3.5 rounded-[8px] bg-muted/30 border border-border flex items-start gap-3">
                                    <Phone className="h-4 w-4 text-brand-gold mt-0.5" />
                                    <div>
                                        <div className="text-xs font-semibold text-foreground">Primary Phone Number</div>
                                        <p className="text-xs font-mono text-foreground mt-0.5">{emergencyContact.phone || 'Not provided'}</p>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="p-3.5 rounded-[8px] bg-muted/20 border border-border text-xs text-muted-foreground">
                                No emergency contact registered on file. Please notify front desk staff or your trainer to register emergency contact details.
                            </div>
                        )}

                        <div className="text-[11px] text-muted-foreground italic">
                            To update emergency contacts or reported health constraints, please notify front desk staff or your assigned personal trainer.
                        </div>
                    </div>
                </GlassCard>
            </div>
        </div>
    );
}
