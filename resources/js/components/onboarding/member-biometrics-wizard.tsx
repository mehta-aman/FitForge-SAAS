import React, { useEffect, useMemo, useState } from 'react';
import {
    Activity,
    Calendar,
    Check,
    ChevronDown,
    ChevronUp,
    Flame,
    HeartPulse,
    Ruler,
    Scale,
    Target,
    Zap,
} from 'lucide-react';
import {
    ACTIVITY_LEVEL_OPTIONS,
    calculateLiveMetabolicSummary,
    cmToInch,
    FITNESS_GOAL_OPTIONS,
    inchToCm,
    kgToLb,
    lbToKg,
    resolveAgeFromBirthdate,
    type UnitPreference,
} from '@/lib/fitness-metrics';
import { cn } from '@/lib/utils';

export interface MemberOnboardingFormValues {
    gender: 'male' | 'female' | 'other';
    date_of_birth: string;
    unit_preference: UnitPreference;
    height_cm: string;
    weight_kg: string;
    target_weight: string;
    target_date: string;
    fitness_goals: string;
    activity_level: string;
    body_fat_percentage: string;
    chest_cm: string;
    waist_cm: string;
    hips_cm: string;
    arms_cm: string;
    thighs_cm: string;
    emergency_contact_name: string;
    emergency_contact_phone: string;
    medical_conditions: string;
    city: string;
    state: string;
    address: string;
}

export const INITIAL_MEMBER_ONBOARDING_VALUES: MemberOnboardingFormValues = {
    gender: 'male',
    date_of_birth: '',
    unit_preference: 'metric',
    height_cm: '175',
    weight_kg: '74',
    target_weight: '',
    target_date: '',
    fitness_goals: FITNESS_GOAL_OPTIONS[0].value,
    activity_level: ACTIVITY_LEVEL_OPTIONS[2].value,
    body_fat_percentage: '',
    chest_cm: '',
    waist_cm: '',
    hips_cm: '',
    arms_cm: '',
    thighs_cm: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    medical_conditions: '',
    city: '',
    state: '',
    address: '',
};

export type WizardSurface = 'glass' | 'workspace';

export interface WizardStepMeta {
    id: number;
    title: string;
    subtitle: string;
}

interface StepHeaderProps {
    steps: WizardStepMeta[];
    currentStep: number;
    onStepClick?: (stepId: number) => void;
    surface?: WizardSurface;
}

export function MemberWizardStepBar({
    steps,
    currentStep,
    onStepClick,
    surface = 'glass',
}: StepHeaderProps) {
    return (
        <div className="mb-5">
            <div className="flex items-center justify-between gap-2">
                {steps.map((step, index) => {
                    const isCompleted = currentStep > step.id;
                    const isActive = currentStep === step.id;
                    const isClickable = Boolean(
                        onStepClick && step.id <= currentStep,
                    );

                    return (
                        <React.Fragment key={step.id}>
                            <button
                                type="button"
                                disabled={!isClickable}
                                onClick={() =>
                                    isClickable && onStepClick?.(step.id)
                                }
                                className={cn(
                                    'group flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-all',
                                    isClickable
                                        ? 'cursor-pointer'
                                        : 'cursor-default',
                                    isActive
                                        ? surface === 'glass'
                                            ? 'border-brand-red/50 bg-brand-red/12 shadow-[0_0_20px_-6px_rgba(240,24,36,0.35)]'
                                            : 'border-brand-gold/50 bg-brand-gold/10'
                                        : isCompleted
                                          ? 'border-emerald-500/35 bg-emerald-500/10'
                                          : 'border-black/[0.08] bg-black/[0.02] dark:border-white/[0.08] dark:bg-white/[0.02]',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black transition-colors',
                                        isActive
                                            ? surface === 'glass'
                                                ? 'bg-brand-red text-white'
                                                : 'bg-brand-gold text-black'
                                            : isCompleted
                                              ? 'bg-emerald-500 text-white'
                                              : 'bg-black/[0.08] text-muted-foreground dark:bg-white/[0.1]',
                                    )}
                                >
                                    {isCompleted ? (
                                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                                    ) : (
                                        step.id
                                    )}
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-[11px] font-bold text-foreground">
                                        {step.title}
                                    </span>
                                    <span className="hidden truncate text-[10px] text-muted-foreground sm:block">
                                        {step.subtitle}
                                    </span>
                                </span>
                            </button>
                            {index < steps.length - 1 && (
                                <div
                                    className={cn(
                                        'hidden h-[2px] w-4 shrink-0 rounded-full sm:block',
                                        currentStep > step.id
                                            ? 'bg-emerald-500/60'
                                            : 'bg-black/[0.08] dark:bg-white/[0.1]',
                                    )}
                                />
                            )}
                        </React.Fragment>
                    );
                })}
            </div>
        </div>
    );
}

