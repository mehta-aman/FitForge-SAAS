import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    ActivityGoalAndCaloriePreview,
    BodyMeasurementsFields,
    GenderBirthdateFields,
    INITIAL_MEMBER_ONBOARDING_VALUES,
    MemberWizardStepBar,
    type MemberOnboardingFormValues,
    type WizardStepMeta,
} from '@/components/onboarding/member-biometrics-wizard';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { ArrowLeft, ArrowRight, Check, KeyRound } from 'lucide-react';
import type { PackageItem } from '@/types/dashboard';

interface AddMemberSheetProps {
    isOpen: boolean;
    onClose: () => void;
    packages: PackageItem[];
    currencySymbol?: string;
    trainers?: Array<{ id: number; name: string }>;
}

const DEFAULT_MEMBER_PASSWORD = 'welcome@123';

const STAFF_MEMBER_STEPS: WizardStepMeta[] = [
    {
        id: 1,
        title: 'Identity & Auth',
        subtitle: 'Name, contact & birthday',
    },
    {
        id: 2,
        title: 'Biometrics & Goals',
        subtitle: 'Measurements & live calories',
    },
    {
        id: 3,
        title: 'Coach & Package',
        subtitle: 'Plan assignment & deposit',
    },
];

export function AddMemberSheet({
    isOpen,
    onClose,
    packages = [],
    currencySymbol = '₹',
    trainers = [],
}: AddMemberSheetProps) {
    const [step, setStep] = useState(1);
    const [stepError, setStepError] = useState<string | null>(null);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState(DEFAULT_MEMBER_PASSWORD);
    const [onboarding, setOnboarding] = useState<MemberOnboardingFormValues>({
        ...INITIAL_MEMBER_ONBOARDING_VALUES,
    });
    const [trainerId, setTrainerId] = useState('');
    const [packageId, setPackageId] = useState('');
    const [deposit, setDeposit] = useState('');
    const [method, setMethod] = useState<
        'Cash' | 'Card' | 'UPI' | 'Bank Transfer'
    >('Cash');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleOnboardingChange = <K extends keyof MemberOnboardingFormValues>(
        field: K,
        value: MemberOnboardingFormValues[K],
    ) => {
        setOnboarding((prev) => ({ ...prev, [field]: value }));
    };

    const resetForm = () => {
        setStep(1);
        setStepError(null);
        setName('');
        setEmail('');
        setPhone('');
        setPassword(DEFAULT_MEMBER_PASSWORD);
        setOnboarding({ ...INITIAL_MEMBER_ONBOARDING_VALUES });
        setTrainerId('');
        setPackageId('');
        setDeposit('');
    };

    const validateStep = (): boolean => {
        setStepError(null);
        if (step === 1) {
            if (!name.trim()) {
                setStepError('Member full legal name is required.');
                return false;
            }
            if (!email.trim() || !email.includes('@')) {
                setStepError('Valid member email address is required.');
                return false;
            }
            if (!phone.trim()) {
                setStepError('Member mobile phone is required.');
                return false;
            }
        }
        if (step === 3 && !packageId) {
            setStepError('Please select a membership plan to continue.');
            return false;
        }
        return true;
    };

    const handleNext = () => {
        if (!validateStep()) return;
        setStep((s) => Math.min(3, s + 1));
    };

    const handleSubmit = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (step < 3) {
            handleNext();
            return;
        }
        if (isSubmitting || !validateStep()) return;

        setIsSubmitting(true);
        router.post(
            '/api/members',
            {
                name,
                email,
                phone,
                password: password.trim() || DEFAULT_MEMBER_PASSWORD,
                gender: onboarding.gender,
                date_of_birth: onboarding.date_of_birth || undefined,
                unit_preference: onboarding.unit_preference,
                height_cm: onboarding.height_cm
                    ? Number(onboarding.height_cm)
                    : undefined,
                weight_kg: onboarding.weight_kg
                    ? Number(onboarding.weight_kg)
                    : undefined,
                height: onboarding.height_cm
                    ? `${onboarding.height_cm} cm`
                    : undefined,
                weight: onboarding.weight_kg
                    ? `${onboarding.weight_kg} kg`
                    : undefined,
                target_weight: onboarding.target_weight
                    ? Number(onboarding.target_weight)
                    : undefined,
                target_date: onboarding.target_date || undefined,
                body_fat_percentage: onboarding.body_fat_percentage
                    ? Number(onboarding.body_fat_percentage)
                    : undefined,
                chest_cm: onboarding.chest_cm
                    ? Number(onboarding.chest_cm)
                    : undefined,
                waist_cm: onboarding.waist_cm
                    ? Number(onboarding.waist_cm)
                    : undefined,
                hips_cm: onboarding.hips_cm
                    ? Number(onboarding.hips_cm)
                    : undefined,
                arms_cm: onboarding.arms_cm
                    ? Number(onboarding.arms_cm)
                    : undefined,
                thighs_cm: onboarding.thighs_cm
                    ? Number(onboarding.thighs_cm)
                    : undefined,
                fitness_goals: onboarding.fitness_goals || undefined,
                activity_level: onboarding.activity_level || undefined,
                emergency_contact_name:
                    onboarding.emergency_contact_name || undefined,
                emergency_contact_phone:
                    onboarding.emergency_contact_phone || undefined,
                medical_conditions: onboarding.medical_conditions || undefined,
                city: onboarding.city || undefined,
                trainer_id: trainerId ? Number(trainerId) : undefined,
                package_id: Number(packageId),
                paid_amount: deposit !== '' ? Number(deposit) : undefined,
                payment_method: method,
            },
            {
                onSuccess: () => {
                    setIsSubmitting(false);
                    resetForm();
                    onClose();
                },
                onError: () => setIsSubmitting(false),
            },
        );
    };

    const selectedPkg = packages.find((p: any) => p.id === Number(packageId));
    const pkgPrice = Number(
        selectedPkg?.price || (selectedPkg as any)?.package_price || 0,
    );
    const minDeposit = Math.round(pkgPrice * 0.5);
    const calculatedDue = Math.max(0, pkgPrice - (Number(deposit) || 0));

    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title="Register New Gym Member"
            description="Complete athlete biometrics, nutrition baseline, unique FF-ID, and pass enrollment."
            footer={
                <div className="flex w-full items-center justify-between gap-2">
                    {step > 1 ? (
                        <SquircleButton
                            key="staff-member-back"
                            variant="ghost"
                            icon={ArrowLeft}
                            onClick={() => {
                                setStepError(null);
                                setStep((s) => Math.max(1, s - 1));
                            }}
                        >
                            Back
                        </SquircleButton>
                    ) : (
                        <SquircleButton
                            key="staff-member-cancel"
                            variant="ghost"
                            onClick={onClose}
                        >
                            Cancel
                        </SquircleButton>
                    )}

                    {step < 3 ? (
                        <SquircleButton
                            key="staff-member-next"
                            variant="gold"
                            icon={ArrowRight}
                            onClick={handleNext}
                        >
                            Continue
                        </SquircleButton>
                    ) : (
                        <SquircleButton
                            key="staff-member-submit"
                            variant="gold"
                            icon={Check}
                            disabled={isSubmitting}
                            onClick={() => handleSubmit()}
                        >
                            {isSubmitting
                                ? 'Registering...'
                                : 'Register & Issue Pass'}
                        </SquircleButton>
                    )}
                </div>
            }
        >
            <MemberWizardStepBar
                steps={STAFF_MEMBER_STEPS}
                currentStep={step}
                onStepClick={(s) => {
                    setStepError(null);
                    setStep(s);
                }}
                surface="workspace"
            />

            {stepError && (
                <div className="mb-3 rounded-[8px] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">
                    {stepError}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                {step === 1 && (
                    <div className="space-y-3.5">
                        <div>
                            <label className="mb-1 block font-medium text-muted-foreground">
                                Full Legal Name *
                            </label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Aman Mehta"
                                className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block font-medium text-muted-foreground">
                                    Email Address *
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="member@example.com"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block font-medium text-muted-foreground">
                                    Mobile Phone *
                                </label>
                                <input
                                    type="tel"
                                    required
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+91 98765 43210"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                                />
                            </div>
                        </div>

                        <GenderBirthdateFields
                            values={onboarding}
                            onChange={handleOnboardingChange}
                            surface="workspace"
                        />

                        {/* Default Login Password Notice & Input */}
                        <div className="space-y-1.5 rounded-[8px] border border-brand-gold/30 bg-brand-gold/5 p-3">
                            <div className="flex items-center justify-between">
                                <label className="flex items-center gap-1.5 font-semibold text-foreground">
                                    <KeyRound className="h-3.5 w-3.5 text-brand-gold" />
                                    <span>Member Login Password</span>
                                </label>
                                <span className="rounded bg-brand-gold/15 px-2 py-0.5 font-mono text-[10px] font-bold text-brand-gold">
                                    Default: welcome@123
                                </span>
                            </div>
                            <input
                                type="text"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder={DEFAULT_MEMBER_PASSWORD}
                                className="w-full rounded-[8px] border border-border bg-background px-3 py-1.5 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                            />
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-4">
                        <BodyMeasurementsFields
                            values={onboarding}
                            onChange={handleOnboardingChange}
                            surface="workspace"
                        />
                        <ActivityGoalAndCaloriePreview
                            values={onboarding}
                            onChange={handleOnboardingChange}
                            surface="workspace"
                        />
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-3.5">
                        {trainers.length > 0 && (
                            <div>
                                <label className="mb-1 block font-medium text-muted-foreground">
                                    Assigned Dedicated Trainer (Optional)
                                </label>
                                <select
                                    value={trainerId}
                                    onChange={(e) =>
                                        setTrainerId(e.target.value)
                                    }
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                                >
                                    <option value="">
                                        -- No Trainer Assigned --
                                    </option>
                                    {trainers.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div>
                            <label className="mb-1 block font-medium text-muted-foreground">
                                Select Membership Plan *
                            </label>
                            <select
                                required
                                value={packageId}
                                onChange={(e) => {
                                    setPackageId(e.target.value);
                                    const selected = packages.find(
                                        (p: any) =>
                                            p.id === Number(e.target.value),
                                    );
                                    if (selected) {
                                        const price =
                                            (selected as any).package_price ||
                                            selected.price;
                                        setDeposit(String(price));
                                    }
                                }}
                                className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                            >
                                <option value="">
                                    -- Choose Membership Package --
                                </option>
                                {packages.map((pkg: any) => (
                                    <option key={pkg.id} value={pkg.id}>
                                        {pkg.name || pkg.package_name} —{' '}
                                        {currencySymbol}
                                        {Number(
                                            pkg.price || pkg.package_price,
                                        ).toLocaleString()}{' '}
                                        ({pkg.duration_days} Days)
                                    </option>
                                ))}
                            </select>
                        </div>

                        {packageId && (
                            <div className="space-y-2 rounded-[8px] border border-border bg-muted/40 p-3.5">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">
                                        Package Net Total:
                                    </span>
                                    <span className="font-mono font-bold text-foreground">
                                        {currencySymbol}
                                        {pkgPrice.toLocaleString()}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">
                                        Rule C Policy Requirement:
                                    </span>
                                    <span className="font-semibold text-brand-gold">
                                        Min 50% Deposit ({currencySymbol}
                                        {minDeposit.toLocaleString()})
                                    </span>
                                </div>
                                <div>
                                    <label className="mb-1 block font-medium text-muted-foreground">
                                        Initial Collected Deposit (
                                        {currencySymbol})
                                    </label>
                                    <input
                                        type="number"
                                        value={deposit}
                                        onChange={(e) =>
                                            setDeposit(e.target.value)
                                        }
                                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground focus:border-brand-gold focus:outline-none"
                                    />
                                </div>
                                <div className="flex items-center justify-between border-t border-border pt-1 text-xs">
                                    <span className="text-muted-foreground">
                                        Calculated Remaining Balance Due:
                                    </span>
                                    <span className="font-mono font-bold text-red-500">
                                        {currencySymbol}
                                        {calculatedDue.toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="mb-1 block font-medium text-muted-foreground">
                                Deposit Payment Method
                            </label>
                            <div className="grid grid-cols-4 gap-2">
                                {(
                                    [
                                        'Cash',
                                        'UPI',
                                        'Card',
                                        'Bank Transfer',
                                    ] as const
                                ).map((m) => (
                                    <button
                                        key={m}
                                        type="button"
                                        onClick={() => setMethod(m)}
                                        className={`cursor-pointer rounded-[6px] border py-2 text-xs font-semibold transition-all ${
                                            method === m
                                                ? 'border-brand-gold bg-brand-gold/15 font-bold text-brand-gold'
                                                : 'border-border bg-card text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </form>
        </ModalSheet>
    );
}
