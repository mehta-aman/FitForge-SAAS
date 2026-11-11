import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { dashboard, login, register } from '@/routes';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
    Dumbbell,
    Sparkles,
    Shield,
    QrCode,
    Users,
    CheckCircle2,
    Clock,
    MapPin,
    Building2,
    ArrowRight,
    Activity,
    CreditCard,
    Layers,
} from 'lucide-react';

export default function Welcome() {
    const { auth } = usePage().props as any;

    const packages = [
        {
            title: 'Basic Monthly Pass',
            price: '₹2,500',
            duration: '1 Month',
            category: 'Strength & Conditioning',
            popular: false,
            features: [
                'Unlimited gym floor access',
                'In-app workout routine logging',
                'Contactless QR code scanner check-in',
                'Locker room & shower access',
                'Free fitness assessment on joining',
            ],
        },
        {
            title: 'Elite Annual VIP',
            price: '₹18,000',
            duration: '12 Months (Best Value)',
            category: 'All-Access VIP Club',
            popular: true,
            features: [
                'Unlimited 24/7 priority floor access',
                'Dedicated certified coach assignment',
                'Weekly biometric tracking & body composition',
                'Complimentary membership freeze (up to 60 days)',
                'Priority reception kiosk check-in',
                'Free FitForge athletic shaker & gear',
            ],
        },
        {
            title: 'Premium Quarterly Pass',
            price: '₹6,500',
            duration: '3 Months (Save 15%)',
            category: 'CrossFit & Hypertrophy',
            popular: false,
            features: [
                'Full gym floor & functional zone access',
                'Biometric weight & body fat tracking',
                '1-time complimentary 14-day pass freeze',
                'Custom workout split template',
                'In-app streak & habit tracker',
            ],
        },
    ];

    const facilityHours = [
        { day: 'Monday – Friday', hours: '05:30 AM – 10:30 PM', peak: '06:00 PM – 08:30 PM' },
        { day: 'Saturday', hours: '06:00 AM – 09:30 PM', peak: '08:00 AM – 11:00 AM' },
        { day: 'Sunday (Recovery & Yoga)', hours: '07:00 AM – 01:00 PM', peak: '08:30 AM – 11:30 AM' },
    ];

    return (
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col">
            <Head title="FitForge Elite Gym — Athletic Performance & Modern Training" />

            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/80 backdrop-blur-xl transition-all">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    {/* Brand Identity */}
                    <div className="flex items-center gap-3">
                        <Link href="/" className="flex items-center gap-2.5 group">
                            <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-sm font-black tracking-tighter text-lg transition-transform group-hover:scale-105">
                                FF
                            </div>
                            <div className="flex flex-col">
                                <span className="text-base font-extrabold tracking-tight text-foreground font-mono">
                                    FITFORGE
                                </span>
                                <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                    <Building2 className="h-2.5 w-2.5" />
                                    FitForge Elite Gym
                                </span>
                            </div>
                        </Link>
                    </div>

                    {/* Navigation Links */}
                    <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-muted-foreground">
                        <Link href="/register-gym" className="text-amber-500 hover:text-amber-400 font-bold flex items-center gap-1 transition-colors">
                            <Building2 className="h-3.5 w-3.5" />
                            <span>Register Gym (SaaS)</span>
                        </Link>
                        <a href="#saas-pricing" className="hover:text-foreground transition-colors">
                            Software Pricing
                        </a>
                        <a href="#memberships" className="hover:text-foreground transition-colors">
                            Club Passes
                        </a>
                        <Link href="/kiosk" className="hover:text-foreground transition-colors flex items-center gap-1">
                            <QrCode className="h-3.5 w-3.5 text-amber-500" />
                            <span>Reception Kiosk</span>
                        </Link>
                        <Link href="/super-admin/gyms" className="hover:text-foreground transition-colors flex items-center gap-1">
                            <Shield className="h-3.5 w-3.5 text-purple-400" />
                            <span>Super Admin</span>
                        </Link>
                    </nav>

                    {/* Right Action Buttons */}
                    <div className="flex items-center gap-3">
                        <ThemeToggle variant="compact" />

                        <Link href="/register-gym" className="hidden sm:inline-flex">
                            <SquircleButton variant="gold" size="sm" icon={Building2}>
                                Register Gym
                            </SquircleButton>
                        </Link>

                        {auth?.user ? (
                            <Link href={dashboard()}>
                                <SquircleButton variant="glass" size="sm" icon={Activity}>
                                    Dashboard
                                </SquircleButton>
                            </Link>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Link href={login()}>
                                    <SquircleButton variant="glass" size="sm">
                                        Sign In
                                    </SquircleButton>
                                </Link>
                                <Link href={register()}>
                                    <SquircleButton variant="outline" size="sm" icon={ArrowRight}>
                                        Join Club
                                    </SquircleButton>
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1">
                {/* Hero Section */}
                <section className="relative overflow-hidden py-16 sm:py-24 border-b border-border/60">
                    {/* Ambient Glow Orbs */}
                    <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-amber-500/10 blur-[120px]" />
                    <div className="pointer-events-none absolute top-1/2 right-10 h-72 w-72 rounded-full bg-sky-500/10 blur-[100px]" />

                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
                        <div className="text-center max-w-3xl mx-auto space-y-6">
                            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>Apple iOS Glassmorphism & High-Performance Athletic Training</span>
                            </div>

                            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-foreground font-mono leading-none">
                                TRANSFORM YOUR BODY. <br />
                                <span className="bg-gradient-to-r from-amber-500 via-amber-400 to-sky-400 bg-clip-text text-transparent">
                                    ELEVATE PERFORMANCE.
                                </span>
                            </h1>

                            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                                Welcome to FitForge Elite Gym. Experience frictionless contactless QR check-ins, structured daily workout splits, transparent billing ledgers, and biometric progress tracking.
                            </p>

                            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                                <Link href={register()}>
                                    <SquircleButton variant="gold" size="lg" icon={ArrowRight}>
                                        Start Your Membership
                                    </SquircleButton>
                                </Link>
                                <a href="#memberships">
                                    <SquircleButton variant="glass" size="lg" icon={CreditCard}>
                                        View Pricing Tiers
                                    </SquircleButton>
                                </a>
                            </div>
                        </div>

                        {/* Real-Time Facility Metrics Strip */}
                        <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
                            <GlassCard radius="md" glow="gold" className="p-4 text-center space-y-1">
                                <div className="text-2xl sm:text-3xl font-black text-foreground font-mono">342+</div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Active Athletes</div>
                            </GlassCard>
                            <GlassCard radius="md" glow="cyan" className="p-4 text-center space-y-1">
                                <div className="text-2xl sm:text-3xl font-black text-foreground font-mono">100%</div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contactless QR</div>
                            </GlassCard>
                            <GlassCard radius="md" className="p-4 text-center space-y-1">
                                <div className="text-2xl sm:text-3xl font-black text-foreground font-mono">80+</div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Guided Exercises</div>
                            </GlassCard>
                            <GlassCard radius="md" className="p-4 text-center space-y-1">
                                <div className="text-2xl sm:text-3xl font-black text-foreground font-mono">7 Days</div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Facility Access</div>
                            </GlassCard>
                        </div>
                    </div>
                </section>

                {/* FitForge SaaS Platform Pricing Section */}
                <section id="saas-pricing" className="py-16 sm:py-20 border-b border-border/60 bg-gradient-to-b from-transparent via-amber-500/[0.02] to-transparent">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20 inline-block">
                                SaaS Platform Plans for Gym Owners
                            </span>
                            <h2 className="text-3xl font-black tracking-tight text-foreground font-mono sm:text-4xl">
                                FITFORGE COMMERCIAL LICENSING
                            </h2>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                                Scale your gym facility with dedicated subdomain routing, contactless reception kiosks, member glass portals, and Option A financial shields.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
                            {/* Starter Club */}
                            <GlassCard className="p-6 sm:p-8 border-white/10 flex flex-col justify-between">
                                <div className="space-y-4">
                                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Starter Club</span>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-3xl sm:text-4xl font-black font-mono">₹3,999</span>
                                        <span className="text-xs text-muted-foreground font-medium">/month</span>
                                    </div>
                                    <p className="text-xs text-muted-foreground">Ideal for single-location boutique gyms & studios.</p>
                                    <ul className="space-y-2.5 text-xs text-muted-foreground pt-3 border-t border-white/10">
                                        <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Up to 250 Active Members</li>
                                        <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> 1 Reception Kiosk Station</li>
                                        <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Smart Passes & Rule B Renewals</li>
                                        <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Dedicated Subdomain Provisioning</li>
                                    </ul>
                                </div>
                                <div className="pt-6">
                                    <Link href="/register-gym" className="w-full block">
                                        <SquircleButton variant="outline" className="w-full text-xs py-2.5 border-white/15">
                                            Register Gym on Starter
                                        </SquircleButton>
                                    </Link>
                                </div>
                            </GlassCard>

                            {/* Pro Performance */}
                            <GlassCard glow="gold" className="p-6 sm:p-8 border-amber-500/40 bg-amber-500/5 relative flex flex-col justify-between shadow-xl shadow-amber-500/10">
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow">
                                    Most Popular Choice
                                </div>
                                <div className="space-y-4">
                                    <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Pro Performance</span>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-3xl sm:text-4xl font-black font-mono text-amber-300">₹7,999</span>
                                        <span className="text-xs text-muted-foreground font-medium">/month</span>
                                    </div>
                                    <p className="text-xs text-muted-foreground">For growing athletic clubs and medium-to-large facilities.</p>
                                    <ul className="space-y-2.5 text-xs text-muted-foreground pt-3 border-t border-amber-500/20">
                                        <li className="flex items-center gap-2 text-foreground font-medium"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Up to 1,000 Active Members</li>
                                        <li className="flex items-center gap-2 text-foreground font-medium"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Unlimited Kiosk Check-In Stations</li>
                                        <li className="flex items-center gap-2 text-foreground font-medium"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Day-Specific Routine Planner</li>
                                        <li className="flex items-center gap-2 text-foreground font-medium"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Option A Financial Shield RBAC</li>
                                        <li className="flex items-center gap-2 text-foreground font-medium"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Two-Step Refund Review Workflow</li>
                                        <li className="flex items-center gap-2 text-foreground font-medium"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> PDF Invoicing & Dompdf Receipts</li>
                                    </ul>
                                </div>
                                <div className="pt-6">
                                    <Link href="/register-gym" className="w-full block">
                                        <SquircleButton variant="gold" className="w-full text-xs py-2.5 font-bold shadow-lg shadow-amber-500/25">
                                            Register Facility (Pro) &rarr;
                                        </SquircleButton>
                                    </Link>
                                </div>
                            </GlassCard>

                            {/* Enterprise Multi-Branch */}
                            <GlassCard className="p-6 sm:p-8 border-white/10 flex flex-col justify-between">
                                <div className="space-y-4">
                                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Enterprise Multi-Branch</span>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-3xl sm:text-4xl font-black font-mono">₹14,999</span>
                                        <span className="text-xs text-muted-foreground font-medium">/month</span>
                                    </div>
                                    <p className="text-xs text-muted-foreground">For gym franchises and multi-location sports chains.</p>
                                    <ul className="space-y-2.5 text-xs text-muted-foreground pt-3 border-t border-white/10">
                                        <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" /> Unlimited Members & Passes</li>
                                        <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" /> Custom Domain Support</li>
                                        <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" /> Multi-Branch Rollup Dashboard</li>
                                        <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" /> Dedicated Account Manager & 24/7 SLA</li>
                                    </ul>
                                </div>
                                <div className="pt-6">
                                    <Link href="/register-gym" className="w-full block">
                                        <SquircleButton variant="outline" className="w-full text-xs py-2.5 border-white/15">
                                            Register Enterprise
                                        </SquircleButton>
                                    </Link>
                                </div>
                            </GlassCard>
                        </div>
                    </div>
                </section>

                {/* Membership Pricing Section */}
                <section id="memberships" className="py-16 sm:py-20 border-b border-border/60">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                Transparent Pricing
                            </span>
                            <h2 className="text-3xl font-black tracking-tight text-foreground font-mono sm:text-4xl">
                                MEMBERSHIP PACKAGES
                            </h2>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                                No hidden processing charges. Full itemized receipts issued instantly with payment support for UPI, Card, and Cash.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto items-stretch">
                            {packages.map((pkg, index) => (
                                <GlassCard
                                    key={index}
                                    radius="lg"
                                    glow={pkg.popular ? 'gold' : 'none'}
                                    className={`p-6 sm:p-8 flex flex-col justify-between space-y-6 ${
                                        pkg.popular ? 'border-amber-500/50 ring-1 ring-amber-500/20' : ''
                                    }`}
                                >
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                                {pkg.category}
                                            </span>
                                            {pkg.popular && (
                                                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950">
                                                    VIP Tier
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="text-xl font-extrabold text-foreground">{pkg.title}</h3>
                                        <div className="text-3xl sm:text-4xl font-black text-foreground font-mono">
                                            {pkg.price}
                                            <span className="text-xs font-normal text-muted-foreground ml-1.5">/ {pkg.duration}</span>
                                        </div>

                                        <div className="border-t border-border/60 pt-4 space-y-2.5">
                                            {pkg.features.map((feat, fIdx) => (
                                                <div key={fIdx} className="flex items-start gap-2.5 text-xs text-foreground">
                                                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                                                    <span>{feat}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-4">
                                        <Link href={register()}>
                                            <SquircleButton
                                                variant={pkg.popular ? 'gold' : 'glass'}
                                                className="w-full text-xs font-bold"
                                                icon={ArrowRight}
                                            >
                                                Select Package
                                            </SquircleButton>
                                        </Link>
                                    </div>
                                </GlassCard>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Operating Hours & Amenities Section */}
                <section id="hours" className="py-16 sm:py-20">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                            {/* Operating Hours Table */}
                            <GlassCard radius="lg" className="p-6 sm:p-8 space-y-6">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                        <Clock className="h-4 w-4" />
                                        <span>Operating Schedule</span>
                                    </div>
                                    <h3 className="text-2xl font-black text-foreground font-mono">FACILITY TIMINGS</h3>
                                </div>

                                <div className="divide-y divide-border/60">
                                    {facilityHours.map((schedule, sIdx) => (
                                        <div key={sIdx} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                                            <span className="font-bold text-foreground">{schedule.day}</span>
                                            <div className="flex items-center gap-3">
                                                <span className="font-mono text-muted-foreground">{schedule.hours}</span>
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted border border-border text-muted-foreground">
                                                    Peak: {schedule.peak}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="pt-2 text-xs text-muted-foreground flex items-center gap-2">
                                    <MapPin className="h-4 w-4 text-amber-500 shrink-0" />
                                    <span>Sector 14, Main Commercial Boulevard, Chittorgarh, Rajasthan</span>
                                </div>
                            </GlassCard>

                            {/* Features Showcase */}
                            <div className="space-y-4">
                                <span className="text-xs font-bold uppercase tracking-wider text-sky-500">
                                    Next-Generation Facility
                                </span>
                                <h3 className="text-3xl font-black tracking-tight text-foreground font-mono">
                                    BUILT FOR SERIOUS PROGRESS
                                </h3>
                                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                    FitForge combines professional strength and hypertrophy equipment with an intelligent software companion. Scan your attendance in under 2 seconds, follow customized split workouts, and watch your consistency score soar.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                    {[
                                        { title: 'Contactless QR Check-Ins', desc: 'Instant check-in via in-app camera or reception kiosk.' },
                                        { title: 'Itemized Digital Receipts', desc: 'Full payment transparency with partial balance support.' },
                                        { title: 'Hevy-Inspired Workout Logs', desc: 'Track sets, reps, weight, and automated rest intervals.' },
                                        { title: 'Automated Pass Lifecycles', desc: 'Seamless renewals and verified medical pass freezes.' },
                                    ].map((item, idx) => (
                                        <GlassCard key={idx} radius="sm" className="p-3.5 space-y-1">
                                            <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                <CheckCircle2 className="h-3.5 w-3.5 text-amber-500" />
                                                <span>{item.title}</span>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                                        </GlassCard>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="border-t border-border/60 bg-background/90 py-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-foreground">FITFORGE</span>
                        <span>© 2026 FitForge SaaS. All rights reserved.</span>
                    </div>

                    <div className="flex items-center gap-4">
                        <Link href="/kiosk" className="hover:text-foreground">Reception Kiosk</Link>
                        <Link href="/design-system" className="hover:text-foreground">UI Design System</Link>
                        <Link href={login()} className="hover:text-foreground">Staff Login</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
