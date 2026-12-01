import React from 'react';
import { cn } from '@/lib/utils';
import { AthleteGlassSurface } from './athlete-glass-surface';

export interface AthleteCardProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: 'glass' | 'solid' | 'highlight';
    padding?: 'none' | 'sm' | 'md' | 'lg';
    interactive?: boolean;
    header?: React.ReactNode;
    footer?: React.ReactNode;
    children?: React.ReactNode;
}

const paddingMap = {
    none: 'p-0',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
};

export const AthleteCard = React.forwardRef<HTMLDivElement, AthleteCardProps>(
    (
        {
            variant = 'glass',
            padding = 'md',
            interactive = false,
            header,
            footer,
            className,
            children,
            ...props
        },
        ref
    ) => {
        if (variant === 'glass') {
            return (
                <AthleteGlassSurface
                    ref={ref}
                    rounded="card"
                    elevation="raised"
                    interactive={interactive}
                    className={cn(
                        'text-foreground',
                        interactive && 'transition-transform duration-200',
                        className
                    )}
                    {...props}
                >
                    {header && <div className="border-b border-border/50 px-5 py-4">{header}</div>}
                    <div className={paddingMap[padding]}>{children}</div>
                    {footer && <div className="border-t border-border/50 px-5 py-3.5 bg-muted/20">{footer}</div>}
                </AthleteGlassSurface>
            );
        }

        return (
            <div
                ref={ref}
                className={cn(
                    'rounded-[24px] border text-foreground transition-all duration-200 relative overflow-hidden',
                    variant === 'solid'
                        ? 'bg-card border-border shadow-card'
                        : 'bg-card border-brand-red/30 shadow-[0_0_24px_-4px_rgba(240,24,36,0.15)]',
                    interactive &&
                        'hover:border-border-strong hover:shadow-card-hover active:scale-[0.99] cursor-pointer',
                    className
                )}
                {...props}
            >
                {/* Highlight line for variant === 'highlight' */}
                {variant === 'highlight' && (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-red via-brand-red-hover to-transparent"
                    />
                )}
                {header && <div className="border-b border-border/50 px-5 py-4">{header}</div>}
                <div className={paddingMap[padding]}>{children}</div>
                {footer && <div className="border-t border-border/50 px-5 py-3.5 bg-muted/20">{footer}</div>}
            </div>
        );
    }
);

AthleteCard.displayName = 'AthleteCard';
