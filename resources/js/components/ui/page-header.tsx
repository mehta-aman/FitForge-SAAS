import React from 'react';
import { Link } from '@inertiajs/react';
import { LucideIcon, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PageHeaderProps {
    title: string;
    subtitle?: string;
    eyebrow?: string;
    icon?: LucideIcon;
    badge?: React.ReactNode;
    actions?: React.ReactNode;
    backHref?: string;
    backLabel?: string;
    className?: string;
}

export function PageHeader({
    title,
    subtitle,
    eyebrow,
    icon: Icon,
    badge,
    actions,
    backHref,
    backLabel = 'Back',
    className,
}: PageHeaderProps) {
    return (
        <header
            className={cn(
                'flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border',
                className
            )}
        >
            <div className="min-w-0 space-y-1">
                {backHref && (
                    <div className="flex items-center gap-1.5 mb-1">
                        <Link
                            href={backHref}
                            className="inline-flex items-center gap-1 text-xs font-medium text-brand-red hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red rounded-sm"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{backLabel}</span>
                        </Link>
                    </div>
                )}

                {eyebrow && (
                    <div className="text-[11px] font-bold uppercase tracking-wider text-brand-red flex items-center gap-1.5">
                        {eyebrow}
                    </div>
                )}

                <div className="flex items-center gap-3">
                    {Icon && (
                        <div
                            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-brand-red/10 border border-brand-red/20 text-brand-red shrink-0 shadow-xs"
                            aria-hidden="true"
                        >
                            <Icon className="h-5 w-5 sm:h-5.5 sm:w-5.5" />
                        </div>
                    )}

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-foreground truncate">
                                {title}
                            </h1>
                            {badge && <div className="shrink-0">{badge}</div>}
                        </div>

                        {subtitle && (
                            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 max-w-2xl">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {actions && (
                <div className="flex items-center flex-wrap gap-2 sm:shrink-0 pt-1 sm:pt-0">
                    {actions}
                </div>
            )}
        </header>
    );
}
