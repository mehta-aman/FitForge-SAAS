import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AthletePillProps extends React.HTMLAttributes<HTMLSpanElement> {
    variant?: 'active' | 'pending' | 'expired' | 'red' | 'gold' | 'glass' | 'neutral';
    icon?: LucideIcon;
    dot?: boolean;
    children?: React.ReactNode;
}

const variantStyles: Record<NonNullable<AthletePillProps['variant']>, { container: string; dot: string }> = {
    active: {
        container: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
        dot: 'bg-emerald-500',
    },
    pending: {
        container: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
        dot: 'bg-amber-500',
    },
    expired: {
        container: 'bg-muted/60 text-muted-foreground border-border',
        dot: 'bg-muted-foreground',
    },
    red: {
        container: 'bg-brand-red/10 text-brand-red border-brand-red/25',
        dot: 'bg-brand-red',
    },
    gold: {
        container: 'bg-amber-500/15 text-amber-500 border-amber-500/30 font-semibold',
        dot: 'bg-amber-500',
    },
    glass: {
        container: 'backdrop-blur-md bg-white/10 dark:bg-white/5 text-foreground border-black/10 dark:border-white/10',
        dot: 'bg-foreground',
    },
    neutral: {
        container: 'bg-muted/80 text-foreground border-border',
        dot: 'bg-foreground',
    },
};

export const AthletePill = React.forwardRef<HTMLSpanElement, AthletePillProps>(
    (
        {
            variant = 'neutral',
            icon: Icon,
            dot = false,
            className,
            children,
            ...props
        },
        ref
    ) => {
        const { container, dot: dotColor } = variantStyles[variant];

        return (
            <span
                ref={ref}
                className={cn(
                    // Capsule geometry
                    'rounded-full border inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold tracking-tight uppercase select-none',
                    container,
                    className
                )}
                {...props}
            >
                {dot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotColor)} />}
                {Icon && <Icon className="h-3 w-3 shrink-0" />}
                {children}
            </span>
        );
    }
);

AthletePill.displayName = 'AthletePill';