interface FieldSectionProps {
    values: MemberOnboardingFormValues;
    onChange: <K extends keyof MemberOnboardingFormValues>(
        field: K,
        value: MemberOnboardingFormValues[K],
    ) => void;
    surface?: WizardSurface;
    errors?: Record<string, string | undefined>;
}

function getInputClass(surface: WizardSurface): string {
    return surface === 'glass'
        ? 'liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70'
        : 'h-9 w-full rounded-[8px] border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-brand-gold focus:outline-none';
}

const MONTH_NAMES = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
];

function getDaysInMonth(month: number, year: number): number {
    if (!month) return 31;
    const effectiveYear = year || 2000; // Treat unset year as leap-compatible until selected
    return new Date(effectiveYear, month, 0).getDate();
}

export interface BirthdateSelectFieldProps {
    value: string;
    onChange: (isoDate: string) => void;
    label?: string;
    required?: boolean;
    surface?: WizardSurface;
    error?: string;
}

/**
 * Validated Day / Month / Year birthdate selector.
 * Prevents invalid browser calendar states such as 31/02/2001 from silently holding an empty value.
 */
export function BirthdateSelectField({
    value,
    onChange,
    label = 'Birthday',
    required = false,
    surface = 'glass',
    error,
}: BirthdateSelectFieldProps) {
    const parseIso = (iso: string) => {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || '').trim());
        if (!match) return { y: '', m: '', d: '' };
        return {
            y: match[1],
            m: String(Number(match[2])),
            d: String(Number(match[3])),
        };
    };

    const parsed = parseIso(value);
    const [day, setDay] = useState(parsed.d);
    const [month, setMonth] = useState(parsed.m);
    const [year, setYear] = useState(parsed.y);
    const [clampNotice, setClampNotice] = useState<string | null>(null);

    useEffect(() => {
        const next = parseIso(value);
        if (next.y && next.m && next.d) {
            setYear(next.y);
            setMonth(next.m);
            setDay(next.d);
        } else if (!value) {
            // Only clear if parent explicitly reset all parts
        }
    }, [value]);

    const currentYear = new Date().getFullYear();
    const minYear = 1930;
    const maxYear = currentYear - 12;
    const years = useMemo(() => {
        const list: number[] = [];
        for (let y = maxYear; y >= minYear; y--) {
            list.push(y);
        }
        return list;
    }, [maxYear]);

    const maxDays = getDaysInMonth(Number(month), Number(year));
    const computedAge = value ? resolveAgeFromBirthdate(value) : null;

    const handlePartChange = (nextD: string, nextM: string, nextY: string) => {
        setClampNotice(null);
        let finalDay = nextD;

        if (nextM && nextD) {
            const allowedMax = getDaysInMonth(Number(nextM), Number(nextY));
            if (Number(nextD) > allowedMax) {
                finalDay = String(allowedMax);
                setClampNotice(
                    `${MONTH_NAMES[Number(nextM) - 1]} ${nextY || ''} has ${allowedMax} days — adjusted to ${allowedMax}.`,
                );
            }
        }

        setDay(finalDay);
        setMonth(nextM);
        setYear(nextY);

        if (nextY && nextM && finalDay) {
            const paddedM = String(Number(nextM)).padStart(2, '0');
            const paddedD = String(Number(finalDay)).padStart(2, '0');
            onChange(`${nextY}-${paddedM}-${paddedD}`);
        } else {
            onChange('');
        }
    };

    const selectCls = cn(
        surface === 'glass'
            ? 'liquid-glass-input h-10 rounded-xl px-2.5 text-xs text-foreground'
            : 'h-9 rounded-[8px] border border-border bg-background px-2.5 text-xs text-foreground focus:border-brand-gold focus:outline-none',
        'w-full cursor-pointer font-medium',
    );

    const isPartial = Boolean(
        (day || month || year) && !(day && month && year),
    );

    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                    <Calendar className="h-3 w-3" />
                    <span>
                        {label}
                        {required ? ' *' : ''}
                    </span>
                </label>
                {computedAge !== null && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        {computedAge} yrs
                    </span>
                )}
            </div>

            <div className="grid grid-cols-3 gap-2">
                <select
                    aria-label="Birth day"
                    value={day}
                    onChange={(e) =>
                        handlePartChange(e.target.value, month, year)
                    }
                    className={selectCls}
                >
                    <option value="" className="bg-background text-foreground">
                        Day
                    </option>
                    {Array.from({ length: maxDays }, (_, idx) => idx + 1).map(
                        (d) => (
                            <option
                                key={d}
                                value={String(d)}
                                className="bg-background text-foreground"
                            >
                                {String(d).padStart(2, '0')}
                            </option>
                        ),
                    )}
                </select>

                <select
                    aria-label="Birth month"
                    value={month}
                    onChange={(e) =>
                        handlePartChange(day, e.target.value, year)
                    }
                    className={selectCls}
                >
                    <option value="" className="bg-background text-foreground">
                        Month
                    </option>
                    {MONTH_NAMES.map((mName, idx) => (
                        <option
                            key={mName}
                            value={String(idx + 1)}
                            className="bg-background text-foreground"
                        >
                            {mName}
                        </option>
                    ))}
                </select>

                <select
                    aria-label="Birth year"
                    value={year}
                    onChange={(e) =>
                        handlePartChange(day, month, e.target.value)
                    }
                    className={selectCls}
                >
                    <option value="" className="bg-background text-foreground">
                        Year
                    </option>
                    {years.map((y) => (
                        <option
                            key={y}
                            value={String(y)}
                            className="bg-background text-foreground"
                        >
                            {y}
                        </option>
                    ))}
                </select>
            </div>

            {clampNotice && (
                <p className="mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    {clampNotice}
                </p>
            )}
            {isPartial && !clampNotice && (
                <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                    Finish choosing Day, Month, and Year.
                </p>
            )}
            {error && (
                <p className="mt-1 text-[11px] font-medium text-brand-red">
                    {error}
                </p>
            )}
        </div>
    );
}

