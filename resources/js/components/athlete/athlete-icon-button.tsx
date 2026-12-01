import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AthleteIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    icon: LucideIcon;
    variant?: 'primary' | 'secondary' | 'glass' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    label: string; // Accessible label is required
    badge?: number | string | boolean;
}

const variantStyles: Record<NonNullable<AthleteIconButtonProps['variant']>, string> = {
    primary:
        'bg-brand-red text-white hover:bg-brand-red-hover active:bg-[#C9101B] shadow-[0_2px_12px_rgba(240,24,36,0.3)] border border-brand-red/40 focus-visible:ring-brand-red',
    secondary:
        'bg-background border border-border text-foreground hover:bg-muted/60 active:bg-muted focus-visible:ring-ring shadow-xs',
    glass:
        'backdrop-blur-md bg-white/10 dark:bg-white/5 border border-black/10 dark:border-white/10 text-foreground hover:bg-white/20 dark:hover:bg-white/10 active:bg-white/25 focus-visible:ring-ring',
    ghost:
        'bg-transparent text-foreground hover:bg-muted/50 active:bg-muted focus-visible:ring-ring',
};

const sizeStyles: Record<NonNullable<AthleteIconButtonProps['size']>, { container: string; icon: string }> = {
    sm: { container: 'h-9 w-9 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0', icon: 'h-4 w-4' },
    md: { container: 'h-11 w-11 min-h-[44px] min-w-[44px]', icon: 'h-5 w-5' },
    lg: { container: 'h-13 w-13 min-h-[52px] min-w-[52px]', icon: 'h-6 w-6' },
};

export const AthleteIconButton = React.forwardRef<HTMLButtonElement, AthleteIconButtonProps>(
    (
        {
            icon: Icon,
            variant = 'glass',
            size = 'md',
            label,
            badge,
            disabled,
            className,
            ...props
        },
        ref
    ) => {
        const { container, icon } = sizeStyles[size];

        return (
            <button
                ref={ref}
                type="button"
                aria-label={label}
                title={label}
                disabled={disabled}
                className={cn(
                    // Circular geometry
                    'rounded-full inline-flex items-center justify-center relative select-none outline-none shrink-0',
                    'transition-all duration-150 ease-out active:scale-95',
                    'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    'disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100',
                    container,
                    variantStyles[variant],
                    className
                )}
                {...props}
            >
                <Icon className={icon} />

                {/* Badge indicator */}
                {badge && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-brand-red text-[10px] font-bold text-white border-2 border-background">
                        {typeof badge === 'boolean' ? '' : badge}
                    </span>
                )}
            </button>
        );
    }
);

AthleteIconButton.displayName = 'AthleteIconButton';
