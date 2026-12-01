import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon, Loader2 } from 'lucide-react';

export interface SquircleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'red' | 'gold' | 'cyan' | 'tenant' | 'glass' | 'outline' | 'ghost' | 'destructive' | 'danger';
    size?: 'sm' | 'md' | 'lg' | 'icon';
    isLoading?: boolean;
    icon?: LucideIcon;
    children?: React.ReactNode;
}

export function SquircleButton({
    variant = 'primary',
    size = 'md',
    isLoading = false,
    icon: Icon,
    children,
    className,
    disabled,
    'aria-label': ariaLabel,
    ...props
}: SquircleButtonProps) {
    const variantClasses: Record<string, string> = {
        primary: 'bg-brand-red text-white font-semibold hover:bg-brand-red-hover active:scale-[0.98] shadow-xs border border-transparent',
        red: 'bg-brand-red text-white font-semibold hover:bg-brand-red-hover active:scale-[0.98] shadow-xs border border-transparent',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border font-medium',
        gold: 'bg-brand-red text-white font-semibold hover:bg-brand-red-hover active:scale-[0.98] shadow-xs border border-brand-red/30',
        cyan: 'bg-brand-cyan text-white dark:text-[#080808] font-medium hover:bg-brand-cyan-hover active:scale-[0.98] shadow-xs border border-brand-cyan/30',
        tenant: 'bg-tenant-primary text-white font-medium hover:bg-tenant-primary-hover active:scale-[0.98] shadow-xs border border-tenant-primary/30',
        glass: 'bg-card text-foreground hover:bg-muted/60 border border-border shadow-xs font-medium',
        outline: 'border border-border text-foreground hover:bg-muted/60 hover:border-border-strong font-medium',
        ghost: 'text-foreground hover:bg-muted/80 hover:text-foreground font-medium',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-xs font-medium',
        danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-xs font-medium',
    };

    const sizeClasses = {
        sm: 'h-8.5 px-3 text-xs rounded-[8px] gap-1.5 min-h-[36px]',
        md: 'h-9.5 px-3.5 text-xs sm:text-sm rounded-[8px] gap-2 min-h-[40px]',
        lg: 'h-11 px-4.5 text-sm rounded-[10px] gap-2.5 min-h-[44px]',
        icon: 'h-9.5 w-9.5 p-0 rounded-[8px] flex items-center justify-center min-h-[40px] min-w-[40px]',
    };

    // Accessibility guarantee for icon-only buttons
    const computedAriaLabel = ariaLabel || (size === 'icon' && typeof children === 'string' ? children : undefined);

    return (
        <button
            disabled={disabled || isLoading}
            aria-label={computedAriaLabel}
            className={cn(
                'inline-flex items-center justify-center font-medium transition-all duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
                variantClasses[variant] || variantClasses.primary,
                sizeClasses[size],
                className
            )}
            {...props}
        >
            {isLoading ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin shrink-0" aria-hidden="true" />
            ) : Icon ? (
                <Icon
                    className={cn(
                        'shrink-0',
                        size === 'sm' && 'h-4 w-4',
                        size === 'md' && 'h-4.5 w-4.5',
                        size === 'lg' && 'h-5 w-5',
                        size === 'icon' && 'h-4.5 w-4.5'
                    )}
                    aria-hidden="true"
                />
            ) : null}
            {children}
        </button>
    );
}
