import React from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import {
    Menu,
    Search,
    Shield,
    LogOut,
    AlertTriangle,
    RotateCcw,
    ChevronRight,
    Home,
    Building2,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { SquircleButton } from '@/components/ui/squircle-button';

interface BreadcrumbItem {
    title?: string;
    label?: string;
    href?: string;
}

export function SuperAdminHeader({
    collapsed,
    onToggleSidebar,
    onToggleMobile,
    breadcrumbs = [],
}: {
    collapsed: boolean;
    onToggleSidebar: () => void;
    onToggleMobile?: () => void;
    breadcrumbs?: BreadcrumbItem[];
}) {
    const page = usePage();
    const props = page.props as any;
    const authUser = props.auth?.user;
    const impersonation = props.impersonation;

    return (
        <header className="sticky top-0 z-30 flex flex-col bg-background/85 backdrop-blur-md border-b border-border/60 transition-all">
            {/* Active Impersonation Alert Banner */}
            {impersonation?.is_impersonating && (
                <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-500 px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs sm:text-sm">
                    <div className="flex items-center gap-2.5">
                        <AlertTriangle className="h-4.5 w-4.5 flex-shrink-0 animate-pulse text-amber-500" />
                        <span>
                            <strong>AUDITED IMPERSONATION SESSION ACTIVE:</strong> Operating inside tenant{' '}
                            <span className="font-bold underline">{impersonation.gym_name}</span>. All operations are permanently recorded with your Super Admin identity.
                        </span>
                    </div>
                    <SquircleButton
                        variant="primary"
                        size="sm"
                        onClick={() => router.post('/super-admin/exit-impersonation')}
                        icon={RotateCcw}
                        className="flex-shrink-0"
                    >
                        Exit Impersonation
                    </SquircleButton>
                </div>
            )}

            <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
                {/* Left: Sidebar Toggle & Breadcrumbs */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    {/* Desktop Sidebar Toggle (Collapse / Expand) */}
                    <button
                        onClick={onToggleSidebar}
                        className="hidden lg:flex p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer min-h-[36px] min-w-[36px] items-center justify-center"
                        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        aria-label="Toggle sidebar collapse"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    {/* Mobile/Tablet Drawer Toggle */}
                    <button
                        onClick={onToggleMobile}
                        className="lg:hidden p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer min-h-[36px] min-w-[36px] items-center justify-center"
                        aria-label="Open navigation drawer"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    {/* Navigational Breadcrumbs */}
                    <nav className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-muted-foreground min-w-0 overflow-hidden" aria-label="Breadcrumb">
                        <Link href="/super-admin/dashboard" className="hover:text-foreground flex items-center gap-1 flex-shrink-0 transition-colors">
                            <Home className="h-3.5 w-3.5" />
                            <span>SuperAdmin</span>
                        </Link>
                        {breadcrumbs.map((b, i) => (
                            <React.Fragment key={i}>
                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40 flex-shrink-0" />
                                {b.href ? (
                                    <Link href={b.href} className="hover:text-foreground truncate transition-colors">
                                        {b.title || b.label}
                                    </Link>
                                ) : (
                                    <span className="font-semibold text-foreground truncate">{b.title || b.label}</span>
                                )}
                            </React.Fragment>
                        ))}
                    </nav>
                </div>

                {/* Right: Global Search Trigger, Quick Actions, Theme, User */}
                <div className="flex items-center gap-2 sm:gap-2.5">
                    {/* Global Search Shortcut */}
                    <Link
                        href="/super-admin/data/explorer"
                        className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 border border-border/60 text-xs text-muted-foreground hover:text-foreground hover:border-brand-red/40 transition-colors"
                        title="Universal cross-tenant record search"
                    >
                        <Search className="h-4 w-4 text-brand-red" />
                        <span>Search cross-tenant records...</span>
                        <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[9px] font-mono bg-background border border-border rounded">
                            ⌘K
                        </kbd>
                    </Link>

                    {/* Quick Tenant Console Switcher */}
                    <Link
                        href="/dashboard"
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-red/10 hover:bg-brand-red/20 border border-brand-red/30 text-brand-red text-xs font-semibold transition-all hover:scale-[1.01] shadow-xs"
                        title="Open Gym Club Tenant Console"
                    >
                        <Building2 className="h-4 w-4" />
                        <span>Gym Tenant Console</span>
                    </Link>

                    {/* Theme Toggle */}
                    <ThemeToggle variant="compact" />

                    {/* Administrator Profile / Logout */}
                    <div className="flex items-center gap-2.5 pl-2 sm:pl-2.5 border-l border-border/60">
                        <div className="flex flex-col text-right hidden sm:flex">
                            <span className="text-xs font-bold text-foreground truncate max-w-[140px]">
                                {authUser?.name || 'Platform Admin'}
                            </span>
                            <span className="text-[10px] font-mono text-brand-red font-bold">SUPER ADMIN</span>
                        </div>
                        <div className="h-9 w-9 rounded-xl bg-brand-red/10 border border-brand-red/30 flex items-center justify-center text-brand-red font-bold text-xs shadow-xs flex-shrink-0">
                            {authUser?.name ? authUser.name.charAt(0).toUpperCase() : 'A'}
                        </div>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
                            title="Sign out of FitForge"
                            aria-label="Log out"
                        >
                            <LogOut className="h-4.5 w-4.5" />
                        </Link>
                    </div>
                </div>
            </div>
        </header>
    );
}
