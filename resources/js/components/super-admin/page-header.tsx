import React from 'react';
import { Link } from '@inertiajs/react';
import { LucideIcon, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SuperAdminPageHeaderProps {
    title: string;
    subtitle?: string;
    icon?: LucideIcon;
    badge?: React.ReactNode;
    actions?: React.ReactNode;
    backHref?: string;
    backLabel?: string;
    className?: string;
}

export function SuperAdminPageHeader({
    title,
    subtitle,
    icon: Icon,
    badge,
    actions,
    backHref,
    backLabel,
    className,
}: SuperAdminPageHeaderProps) {
    return (
        <div className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-2 border-b border-border/40', className)}>
            <div className="min-w-0">
                {backHref && (
                    <div className="flex items-center gap-1.5 mb-1.5">
                        <Link
                            href={backHref}
                            className="inline-flex items-center gap-1 text-xs font-medium text-brand-gold hover:underline transition-colors"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>{backLabel || 'Back'}</span>
                        </Link>
                    </div>
                )}

                <div className="flex items-center gap-3">
                    {Icon && (
                        <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-gradient-to-br from-brand-gold to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-md shadow-brand-gold/20 flex-shrink-0">
                            <Icon className="h-5.5 w-5.5 sm:h-6 sm:w-6" />
                        </div>
                    )}
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
                                {title}
                            </h1>
                            {badge && <div className="flex-shrink-0">{badge}</div>}
                        </div>
                        {subtitle && (
                            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {actions && (
                <div className="flex flex-wrap items-center gap-2 flex-shrink-0 sm:self-center">
                    {actions}
                </div>
            )}
        </div>
    );
}