export function GenderBirthdateFields({
    values,
    onChange,
    surface = 'glass',
    errors,
}: FieldSectionProps) {
    const accentBorder =
        surface === 'glass'
            ? 'border-brand-red/60 bg-brand-red/12 text-foreground shadow-sm'
            : 'border-brand-gold/60 bg-brand-gold/12 text-foreground';

    return (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
                <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                    Biological Sex (for BMR) *
                </label>
                <div className="grid grid-cols-3 gap-2">
                    {(
                        [
                            { value: 'male', label: 'Male' },
                            { value: 'female', label: 'Female' },
                            { value: 'other', label: 'Other' },
                        ] as const
                    ).map((opt) => {
                        const selected = values.gender === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => onChange('gender', opt.value)}
                                className={cn(
                                    'flex h-10 cursor-pointer items-center justify-center rounded-xl border text-xs font-bold transition-all',
                                    selected
                                        ? accentBorder
                                        : 'border-black/[0.08] bg-black/[0.02] text-muted-foreground hover:text-foreground dark:border-white/[0.1] dark:bg-white/[0.03]',
                                )}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
                {errors?.gender && (
                    <p className="mt-1 text-[11px] font-medium text-brand-red">
                        {errors.gender}
                    </p>
                )}
            </div>

            <BirthdateSelectField
                value={values.date_of_birth}
                onChange={(val) => onChange('date_of_birth', val)}
                label="Birthday"
                required
                surface={surface}
                error={errors?.date_of_birth || errors?.birthdate}
            />
        </div>
    );
}

export function BodyMeasurementsFields({
    values,
    onChange,
    surface = 'glass',
    errors,
}: FieldSectionProps) {
    const [showTapeMeasurements, setShowTapeMeasurements] = useState(
        Boolean(
            values.waist_cm ||
            values.chest_cm ||
            values.hips_cm ||
            values.arms_cm ||
            values.thighs_cm ||
            values.body_fat_percentage,
        ),
    );
    const [showSafetyLocation, setShowSafetyLocation] = useState(
        Boolean(
            values.emergency_contact_name ||
            values.medical_conditions ||
            values.city,
        ),
    );

    const isImperial = values.unit_preference === 'imperial';
    const inputClass = getInputClass(surface);

    const displayHeight = useMemo(() => {
        const cm = Number(values.height_cm);
        if (!cm || Number.isNaN(cm)) return '';
        return isImperial ? String(cmToInch(cm)) : String(cm);
    }, [values.height_cm, isImperial]);

    const displayWeight = useMemo(() => {
        const kg = Number(values.weight_kg);
        if (!kg || Number.isNaN(kg)) return '';
        return isImperial ? String(kgToLb(kg)) : String(kg);
    }, [values.weight_kg, isImperial]);

    const displayTargetWeight = useMemo(() => {
        const kg = Number(values.target_weight);
        if (!kg || Number.isNaN(kg)) return '';
        return isImperial ? String(kgToLb(kg)) : String(kg);
    }, [values.target_weight, isImperial]);

    const handleHeightInput = (raw: string) => {
        if (!raw.trim()) {
            onChange('height_cm', '');
            return;
        }
        const num = Number(raw);
        if (!Number.isFinite(num)) return;
        onChange('height_cm', isImperial ? String(inchToCm(num)) : raw);
    };

    const handleWeightInput = (raw: string) => {
        if (!raw.trim()) {
            onChange('weight_kg', '');
            return;
        }
        const num = Number(raw);
        if (!Number.isFinite(num)) return;
        onChange('weight_kg', isImperial ? String(lbToKg(num)) : raw);
    };

    const handleTargetWeightInput = (raw: string) => {
        if (!raw.trim()) {
            onChange('target_weight', '');
            return;
        }
        const num = Number(raw);
        if (!Number.isFinite(num)) return;
        onChange('target_weight', isImperial ? String(lbToKg(num)) : raw);
    };

    const handleCircumferenceInput = (
        field: 'chest_cm' | 'waist_cm' | 'hips_cm' | 'arms_cm' | 'thighs_cm',
        raw: string,
    ) => {
        if (!raw.trim()) {
            onChange(field, '');
            return;
        }
        const num = Number(raw);
        if (!Number.isFinite(num)) return;
        onChange(field, isImperial ? String(inchToCm(num)) : raw);
    };

    const formatTapeValue = (cmStr: string) => {
        const cm = Number(cmStr);
        if (!cm || Number.isNaN(cm)) return '';
        return isImperial ? String(cmToInch(cm)) : String(cm);
    };

    const metrics = useMemo(
        () =>
            calculateLiveMetabolicSummary({
                weightKg: values.weight_kg,
                heightCm: values.height_cm,
                birthdate: values.date_of_birth,
                gender: values.gender,
                activityLevel: values.activity_level,
                fitnessGoal: values.fitness_goals,
                waistCm: values.waist_cm,
            }),
        [values],
    );

    const cardSurface =
        surface === 'glass'
            ? 'liquid-glass-subtle rounded-2xl p-3.5'
            : 'rounded-xl border border-border/80 bg-muted/25 p-3.5';

    return (
        <div className="space-y-4">
            {/* Unit Preference Switcher + Quick BMI Feedback */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-black/[0.03] p-1 dark:border-white/[0.08] dark:bg-white/[0.04]">
                    {(
                        [
                            { value: 'metric', label: 'Metric (cm / kg)' },
                            { value: 'imperial', label: 'Imperial (in / lbs)' },
                        ] as const
                    ).map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                                onChange('unit_preference', opt.value)
                            }
                            className={cn(
                                'cursor-pointer rounded-lg px-3 py-1 text-[11px] font-bold transition-all',
                                values.unit_preference === opt.value
                                    ? surface === 'glass'
                                        ? 'bg-brand-red text-white shadow-sm'
                                        : 'bg-brand-gold text-black shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2 rounded-full border border-black/[0.08] bg-black/[0.02] px-3 py-1 text-[11px] dark:border-white/[0.08] dark:bg-white/[0.03]">
                    <span className="text-muted-foreground">Live BMI:</span>
                    <span className="font-mono font-bold text-foreground">
                        {metrics.bmi}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {metrics.bmiCategory}
                    </span>
                </div>
            </div>

            {/* Height & Weight Interactive Cards with Range Sliders */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className={cardSurface}>
                    <div className="mb-2 flex items-center justify-between">
                        <label className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                            <Ruler className="h-3.5 w-3.5 text-brand-red" />
                            <span>Height ({isImperial ? 'in' : 'cm'}) *</span>
                        </label>
                        <span className="font-mono text-xs font-extrabold text-foreground">
                            {values.height_cm || '175'} cm
                        </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <input
                            type="range"
                            min={isImperial ? 48 : 120}
                            max={isImperial ? 88 : 220}
                            step="1"
                            value={displayHeight || (isImperial ? '69' : '175')}
                            onChange={(e) => handleHeightInput(e.target.value)}
                            className="w-full accent-brand-red"
                        />
                        <input
                            type="number"
                            step="0.5"
                            min={isImperial ? 40 : 100}
                            max={isImperial ? 100 : 250}
                            value={displayHeight}
                            onChange={(e) => handleHeightInput(e.target.value)}
                            placeholder={isImperial ? '69' : '175'}
                            className={cn(
                                inputClass,
                                'w-20 text-center font-mono font-bold',
                            )}
                        />
                    </div>
                    {(errors?.height || errors?.height_cm) && (
                        <p className="mt-1 text-[11px] font-medium text-brand-red">
                            {errors.height || errors.height_cm}
                        </p>
                    )}
                </div>

                <div className={cardSurface}>
                    <div className="mb-2 flex items-center justify-between">
                        <label className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                            <Scale className="h-3.5 w-3.5 text-brand-red" />
                            <span>
                                Current Weight ({isImperial ? 'lbs' : 'kg'}) *
                            </span>
                        </label>
                        <span className="font-mono text-xs font-extrabold text-foreground">
                            {values.weight_kg || '74'} kg
                        </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <input
                            type="range"
                            min={isImperial ? 80 : 35}
                            max={isImperial ? 350 : 160}
                            step="0.5"
                            value={displayWeight || (isImperial ? '163' : '74')}
                            onChange={(e) => handleWeightInput(e.target.value)}
                            className="w-full accent-brand-red"
                        />
                        <input
                            type="number"
                            step="0.5"
                            min={isImperial ? 65 : 30}
                            max={isImperial ? 700 : 320}
                            value={displayWeight}
                            onChange={(e) => handleWeightInput(e.target.value)}
                            placeholder={isImperial ? '163' : '74'}
                            className={cn(
                                inputClass,
                                'w-20 text-center font-mono font-bold',
                            )}
                        />
                    </div>
                    {(errors?.weight || errors?.weight_kg) && (
                        <p className="mt-1 text-[11px] font-medium text-brand-red">
                            {errors.weight || errors.weight_kg}
                        </p>
                    )}
                </div>
            </div>

            {/* Target Weight & Target Date */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                        Target Weight ({isImperial ? 'lbs' : 'kg'})
                    </label>
                    <input
                        type="number"
                        step="0.5"
                        min={isImperial ? 65 : 30}
                        max={isImperial ? 700 : 320}
                        value={displayTargetWeight}
                        onChange={(e) =>
                            handleTargetWeightInput(e.target.value)
                        }
                        placeholder={isImperial ? '155' : '70'}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                        Goal Target Date
                    </label>
                    <input
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={values.target_date}
                        onChange={(e) =>
                            onChange('target_date', e.target.value)
                        }
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                        Est. Body Fat (%)
                    </label>
                    <input
                        type="number"
                        step="0.5"
                        min="3"
                        max="65"
                        value={values.body_fat_percentage}
                        onChange={(e) =>
                            onChange('body_fat_percentage', e.target.value)
                        }
                        placeholder="e.g. 16.5"
                        className={inputClass}
                    />
                </div>
            </div>

            {/* Optional Body Circumferences Accordion */}
            <div className="rounded-2xl border border-black/[0.08] bg-black/[0.015] dark:border-white/[0.08] dark:bg-white/[0.02]">
                <button
                    type="button"
                    onClick={() => setShowTapeMeasurements((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left"
                >
                    <span className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-foreground uppercase">
                        <Activity className="h-3.5 w-3.5 text-brand-red" />
                        <span>
                            Tape Circumferences (Chest, Waist, Hips, Arms,
                            Thighs)
                        </span>
                        <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[9px] font-semibold text-muted-foreground normal-case dark:bg-white/[0.08]">
                            Optional • Unlocks WHtR &amp; Matrix Charts
                        </span>
                    </span>
                    {showTapeMeasurements ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                </button>
                {showTapeMeasurements && (
                    <div className="border-t border-black/[0.06] px-3.5 py-3 dark:border-white/[0.06]">
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                            {(
                                [
                                    { key: 'chest_cm', label: 'Chest' },
                                    { key: 'waist_cm', label: 'Waist' },
                                    { key: 'hips_cm', label: 'Hips' },
                                    { key: 'arms_cm', label: 'Arms' },
                                    { key: 'thighs_cm', label: 'Thighs' },
                                ] as const
                            ).map((part) => (
                                <div key={part.key}>
                                    <label className="mb-1 block text-[10px] font-bold text-muted-foreground uppercase">
                                        {part.label} ({isImperial ? 'in' : 'cm'}
                                        )
                                    </label>
                                    <input
                                        type="number"
                                        step="0.5"
                                        min="10"
                                        max="220"
                                        value={formatTapeValue(
                                            values[part.key],
                                        )}
                                        onChange={(e) =>
                                            handleCircumferenceInput(
                                                part.key,
                                                e.target.value,
                                            )
                                        }
                                        placeholder={isImperial ? 'in' : 'cm'}
                                        className={inputClass}
                                    />
                                </div>
                            ))}
                        </div>
                        {metrics.whtr !== null && (
                            <p className="mt-2 text-[11px] font-medium text-muted-foreground">
                                Waist-to-Height Ratio:{' '}
                                <span className="font-mono font-bold text-foreground">
                                    {metrics.whtr}
                                </span>{' '}
                                —{' '}
                                <span className="text-emerald-600 dark:text-emerald-400">
                                    {metrics.whtrEvaluation}
                                </span>
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* Emergency Contact & Medical Readiness Accordion */}
            <div className="rounded-2xl border border-black/[0.08] bg-black/[0.015] dark:border-white/[0.08] dark:bg-white/[0.02]">
                <button
                    type="button"
                    onClick={() => setShowSafetyLocation((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left"
                >
                    <span className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-foreground uppercase">
                        <HeartPulse className="h-3.5 w-3.5 text-brand-red" />
                        <span>Emergency Contact, Medical Notes &amp; City</span>
                    </span>
                    {showSafetyLocation ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                </button>
                {showSafetyLocation && (
                    <div className="space-y-3 border-t border-black/[0.06] px-3.5 py-3 dark:border-white/[0.06]">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                                <label className="mb-1 block text-[10px] font-bold text-muted-foreground uppercase">
                                    Emergency Contact Name
                                </label>
                                <input
                                    type="text"
                                    value={values.emergency_contact_name}
                                    onChange={(e) =>
                                        onChange(
                                            'emergency_contact_name',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="e.g. Riya Mehta"
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-bold text-muted-foreground uppercase">
                                    Emergency Phone
                                </label>
                                <input
                                    type="tel"
                                    value={values.emergency_contact_phone}
                                    onChange={(e) =>
                                        onChange(
                                            'emergency_contact_phone',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="+91 98765 00000"
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[10px] font-bold text-muted-foreground uppercase">
                                    City
                                </label>
                                <input
                                    type="text"
                                    value={values.city}
                                    onChange={(e) =>
                                        onChange('city', e.target.value)
                                    }
                                    placeholder="e.g. Mumbai"
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="mb-1 block text-[10px] font-bold text-muted-foreground uppercase">
                                Medical / Injury Clearance Notes
                            </label>
                            <input
                                type="text"
                                value={values.medical_conditions}
                                onChange={(e) =>
                                    onChange(
                                        'medical_conditions',
                                        e.target.value,
                                    )
                                }
                                placeholder="e.g. No injuries, mild lower back stiffness..."
                                className={inputClass}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export function ActivityGoalAndCaloriePreview({
    values,
    onChange,
    surface = 'glass',
}: FieldSectionProps) {
    const metrics = useMemo(
        () =>
            calculateLiveMetabolicSummary({
                weightKg: values.weight_kg,
                heightCm: values.height_cm,
                birthdate: values.date_of_birth,
                gender: values.gender,
                activityLevel: values.activity_level,
                fitnessGoal: values.fitness_goals,
                waistCm: values.waist_cm,
            }),
        [values],
    );

    const activeGoalCard =
        surface === 'glass'
            ? 'border-brand-red/60 bg-brand-red/12 shadow-[0_8px_24px_-12px_rgba(240,24,36,0.45)]'
            : 'border-brand-gold/60 bg-brand-gold/12';

    const previewWrapper =
        surface === 'glass'
            ? 'liquid-glass-subtle rounded-2xl border-brand-red/25 p-4'
            : 'rounded-2xl border border-brand-gold/30 bg-brand-gold/[0.06] p-4';

    return (
        <div className="space-y-4">
            {/* Primary Fitness Goal Selector Cards */}
            <div>
                <label className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                    <Target className="h-3.5 w-3.5 text-brand-red" />
                    <span>Primary Training Goal *</span>
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {FITNESS_GOAL_OPTIONS.map((goal) => {
                        const selected = values.fitness_goals === goal.value;
                        return (
                            <button
                                key={goal.value}
                                type="button"
                                onClick={() =>
                                    onChange('fitness_goals', goal.value)
                                }
                                className={cn(
                                    'flex cursor-pointer flex-col justify-between rounded-xl border p-2.5 text-left transition-all',
                                    selected
                                        ? activeGoalCard
                                        : 'border-black/[0.08] bg-black/[0.02] hover:border-black/20 dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:border-white/20',
                                )}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-xs font-extrabold text-foreground">
                                        {goal.label}
                                    </span>
                                    <span className="shrink-0 rounded-full bg-black/[0.06] px-1.5 py-0.5 font-mono text-[9px] font-bold text-muted-foreground dark:bg-white/[0.08]">
                                        {goal.calorieBadge}
                                    </span>
                                </div>
                                <span className="mt-1 text-[10px] leading-tight text-muted-foreground">
                                    {goal.subtitle}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Weekly Activity Multiplier Selector */}
            <div>
                <label className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                    <Zap className="h-3.5 w-3.5 text-brand-red" />
                    <span>Weekly Activity Level *</span>
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                    {ACTIVITY_LEVEL_OPTIONS.map((act) => {
                        const selected = values.activity_level === act.value;
                        return (
                            <button
                                key={act.value}
                                type="button"
                                onClick={() =>
                                    onChange('activity_level', act.value)
                                }
                                className={cn(
                                    'flex cursor-pointer flex-col justify-between rounded-xl border p-2.5 text-left transition-all',
                                    selected
                                        ? activeGoalCard
                                        : 'border-black/[0.08] bg-black/[0.02] hover:border-black/20 dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:border-white/20',
                                )}
                            >
                                <div>
                                    <span className="block text-[11px] font-extrabold text-foreground">
                                        {act.label}
                                    </span>
                                    <span className="mt-0.5 block text-[10px] leading-snug text-muted-foreground">
                                        {act.subtitle}
                                    </span>
                                </div>
                                <span className="mt-1.5 inline-block font-mono text-[9px] font-bold text-brand-red">
                                    {act.badge}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Real-Time Calibrated Metabolic & Macro Preview */}
            <div className={previewWrapper}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-brand-red/15 text-brand-red">
                            <Flame className="h-4 w-4" />
                        </span>
                        <div>
                            <p className="text-xs font-extrabold text-foreground">
                                Live Calibrated Metabolic &amp; Nutrition Engine
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                                Mifflin-St Jeor • Age {metrics.age} •{' '}
                                {values.weight_kg || '74'} kg •{' '}
                                {values.height_cm || '175'} cm
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <span className="font-mono text-lg font-black text-brand-red">
                            {metrics.targetCalories}
                        </span>
                        <span className="ml-1 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                            kcal / day target
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <div className="rounded-xl bg-black/[0.03] px-2.5 py-2 dark:bg-white/[0.04]">
                        <span className="block text-[9px] font-bold tracking-wider text-muted-foreground uppercase">
                            BMR Base
                        </span>
                        <span className="font-mono text-xs font-extrabold text-foreground">
                            {metrics.bmr} kcal
                        </span>
                    </div>
                    <div className="rounded-xl bg-black/[0.03] px-2.5 py-2 dark:bg-white/[0.04]">
                        <span className="block text-[9px] font-bold tracking-wider text-muted-foreground uppercase">
                            TDEE Burn
                        </span>
                        <span className="font-mono text-xs font-extrabold text-foreground">
                            {metrics.tdee} kcal
                        </span>
                    </div>
                    <div className="rounded-xl bg-emerald-500/10 px-2.5 py-2">
                        <span className="block text-[9px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                            Protein ({metrics.proteinPct}%)
                        </span>
                        <span className="font-mono text-xs font-extrabold text-foreground">
                            {metrics.proteinGrams}g / day
                        </span>
                    </div>
                    <div className="rounded-xl bg-sky-500/10 px-2.5 py-2">
                        <span className="block text-[9px] font-bold tracking-wider text-sky-700 uppercase dark:text-sky-300">
                            Carbs ({metrics.carbPct}%)
                        </span>
                        <span className="font-mono text-xs font-extrabold text-foreground">
                            {metrics.carbGrams}g / day
                        </span>
                    </div>
                    <div className="rounded-xl bg-amber-500/10 px-2.5 py-2">
                        <span className="block text-[9px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-300">
                            Fats ({metrics.fatPct}%)
                        </span>
                        <span className="font-mono text-xs font-extrabold text-foreground">
                            {metrics.fatGrams}g / day
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
