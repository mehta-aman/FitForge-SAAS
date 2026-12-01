import React from 'react';
import { cn } from '@/lib/utils';
import { AthletePill } from './athlete-pill';
import { Building2 } from 'lucide-react';

export interface AthletePageHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    title: string;
    subtitle?: string;
    gymName?: string;
    passStatus?: string;
    badge?: React.ReactNode;
    actions?: React.ReactNode;
}

export const AthletePageHeader = React.forwardRef<HTMLDivElement, AthletePageHeaderProps>(
    (
        {
            title,
            subtitle,
            gymName,
            passStatus,
            badge,
            actions,
            className,
            ...props
        },
        ref
    ) => {
        return (
            <div
                ref={ref}
                className={cn(
                    'flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/40 select-none',
                    className
                )}
                {...props}
            >
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                            {title}
                        </h1>

                        {badge && <div>{badge}</div>}

                        {gymName && (
                            <AthletePill variant="glass" icon={Building2}>
                                {gymName}
                            </AthletePill>
                        )}

                        {passStatus && (
                            <AthletePill
                                variant={
                                    passStatus.toLowerCase() === 'active'
                                        ? 'active'
                                        : passStatus.toLowerCase() === 'pending'
                                        ? 'pending'
                                        : 'expired'
                                }
                                dot
                            >
                                {passStatus} Pass
                            </AthletePill>
                        )}
                    </div>

                    {subtitle && (
                        <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
                            {subtitle}
                        </p>
                    )}
                </div>

                {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
            </div>
        );
    }
);

AthletePageHeader.displayName = 'AthletePageHeader';
