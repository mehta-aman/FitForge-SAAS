import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { BrandLogo } from '@/components/brand-logo';
import { LoginGreetingModal } from '@/components/onboarding/login-greeting-modal';
import { MissingBirthdateBanner } from '@/components/onboarding/missing-birthdate-banner';
import { useAppearance } from '@/hooks/use-appearance';
import {
    AthleteGlassSurface,
    AthleteNavigationItem,
    AthletePill,
} from '@/components/athlete';
import {
    Home,
    Dumbbell,
    TrendingUp,
    Clock,
    User,
    QrCode,
    Sun,
    Moon,
    LogOut,
    Building2,
    ChevronLeft,
    ChevronRight,
    Sparkles,
    Menu,
    X,
    FileText,
    HelpCircle,
    Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AthleteLayoutProps {
    title?: string;
    gymName?: string;
    gymSlug?: string;
    user?: {
        name?: string;
        email?: string;
        avatar_url?: string;
        role?: string;
    } | null;
    activeTab: string;
    onSelectTab: (tabId: string) => void;
    passStatus?: string;
    onOpenQrPass?: () => void;
    children: React.ReactNode;
}

export function AthleteLayout({
    title = 'Athlete Workspace',
    gymName = 'FitForge Club',
    gymSlug,
    user,
    activeTab,
    onSelectTab,
    passStatus = 'active',
    onOpenQrPass,
    children,
}: AthleteLayoutProps) {
    const { resolvedAppearance, updateAppearance } = useAppearance();

    // Mobile slide-over sidebar state
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // Desktop navigation rail expansion state
    const [desktopExpanded, setDesktopExpanded] = useState<boolean>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('athlete_rail_expanded') !== 'false';
        }
        return true;
    });

    const toggleDesktopRail = () => {
        setDesktopExpanded((prev) => {
            const next = !prev;
            if (typeof window !== 'undefined') {
                localStorage.setItem('athlete_rail_expanded', String(next));
            }
            return next;
        });
    };

    const toggleTheme = (e?: React.MouseEvent<HTMLElement>) => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark', e);
    };

    const handleLogout = (e: React.MouseEvent) => {
        e.preventDefault();
        router.post('/logout');
    };

    const handleSelectTab = (tabId: string) => {
        onSelectTab(tabId);
        setMobileMenuOpen(false);
    };

    // Primary 4 athlete destinations in the mobile/tablet bottom bar
    const mobileBottomDestinations = [
        {
            id: 'overview',
            label: 'Home',
            icon: Home,
            matchTabs: ['overview'],
        },
        {
            id: 'mygym',
            label: 'My Gym',
            icon: Building2,
            matchTabs: ['mygym'],
        },
        {
            id: 'fitness',
            label: 'Train',
            icon: Dumbbell,
            matchTabs: ['fitness'],
        },
        {
            id: 'biometrics',
            label: 'Progress',
            icon: TrendingUp,
            matchTabs: ['biometrics', 'members'],
        },
    ];

    // Is the user currently on one of the extended tabs inside "More"?
    const isMoreActive = [
        'profile',
        'finance',
        'lostfound',
        'exercises',
    ].includes(activeTab);

    // Desktop Rail Navigation Items (separated cleanly, Gym & Profile are independent!)
    const desktopPrimaryDestinations = [
        {
            id: 'overview',
            label: 'Home',
            icon: Home,
            matchTabs: ['overview'],
        },
        {
            id: 'mygym',
            label: 'My Gym Facility',
            icon: Building2,
            matchTabs: ['mygym'],
        },
        {
            id: 'fitness',
            label: 'Train & Workouts',
            icon: Dumbbell,
            matchTabs: ['fitness'],
        },
        {
            id: 'exercises',
            label: 'Exercise Library',
            icon: Sparkles,
            matchTabs: ['exercises'],
        },
        {
            id: 'biometrics',
            label: 'Body Progress',
            icon: TrendingUp,
            matchTabs: ['biometrics', 'members'],
        },
        {
            id: 'finance',
            label: 'Activity & Invoices',
            icon: Clock,
            matchTabs: ['finance'],
        },
        {
            id: 'lostfound',
            label: 'Lost & Found',
            icon: HelpCircle,
            matchTabs: ['lostfound'],
        },
        {
            id: 'profile',
            label: 'My Profile',
            icon: User,
            matchTabs: ['profile'],
        },
    ];

    // All options for the mobile slide-over sidebar drawer
    const drawerOptions = [
        {
            id: 'overview',
            label: 'Home Dashboard',
            icon: Home,
            desc: "Today's workout & digital pass",
        },
        {
            id: 'mygym',
            label: 'My Gym Facility',
            icon: Building2,
            desc: 'Facility details & membership pass',
        },
        {
            id: 'fitness',
            label: 'Workout Tracker',
            icon: Dumbbell,
            desc: 'Routines, active split & log sets',
        },
        {
            id: 'exercises',
            label: 'Exercise Library',
            icon: Sparkles,
            desc: 'Exercise catalog with form cues',
        },
        {
            id: 'biometrics',
            label: 'Body Progress',
            icon: TrendingUp,
            desc: 'Weight log & body composition',
        },
        {
            id: 'finance',
            label: 'Activity & Invoices',
            icon: Clock,
            desc: 'Invoices, dues & attendance',
        },
        {
            id: 'lostfound',
            label: 'Lost & Found',
            icon: HelpCircle,
            desc: 'Reported facility lost items',
        },
        {
            id: 'profile',
            label: 'Athlete Profile',
            icon: User,
            desc: 'Personal details & emergency contact',
        },
    ];

    const athleteInitials = user?.name
        ? user.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .substring(0, 2)
              .toUpperCase()
        : 'FF';

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-brand-red selection:text-white">
            <Head title={`${title} — FitForge`} />

            {/* =========================================================================
                1. MOBILE & TABLET TOP GLASS BAR (< 1024px)
                Clean, high-performance top bar with Brand Logo, Gym Pill, QR Pass & Drawer
                ========================================================================= */}
            <header className="liquid-glass-bar sticky top-0 z-30 w-full px-4 pt-3 pb-2.5 transition-colors supports-[not(backdrop-filter:blur(1px))]:bg-background lg:hidden">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                    {/* Brand Logo & Gym */}
                    <div className="flex min-w-0 items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => handleSelectTab('overview')}
                            className="flex shrink-0 items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                        >
                            <BrandLogo variant="symbol" size="sm" />
                            <span className="hidden text-sm font-extrabold tracking-tight text-foreground italic sm:inline">
                                FITFORGE
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleSelectTab('mygym')}
                            className="truncate rounded-full text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                        >
                            <AthletePill
                                variant={
                                    activeTab === 'mygym' ? 'red' : 'glass'
                                }
                                icon={Building2}
                                className="max-w-[150px] truncate sm:max-w-[200px]"
                            >
                                {gymName}
                            </AthletePill>
                        </button>
                    </div>

                    {/* Quick Controls: QR Scanner, Theme Toggle & Menu Drawer Trigger */}
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                        {onOpenQrPass && (
                            <button
                                type="button"
                                onClick={onOpenQrPass}
                                title="Scan Gym Kiosk QR"
                                className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-brand-red/30 bg-brand-red/12 px-3 text-xs font-bold text-brand-red transition-colors hover:bg-brand-red/20 active:scale-95"
                            >
                                <QrCode className="h-4 w-4 shrink-0" />
                                <span>Scan QR</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={toggleTheme}
                            title="Toggle Theme"
                            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                        >
                            {resolvedAppearance === 'dark' ? (
                                <Sun className="h-4 w-4" />
                            ) : (
                                <Moon className="h-4 w-4" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-brand-red font-mono text-xs font-bold text-white shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                            aria-label="Open Full Menu"
                        >
                            {athleteInitials}
                        </button>
                    </div>
                </div>
            </header>

            {/* =========================================================================
                2. DESKTOP FLOATING VERTICAL NAVIGATION RAIL (>= 1024px)
                Floating glass rail anchored to the left viewport on desktop
                ========================================================================= */}
            <aside
                aria-label="Athlete Primary Navigation"
                className={cn(
                    'fixed top-5 bottom-5 left-5 z-40 hidden flex-col justify-between transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:flex',
                    desktopExpanded ? 'w-64' : 'w-20',
                )}
            >
                <AthleteGlassSurface
                    elevation="floating"
                    rounded="nav"
                    className="flex h-full flex-col justify-between border-border/80 p-3.5 shadow-[0_8px_32px_-6px_rgba(0,0,0,0.5)]"
                >
                    {/* Top: Logo & Expansion Toggle */}
                    <div className="space-y-4">
                        <div
                            className={cn(
                                'flex items-center justify-between px-2 pt-2 pb-1',
                                !desktopExpanded && 'flex-col gap-2',
                            )}
                        >
                            <button
                                type="button"
                                onClick={() => handleSelectTab('overview')}
                                className="group flex items-center gap-3 rounded-[12px] outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                            >
                                <BrandLogo
                                    variant="symbol"
                                    size="sm"
                                    className="transition-transform group-hover:scale-105"
                                />
                                {desktopExpanded && (
                                    <div className="flex flex-col text-left">
                                        <span className="text-sm font-extrabold tracking-tight text-foreground italic">
                                            FITFORGE
                                        </span>
                                        <span className="text-[10px] font-semibold tracking-wider text-brand-red uppercase">
                                            Athlete
                                        </span>
                                    </div>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={toggleDesktopRail}
                                title={
                                    desktopExpanded
                                        ? 'Collapse Navigation'
                                        : 'Expand Navigation'
                                }
                                aria-label={
                                    desktopExpanded
                                        ? 'Collapse Navigation'
                                        : 'Expand Navigation'
                                }
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                            >
                                {desktopExpanded ? (
                                    <ChevronLeft className="h-4 w-4" />
                                ) : (
                                    <ChevronRight className="h-4 w-4" />
                                )}
                            </button>
                        </div>

                        {/* Active Facility Pill */}
                        {desktopExpanded ? (
                            <button
                                type="button"
                                onClick={() => handleSelectTab('mygym')}
                                className={cn(
                                    'group flex w-full items-center justify-between rounded-[16px] border p-2.5 text-left transition-colors',
                                    activeTab === 'mygym'
                                        ? 'border-brand-red/40 bg-brand-red/10 text-brand-red'
                                        : 'border-border/60 bg-muted/40 text-foreground hover:bg-muted/70',
                                )}
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <Building2
                                        className={cn(
                                            'h-4 w-4 shrink-0',
                                            activeTab === 'mygym'
                                                ? 'text-brand-red'
                                                : 'text-muted-foreground',
                                        )}
                                    />
                                    <div className="truncate">
                                        <div className="truncate text-[11px] font-bold">
                                            {gymName}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground capitalize">
                                            {passStatus} Member
                                        </div>
                                    </div>
                                </div>
                            </button>
                        ) : (
                            <div className="flex justify-center">
                                <button
                                    type="button"
                                    onClick={() => handleSelectTab('mygym')}
                                    title={gymName}
                                    className={cn(
                                        'flex h-10 w-10 items-center justify-center rounded-full border transition-colors',
                                        activeTab === 'mygym'
                                            ? 'border-brand-red bg-brand-red text-white shadow-xs'
                                            : 'border-border bg-muted/50 text-foreground hover:bg-muted',
                                    )}
                                >
                                    <Building2 className="h-4 w-4" />
                                </button>
                            </div>
                        )}

                        {/* Desktop Navigation Items */}
                        <div className="no-scrollbar max-h-[calc(100vh-280px)] space-y-1 overflow-y-auto pt-1">
                            {desktopPrimaryDestinations.map((dest) => {
                                const isCurrent =
                                    dest.matchTabs.includes(activeTab);
                                return (
                                    <AthleteNavigationItem
                                        key={dest.id}
                                        id={dest.id}
                                        label={dest.label}
                                        icon={dest.icon}
                                        isActive={isCurrent}
                                        mode={
                                            desktopExpanded
                                                ? 'desktop-expanded'
                                                : 'desktop-compact'
                                        }
                                        onClick={() => handleSelectTab(dest.id)}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    {/* Bottom: Digital Pass, Theme & Logout */}
                    <div className="space-y-2 border-t border-border/50 pt-3">
                        {onOpenQrPass && (
                            <button
                                type="button"
                                onClick={onOpenQrPass}
                                className={cn(
                                    'flex w-full items-center gap-3 rounded-[16px] border border-brand-red/30 bg-brand-red/10 p-2.5 text-xs font-bold text-brand-red transition-all hover:bg-brand-red/20 active:scale-[0.98]',
                                    !desktopExpanded && 'justify-center p-2',
                                )}
                            >
                                <QrCode className="h-4 w-4 shrink-0" />
                                {desktopExpanded && <span>Scan Kiosk QR</span>}
                            </button>
                        )}

                        <div
                            className={cn(
                                'flex items-center justify-between',
                                !desktopExpanded && 'flex-col gap-2',
                            )}
                        >
                            <button
                                type="button"
                                onClick={toggleTheme}
                                title="Toggle Dark/Light Mode"
                                className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                            >
                                {resolvedAppearance === 'dark' ? (
                                    <Sun className="h-4 w-4" />
                                ) : (
                                    <Moon className="h-4 w-4" />
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={handleLogout}
                                title="Sign Out of FitForge"
                                className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-red-500/10 hover:text-red-500"
                            >
                                <LogOut className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </AthleteGlassSurface>
            </aside>

            {/* =========================================================================
                3. MAIN CONTENT VIEWPORT CONTAINER
                Cleanly aligned:
                - Desktop: offset by the left rail (pl-72 / pl-28), top py-6.
                - Mobile & Tablet: offset below top bar (pt-4), bottom clearance (pb-28 sm:pb-32) for floating bottom bar.
                - Zero double sidebars, zero double topbars!
                ========================================================================= */}
            <main
                className={cn(
                    'w-full flex-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    // Desktop left clearance for fixed vertical rail
                    desktopExpanded ? 'lg:pl-72' : 'lg:pl-28',
                    // Responsive content horizontal padding
                    'px-4 sm:px-6 lg:pr-8',
                    // Top spacing
                    'pt-4 sm:pt-6 lg:pt-6',
                    // Mobile & tablet bottom clearance for the floating bottom bar (with safe area)
                    'pb-28 sm:pb-32 lg:pb-8',
                )}
            >
                <div className="mx-auto w-full max-w-[1400px]">
                    <LoginGreetingModal />
                    <MissingBirthdateBanner />
                    {children}
                </div>
            </main>

            {/* =========================================================================
                4. MOBILE FLOATING BOTTOM CAPSULE BAR (< 1024px)
                Restored ergonomic 5-destination dock: Home, My Gym, Train, Progress, More.
                Touching "More" slides over the full menu sidebar!
                ========================================================================= */}
            <nav
                aria-label="Mobile Bottom Navigation"
                className="pointer-events-none fixed inset-x-3 bottom-3 z-40 pb-[env(safe-area-inset-bottom)] sm:inset-x-6 lg:hidden"
            >
                <AthleteGlassSurface
                    elevation="floating"
                    rounded="full"
                    className="pointer-events-auto flex h-16 items-center justify-around border-border/80 px-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.5)] sm:px-3"
                >
                    {/* 1. Home */}
                    {mobileBottomDestinations.map((dest) => {
                        const isCurrent = dest.matchTabs.includes(activeTab);
                        return (
                            <AthleteNavigationItem
                                key={dest.id}
                                id={dest.id}
                                label={dest.label}
                                icon={dest.icon}
                                isActive={isCurrent}
                                mode="mobile"
                                onClick={() => handleSelectTab(dest.id)}
                            />
                        );
                    })}

                    {/* 5. More (Opens Full Menu Sidebar) */}
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-label="More Menu Options"
                        aria-current={isMoreActive ? 'page' : undefined}
                        className={cn(
                            'relative flex h-full min-h-[44px] flex-1 flex-col items-center justify-center px-2 py-1.5 select-none',
                            'group transition-all duration-200 outline-none active:scale-95',
                            isMoreActive
                                ? 'font-bold text-brand-red'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <div className="relative">
                            <Menu
                                className={cn(
                                    'h-5 w-5 transition-transform duration-200',
                                    isMoreActive
                                        ? 'scale-110 text-brand-red'
                                        : 'group-hover:scale-105',
                                )}
                            />
                            {isMoreActive && (
                                <span className="absolute -top-1 -right-1 flex h-2 w-2 rounded-full bg-brand-red" />
                            )}
                        </div>
                        <span
                            className={cn(
                                'mt-1 text-[10px] leading-none tracking-tight transition-all duration-200',
                                isMoreActive
                                    ? 'font-bold text-brand-red'
                                    : 'font-medium',
                            )}
                        >
                            More
                        </span>

                        {isMoreActive && (
                            <div
                                aria-hidden="true"
                                className="absolute -bottom-1 h-1 w-6 rounded-full bg-brand-red shadow-[0_0_8px_rgba(240,24,36,0.6)]"
                            />
                        )}
                    </button>
                </AthleteGlassSurface>
            </nav>

            {/* =========================================================================
                5. MOBILE SLIDE-OVER SIDEBAR MENU DRAWER
                Opens when "More" is clicked or the user taps the top avatar button.
                Displays all available tabs and quick controls in a premium liquid glass sheet.
                ========================================================================= */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 animate-in bg-black/60 backdrop-blur-sm transition-opacity duration-200 fade-in"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-hidden="true"
                    />

                    {/* Drawer panel */}
                    <div className="fixed top-0 right-0 bottom-0 flex w-84 max-w-[85vw] animate-in flex-col justify-between border-l border-border bg-card/95 p-5 shadow-2xl backdrop-blur-2xl duration-200 slide-in-from-right">
                        {/* Drawer Header */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between border-b border-border/60 pb-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-brand-red font-mono text-sm font-bold text-white shadow-xs">
                                        {athleteInitials}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-bold text-foreground">
                                            {user?.name || 'Athlete'}
                                        </div>
                                        <div className="truncate text-[11px] text-muted-foreground">
                                            {user?.email || 'FitForge Member'}
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                                    aria-label="Close Menu"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Active Facility Box */}
                            <div className="flex items-center justify-between rounded-[16px] border border-border/60 bg-muted/40 p-3">
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <Building2 className="h-4 w-4 shrink-0 text-brand-red" />
                                    <div className="truncate">
                                        <div className="truncate text-xs font-bold text-foreground">
                                            {gymName}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground capitalize">
                                            {passStatus} Member
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleSelectTab('mygym')}
                                    className="shrink-0 text-[11px] font-bold text-brand-red hover:underline"
                                >
                                    Facility
                                </button>
                            </div>

                            {/* Menu Options List */}
                            <div className="max-h-[calc(100vh-280px)] space-y-1 overflow-y-auto pt-1 pr-1">
                                {drawerOptions.map((opt) => {
                                    const isCurrent = activeTab === opt.id;
                                    const IconComponent = opt.icon;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() =>
                                                handleSelectTab(opt.id)
                                            }
                                            className={cn(
                                                'flex w-full items-center gap-3 rounded-[16px] p-3 text-left transition-all active:scale-[0.98]',
                                                isCurrent
                                                    ? 'bg-brand-red text-white shadow-sm'
                                                    : 'text-foreground hover:bg-muted/60',
                                            )}
                                        >
                                            <IconComponent
                                                className={cn(
                                                    'h-4.5 w-4.5 shrink-0',
                                                    isCurrent
                                                        ? 'text-white'
                                                        : 'text-brand-red',
                                                )}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="truncate text-xs leading-snug font-semibold">
                                                    {opt.label}
                                                </div>
                                                <div
                                                    className={cn(
                                                        'truncate text-[10px] leading-tight',
                                                        isCurrent
                                                            ? 'text-white/80'
                                                            : 'text-muted-foreground',
                                                    )}
                                                >
                                                    {opt.desc}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Drawer Footer Controls */}
                        <div className="space-y-2 border-t border-border/60 pt-4">
                            {onOpenQrPass && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        onOpenQrPass();
                                    }}
                                    className="flex w-full items-center justify-center gap-2 rounded-full border border-brand-red/30 bg-brand-red/10 p-2.5 text-xs font-bold text-brand-red transition-colors hover:bg-brand-red/20"
                                >
                                    <QrCode className="h-4 w-4" />
                                    <span>Scan Gym Kiosk QR</span>
                                </button>
                            )}

                            <div className="flex items-center justify-between gap-2">
                                <button
                                    type="button"
                                    onClick={toggleTheme}
                                    className="flex h-10 items-center gap-2 rounded-full bg-muted/60 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                    {resolvedAppearance === 'dark' ? (
                                        <Sun className="h-4 w-4 text-amber-400" />
                                    ) : (
                                        <Moon className="h-4 w-4 text-sky-400" />
                                    )}
                                    <span>
                                        {resolvedAppearance === 'dark'
                                            ? 'Light Mode'
                                            : 'Dark Mode'}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex h-10 items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
                                >
                                    <LogOut className="h-4 w-4" />
                                    <span>Sign Out</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
