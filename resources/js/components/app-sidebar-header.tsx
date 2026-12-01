import React from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { MonitorPlay, Building2, Sparkles, LogOut } from 'lucide-react';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const page = usePage();
    const props = page.props as any;
    const authUser = props.auth?.user;
    const currentGym = props.currentGym;
    const role = props.activeRole || authUser?.role || 'owner';

    return (
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-3 sm:px-4 md:px-6 bg-card transition-colors sticky top-0 z-20">
            {/* Left: Sidebar Toggle & Breadcrumbs */}
            <div className="flex items-center gap-2 min-w-0">
                <SidebarTrigger
                    className="-ml-1 text-muted-foreground hover:text-foreground cursor-pointer min-h-[36px] min-w-[36px]"
                    aria-label="Toggle navigation sidebar"
                />
                <div className="h-4 w-px bg-border mx-1 hidden sm:block" />
                <div className="min-w-0 truncate">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
            </div>

            {/* Right: Quick Action Controls */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                {/* Active Impersonation Alert Banner */}
                {props.impersonation?.is_impersonating && (
                    <div className="flex items-center gap-2 px-2.5 py-1 bg-amber-500/15 border border-amber-500/30 rounded-[8px] text-xs text-amber-500 font-semibold animate-in fade-in">
                        <Sparkles className="size-3.5 text-amber-500 animate-pulse" />
                        <span className="hidden sm:inline">Viewing as</span>
                        <span className="font-bold underline decoration-amber-500/60 truncate max-w-[120px]">
                            {props.impersonation.gym_name}
                        </span>
                        <button
                            type="button"
                            onClick={() => router.post('/api/super-admin/exit-impersonation')}
                            className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-brand-red text-white text-[10px] font-bold uppercase tracking-wider hover:bg-brand-red-hover transition-colors cursor-pointer"
                            title="Exit Impersonation and return to Super Admin console"
                        >
                            <LogOut className="size-3" />
                            Exit
                        </button>
                    </div>
                )}

                {/* Active Facility Context Switcher (if user holds multiple facilities) */}
                {props.auth?.facilities && props.auth.facilities.length > 1 ? (
                    <div className="relative inline-flex items-center">
                        <select
                            value={currentGym?.id || props.auth?.active_facility_id || ''}
                            onChange={(e) => {
                                const newId = parseInt(e.target.value, 10);
                                if (newId && newId !== currentGym?.id) {
                                    router.post('/api/facility/switch', { gym_id: newId });
                                }
                            }}
                            className="h-8.5 pl-7 pr-6 text-xs font-semibold rounded-[8px] bg-muted/60 border border-border text-foreground hover:bg-muted transition-colors cursor-pointer appearance-none"
                            title="Switch Active Facility Context"
                            aria-label="Switch active facility"
                        >
                            {props.auth.facilities.map((fac: any) => (
                                <option key={fac.id} value={fac.id}>
                                    {fac.name} ({fac.role})
                                </option>
                            ))}
                        </select>
                        <Building2 className="size-3.5 text-brand-red absolute left-2 pointer-events-none" />
                    </div>
                ) : currentGym?.name ? (
                    <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-muted/40 border border-border/80 text-[11px] font-medium text-foreground">
                        <Building2 className="size-3 text-brand-red" aria-hidden="true" />
                        <span className="truncate max-w-[140px]">{currentGym.name}</span>
                    </div>
                ) : null}

                {/* Active Role Badge */}
                <div className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-muted/50 border border-border text-[11px] font-medium text-muted-foreground">
                    <span className="size-1.5 rounded-full bg-brand-red" aria-hidden="true" />
                    <span className="capitalize">{role.replace('_', ' ')}</span>
                </div>

                {/* Launch Kiosk Station Quick Shortcut */}
                <Link
                    href={currentGym?.slug ? `/kiosk/${currentGym.slug}` : '/kiosk'}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-[8px] bg-brand-red/10 hover:bg-brand-red/20 border border-brand-red/20 text-brand-red text-xs font-medium transition-colors cursor-pointer min-h-[36px]"
                    title="Launch Front Desk Attendance Kiosk"
                >
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                    </span>
                    <MonitorPlay className="size-3.5" aria-hidden="true" />
                    <span className="hidden md:inline">Kiosk</span>
                </Link>

                {/* Theme Toggle (Light / Dark Mode) */}
                <ThemeToggle variant="compact" />
            </div>
        </header>
    );
}
