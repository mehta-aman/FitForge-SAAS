import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { BrandLogo } from '@/components/brand-logo';
import {
    PageTransition,
    ScrollReveal,
    StaggerContainer,
    StaggerItem,
} from '@/components/ui/animated';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { BRAND_SLOGAN } from '@/config/brand';
import {
    ArrowRight,
    Calculator,
    Check,
    Dumbbell,
    Flame,
    Globe,
    Layers,
    Lock,
    MonitorPlay,
    QrCode,
    Shield,
    Sparkles,
} from 'lucide-react';

interface SaasPlan {
    id: string;
    name: string;
    badge: string;
    price_inr: string;
    price_usd: string;
    period: string;
    popular: boolean;
    description: string;
    features: string[];
    cta: string;
}

interface Props {
    saasPlans?: SaasPlan[];
}

/**
 * FitForge SaaS Platform Landing Page.
 * Styled in the Apple Liquid Glass + FitForge Racing Red (#F01824) design system
 * matching the authentication and gym onboarding experience.
 */
export default function Welcome({ saasPlans = [] }: Props) {
    const { auth } = usePage().props as {
        auth?: { user?: unknown } | null;
    };

    // Currency toggle for SaaS pricing plans
    const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');

    // Interactive ROI Calculator states
    const [memberCount, setMemberCount] = useState<number>(350);
    const [avgMonthlyFee, setAvgMonthlyFee] = useState<number>(2500);

    // ROI Calculations
    const monthlyGrossRevenue = memberCount * avgMonthlyFee;
    const hoursSavedPerMonth = Math.round(memberCount * 0.18); // ~18 mins per member/mo saved at desk
    const leakageRecovered = Math.round(monthlyGrossRevenue * 0.08); // 8% recovered from strict Rule C & cooldown
    const softwareCost = currency === 'INR' ? 7999 : 99 * 85;
    const netProfitGain = leakageRecovered - softwareCost;

    const fallbackSaasPlans: SaasPlan[] = [
        {
            id: 'starter',
            name: 'Starter Club',
            badge: 'Single Facility',
            price_inr: '₹3,999',
            price_usd: '$49',
            period: '/ month',
            popular: false,
            description:
                'Essential gym management system for independent fitness clubs and boutique studios.',
            features: [
                'Up to 200 active gym members',
                'Contactless QR reception kiosk station',
                '430+ exercise catalog & routine builder',
                'Digital glass member pass & check-in QR',
                'Standard payment logging & tax receipts',
                'Basic daily attendance logs',
                'Standard email support',
            ],
            cta: 'Register Starter Club',
        },
        {
            id: 'pro',
            name: 'Pro Athletic Club',
            badge: 'Most Popular',
            price_inr: '₹7,999',
            price_usd: '$99',
            period: '/ month',
            popular: true,
            description:
                'Complete gym operating system with RBAC shields, advanced lifecycle automation, and custom subdomain.',
            features: [
                'Up to 750 active gym members',
                'Dedicated cloud subdomain ({your-gym}.fitforge.com)',
                'Granular Spatie RBAC & Option A Financial Shield',
                'Rule A, B, C membership lifecycle automation',
                'Automated 60-day freeze ceilings & sequential renewals',
                'Two-step case-by-case refund approval workflow',
                'Mifflin–St Jeor BMR/TDEE biometric engine',
                'Interactive rest countdown timer & volume tracking',
                'Priority 24/7 technical support & SLA',
            ],
            cta: 'Register Pro Club',
        },
        {
            id: 'enterprise',
            name: 'Enterprise Network',
            badge: 'Multi-Facility Chains',
            price_inr: '₹14,999',
            price_usd: '$199',
            period: '/ month',
            popular: false,
            description:
                'For gym chains, franchise networks, and high-volume fitness complexes requiring custom domains.',
            features: [
                'Unlimited active gym members & facilities',
                'Custom apex domain SSL support (gym.yourbrand.com)',
                'Multi-location centralized executive overview',
                'Custom payment gateway & Stripe/Razorpay routing',
                'Full API access & biometric hardware integration',
                'Dedicated account manager & staff onboarding training',
                'Custom bespoke branding & CSS token styling',
                '99.98% uptime SLA with daily off-site backups',
            ],
            cta: 'Register Enterprise',
        },
    ];

    const activePlans = saasPlans.length > 0 ? saasPlans : fallbackSaasPlans;

    return (
        <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#EDEDEF] text-foreground antialiased selection:bg-brand-red/20 selection:text-foreground dark:bg-[#080808]">
            <Head title="FitForge SaaS — The Operating System for Modern Gyms & Athletic Clubs" />

            {/* Atmospheric Refractive Canvas Behind Liquid Glass Surfaces */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 overflow-hidden"
            >
                <div className="absolute -top-48 left-1/2 h-[540px] w-[860px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(240,24,36,0.22)_0%,rgba(201,16,27,0.08)_45%,transparent_72%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(240,24,36,0.28)_0%,rgba(201,16,27,0.1)_45%,transparent_72%)]" />
                <div className="absolute top-1/3 -left-36 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(240,24,36,0.12)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(240,24,36,0.16)_0%,transparent_70%)]" />
                <div className="absolute top-2/3 -right-28 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(191,192,194,0.34)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(255,255,255,0.06)_0%,transparent_70%)]" />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.026)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.026)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)] bg-[size:44px_44px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.032)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.032)_1px,transparent_1px)]" />
            </div>

            {/* Fixed Floating Apple Liquid Glass Navigation Bar (outside transformed containers so it stays viewport-locked) */}
            <header className="fixed inset-x-0 top-3 z-50 mx-auto w-full max-w-7xl px-3 sm:top-4 sm:px-6 lg:px-8">
                <div className="liquid-glass-nav flex h-16 items-center justify-between rounded-full px-4 transition-all sm:h-[70px] sm:px-6">
                    {/* Brand Identity */}
                    <div className="flex items-center gap-3">
                        <Link href="/" className="group flex items-center gap-2.5">
                            {/* Desktop: Horizontal Primary Logo */}
                            <BrandLogo
                                variant="primary"
                                size="md"
                                className="hidden h-8 w-auto transition-opacity group-hover:opacity-90 sm:block sm:h-9"
                                priority
                            />
                            {/* Mobile: Standalone F Symbol */}
                            <div className="flex items-center gap-2 sm:hidden">
                                <BrandLogo
                                    variant="symbol"
                                    size="sm"
                                    className="h-8 w-auto shrink-0"
                                    priority
                                />
                                <span className="font-mono text-base font-black tracking-tight text-foreground">
                                    FITFORGE
                                </span>
                            </div>
                        </Link>
                    </div>

                    {/* Navigation Links */}
                    <nav className="hidden items-center gap-1.5 text-[13px] font-semibold text-muted-foreground md:flex">
                        <a
                            href="#features"
                            className="rounded-full px-3.5 py-2 transition-all hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.08]"
                        >
                            Features
                        </a>
                        <a
                            href="#engines"
                            className="rounded-full px-3.5 py-2 transition-all hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.08]"
                        >
                            Software Engines
                        </a>
                        <a
                            href="#pricing"
                            className="rounded-full px-3.5 py-2 transition-all hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.08]"
                        >
                            SaaS Pricing
                        </a>
                        <a
                            href="#roi"
                            className="rounded-full px-3.5 py-2 transition-all hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.08]"
                        >
                            ROI Calculator
                        </a>
                        <Link
                            href="/kiosk"
                            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 transition-all hover:bg-brand-red/10 hover:text-brand-red"
                        >
                            <MonitorPlay className="h-4 w-4" />
                            <span>Kiosk Demo</span>
                        </Link>
                    </nav>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2.5 sm:gap-3">
                        <ThemeToggle variant="compact" />

                        {auth?.user ? (
                            <Link href="/dashboard">
                                <span className="liquid-red-button inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13px] font-bold">
                                    <span>Open Console</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                            </Link>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Link href="/login">
                                    <span className="liquid-glass-pill inline-flex h-10 items-center rounded-full px-4 text-[13px] font-semibold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red">
                                        Owner Login
                                    </span>
                                </Link>
                                <Link
                                    href="/register-gym"
                                    className="hidden sm:inline-flex"
                                >
                                    <span className="liquid-red-button inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13px] font-bold">
                                        <Sparkles className="h-3.5 w-3.5" />
                                        <span>Register Gym</span>
                                    </span>
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <PageTransition className="flex flex-1 flex-col">
                {/* HERO SECTION */}
            <section className="relative z-10 overflow-hidden pt-28 pb-20 sm:pt-32 sm:pb-28">
                <div className="mx-auto max-w-7xl space-y-8 px-4 text-center sm:px-6 lg:px-8">
                    <ScrollReveal direction="down" distance={15}>
                        <div className="flex flex-col items-center gap-3.5">
                            <BrandLogo
                                variant="symbol"
                                size="lg"
                                className="h-14 w-auto opacity-95 drop-shadow-md transition-transform duration-200 hover:scale-105 sm:h-16"
                                priority
                            />
                            <div className="liquid-glass-pill inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-foreground shadow-sm">
                                <Sparkles className="h-3.5 w-3.5 animate-pulse text-brand-red" />
                                <span>
                                    Commercial Multi-Tenant Gym Management
                                    Platform
                                </span>
                                <span className="h-1 w-1 rounded-full bg-brand-red" />
                                <span className="text-muted-foreground">
                                    Laravel 13 &middot; React 19 &middot; Glass
                                    UI
                                </span>
                            </div>
                        </div>
                    </ScrollReveal>

                    <ScrollReveal delay={0.1}>
                        <h1 className="type-hero mx-auto max-w-4xl">
                            The Operating System for Modern Gyms, Athletic Clubs
                            &amp; Chains.
                        </h1>
                    </ScrollReveal>

                    <ScrollReveal delay={0.2}>
                        <p className="type-lead mx-auto max-w-2xl">
                            Unified reception QR kiosk stations, 430+ exercise
                            routine builders, Apple iOS glass member passes, and
                            bulletproof multi-tenant financial shields. Built to
                            eliminate desk chaos and recover lost dues.
                        </p>
                    </ScrollReveal>

                    <ScrollReveal delay={0.25}>
                        <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
                            <Link
                                href="/register-gym"
                                className="w-full sm:w-auto"
                            >
                                <span className="liquid-red-button inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] px-6 text-sm font-bold sm:w-auto">
                                    <span>Start 14-Day Free Trial</span>
                                    <ArrowRight className="h-4 w-4" />
                                </span>
                            </Link>
                            <Link href="/kiosk" className="w-full sm:w-auto">
                                <span className="liquid-glass-subtle inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] px-5 text-sm font-semibold text-foreground transition-all hover:border-brand-red/35 hover:text-brand-red sm:w-auto">
                                    <MonitorPlay className="h-4 w-4 text-brand-red" />
                                    <span>Live Reception Kiosk Demo</span>
                                </span>
                            </Link>
                            <Link href="/login" className="w-full sm:w-auto">
                                <span className="liquid-glass-pill inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] px-5 text-sm font-semibold text-foreground transition-all hover:border-brand-red/35 sm:w-auto">
                                    <Lock className="h-4 w-4 text-muted-foreground" />
                                    <span>Gym Owner Console</span>
                                </span>
                            </Link>
                        </div>
                    </ScrollReveal>

                    {/* Telemetry Badges */}
                    <ScrollReveal delay={0.35}>
                        <div
                            id="features"
                            className="mx-auto grid max-w-3xl grid-cols-2 gap-3 pt-6 text-left md:grid-cols-4"
                        >
                            <div className="liquid-glass-subtle rounded-[18px] p-4 transition-all hover:border-brand-red/35">
                                <div className="type-caption">
                                    Kiosk Reliability
                                </div>
                                <div className="type-metric mt-0.5 text-lg text-emerald-500">
                                    99.98%
                                </div>
                                <div className="type-kicker">
                                    Contactless entry
                                </div>
                            </div>
                            <div className="liquid-glass-subtle rounded-[18px] p-4 transition-all hover:border-brand-red/35">
                                <div className="type-caption">
                                    Master Catalog
                                </div>
                                <div className="type-metric mt-0.5 text-lg text-brand-red">
                                    430+ Moves
                                </div>
                                <div className="type-kicker">
                                    7 Preset splits
                                </div>
                            </div>
                            <div className="liquid-glass-subtle rounded-[18px] p-4 transition-all hover:border-brand-red/35">
                                <div className="type-caption">
                                    Option A Shield
                                </div>
                                <div className="type-metric mt-0.5 text-lg text-sky-500 dark:text-sky-400">
                                    Owner-Only
                                </div>
                                <div className="type-kicker">
                                    Gross revenue lock
                                </div>
                            </div>
                            <div className="liquid-glass-subtle rounded-[18px] p-4 transition-all hover:border-brand-red/35">
                                <div className="type-caption">
                                    Tenant Isolation
                                </div>
                                <div className="type-metric mt-0.5 text-lg text-foreground">
                                    Subdomain
                                </div>
                                <div className="type-kicker">
                                    &#123;slug&#125;.fitforge.com
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>
                </div>
            </section>

            {/* 4 CORE SOFTWARE ENGINES */}
            <section
                id="engines"
                className="relative z-10 border-t border-black/[0.06] py-16 sm:py-24 dark:border-white/[0.07]"
            >
                <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
                    <ScrollReveal>
                        <div className="mx-auto max-w-2xl space-y-3 text-center">
                            <h2 className="type-eyebrow text-brand-red">
                                Engineered For Modern Athletic Facilities
                            </h2>
                            <h3 className="type-h2">
                                Four Proprietary Automation Engines
                            </h3>
                            <p className="type-body">
                                FitForge replaces fragmented spreadsheets and
                                legacy desktop software with cohesive cloud
                                engines.
                            </p>
                        </div>
                    </ScrollReveal>

                    <StaggerContainer className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        {/* Engine 1: Front Desk Kiosk */}
                        <StaggerItem>
                            <div className="liquid-glass-card h-full space-y-4 rounded-[26px] p-7 transition-transform duration-200 hover:-translate-y-0.5">
                                <div className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-brand-red/30 bg-brand-red/12 text-brand-red shadow-xs">
                                    <QrCode className="h-6 w-6" />
                                </div>
                                <h4 className="text-lg font-bold text-foreground">
                                    1. Contactless Reception Kiosk Station
                                </h4>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Fullscreen tablet station at reception.
                                    Evaluates 10 access status codes in under
                                    120ms with audible audio chime and
                                    10-second anti-duplicate cooldown
                                    protection.
                                </p>
                                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-brand-red">
                                    <Link
                                        href="/kiosk"
                                        className="inline-flex items-center gap-1 hover:underline"
                                    >
                                        Launch interactive kiosk demo{' '}
                                        <ArrowRight className="h-3 w-3" />
                                    </Link>
                                </div>
                            </div>
                        </StaggerItem>

                        {/* Engine 2: iOS Glass Member Experience */}
                        <StaggerItem>
                            <div className="liquid-glass-card h-full space-y-4 rounded-[26px] p-7 transition-transform duration-200 hover:-translate-y-0.5">
                                <div className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-sky-500/30 bg-sky-500/12 text-sky-500 shadow-xs dark:text-sky-400">
                                    <Dumbbell className="h-6 w-6" />
                                </div>
                                <h4 className="text-lg font-bold text-foreground">
                                    2. Apple iOS Glass Member Experience
                                </h4>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Day-specific routine resolution
                                    (Push/Pull/Legs, Arnold Split), real-time
                                    set volume accumulation, interactive rest
                                    countdown timers, and Mifflin–St Jeor
                                    BMR/TDEE nutrition targets.
                                </p>
                                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-sky-600 dark:text-sky-400">
                                    <span>
                                        430+ Exercises &middot; Rest Timers
                                        &middot; Streaks
                                    </span>
                                </div>
                            </div>
                        </StaggerItem>

                        {/* Engine 3: Option A Financial Shield */}
                        <StaggerItem>
                            <div className="liquid-glass-card h-full space-y-4 rounded-[26px] p-7 transition-transform duration-200 hover:-translate-y-0.5">
                                <div className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-emerald-500/30 bg-emerald-500/12 text-emerald-600 shadow-xs dark:text-emerald-400">
                                    <Shield className="h-6 w-6" />
                                </div>
                                <h4 className="text-lg font-bold text-foreground">
                                    3. Option A Financial Security Shield
                                </h4>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Strictly enforces that front desk staff and
                                    managers cannot view gross turnover or
                                    initiate direct refunds. All cashflow
                                    reconciliations remain exclusive to the
                                    verified Gym Owner.
                                </p>
                                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                    <span>
                                        2-Step Refund Authorization &middot;
                                        Immutable Audit Logs
                                    </span>
                                </div>
                            </div>
                        </StaggerItem>

                        {/* Engine 4: Rule A/B/C Lifecycle Automation */}
                        <StaggerItem>
                            <div className="liquid-glass-card h-full space-y-4 rounded-[26px] p-7 transition-transform duration-200 hover:-translate-y-0.5">
                                <div className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-brand-red/30 bg-brand-red/12 text-brand-red shadow-xs">
                                    <Layers className="h-6 w-6" />
                                </div>
                                <h4 className="text-lg font-bold text-foreground">
                                    4. Rule A, B &amp; C Membership Automation
                                </h4>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Automated 60-day freeze ceilings (Rule A),
                                    seamless chronological renewal chaining
                                    (Rule B), and minimum initial down-payment
                                    threshold access gating (Rule C).
                                </p>
                                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-brand-red">
                                    <span>
                                        Zero Revenue Leakage &middot; Automated
                                        Expiry Rollover
                                    </span>
                                </div>
                            </div>
                        </StaggerItem>
                    </StaggerContainer>
                </div>
            </section>

            {/* INTERACTIVE ROI & LEAKAGE CALCULATOR */}
            <section
                id="roi"
                className="relative z-10 border-t border-black/[0.06] py-16 sm:py-24 dark:border-white/[0.07]"
            >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <ScrollReveal>
                        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                            <div className="space-y-5 text-left lg:col-span-5">
                                <div className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold tracking-wider text-brand-red uppercase">
                                    <Calculator className="h-3.5 w-3.5" />
                                    <span>Business Impact Estimator</span>
                                </div>
                                <h3 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl">
                                    Calculate Your Gym&apos;s Revenue &amp; Time
                                    Uplift
                                </h3>
                                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                    Legacy desktop software causes 8% to 14%
                                    revenue leakage from unmonitored guest
                                    visits, missed dues, and manual spreadsheet
                                    errors. See how much FitForge recovers.
                                </p>
                            </div>

                            <div className="lg:col-span-7">
                                <div className="liquid-glass-card space-y-6 rounded-[26px] border-brand-red/30 p-6 sm:p-8">
                                    <div className="space-y-4">
                                        <div>
                                            <div className="mb-1.5 flex justify-between text-xs font-bold">
                                                <span>
                                                    Active Members:{' '}
                                                    {memberCount}
                                                </span>
                                                <span className="font-mono text-brand-red">
                                                    Members
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min="50"
                                                max="1500"
                                                step="25"
                                                value={memberCount}
                                                onChange={(e) =>
                                                    setMemberCount(
                                                        Number(e.target.value),
                                                    )
                                                }
                                                className="w-full cursor-pointer accent-brand-red"
                                            />
                                        </div>

                                        <div>
                                            <div className="mb-1.5 flex justify-between text-xs font-bold">
                                                <span>
                                                    Average Monthly Fee: ₹
                                                    {avgMonthlyFee.toLocaleString()}
                                                </span>
                                                <span className="font-mono text-brand-red">
                                                    Per Member
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min="1000"
                                                max="6000"
                                                step="100"
                                                value={avgMonthlyFee}
                                                onChange={(e) =>
                                                    setAvgMonthlyFee(
                                                        Number(e.target.value),
                                                    )
                                                }
                                                className="w-full cursor-pointer accent-brand-red"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 border-t border-black/[0.06] pt-4 text-center sm:grid-cols-3 dark:border-white/[0.08]">
                                        <div className="liquid-glass-subtle rounded-[16px] p-3.5">
                                            <div className="text-xs text-muted-foreground">
                                                Desk Time Saved
                                            </div>
                                            <div className="mt-1 font-mono text-xl font-black text-emerald-600 dark:text-emerald-400">
                                                ~{hoursSavedPerMonth} hrs
                                            </div>
                                            <div className="text-[10px] text-muted-foreground">
                                                Monthly staff labor
                                            </div>
                                        </div>
                                        <div className="liquid-glass-subtle rounded-[16px] p-3.5">
                                            <div className="text-xs text-muted-foreground">
                                                Recovered Dues
                                            </div>
                                            <div className="mt-1 font-mono text-xl font-black text-brand-red">
                                                ₹
                                                {leakageRecovered.toLocaleString()}
                                            </div>
                                            <div className="text-[10px] text-muted-foreground">
                                                Leakage prevented
                                            </div>
                                        </div>
                                        <div className="rounded-[16px] border border-emerald-500/35 bg-emerald-500/12 p-3.5 backdrop-blur-md">
                                            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                                Net Monthly Uplift
                                            </div>
                                            <div className="mt-1 font-mono text-xl font-black text-emerald-600 dark:text-emerald-400">
                                                +₹
                                                {netProfitGain.toLocaleString()}
                                            </div>
                                            <div className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
                                                After FitForge software
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>
                </div>
            </section>

            {/* SAAS SOFTWARE PRICING TIERS (FOR GYM OWNERS) */}
            <section
                id="pricing"
                className="relative z-10 border-t border-black/[0.06] py-16 sm:py-24 dark:border-white/[0.07]"
            >
                <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
                    <ScrollReveal>
                        <div className="mx-auto max-w-2xl space-y-3 text-center">
                            <h2 className="text-xs font-bold tracking-widest text-brand-red uppercase">
                                Transparent Software Subscriptions
                            </h2>
                            <h3 className="text-2xl font-black tracking-tight text-foreground sm:text-4xl">
                                FitForge SaaS Plans For Gym Owners
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                Select the tier that fits your facility. All
                                tiers include 14 days free trial and zero
                                lock-in contracts.
                            </p>

                            {/* Currency Toggle (Liquid Glass Segmented Pill) */}
                            <div className="liquid-glass-pill mt-3 inline-flex items-center gap-1 rounded-2xl p-1 text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() => setCurrency('INR')}
                                    className={`cursor-pointer rounded-xl px-3.5 py-1.5 transition-all ${
                                        currency === 'INR'
                                            ? 'liquid-red-button shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    ₹ INR (India)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrency('USD')}
                                    className={`cursor-pointer rounded-xl px-3.5 py-1.5 transition-all ${
                                        currency === 'USD'
                                            ? 'liquid-red-button shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    $ USD (Global)
                                </button>
                            </div>
                        </div>
                    </ScrollReveal>

                    <StaggerContainer className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
                        {activePlans.map((plan) => {
                            const priceDisplay =
                                currency === 'INR'
                                    ? plan.price_inr
                                    : plan.price_usd;

                            return (
                                <StaggerItem key={plan.id}>
                                    <div
                                        className={`liquid-glass-card flex h-full flex-col justify-between space-y-6 rounded-[26px] p-7 ${
                                            plan.popular
                                                ? 'border-brand-red/50 ring-2 ring-brand-red/25'
                                                : ''
                                        }`}
                                    >
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between">
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                                                        plan.popular
                                                            ? 'bg-brand-red font-black text-white shadow-xs'
                                                            : 'liquid-glass-pill text-muted-foreground'
                                                    }`}
                                                >
                                                    {plan.badge}
                                                </span>
                                                {plan.popular && (
                                                    <span className="flex items-center gap-1 font-mono text-[11px] font-bold text-brand-red">
                                                        <Flame className="h-3.5 w-3.5" />{' '}
                                                        Recommended
                                                    </span>
                                                )}
                                            </div>

                                            <div>
                                                <h4 className="text-xl font-black text-foreground">
                                                    {plan.name}
                                                </h4>
                                                <p className="mt-1 min-h-[32px] text-xs text-muted-foreground">
                                                    {plan.description}
                                                </p>
                                            </div>

                                            <div className="pt-2">
                                                <span className="font-mono text-3xl font-black text-foreground sm:text-4xl">
                                                    {priceDisplay}
                                                </span>
                                                <span className="text-xs font-semibold text-muted-foreground">
                                                    {' '}
                                                    {plan.period}
                                                </span>
                                            </div>

                                            <ul className="space-y-2.5 border-t border-black/[0.06] pt-3 text-xs dark:border-white/[0.08]">
                                                {plan.features.map(
                                                    (feat, idx) => (
                                                        <li
                                                            key={idx}
                                                            className="flex items-start gap-2.5 text-muted-foreground"
                                                        >
                                                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                                                            <span className="text-foreground/90">
                                                                {feat}
                                                            </span>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        </div>

                                        <div className="pt-4">
                                            <Link
                                                href={`/register-gym?plan=${plan.id}`}
                                                className="block w-full"
                                            >
                                                <span
                                                    className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-[14px] px-4 text-xs font-bold transition-all ${
                                                        plan.popular
                                                            ? 'liquid-red-button'
                                                            : 'liquid-glass-subtle text-foreground hover:border-brand-red/40 hover:text-brand-red'
                                                    }`}
                                                >
                                                    <span>{plan.cta}</span>
                                                    <ArrowRight className="h-3.5 w-3.5" />
                                                </span>
                                            </Link>
                                        </div>
                                    </div>
                                </StaggerItem>
                            );
                        })}
                    </StaggerContainer>
                </div>
            </section>

            {/* DEDICATED SUBDOMAIN ARCHITECTURE SHOWCASE */}
            <section className="relative z-10 border-t border-black/[0.06] py-16 sm:py-20 dark:border-white/[0.07]">
                <div className="mx-auto max-w-7xl space-y-6 px-4 text-center sm:px-6 lg:px-8">
                    <ScrollReveal>
                        <div className="liquid-glass-card mx-auto max-w-3xl rounded-[28px] px-6 py-10 sm:px-10 sm:py-12">
                            <BrandLogo
                                variant="promotional"
                                size="md"
                                className="mx-auto mb-5 h-9 w-auto sm:h-11"
                            />
                            <div className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold tracking-wider text-brand-red uppercase">
                                <Globe className="h-3.5 w-3.5" />
                                <span>Instant Multi-Tenant Provisioning</span>
                            </div>

                            <h3 className="mt-4 text-2xl font-black text-foreground sm:text-3xl">
                                Every Facility Receives Their Dedicated
                                Subdomain
                            </h3>

                            <p className="mx-auto mt-3 max-w-xl text-xs text-muted-foreground sm:text-sm">
                                Your members access your gym&apos;s custom
                                welcome screen at{' '}
                                <span className="font-mono font-bold text-brand-red">
                                    &#123;your-gym&#125;.fitforge.com
                                </span>{' '}
                                or your custom domain with independent member
                                bookings, packages, and trainer rosters.
                            </p>

                            <div className="pt-7">
                                <Link href="/register-gym">
                                    <span className="liquid-red-button inline-flex h-12 items-center justify-center gap-2 rounded-[14px] px-6 text-sm font-bold">
                                        <Sparkles className="h-4 w-4" />
                                        <span>
                                            Claim Your Gym Subdomain Today
                                        </span>
                                    </span>
                                </Link>
                            </div>
                        </div>
                    </ScrollReveal>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="relative z-10 mt-auto border-t border-white/55 bg-white/45 py-10 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#101012]/55">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <BrandLogo
                            variant="primary"
                            size="sm"
                            className="h-7 w-auto shrink-0"
                        />
                        <span className="hidden text-border sm:inline">|</span>
                        <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                            {BRAND_SLOGAN}
                        </span>
                        <span className="hidden text-border sm:inline">|</span>
                        <span>
                            &copy; {new Date().getFullYear()} FitForge &middot;
                            Elite Athletic Operating System
                        </span>
                    </div>

                    <div className="flex items-center gap-6">
                        <Link
                            href="/kiosk"
                            className="transition-colors hover:text-foreground"
                        >
                            Kiosk Mode
                        </Link>
                        <Link
                            href="/design-system"
                            className="transition-colors hover:text-foreground"
                        >
                            Design System
                        </Link>
                        <Link
                            href="/login"
                            className="transition-colors hover:text-foreground"
                        >
                            Owner Console
                        </Link>
                        <Link
                            href="/register-gym"
                            className="font-bold text-brand-red transition-colors hover:text-brand-red-hover"
                        >
                            Register Gym
                        </Link>
                    </div>
                </div>
            </footer>
            </PageTransition>
        </div>
    );
}
