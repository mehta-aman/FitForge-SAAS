import React, { useState } from 'react';
import { router, Link, usePage } from '@inertiajs/react';
import { GymLogo, useGymFavicon, type GymBrandIdentity } from '@/components/gym-logo';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Calendar,
    Dumbbell,
    Activity,
    Flame,
    CreditCard,
    Sparkles,
    UserCheck,
    LogOut,
    Menu,
    X,
    Building2,
    Shield,
} from 'lucide-react';

interface MemberNavBarProps {
    activeTab: string;
    onSelectTab: (tabId: string) => void;
    gymName?: string;
    gymSlug?: string;
    gym?: GymBrandIdentity | null;
    user?: {
        name?: string;
        email?: string;
        avatar_url?: string;
        role?: string;
    } | null;
}

export function MemberNavBar({
    activeTab,
    onSelectTab,
    gymName = 'FitForge Club',
    gymSlug,
    gym,
    user,
}: MemberNavBarProps) {
    const pageProps = usePage().props as any;
    const currentGym = gym ?? pageProps.currentGym ?? pageProps.tenant;
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const navTabs = [
        { id: 'overview', label: 'Today', icon: Calendar },
        { id: 'mygym', label: 'My Gym', icon: Building2 },
        { id: 'exercises', label: 'Exercise Library', icon: Dumbbell },
        { id: 'fitness', label: 'My Workouts', icon: Activity },
        { id: 'biometrics', label: 'Body Progress', icon: Flame },
        { id: 'finance', label: 'My Invoices', icon: CreditCard },
        { id: 'lostfound', label: 'Lost & Found', icon: Sparkles },
        { id: 'profile', label: 'My Profile', icon: UserCheck },
    ];

    const handleTabClick = (tabId: string) => {
        onSelectTab(tabId);
        setMobileMenuOpen(false);
    };

    const handleLogout = (e: React.MouseEvent) => {
        e.preventDefault();
        router.post('/logout');
    };

    const athleteInitials = user?.name
        ? user.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
        : 'FF';

    useGymFavicon(currentGym?.favicon_url);

    return (
        <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-background/85 border-b border-border transition-colors">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                {/* Brand & Gym Identifier */}
                <div className="flex items-center gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={() => handleTabClick('overview')}
                        className="flex items-center gap-3 text-left group transition-transform active:scale-95 cursor-pointer"
                    >
                        <GymLogo
                            gym={currentGym}
                            size="sm"
                            rounded="lg"
                            className="shrink-0 group-hover:brightness-110 transition-all"
                        />
                        <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                                <span className="font-bold text-sm tracking-tight text-foreground line-clamp-1">
                                    {gymName}
                                </span>
                                <span className="px-1.5 py-0.5 rounded-[4px] text-[9px] font-extrabold uppercase tracking-widest bg-brand-red/10 text-brand-red border border-brand-red/20 hidden sm:inline-flex">
                                    Athlete
                                </span>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">
                                {gymSlug ? `${gymSlug}.fitforge.com` : 'FitForge Member Portal'}
                            </span>
                        </div>
                    </button>
                </div>

                {/* Desktop Navigation Links */}
                <nav className="hidden lg:flex items-center gap-1">
                    {navTabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;

                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => handleTabClick(tab.id)}
                                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                                    isActive
                                        ? 'bg-brand-red text-white shadow-sm shadow-brand-red/30'
                                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                                }`}
                            >
                                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-muted-foreground'}`} />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Right Side Controls: Profile Pill & Logout Button */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {/* Athlete Quick Profile Pill */}
                    <button
                        type="button"
                        onClick={() => handleTabClick('profile')}
                        className={`hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-[8px] border transition-all text-left ${
                            activeTab === 'profile'
                                ? 'bg-brand-red/10 border-brand-red/30 text-brand-red'
                                : 'border-border bg-card/60 hover:bg-card text-foreground'
                        }`}
                        title="View profile settings"
                    >
                        <div className="w-6 h-6 rounded-full bg-brand-red/15 border border-brand-red/30 flex items-center justify-center font-bold text-[10px] text-brand-red">
                            {athleteInitials}
                        </div>
                        <span className="text-xs font-bold truncate max-w-[110px]">
                            {user?.name || 'Athlete'}
                        </span>
                    </button>

                    {/* Dedicated Prominent Logout Button */}
                    <SquircleButton
                        variant="ghost"
                        size="sm"
                        icon={LogOut}
                        onClick={handleLogout}
                        className="text-xs text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                        title="Log out of FitForge"
                    >
                        <span className="hidden sm:inline">Logout</span>
                    </SquircleButton>

                    {/* Mobile Menu Toggle Button */}
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        className="lg:hidden p-2 rounded-[8px] border border-border text-foreground hover:bg-muted transition-colors"
                        aria-label="Toggle navigation menu"
                    >
                        {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {/* Mobile Dropdown Menu Drawer */}
            {mobileMenuOpen && (
                <div className="lg:hidden border-t border-border bg-card/95 backdrop-blur-xl p-4 space-y-2 animate-in slide-in-from-top-2">
                    <div className="pb-2 border-b border-border flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-brand-red/15 text-brand-red flex items-center justify-center text-xs font-bold">
                                {athleteInitials}
                            </div>
                            <span className="text-xs font-bold text-foreground">{user?.name}</span>
                        </div>
                        <span className="text-[10px] uppercase font-bold text-brand-red bg-brand-red/10 px-2 py-0.5 rounded-[4px]">
                            Athlete
                        </span>
                    </div>

                    <div className="grid grid-cols-1 gap-1 pt-1">
                        {navTabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;

                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => handleTabClick(tab.id)}
                                    className={`w-full px-3 py-2 rounded-[8px] text-xs font-semibold flex items-center gap-2.5 transition-all text-left ${
                                        isActive
                                            ? 'bg-brand-red text-white'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    <Icon className="w-4 h-4" />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="pt-2 border-t border-border">
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full px-3 py-2 rounded-[8px] text-xs font-bold flex items-center gap-2.5 text-rose-500 hover:bg-rose-500/10 transition-colors text-left"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Log Out of FitForge</span>
                        </button>
                    </div>
                </div>
            )}
        </header>
    );
}
