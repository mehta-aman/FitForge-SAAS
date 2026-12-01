import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { BrandLogo } from '@/components/brand-logo';
import { GymLogo, useGymFavicon } from '@/components/gym-logo';
import { PageTransition, ScrollReveal, StaggerContainer, StaggerItem } from '@/components/ui/animated';
import {
    Dumbbell,
    Sparkles,
    Shield,
    CheckCircle2,
    Clock,
    MapPin,
    Building2,
    ArrowRight,
    Activity,
    CreditCard,
    Phone,
    Mail,
    User,
    Lock,
    QrCode,
    Check,
    X,
    LoaderCircle,
    Award,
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

export default function GymPortal({ gym, packages, trainers, amenities, facilityHours }: Props) {
    const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);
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

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        phone: '',
        gender: 'Male',
        birthdate: '',
        package_id: '',
        initial_deposit: '',
        payment_method: 'UPI',
    });

    const openEnrollment = (pkg: PackageItem) => {
        setSelectedPackage(pkg);
        setData({
            ...data,
            package_id: String(pkg.id),
            initial_deposit: String(pkg.price), // Default to 100% full payment
        });
        setEnrollModalOpen(true);
    };

    const handleEnrollSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/gym/${gym.slug}/join`, {
            onSuccess: () => {
                setEnrollModalOpen(false);
                reset();
            },
        });
    };

    const currency = gym.currency_symbol || '₹';
    useGymFavicon(gym.favicon_url);

    return (
        <PageTransition className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col">
            <Head title={`${gym.name} — Official Athletic Portal & Membership Passes`} />

            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/80 backdrop-blur-xl transition-all">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    {/* Brand Identity */}
                    <Link href={`/gym/${gym.slug}`} className="flex items-center gap-2.5">
                        <GymLogo
                            gym={gym}
                            size="md"
                            rounded="xl"
                            className="shadow-md"
                            fallback={
                                <div
                                    className="w-10 h-10 rounded-2xl p-[1px] shadow-lg flex items-center justify-center font-black text-sm text-slate-950"
                                    style={{ backgroundColor: gym.brand_color || '#6366f1' }}
                                >
                                    <Dumbbell className="w-5 h-5 text-white" />
                                </div>
                            }
                        />
                        <div className="flex flex-col">
                            <span className="font-extrabold text-base tracking-tight text-foreground font-mono">
                                {gym.name}
                            </span>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-amber-500 flex items-center gap-1 font-mono">
                                {gym.slug}.fitforge.app
                            </span>
                        </div>
                    </Link>

                    {/* Navigation Links */}
                    <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-muted-foreground">
                        <a href="#packages" className="hover:text-foreground transition-colors">
                            Membership Plans
                        </a>
                        <a href="#coaches" className="hover:text-foreground transition-colors">
                            Certified Coaches
                        </a>
                        <a href="#amenities" className="hover:text-foreground transition-colors">
                            Amenities
                        </a>
                        <a href="#schedule" className="hover:text-foreground transition-colors">
                            Operating Hours
                        </a>
                        <Link href={`/kiosk/${gym.slug}`} className="hover:text-foreground transition-colors flex items-center gap-1">
                            <QrCode className="w-3.5 h-3.5 text-amber-500" />
                            <span>Reception Kiosk</span>
                        </Link>
                    </nav>

                    {/* Right Action Buttons */}
                    <div className="flex items-center gap-3">
                        <ThemeToggle variant="compact" />
                        <Link href="/login">
                            <SquircleButton variant="glass" size="sm">
                                Member Sign In
                            </SquircleButton>
                        </Link>
                        {packages.length > 0 && (
                            <SquircleButton
                                variant="gold"
                                size="sm"
                                icon={ArrowRight}
                                onClick={() => openEnrollment(packages[0])}
                            >
                                Join Now
                            </SquircleButton>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1">
                {/* Hero Section */}
                <section className="relative overflow-hidden py-16 sm:py-24 border-b border-border/60">
                    <div
                        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full blur-[140px] opacity-25"
                        style={{ backgroundColor: gym.brand_color || '#6366f1' }}
                    />

                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
                        <div className="text-center max-w-3xl mx-auto space-y-6">
                            {(gym.logo_url || gym.secondary_logo_url) && (
                                <div className="flex justify-center">
                                    <GymLogo
                                        gym={gym}
                                        variant={gym.secondary_logo_url ? 'secondary' : 'primary'}
                                        size="xl"
                                        rounded="2xl"
                                        className="h-24 w-24 p-2 shadow-2xl border-2 border-white/20"
                                    />
                                </div>
                            )}
                            <div className="badge-athletic badge-athletic-gold mx-auto">
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Official Facility Portal &middot; Powered by FitForge SaaS</span>
                            </div>

                            <h1 className="type-hero font-mono leading-none">
                                WELCOME TO <br />
                                <span
                                    className="bg-clip-text text-transparent bg-gradient-to-r from-amber-500 via-indigo-400 to-sky-400 uppercase"
                                    style={{
                                        backgroundImage: `linear-gradient(to right, ${gym.brand_color || '#6366f1'}, #f59e0b, #38bdf8)`,
                                    }}
                                >
                                    {gym.name}
                                </span>
                            </h1>

                            <p className="type-lead max-w-2xl mx-auto">
                                Elite athletic performance, structured hypertrophy routines, transparent payment ledgers, and 100% contactless QR door check-in.
                            </p>

                            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground font-medium pt-2">
                                <span className="flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-amber-500" /> {gym.address}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 text-emerald-400" /> {gym.phone}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-sky-400" /> {gym.email}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                                {packages.length > 0 && (
                                    <SquircleButton
                                        variant="gold"
                                        size="lg"
                                        icon={ArrowRight}
                                        onClick={() => openEnrollment(packages[0])}
                                    >
                                        Enroll Now & Get Pass
                                    </SquircleButton>
                                )}
                                <a href="#packages">
                                    <SquircleButton variant="glass" size="lg" icon={CreditCard}>
                                        Browse Membership Plans
                                    </SquircleButton>
                                </a>
                                <SquircleButton
                                    variant="outline"
                                    size="lg"
                                    icon={QrCode}
                                    onClick={() => setRequestAccessOpen(true)}
                                    className="border-white/15"
                                >
                                    Request Free Trial Pass
                                </SquircleButton>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 1: Membership Packages Grid */}
                <section id="packages" className="py-16 sm:py-20 border-b border-border/60">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
                            <span className="type-eyebrow">
                                Transparent Pricing
                            </span>
                            <h2 className="type-h2 font-mono">
                                MEMBERSHIP PASSES & TIERS
                            </h2>
                            <p className="type-body">
                                All plans include contactless QR check-in, in-app workout routine logging, and itemized downloadable tax receipts.
                            </p>
                        </div>

                        {packages.length === 0 ? (
                            <GlassCard className="p-8 text-center border-dashed border-white/10 text-muted-foreground max-w-md mx-auto">
                                <Building2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm font-semibold">No packages published yet.</p>
                                <p className="text-xs mt-1">Check back shortly or visit our reception desk.</p>
                            </GlassCard>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
                                {packages.map((pkg, idx) => (
                                    <GlassCard
                                        key={pkg.id}
                                        glow={idx === 1 ? 'gold' : undefined}
                                        className={`p-6 sm:p-8 flex flex-col justify-between transition-all hover:scale-[1.01] ${
                                            idx === 1
                                                ? 'border-amber-500/40 bg-amber-500/5 relative shadow-xl shadow-amber-500/10'
                                                : 'border-white/10'
                                        }`}
                                    >
                                        {idx === 1 && (
                                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow">
                                                Most Popular Plan
                                            </div>
                                        )}

                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between">
                                                <span className="type-kicker">
                                                    {pkg.package_type || 'Pass'}
                                                </span>
                                                <span className="px-2.5 py-0.5 rounded-full type-pill bg-white/10 text-foreground font-mono">
                                                    {pkg.duration_days} Days
                                                </span>
                                            </div>

                                            <div>
                                                <h3 className="type-h3">{pkg.name}</h3>
                                                <div className="flex items-baseline gap-1 mt-2">
                                                    <span className="text-3xl sm:text-4xl type-metric">
                                                        {pkg.price_formatted}
                                                    </span>
                                                </div>
                                            </div>

                                            {pkg.description && (
                                                <p className="text-xs text-muted-foreground leading-relaxed">
                                                    {pkg.description}
                                                </p>
                                            )}

                                            {/* Rule C Initial Payment Telemetry */}
                                            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 space-y-1">
                                                <div className="flex items-center gap-1.5 font-bold">
                                                    <Shield className="w-3.5 h-3.5 text-amber-400" />
                                                    <span>Rule C Initial Payment Policy</span>
                                                </div>
                                                <p className="text-[11px] text-amber-200/80">
                                                    Minimum deposit of{' '}
                                                    <strong className="text-amber-300">
                                                        {currency}
                                                        {pkg.min_initial_required.toFixed(2)}
                                                    </strong>{' '}
                                                    required to activate door check-in pass.
                                                </p>
                                            </div>

                                            <ul className="space-y-2 text-xs text-muted-foreground pt-3 border-t border-white/10">
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                    Unlimited gym floor & equipment access
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                    Contactless QR reception check-in pass
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                    Daily workout routine split logging
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                    Downloadable official tax receipt & PDF
                                                </li>
                                            </ul>
                                        </div>

                                        <div className="pt-6">
                                            <SquircleButton
                                                onClick={() => openEnrollment(pkg)}
                                                variant={idx === 1 ? 'gold' : 'glass'}
                                                className="w-full text-xs py-2.5 font-bold flex items-center justify-center gap-2"
                                            >
                                                Select Plan & Enroll <ArrowRight className="w-3.5 h-3.5" />
                                            </SquircleButton>
                                        </div>
                                    </GlassCard>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Section 2: Certified Coaches & Trainers */}
                {trainers.length > 0 && (
                    <section id="coaches" className="py-16 sm:py-20 border-b border-border/60 bg-white/[0.01]">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
                                <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
                                    World-Class Coaching
                                </span>
                                <h2 className="text-3xl font-black tracking-tight text-foreground font-mono sm:text-4xl">
                                    CERTIFIED TRAINERS & COACHES
                                </h2>
                                <p className="text-xs sm:text-sm text-muted-foreground">
                                    Our coaching staff specializes in strength, conditioning, injury rehabilitation, and physique mastery.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                                {trainers.map((trainer) => (
                                    <GlassCard key={trainer.id} className="p-6 border-white/10 space-y-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center font-bold text-slate-950 text-base shadow-md">
                                                {trainer.name.charAt(0)}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-base text-foreground">{trainer.name}</h4>
                                                <p className="text-xs text-amber-500 font-semibold">{trainer.job_title}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2 text-xs">
                                            <div>
                                                <span className="text-muted-foreground block text-[11px] uppercase tracking-wider font-semibold">
                                                    Specialization:
                                                </span>
                                                <span className="font-medium text-foreground">{trainer.specialization}</span>
                                            </div>
                                            <p className="text-muted-foreground text-xs leading-relaxed">{trainer.bio}</p>
                                        </div>

                                        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                                            <span className="text-muted-foreground">Private Session:</span>
                                            <span className="font-bold text-amber-400 font-mono">
                                                {currency}
                                                {trainer.hourly_rate.toFixed(2)} / hr
                                            </span>
                                        </div>
                                    </GlassCard>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* Section 3: Amenities & Facility Hours */}
                <section id="amenities" className="py-16 sm:py-20 border-b border-border/60">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 max-w-6xl mx-auto">
                            {/* Amenities List */}
                            <div className="space-y-6">
                                <div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
                                        Premium Equipment
                                    </span>
                                    <h3 className="text-2xl font-black tracking-tight text-foreground font-mono mt-1">
                                        CLUB AMENITIES & SUITES
                                    </h3>
                                    <p className="text-xs text-muted-foreground mt-2">
                                        Engineered for serious athletes seeking precision biomechanics and rapid recovery.
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    {amenities.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3 text-xs font-medium text-foreground"
                                        >
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                            <span>{item}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Facility Hours Schedule */}
                            <div id="schedule" className="space-y-6">
                                <div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
                                        Schedule
                                    </span>
                                    <h3 className="text-2xl font-black tracking-tight text-foreground font-mono mt-1">
                                        OPERATING HOURS & PEAK ACCESS
                                    </h3>
                                    <p className="text-xs text-muted-foreground mt-2">
                                        Open 7 days a week for continuous training regimens.
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    {facilityHours.map((sched, idx) => (
                                        <GlassCard key={idx} className="p-4 border-white/10 space-y-1 text-xs">
                                            <div className="flex items-center justify-between font-bold text-foreground">
                                                <span>{sched.days}</span>
                                                <span className="font-mono text-amber-400">{sched.hours}</span>
                                            </div>
                                            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-white/5">
                                                <span>Peak Hours:</span>
                                                <span>{sched.peak}</span>
                                            </div>
                                        </GlassCard>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* MEMBER ENROLLMENT GLASS MODAL */}
            {enrollModalOpen && selectedPackage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
                    <GlassCard className="w-full max-w-xl p-6 sm:p-8 border-white/20 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                        <button
                            onClick={() => setEnrollModalOpen(false)}
                            className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className="space-y-1 mb-6">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 font-mono">
                                Membership Self-Enrollment
                            </span>
                            <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                                Join {gym.name}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Enrolling in <strong className="text-foreground">{selectedPackage.name}</strong> ({selectedPackage.price_formatted} for {selectedPackage.duration_days} days).
                            </p>
                        </div>

                        <form onSubmit={handleEnrollSubmit} className="space-y-4 text-xs">
                            <div className="space-y-3">
                                <div>
                                    <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                        Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Alex Hunter"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                    />
                                    {errors.name && <p className="text-rose-400 text-[11px] mt-1">{errors.name}</p>}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                            Email Address *
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            placeholder="alex@example.com"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                        {errors.email && <p className="text-rose-400 text-[11px] mt-1">{errors.email}</p>}
                                    </div>

                                    <div>
                                        <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                            Contact Phone
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="+91 98765 43210"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                            Password *
                                        </label>
                                        <input
                                            type="password"
                                            required
                                            placeholder="Min. 8 characters"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                        {errors.password && <p className="text-rose-400 text-[11px] mt-1">{errors.password}</p>}
                                    </div>

                                    <div>
                                        <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                            Confirm Password *
                                        </label>
                                        <input
                                            type="password"
                                            required
                                            placeholder="Repeat password"
                                            value={data.password_confirmation}
                                            onChange={(e) => setData('password_confirmation', e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                    </div>
                                </div>

                                {/* Rule C Initial Deposit Configuration */}
                                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2">
                                    <div className="flex items-center justify-between font-bold text-amber-300">
                                        <span className="flex items-center gap-1.5">
                                            <Shield className="w-3.5 h-3.5" /> Initial Payment Deposit
                                        </span>
                                        <span className="font-mono">
                                            Min: {currency}
                                            {selectedPackage.min_initial_required.toFixed(2)}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Pay the full amount now, or an initial partial deposit. Paying at or above the minimum threshold activates your door check-in pass immediately!
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                                                Deposit Amount ({currency})
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max={selectedPackage.price}
                                                step="1"
                                                value={data.initial_deposit}
                                                onChange={(e) => setData('initial_deposit', e.target.value)}
                                                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                                                Payment Method
                                            </label>
                                            <select
                                                value={data.payment_method}
                                                onChange={(e) => setData('payment_method', e.target.value)}
                                                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                            >
                                                <option value="UPI" className="bg-slate-900 text-white">UPI / Instant Transfer</option>
                                                <option value="Card" className="bg-slate-900 text-white">Credit / Debit Card</option>
                                                <option value="Cash" className="bg-slate-900 text-white">Pay Cash at Front Desk</option>
                                                <option value="Online" className="bg-slate-900 text-white">Online Portal</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                                <SquircleButton
                                    type="button"
                                    variant="outline"
                                    onClick={() => setEnrollModalOpen(false)}
                                    className="text-xs px-4 py-2"
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton
                                    type="submit"
                                    disabled={processing}
                                    variant="gold"
                                    className="text-xs px-6 py-2.5 font-bold flex items-center gap-2"
                                >
                                    {processing ? (
                                        <>
                                            <LoaderCircle className="w-3.5 h-3.5 animate-spin" /> Enrolling...
                                        </>
                                    ) : (
                                        <>
                                            Confirm & Activate Pass <Check className="w-3.5 h-3.5 stroke-[3]" />
                                        </>
                                    )}
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            )}

            {/* REQUEST ACCESS / FREE TRIAL MODAL */}
            {requestAccessOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
                    <GlassCard className="w-full max-w-lg p-6 sm:p-8 border-white/20 shadow-2xl relative">
                        <button
                            onClick={() => setRequestAccessOpen(false)}
                            className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className="space-y-1 mb-6">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500 font-mono">
                                Free Trial Access Pass
                            </span>
                            <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                                Experience {gym.name}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Request a complimentary 1-day guest pass or facility orientation with a coach.
                            </p>
                        </div>

                        <form onSubmit={handleAccessSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                    Full Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Alex Hunter"
                                    value={accessData.name}
                                    onChange={(e) => setAccessData('name', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                />
                                {accessErrors.name && <p className="text-rose-400 text-[11px] mt-1">{accessErrors.name}</p>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                        Email Address *
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        placeholder="alex@gmail.com"
                                        value={accessData.email}
                                        onChange={(e) => setAccessData('email', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                    />
                                    {accessErrors.email && <p className="text-rose-400 text-[11px] mt-1">{accessErrors.email}</p>}
                                </div>

                                <div>
                                    <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                        Phone / WhatsApp *
                                    </label>
                                    <input
                                        type="tel"
                                        required
                                        placeholder="+91 9800000000"
                                        value={accessData.phone}
                                        onChange={(e) => setAccessData('phone', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                    />
                                    {accessErrors.phone && <p className="text-rose-400 text-[11px] mt-1">{accessErrors.phone}</p>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                        Preferred Time Slot
                                    </label>
                                    <select
                                        value={accessData.preferred_time}
                                        onChange={(e) => setAccessData('preferred_time', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                    >
                                        <option value="Morning (06:00 AM - 10:00 AM)">Morning (06:00 AM - 10:00 AM)</option>
                                        <option value="Afternoon (12:00 PM - 04:00 PM)">Afternoon (12:00 PM - 04:00 PM)</option>
                                        <option value="Evening (05:30 PM - 09:30 PM)">Evening (05:30 PM - 09:30 PM)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                                        Primary Fitness Goal
                                    </label>
                                    <select
                                        value={accessData.fitness_goal}
                                        onChange={(e) => setAccessData('fitness_goal', e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                    >
                                        <option value="General Fitness & Muscle Tone">General Fitness & Muscle Tone</option>
                                        <option value="Hypertrophy & Strength Training">Hypertrophy & Strength Training</option>
                                        <option value="Fat Loss & Conditioning">Fat Loss & Conditioning</option>
                                        <option value="Powerlifting / Olympic Lifting">Powerlifting / Olympic Lifting</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                                <SquircleButton
                                    type="button"
                                    variant="outline"
                                    onClick={() => setRequestAccessOpen(false)}
                                    className="text-xs border-white/15"
                                >
                                    Cancel
                                </SquircleButton>

                                <SquircleButton
                                    type="submit"
                                    disabled={accessProcessing}
                                    variant="gold"
                                    className="text-xs px-6 py-2.5 font-bold flex items-center gap-2"
                                >
                                    {accessProcessing ? (
                                        <>
                                            <LoaderCircle className="w-3.5 h-3.5 animate-spin" /> Submitting...
                                        </>
                                    ) : (
                                        <>
                                            Request Day Pass <Check className="w-3.5 h-3.5 stroke-[3]" />
                                        </>
                                    )}
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            )}

            {/* Footer */}
            <footer className="max-w-7xl mx-auto w-full text-center py-6 text-xs text-muted-foreground border-t border-white/10 mt-12 flex flex-wrap items-center justify-center gap-2">
                {(gym.logo_url || gym.secondary_logo_url) && (
                    <GymLogo gym={gym} variant="secondary" size="xs" rounded="md" />
                )}
                <span className="font-semibold text-foreground">{gym.name}</span>
                <span>&middot; Powered by</span>
                <BrandLogo variant="symbol" size="xs" className="h-3.5 w-auto" />
                <span className="font-bold tracking-tight text-foreground font-mono">FITFORGE</span>
                <span>&copy; {new Date().getFullYear()}</span>
            </footer>
        </PageTransition>
    );
}
