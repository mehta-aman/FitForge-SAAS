import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { BrandLogo } from '@/components/brand-logo';
import { BRAND_SLOGAN } from '@/config/brand';
import { PageTransition, ScrollReveal, StaggerContainer, StaggerItem } from '@/components/ui/animated';
import {
    Dumbbell,
    Sparkles,
    Shield,
    QrCode,
    Users,
    CheckCircle2,
    Clock,
    Building2,
    ArrowRight,
    Activity,
    CreditCard,
    Layers,
    MonitorPlay,
    Lock,
    Scale,
    TrendingUp,
    Zap,
    Flame,
    Calculator,
    Check,
    Globe,
    ChevronRight,
    ExternalLink,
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

export default function Welcome({ saasPlans = [] }: Props) {
    const { auth } = usePage().props as any;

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
            description: 'Essential gym management system for independent fitness clubs and boutique studios.',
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
            description: 'Complete gym operating system with RBAC shields, advanced lifecycle automation, and custom subdomain.',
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
            description: 'For gym chains, franchise networks, and high-volume fitness complexes requiring custom domains.',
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
        <PageTransition className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col">
            <Head title="FitForge SaaS — The Operating System for Modern Gyms & Athletic Clubs" />

            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/80 backdrop-blur-xl transition-all">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    {/* Brand Identity */}
                    <div className="flex items-center gap-3">
                        <Link href="/" className="flex items-center gap-2.5 group">
                            {/* Desktop: Horizontal Primary Logo */}
                            <BrandLogo
                                variant="primary"
                                size="md"
                                className="h-9 w-auto hidden sm:block"
                                priority
                            />
                            {/* Mobile: Standalone F Symbol */}
                            <div className="flex sm:hidden items-center gap-2">
                                <BrandLogo
                                    variant="symbol"
                                    size="sm"
                                    className="h-8 w-auto shrink-0"
                                    priority
                                />
                                <span className="text-base font-black tracking-tight text-foreground font-mono">
                                    FITFORGE
                                </span>
                            </div>
                        </Link>
                    </div>

                    {/* Navigation Links */}
                    <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-muted-foreground">
                        <a href="#features" className="hover:text-foreground transition-colors">Features</a>
                        <a href="#engines" className="hover:text-foreground transition-colors">Software Engines</a>
                        <a href="#pricing" className="hover:text-foreground transition-colors">SaaS Pricing</a>
                        <a href="#roi" className="hover:text-foreground transition-colors">ROI Calculator</a>
                        <Link href="/kiosk" className="hover:text-amber-500 flex items-center gap-1 transition-colors">
                            <MonitorPlay className="h-3.5 w-3.5" />
                            <span>Kiosk Demo</span>
                        </Link>
                    </nav>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-3">
                        <ThemeToggle />

                        {auth?.user ? (
                            <Link href="/dashboard">
                                <SquircleButton variant="gold" size="sm" icon={ArrowRight}>
                                    Open Console
                                </SquircleButton>
                            </Link>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Link href="/login">
                                    <SquircleButton variant="outline" size="sm" className="text-xs border-white/15">
                                        Owner Login
                                    </SquircleButton>
                                </Link>
                                <Link href="/register-gym" className="hidden sm:inline-flex">
                                    <SquircleButton variant="gold" size="sm" icon={Sparkles}>
                                        Register Gym
                                    </SquircleButton>
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* HERO SECTION */}
            <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
                <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(245,158,11,0.15),transparent)]" />
                <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_40%_at_80%_60%,rgba(6,182,212,0.08),transparent)]" />

                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-8">
                    <ScrollReveal direction="down" distance={15}>
                        <div className="flex flex-col items-center gap-3">
                            <BrandLogo
                                variant="symbol"
                                size="lg"
                                className="h-14 sm:h-16 w-auto opacity-95 transition-transform hover:scale-105 drop-shadow-md"
                                priority
                            />
                            <div className="badge-athletic badge-athletic-gold shadow-sm animate-in fade-in duration-500">
                                <Sparkles className="h-3.5 w-3.5 text-brand-gold animate-pulse" />
                                <span>Commercial Multi-Tenant Gym Management Platform</span>
                                <span className="h-1 w-1 rounded-full bg-brand-gold" />
                                <span className="text-foreground">Laravel 13 &middot; React 19 &middot; Glass UI</span>
                            </div>
                        </div>
                    </ScrollReveal>

                    <ScrollReveal delay={0.1}>
                        <h1 className="mx-auto max-w-4xl type-hero">
                            The Operating System for Modern Gyms, Athletic Clubs & Chains.
                        </h1>
                    </ScrollReveal>

                    <ScrollReveal delay={0.2}>
                        <p className="mx-auto max-w-2xl type-lead">
                            Unified reception QR kiosk stations, 430+ exercise routine builders, Apple iOS glass member passes, and bulletproof multi-tenant financial shields. Built to eliminate desk chaos and recover lost dues.
                        </p>
                    </ScrollReveal>

                    <ScrollReveal delay={0.25}>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                            <Link href="/register-gym" className="w-full sm:w-auto">
                                <SquircleButton variant="gold" size="lg" className="w-full text-sm font-bold shadow-lg shadow-amber-500/20" icon={ArrowRight}>
                                    Start 14-Day Free Trial
                                </SquircleButton>
                            </Link>
                            <Link href="/kiosk" className="w-full sm:w-auto">
                                <SquircleButton variant="glass" size="lg" className="w-full text-sm" icon={MonitorPlay}>
                                    Live Reception Kiosk Demo
                                </SquircleButton>
                            </Link>
                            <Link href="/login" className="w-full sm:w-auto">
                                <SquircleButton variant="outline" size="lg" className="w-full text-sm border-white/15" icon={Lock}>
                                    Gym Owner Console
                                </SquircleButton>
                            </Link>
                        </div>
                    </ScrollReveal>

                    {/* Telemetry Badges */}
                    <ScrollReveal delay={0.35}>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto pt-6 text-left">
                            <div className="p-3.5 squircle-md bg-muted/40 border border-border/60 hover:border-brand-gold/30 transition-colors">
                                <div className="type-caption">Kiosk Reliability</div>
                                <div className="text-lg type-metric text-emerald-500 mt-0.5">99.98%</div>
                                <div className="type-kicker">Contactless entry</div>
                            </div>
                            <div className="p-3.5 squircle-md bg-muted/40 border border-border/60 hover:border-brand-gold/30 transition-colors">
                                <div className="type-caption">Master Catalog</div>
                                <div className="text-lg type-metric text-brand-gold mt-0.5">430+ Moves</div>
                                <div className="type-kicker">7 Preset splits</div>
                            </div>
                            <div className="p-3.5 squircle-md bg-muted/40 border border-border/60 hover:border-brand-gold/30 transition-colors">
                                <div className="type-caption">Option A Shield</div>
                                <div className="text-lg type-metric text-brand-cyan mt-0.5">Owner-Only</div>
                                <div className="type-kicker">Gross revenue lock</div>
                            </div>
                            <div className="p-3.5 squircle-md bg-muted/40 border border-border/60 hover:border-brand-gold/30 transition-colors">
                                <div className="type-caption">Tenant Isolation</div>
                                <div className="text-lg type-metric text-foreground mt-0.5">Subdomain</div>
                                <div className="type-kicker">&#123;slug&#125;.fitforge.com</div>
                            </div>
                        </div>
                    </ScrollReveal>
                </div>
            </section>

            {/* 4 CORE SOFTWARE ENGINES */}
            <section id="engines" className="py-16 sm:py-24 border-t border-border/60 bg-muted/10">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
                    <ScrollReveal>
                        <div className="text-center max-w-2xl mx-auto space-y-3">
                            <h2 className="type-eyebrow">Engineered For Modern Athletic Facilities</h2>
                            <h3 className="type-h2">Four Proprietary Automation Engines</h3>
                            <p className="type-body">FitForge replaces fragmented spreadsheets and legacy desktop software with cohesive cloud engines.</p>
                        </div>
                    </ScrollReveal>

                    <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Engine 1: Front Desk Kiosk */}
                        <StaggerItem>
                            <GlassCard radius="lg" className="h-full p-7 space-y-4 border-amber-500/20 bg-gradient-to-b from-amber-500/5 to-transparent hover:translate-y-[-2px] transition-transform">
                                <div className="h-11 w-11 rounded-[14px] bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                                    <QrCode className="h-6 w-6" />
                                </div>
                                <h4 className="text-lg font-bold text-foreground">1. Contactless Reception Kiosk Station</h4>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Fullscreen tablet station at reception. Evaluates 10 access status codes in under 120ms with audible audio chime and 10-second anti-duplicate cooldown protection.
                                </p>
                                <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-amber-500">
                                    <Link href="/kiosk" className="inline-flex items-center gap-1 hover:underline">
                                        Launch interactive kiosk demo <ArrowRight className="h-3 w-3" />
                                    </Link>
                                </div>
                            </GlassCard>
                        </StaggerItem>

                        {/* Engine 2: iOS Glass Member Experience */}
                        <StaggerItem>
                            <GlassCard radius="lg" className="h-full p-7 space-y-4 border-cyan-500/20 bg-gradient-to-b from-cyan-500/5 to-transparent hover:translate-y-[-2px] transition-transform">
                                <div className="h-11 w-11 rounded-[14px] bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                                    <Dumbbell className="h-6 w-6" />
                                </div>
                                <h4 className="text-lg font-bold text-foreground">2. Apple iOS Glass Member Experience</h4>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Day-specific routine resolution (Push/Pull/Legs, Arnold Split), real-time set volume accumulation, interactive rest countdown timers, and Mifflin–St Jeor BMR/TDEE nutrition targets.
                                </p>
                                <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-cyan-400">
                                    <span>430+ Exercises &middot; Rest Timers &middot; Streaks</span>
                                </div>
                            </GlassCard>
                        </StaggerItem>

                        {/* Engine 3: Option A Financial Shield */}
                        <StaggerItem>
                            <GlassCard radius="lg" className="h-full p-7 space-y-4 border-emerald-500/20 bg-gradient-to-b from-emerald-500/5 to-transparent hover:translate-y-[-2px] transition-transform">
                                <div className="h-11 w-11 rounded-[14px] bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                                    <Shield className="h-6 w-6" />
                                </div>
                                <h4 className="text-lg font-bold text-foreground">3. Option A Financial Security Shield</h4>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Strictly enforces that front desk staff and managers cannot view gross turnover or initiate direct refunds. All cashflow reconciliations remain exclusive to the verified Gym Owner.
                                </p>
                                <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-emerald-400">
                                    <span>2-Step Refund Authorization &middot; Immutable Audit Logs</span>
                                </div>
                            </GlassCard>
                        </StaggerItem>

                        {/* Engine 4: Rule A/B/C Lifecycle Automation */}
                        <StaggerItem>
                            <GlassCard radius="lg" className="h-full p-7 space-y-4 border-purple-500/20 bg-gradient-to-b from-purple-500/5 to-transparent hover:translate-y-[-2px] transition-transform">
                                <div className="h-11 w-11 rounded-[14px] bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                                    <Layers className="h-6 w-6" />
                                </div>
                                <h4 className="text-lg font-bold text-foreground">4. Rule A, B & C Membership Automation</h4>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Automated 60-day freeze ceilings (Rule A), seamless chronological renewal chaining (Rule B), and minimum initial down-payment threshold access gating (Rule C).
                                </p>
                                <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-purple-400">
                                    <span>Zero Revenue Leakage &middot; Automated Expiry Rollover</span>
                                </div>
                            </GlassCard>
                        </StaggerItem>
                    </StaggerContainer>
                </div>
            </section>

            {/* INTERACTIVE ROI & LEAKAGE CALCULATOR */}
            <section id="roi" className="py-16 sm:py-24 border-t border-border/60">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <ScrollReveal>
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                            <div className="lg:col-span-5 space-y-5 text-left">
                                <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/30">
                                    <Calculator className="h-3.5 w-3.5" />
                                    <span>Business Impact Estimator</span>
                                </div>
                                <h3 className="text-3xl sm:text-4xl font-black text-foreground tracking-tight">
                                    Calculate Your Gym's Revenue & Time Uplift
                                </h3>
                                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                    Legacy desktop software causes 8% to 14% revenue leakage from unmonitored guest visits, missed dues, and manual spreadsheet errors. See how much FitForge recovers.
                                </p>
                            </div>

                            <div className="lg:col-span-7">
                                <GlassCard radius="lg" glow="gold" className="p-6 sm:p-8 space-y-6">
                                    <div className="space-y-4">
                                        <div>
                                            <div className="flex justify-between text-xs font-bold mb-1.5">
                                                <span>Active Members: {memberCount}</span>
                                                <span className="text-amber-500 font-mono">Members</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="50"
                                                max="1500"
                                                step="25"
                                                value={memberCount}
                                                onChange={(e) => setMemberCount(Number(e.target.value))}
                                                className="w-full accent-amber-500 cursor-pointer"
                                            />
                                        </div>

                                        <div>
                                            <div className="flex justify-between text-xs font-bold mb-1.5">
                                                <span>Average Monthly Fee: ₹{avgMonthlyFee.toLocaleString()}</span>
                                                <span className="text-amber-500 font-mono">Per Member</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="1000"
                                                max="6000"
                                                step="100"
                                                value={avgMonthlyFee}
                                                onChange={(e) => setAvgMonthlyFee(Number(e.target.value))}
                                                className="w-full accent-amber-500 cursor-pointer"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-border/80 text-center">
                                        <div className="p-3.5 rounded-[12px] bg-muted/40 border border-border/60">
                                            <div className="text-xs text-muted-foreground">Desk Time Saved</div>
                                            <div className="text-xl font-black font-mono text-emerald-500 mt-1">~{hoursSavedPerMonth} hrs</div>
                                            <div className="text-[10px] text-muted-foreground">Monthly staff labor</div>
                                        </div>
                                        <div className="p-3.5 rounded-[12px] bg-muted/40 border border-border/60">
                                            <div className="text-xs text-muted-foreground">Recovered Dues</div>
                                            <div className="text-xl font-black font-mono text-amber-500 mt-1">₹{leakageRecovered.toLocaleString()}</div>
                                            <div className="text-[10px] text-muted-foreground">Leakage prevented</div>
                                        </div>
                                        <div className="p-3.5 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30">
                                            <div className="text-xs text-emerald-400 font-semibold">Net Monthly Uplift</div>
                                            <div className="text-xl font-black font-mono text-emerald-400 mt-1">+₹{netProfitGain.toLocaleString()}</div>
                                            <div className="text-[10px] text-emerald-300/80">After FitForge software</div>
                                        </div>
                                    </div>
                                </GlassCard>
                            </div>
                        </div>
                    </ScrollReveal>
                </div>
            </section>

            {/* SAAS SOFTWARE PRICING TIERS (FOR GYM OWNERS) */}
            <section id="pricing" className="py-16 sm:py-24 border-t border-border/60 bg-muted/10">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
                    <ScrollReveal>
                        <div className="text-center max-w-2xl mx-auto space-y-3">
                            <h2 className="text-xs font-bold uppercase tracking-widest text-amber-500">Transparent Software Subscriptions</h2>
                            <h3 className="text-2xl sm:text-4xl font-black text-foreground tracking-tight">FitForge SaaS Plans For Gym Owners</h3>
                            <p className="text-sm text-muted-foreground">Select the tier that fits your facility. All tiers include 14 days free trial and zero lock-in contracts.</p>

                            {/* Currency Toggle */}
                            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border mt-3 text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() => setCurrency('INR')}
                                    className={`px-3 py-1 rounded-[8px] transition-all ${currency === 'INR' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    ₹ INR (India)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrency('USD')}
                                    className={`px-3 py-1 rounded-[8px] transition-all ${currency === 'USD' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    $ USD (Global)
                                </button>
                            </div>
                        </div>
                    </ScrollReveal>

                    <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                        {activePlans.map((plan) => {
                            const priceDisplay = currency === 'INR' ? plan.price_inr : plan.price_usd;

                            return (
                                <StaggerItem key={plan.id}>
                                    <GlassCard
                                        radius="lg"
                                        glow={plan.popular ? 'gold' : 'none'}
                                        className={`h-full p-7 flex flex-col justify-between space-y-6 ${
                                            plan.popular
                                                ? 'border-amber-500/50 bg-gradient-to-b from-amber-500/10 via-background/80 to-background/95 ring-2 ring-amber-500/30'
                                                : 'border-border/80'
                                        }`}
                                    >
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between">
                                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                                                    plan.popular ? 'bg-amber-500 text-slate-950 font-black' : 'bg-muted border border-border text-muted-foreground'
                                                }`}>
                                                    {plan.badge}
                                                </span>
                                                {plan.popular && (
                                                    <span className="text-[11px] font-bold text-amber-500 flex items-center gap-1 font-mono">
                                                        <Flame className="h-3.5 w-3.5" /> Recommended
                                                    </span>
                                                )}
                                            </div>

                                            <div>
                                                <h4 className="text-xl font-black text-foreground">{plan.name}</h4>
                                                <p className="text-xs text-muted-foreground mt-1 min-h-[32px]">{plan.description}</p>
                                            </div>

                                            <div className="pt-2">
                                                <span className="text-3xl sm:text-4xl font-black font-mono text-foreground">{priceDisplay}</span>
                                                <span className="text-xs text-muted-foreground font-semibold"> {plan.period}</span>
                                            </div>

                                            <ul className="space-y-2.5 pt-3 border-t border-border/80 text-xs">
                                                {plan.features.map((feat, idx) => (
                                                    <li key={idx} className="flex items-start gap-2.5 text-muted-foreground">
                                                        <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                                                        <span className="text-foreground/90">{feat}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <div className="pt-4">
                                            <Link href={`/register-gym?plan=${plan.id}`} className="w-full block">
                                                <SquircleButton
                                                    variant={plan.popular ? 'gold' : 'glass'}
                                                    className="w-full text-xs font-bold"
                                                    icon={ArrowRight}
                                                >
                                                    {plan.cta}
                                                </SquircleButton>
                                            </Link>
                                        </div>
                                    </GlassCard>
                                </StaggerItem>
                            );
                        })}
                    </StaggerContainer>
                </div>
            </section>

            {/* DEDICATED SUBDOMAIN ARCHITECTURE SHOWCASE */}
            <section className="py-16 sm:py-20 border-t border-border/60">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
                    <ScrollReveal>
                        <BrandLogo
                            variant="promotional"
                            size="md"
                            className="h-9 sm:h-11 w-auto mx-auto mb-4"
                        />
                        <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                            <Globe className="h-3.5 w-3.5" />
                            <span>Instant Multi-Tenant Provisioning</span>
                        </div>

                        <h3 className="text-2xl sm:text-3xl font-black text-foreground mt-4">
                            Every Facility Receives Their Dedicated Subdomain
                        </h3>

                        <p className="mx-auto max-w-xl text-xs sm:text-sm text-muted-foreground mt-3">
                            Your members access your gym's custom welcome screen at <span className="font-mono text-amber-500 font-bold">&#123;your-gym&#125;.fitforge.com</span> or your custom domain with independent member bookings, packages, and trainer rosters.
                        </p>

                        <div className="pt-6">
                            <Link href="/register-gym">
                                <SquircleButton variant="gold" size="lg" icon={Sparkles}>
                                    Claim Your Gym Subdomain Today
                                </SquircleButton>
                            </Link>
                        </div>
                    </ScrollReveal>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="border-t border-border/80 bg-background/90 py-10 mt-auto">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <BrandLogo
                            variant="primary"
                            size="sm"
                            className="h-7 w-auto shrink-0"
                        />
                        <span className="hidden sm:inline text-border">|</span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                            {BRAND_SLOGAN}
                        </span>
                        <span className="hidden sm:inline text-border">|</span>
                        <span>&copy; {new Date().getFullYear()} FitForge &middot; Elite Athletic Operating System</span>
                    </div>

                    <div className="flex items-center gap-6">
                        <Link href="/kiosk" className="hover:text-foreground transition-colors">Kiosk Mode</Link>
                        <Link href="/design-system" className="hover:text-foreground transition-colors">Design System</Link>
                        <Link href="/login" className="hover:text-foreground transition-colors">Owner Console</Link>
                        <Link href="/register-gym" className="text-amber-500 hover:text-amber-400 font-bold transition-colors">Register Gym</Link>
                    </div>
                </div>
            </footer>
        </PageTransition>
    );
}
