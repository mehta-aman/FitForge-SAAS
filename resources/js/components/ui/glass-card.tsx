import React from 'react';
import { cn } from '@/lib/utils';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    glow?: 'red' | 'gold' | 'cyan' | 'tenant' | 'none';
    radius?: 'sm' | 'md' | 'lg' | 'xl';
    interactive?: boolean;
}

export function GlassCard({
    children,
    className,
    glow = 'none',
    radius = 'lg',
    interactive = false,
    ...props
}: GlassCardProps) {
    const radiusClasses = {
        sm: 'rounded-[8px]',
        md: 'rounded-[10px]',
        lg: 'rounded-[12px]',
        xl: 'rounded-[14px]',
    };

    const glowClasses = {
        none: '',
        red: 'border-brand-red/40 shadow-[0_0_0_1px_rgba(240,24,36,0.18)]',
        gold: 'border-brand-red/40 shadow-[0_0_0_1px_rgba(240,24,36,0.18)]',
        cyan: 'border-brand-cyan/40 shadow-[0_0_0_1px_rgba(2,132,199,0.18)]',
        tenant: 'border-tenant-primary/40 shadow-[0_0_0_1px_var(--tenant-primary-muted)]',
    };

    return (
        <div
            className={cn(
                'glass-card relative overflow-hidden p-4 sm:p-6',
                radiusClasses[radius],
                glowClasses[glow],
                interactive && 'glass-card-interactive hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/50',
                className
            )}
            tabIndex={interactive ? 0 : undefined}
            {...props}
        >
            {/* Subtle top specular reflection line */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent" />
            {children}
        </div>
    );
}
