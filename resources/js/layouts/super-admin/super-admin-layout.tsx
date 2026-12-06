import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import { LoginGreetingModal } from '@/components/onboarding/login-greeting-modal';
import { SuperAdminSidebar } from './super-admin-sidebar';
import { SuperAdminHeader } from './super-admin-header';
import { MobileBottomNav } from '@/components/mobile-bottom-nav';
import { cn } from '@/lib/utils';

export interface SuperAdminLayoutProps {
    title: string;
    subtitle?: string;
    breadcrumbs?: { title?: string; label?: string; href?: string }[];
    children: React.ReactNode;
}

export function SuperAdminLayout({
    title,
    subtitle,
    breadcrumbs = [],
    children,
}: SuperAdminLayoutProps) {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="flex min-h-screen flex-col bg-background font-sans text-foreground selection:bg-brand-red selection:text-white">
            <Head title={`${title} | FitForge Platform Console`} />

            {/* Mobile Drawer Backdrop Overlay */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs transition-opacity lg:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* Responsive Super Admin Sidebar */}
            <SuperAdminSidebar
                collapsed={collapsed}
                onToggle={() => setCollapsed(!collapsed)}
                mobileOpen={mobileOpen}
                onCloseMobile={() => setMobileOpen(false)}
            />

            {/* Main Content Viewport Shell */}
            <div
                className={cn(
                    'flex min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out',
                    // On mobile/tablet (< lg), start at pl-0. On desktop (lg+), offset by fixed sidebar width
                    'pl-0',
                    collapsed ? 'lg:pl-20' : 'lg:pl-72',
                )}
            >
                <SuperAdminHeader
                    collapsed={collapsed}
                    onToggleSidebar={() => setCollapsed(!collapsed)}
                    onToggleMobile={() => setMobileOpen(!mobileOpen)}
                    breadcrumbs={[{ title, href: undefined }, ...breadcrumbs]}
                />

                {/* Primary Content Container: Begins immediately after sidebar without asymmetrical centering gutter */}
                <main className="w-full max-w-[1720px] flex-1 space-y-6 px-4 py-6 pb-20 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8 lg:pb-8">
                    <LoginGreetingModal />
                    {children}
                </main>
            </div>

            {/* Mobile Bottom Navigation for Super Admin Console */}
            <MobileBottomNav onOpenSecondaryMenu={() => setMobileOpen(true)} />
        </div>
    );
}
