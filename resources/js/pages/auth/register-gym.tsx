import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { AuthShell } from '@/components/auth/auth-shell';
import {
    CapsLockWarning,
    EmailTypoHint,
    PasswordStrengthMeter,
} from '@/components/auth/auth-ux';
import InputError from '@/components/input-error';
import { BirthdateSelectField } from '@/components/onboarding/member-biometrics-wizard';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Building2,
    Check,
    CheckCircle2,
    Eye,
    EyeOff,
    Globe,
    Image as ImageIcon,
    LoaderCircle,
    Lock,
    Mail,
    MapPin,
    Palette,
    Phone,
    Sparkles,
    Trash2,
    Upload,
    User,
} from 'lucide-react';

type WizardStep = 1 | 2 | 3;

const STEP_LABELS: Record<WizardStep, { title: string; subtitle: string }> = {
    1: {
        title: 'Facility & Portal URL',
        subtitle:
            'Set up your gym identity, currency, and dedicated portal address.',
    },
    2: {
        title: 'Owner Account',
        subtitle: 'Create the primary administrator account for your facility.',
    },
    3: {
        title: 'Personal Branding',
        subtitle:
            'Upload your facility logo and choose a signature color palette for your member portal.',
    },
};

interface BrandPalette {
    id: string;
    name: string;
    primary: string;
    secondary: string;
    surface: string;
}

const BRAND_COLOR_PALETTES: readonly BrandPalette[] = [
    {
        id: 'racing-red',
        name: 'Racing Red',
        primary: '#F01824',
        secondary: '#151515',
        surface: '#FFF1F2',
    },
    {
        id: 'crimson-forge',
        name: 'Crimson Forge',
        primary: '#C9101B',
        secondary: '#27272A',
        surface: '#FEF2F2',
    },
    {
        id: 'electric-sky',
        name: 'Electric Sky',
        primary: '#0EA5E9',
        secondary: '#0F172A',
        surface: '#F0F9FF',
    },
    {
        id: 'emerald-pulse',
        name: 'Emerald Pulse',
        primary: '#10B981',
        secondary: '#064E3B',
        surface: '#ECFDF5',
    },
    {
        id: 'royal-indigo',
        name: 'Royal Indigo',
        primary: '#6366F1',
        secondary: '#1E1B4B',
        surface: '#EEF2FF',
    },
    {
        id: 'solar-amber',
        name: 'Solar Amber',
        primary: '#F59E0B',
        secondary: '#1C1917',
        surface: '#FFFBEB',
    },
    {
        id: 'violet-volt',
        name: 'Violet Volt',
        primary: '#8B5CF6',
        secondary: '#2E1065',
        surface: '#F5F3FF',
    },
    {
        id: 'graphite-steel',
        name: 'Graphite Steel',
        primary: '#18181B',
        secondary: '#52525B',
        surface: '#F4F4F5',
    },
] as const;

const ACCEPTED_LOGO_TYPES = [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml',
];
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

/**
 * Apple Liquid Glass 3-step Gym Onboarding Wizard styled in FitForge Racing Red.
 * Preserves all backend registration fields while adding inline validation,
 * auto-slug suggestion, typo hints, password strength, personal branding, and a live facility preview.
 */
