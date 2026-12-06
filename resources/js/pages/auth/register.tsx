import React, { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { AuthShell } from '@/components/auth/auth-shell';
import {
    CapsLockWarning,
    EmailTypoHint,
    PasswordStrengthMeter,
} from '@/components/auth/auth-ux';
import { BrandLogo } from '@/components/brand-logo';
import InputError from '@/components/input-error';
import {
    ActivityGoalAndCaloriePreview,
    BodyMeasurementsFields,
    GenderBirthdateFields,
    INITIAL_MEMBER_ONBOARDING_VALUES,
    MemberWizardStepBar,
    type MemberOnboardingFormValues,
    type WizardStepMeta,
} from '@/components/onboarding/member-biometrics-wizard';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';
import {
    ArrowLeft,
    ArrowRight,
    Building2,
    Check,
    CheckCircle2,
    Eye,
    EyeOff,
    Lock,
    Mail,
    Phone,
    User,
} from 'lucide-react';

type GymOption = {
    id: number;
    name: string;
    slug: string;
    city?: string | null;
};

type Props = {
    passwordRules: string;
    gyms?: GymOption[];
    preselectedGymSlug?: string | null;
};

const REGISTER_STEPS: WizardStepMeta[] = [
    {
        id: 1,
        title: 'Identity & Birthdate',
        subtitle: 'Account credentials & age',
    },
    {
        id: 2,
        title: 'Body Measurements',
        subtitle: 'Height, weight & tape metrics',
    },
    {
        id: 3,
        title: 'Goals & Calorie Plan',
        subtitle: 'Activity level & live macros',
    },
];

/**
 * Interactive 3-step Apple Liquid Glass athlete onboarding registration page.
 * Collects identity, birthday, gender, anthropometrics, activity level, and goals
 * while streaming real-time Mifflin-St Jeor calorie and macro calibration.
 */
export default function Register({
    passwordRules,
    gyms = [],
    preselectedGymSlug = null,
}: Props) {
    const { tenant } = usePage().props as {
        tenant?: { id?: number; name: string; slug: string } | null;
    };

    const preselectedGym =
        gyms.find((g) => g.slug === preselectedGymSlug) ??
        (tenant?.id ? gyms.find((g) => g.id === tenant.id) : undefined);

    const [step, setStep] = useState<number>(1);
    const [stepError, setStepError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        password_confirmation: '',
        gym_id: preselectedGym ? String(preselectedGym.id) : '',
        ...INITIAL_MEMBER_ONBOARDING_VALUES,
    });

    const passwordsMatch =
        data.password_confirmation.length > 0 &&
        data.password === data.password_confirmation;

    const handleOnboardingChange = <K extends keyof MemberOnboardingFormValues>(
        field: K,
        value: MemberOnboardingFormValues[K],
    ) => {
        setData((prev) => ({ ...prev, [field]: value }));
    };

    const validateCurrentStep = (): boolean => {
        setStepError(null);

        if (step === 1) {
            if (!data.name.trim()) {
                setStepError('Please enter your full name.');
                return false;
            }
            if (!data.email.trim() || !data.email.includes('@')) {
                setStepError('Please enter a valid email address.');
                return false;
            }
            if (data.password.length < 8) {
                setStepError('Password must be at least 8 characters.');
                return false;
            }
            if (data.password !== data.password_confirmation) {
                setStepError('Password confirmation does not match.');
                return false;
            }
            if (!data.date_of_birth) {
                setStepError(
                    'Please select your birthday so we can calibrate your metabolic age.',
                );
                return false;
            }
        }

        if (step === 2) {
            const h = Number(data.height_cm);
            const w = Number(data.weight_kg);
            if (!Number.isFinite(h) || h < 90 || h > 260) {
                setStepError('Please provide a valid height (100–250 cm).');
                return false;
            }
            if (!Number.isFinite(w) || w < 25 || w > 350) {
                setStepError('Please provide a valid weight (30–300 kg).');
                return false;
            }
        }

        return true;
    };

    const handleNext = () => {
        if (!validateCurrentStep()) return;
        setStep((s) => Math.min(3, s + 1));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (step < 3) {
            handleNext();
            return;
        }

        post(store.url(), {
            preserveScroll: true,
        });
    };

    return (
        <AuthShell
            maxWidthClass="max-w-3xl"
            headerAction={
                <Link
                    href={login()}
                    className="liquid-glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red"
                >
                    Sign in
                </Link>
            }
        >
            <Head
                title={
                    tenant
                        ? `Create account — ${tenant.name}`
                        : 'Create athlete profile — FitForge'
                }
            />

            <div className="liquid-glass-card rounded-[26px] p-6 sm:p-8">
                {/* Segmented Pill Switcher */}
                <div className="liquid-glass-pill mx-auto mb-6 grid max-w-sm grid-cols-2 rounded-2xl p-1">
                    <Link
                        href={login()}
                        className="rounded-xl py-2 text-center text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                    >
                        Sign in
                    </Link>
                    <span className="rounded-xl bg-white py-2 text-center text-xs font-bold text-foreground shadow-sm dark:bg-white/12 dark:text-white">
                        Create account
                    </span>
                </div>

                <div className="mb-5 space-y-1">
                    {!tenant && (
                        <div className="mb-1.5 inline-flex items-center gap-2">
                            <BrandLogo
                                variant="symbol"
                                size="xs"
                                className="h-4 w-auto"
                            />
                            <span className="text-[11px] font-bold tracking-widest text-brand-red uppercase">
                                FitForge Athlete Onboarding
                            </span>
                        </div>
                    )}
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                        Build your fitness &amp; nutrition profile
                    </h1>
                    <p className="text-xs text-muted-foreground sm:text-sm">
                        {tenant
                            ? `Complete your biometrics to unlock calibrated training & calorie tracking at ${tenant.name}.`
                            : 'Complete your measurements and goals once so every matrix, macro target, and training split starts calibrated.'}
                    </p>
                </div>

                <MemberWizardStepBar
                    steps={REGISTER_STEPS}
                    currentStep={step}
                    onStepClick={(s) => {
                        setStepError(null);
                        setStep(s);
                    }}
                    surface="glass"
                />

                {(stepError || Object.keys(errors).length > 0) && (
                    <div className="mb-4 rounded-xl border border-brand-red/35 bg-brand-red/10 px-3.5 py-2.5 text-xs font-medium text-brand-red">
                        {stepError ||
                            Object.values(errors)[0] ||
                            'Please review highlighted fields.'}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {step === 1 && (
                        <div className="animate-in space-y-4 duration-200 fade-in">
                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="name"
                                        className="text-xs font-semibold text-foreground"
                                    >
                                        Full name *
                                    </Label>
                                    <div className="relative">
                                        <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            id="name"
                                            type="text"
                                            required
                                            autoFocus
                                            autoComplete="name"
                                            value={data.name}
                                            onChange={(e) =>
                                                setData('name', e.target.value)
                                            }
                                            placeholder="Alex Morgan"
                                            className="liquid-glass-input h-11 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                        />
                                    </div>
                                    <InputError message={errors.name} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="phone"
                                        className="text-xs font-semibold text-foreground"
                                    >
                                        Phone number
                                    </Label>
                                    <div className="relative">
                                        <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            id="phone"
                                            type="tel"
                                            autoComplete="tel"
                                            value={data.phone}
                                            onChange={(e) =>
                                                setData('phone', e.target.value)
                                            }
                                            placeholder="+91 98765 43210"
                                            className="liquid-glass-input h-11 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                        />
                                    </div>
                                    <InputError message={errors.phone} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="email"
                                        className="text-xs font-semibold text-foreground"
                                    >
                                        Email address *
                                    </Label>
                                    <div className="relative">
                                        <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            id="email"
                                            type="email"
                                            required
                                            autoComplete="email"
                                            value={data.email}
                                            onChange={(e) =>
                                                setData('email', e.target.value)
                                            }
                                            placeholder="you@example.com"
                                            className="liquid-glass-input h-11 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                        />
                                    </div>
                                    <EmailTypoHint
                                        email={data.email}
                                        onApply={(val) => setData('email', val)}
                                    />
                                    <InputError message={errors.email} />
                                </div>

                                {gyms.length > 0 && !tenant && (
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="gym_id"
                                            className="text-xs font-semibold text-foreground"
                                        >
                                            Home gym facility (Optional)
                                        </Label>
                                        <select
                                            id="gym_id"
                                            value={data.gym_id}
                                            onChange={(e) =>
                                                setData(
                                                    'gym_id',
                                                    e.target.value,
                                                )
                                            }
                                            className="liquid-glass-input h-11 w-full rounded-[14px] px-3.5 text-sm text-foreground"
                                        >
                                            <option
                                                value=""
                                                className="bg-background text-foreground"
                                            >
                                                Choose a gym later
                                            </option>
                                            {gyms.map((g) => (
                                                <option
                                                    key={g.id}
                                                    value={g.id}
                                                    className="bg-background text-foreground"
                                                >
                                                    {g.name}
                                                    {g.city
                                                        ? ` — ${g.city}`
                                                        : ''}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>

                            <GenderBirthdateFields
                                values={data}
                                onChange={handleOnboardingChange}
                                surface="glass"
                                errors={errors}
                            />

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="password"
                                        className="text-xs font-semibold text-foreground"
                                    >
                                        Password *
                                    </Label>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            id="password"
                                            type={
                                                showPassword
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            required
                                            autoComplete="new-password"
                                            value={data.password}
                                            onChange={(e) =>
                                                setData(
                                                    'password',
                                                    e.target.value,
                                                )
                                            }
                                            onKeyUp={(e) =>
                                                setCapsLockOn(
                                                    e.getModifierState(
                                                        'CapsLock',
                                                    ),
                                                )
                                            }
                                            placeholder="Create a strong password"
                                            passwordrules={passwordRules}
                                            className="liquid-glass-input h-11 w-full rounded-[14px] pr-11 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword((p) => !p)
                                            }
                                            aria-label={
                                                showPassword
                                                    ? 'Hide password'
                                                    : 'Show password'
                                            }
                                            tabIndex={-1}
                                            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-4 w-4" />
                                            ) : (
                                                <Eye className="h-4 w-4" />
                                            )}
                                        </button>
                                    </div>
                                    <PasswordStrengthMeter
                                        password={data.password}
                                    />
                                    <CapsLockWarning visible={capsLockOn} />
                                    <InputError message={errors.password} />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label
                                            htmlFor="password_confirmation"
                                            className="text-xs font-semibold text-foreground"
                                        >
                                            Confirm password *
                                        </Label>
                                        {passwordsMatch && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                                <CheckCircle2 className="h-3 w-3" />
                                                Match
                                            </span>
                                        )}
                                    </div>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            id="password_confirmation"
                                            type={
                                                showConfirm
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            required
                                            autoComplete="new-password"
                                            value={data.password_confirmation}
                                            onChange={(e) =>
                                                setData(
                                                    'password_confirmation',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Repeat your password"
                                            passwordrules={passwordRules}
                                            className="liquid-glass-input h-11 w-full rounded-[14px] pr-11 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowConfirm((p) => !p)
                                            }
                                            aria-label={
                                                showConfirm
                                                    ? 'Hide password'
                                                    : 'Show password'
                                            }
                                            tabIndex={-1}
                                            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                                        >
                                            {showConfirm ? (
                                                <EyeOff className="h-4 w-4" />
                                            ) : (
                                                <Eye className="h-4 w-4" />
                                            )}
                                        </button>
                                    </div>
                                    <InputError
                                        message={errors.password_confirmation}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="animate-in duration-200 fade-in">
                            <BodyMeasurementsFields
                                values={data}
                                onChange={handleOnboardingChange}
                                surface="glass"
                                errors={errors}
                            />
                        </div>
                    )}

                    {step === 3 && (
                        <div className="animate-in duration-200 fade-in">
                            <ActivityGoalAndCaloriePreview
                                values={data}
                                onChange={handleOnboardingChange}
                                surface="glass"
                            />
                        </div>
                    )}

                    {/* Interactive Wizard Footer */}
                    <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                        {step > 1 ? (
                            <button
                                key="register-back-btn"
                                type="button"
                                onClick={() => {
                                    setStepError(null);
                                    setStep((s) => Math.max(1, s - 1));
                                }}
                                className="liquid-glass-pill inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-[14px] px-4 text-xs font-bold text-foreground transition-colors hover:border-brand-red/35"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                <span>Back</span>
                            </button>
                        ) : (
                            <span className="text-[11px] font-medium text-muted-foreground">
                                Step 1 of 3 • Calibrated onboarding
                            </span>
                        )}

                        {step < 3 ? (
                            <button
                                key="register-next-btn"
                                type="button"
                                onClick={handleNext}
                                className="liquid-red-button inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] px-6 text-sm font-bold"
                            >
                                <span>Continue</span>
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        ) : (
                            <button
                                key="register-submit-btn"
                                type="submit"
                                data-test="register-user-button"
                                disabled={processing}
                                className="liquid-red-button inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] px-6 text-sm font-bold disabled:pointer-events-none disabled:opacity-60"
                            >
                                {processing ? (
                                    <>
                                        <Spinner />
                                        <span>Creating profile...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>
                                            Complete &amp; Create Account
                                        </span>
                                        <Check className="h-4 w-4 stroke-[3]" />
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </form>

                {!tenant && (
                    <div className="mt-6 border-t border-black/[0.06] pt-4 text-center text-xs text-muted-foreground dark:border-white/[0.08]">
                        <p className="flex items-center justify-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-brand-red" />
                            <span>Opening or managing a gym?</span>
                            <Link
                                href="/register-gym"
                                className="font-semibold text-foreground underline-offset-4 transition-colors hover:text-brand-red hover:underline"
                            >
                                Register your facility
                            </Link>
                        </p>
                    </div>
                )}
            </div>
        </AuthShell>
    );
}
