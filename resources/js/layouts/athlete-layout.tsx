import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { BrandLogo } from '@/components/brand-logo';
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

    const toggleTheme = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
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
    const isMoreActive = ['profile', 'finance', 'lostfound', 'exercises'].includes(activeTab);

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
        { id: 'overview', label: 'Home Dashboard', icon: Home, desc: "Today's workout & digital pass" },
        { id: 'mygym', label: 'My Gym Facility', icon: Building2, desc: 'Facility details & membership pass' },
        { id: 'fitness', label: 'Workout Tracker', icon: Dumbbell, desc: 'Routines, active split & log sets' },
        { id: 'exercises', label: 'Exercise Library', icon: Sparkles, desc: 'Exercise catalog with form cues' },
        { id: 'biometrics', label: 'Body Progress', icon: TrendingUp, desc: 'Weight log & body composition' },
        { id: 'finance', label: 'Activity & Invoices', icon: Clock, desc: 'Invoices, dues & attendance' },
        { id: 'lostfound', label: 'Lost & Found', icon: HelpCircle, desc: 'Reported facility lost items' },
        { id: 'profile', label: 'Athlete Profile', icon: User, desc: 'Personal details & emergency contact' },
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
        <div className="min-h-screen bg-background text-foreground flex flex-col antialiased selection:bg-brand-red selection:text-white">
            <Head title={`${title} — FitForge`} />

            {/* =========================================================================
                1. MOBILE & TABLET TOP GLASS BAR (< 1024px)
                Clean, high-performance top bar with Brand Logo, Gym Pill, QR Pass & Drawer
                ========================================================================= */}
            <header className="lg:hidden sticky top-0 z-30 w-full px-4 pt-3 pb-2.5 backdrop-blur-xl bg-background/80 supports-[not(backdrop-filter:blur(1px))]:bg-background border-b border-border/40 transition-colors">
                <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
                    {/* Brand Logo & Gym */}
                    <div className="flex items-center gap-2.5 min-w-0">
                        <button
                            type="button"
                            onClick={() => handleSelectTab('overview')}
                            className="flex items-center gap-2 shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-brand-red rounded-full"
                        >
                            <BrandLogo variant="symbol" size="sm" />
                            <span className="font-extrabold tracking-tight text-sm text-foreground hidden sm:inline italic">
                                FITFORGE
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleSelectTab('mygym')}
                            className="truncate text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-red rounded-full"
                        >
                            <AthletePill
                                variant={activeTab === 'mygym' ? 'red' : 'glass'}
                                icon={Building2}
                                className="truncate max-w-[150px] sm:max-w-[200px]"
                            >
                                {gymName}
                            </AthletePill>
                        </button>
                    </div>

                    {/* Quick Controls: QR Pass, Theme Toggle & Menu Drawer Trigger */}
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        {onOpenQrPass && (
                            <button
                                type="button"
                                onClick={onOpenQrPass}
                                title="Show Digital Pass"
                                className="h-9 w-9 rounded-full flex items-center justify-center text-brand-red hover:bg-brand-red/10 transition-colors"
                            >
                                <QrCode className="h-4.5 w-4.5" />
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={toggleTheme}
                            title="Toggle Theme"
                            className="h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                        >
                            {resolvedAppearance === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                        </button>

                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            className="h-9 w-9 rounded-full bg-brand-red text-white font-mono text-xs font-bold flex items-center justify-center border border-white/20 shadow-xs focus-visible:ring-2 focus-visible:ring-brand-red outline-none"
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
                    'hidden lg:flex fixed left-5 top-5 bottom-5 z-40 flex-col justify-between transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    desktopExpanded ? 'w-64' : 'w-20'
                )}
            >
                <AthleteGlassSurface
                    elevation="floating"
                    rounded="nav"
                    className="h-full flex flex-col justify-between p-3.5 border-border/80 shadow-[0_8px_32px_-6px_rgba(0,0,0,0.5)]"
                >
                    {/* Top: Logo & Expansion Toggle */}
                    <div className="space-y-4">
                        <div
                            className={cn(
                                'flex items-center justify-between px-2 pt-2 pb-1',
                                !desktopExpanded && 'flex-col gap-2'
                            )}
                        >
                            <button
                                type="button"
                                onClick={() => handleSelectTab('overview')}
                                className="flex items-center gap-3 group outline-none focus-visible:ring-2 focus-visible:ring-brand-red rounded-[12px]"
                            >
                                <BrandLogo variant="symbol" size="sm" className="group-hover:scale-105 transition-transform" />
                                {desktopExpanded && (
                                    <div className="flex flex-col text-left">
                                        <span className="font-extrabold tracking-tight text-sm text-foreground italic">
                                            FITFORGE
                                        </span>
                                        <span className="text-[10px] font-semibold text-brand-red uppercase tracking-wider">
                                            Athlete
                                        </span>
                                    </div>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={toggleDesktopRail}
                                title={desktopExpanded ? 'Collapse Navigation' : 'Expand Navigation'}
                                aria-label={desktopExpanded ? 'Collapse Navigation' : 'Expand Navigation'}
                                className="h-7 w-7 rounded-full inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                            >
                                {desktopExpanded ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                            </button>
                        </div>

                        {/* Active Facility Pill */}
                        {desktopExpanded ? (
                            <button
                                type="button"
                                onClick={() => handleSelectTab('mygym')}
                                className={cn(
                                    'w-full text-left p-2.5 rounded-[16px] border transition-colors group flex items-center justify-between',
                                    activeTab === 'mygym'
                                        ? 'bg-brand-red/10 border-brand-red/40 text-brand-red'
                                        : 'bg-muted/40 hover:bg-muted/70 border-border/60 text-foreground'
                                )}
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    <Building2 className={cn('h-4 w-4 shrink-0', activeTab === 'mygym' ? 'text-brand-red' : 'text-muted-foreground')} />
                                    <div className="truncate">
                                        <div className="text-[11px] font-bold truncate">{gymName}</div>
                                        <div className="text-[10px] text-muted-foreground capitalize">{passStatus} Member</div>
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
                                        'h-10 w-10 rounded-full flex items-center justify-center border transition-colors',
                                        activeTab === 'mygym'
                                            ? 'bg-brand-red text-white border-brand-red shadow-xs'
                                            : 'bg-muted/50 hover:bg-muted border-border text-foreground'
                                    )}
                                >
                                    <Building2 className="h-4 w-4" />
                                </button>
                            </div>
                        )}

                        {/* Desktop Navigation Items */}
                        <div className="space-y-1 pt-1 overflow-y-auto no-scrollbar max-h-[calc(100vh-280px)]">
                            {desktopPrimaryDestinations.map((dest) => {
                                const isCurrent = dest.matchTabs.includes(activeTab);
                                return (
                                    <AthleteNavigationItem
                                        key={dest.id}
                                        id={dest.id}
                                        label={dest.label}
                                        icon={dest.icon}
                                        isActive={isCurrent}
                                        mode={desktopExpanded ? 'desktop-expanded' : 'desktop-compact'}
                                        onClick={() => handleSelectTab(dest.id)}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    {/* Bottom: Digital Pass, Theme & Logout */}
                    <div className="pt-3 border-t border-border/50 space-y-2">
                        {onOpenQrPass && (
                            <button
                                type="button"
                                onClick={onOpenQrPass}
                                className={cn(
                                    'w-full flex items-center gap-3 p-2.5 rounded-[16px] text-xs font-bold text-brand-red bg-brand-red/10 hover:bg-brand-red/20 border border-brand-red/30 transition-all active:scale-[0.98]',
                                    !desktopExpanded && 'justify-center p-2'
                                )}
                            >
                                <QrCode className="h-4 w-4 shrink-0" />
                                {desktopExpanded && <span>Digital Pass</span>}
                            </button>
                        )}

                        <div className={cn('flex items-center justify-between', !desktopExpanded && 'flex-col gap-2')}>
                            <button
                                type="button"
                                onClick={toggleTheme}
                                title="Toggle Dark/Light Mode"
                                className="h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                            >
                                {resolvedAppearance === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                            </button>

                            <button
                                type="button"
                                onClick={handleLogout}
                                title="Sign Out of FitForge"
                                className="h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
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
                    'flex-1 w-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    // Desktop left clearance for fixed vertical rail
                    desktopExpanded ? 'lg:pl-72' : 'lg:pl-28',
                    // Responsive content horizontal padding
                    'px-4 sm:px-6 lg:pr-8',
                    // Top spacing
                    'pt-4 sm:pt-6 lg:pt-6',
                    // Mobile & tablet bottom clearance for the floating bottom bar (with safe area)
                    'pb-28 sm:pb-32 lg:pb-8'
                )}
            >
                <div className="max-w-[1400px] mx-auto w-full">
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
                className="lg:hidden fixed bottom-3 inset-x-3 sm:inset-x-6 z-40 pointer-events-none pb-[env(safe-area-inset-bottom)]"
            >
                <AthleteGlassSurface
                    elevation="floating"
                    rounded="full"
                    className="pointer-events-auto h-16 px-1.5 sm:px-3 flex items-center justify-around shadow-[0_12px_40px_rgba(0,0,0,0.5)] border-border/80"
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
                            'flex flex-col items-center justify-center flex-1 h-full min-h-[44px] py-1.5 px-2 select-none relative',
                            'transition-all duration-200 outline-none active:scale-95 group',
                            isMoreActive ? 'text-brand-red font-bold' : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <div className="relative">
                            <Menu
                                className={cn(
                                    'h-5 w-5 transition-transform duration-200',
                                    isMoreActive ? 'scale-110 text-brand-red' : 'group-hover:scale-105'
                                )}
                            />
                            {isMoreActive && (
                                <span className="absolute -top-1 -right-1 flex h-2 w-2 rounded-full bg-brand-red" />
                            )}
                        </div>
                        <span
                            className={cn(
                                'text-[10px] mt-1 tracking-tight leading-none transition-all duration-200',
                                isMoreActive ? 'font-bold text-brand-red' : 'font-medium'
                            )}
                        >
                            More
                        </span>

                        {isMoreActive && (
                            <div
                                aria-hidden="true"
                                className="absolute -bottom-1 w-6 h-1 rounded-full bg-brand-red shadow-[0_0_8px_rgba(240,24,36,0.6)]"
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
                <div className="lg:hidden fixed inset-0 z-50">
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-hidden="true"
                    />

                    {/* Drawer panel */}
                    <div className="fixed right-0 top-0 bottom-0 w-84 max-w-[85vw] bg-card/95 backdrop-blur-2xl border-l border-border shadow-2xl p-5 flex flex-col justify-between animate-in slide-in-from-right duration-200">
                        {/* Drawer Header */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-border/60">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-brand-red text-white font-mono text-sm font-bold flex items-center justify-center border border-white/20 shadow-xs">
                                        {athleteInitials}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="font-bold text-sm text-foreground truncate">{user?.name || 'Athlete'}</div>
                                        <div className="text-[11px] text-muted-foreground truncate">{user?.email || 'FitForge Member'}</div>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="h-8 w-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                                    aria-label="Close Menu"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Active Facility Box */}
                            <div className="p-3 rounded-[16px] bg-muted/40 border border-border/60 flex items-center justify-between">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <Building2 className="h-4 w-4 text-brand-red shrink-0" />
                                    <div className="truncate">
                                        <div className="text-xs font-bold text-foreground truncate">{gymName}</div>
                                        <div className="text-[10px] text-muted-foreground capitalize">{passStatus} Member</div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleSelectTab('mygym')}
                                    className="text-[11px] font-bold text-brand-red hover:underline shrink-0"
                                >
                                    Facility
                                </button>
                            </div>

                            {/* Menu Options List */}
                            <div className="space-y-1 pt-1 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
                                {drawerOptions.map((opt) => {
                                    const isCurrent = activeTab === opt.id;
                                    const IconComponent = opt.icon;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => handleSelectTab(opt.id)}
                                            className={cn(
                                                'w-full flex items-center gap-3 p-3 rounded-[16px] text-left transition-all active:scale-[0.98]',
                                                isCurrent
                                                    ? 'bg-brand-red text-white shadow-sm'
                                                    : 'hover:bg-muted/60 text-foreground'
                                            )}
                                        >
                                            <IconComponent className={cn('h-4.5 w-4.5 shrink-0', isCurrent ? 'text-white' : 'text-brand-red')} />
                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs font-semibold truncate leading-snug">{opt.label}</div>
                                                <div className={cn('text-[10px] truncate leading-tight', isCurrent ? 'text-white/80' : 'text-muted-foreground')}>
                                                    {opt.desc}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Drawer Footer Controls */}
                        <div className="pt-4 border-t border-border/60 space-y-2">
                            {onOpenQrPass && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        onOpenQrPass();
                                    }}
                                    className="w-full flex items-center justify-center gap-2 p-2.5 rounded-full bg-brand-red/10 text-brand-red border border-brand-red/30 text-xs font-bold hover:bg-brand-red/20 transition-colors"
                                >
                                    <QrCode className="h-4 w-4" />
                                    <span>Show Digital Member Pass</span>
                                </button>
                            )}

                            <div className="flex items-center justify-between gap-2">
                                <button
                                    type="button"
                                    onClick={toggleTheme}
                                    className="flex items-center gap-2 h-10 px-3.5 rounded-full bg-muted/60 text-foreground text-xs font-medium hover:bg-muted transition-colors"
                                >
                                    {resolvedAppearance === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-sky-400" />}
                                    <span>{resolvedAppearance === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-semibold hover:bg-red-500/20 transition-colors"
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
