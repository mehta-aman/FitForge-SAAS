import React, { useEffect, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { BrandLogo } from '@/components/brand-logo';
import { GymLogo, useGymFavicon } from '@/components/gym-logo';
import {
    ActivityGoalAndCaloriePreview,
    BodyMeasurementsFields,
    GenderBirthdateFields,
    INITIAL_MEMBER_ONBOARDING_VALUES,
    MemberWizardStepBar,
    type MemberOnboardingFormValues,
    type WizardStepMeta,
} from '@/components/onboarding/member-biometrics-wizard';
import {
    PageTransition,
    ScrollReveal,
    StaggerContainer,
    StaggerItem,
} from '@/components/ui/animated';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
    ArrowLeft,
    ArrowRight,
    Building2,
    CalendarClock,
    Check,
    CreditCard,
    Dumbbell,
    LoaderCircle,
    Mail,
    MapPin,
    MonitorPlay,
    Phone,
    QrCode,
    Shield,
    Sparkles,
    X,
} from 'lucide-react';

interface PackageItem {
    id: number;
    name: string;
    package_type: string;
    duration_days: number;
    price: number;
    price_formatted: string;
    description?: string;
    min_initial_required: number;
}

interface TrainerItem {
    id: number;
    name: string;
    job_title: string;
    specialization: string;
    bio: string;
    hourly_rate: number;
    avatar_url?: string;
}

interface FacilityHour {
    days: string;
    hours: string;
    peak: string;
}

interface Props {
    gym: {
        id: number;
        name: string;
        slug: string;
        brand_color: string;
        currency_symbol: string;
        logo_url?: string;
        secondary_logo_url?: string;
        favicon_url?: string;
        address: string;
        phone: string;
        email: string;
        status: string;
        min_initial_payment_type: string;
        min_initial_payment_val: number;
    };
    packages: PackageItem[];
    trainers: TrainerItem[];
    amenities: string[];
    facilityHours: FacilityHour[];
}

