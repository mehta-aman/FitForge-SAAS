import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AthleteSectionHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    title: string;
    subtitle?: string;
    icon?: LucideIcon;
    iconColor?: string;
    action?: React.ReactNode;
}

export const AthleteSectionHeader = React.forwardRef<HTMLDivElement, AthleteSectionHeaderProps>(
    (
        {
            title,
            subtitle,
            icon: Icon,
            iconColor = 'text-brand-red',
            action,
            className,
            ...props
        },
        ref
    ) => {
        return (
            <div
                ref={ref}
                className={cn('flex items-center justify-between gap-4 mb-4 select-none', className)}
                {...props}
            >
                <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                        {Icon && <Icon className={cn('h-4 w-4 shrink-0', iconColor)} />}
                        <h3 className="text-base font-bold text-foreground tracking-tight">{title}</h3>
                    </div>
                    {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
                </div>
                {action && <div className="shrink-0">{action}</div>}
            </div>
        );
    }
);

AthleteSectionHeader.displayName = 'AthleteSectionHeader';