export default function RegisterGym() {
    const [step, setStep] = useState<WizardStep>(1);
    const [slugTouched, setSlugTouched] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);
    const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
    const logoInputRef = useRef<HTMLInputElement>(null);
    const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
    const [isDraggingLogo, setIsDraggingLogo] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        // Step 1: Facility Information
        name: '',
        slug: '',
        currency_symbol: '₹',
        gym_phone: '',
        gym_email: '',
        address: '',

        // Step 2: Owner Account
        owner_name: '',
        owner_email: '',
        password: '',
        password_confirmation: '',
        owner_phone: '',
        owner_birthdate: '',
        owner_gender: 'male',

        // Step 3: Personal Branding
        logo: null as File | null,
        brand_color: '#F01824',
        secondary_color: '#151515',
        min_initial_payment_type: 'percentage',
        min_initial_payment_val: '50',
    });

    useEffect(() => {
        if (!data.logo) {
            setLogoPreviewUrl(null);
            return;
        }
        const objectUrl = URL.createObjectURL(data.logo);
        setLogoPreviewUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [data.logo]);

    const [slugStatus, setSlugStatus] = useState<{
        checking: boolean;
        available: boolean | null;
        message: string;
    }>({
        checking: false,
        available: null,
        message: '',
    });

    // Debounced live availability check for the requested portal slug
    useEffect(() => {
        if (!data.slug || data.slug.length < 3) {
            setSlugStatus({ checking: false, available: null, message: '' });
            return;
        }

        setSlugStatus((prev) => ({ ...prev, checking: true }));

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(
                    `/api/gyms/check-slug?slug=${encodeURIComponent(data.slug)}`,
                );
                const json = await res.json();
                setSlugStatus({
                    checking: false,
                    available: json.available,
                    message: json.message,
                });
            } catch {
                setSlugStatus({
                    checking: false,
                    available: null,
                    message: 'Unable to verify subdomain right now.',
                });
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [data.slug]);

    // Jump back to the earliest step containing server-side validation errors after submit
    useEffect(() => {
        const keys = Object.keys(errors);
        if (keys.length === 0) return;

        const step1Fields = [
            'name',
            'slug',
            'currency_symbol',
            'gym_phone',
            'gym_email',
            'address',
        ];
        const step2Fields = [
            'owner_name',
            'owner_email',
            'password',
            'password_confirmation',
            'owner_phone',
            'owner_birthdate',
            'owner_gender',
        ];
        const step3Fields = ['logo', 'brand_color', 'secondary_color'];

        if (keys.some((k) => step1Fields.includes(k))) {
            setStep(1);
        } else if (keys.some((k) => step2Fields.includes(k))) {
            setStep(2);
        } else if (keys.some((k) => step3Fields.includes(k))) {
            setStep(3);
        }
    }, [errors]);

    const toSlug = (value: string) =>
        value
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 50);

    const handleGymNameChange = (value: string) => {
        setData((prev) => ({
            ...prev,
            name: value,
            slug: slugTouched ? prev.slug : toSlug(value),
        }));
        if (stepErrors.name) {
            setStepErrors((prev) => ({ ...prev, name: '' }));
        }
    };

    const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSlugTouched(true);
        const raw = e.target.value
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, '-')
            .replace(/-+/g, '-');
        setData('slug', raw);
        if (stepErrors.slug) {
            setStepErrors((prev) => ({ ...prev, slug: '' }));
        }
    };

    const handleLogoSelect = (file: File | null) => {
        if (!file) {
            setData('logo', null);
            setStepErrors((prev) => ({ ...prev, logo: '' }));
            if (logoInputRef.current) {
                logoInputRef.current.value = '';
            }
            return;
        }
        if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
            setStepErrors((prev) => ({
                ...prev,
                logo: 'Please upload a PNG, JPG, WebP, or SVG image.',
            }));
            return;
        }
        if (file.size > MAX_LOGO_BYTES) {
            setStepErrors((prev) => ({
                ...prev,
                logo: 'Logo file size must be 2MB or smaller.',
            }));
            return;
        }
        setStepErrors((prev) => ({ ...prev, logo: '' }));
        setData('logo', file);
    };

    const validateStep = (currentStep: WizardStep): boolean => {
        const nextErrors: Record<string, string> = {};

        if (currentStep === 1) {
            if (!data.name.trim()) {
                nextErrors.name = 'Please enter your gym or facility name.';
            }
            if (!data.slug.trim() || data.slug.trim().length < 3) {
                nextErrors.slug =
                    'Please enter a portal slug (at least 3 characters).';
            } else if (slugStatus.available === false) {
                nextErrors.slug =
                    slugStatus.message ||
                    'This portal URL is already taken. Please choose another.';
            }
        } else if (currentStep === 2) {
            if (!data.owner_name.trim()) {
                nextErrors.owner_name = 'Please enter the owner full name.';
            }
            if (!data.owner_email.trim() || !data.owner_email.includes('@')) {
                nextErrors.owner_email =
                    'Please enter a valid owner email address.';
            }
            if (!data.password || data.password.length < 8) {
                nextErrors.password =
                    'Password must be at least 8 characters long.';
            }
            if (data.password !== data.password_confirmation) {
                nextErrors.password_confirmation = 'Passwords do not match.';
            }
        } else if (currentStep === 3) {
            if (
                data.brand_color &&
                !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(
                    data.brand_color.trim(),
                )
            ) {
                nextErrors.brand_color =
                    'Please enter a valid hex color (e.g. #F01824).';
            }
        }

        setStepErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const nextStep = () => {
        if (!validateStep(step)) return;
        setStep((s) => Math.min(3, s + 1) as WizardStep);
    };

    const prevStep = () => {
        setStepErrors({});
        setStep((s) => Math.max(1, s - 1) as WizardStep);
    };

    const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
        if (
            e.key === 'Enter' &&
            step < 3 &&
            (e.target as HTMLElement).tagName !== 'TEXTAREA' &&
            (e.target as HTMLElement).tagName !== 'BUTTON'
        ) {
            e.preventDefault();
            nextStep();
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Never allow submission from Step 1 or Step 2; advance the wizard instead.
        if (step < 3) {
            nextStep();
            return;
        }
        if (!validateStep(1)) {
            setStep(1);
            return;
        }
        if (!validateStep(2)) {
            setStep(2);
            return;
        }
        if (!validateStep(3)) {
            setStep(3);
            return;
        }
        post('/register-gym', { forceFormData: true });
    };

    const fieldError = (name: keyof typeof errors) =>
        stepErrors[name] || errors[name];

    const selectedPalette = BRAND_COLOR_PALETTES.find(
        (p) =>
            p.primary.toUpperCase() === data.brand_color.toUpperCase() &&
            p.secondary.toUpperCase() === data.secondary_color.toUpperCase(),
    );

    const passwordsMatch =
        data.password_confirmation.length > 0 &&
        data.password === data.password_confirmation;

    return (
        <AuthShell
            maxWidthClass="max-w-5xl"
            headerAction={
                <Link
                    href="/login"
                    className="liquid-glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red"
                >
                    Sign in
                </Link>
            }
        >
            <Head title="Register Your Gym — FitForge" />

            <div className="space-y-8">
                {/* Page Title & Stepper */}
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div className="space-y-1.5">
                        <span className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold tracking-wider text-brand-red uppercase">
                            Step {step} of 3 &middot; {STEP_LABELS[step].title}
                        </span>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Set up your gym on FitForge
                        </h1>
                        <p className="max-w-xl text-sm text-muted-foreground">
                            {STEP_LABELS[step].subtitle}
                        </p>
                    </div>

                    {/* Liquid Glass Stepper */}
                    <div className="liquid-glass-pill flex items-center gap-2 rounded-full px-3 py-2">
                        {([1, 2, 3] as WizardStep[]).map((num) => {
                            const isDone = step > num;
                            const isActive = step === num;
                            return (
                                <React.Fragment key={num}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (num < step) {
                                                setStepErrors({});
                                                setStep(num);
                                            }
                                        }}
                                        disabled={num > step}
                                        aria-label={`Step ${num}: ${STEP_LABELS[num].title}`}
                                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all ${
                                            isActive
                                                ? 'liquid-red-button ring-4 ring-brand-red/20'
                                                : isDone
                                                  ? 'bg-emerald-500/18 text-emerald-600 ring-1 ring-emerald-500/40 hover:bg-emerald-500/28 dark:text-emerald-400'
                                                  : 'text-muted-foreground'
                                        }`}
                                    >
                                        {isDone ? (
                                            <Check className="h-4 w-4 stroke-[2.5]" />
                                        ) : (
                                            num
                                        )}
                                    </button>
                                    {num < 3 && (
                                        <div
                                            className={`h-0.5 w-7 rounded-full transition-colors ${
                                                step > num
                                                    ? 'bg-emerald-500/60'
                                                    : 'bg-foreground/12 dark:bg-white/15'
                                            }`}
                                        />
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>

                {/* Two-Column Liquid Glass Layout */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                    <div className="liquid-glass-card rounded-[26px] p-6 sm:p-8 lg:col-span-7">
                        <form
                            onSubmit={handleSubmit}
                            onKeyDown={handleFormKeyDown}
                            className="space-y-6"
                        >
                            {/* STEP 1: FACILITY & PORTAL URL */}
                            {step === 1 && (
                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="gym_name"
                                            className="text-xs font-semibold text-foreground"
                                        >
                                            Facility name *
                                        </Label>
                                        <div className="relative">
                                            <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                id="gym_name"
                                                type="text"
                                                required
                                                autoFocus
                                                placeholder="IronForge Athletic Club"
                                                value={data.name}
                                                onChange={(e) =>
                                                    handleGymNameChange(
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                            />
                                        </div>
                                        <InputError
                                            message={fieldError('name')}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="gym_slug"
                                            className="text-xs font-semibold text-foreground"
                                        >
                                            Portal URL slug *
                                        </Label>
                                        <div className="relative">
                                            <Globe className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                id="gym_slug"
                                                type="text"
                                                required
                                                placeholder="ironforge"
                                                value={data.slug}
                                                onChange={handleSlugChange}
                                                className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-32 pl-10 font-mono text-sm text-foreground lowercase placeholder:text-muted-foreground"
                                            />
                                            <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 font-mono text-xs text-muted-foreground">
                                                .fitforge.app
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                                            <span className="font-mono text-muted-foreground">
                                                https://
                                                <span className="font-semibold text-foreground">
                                                    {data.slug || 'your-gym'}
                                                </span>
                                                .fitforge.app
                                            </span>
                                            {slugStatus.checking && (
                                                <span className="flex items-center gap-1 text-muted-foreground">
                                                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                                                    Checking availability...
                                                </span>
                                            )}
                                            {!slugStatus.checking &&
                                                slugStatus.available ===
                                                    true && (
                                                    <span className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                        Available
                                                    </span>
                                                )}
                                            {!slugStatus.checking &&
                                                slugStatus.available ===
                                                    false && (
                                                    <span className="flex items-center gap-1 font-medium text-brand-red">
                                                        <AlertCircle className="h-3.5 w-3.5" />
                                                        {slugStatus.message}
                                                    </span>
                                                )}
                                        </div>
                                        <InputError
                                            message={fieldError('slug')}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor="currency_symbol"
                                                className="text-xs font-semibold text-foreground"
                                            >
                                                Billing currency *
                                            </Label>
                                            <select
                                                id="currency_symbol"
                                                value={data.currency_symbol}
                                                onChange={(e) =>
                                                    setData(
                                                        'currency_symbol',
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input h-11.5 w-full rounded-[14px] px-3 text-sm text-foreground"
                                            >
                                                <option value="₹">
                                                    ₹ (INR — Indian Rupee)
                                                </option>
                                                <option value="$">
                                                    $ (USD — US Dollar)
                                                </option>
                                                <option value="€">
                                                    € (EUR — Euro)
                                                </option>
                                                <option value="£">
                                                    £ (GBP — British Pound)
                                                </option>
                                                <option value="AED">
                                                    AED (UAE Dirham)
                                                </option>
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor="gym_phone"
                                                className="text-xs font-semibold text-foreground"
                                            >
                                                Front desk phone
                                            </Label>
                                            <div className="relative">
                                                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    id="gym_phone"
                                                    type="text"
                                                    placeholder="+91 98765 43210"
                                                    value={data.gym_phone}
                                                    onChange={(e) =>
                                                        setData(
                                                            'gym_phone',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                                />
                                            </div>
                                            <InputError
                                                message={fieldError(
                                                    'gym_phone',
                                                )}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="gym_email"
                                            className="text-xs font-semibold text-foreground"
                                        >
                                            Facility contact email
                                        </Label>
                                        <div className="relative">
                                            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                id="gym_email"
                                                type="email"
                                                placeholder="frontdesk@ironforge.com"
                                                value={data.gym_email}
                                                onChange={(e) =>
                                                    setData(
                                                        'gym_email',
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                            />
                                        </div>
                                        <EmailTypoHint
                                            email={data.gym_email}
                                            onApply={(corrected) =>
                                                setData('gym_email', corrected)
                                            }
                                        />
                                        <InputError
                                            message={fieldError('gym_email')}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="address"
                                            className="text-xs font-semibold text-foreground"
                                        >
                                            Facility address
                                        </Label>
                                        <div className="relative">
                                            <MapPin className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-muted-foreground" />
                                            <textarea
                                                id="address"
                                                rows={2}
                                                placeholder="Street address, city, postal code"
                                                value={data.address}
                                                onChange={(e) =>
                                                    setData(
                                                        'address',
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input w-full rounded-[14px] py-2.5 pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                            />
                                        </div>
                                        <InputError
                                            message={fieldError('address')}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* STEP 2: OWNER ACCOUNT */}
                            {step === 2 && (
                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="owner_name"
                                            className="text-xs font-semibold text-foreground"
                                        >
                                            Owner full name *
                                        </Label>
                                        <div className="relative">
                                            <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                id="owner_name"
                                                type="text"
                                                required
                                                autoFocus
                                                placeholder="Alex Morgan"
                                                value={data.owner_name}
                                                onChange={(e) =>
                                                    setData(
                                                        'owner_name',
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                            />
                                        </div>
                                        <InputError
                                            message={fieldError('owner_name')}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor="owner_email"
                                                className="text-xs font-semibold text-foreground"
                                            >
                                                Owner email *
                                            </Label>
                                            <div className="relative">
                                                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    id="owner_email"
                                                    type="email"
                                                    required
                                                    placeholder="owner@ironforge.com"
                                                    value={data.owner_email}
                                                    onChange={(e) =>
                                                        setData(
                                                            'owner_email',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                                />
                                            </div>
                                            <EmailTypoHint
                                                email={data.owner_email}
                                                onApply={(corrected) =>
                                                    setData(
                                                        'owner_email',
                                                        corrected,
                                                    )
                                                }
                                            />
                                            <InputError
                                                message={fieldError(
                                                    'owner_email',
                                                )}
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor="owner_phone"
                                                className="text-xs font-semibold text-foreground"
                                            >
                                                Owner phone
                                            </Label>
                                            <div className="relative">
                                                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    id="owner_phone"
                                                    type="text"
                                                    placeholder="+91 98112 23344"
                                                    value={data.owner_phone}
                                                    onChange={(e) =>
                                                        setData(
                                                            'owner_phone',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                                />
                                            </div>
                                            <InputError
                                                message={fieldError(
                                                    'owner_phone',
                                                )}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor="owner_password"
                                                className="text-xs font-semibold text-foreground"
                                            >
                                                Password *
                                            </Label>
                                            <div className="relative">
                                                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    id="owner_password"
                                                    type={
                                                        showPassword
                                                            ? 'text'
                                                            : 'password'
                                                    }
                                                    required
                                                    placeholder="Min. 8 characters"
                                                    value={data.password}
                                                    onChange={(e) =>
                                                        setData(
                                                            'password',
                                                            e.target.value,
                                                        )
                                                    }
                                                    onKeyDown={(e) =>
                                                        setCapsLockOn(
                                                            e.getModifierState(
                                                                'CapsLock',
                                                            ),
                                                        )
                                                    }
                                                    onKeyUp={(e) =>
                                                        setCapsLockOn(
                                                            e.getModifierState(
                                                                'CapsLock',
                                                            ),
                                                        )
                                                    }
                                                    onBlur={() =>
                                                        setCapsLockOn(false)
                                                    }
                                                    className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-11 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setShowPassword(
                                                            (p) => !p,
                                                        )
                                                    }
                                                    aria-label={
                                                        showPassword
                                                            ? 'Hide password'
                                                            : 'Show password'
                                                    }
                                                    tabIndex={-1}
                                                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:text-foreground"
                                                >
                                                    {showPassword ? (
                                                        <EyeOff className="h-4 w-4" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </button>
                                            </div>
                                            <CapsLockWarning
                                                visible={capsLockOn}
                                            />
                                            <InputError
                                                message={fieldError('password')}
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <Label
                                                    htmlFor="owner_password_confirmation"
                                                    className="text-xs font-semibold text-foreground"
                                                >
                                                    Confirm password *
                                                </Label>
                                                {passwordsMatch && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                                        <CheckCircle2 className="h-3 w-3" />
                                                        Matches
                                                    </span>
                                                )}
                                            </div>
                                            <div className="relative">
                                                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    id="owner_password_confirmation"
                                                    type={
                                                        showConfirmPassword
                                                            ? 'text'
                                                            : 'password'
                                                    }
                                                    required
                                                    placeholder="Repeat password"
                                                    value={
                                                        data.password_confirmation
                                                    }
                                                    onChange={(e) =>
                                                        setData(
                                                            'password_confirmation',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-11 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setShowConfirmPassword(
                                                            (p) => !p,
                                                        )
                                                    }
                                                    aria-label={
                                                        showConfirmPassword
                                                            ? 'Hide password'
                                                            : 'Show password'
                                                    }
                                                    tabIndex={-1}
                                                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:text-foreground"
                                                >
                                                    {showConfirmPassword ? (
                                                        <EyeOff className="h-4 w-4" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </button>
                                            </div>
                                            <InputError
                                                message={fieldError(
                                                    'password_confirmation',
                                                )}
                                            />
                                        </div>
                                    </div>

                                    <PasswordStrengthMeter
                                        password={data.password}
                                    />

                                    <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                                        <div>
                                            <Label
                                                htmlFor="owner_gender"
                                                className="mb-1.5 block text-xs font-semibold text-foreground"
                                            >
                                                Owner gender
                                            </Label>
                                            <select
                                                id="owner_gender"
                                                value={data.owner_gender}
                                                onChange={(e) =>
                                                    setData(
                                                        'owner_gender',
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input h-10 w-full rounded-xl px-3 text-xs text-foreground"
                                            >
                                                <option
                                                    value="male"
                                                    className="bg-background text-foreground"
                                                >
                                                    Male
                                                </option>
                                                <option
                                                    value="female"
                                                    className="bg-background text-foreground"
                                                >
                                                    Female
                                                </option>
                                                <option
                                                    value="other"
                                                    className="bg-background text-foreground"
                                                >
                                                    Other
                                                </option>
                                            </select>
                                        </div>
                                        <BirthdateSelectField
                                            value={data.owner_birthdate}
                                            onChange={(val) =>
                                                setData('owner_birthdate', val)
                                            }
                                            label="Owner Birthdate"
                                            surface="glass"
                                            error={fieldError(
                                                'owner_birthdate',
                                            )}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* STEP 3: PERSONAL BRANDING (LOGO & COLOR PALETTE) */}
                            {step === 3 && (
                                <div className="space-y-6">
                                    {/* Facility Logo Upload */}
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <Label
                                                htmlFor="gym_logo_upload"
                                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground"
                                            >
                                                <ImageIcon className="h-3.5 w-3.5 text-brand-red" />
                                                Facility logo
                                            </Label>
                                            <span className="text-[11px] text-muted-foreground">
                                                Optional &middot; PNG, JPG,
                                                WebP, SVG (max 2MB)
                                            </span>
                                        </div>

                                        <input
                                            id="gym_logo_upload"
                                            ref={logoInputRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                            onChange={(e) =>
                                                handleLogoSelect(
                                                    e.target.files?.[0] ?? null,
                                                )
                                            }
                                            className="hidden"
                                        />

                                        <div
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                setIsDraggingLogo(true);
                                            }}
                                            onDragLeave={() =>
                                                setIsDraggingLogo(false)
                                            }
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                setIsDraggingLogo(false);
                                                const dropped =
                                                    e.dataTransfer.files?.[0] ??
                                                    null;
                                                if (dropped) {
                                                    handleLogoSelect(dropped);
                                                }
                                            }}
                                            className={`liquid-glass-subtle rounded-2xl border-2 border-dashed p-4 transition-all ${
                                                isDraggingLogo
                                                    ? 'border-brand-red bg-brand-red/8'
                                                    : 'border-black/12 dark:border-white/15'
                                            }`}
                                        >
                                            {logoPreviewUrl && data.logo ? (
                                                <div className="flex flex-wrap items-center justify-between gap-4">
                                                    <div className="flex min-w-0 items-center gap-3.5">
                                                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-white p-1.5 shadow-sm dark:border-white/15 dark:bg-zinc-900">
                                                            <img
                                                                src={
                                                                    logoPreviewUrl
                                                                }
                                                                alt="Facility logo preview"
                                                                className="h-full w-full object-contain"
                                                            />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-xs font-semibold text-foreground">
                                                                {data.logo.name}
                                                            </p>
                                                            <p className="text-[11px] text-muted-foreground">
                                                                {(
                                                                    data.logo
                                                                        .size /
                                                                    1024
                                                                ).toFixed(
                                                                    1,
                                                                )}{' '}
                                                                KB &middot;
                                                                Ready for portal
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                logoInputRef.current?.click()
                                                            }
                                                            className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red"
                                                        >
                                                            <Upload className="h-3.5 w-3.5" />
                                                            Replace
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleLogoSelect(
                                                                    null,
                                                                )
                                                            }
                                                            aria-label="Remove uploaded logo"
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-black/10 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red dark:border-white/15"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                            Remove
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center justify-between gap-3 py-2 text-center sm:flex-row sm:text-left">
                                                    <div className="flex items-center gap-3.5">
                                                        <div
                                                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-black text-white shadow-sm"
                                                            style={{
                                                                background: `linear-gradient(135deg, ${data.brand_color}, ${data.secondary_color})`,
                                                            }}
                                                        >
                                                            {(data.name || 'FF')
                                                                .trim()
                                                                .substring(0, 2)
                                                                .toUpperCase()}
                                                        </div>
                                                        <div className="space-y-0.5">
                                                            <p className="text-xs font-semibold text-foreground">
                                                                Drop your gym
                                                                logo here or
                                                                browse
                                                            </p>
                                                            <p className="text-[11px] text-muted-foreground">
                                                                Shown on your
                                                                member portal,
                                                                check-in kiosk,
                                                                and digital
                                                                passes.
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            logoInputRef.current?.click()
                                                        }
                                                        className="liquid-glass-pill inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red"
                                                    >
                                                        <Upload className="h-3.5 w-3.5" />
                                                        Upload logo
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        <InputError
                                            message={fieldError('logo')}
                                        />
                                    </div>

                                    {/* Curated Color Palettes */}
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <Label className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                                <Palette className="h-3.5 w-3.5 text-brand-red" />
                                                Brand color palette
                                            </Label>
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                                                <Sparkles className="h-3 w-3 text-brand-red" />
                                                {selectedPalette
                                                    ? selectedPalette.name
                                                    : 'Custom Palette'}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                            {BRAND_COLOR_PALETTES.map(
                                                (palette) => {
                                                    const isSelected =
                                                        selectedPalette?.id ===
                                                        palette.id;
                                                    return (
                                                        <button
                                                            key={palette.id}
                                                            type="button"
                                                            onClick={() =>
                                                                setData(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        brand_color:
                                                                            palette.primary,
                                                                        secondary_color:
                                                                            palette.secondary,
                                                                    }),
                                                                )
                                                            }
                                                            className={`group relative flex cursor-pointer flex-col gap-2 rounded-2xl border p-2.5 text-left transition-all ${
                                                                isSelected
                                                                    ? 'border-brand-red bg-brand-red/8 ring-2 ring-brand-red/25'
                                                                    : 'border-black/10 bg-black/[0.02] hover:border-black/25 dark:border-white/12 dark:bg-white/[0.03] dark:hover:border-white/25'
                                                            }`}
                                                        >
                                                            <div className="flex h-6 w-full overflow-hidden rounded-lg border border-black/10 dark:border-white/10">
                                                                <span
                                                                    className="h-full flex-1"
                                                                    style={{
                                                                        backgroundColor:
                                                                            palette.primary,
                                                                    }}
                                                                />
                                                                <span
                                                                    className="h-full w-1/3"
                                                                    style={{
                                                                        backgroundColor:
                                                                            palette.secondary,
                                                                    }}
                                                                />
                                                                <span
                                                                    className="h-full w-1/5"
                                                                    style={{
                                                                        backgroundColor:
                                                                            palette.surface,
                                                                    }}
                                                                />
                                                            </div>
                                                            <div className="flex items-center justify-between gap-1">
                                                                <span className="truncate text-[11px] font-semibold text-foreground">
                                                                    {
                                                                        palette.name
                                                                    }
                                                                </span>
                                                                {isSelected && (
                                                                    <Check className="h-3 w-3 shrink-0 stroke-[2.5] text-brand-red" />
                                                                )}
                                                            </div>
                                                        </button>
                                                    );
                                                },
                                            )}
                                        </div>

                                        {/* Custom Primary & Accent Color Pickers */}
                                        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                                            <div className="space-y-1">
                                                <Label className="text-[11px] font-medium text-muted-foreground">
                                                    Primary color
                                                </Label>
                                                <div className="liquid-glass-input flex h-10 items-center gap-2.5 rounded-xl px-2.5">
                                                    <input
                                                        type="color"
                                                        value={data.brand_color}
                                                        onChange={(e) =>
                                                            setData(
                                                                'brand_color',
                                                                e.target.value,
                                                            )
                                                        }
                                                        aria-label="Custom primary color picker"
                                                        className="h-6 w-6 cursor-pointer rounded-md border-0 bg-transparent p-0"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={data.brand_color}
                                                        onChange={(e) =>
                                                            setData(
                                                                'brand_color',
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="w-full bg-transparent font-mono text-xs text-foreground uppercase focus:outline-none"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-1">
                                                <Label className="text-[11px] font-medium text-muted-foreground">
                                                    Secondary / dark accent
                                                </Label>
                                                <div className="liquid-glass-input flex h-10 items-center gap-2.5 rounded-xl px-2.5">
                                                    <input
                                                        type="color"
                                                        value={
                                                            data.secondary_color
                                                        }
                                                        onChange={(e) =>
                                                            setData(
                                                                'secondary_color',
                                                                e.target.value,
                                                            )
                                                        }
                                                        aria-label="Custom secondary color picker"
                                                        className="h-6 w-6 cursor-pointer rounded-md border-0 bg-transparent p-0"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={
                                                            data.secondary_color
                                                        }
                                                        onChange={(e) =>
                                                            setData(
                                                                'secondary_color',
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="w-full bg-transparent font-mono text-xs text-foreground uppercase focus:outline-none"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <InputError
                                            message={fieldError('brand_color')}
                                        />
                                    </div>

                                    <div className="rounded-2xl border border-brand-red/25 bg-brand-red/8 px-4 py-3 text-xs text-muted-foreground">
                                        After submission, our onboarding team
                                        reviews your application and activates
                                        your branded portal and check-in tools
                                        within 24 hours. You can update logos
                                        and deposit rules anytime in Facility
                                        Settings.
                                    </div>
                                </div>
                            )}

                            {/* Navigation Footer */}
                            <div className="flex items-center justify-between border-t border-black/[0.06] pt-5 dark:border-white/[0.08]">
                                {step > 1 ? (
                                    <button
                                        key="wizard-back-button"
                                        type="button"
                                        onClick={prevStep}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5"
                                    >
                                        <ArrowLeft className="h-3.5 w-3.5" />
                                        Back
                                    </button>
                                ) : (
                                    <Link
                                        key="wizard-cancel-link"
                                        href="/"
                                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5"
                                    >
                                        <ArrowLeft className="h-3.5 w-3.5" />
                                        Cancel
                                    </Link>
                                )}

                                {step < 3 ? (
                                    <button
                                        key="wizard-continue-button"
                                        type="button"
                                        onClick={nextStep}
                                        className="liquid-red-button inline-flex h-10.5 cursor-pointer items-center gap-2 rounded-[14px] px-5 text-xs font-bold"
                                    >
                                        Continue
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                ) : (
                                    <button
                                        key="wizard-submit-button"
                                        type="submit"
                                        disabled={processing}
                                        className="liquid-red-button inline-flex h-10.5 cursor-pointer items-center gap-2 rounded-[14px] px-6 text-xs font-bold disabled:pointer-events-none disabled:opacity-60"
                                    >
                                        {processing ? (
                                            <>
                                                <Spinner />
                                                Submitting application...
                                            </>
                                        ) : (
                                            <>
                                                Submit application
                                                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    {/* Live Liquid Glass Facility Preview */}
                    <aside className="space-y-4 lg:col-span-5">
                        <div className="liquid-glass-card overflow-hidden rounded-[24px]">
                            <div
                                className="h-2 w-full"
                                style={{
                                    background: `linear-gradient(90deg, ${data.brand_color}, ${data.secondary_color})`,
                                }}
                            />
                            <div className="p-6">
                                <div className="mb-4 flex items-center justify-between">
                                    <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                        Facility Preview
                                    </span>
                                    <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                                        <span
                                            className="h-2 w-2 rounded-full"
                                            style={{
                                                backgroundColor:
                                                    data.brand_color,
                                            }}
                                        />
                                        {data.currency_symbol} Billing
                                    </span>
                                </div>

                                <div className="flex items-center gap-3.5">
                                    {logoPreviewUrl ? (
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-white p-1 shadow-md dark:border-white/15 dark:bg-zinc-900">
                                            <img
                                                src={logoPreviewUrl}
                                                alt="Facility logo preview"
                                                className="h-full w-full object-contain"
                                            />
                                        </div>
                                    ) : (
                                        <div
                                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-base font-black text-white shadow-md"
                                            style={{
                                                background: `linear-gradient(135deg, ${data.brand_color}, ${data.secondary_color})`,
                                            }}
                                        >
                                            {(data.name || 'FF')
                                                .trim()
                                                .substring(0, 2)
                                                .toUpperCase()}
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <h2 className="truncate text-base font-bold text-foreground">
                                            {data.name || 'Your Gym Name'}
                                        </h2>
                                        <p className="truncate font-mono text-xs text-muted-foreground">
                                            https://{data.slug || 'your-gym'}
                                            .fitforge.app
                                        </p>
                                    </div>
                                </div>

                                <dl className="mt-5 space-y-2.5 border-t border-black/[0.06] pt-4 text-xs dark:border-white/[0.08]">
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Owner
                                        </dt>
                                        <dd className="truncate font-medium text-foreground">
                                            {data.owner_name || '—'}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Owner email
                                        </dt>
                                        <dd className="truncate font-medium text-foreground">
                                            {data.owner_email || '—'}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <dt className="text-muted-foreground">
                                            Brand palette
                                        </dt>
                                        <dd className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-foreground">
                                            <span
                                                className="h-3 w-3 rounded-full border border-black/15 dark:border-white/20"
                                                style={{
                                                    backgroundColor:
                                                        data.brand_color,
                                                }}
                                            />
                                            <span
                                                className="h-3 w-3 rounded-full border border-black/15 dark:border-white/20"
                                                style={{
                                                    backgroundColor:
                                                        data.secondary_color,
                                                }}
                                            />
                                            <span>
                                                {selectedPalette
                                                    ? selectedPalette.name
                                                    : data.brand_color.toUpperCase()}
                                            </span>
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </div>

                        <div className="liquid-glass-subtle rounded-[20px] p-5 text-xs text-muted-foreground">
                            <p className="mb-2.5 font-semibold text-foreground">
                                Included with your facility workspace
                            </p>
                            <ul className="space-y-2">
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-red" />
                                    <span>
                                        Dedicated member portal, QR check-in
                                        kiosk, and digital passes
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-red" />
                                    <span>
                                        Staff role controls for managers,
                                        trainers, and front-desk reception
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-red" />
                                    <span>
                                        Automated membership renewals, freezes,
                                        and PDF receipts
                                    </span>
                                </li>
                            </ul>
                        </div>
                    </aside>
                </div>
            </div>
        </AuthShell>
    );
}
