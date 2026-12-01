import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AthleteButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'glass' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    icon?: LucideIcon;
    iconPosition?: 'left' | 'right';
    fullWidth?: boolean;
    loading?: boolean;
    children?: React.ReactNode;
}

const variantStyles: Record<NonNullable<AthleteButtonProps['variant']>, string> = {
    primary:
        'bg-brand-red text-white hover:bg-brand-red-hover active:bg-[#C9101B] shadow-[0_2px_12px_rgba(240,24,36,0.3)] border border-brand-red/40 focus-visible:ring-brand-red',
    secondary:
        'bg-background border border-border text-foreground hover:bg-muted/60 active:bg-muted focus-visible:ring-ring shadow-xs',
    glass:
        'backdrop-blur-md bg-white/10 dark:bg-white/5 border border-black/10 dark:border-white/10 text-foreground hover:bg-white/20 dark:hover:bg-white/10 active:bg-white/25 focus-visible:ring-ring',
    ghost:
        'bg-transparent text-foreground hover:bg-muted/50 active:bg-muted focus-visible:ring-ring',
    danger:
        'bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/20 active:bg-red-500/25 focus-visible:ring-red-500',
};

const sizeStyles: Record<NonNullable<AthleteButtonProps['size']>, string> = {
    sm: 'h-9 px-3.5 text-xs min-h-[44px] sm:min-h-0 gap-1.5 font-medium',
    md: 'h-11 px-5 text-xs font-semibold min-h-[44px] gap-2',
    lg: 'h-13 px-7 text-sm font-bold min-h-[48px] gap-2.5',
};

export const AthleteButton = React.forwardRef<HTMLButtonElement, AthleteButtonProps>(
    (
        {
            variant = 'primary',
            size = 'md',
            icon: Icon,
            iconPosition = 'left',
            fullWidth = false,
            loading = false,
            disabled,
            className,
            children,
            ...props
        },
        ref
    ) => {
        const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';

        return (
            <button
                ref={ref}
                disabled={disabled || loading}
                className={cn(
                    // Capsule geometry (999px)
                    'rounded-full inline-flex items-center justify-center select-none font-sans outline-none',
                    'transition-all duration-150 ease-out active:scale-[0.98]',
                    'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    'disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100',
                    variantStyles[variant],
                    sizeStyles[size],
                    fullWidth ? 'w-full' : '',
                    className
                )}
                {...props}
            >
                {loading ? (
                    <svg
                        className={cn('animate-spin', iconSize)}
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                    >
                        <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                        />
                        <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                    </svg>
                ) : (
                    Icon && iconPosition === 'left' && <Icon className={iconSize} />
                )}
                {children && <span>{children}</span>}
                {!loading && Icon && iconPosition === 'right' && <Icon className={iconSize} />}
            </button>
        );
    }
);

AthleteButton.displayName = 'AthleteButton';