export default function GymPortal({
    gym,
    packages,
    trainers,
    amenities,
    facilityHours,
}: Props) {
    const { auth, flash } = usePage().props as {
        auth?: { user?: { id: number; name: string } | null } | null;
        flash?: { success?: string; error?: string };
    };

    const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(
        null,
    );
    const [enrollModalOpen, setEnrollModalOpen] = useState(false);
    const [requestAccessOpen, setRequestAccessOpen] = useState(false);

    const {
        data: accessData,
        setData: setAccessData,
        post: postAccess,
        processing: accessProcessing,
        errors: accessErrors,
        reset: resetAccess,
    } = useForm({
        name: '',
        email: '',
        phone: '',
        preferred_time: 'Morning (06:00 AM - 10:00 AM)',
        fitness_goal: 'General Fitness & Muscle Tone',
    });

    const handleAccessSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        postAccess(`/gym/${gym.slug}/request-access`, {
            onSuccess: () => {
                setRequestAccessOpen(false);
                resetAccess();
            },
        });
    };

    const PORTAL_ENROLL_STEPS: WizardStepMeta[] = [
        {
            id: 1,
            title: 'Identity & Account',
            subtitle: 'Contact, birthdate & password',
        },
        {
            id: 2,
            title: 'Biometrics & Plan',
            subtitle: 'Measurements & live calories',
        },
        {
            id: 3,
            title: 'Pass Activation',
            subtitle: 'Initial deposit & confirmation',
        },
    ];

    const [enrollStep, setEnrollStep] = useState(1);
    const [enrollStepError, setEnrollStepError] = useState<string | null>(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        phone: '',
        package_id: '',
        initial_deposit: '',
        payment_method: 'UPI',
        ...INITIAL_MEMBER_ONBOARDING_VALUES,
    });

    const handleEnrollOnboardingChange = <
        K extends keyof MemberOnboardingFormValues,
    >(
        field: K,
        value: MemberOnboardingFormValues[K],
    ) => {
        setData((prev) => ({ ...prev, [field]: value }));
    };

    const openEnrollment = (pkg: PackageItem) => {
        setSelectedPackage(pkg);
        setEnrollStep(1);
        setEnrollStepError(null);
        setData({
            ...data,
            package_id: String(pkg.id),
            initial_deposit: String(pkg.price),
        });
        setEnrollModalOpen(true);
    };

    const validateEnrollStep = (): boolean => {
        setEnrollStepError(null);
        if (enrollStep === 1) {
            if (!data.name.trim()) {
                setEnrollStepError('Full name is required.');
                return false;
            }
            if (!data.email.trim() || !data.email.includes('@')) {
                setEnrollStepError('A valid email address is required.');
                return false;
            }
            if (data.password.length < 8) {
                setEnrollStepError('Password must be at least 8 characters.');
                return false;
            }
            if (data.password !== data.password_confirmation) {
                setEnrollStepError('Password confirmation does not match.');
                return false;
            }
            if (!data.date_of_birth) {
                setEnrollStepError(
                    'Please enter your birthday to calibrate your metrics.',
                );
                return false;
            }
        }
        return true;
    };

    const handleEnrollNext = () => {
        if (!validateEnrollStep()) return;
        setEnrollStep((s) => Math.min(3, s + 1));
    };

    const handleEnrollSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (enrollStep < 3) {
            handleEnrollNext();
            return;
        }
        post(`/gym/${gym.slug}/join`, {
            onSuccess: () => {
                setEnrollModalOpen(false);
                setEnrollStep(1);
                reset();
            },
        });
    };

    useEffect(() => {
        if (!enrollModalOpen && !requestAccessOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setEnrollModalOpen(false);
                setRequestAccessOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [enrollModalOpen, requestAccessOpen]);

    const currency = gym.currency_symbol || '₹';
    useGymFavicon(gym.favicon_url);

    return (
        <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#EDEDEF] text-foreground antialiased selection:bg-brand-red/20 selection:text-foreground dark:bg-[#080808]">
            <Head
                title={`${gym.name} — Official Athletic Portal & Membership Passes`}
            />

            {/* Atmospheric Refractive Canvas Behind Apple Liquid Glass Surfaces */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 overflow-hidden"
            >
                <div className="absolute -top-48 left-1/2 h-[540px] w-[860px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(240,24,36,0.22)_0%,rgba(201,16,27,0.08)_45%,transparent_72%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(240,24,36,0.28)_0%,rgba(201,16,27,0.1)_45%,transparent_72%)]" />
                <div className="absolute top-1/3 -left-36 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(240,24,36,0.12)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(240,24,36,0.16)_0%,transparent_70%)]" />
                <div className="absolute top-2/3 -right-28 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(191,192,194,0.34)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(255,255,255,0.06)_0%,transparent_70%)]" />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.026)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.026)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)] bg-[size:44px_44px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.032)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.032)_1px,transparent_1px)]" />
            </div>

            {/* Fixed Floating Apple Liquid Glass Navigation Bar (outside PageTransition so fixed stays pinned) */}
            <header className="fixed inset-x-0 top-3 z-50 mx-auto w-full max-w-7xl px-3 sm:top-4 sm:px-6 lg:px-8">
                <div className="liquid-glass-nav flex h-14 items-center justify-between gap-2 rounded-full px-3 transition-all sm:h-[70px] sm:gap-3 sm:px-6">
                    {/* Facility Brand Identity */}
                    <Link
                        href={`/gym/${gym.slug}`}
                        className="group flex min-w-0 flex-1 items-center gap-2 focus:outline-none sm:flex-initial sm:gap-3"
                    >
                        <GymLogo
                            gym={gym}
                            size="sm"
                            className="h-7 w-auto max-w-[48px] shrink-0 transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:max-w-[130px]"
                            fallback={
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF2A36] to-[#C9101B] text-white shadow-[0_6px_16px_-4px_rgba(240,24,36,0.55)] sm:h-9 sm:w-9">
                                    <Dumbbell className="h-4 w-4 sm:h-5 sm:w-5" />
                                </div>
                            }
                        />
                        <div className="min-w-0 flex-1 sm:flex-initial">
                            <div className="truncate font-mono text-[13px] font-black tracking-tight text-foreground uppercase sm:text-base">
                                {gym.name}
                            </div>
                            <div className="hidden truncate font-mono text-[10px] font-bold tracking-wider text-brand-red uppercase sm:block">
                                {gym.slug}.fitforge.app
                            </div>
                        </div>
                    </Link>

                    {/* Clean Inline Navigation Menu */}
                    <nav className="hidden items-center gap-1.5 text-[13px] font-semibold text-muted-foreground md:flex">
                        <a
                            href="#packages"
                            className="rounded-full px-3.5 py-2 transition-all hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.08]"
                        >
                            Membership Plans
                        </a>
                        {trainers.length > 0 && (
                            <a
                                href="#coaches"
                                className="rounded-full px-3.5 py-2 transition-all hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.08]"
                            >
                                Coaches
                            </a>
                        )}
                        <a
                            href="#amenities"
                            className="rounded-full px-3.5 py-2 transition-all hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.08]"
                        >
                            Amenities
                        </a>
                        <a
                            href="#schedule"
                            className="rounded-full px-3.5 py-2 transition-all hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.08]"
                        >
                            Hours
                        </a>
                        <Link
                            href={`/kiosk/${gym.slug}`}
                            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 transition-all hover:bg-brand-red/10 hover:text-brand-red"
                        >
                            <QrCode className="h-4 w-4 text-brand-red" />
                            <span>Kiosk</span>
                        </Link>
                    </nav>

                    {/* Action Controls */}
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                        <ThemeToggle variant="compact" />

                        {auth?.user ? (
                            <Link href="/dashboard">
                                <span className="liquid-red-button inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold sm:h-10 sm:px-5 sm:text-[13px]">
                                    <span className="sm:hidden">Console</span>
                                    <span className="hidden sm:inline">
                                        Open Console
                                    </span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                            </Link>
                        ) : (
                            <>
                                <Link href="/login">
                                    <span className="liquid-glass-pill inline-flex h-9 items-center rounded-full px-3 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red sm:h-10 sm:px-4 sm:text-[13px]">
                                        <span className="sm:hidden">
                                            Sign In
                                        </span>
                                        <span className="hidden sm:inline">
                                            Member Sign In
                                        </span>
                                    </span>
                                </Link>

                                {packages.length > 0 ? (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            openEnrollment(packages[0])
                                        }
                                        className="liquid-red-button hidden h-10 cursor-pointer items-center gap-1.5 rounded-full px-5 text-[13px] font-bold sm:inline-flex"
                                    >
                                        <span>Join Now</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setRequestAccessOpen(true)
                                        }
                                        className="liquid-red-button hidden h-10 cursor-pointer items-center gap-1.5 rounded-full px-5 text-[13px] font-bold sm:inline-flex"
                                    >
                                        <span>Trial Pass</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </header>

            <PageTransition className="relative z-10 flex flex-1 flex-col">
                <main className="flex-1">
                    {/* Flash Notification Banner */}
                    {(flash?.success || flash?.error) && (
                        <div className="mx-auto max-w-4xl px-4 pt-24 sm:px-6 lg:px-8">
                            <div
                                className={`liquid-glass-subtle flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs font-semibold ${
                                    flash.error
                                        ? 'border-brand-red/35 text-brand-red'
                                        : 'border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    {flash.error ? (
                                        <Shield className="h-4 w-4 shrink-0" />
                                    ) : (
                                        <Check className="h-4 w-4 shrink-0" />
                                    )}
                                    <span>{flash.error || flash.success}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* HERO SECTION */}
                    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-32 sm:pb-24">
                        <div className="mx-auto max-w-7xl space-y-8 px-4 text-center sm:px-6 lg:px-8">
                            <ScrollReveal direction="down" distance={14}>
                                <div className="flex flex-col items-center gap-4">
                                    {(gym.logo_url ||
                                        gym.secondary_logo_url) && (
                                        <GymLogo
                                            gym={gym}
                                            variant={
                                                gym.secondary_logo_url
                                                    ? 'secondary'
                                                    : 'primary'
                                            }
                                            size="xl"
                                            className="h-20 w-auto sm:h-24"
                                        />
                                    )}

                                    <div className="liquid-glass-pill inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-foreground shadow-sm">
                                        <Sparkles className="h-3.5 w-3.5 animate-pulse text-brand-red" />
                                        <span>Official Athletic Facility</span>
                                        <span className="h-1 w-1 rounded-full bg-brand-red" />
                                        <span className="font-mono text-muted-foreground">
                                            {gym.slug}.fitforge.app
                                        </span>
                                    </div>
                                </div>
                            </ScrollReveal>

                            <ScrollReveal delay={0.08}>
                                <h1 className="type-hero mx-auto max-w-4xl">
                                    Welcome to{' '}
                                    <span className="bg-gradient-to-r from-[#FF2A36] via-[#F01824] to-[#C9101B] bg-clip-text text-transparent">
                                        {gym.name}
                                    </span>
                                </h1>
                            </ScrollReveal>

                            <ScrollReveal delay={0.16}>
                                <p className="type-lead mx-auto max-w-2xl">
                                    Precision strength equipment, structured
                                    training routines, transparent digital pass
                                    billing, and instant contactless QR kiosk
                                    entry.
                                </p>
                            </ScrollReveal>

                            {/* Facility Location & Contact Pills */}
                            <ScrollReveal delay={0.2}>
                                <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-medium text-muted-foreground">
                                    <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5">
                                        <MapPin className="h-3.5 w-3.5 text-brand-red" />
                                        <span className="text-foreground">
                                            {gym.address}
                                        </span>
                                    </span>
                                    <a
                                        href={`tel:${gym.phone}`}
                                        className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors hover:border-brand-red/35 hover:text-foreground"
                                    >
                                        <Phone className="h-3.5 w-3.5 text-emerald-500" />
                                        <span>{gym.phone}</span>
                                    </a>
                                    <a
                                        href={`mailto:${gym.email}`}
                                        className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors hover:border-brand-red/35 hover:text-foreground"
                                    >
                                        <Mail className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
                                        <span>{gym.email}</span>
                                    </a>
                                </div>
                            </ScrollReveal>

                            {/* Hero CTA Row */}
                            <ScrollReveal delay={0.25}>
                                <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
                                    {packages.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                openEnrollment(packages[0])
                                            }
                                            className="liquid-red-button inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-6 text-sm font-bold sm:w-auto"
                                        >
                                            <span>
                                                Enroll Now &amp; Get Pass
                                            </span>
                                            <ArrowRight className="h-4 w-4" />
                                        </button>
                                    )}

                                    <a
                                        href="#packages"
                                        className="w-full sm:w-auto"
                                    >
                                        <span className="liquid-glass-subtle inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] px-5 text-sm font-semibold text-foreground transition-all hover:border-brand-red/35 hover:text-brand-red sm:w-auto">
                                            <CreditCard className="h-4 w-4 text-brand-red" />
                                            <span>Browse Membership Plans</span>
                                        </span>
                                    </a>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setRequestAccessOpen(true)
                                        }
                                        className="liquid-glass-pill inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 text-sm font-semibold text-foreground transition-all hover:border-brand-red/35 sm:w-auto"
                                    >
                                        <Sparkles className="h-4 w-4 text-brand-red" />
                                        <span>Request Free Trial Pass</span>
                                    </button>
                                </div>
                            </ScrollReveal>

                            {/* Facility Telemetry Strip */}
                            <ScrollReveal delay={0.32}>
                                <div className="mx-auto grid max-w-3xl grid-cols-2 gap-3 pt-4 text-left md:grid-cols-4">
                                    <div className="liquid-glass-subtle rounded-[18px] p-4 transition-all hover:border-brand-red/35">
                                        <div className="type-caption">
                                            Active Passes
                                        </div>
                                        <div className="type-metric mt-0.5 text-lg text-brand-red">
                                            {packages.length}{' '}
                                            {packages.length === 1
                                                ? 'Tier'
                                                : 'Tiers'}
                                        </div>
                                        <div className="type-kicker">
                                            Instant activation
                                        </div>
                                    </div>

                                    <div className="liquid-glass-subtle rounded-[18px] p-4 transition-all hover:border-brand-red/35">
                                        <div className="type-caption">
                                            Check-In Mode
                                        </div>
                                        <div className="type-metric mt-0.5 text-lg text-emerald-500">
                                            QR Kiosk
                                        </div>
                                        <div className="type-kicker">
                                            Zero desk wait
                                        </div>
                                    </div>

                                    <div className="liquid-glass-subtle rounded-[18px] p-4 transition-all hover:border-brand-red/35">
                                        <div className="type-caption">
                                            Coaching Staff
                                        </div>
                                        <div className="type-metric mt-0.5 text-lg text-sky-500 dark:text-sky-400">
                                            {trainers.length > 0
                                                ? `${trainers.length} Certified`
                                                : 'On-Floor'}
                                        </div>
                                        <div className="type-kicker">
                                            Form &amp; splits
                                        </div>
                                    </div>

                                    <Link
                                        href={`/kiosk/${gym.slug}`}
                                        className="liquid-glass-subtle group rounded-[18px] p-4 transition-all hover:border-brand-red/40"
                                    >
                                        <div className="type-caption">
                                            Door Terminal
                                        </div>
                                        <div className="type-metric mt-0.5 flex items-center gap-1.5 text-lg text-foreground transition-colors group-hover:text-brand-red">
                                            <span>Open Live</span>
                                            <ArrowRight className="h-4 w-4" />
                                        </div>
                                        <div className="type-kicker">
                                            Launch kiosk screen
                                        </div>
                                    </Link>
                                </div>
                            </ScrollReveal>
                        </div>
                    </section>

                    {/* MEMBERSHIP PACKAGES SECTION */}
                    <section
                        id="packages"
                        className="relative z-10 py-16 sm:py-24"
                    >
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <ScrollReveal>
                                <div className="mx-auto mb-14 max-w-2xl space-y-3 text-center">
                                    <span className="type-eyebrow">
                                        Transparent Pricing
                                    </span>
                                    <h2 className="type-h2">
                                        Membership Passes &amp; Tiers
                                    </h2>
                                    <p className="type-body">
                                        Every membership includes contactless QR
                                        turnstile check-in, structured workout
                                        routines, and downloadable tax receipts.
                                    </p>
                                </div>
                            </ScrollReveal>

                            {packages.length === 0 ? (
                                <div className="liquid-glass-card mx-auto max-w-md rounded-[26px] p-8 text-center text-muted-foreground">
                                    <Building2 className="mx-auto mb-3 h-9 w-9 text-brand-red opacity-80" />
                                    <p className="text-sm font-bold text-foreground">
                                        Membership packages coming soon
                                    </p>
                                    <p className="mt-1 text-xs">
                                        Request a complimentary day pass or
                                        visit our front desk for personalized
                                        plans.
                                    </p>
                                </div>
                            ) : (
                                <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-3">
                                    {packages.map((pkg, idx) => {
                                        const isFeatured =
                                            packages.length >= 2 && idx === 1;
                                        return (
                                            <div
                                                key={pkg.id}
                                                className={`liquid-glass-card relative flex flex-col justify-between overflow-visible rounded-[26px] p-7 transition-all hover:scale-[1.01] sm:p-8 ${
                                                    isFeatured
                                                        ? 'mt-3 border-brand-red/40 shadow-[0_28px_60px_-18px_rgba(240,24,36,0.22)] md:mt-0'
                                                        : ''
                                                }`}
                                            >
                                                {isFeatured && (
                                                    <div className="liquid-red-button absolute -top-3.5 left-1/2 z-10 -translate-x-1/2 rounded-full px-3.5 py-1 text-[10px] font-black tracking-wider whitespace-nowrap uppercase">
                                                        Most Popular
                                                    </div>
                                                )}

                                                <div className="space-y-4">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="type-kicker">
                                                            {pkg.package_type ||
                                                                'Membership'}
                                                        </span>
                                                        <span className="liquid-glass-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-foreground">
                                                            {pkg.duration_days}{' '}
                                                            Days
                                                        </span>
                                                    </div>

                                                    <div>
                                                        <h3 className="type-h3">
                                                            {pkg.name}
                                                        </h3>
                                                        <div className="mt-3 flex items-baseline gap-1.5">
                                                            <span className="type-metric text-3xl text-foreground sm:text-4xl">
                                                                {
                                                                    pkg.price_formatted
                                                                }
                                                            </span>
                                                            <span className="type-caption">
                                                                / term
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {pkg.description && (
                                                        <p className="type-body text-xs leading-relaxed">
                                                            {pkg.description}
                                                        </p>
                                                    )}

                                                    {/* Rule C Initial Deposit Policy */}
                                                    <div className="liquid-glass-subtle rounded-[16px] border-brand-red/20 p-3.5 text-xs">
                                                        <div className="flex items-center gap-1.5 font-bold text-foreground">
                                                            <Shield className="h-3.5 w-3.5 text-brand-red" />
                                                            <span>
                                                                Rule C Initial
                                                                Activation
                                                            </span>
                                                        </div>
                                                        <p className="mt-1 text-[11px] text-muted-foreground">
                                                            Minimum deposit of{' '}
                                                            <strong className="font-mono text-foreground">
                                                                {currency}
                                                                {pkg.min_initial_required.toFixed(
                                                                    2,
                                                                )}
                                                            </strong>{' '}
                                                            unlocks your QR door
                                                            pass immediately.
                                                        </p>
                                                    </div>

                                                    <ul className="space-y-2.5 border-t border-black/[0.06] pt-4 text-xs text-muted-foreground dark:border-white/[0.08]">
                                                        <li className="flex items-start gap-2.5">
                                                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-red/12 text-brand-red">
                                                                <Check className="h-3 w-3 stroke-[2.5]" />
                                                            </span>
                                                            <span>
                                                                Unlimited gym
                                                                floor &amp;
                                                                equipment access
                                                            </span>
                                                        </li>
                                                        <li className="flex items-start gap-2.5">
                                                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-red/12 text-brand-red">
                                                                <Check className="h-3 w-3 stroke-[2.5]" />
                                                            </span>
                                                            <span>
                                                                Contactless QR
                                                                kiosk check-in
                                                                pass
                                                            </span>
                                                        </li>
                                                        <li className="flex items-start gap-2.5">
                                                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-red/12 text-brand-red">
                                                                <Check className="h-3 w-3 stroke-[2.5]" />
                                                            </span>
                                                            <span>
                                                                Workout splits,
                                                                PR logs &amp;
                                                                rest timer
                                                            </span>
                                                        </li>
                                                        <li className="flex items-start gap-2.5">
                                                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-red/12 text-brand-red">
                                                                <Check className="h-3 w-3 stroke-[2.5]" />
                                                            </span>
                                                            <span>
                                                                Downloadable
                                                                official PDF tax
                                                                receipts
                                                            </span>
                                                        </li>
                                                    </ul>
                                                </div>

                                                <div className="pt-7">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openEnrollment(pkg)
                                                        }
                                                        className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] text-xs font-bold transition-all ${
                                                            isFeatured
                                                                ? 'liquid-red-button'
                                                                : 'liquid-glass-pill text-foreground hover:border-brand-red/40 hover:text-brand-red'
                                                        }`}
                                                    >
                                                        <span>
                                                            Select Plan &amp;
                                                            Enroll
                                                        </span>
                                                        <ArrowRight className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* CERTIFIED COACHES SECTION */}
                    {trainers.length > 0 && (
                        <section
                            id="coaches"
                            className="relative z-10 py-16 sm:py-24"
                        >
                            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                                <ScrollReveal>
                                    <div className="mx-auto mb-14 max-w-2xl space-y-3 text-center">
                                        <span className="type-eyebrow">
                                            Performance Coaching
                                        </span>
                                        <h2 className="type-h2">
                                            Certified Trainers &amp; Coaches
                                        </h2>
                                        <p className="type-body">
                                            Specialists in hypertrophy, athletic
                                            conditioning, injury rehabilitation,
                                            and competition prep.
                                        </p>
                                    </div>
                                </ScrollReveal>

                                <StaggerContainer className="mx-auto grid max-w-6xl grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                                    {trainers.map((trainer) => (
                                        <StaggerItem key={trainer.id}>
                                            <div className="liquid-glass-card flex h-full flex-col justify-between rounded-[24px] p-6 transition-all hover:-translate-y-0.5 hover:border-brand-red/30">
                                                <div className="space-y-4">
                                                    <div className="flex items-center gap-3.5">
                                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF2A36] to-[#C9101B] text-base font-black text-white shadow-[0_6px_16px_-4px_rgba(240,24,36,0.5)]">
                                                            {trainer.name
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <h3 className="truncate text-base font-bold tracking-tight text-foreground">
                                                                {trainer.name}
                                                            </h3>
                                                            <p className="truncate text-xs font-semibold text-brand-red">
                                                                {
                                                                    trainer.job_title
                                                                }
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2 text-xs">
                                                        <div>
                                                            <span className="type-caption block">
                                                                Specialization
                                                            </span>
                                                            <span className="font-semibold text-foreground">
                                                                {
                                                                    trainer.specialization
                                                                }
                                                            </span>
                                                        </div>
                                                        <p className="type-body text-xs leading-relaxed">
                                                            {trainer.bio}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="mt-5 flex items-center justify-between border-t border-black/[0.06] pt-3.5 text-xs dark:border-white/[0.08]">
                                                    <span className="text-muted-foreground">
                                                        1-on-1 Coaching
                                                    </span>
                                                    <span className="liquid-glass-pill rounded-full px-3 py-1 font-mono font-bold text-foreground">
                                                        {currency}
                                                        {trainer.hourly_rate.toFixed(
                                                            2,
                                                        )}{' '}
                                                        / hr
                                                    </span>
                                                </div>
                                            </div>
                                        </StaggerItem>
                                    ))}
                                </StaggerContainer>
                            </div>
                        </section>
                    )}

                    {/* AMENITIES & OPERATING HOURS SPLIT */}
                    <section
                        id="amenities"
                        className="relative z-10 py-16 sm:py-24"
                    >
                        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                {/* Amenities Card */}
                                <ScrollReveal>
                                    <div className="liquid-glass-card h-full rounded-[28px] p-6 sm:p-8">
                                        <div className="mb-6 space-y-2">
                                            <span className="type-eyebrow">
                                                Facility Highlights
                                            </span>
                                            <h3 className="type-h2 text-2xl sm:text-3xl">
                                                Club Amenities &amp; Suites
                                            </h3>
                                            <p className="type-body text-xs sm:text-sm">
                                                Built for dedicated athletes
                                                seeking commercial-grade
                                                biomechanics and fast recovery.
                                            </p>
                                        </div>

                                        <div className="space-y-2.5">
                                            {amenities.map((item, idx) => (
                                                <div
                                                    key={idx}
                                                    className="liquid-glass-subtle flex items-center gap-3 rounded-2xl px-4 py-3 text-xs font-medium text-foreground transition-colors hover:border-brand-red/30 sm:text-sm"
                                                >
                                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-red/12 text-brand-red">
                                                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                                    </span>
                                                    <span>{item}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </ScrollReveal>

                                {/* Operating Hours Card */}
                                <ScrollReveal delay={0.08}>
                                    <div
                                        id="schedule"
                                        className="liquid-glass-card flex h-full flex-col justify-between rounded-[28px] p-6 sm:p-8"
                                    >
                                        <div>
                                            <div className="mb-6 space-y-2">
                                                <span className="type-eyebrow">
                                                    Access Schedule
                                                </span>
                                                <h3 className="type-h2 text-2xl sm:text-3xl">
                                                    Operating Hours &amp; Peak
                                                    Windows
                                                </h3>
                                                <p className="type-body text-xs sm:text-sm">
                                                    Open 7 days a week with
                                                    real-time QR kiosk entry at
                                                    reception.
                                                </p>
                                            </div>

                                            <div className="space-y-3">
                                                {facilityHours.map(
                                                    (sched, idx) => (
                                                        <div
                                                            key={idx}
                                                            className="liquid-glass-subtle rounded-2xl p-4 text-xs transition-colors hover:border-brand-red/30"
                                                        >
                                                            <div className="flex items-center justify-between gap-2 font-bold text-foreground sm:text-sm">
                                                                <span className="flex items-center gap-2">
                                                                    <CalendarClock className="h-4 w-4 text-brand-red" />
                                                                    {sched.days}
                                                                </span>
                                                                <span className="font-mono text-brand-red">
                                                                    {
                                                                        sched.hours
                                                                    }
                                                                </span>
                                                            </div>
                                                            <div className="mt-2 flex items-center justify-between border-t border-black/[0.06] pt-2 text-[11px] text-muted-foreground dark:border-white/[0.08]">
                                                                <span>
                                                                    Peak Floor
                                                                    Traffic
                                                                </span>
                                                                <span className="font-mono font-semibold text-foreground/85">
                                                                    {sched.peak}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </div>

                                        <div className="liquid-glass-subtle mt-6 flex flex-col gap-3 rounded-2xl border-brand-red/25 p-4 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-red/12 text-brand-red">
                                                    <MonitorPlay className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-foreground">
                                                        Arriving for a session?
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground">
                                                        Scan the front-desk
                                                        Kiosk QR on arrival.
                                                    </p>
                                                </div>
                                            </div>
                                            <Link
                                                href={`/kiosk/${gym.slug}`}
                                                className="liquid-glass-pill inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red"
                                            >
                                                <QrCode className="h-3.5 w-3.5 text-brand-red" />
                                                <span>Open Kiosk</span>
                                            </Link>
                                        </div>
                                    </div>
                                </ScrollReveal>
                            </div>
                        </div>
                    </section>
                </main>

                {/* Liquid Glass Footer */}
                <footer className="relative z-10 border-t border-black/[0.07] bg-white/45 py-8 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#101012]/60">
                    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                            {(gym.logo_url || gym.secondary_logo_url) && (
                                <GymLogo
                                    gym={gym}
                                    variant="secondary"
                                    size="xs"
                                    rounded="md"
                                />
                            )}
                            <span className="font-bold text-foreground">
                                {gym.name}
                            </span>
                            <span>&middot;</span>
                            <span>Powered by</span>
                            <BrandLogo
                                variant="symbol"
                                size="xs"
                                className="h-4 w-auto"
                            />
                            <span className="font-mono font-bold tracking-tight text-foreground">
                                FITFORGE
                            </span>
                        </div>
                        <div className="flex items-center gap-4">
                            <Link
                                href="/login"
                                className="transition-colors hover:text-foreground"
                            >
                                Member Sign In
                            </Link>
                            <Link
                                href={`/kiosk/${gym.slug}`}
                                className="transition-colors hover:text-brand-red"
                            >
                                Reception Kiosk
                            </Link>
                            <span>&copy; {new Date().getFullYear()}</span>
                        </div>
                    </div>
                </footer>
            </PageTransition>

            {/* MEMBER SELF-ENROLLMENT LIQUID GLASS MODAL */}
            {enrollModalOpen && selectedPackage && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex animate-in items-center justify-center bg-black/55 p-4 backdrop-blur-md duration-200 fade-in dark:bg-black/75"
                    onClick={() => setEnrollModalOpen(false)}
                >
                    <div
                        className="liquid-glass-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] p-6 shadow-2xl sm:p-8"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setEnrollModalOpen(false)}
                            aria-label="Close modal"
                            className="liquid-glass-pill absolute top-5 right-5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:border-brand-red/40 hover:text-foreground"
                        >
                            <X className="h-4 w-4" />
                        </button>

                        <div className="mb-5 space-y-1 pr-10">
                            <span className="type-eyebrow">
                                Membership Self-Enrollment
                            </span>
                            <h3 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">
                                Join {gym.name}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Enrolling in{' '}
                                <strong className="text-foreground">
                                    {selectedPackage.name}
                                </strong>{' '}
                                ({selectedPackage.price_formatted} for{' '}
                                {selectedPackage.duration_days} days).
                            </p>
                        </div>

                        <MemberWizardStepBar
                            steps={PORTAL_ENROLL_STEPS}
                            currentStep={enrollStep}
                            onStepClick={(s) => {
                                setEnrollStepError(null);
                                setEnrollStep(s);
                            }}
                            surface="glass"
                        />

                        {(enrollStepError ||
                            Object.keys(errors).length > 0) && (
                            <div className="mb-4 rounded-xl border border-brand-red/35 bg-brand-red/10 px-3.5 py-2.5 text-xs font-medium text-brand-red">
                                {enrollStepError ||
                                    Object.values(errors)[0] ||
                                    'Please check highlighted enrollment fields.'}
                            </div>
                        )}

                        <form
                            onSubmit={handleEnrollSubmit}
                            className="space-y-4 text-xs"
                        >
                            {enrollStep === 1 && (
                                <div className="animate-in space-y-3.5 duration-200 fade-in">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                                Full Name *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="e.g. Alex Hunter"
                                                value={data.name}
                                                onChange={(e) =>
                                                    setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                                Contact Phone
                                            </label>
                                            <input
                                                type="tel"
                                                placeholder="+91 98765 43210"
                                                value={data.phone}
                                                onChange={(e) =>
                                                    setData(
                                                        'phone',
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                            Email Address *
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            placeholder="alex@example.com"
                                            value={data.email}
                                            onChange={(e) =>
                                                setData('email', e.target.value)
                                            }
                                            className="liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70"
                                        />
                                    </div>

                                    <GenderBirthdateFields
                                        values={data}
                                        onChange={handleEnrollOnboardingChange}
                                        surface="glass"
                                        errors={errors}
                                    />

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                                Password *
                                            </label>
                                            <input
                                                type="password"
                                                required
                                                placeholder="Min. 8 characters"
                                                value={data.password}
                                                onChange={(e) =>
                                                    setData(
                                                        'password',
                                                        e.target.value,
                                                    )
                                                }
                                                className="liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                                Confirm Password *
                                            </label>
                                            <input
                                                type="password"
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
                                                className="liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {enrollStep === 2 && (
                                <div className="animate-in space-y-4 duration-200 fade-in">
                                    <BodyMeasurementsFields
                                        values={data}
                                        onChange={handleEnrollOnboardingChange}
                                        surface="glass"
                                        errors={errors}
                                    />
                                    <ActivityGoalAndCaloriePreview
                                        values={data}
                                        onChange={handleEnrollOnboardingChange}
                                        surface="glass"
                                    />
                                </div>
                            )}

                            {enrollStep === 3 && (
                                <div className="animate-in space-y-4 duration-200 fade-in">
                                    {/* Rule C Initial Deposit Configuration */}
                                    <div className="liquid-glass-subtle space-y-2.5 rounded-2xl border-brand-red/25 p-4">
                                        <div className="flex items-center justify-between font-bold text-foreground">
                                            <span className="flex items-center gap-1.5">
                                                <Shield className="h-3.5 w-3.5 text-brand-red" />
                                                <span>
                                                    Initial Payment Deposit
                                                </span>
                                            </span>
                                            <span className="font-mono text-brand-red">
                                                Min: {currency}
                                                {selectedPackage.min_initial_required.toFixed(
                                                    2,
                                                )}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground">
                                            Pay full amount now or an initial
                                            partial deposit. Paying at or above
                                            the minimum activates your QR
                                            check-in pass immediately.
                                        </p>
                                        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                                            <div>
                                                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                                                    Deposit Amount ({currency})
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max={selectedPackage.price}
                                                    step="1"
                                                    value={data.initial_deposit}
                                                    onChange={(e) =>
                                                        setData(
                                                            'initial_deposit',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="liquid-glass-input h-10 w-full rounded-xl px-3 font-mono text-xs font-bold text-foreground"
                                                />
                                            </div>

                                            <div>
                                                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                                                    Payment Method
                                                </label>
                                                <select
                                                    value={data.payment_method}
                                                    onChange={(e) =>
                                                        setData(
                                                            'payment_method',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="liquid-glass-input h-10 w-full rounded-xl px-3 text-xs text-foreground"
                                                >
                                                    <option
                                                        value="UPI"
                                                        className="bg-background text-foreground"
                                                    >
                                                        UPI / Instant Transfer
                                                    </option>
                                                    <option
                                                        value="Card"
                                                        className="bg-background text-foreground"
                                                    >
                                                        Credit / Debit Card
                                                    </option>
                                                    <option
                                                        value="Cash"
                                                        className="bg-background text-foreground"
                                                    >
                                                        Pay Cash at Front Desk
                                                    </option>
                                                    <option
                                                        value="Online"
                                                        className="bg-background text-foreground"
                                                    >
                                                        Online Portal
                                                    </option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                                {enrollStep > 1 ? (
                                    <button
                                        key="portal-back-btn"
                                        type="button"
                                        onClick={() => {
                                            setEnrollStepError(null);
                                            setEnrollStep((s) =>
                                                Math.max(1, s - 1),
                                            );
                                        }}
                                        className="liquid-glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/35"
                                    >
                                        <ArrowLeft className="h-3.5 w-3.5" />
                                        <span>Back</span>
                                    </button>
                                ) : (
                                    <button
                                        key="portal-cancel-btn"
                                        type="button"
                                        onClick={() =>
                                            setEnrollModalOpen(false)
                                        }
                                        className="liquid-glass-pill cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/35"
                                    >
                                        Cancel
                                    </button>
                                )}

                                {enrollStep < 3 ? (
                                    <button
                                        key="portal-next-btn"
                                        type="button"
                                        onClick={handleEnrollNext}
                                        className="liquid-red-button inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold"
                                    >
                                        <span>Continue</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                ) : (
                                    <button
                                        key="portal-submit-btn"
                                        type="submit"
                                        disabled={processing}
                                        className="liquid-red-button inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold disabled:opacity-60"
                                    >
                                        {processing ? (
                                            <>
                                                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                                                <span>Enrolling...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>
                                                    Confirm &amp; Activate Pass
                                                </span>
                                                <Check className="h-3.5 w-3.5 stroke-[3]" />
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* REQUEST ACCESS / FREE TRIAL LIQUID GLASS MODAL */}
            {requestAccessOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex animate-in items-center justify-center bg-black/55 p-4 backdrop-blur-md duration-200 fade-in dark:bg-black/75"
                    onClick={() => setRequestAccessOpen(false)}
                >
                    <div
                        className="liquid-glass-card relative w-full max-w-lg rounded-[28px] p-6 shadow-2xl sm:p-8"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setRequestAccessOpen(false)}
                            aria-label="Close modal"
                            className="liquid-glass-pill absolute top-5 right-5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:border-brand-red/40 hover:text-foreground"
                        >
                            <X className="h-4 w-4" />
                        </button>

                        <div className="mb-6 space-y-1 pr-10">
                            <span className="type-eyebrow">
                                Free Trial Access Pass
                            </span>
                            <h3 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">
                                Experience {gym.name}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Request a complimentary 1-day guest pass or
                                orientation session with a coach.
                            </p>
                        </div>

                        <form
                            onSubmit={handleAccessSubmit}
                            className="space-y-4 text-xs"
                        >
                            <div>
                                <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                    Full Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Alex Hunter"
                                    value={accessData.name}
                                    onChange={(e) =>
                                        setAccessData('name', e.target.value)
                                    }
                                    className="liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70"
                                />
                                {accessErrors.name && (
                                    <p className="mt-1 text-[11px] font-medium text-brand-red">
                                        {accessErrors.name}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                        Email Address *
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        placeholder="alex@gmail.com"
                                        value={accessData.email}
                                        onChange={(e) =>
                                            setAccessData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        className="liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70"
                                    />
                                    {accessErrors.email && (
                                        <p className="mt-1 text-[11px] font-medium text-brand-red">
                                            {accessErrors.email}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                        Phone / WhatsApp *
                                    </label>
                                    <input
                                        type="tel"
                                        required
                                        placeholder="+91 9800000000"
                                        value={accessData.phone}
                                        onChange={(e) =>
                                            setAccessData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                        className="liquid-glass-input h-10 w-full rounded-xl px-3.5 text-xs text-foreground placeholder:text-muted-foreground/70"
                                    />
                                    {accessErrors.phone && (
                                        <p className="mt-1 text-[11px] font-medium text-brand-red">
                                            {accessErrors.phone}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                        Preferred Time Slot
                                    </label>
                                    <select
                                        value={accessData.preferred_time}
                                        onChange={(e) =>
                                            setAccessData(
                                                'preferred_time',
                                                e.target.value,
                                            )
                                        }
                                        className="liquid-glass-input h-10 w-full rounded-xl px-3 text-xs text-foreground"
                                    >
                                        <option
                                            value="Morning (06:00 AM - 10:00 AM)"
                                            className="bg-background text-foreground"
                                        >
                                            Morning (06:00 AM - 10:00 AM)
                                        </option>
                                        <option
                                            value="Afternoon (12:00 PM - 04:00 PM)"
                                            className="bg-background text-foreground"
                                        >
                                            Afternoon (12:00 PM - 04:00 PM)
                                        </option>
                                        <option
                                            value="Evening (05:30 PM - 09:30 PM)"
                                            className="bg-background text-foreground"
                                        >
                                            Evening (05:30 PM - 09:30 PM)
                                        </option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                        Primary Fitness Goal
                                    </label>
                                    <select
                                        value={accessData.fitness_goal}
                                        onChange={(e) =>
                                            setAccessData(
                                                'fitness_goal',
                                                e.target.value,
                                            )
                                        }
                                        className="liquid-glass-input h-10 w-full rounded-xl px-3 text-xs text-foreground"
                                    >
                                        <option
                                            value="General Fitness & Muscle Tone"
                                            className="bg-background text-foreground"
                                        >
                                            General Fitness &amp; Muscle Tone
                                        </option>
                                        <option
                                            value="Hypertrophy & Strength Training"
                                            className="bg-background text-foreground"
                                        >
                                            Hypertrophy &amp; Strength Training
                                        </option>
                                        <option
                                            value="Fat Loss & Conditioning"
                                            className="bg-background text-foreground"
                                        >
                                            Fat Loss &amp; Conditioning
                                        </option>
                                        <option
                                            value="Powerlifting / Olympic Lifting"
                                            className="bg-background text-foreground"
                                        >
                                            Powerlifting / Olympic Lifting
                                        </option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                                <button
                                    type="button"
                                    onClick={() => setRequestAccessOpen(false)}
                                    className="liquid-glass-pill cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/35"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={accessProcessing}
                                    className="liquid-red-button inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold disabled:opacity-60"
                                >
                                    {accessProcessing ? (
                                        <>
                                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                                            <span>Submitting...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Request Day Pass</span>
                                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
