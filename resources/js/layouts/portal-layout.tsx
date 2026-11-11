import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
    Dumbbell,
    QrCode,
    Calendar,
    Users,
    CreditCard,
    TrendingUp,
    Shield,
    Menu,
    X,
    Building2,
    LogOut,
    User,
    Settings,
} from 'lucide-react';
import { SquircleButton } from '@/components/ui/squircle-button';

export interface PortalLayoutProps {
    title?: string;
    role?: 'super_admin' | 'owner' | 'manager' | 'trainer' | 'member';
    gymName?: string;
    children: React.ReactNode;
}

export function PortalLayout({
    title = 'FitForge',
    role = 'owner',
    gymName = 'FitForge Elite Gym',
    children,
}: PortalLayoutProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // Navigation links mapped strictly by role
    const navigationByRole = {
        owner: [
            { name: 'Dashboard', href: '/dashboard', icon: TrendingUp },
            { name: 'Members', href: '#members', icon: Users },
            { name: 'Memberships', href: '#memberships', icon: CreditCard },
            { name: 'Attendance & QR', href: '#attendance', icon: QrCode },
            { name: 'Workouts & Fitness', href: '#fitness', icon: Dumbbell },
            { name: 'Financials & Refunds', href: '#finance', icon: Shield },
        ],
        manager: [
            { name: 'Dashboard', href: '/dashboard', icon: TrendingUp },
            { name: 'Members', href: '#members', icon: Users },
            { name: 'Attendance', href: '#attendance', icon: QrCode },
            { name: 'Assigned Refunds', href: '#refunds', icon: Shield },
        ],
        trainer: [
            { name: 'Dashboard', href: '/dashboard', icon: TrendingUp },
            { name: 'My Clients', href: '#clients', icon: Users },
            { name: 'Workout Builder', href: '#workouts', icon: Dumbbell },
            { name: 'Client Progress', href: '#progress', icon: TrendingUp },
        ],
        member: [
            { name: 'Today Schedule', href: '/dashboard', icon: Calendar },
            { name: 'My Active Pass', href: '#pass', icon: QrCode },
            { name: 'Workouts', href: '#workouts', icon: Dumbbell },
            { name: 'Biometrics', href: '#biometrics', icon: TrendingUp },
        ],
        super_admin: [
            { name: 'Platform Overview', href: '/platform', icon: Building2 },
            { name: 'All Gyms', href: '#gyms', icon: Users },
            { name: 'SaaS Subscriptions', href: '#billing', icon: CreditCard },
        ],
    };

    const navItems = navigationByRole[role] || navigationByRole.owner;

    return (
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col">
            <Head title={title} />

            {/* Top Navigation Bar (Frosted Glass) */}
            <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/80 backdrop-blur-xl transition-all">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    {/* Brand & Gym Identity */}
                    <div className="flex items-center gap-3">
                        <Link href="/dashboard" className="flex items-center gap-2.5 group">
                            <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-sm font-black tracking-tighter text-lg transition-transform group-hover:scale-105">
                                FF
                            </div>
                            <div className="flex flex-col">
                                <span className="text-base font-extrabold tracking-tight text-foreground font-mono">
                                    FITFORGE
                                </span>
                                <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                    <Building2 className="h-2.5 w-2.5" />
                                    {gymName}
                                </span>
                            </div>
                        </Link>

                        {/* Role Pill */}
                        <div className="hidden md:inline-flex items-center rounded-full bg-muted/80 border border-border/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {role.replace('_', ' ')}
                        </div>
                    </div>

                    {/* Desktop Navigation Links */}
                    <nav className="hidden lg:flex items-center gap-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className="flex items-center gap-2 rounded-[12px] px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                                >
                                    <Icon className="h-4 w-4" />
                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Right Utilities (Theme Toggle, QR Button, Sign Out) */}
                    <div className="flex items-center gap-2.5">
                        <ThemeToggle variant="compact" />

                        {role === 'member' && (
                            <Link href="/kiosk">
                                <SquircleButton variant="gold" size="sm" icon={QrCode}>
                                    Check In Kiosk
                                </SquircleButton>
                            </Link>
                        )}

                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-muted/50 hover:bg-rose-500/10 border border-border/60 hover:border-rose-500/30 text-xs font-semibold text-muted-foreground hover:text-rose-500 transition-colors"
                            title="Sign out of current account"
                        >
                            <LogOut className="h-3.5 w-3.5" />
                            <span>Sign Out</span>
                        </Link>

                        {/* Mobile Menu Hamburger */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-[12px] border border-border/80 bg-background/60 text-foreground"
                            aria-label="Toggle mobile menu"
                        >
                            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                {/* Mobile Dropdown Menu */}
                {mobileMenuOpen && (
                    <div className="lg:hidden border-b border-border/80 bg-background/95 backdrop-blur-2xl px-4 py-4 space-y-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
                                >
                                    <Icon className="h-4 w-4 text-amber-500" />
                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}
                        <div className="pt-2 border-t border-border/60">
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="flex w-full items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-sm font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors"
                            >
                                <LogOut className="h-4 w-4" />
                                <span>Sign Out</span>
                            </Link>
                        </div>
                    </div>
                )}
            </header>

            {/* Main Content Area */}
            <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 pb-20 sm:pb-8">
                {children}
            </main>

            {/* Member Mobile Bottom Navigation Bar (Mobile-First Experience) */}
            {role === 'member' && (
                <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden border-t border-border/80 bg-background/90 backdrop-blur-xl px-4 py-2 flex items-center justify-around">
                    <Link href="/dashboard" className="flex flex-col items-center gap-1 text-amber-600 dark:text-amber-400">
                        <Calendar className="h-5 w-5" />
                        <span className="text-[10px] font-semibold">Today</span>
                    </Link>
                    <Link href="#workouts" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
                        <Dumbbell className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Workouts</span>
                    </Link>
                    <Link href="#pass" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
                        <QrCode className="h-5 w-5" />
                        <span className="text-[10px] font-medium">QR Pass</span>
                    </Link>
                    <Link href="#biometrics" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
                        <TrendingUp className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Progress</span>
                    </Link>
                </div>
            )}
        </div>
    );
}
