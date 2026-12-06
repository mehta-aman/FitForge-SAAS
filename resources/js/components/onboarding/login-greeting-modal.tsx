import React, { useEffect, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    Building2,
    Calendar,
    CheckCircle2,
    Flame,
    Mail,
    Phone,
    Shield,
    Sparkles,
    Sun,
    Target,
    Trophy,
    User as UserIcon,
    X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LoginGreetingPayload {
    isFirstLogin: boolean;
    timeGreeting: string;
    dateLabel: string;
    queuedAt: string;
    snapshot: {
        id: number;
        name: string;
        firstName: string;
        email: string;
        phone?: string | null;
        role: string;
        roleLabel: string;
        avatarUrl?: string | null;
        birthdate?: string | null;
        age?: number | null;
        gymName: string;
        gymLogoUrl?: string | null;
        brandColor?: string;
        memberCode?: string | null;
        fitnessGoals?: string | null;
        activityLevel?: string | null;
        loginCount: number;
    };
    motivation: {
        headline: string;
        wish: string;
        quote: string;
        highlights: string[];
    };
    todayCards: Array<{
        label: string;
        value: string;
        sub: string;
    }>;
    whatsImportant: Array<{
        title: string;
        detail: string;
        tone: 'red' | 'amber' | 'emerald';
    }>;
    primaryCta: {
        label: string;
        href: string;
    };
}

/**
 * Celebratory first-login welcome window (profile snapshot + motivation + good luck)
 * and returning daily briefing window ("What's Today & What's Important") across all roles.
 */
export function LoginGreetingModal() {
    const { loginGreeting } = usePage().props as {
        loginGreeting?: LoginGreetingPayload | null;
    };

    const [dismissedKey, setDismissedKey] = useState<string | null>(null);

    const activeKey = loginGreeting
        ? `${loginGreeting.snapshot.id}:${loginGreeting.queuedAt}`
        : null;
    const isVisible = Boolean(loginGreeting && activeKey !== dismissedKey);

    const handleDismiss = (navigateToHref?: string) => {
        if (activeKey) {
            setDismissedKey(activeKey);
        }

        router.post(
            '/api/user/dismiss-greeting',
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onFinish: () => {
                    if (
                        navigateToHref &&
                        typeof window !== 'undefined' &&
                        window.location.pathname !== navigateToHref
                    ) {
                        router.visit(navigateToHref);
                    }
                },
            },
        );
    };

    useEffect(() => {
        if (!isVisible) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                handleDismiss();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    });

    if (!isVisible || !loginGreeting) {
        return null;
    }

    const { snapshot, motivation, todayCards, whatsImportant, primaryCta } =
        loginGreeting;
    const initials = snapshot.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join('');

    const toneStyles = {
        red: 'border-brand-red/35 bg-brand-red/10 text-brand-red',
        amber: 'border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-400',
        emerald:
            'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={
                loginGreeting.isFirstLogin
                    ? 'First Sign-In Welcome'
                    : 'Daily Briefing'
            }
            onClick={() => handleDismiss()}
            className="fixed inset-0 z-50 flex animate-in items-center justify-center bg-black/60 p-4 backdrop-blur-md duration-200 fade-in dark:bg-black/75"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="liquid-glass-card relative max-h-[92vh] w-full max-w-3xl animate-in overflow-y-auto rounded-[28px] p-6 shadow-2xl duration-200 zoom-in-95 sm:p-8"
            >
                {/* Ambient glow */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-brand-red/20 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl"
                />

                <button
                    type="button"
                    onClick={() => handleDismiss()}
                    aria-label="Close welcome window"
                    className="liquid-glass-pill absolute top-5 right-5 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:border-brand-red/40 hover:text-foreground"
                >
                    <X className="h-4 w-4" />
                </button>

                {/* Header */}
                <div className="relative z-10 mb-5 flex flex-wrap items-center gap-2 pr-12">
                    <span
                        className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold tracking-wide uppercase',
                            loginGreeting.isFirstLogin
                                ? 'bg-brand-red text-white shadow-sm'
                                : 'bg-black/[0.06] text-foreground dark:bg-white/[0.1]',
                        )}
                    >
                        {loginGreeting.isFirstLogin ? (
                            <>
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>First Sign-In • Welcome Aboard</span>
                            </>
                        ) : (
                            <>
                                <Sun className="h-3.5 w-3.5 text-amber-500" />
                                <span>Daily Briefing</span>
                            </>
                        )}
                    </span>

                    <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-muted-foreground">
                        <Calendar className="h-3 w-3 text-brand-red" />
                        <span>{loginGreeting.dateLabel}</span>
                    </span>

                    <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-foreground">
                        <Shield className="h-3 w-3 text-emerald-500" />
                        <span>{snapshot.roleLabel}</span>
                    </span>
                </div>

                {loginGreeting.isFirstLogin ? (
                    /* ============================================================
                     * MODE 1: BOMB FIRST-TIME LOGIN WELCOME WINDOW
                     * ============================================================ */
                    <div className="relative z-10 space-y-5">
                        <div>
                            <h2 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                                {motivation.headline}
                            </h2>
                            <p className="mt-1.5 text-sm font-medium text-muted-foreground">
                                {motivation.wish}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {/* Left: Identity & Snapshot */}
                            <div className="liquid-glass-subtle flex flex-col justify-between rounded-2xl p-4">
                                <div className="space-y-3">
                                    <div className="flex items-center gap-3">
                                        {snapshot.avatarUrl ? (
                                            <img
                                                src={snapshot.avatarUrl}
                                                alt={snapshot.name}
                                                className="h-12 w-12 rounded-2xl object-cover ring-2 ring-brand-red/30"
                                            />
                                        ) : (
                                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-red/15 text-base font-black text-brand-red ring-2 ring-brand-red/25">
                                                {initials || (
                                                    <UserIcon className="h-5 w-5" />
                                                )}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="truncate text-base font-extrabold text-foreground">
                                                {snapshot.name}
                                            </p>
                                            <p className="truncate text-xs font-semibold text-brand-red">
                                                {snapshot.roleLabel}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-2 border-t border-black/[0.06] pt-3 text-xs dark:border-white/[0.08]">
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <Building2 className="h-3.5 w-3.5 shrink-0 text-foreground" />
                                            <span className="truncate font-semibold text-foreground">
                                                {snapshot.gymName}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <Mail className="h-3.5 w-3.5 shrink-0" />
                                            <span className="truncate">
                                                {snapshot.email}
                                            </span>
                                        </div>
                                        {snapshot.phone && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Phone className="h-3.5 w-3.5 shrink-0" />
                                                <span>{snapshot.phone}</span>
                                            </div>
                                        )}
                                        {snapshot.birthdate && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Calendar className="h-3.5 w-3.5 shrink-0" />
                                                <span>
                                                    DOB: {snapshot.birthdate}
                                                    {snapshot.age
                                                        ? ` (${snapshot.age} yrs)`
                                                        : ''}
                                                </span>
                                            </div>
                                        )}
                                        {snapshot.fitnessGoals && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Target className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                                <span className="font-semibold text-foreground">
                                                    {snapshot.fitnessGoals}
                                                </span>
                                            </div>
                                        )}
                                        {snapshot.memberCode && (
                                            <div className="inline-flex rounded-lg bg-black/[0.05] px-2.5 py-1 font-mono text-[11px] font-bold text-foreground dark:bg-white/[0.08]">
                                                Pass ID: {snapshot.memberCode}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Right: Motivation & Good Luck Card */}
                            <div className="flex flex-col justify-between rounded-2xl border border-brand-red/25 bg-gradient-to-br from-brand-red/12 via-brand-red/[0.04] to-transparent p-4">
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-brand-red uppercase">
                                        <Trophy className="h-4 w-4" />
                                        <span>Good Luck on Day 1</span>
                                    </div>
                                    <p className="text-xs leading-relaxed font-semibold text-foreground italic">
                                        &ldquo;{motivation.quote}&rdquo;
                                    </p>

                                    <ul className="space-y-2 pt-1">
                                        {motivation.highlights.map((item) => (
                                            <li
                                                key={item}
                                                className="flex items-start gap-2 text-xs text-muted-foreground"
                                            >
                                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Quick Today Metrics Preview even on First Login */}
                        {todayCards.length > 0 && (
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                {todayCards.map((card) => (
                                    <div
                                        key={card.label}
                                        className="liquid-glass-subtle rounded-xl px-3 py-2.5"
                                    >
                                        <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                                            {card.label}
                                        </span>
                                        <span className="mt-0.5 block truncate font-mono text-sm font-black text-foreground">
                                            {card.value}
                                        </span>
                                        <span className="block truncate text-[10px] text-muted-foreground">
                                            {card.sub}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    /* ============================================================
                     * MODE 2: RETURNING LOGIN — WHAT'S TODAY & WHAT'S IMPORTANT
                     * ============================================================ */
                    <div className="relative z-10 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                                    {loginGreeting.timeGreeting},{' '}
                                    {snapshot.firstName}
                                </h2>
                                <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
                                    Here&apos;s what&apos;s happening today at{' '}
                                    <span className="font-bold text-foreground">
                                        {snapshot.gymName}
                                    </span>{' '}
                                    and what needs your focus first.
                                </p>
                            </div>
                            <span className="liquid-glass-pill rounded-full px-3 py-1 font-mono text-[11px] font-bold text-foreground">
                                Sign-in #{snapshot.loginCount}
                            </span>
                        </div>

                        {/* What's Today Metrics */}
                        <div>
                            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                <Flame className="h-3.5 w-3.5 text-brand-red" />
                                <span>What&apos;s Today</span>
                            </p>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {todayCards.map((card) => (
                                    <div
                                        key={card.label}
                                        className="liquid-glass-subtle rounded-2xl p-3.5"
                                    >
                                        <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                                            {card.label}
                                        </span>
                                        <span className="mt-1 block truncate font-mono text-base font-black text-foreground">
                                            {card.value}
                                        </span>
                                        <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                                            {card.sub}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* What's Important Today */}
                        <div>
                            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                                <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                                <span>What&apos;s Important</span>
                            </p>
                            <div className="space-y-2">
                                {whatsImportant.map((item) => (
                                    <div
                                        key={item.title}
                                        className={cn(
                                            'flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5',
                                            toneStyles[item.tone],
                                        )}
                                    >
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                                        <div>
                                            <p className="text-xs font-extrabold text-foreground">
                                                {item.title}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                {item.detail}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal Footer */}
                <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                    <p className="text-[11px] text-muted-foreground">
                        {loginGreeting.isFirstLogin
                            ? 'Wishing you a strong start on FitForge!'
                            : 'Have a focused, productive session today.'}
                    </p>
                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => handleDismiss()}
                            className="liquid-glass-pill cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/35"
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDismiss(primaryCta.href)}
                            className="liquid-red-button inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold"
                        >
                            <span>
                                {loginGreeting.isFirstLogin
                                    ? "Let's Go — Enter Workspace"
                                    : primaryCta.label}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
