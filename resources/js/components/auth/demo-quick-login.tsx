import React, { useState } from 'react';
import {
    Building2,
    ChevronDown,
    ChevronUp,
    ClipboardList,
    Crown,
    Dumbbell,
    Globe,
    User,
    UserCheck,
} from 'lucide-react';

interface DemoQuickLoginProps {
    /** Optional handler to prefill credentials into the login form instead of immediate redirect. */
    onFillCredentials?: (email: string, password: string) => void;
    /** Currently entered email to highlight the matching demo persona. */
    activeEmail?: string;
}

const DEMO_ACCOUNTS = [
    {
        role: 'owner',
        label: 'Owner',
        email: 'owner@fitforge.com',
        quickHref: '/quick-login/owner',
        icon: Crown,
    },
    {
        role: 'manager',
        label: 'Manager',
        email: 'manager@fitforge.com',
        quickHref: '/quick-login/manager',
        icon: ClipboardList,
    },
    {
        role: 'trainer',
        label: 'Trainer',
        email: 'trainer@fitforge.com',
        quickHref: '/quick-login/trainer',
        icon: Dumbbell,
    },
    {
        role: 'staff',
        label: 'Floor Staff',
        email: 'staff@fitforge.com',
        quickHref: '/quick-login/staff',
        icon: UserCheck,
    },
    {
        role: 'member',
        label: 'Member',
        email: 'member@fitforge.com',
        quickHref: '/quick-login/member',
        icon: User,
    },
    {
        role: 'superadmin',
        label: 'Super Admin',
        email: 'superadmin@fitforge.com',
        quickHref: '/quick-login/superadmin',
        icon: Globe,
    },
] as const;

/**
 * TEMPORARY DEMO ACCESS PANEL
 * TODO(launch): Remove this component and its import from login.tsx before final production release.
 *
 * Kept intentionally separate from the primary Liquid Glass sign-in sheet so the
 * production login experience stays clean and hides internal multi-role routing.
 */
export function DemoQuickLogin({
    onFillCredentials,
    activeEmail,
}: DemoQuickLoginProps) {
    const [expanded, setExpanded] = useState(true);

    return (
        <div className="liquid-glass-subtle rounded-[20px] p-3.5">
            <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="flex w-full items-center justify-between text-left"
            >
                <span className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    <Building2 className="h-3.5 w-3.5 text-brand-red" />
                    Demo Access (Temporary)
                </span>
                <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span>1-click sign in</span>
                    {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                    )}
                </span>
            </button>

            {expanded && (
                <div className="mt-3 space-y-2.5">
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {DEMO_ACCOUNTS.map((account) => {
                            const Icon = account.icon;
                            const isSelected = activeEmail === account.email;

                            return (
                                <a
                                    key={account.role}
                                    href={account.quickHref}
                                    onClick={(e) => {
                                        // Hold Alt/Shift while clicking to populate form instead of instant login
                                        if (
                                            onFillCredentials &&
                                            (e.altKey || e.shiftKey)
                                        ) {
                                            e.preventDefault();
                                            onFillCredentials(
                                                account.email,
                                                'password',
                                            );
                                        }
                                    }}
                                    title={`Sign in as ${account.label} (${account.email})`}
                                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                                        isSelected
                                            ? 'border-brand-red/50 bg-brand-red/12 text-brand-red shadow-xs'
                                            : 'border-black/[0.07] bg-white/60 text-foreground hover:border-brand-red/35 hover:bg-white/90 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.09]'
                                    }`}
                                >
                                    <Icon className="h-3.5 w-3.5 shrink-0 text-brand-red" />
                                    <span className="truncate">
                                        {account.label}
                                    </span>
                                </a>
                            );
                        })}
                    </div>

                    {onFillCredentials && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2 text-[11px] text-muted-foreground dark:border-white/[0.07]">
                            <span>Fill form instead:</span>
                            <div className="flex flex-wrap items-center gap-1">
                                {DEMO_ACCOUNTS.slice(0, 5).map((account) => (
                                    <button
                                        key={`fill-${account.role}`}
                                        type="button"
                                        onClick={() =>
                                            onFillCredentials(
                                                account.email,
                                                'password',
                                            )
                                        }
                                        className="rounded-md px-1.5 py-0.5 font-medium transition-colors hover:bg-brand-red/10 hover:text-brand-red"
                                    >
                                        {account.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
