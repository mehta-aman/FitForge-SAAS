import React, { useState, useMemo } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { BrandLogo } from '@/components/brand-logo';
import { GymLogo, useGymFavicon } from '@/components/gym-logo';
import { PageTransition } from '@/components/ui/animated';
import InputError from '@/components/input-error';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import PasskeyVerify from '@/components/passkey-verify';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import {
    Building2,
    Sparkles,
    ShieldCheck,
    Lock,
    Mail,
    ArrowRight,
    Eye,
    EyeOff,
    QrCode,
    Dumbbell,
    Globe,
    User,
    CheckCircle2,
    Shield,
    Activity,
    Layers,
} from 'lucide-react';

interface Props {
    status?: string;
    canResetPassword?: boolean;
}

export default function Login({ status, canResetPassword = true }: Props) {
    const { tenant } = usePage().props as any;
    useGymFavicon(tenant?.favicon_url);
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(store.url(), {
            onFinish: () => reset('password'),
        });
    };

    // Real-time dynamic role detection based on email input
    const detectedRole = useMemo(() => {
        const e = data.email.toLowerCase().trim();
        if (!e) return null;

        if (e.includes('superadmin') || e.includes('admin@fitforge')) {
            return {
                role: 'super_admin',
                title: 'Platform Super-Admin',
                portal: 'Multi-Tenant Platform SaaS Architecture Console',
                icon: Globe,
                badgeColor: 'bg-purple-500/15 border-purple-500/40 text-purple-300',
                glowColor: 'shadow-purple-500/10',
            };
        }
        if (e.includes('owner')) {
            return {
                role: 'owner',
                title: 'Gym Owner / Franchisee',
                portal: 'Executive Control Center & Option A Financials',
                icon: ShieldCheck,
                badgeColor: 'bg-amber-500/15 border-amber-500/40 text-amber-400',
                glowColor: 'shadow-amber-500/10',
            };
        }
        if (e.includes('manager')) {
            return {
                role: 'manager',
                title: 'Front Desk / Operations Manager',
                portal: 'Operations Console & Desk Attendance (Option A Shield Active)',
                icon: Building2,
                badgeColor: 'bg-sky-500/15 border-sky-500/40 text-sky-400',
                glowColor: 'shadow-sky-500/10',
            };
        }
        if (e.includes('trainer') || e.includes('coach')) {
            return {
                role: 'trainer',
                title: 'Certified Coach & Trainer',
                portal: 'Coach Hub, Athlete Rosters & Workout Routine Designer',
                icon: Dumbbell,
                badgeColor: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400',
                glowColor: 'shadow-emerald-500/10',
            };
        }
        if (e.includes('member') || e.includes('atul') || e.includes('alex') || e.includes('elena') || e.includes('@')) {
            return {
                role: 'member',
                title: 'Gym Athlete / Member',
                portal: 'Athlete Performance Portal, Digital QR Pass & Routine Logger',
                icon: User,
                badgeColor: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
                glowColor: 'shadow-amber-500/10',
            };
        }
        return null;
    }, [data.email]);

    const setQuickPersona = (email: string, password = 'password') => {
        setData((prev) => ({
            ...prev,
            email,
            password,
        }));
    };

    return (
        <PageTransition className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col justify-between relative overflow-hidden">
            <Head title={tenant ? `${tenant.name} — Member & Staff Portal` : "Sign In — FitForge Unified Universal Portal"} />

            {/* Ambient Background Glow Orbs */}
            <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[500px] rounded-full bg-amber-500/10 blur-[130px]" />
            <div className="pointer-events-none absolute bottom-0 right-10 h-80 w-80 rounded-full bg-sky-500/10 blur-[120px]" />

            {/* Top Navigation Bar */}
            <header className="w-full border-b border-border/80 bg-background/80 backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between sticky top-0 z-30">
                <Link href="/" className="flex items-center gap-2.5 group">
                    {tenant ? (
                        <GymLogo
                            gym={tenant}
                            size="md"
                            rounded="xl"
                            className="shadow-md transition-transform group-hover:scale-105"
                            fallback={
                                <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-md font-black tracking-tighter text-lg transition-transform group-hover:scale-105">
                                    {tenant.name.substring(0, 2).toUpperCase()}
                                </div>
                            }
                        />
                    ) : (
                        <BrandLogo
                            variant="symbol"
                            size="sm"
                            className="h-8 w-auto shrink-0 transition-transform group-hover:scale-105"
                            priority
                        />
                    )}
                    <div className="flex flex-col">
                        <span className="text-base font-extrabold tracking-tight text-foreground font-mono">
                            {tenant ? tenant.name : 'FITFORGE'}
                        </span>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <Building2 className="h-2.5 w-2.5" />
                            {tenant ? `${tenant.slug}.fitforge.com` : 'FitForge Universal Platform'}
                        </span>
                    </div>
                </Link>

                <div className="flex items-center gap-3">
                    <Link
                        href="/kiosk"
                        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-muted/40 hover:bg-muted border border-border text-xs font-semibold text-muted-foreground hover:text-foreground transition-all"
                    >
                        <QrCode className="h-3.5 w-3.5 text-brand-gold" />
                        <span>Reception Kiosk</span>
                    </Link>

                    <ThemeToggle variant="compact" />
                </div>
            </header>

            {/* Main Center Form */}
            <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8 z-10">
                <div className="w-full max-w-lg space-y-6">
                    {/* Header Branding */}
                    <div className="text-center space-y-3 flex flex-col items-center">
                        {tenant?.logo_url || tenant?.secondary_logo_url ? (
                            <GymLogo
                                gym={tenant}
                                variant={tenant.secondary_logo_url ? 'secondary' : 'primary'}
                                size="xl"
                                rounded="2xl"
                                className="mx-auto mb-1 shadow-xl"
                            />
                        ) : (
                            <BrandLogo
                                variant="stacked"
                                size="lg"
                                className="h-14 sm:h-16 w-auto mx-auto mb-1"
                                priority
                            />
                        )}
                        <div className="badge-athletic badge-athletic-gold mx-auto">
                            <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
                            <span>{tenant ? `${tenant.name} Athletic System` : 'Unified Role-Adaptive Authentication'}</span>
                        </div>
                        <h1 className="type-h1">
                            {tenant ? `SIGN IN TO ${tenant.name.toUpperCase()}` : 'SIGN IN TO FITFORGE'}
                        </h1>
                        <p className="type-body max-w-md mx-auto">
                            {tenant
                                ? `Access your ${tenant.name} athlete pass, live workouts, attendance check-ins, or staff control center.`
                                : 'Universal dual-login automatically detects whether you are an Athlete Member, Staff Trainer, Operations Manager, Gym Owner, or Super-Admin.'}
                        </p>
                    </div>

                    {/* Quick Test Persona Selector */}
                    <GlassCard radius="md" className="p-3.5 border-border bg-muted/20">
                        <div className="flex items-center justify-between mb-2">
                            <span className="type-kicker flex items-center gap-1.5">
                                <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
                                1-Click Test Persona Fill:
                            </span>
                            <span className="type-caption font-mono">
                                Pass: password
                            </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                            {[
                                { role: 'owner', label: '👑 Owner', email: 'owner@fitforge.com' },
                                { role: 'manager', label: '📋 Manager', email: 'manager@fitforge.com' },
                                { role: 'trainer', label: '🏋️ Trainer', email: 'trainer@fitforge.com' },
                                { role: 'member', label: '🏃 Member', email: 'member@fitforge.com' },
                                { role: 'super_admin', label: '🌐 SuperAdmin', email: 'superadmin@fitforge.com' },
                            ].map((p) => {
                                const isCurrent = data.email === p.email;
                                return (
                                    <button
                                        key={p.role}
                                        type="button"
                                        onClick={() => setQuickPersona(p.email)}
                                        className={`px-2 py-1.5 rounded-[6px] text-xs font-semibold text-center transition-all ${
                                            isCurrent
                                                ? 'bg-brand-gold text-slate-950 font-bold shadow-xs'
                                                : 'bg-card hover:bg-muted border border-border text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                );
                            })}
                        </div>
                    </GlassCard>

                    {/* Main Glass Login Card */}
                    <GlassCard radius="lg" glow="gold" className="p-6 sm:p-8 space-y-6">
                        {/* Dynamic Real-time Role Detector Indicator */}
                        {detectedRole ? (
                            <div className={`p-3.5 rounded-[8px] border ${detectedRole.badgeColor} flex items-center gap-3 animate-in fade-in zoom-in-95 duration-200`}>
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-background/60 shadow-xs">
                                    <detectedRole.icon className="h-4 w-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        <span>Detected: {detectedRole.title}</span>
                                    </div>
                                    <p className="text-[11px] opacity-90 truncate mt-0.5">
                                        Routes to: {detectedRole.portal}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="p-3 rounded-[14px] border border-dashed border-border/80 bg-muted/20 text-center text-xs text-muted-foreground">
                                Type your email address to automatically detect your role & dashboard
                            </div>
                        )}

                        {/* Status notification */}
                        {status && (
                            <div className="p-3 rounded-[12px] bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-500 text-center">
                                {status}
                            </div>
                        )}

                        {/* 1-Click Fast Access Test Badges */}
                        <div className="space-y-1.5 pt-1">
                            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                                Quick Demo Access (1-Click Login):
                            </span>
                            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                                <a
                                    href="/quick-login/owner"
                                    className="px-2.5 py-1.5 rounded-[10px] bg-amber-500/15 border border-amber-500/30 text-amber-500 dark:text-amber-400 hover:bg-amber-500/25 text-[11px] font-bold text-center transition-all flex items-center justify-center gap-1"
                                >
                                    👑 Owner (Mehta)
                                </a>
                                <a
                                    href="/quick-login/manager"
                                    className="px-2.5 py-1.5 rounded-[10px] bg-sky-500/15 border border-sky-500/30 text-sky-500 dark:text-sky-400 hover:bg-sky-500/25 text-[11px] font-bold text-center transition-all flex items-center justify-center gap-1"
                                >
                                    💼 Manager
                                </a>
                                <a
                                    href="/quick-login/trainer"
                                    className="px-2.5 py-1.5 rounded-[10px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 dark:text-emerald-400 hover:bg-emerald-500/25 text-[11px] font-bold text-center transition-all flex items-center justify-center gap-1"
                                >
                                    🏋️ Coach
                                </a>
                                <a
                                    href="/quick-login/staff"
                                    className="px-2.5 py-1.5 rounded-[10px] bg-purple-500/15 border border-purple-500/30 text-purple-500 dark:text-purple-400 hover:bg-purple-500/25 text-[11px] font-bold text-center transition-all flex items-center justify-center gap-1"
                                >
                                    🪪 Floor Staff
                                </a>
                                <a
                                    href="/quick-login/member"
                                    className="px-2.5 py-1.5 rounded-[10px] bg-teal-500/15 border border-teal-500/30 text-teal-500 dark:text-teal-400 hover:bg-teal-500/25 text-[11px] font-bold text-center transition-all flex items-center justify-center gap-1"
                                >
                                    🎫 Member
                                </a>
                                <a
                                    href="/quick-login/superadmin"
                                    className="px-2.5 py-1.5 rounded-[10px] bg-rose-500/15 border border-rose-500/30 text-rose-500 dark:text-rose-400 hover:bg-rose-500/25 text-[11px] font-bold text-center transition-all flex items-center justify-center gap-1"
                                >
                                    ⚡ Super Admin
                                </a>
                            </div>
                        </div>

                        <form onSubmit={submit} className="space-y-4">
                            {/* Email Input */}
                            <div className="space-y-1.5">
                                <Label htmlFor="email" className="text-xs font-bold text-foreground">
                                    Email Address
                                </Label>
                                <div className="relative">
                                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <input
                                        id="email"
                                        type="email"
                                        name="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        required
                                        autoFocus
                                        autoComplete="email"
                                        placeholder="e.g. owner@fitforge.com or member@fitforge.com"
                                        className="w-full rounded-[14px] border border-border/80 bg-background/80 pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/50 backdrop-blur-md transition-all font-medium"
                                    />
                                </div>
                                <InputError message={errors.email} />
                            </div>

                            {/* Password Input */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="password" className="text-xs font-bold text-foreground">
                                        Password
                                    </Label>
                                    {canResetPassword && (
                                        <Link
                                            href={request()}
                                            className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-semibold"
                                        >
                                            Forgot password?
                                        </Link>
                                    )}
                                </div>
                                <div className="relative">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        required
                                        autoComplete="current-password"
                                        placeholder="Enter your account password"
                                        className="w-full rounded-[14px] border border-border/80 bg-background/80 pl-10 pr-10 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/50 backdrop-blur-md transition-all font-medium"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                <InputError message={errors.password} />
                            </div>

                            {/* Remember Me Checkbox */}
                            <div className="flex items-center space-x-2 pt-1">
                                <Checkbox
                                    id="remember"
                                    checked={data.remember}
                                    onCheckedChange={(checked) => setData('remember', !!checked)}
                                />
                                <Label htmlFor="remember" className="text-xs font-medium text-muted-foreground cursor-pointer">
                                    Keep me signed in on this workstation
                                </Label>
                            </div>

                            {/* Submit Button */}
                            <div className="pt-2">
                                <SquircleButton
                                    variant="gold"
                                    size="lg"
                                    type="submit"
                                    className="w-full justify-center text-sm font-black tracking-wide"
                                    disabled={processing}
                                    icon={ArrowRight}
                                >
                                    {processing ? (
                                        <div className="flex items-center gap-2">
                                            <Spinner />
                                            <span>Authenticating Persona...</span>
                                        </div>
                                    ) : (
                                        <span>
                                            {detectedRole ? `Sign In as ${detectedRole.title}` : 'Sign In to FitForge'}
                                        </span>
                                    )}
                                </SquircleButton>
                            </div>
                        </form>

                        {/* Passkey option if supported */}
                        <PasskeyVerify />

                        {/* Sign up prompt */}
                        <div className="pt-4 border-t border-border/80 text-center text-xs text-muted-foreground">
                            Don't have an active gym membership?{' '}
                            <Link href={register()} className="font-bold text-amber-600 dark:text-amber-400 hover:underline">
                                Register as New Athlete
                            </Link>
                        </div>
                    </GlassCard>
                </div>
            </main>

            {/* Footer */}
            <footer className="w-full border-t border-border/60 bg-background/90 py-4 px-6 text-xs text-muted-foreground flex flex-col sm:flex-row items-center justify-between gap-2">
                <div>
                    <span className="font-mono font-bold text-foreground">FITFORGE</span> • Multi-Tenant Identity & Access Management
                </div>
                <div className="flex items-center gap-4">
                    <Link href="/kiosk" className="hover:text-foreground">Reception Kiosk</Link>
                    <Link href="/design-system" className="hover:text-foreground">Design Tokens</Link>
                    <Link href="/" className="hover:text-foreground">Gym Home</Link>
                </div>
            </footer>
        </PageTransition>
    );
}
