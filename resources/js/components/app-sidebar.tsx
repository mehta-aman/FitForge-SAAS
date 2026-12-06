import React, { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import {
    Building2,
    ExternalLink,
    Globe,
    Shield,
} from 'lucide-react';
import { NavUser } from '@/components/nav-user';
import { BrandLogo } from '@/components/brand-logo';
import { GymLogo, useGymFavicon } from '@/components/gym-logo';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarSeparator,
    useSidebar,
} from '@/components/ui/sidebar';
import { getRoleNavigationSections, NavSectionItem } from '@/config/navigation';

export function AppSidebar() {
    const page = usePage();
    const props = page.props as any;
    const authUser = props.auth?.user;
    const currentGym = props.currentGym;
    const role = props.activeRole || authUser?.role || 'owner';
    const { state, isMobile, setOpenMobile } = useSidebar();

    // Active tab tracking for workspace single-route tab navigation
    const [activeTab, setActiveTab] = useState<string>('overview');

    useEffect(() => {
        const updateTabFromUrl = () => {
            const params = new URLSearchParams(window.location.search);
            const queryTab = params.get('tab');
            if (queryTab) {
                setActiveTab(queryTab);
                return;
            }
            const hash = window.location.hash.replace(/^#/, '');
            if (hash) {
                const [cleanHash] = hash.split('?');
                if (cleanHash) {
                    setActiveTab(cleanHash);
                    return;
                }
            }
            if (window.location.pathname.startsWith('/super-admin/dashboard')) {
                setActiveTab('dashboard');
            } else if (window.location.pathname.startsWith('/super-admin/gyms')) {
                setActiveTab('gyms');
            } else if (window.location.pathname === '/kiosk') {
                setActiveTab('kiosk');
            } else {
                setActiveTab('overview');
            }
        };

        updateTabFromUrl();
        window.addEventListener('popstate', updateTabFromUrl);
        window.addEventListener('hashchange', updateTabFromUrl);

        const handleCustomNav = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (typeof detail === 'string') {
                setActiveTab(detail);
            } else if (detail && typeof detail.tab === 'string') {
                setActiveTab(detail.tab);
            }
        };
        window.addEventListener('fitforge:nav', handleCustomNav);

        return () => {
            window.removeEventListener('popstate', updateTabFromUrl);
            window.removeEventListener('hashchange', updateTabFromUrl);
            window.removeEventListener('fitforge:nav', handleCustomNav);
        };
    }, []);

    // Handle tab activation on workspace
    const handleNavigation = (item: NavSectionItem, e: React.MouseEvent) => {
        if (item.href.includes('tab=')) {
            const [basePath] = item.href.split('?');
            const currentPath = window.location.pathname;

            if (
                currentPath === basePath ||
                (basePath.startsWith('/workspace') && currentPath.startsWith('/workspace')) ||
                currentPath === '/dashboard'
            ) {
                e.preventDefault();
                const tabId = item.id;
                setActiveTab(tabId);

                const url = new URL(window.location.href);
                url.searchParams.set('tab', tabId);
                window.history.pushState({ tab: tabId }, '', url.toString());

                window.dispatchEvent(
                    new CustomEvent('fitforge:nav', {
                        detail: { tab: tabId, role },
                    })
                );

                if (isMobile) {
                    setOpenMobile(false);
                }
            }
        } else if (isMobile) {
            setOpenMobile(false);
        }
    };

    const sections = getRoleNavigationSections(role);

    // Check if an item is active
    const isItemActive = (item: NavSectionItem) => {
        const pathname =
            typeof window !== 'undefined'
                ? window.location.pathname
                : page.url.split('?')[0];

        if (item.href === '/kiosk') {
            return pathname === '/kiosk';
        }
        if (item.href.startsWith('/super-admin/')) {
            return (
                pathname === item.href ||
                (item.id === 'dashboard' && pathname === '/super-admin')
            );
        }
        if (pathname.startsWith('/workspace') || pathname === '/dashboard') {
            return activeTab === item.id;
        }
        return false;
    };

    const roleLabels: Record<string, string> = {
        super_admin: 'Platform Super Admin',
        owner: 'Gym Owner & Admin',
        manager: 'Gym Operations Manager',
        trainer: 'Coach & Personal Trainer',
        member: 'Athlete Member',
    };

    useGymFavicon(role !== 'super_admin' ? currentGym?.favicon_url : null);

    return (
        <Sidebar collapsible="icon" variant="inset" className="border-r border-sidebar-border bg-sidebar">
            {/* Sidebar Header: Gym Brand & Tenant Identifier */}
            <SidebarHeader className="border-b border-sidebar-border p-3.5">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild className="hover:bg-sidebar-accent/50 transition-colors">
                            <Link href="/dashboard" className="flex items-center gap-3">
                                {role !== 'super_admin' && currentGym ? (
                                    <GymLogo
                                        gym={currentGym}
                                        size="sm"
                                        rounded="lg"
                                        className="shrink-0"
                                    />
                                ) : (
                                    <BrandLogo
                                        variant="symbol"
                                        size="sm"
                                        className="h-8 w-auto shrink-0"
                                        priority
                                    />
                                )}
                                <div className="grid flex-1 text-left leading-tight min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <span className="truncate text-sm font-black tracking-tight text-foreground font-mono">
                                            {role !== 'super_admin' && currentGym?.name ? currentGym.name.toUpperCase() : 'FITFORGE'}
                                        </span>
                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-[6px] text-[9px] font-bold bg-brand-red/10 text-brand-red border border-brand-red/20 uppercase shrink-0">
                                            {role.replace('_', ' ')}
                                        </span>
                                    </div>
                                    <span className="truncate text-xs text-muted-foreground flex items-center gap-1 font-normal mt-0.5">
                                        <Building2 className="h-3 w-3 text-brand-red shrink-0" aria-hidden="true" />
                                        <span className="truncate">{currentGym?.name || 'Central Elite Club'}</span>
                                    </span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            {/* Sidebar Main Content: Domain Grouped Options */}
            <SidebarContent className="px-2 py-3 space-y-4">
                {sections.map((section) => (
                    <SidebarGroup key={section.label} className="p-0">
                        <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-2 mb-1">
                            {section.label}
                        </SidebarGroupLabel>
                        <SidebarMenu className="space-y-0.5">
                            {section.items.map((item) => {
                                const Icon = item.icon;
                                const active = isItemActive(item);

                                return (
                                    <SidebarMenuItem key={item.id + item.title}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={active}
                                            tooltip={{ children: item.title }}
                                            className={`rounded-[8px] px-2.5 py-2 transition-all font-medium text-xs ${
                                                active
                                                    ? 'bg-brand-red/10 text-brand-red font-semibold border-l-2 border-brand-red shadow-xs'
                                                    : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70'
                                            }`}
                                        >
                                            <Link
                                                href={item.href}
                                                onClick={(e) => handleNavigation(item, e)}
                                                prefetch
                                                className="flex items-center gap-2.5 w-full min-h-[36px]"
                                            >
                                                <Icon className={`size-4 shrink-0 ${active ? 'text-brand-red' : 'text-muted-foreground'}`} />
                                                <span className="truncate flex-1">{item.title}</span>

                                                {item.badge && (
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded-[6px] text-[9px] font-bold uppercase tracking-wider ${
                                                            item.badgeVariant === 'live'
                                                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center gap-1'
                                                                : item.badgeVariant === 'red'
                                                                ? 'bg-brand-red/15 text-brand-red border border-brand-red/25'
                                                                : 'bg-muted text-muted-foreground'
                                                        }`}
                                                    >
                                                        {item.badgeVariant === 'live' && (
                                                            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                        )}
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroup>
                ))}

                {/* Quick Link to Public Gym Portal for Facility Roles */}
                {role !== 'super_admin' && (
                    <SidebarGroup className="p-0 pt-2">
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild className="rounded-[8px] px-2.5 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70 min-h-[36px]">
                                    <Link
                                        href={currentGym?.slug ? `/gym/${currentGym.slug}` : '/'}
                                        target="_blank"
                                        className="flex items-center gap-2.5"
                                    >
                                        <Globe className="size-4 text-muted-foreground shrink-0" />
                                        <span className="truncate flex-1">Public Portal</span>
                                        <ExternalLink className="size-3 text-muted-foreground/60 shrink-0" />
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroup>
                )}
            </SidebarContent>

            {/* Sidebar Footer: User Profile */}
            <SidebarFooter className="border-t border-sidebar-border p-2">
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
