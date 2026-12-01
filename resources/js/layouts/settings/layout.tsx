import { Link, usePage } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { PageTransition } from '@/components/ui/animated';
import {
    User,
    ShieldCheck,
    Palette,
    CreditCard,
    Bell,
    ArrowLeft,
    Building2,
    Shield,
} from 'lucide-react';

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const { auth } = usePage().props as any;
    const user = auth?.user;

    const sidebarNavItems = [
        {
            title: 'Profile & Telemetry',
            href: '/settings/profile',
            icon: User,
        },
        {
            title: 'Security & Sessions',
            href: '/settings/security',
            icon: ShieldCheck,
        },
        {
            title: 'Appearance',
            href: '/settings/appearance',
            icon: Palette,
        },
        {
            title: 'SaaS Billing & Passes',
            href: '/settings/billing',
            icon: CreditCard,
        },
        {
            title: 'Notifications',
            href: '/settings/notifications',
            icon: Bell,
        },
    ];

    return (
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 antialiased selection:bg-amber-500 selection:text-slate-950">
            {/* Header with Back Link */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border/60">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-xl font-bold tracking-tight text-foreground font-mono">
                            Account & Facility Settings
                        </h1>
                        {user?.role && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 border border-amber-500/30 text-amber-400">
                                {user.role.replace('_', ' ')}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Manage your athlete credentials, multi-factor security keys, SaaS subscriptions, and operational preferences.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {user?.role === 'super_admin' && (
                        <Link
                            href="/super-admin/gyms"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-xs font-semibold text-purple-300 transition-colors"
                        >
                            <Shield className="w-3.5 h-3.5" /> Super Admin Ops
                        </Link>
                    )}
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-muted/60 hover:bg-muted border border-border text-xs font-semibold text-foreground transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" /> Console
                    </Link>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:space-x-12">
                <aside className="w-full max-w-xl lg:w-56 mb-6 lg:mb-0">
                    <nav className="flex flex-col space-y-1.5" aria-label="Settings Navigation">
                        {sidebarNavItems.map((item) => {
                            const active = isCurrentOrParentUrl(item.href);
                            const IconComponent = item.icon;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        'flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-medium transition-colors',
                                        active
                                            ? 'bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30 shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/40 border border-transparent'
                                    )}
                                >
                                    <IconComponent className={cn('h-4 w-4 shrink-0', active ? 'text-amber-400' : 'text-muted-foreground')} />
                                    <span>{item.title}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </aside>

                <Separator className="my-6 lg:hidden" />

                <div className="flex-1 md:max-w-3xl">
                    <PageTransition>
                        <section className="max-w-2xl space-y-10">
                            {children}
                        </section>
                    </PageTransition>
                </div>
            </div>
        </div>
    );
}
