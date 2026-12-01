import React, { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Menu, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getMobileBottomNavItems } from '@/config/navigation';
import { useSidebar } from '@/components/ui/sidebar';

export interface MobileBottomNavProps {
    className?: string;
    onOpenSecondaryMenu?: () => void;
}

export function MobileBottomNav({
    className,
    onOpenSecondaryMenu,
}: MobileBottomNavProps) {
    const page = usePage();
    const props = page.props as any;
    const authUser = props.auth?.user;
    const role = props.activeRole || authUser?.role || 'owner';

    // Try to get sidebar context if mounted inside SidebarProvider
    let sidebarContext: ReturnType<typeof useSidebar> | null = null;
    try {
        sidebarContext = useSidebar();
    } catch {
        sidebarContext = null;
    }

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
            } else if (window.location.pathname.startsWith('/super-admin/saas')) {
                setActiveTab('saas');
            } else if (window.location.pathname.startsWith('/super-admin/security')) {
                setActiveTab('settings');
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

    const navItems = getMobileBottomNavItems(role);

    const handleTabClick = (item: { id: string; href: string }, e: React.MouseEvent) => {
        if (item.href.includes('tab=')) {
            const [basePath] = item.href.split('?');
            const currentPath = window.location.pathname;

            if (
                currentPath === basePath ||
                (basePath.startsWith('/workspace') && currentPath.startsWith('/workspace')) ||
                currentPath === '/dashboard'
            ) {
                e.preventDefault();
                setActiveTab(item.id);

                const url = new URL(window.location.href);
                url.searchParams.set('tab', item.id);
                window.history.pushState({ tab: item.id }, '', url.toString());

                window.dispatchEvent(
                    new CustomEvent('fitforge:nav', {
                        detail: { tab: item.id, role },
                    })
                );
            }
        }
    };

    const handleOpenMore = () => {
        if (onOpenSecondaryMenu) {
            onOpenSecondaryMenu();
        } else if (sidebarContext) {
            sidebarContext.setOpenMobile(true);
        } else {
            window.dispatchEvent(new CustomEvent('fitforge:open-mobile-sidebar'));
        }
    };

    // If mobile sidebar is already open in sheet mode, do not conflict with it
    if (sidebarContext?.openMobile) {
        return null;
    }

    return (
        <nav
            role="navigation"
            aria-label="Mobile workspace quick navigation"
            className={cn(
                'md:hidden fixed bottom-0 inset-x-0 z-30 bg-sidebar/95 backdrop-blur-md border-t border-sidebar-border pb-safe',
                'transition-all duration-200 shadow-lg',
                className
            )}
        >
            <div className="grid grid-cols-5 h-14 items-center px-1 max-w-lg mx-auto">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;

                    return (
                        <Link
                            key={item.id}
                            href={item.href}
                            onClick={(e) => handleTabClick(item, e)}
                            className={cn(
                                'flex flex-col items-center justify-center min-h-[44px] min-w-[44px] py-1 text-[10px] font-medium transition-all relative',
                                isActive
                                    ? 'text-brand-red font-bold'
                                    : 'text-muted-foreground hover:text-foreground active:scale-95'
                            )}
                            aria-current={isActive ? 'page' : undefined}
                        >
                            {/* Top Active Indicator Bar */}
                            {isActive && (
                                <span
                                    aria-hidden="true"
                                    className="absolute -top-[1px] inset-x-3 h-[2px] bg-brand-red rounded-full"
                                />
                            )}
                            <Icon
                                className={cn(
                                    'h-5 w-5 shrink-0 transition-transform',
                                    isActive && 'scale-110 text-brand-red'
                                )}
                                aria-hidden="true"
                            />
                            <span className="truncate mt-0.5 leading-none max-w-[64px]">{item.label}</span>
                        </Link>
                    );
                })}

                {/* More Action Trigger: Opens the Full Accessible Sidebar Drawer */}
                <button
                    type="button"
                    onClick={handleOpenMore}
                    className="flex flex-col items-center justify-center min-h-[44px] min-w-[44px] py-1 text-[10px] font-medium text-muted-foreground hover:text-foreground active:scale-95 transition-all cursor-pointer"
                    aria-label="Open full workspace navigation menu"
                >
                    <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="truncate mt-0.5 leading-none">More</span>
                </button>
            </div>
        </nav>
    );
}
