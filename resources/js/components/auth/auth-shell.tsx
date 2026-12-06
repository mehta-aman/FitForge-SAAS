import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { BrandLogo } from '@/components/brand-logo';
import { GymLogo, useGymFavicon } from '@/components/gym-logo';
import { PageTransition } from '@/components/ui/animated';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export interface AuthShellProps {
    children: React.ReactNode;
    /** Optional right-hand header action (e.g. "Sign in" or "Create account" link). */
    headerAction?: React.ReactNode;
    /** Optional max-width container class for main content area. */
    maxWidthClass?: string;
}

/**
 * Apple Liquid Glass layout shell styled in FitForge's official Racing Red palette.
 * Provides refractive light/dark studio depth, specular glass header/footer,
 * and automatic tenant branding when accessed via a facility portal.
 */
export function AuthShell({
    children,
    headerAction,
    maxWidthClass = 'max-w-md',
}: AuthShellProps) {
    const { tenant } = usePage().props as {
        tenant?: {
            name: string;
            slug: string;
            logo_url?: string | null;
            secondary_logo_url?: string | null;
            favicon_url?: string | null;
        } | null;
    };

    useGymFavicon(tenant?.favicon_url ?? undefined);

    return (
        <div className="relative flex min-h-screen flex-col justify-between overflow-x-clip bg-[#EDEDEF] text-foreground antialiased selection:bg-brand-red/20 selection:text-foreground dark:bg-[#080808]">
            {/* Atmospheric refractive canvas behind Liquid Glass surfaces */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 overflow-hidden"
            >
                {/* Top-center FitForge Racing Red studio bloom */}
                <div className="absolute -top-44 left-1/2 h-[480px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(240,24,36,0.22)_0%,rgba(201,16,27,0.08)_45%,transparent_72%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(240,24,36,0.28)_0%,rgba(201,16,27,0.1)_45%,transparent_72%)]" />

                {/* Left metallic silver / crimson edge refraction */}
                <div className="absolute top-1/3 -left-32 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(240,24,36,0.14)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(240,24,36,0.16)_0%,transparent_70%)]" />

                {/* Bottom-right brushed platinum/steel depth */}
                <div className="absolute -right-24 -bottom-28 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(191,192,194,0.35)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(255,255,255,0.06)_0%,transparent_70%)]" />

                {/* Subtle architectural grid texture */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.028)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.028)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_78%)] bg-[size:44px_44px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)]" />
            </div>

            {/* Fixed Floating Liquid Glass Navigation Bar (outside transformed containers) */}
            <header className="fixed inset-x-0 top-3 z-50 mx-auto w-full max-w-6xl px-3 sm:top-4 sm:px-6 lg:px-8">
                <div className="liquid-glass-nav flex h-14 items-center justify-between gap-2 rounded-full px-3.5 sm:h-[70px] sm:gap-3 sm:px-6">
                    <Link
                        href="/"
                        className="group flex min-w-0 flex-1 items-center gap-2 focus:outline-none sm:flex-initial sm:gap-2.5"
                    >
                        {tenant ? (
                            <>
                                <GymLogo
                                    gym={tenant}
                                    size="sm"
                                    className="h-7 w-auto max-w-[44px] shrink-0 transition-transform duration-200 group-hover:scale-105 sm:h-8 sm:max-w-[120px]"
                                    fallback={
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#FF2A36] to-[#C9101B] text-xs font-black tracking-tight text-white shadow-sm sm:h-9 sm:w-9">
                                            {tenant.name
                                                .substring(0, 2)
                                                .toUpperCase()}
                                        </div>
                                    }
                                />
                                <span className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
                                    {tenant.name}
                                </span>
                            </>
                        ) : (
                            <BrandLogo
                                variant="primary"
                                size="sm"
                                className="h-7 w-auto transition-opacity group-hover:opacity-90 sm:h-8"
                                priority
                            />
                        )}
                    </Link>

                    <div className="flex items-center gap-2.5 sm:gap-3">
                        {headerAction}
                        <ThemeToggle variant="compact" />
                    </div>
                </div>
            </header>

            {/* Centered Main Stage */}
            <PageTransition className="relative z-10 flex flex-1 flex-col">
                <main className="flex flex-1 items-center justify-center px-4 pt-24 pb-8 sm:px-6 sm:pt-28 sm:pb-12 lg:px-8">
                    <div className={`w-full ${maxWidthClass}`}>{children}</div>
                </main>
            </PageTransition>

            {/* Liquid Glass Footer */}
            <footer className="relative z-10 border-t border-white/55 bg-white/45 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#101012]/55">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
                    <span>
                        &copy; {new Date().getFullYear()}{' '}
                        <span className="font-semibold text-foreground">
                            {tenant ? tenant.name : 'FitForge'}
                        </span>
                        . All rights reserved.
                    </span>
                    <div className="flex items-center gap-5">
                        <Link
                            href="/"
                            className="transition-colors hover:text-brand-red"
                        >
                            Home
                        </Link>
                        <Link
                            href="/kiosk"
                            className="transition-colors hover:text-brand-red"
                        >
                            Check-In Kiosk
                        </Link>
                        {!tenant && (
                            <Link
                                href="/register-gym"
                                className="transition-colors hover:text-brand-red"
                            >
                                Register a Gym
                            </Link>
                        )}
                    </div>
                </div>
            </footer>
        </div>
    );
}
