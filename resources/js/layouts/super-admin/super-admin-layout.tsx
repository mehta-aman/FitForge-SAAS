import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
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
        <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-brand-red selection:text-white">
            <Head title={`${title} | FitForge Platform Console`} />

            {/* Mobile Drawer Backdrop Overlay */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden transition-opacity"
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
                    'flex-1 flex flex-col transition-all duration-300 ease-in-out min-w-0',
                    // On mobile/tablet (< lg), start at pl-0. On desktop (lg+), offset by fixed sidebar width
                    'pl-0',
                    collapsed ? 'lg:pl-20' : 'lg:pl-72'
                )}
            >
                <SuperAdminHeader
                    collapsed={collapsed}
                    onToggleSidebar={() => setCollapsed(!collapsed)}
                    onToggleMobile={() => setMobileOpen(!mobileOpen)}
                    breadcrumbs={[{ title, href: undefined }, ...breadcrumbs]}
                />

                {/* Primary Content Container: Begins immediately after sidebar without asymmetrical centering gutter */}
                <main className="flex-1 w-full max-w-[1720px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 pb-20 lg:pb-8">
                    {children}
                </main>
            </div>

            {/* Mobile Bottom Navigation for Super Admin Console */}
            <MobileBottomNav onOpenSecondaryMenu={() => setMobileOpen(true)} />
        </div>
    );
}
