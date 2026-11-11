import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon, Loader2 } from 'lucide-react';

export interface SquircleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'gold' | 'cyan' | 'glass' | 'outline' | 'ghost' | 'danger';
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
    ...props
}: SquircleButtonProps) {
    const variantClasses = {
        primary: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm border border-transparent',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border',
        gold: 'bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 active:bg-amber-600 shadow-sm border border-amber-400/30',
        cyan: 'bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 active:bg-sky-600 shadow-sm border border-sky-400/30',
        glass: 'bg-background/60 backdrop-blur-md text-foreground hover:bg-background/80 border border-border/80 shadow-sm',
        outline: 'border border-border text-foreground hover:bg-accent hover:text-accent-foreground',
        ghost: 'text-foreground hover:bg-accent hover:text-accent-foreground',
        danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm',
    };

    const sizeClasses = {
        sm: 'h-8 px-3 text-xs rounded-[10px] gap-1.5',
        md: 'h-10 px-4 text-sm rounded-[14px] gap-2',
        lg: 'h-12 px-6 text-base rounded-[16px] gap-2.5',
        icon: 'h-10 w-10 p-0 rounded-[12px] flex items-center justify-center',
    };

    return (
        <button
            disabled={disabled || isLoading}
            className={cn(
                'inline-flex items-center justify-center font-medium transition-all duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2',
                'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 select-none',
                variantClasses[variant],
                sizeClasses[size],
                className
            )}
            {...props}
        >
            {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
            ) : Icon ? (
                <Icon className={cn('h-4 w-4 shrink-0', size === 'sm' && 'h-3.5 w-3.5', size === 'lg' && 'h-5 w-5')} />
            ) : null}
            {children}
        </button>
    );
}
