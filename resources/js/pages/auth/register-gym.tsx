import React, { useState, useEffect } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { BrandLogo } from '@/components/brand-logo';
import { PageTransition, ScrollReveal } from '@/components/ui/animated';
import {
    Building2,
    Shield,
    Sparkles,
    ArrowRight,
    ArrowLeft,
    Check,
    Globe,
    CreditCard,
    Lock,
    Mail,
    Phone,
    MapPin,
    User,
    Percent,
    Palette,
    LoaderCircle,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react';

export default function RegisterGym() {
    const [step, setStep] = useState<1 | 2 | 3>(1);

    const { data, setData, post, processing, errors } = useForm({
        // Step 1: Gym Information
        name: '',
        slug: '',
        currency_symbol: '₹',
        gym_phone: '',
        gym_email: '',
        address: '',

        // Step 2: Owner Credentials
        owner_name: '',
        owner_email: '',
        password: '',
        password_confirmation: '',
        owner_phone: '',

        // Step 3: Policies & Branding
        brand_color: '#6366f1',
        min_initial_payment_type: 'percentage',
        min_initial_payment_val: '50',
    });

    const [slugStatus, setSlugStatus] = useState<{
        checking: boolean;
        available: boolean | null;
        message: string;
    }>({
        checking: false,
        available: null,
        message: '',
    });

    useEffect(() => {
        if (!data.slug || data.slug.length < 3) {
            setSlugStatus({ checking: false, available: null, message: '' });
            return;
        }

        setSlugStatus((prev) => ({ ...prev, checking: true }));

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/gyms/check-slug?slug=${encodeURIComponent(data.slug)}`);
                const json = await res.json();
                setSlugStatus({
                    checking: false,
                    available: json.available,
                    message: json.message,
                });
            } catch (err) {
                setSlugStatus({
                    checking: false,
                    available: null,
                    message: 'Network error verifying subdomain.',
                });
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [data.slug]);

    const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
        setData('slug', raw);
    };

    const nextStep = () => {
        if (step === 1) {
            if (!data.name || !data.slug) {
                alert('Please enter your Gym Name and Subdomain Slug.');
                return;
            }
            if (slugStatus.available === false) {
                alert(slugStatus.message || 'The specified subdomain is not available.');
                return;
            }
            setStep(2);
        } else if (step === 2) {
            if (!data.owner_name || !data.owner_email || !data.password) {
                alert('Please complete all owner credential fields.');
                return;
            }
            if (data.password !== data.password_confirmation) {
                alert('Passwords do not match.');
                return;
            }
            setStep(3);
        }
    };

    const prevStep = () => {
        if (step > 1) {
            setStep((s) => (s - 1) as 1 | 2 | 3);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/register-gym');
    };

    return (
        <PageTransition className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
            <Head title="Register Your Gym — FitForge SaaS Onboarding" />

            {/* Header */}
            <header className="max-w-5xl mx-auto w-full flex items-center justify-between py-4">
                <Link href="/" className="flex items-center gap-2.5">
                    <BrandLogo
                        variant="primary"
                        size="md"
                        className="h-8 sm:h-9 w-auto"
                        priority
                    />
                </Link>

                <div className="flex items-center gap-3">
                    <ThemeToggle />
                    <Link
                        href="/login"
                        className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
                    >
                        Already Registered? Log In
                    </Link>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-3xl mx-auto w-full my-auto py-8">
                {/* Centered Stacked Logo */}
                <div className="flex justify-center mb-6">
                    <BrandLogo
                        variant="stacked"
                        size="lg"
                        className="h-14 sm:h-16 w-auto"
                        priority
                    />
                </div>

                {/* Stepper Telemetry */}
                <div className="mb-8">
                    <div className="flex items-center justify-between max-w-xs mx-auto mb-3">
                        <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                step >= 1
                                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30 ring-2 ring-amber-400/50'
                                    : 'bg-white/10 text-muted-foreground'
                            }`}
                        >
                            {step > 1 ? <Check className="w-4 h-4 stroke-[3]" /> : '1'}
                        </div>
                        <div className={`flex-1 h-1 mx-2 rounded-full transition-all ${step >= 2 ? 'bg-amber-500' : 'bg-white/10'}`} />
                        <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                step >= 2
                                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30 ring-2 ring-amber-400/50'
                                    : 'bg-white/10 text-muted-foreground'
                            }`}
                        >
                            {step > 2 ? <Check className="w-4 h-4 stroke-[3]" /> : '2'}
                        </div>
                        <div className={`flex-1 h-1 mx-2 rounded-full transition-all ${step >= 3 ? 'bg-amber-500' : 'bg-white/10'}`} />
                        <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                step === 3
                                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30 ring-2 ring-amber-400/50'
                                    : 'bg-white/10 text-muted-foreground'
                            }`}
                        >
                            3
                        </div>
                    </div>
                    <div className="text-center">
                        <p className="text-xs uppercase tracking-widest text-amber-400 font-bold">
                            {step === 1 && 'Step 1: Facility & Subdomain'}
                            {step === 2 && 'Step 2: Owner Account'}
                            {step === 3 && 'Step 3: Policies & Branding'}
                        </p>
                    </div>
                </div>

                <GlassCard className="p-6 sm:p-10 border-white/10 shadow-2xl backdrop-blur-2xl">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* STEP 1: GYM INFORMATION */}
                        {step === 1 && (
                            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div>
                                    <h2 className="text-xl sm:text-2xl font-black tracking-tight">Register Your Facility</h2>
                                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                        Configure your gym's official name and dedicated cloud subdomain.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                            Gym / Facility Name *
                                        </label>
                                        <div className="relative">
                                            <Building2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                type="text"
                                                required
                                                placeholder="e.g. IronForge Athletic Club"
                                                value={data.name}
                                                onChange={(e) => setData('name', e.target.value)}
                                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                                            />
                                        </div>
                                        {errors.name && <p className="text-xs text-rose-400 mt-1">{errors.name}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                            Dedicated Subdomain Slug *
                                        </label>
                                        <div className="relative">
                                            <Globe className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                type="text"
                                                required
                                                placeholder="ironforge"
                                                value={data.slug}
                                                onChange={handleSlugChange}
                                                className="w-full pl-10 pr-32 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all font-mono lowercase"
                                            />
                                            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-muted-foreground pointer-events-none">
                                                .fitforge.app
                                            </span>
                                        </div>
                                        <div className="mt-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] font-mono">
                                            <p className="text-muted-foreground">
                                                Public URL:{' '}
                                                <span className="text-amber-400">
                                                    https://{data.slug || 'your-gym'}.fitforge.app
                                                </span>
                                            </p>
                                            {slugStatus.checking && (
                                                <span className="flex items-center gap-1 text-muted-foreground">
                                                    <LoaderCircle className="w-3.5 h-3.5 animate-spin" /> Verifying...
                                                </span>
                                            )}
                                            {!slugStatus.checking && slugStatus.available === true && (
                                                <span className="flex items-center gap-1 text-emerald-400 font-bold">
                                                    <CheckCircle2 className="w-3.5 h-3.5" /> Available
                                                </span>
                                            )}
                                            {!slugStatus.checking && slugStatus.available === false && (
                                                <span className="flex items-center gap-1 text-rose-400 font-bold">
                                                    <AlertCircle className="w-3.5 h-3.5" /> {slugStatus.message}
                                                </span>
                                            )}
                                        </div>
                                        {errors.slug && <p className="text-xs text-rose-400 mt-1">{errors.slug}</p>}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                                Currency Symbol *
                                            </label>
                                            <select
                                                value={data.currency_symbol}
                                                onChange={(e) => setData('currency_symbol', e.target.value)}
                                                className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                                            >
                                                <option value="₹" className="bg-slate-900 text-white">₹ (INR - Indian Rupee)</option>
                                                <option value="$" className="bg-slate-900 text-white">$ (USD - US Dollar)</option>
                                                <option value="€" className="bg-slate-900 text-white">€ (EUR - Euro)</option>
                                                <option value="£" className="bg-slate-900 text-white">£ (GBP - British Pound)</option>
                                                <option value="AED" className="bg-slate-900 text-white">AED (UAE Dirham)</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                                Official Facility Phone
                                            </label>
                                            <div className="relative">
                                                <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    type="text"
                                                    placeholder="+91 98765 43210"
                                                    value={data.gym_phone}
                                                    onChange={(e) => setData('gym_phone', e.target.value)}
                                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                            Facility Address
                                        </label>
                                        <div className="relative">
                                            <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-muted-foreground" />
                                            <textarea
                                                rows={2}
                                                placeholder="Street address, city, postal code"
                                                value={data.address}
                                                onChange={(e) => setData('address', e.target.value)}
                                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STEP 2: OWNER CREDENTIALS */}
                        {step === 2 && (
                            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div>
                                    <h2 className="text-xl sm:text-2xl font-black tracking-tight">Owner Credentials</h2>
                                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                        This master account receives full ownership permissions and access to Option A financial ledgers.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                            Owner Full Name *
                                        </label>
                                        <div className="relative">
                                            <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                type="text"
                                                required
                                                placeholder="e.g. Aman Mehta"
                                                value={data.owner_name}
                                                onChange={(e) => setData('owner_name', e.target.value)}
                                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                                            />
                                        </div>
                                        {errors.owner_name && <p className="text-xs text-rose-400 mt-1">{errors.owner_name}</p>}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                                Owner Email Address *
                                            </label>
                                            <div className="relative">
                                                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    type="email"
                                                    required
                                                    placeholder="owner@yourgym.com"
                                                    value={data.owner_email}
                                                    onChange={(e) => setData('owner_email', e.target.value)}
                                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                                                />
                                            </div>
                                            {errors.owner_email && <p className="text-xs text-rose-400 mt-1">{errors.owner_email}</p>}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                                Personal Phone Number
                                            </label>
                                            <div className="relative">
                                                <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    type="text"
                                                    placeholder="+91 98112 23344"
                                                    value={data.owner_phone}
                                                    onChange={(e) => setData('owner_phone', e.target.value)}
                                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                                Password *
                                            </label>
                                            <div className="relative">
                                                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    type="password"
                                                    required
                                                    placeholder="Min. 8 characters"
                                                    value={data.password}
                                                    onChange={(e) => setData('password', e.target.value)}
                                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                                                />
                                            </div>
                                            {errors.password && <p className="text-xs text-rose-400 mt-1">{errors.password}</p>}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                                Confirm Password *
                                            </label>
                                            <div className="relative">
                                                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    type="password"
                                                    required
                                                    placeholder="Repeat password"
                                                    value={data.password_confirmation}
                                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STEP 3: POLICIES & BRANDING */}
                        {step === 3 && (
                            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div>
                                    <h2 className="text-xl sm:text-2xl font-black tracking-tight">Policies & Brand Accent</h2>
                                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                        Define Rule C check-in deposit rules and choose your brand theme color.
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                            Brand Primary Color
                                        </label>
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="color"
                                                value={data.brand_color}
                                                onChange={(e) => setData('brand_color', e.target.value)}
                                                className="w-12 h-10 rounded-xl cursor-pointer bg-transparent border-0 p-0"
                                            />
                                            <input
                                                type="text"
                                                value={data.brand_color}
                                                onChange={(e) => setData('brand_color', e.target.value)}
                                                className="w-32 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-amber-500"
                                            />
                                            <span className="text-xs text-muted-foreground">Used on buttons, badges, and kiosk scanner</span>
                                        </div>
                                    </div>

                                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-3">
                                        <div className="flex items-center gap-2">
                                            <Shield className="w-4 h-4 text-amber-400" />
                                            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                                                Rule C Initial Payment Policy
                                            </span>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Controls minimum down payment required before members are granted floor access and pass activation.
                                        </p>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                            <div>
                                                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                                                    Policy Type
                                                </label>
                                                <select
                                                    value={data.min_initial_payment_type}
                                                    onChange={(e) => setData('min_initial_payment_type', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                                                >
                                                    <option value="percentage" className="bg-slate-900 text-white">Percentage of Plan Price (%)</option>
                                                    <option value="fixed" className="bg-slate-900 text-white">Fixed Monetary Amount</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                                                    Required Value ({data.min_initial_payment_type === 'percentage' ? '%' : data.currency_symbol})
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max={data.min_initial_payment_type === 'percentage' ? '100' : '100000'}
                                                    value={data.min_initial_payment_val}
                                                    onChange={(e) => setData('min_initial_payment_val', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Application Summary Alert */}
                                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-muted-foreground flex items-start gap-2.5">
                                        <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                                        <span>
                                            Submitting this application registers your facility with status{' '}
                                            <strong className="text-amber-400">pending_approval</strong>. Our Super Admins review
                                            and provision your tenant subdomain within 24 hours.
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Navigation Actions */}
                        <div className="flex items-center justify-between pt-4 border-t border-white/10">
                            {step > 1 ? (
                                <button
                                    type="button"
                                    onClick={prevStep}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                                </button>
                            ) : (
                                <Link
                                    href="/"
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" /> Cancel
                                </Link>
                            )}

                            {step < 3 ? (
                                <SquircleButton
                                    type="button"
                                    onClick={nextStep}
                                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-5 py-2.5 flex items-center gap-2"
                                >
                                    Next Step <ArrowRight className="w-3.5 h-3.5" />
                                </SquircleButton>
                            ) : (
                                <SquircleButton
                                    type="submit"
                                    disabled={processing}
                                    className="bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs px-6 py-2.5 flex items-center gap-2 shadow-lg shadow-amber-500/25"
                                >
                                    {processing ? (
                                        <>
                                            <LoaderCircle className="w-4 h-4 animate-spin" /> Submitting Application...
                                        </>
                                    ) : (
                                        <>
                                            Submit Gym Application <Check className="w-4 h-4 stroke-[3]" />
                                        </>
                                    )}
                                </SquircleButton>
                            )}
                        </div>
                    </form>
                </GlassCard>
            </main>

            {/* Footer */}
            <footer className="max-w-5xl mx-auto w-full text-center py-4 text-xs text-muted-foreground">
                FitForge SaaS Platform &copy; {new Date().getFullYear()} &middot; Multi-Tenant Commercial Gym Management Engine
            </footer>
        </PageTransition>
    );
}
