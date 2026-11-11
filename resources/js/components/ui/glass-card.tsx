import React from 'react';
import { cn } from '@/lib/utils';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    glow?: 'gold' | 'cyan' | 'none';
    radius?: 'sm' | 'md' | 'lg';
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
        sm: 'rounded-[12px]',
        md: 'rounded-[18px]',
        lg: 'rounded-[28px]',
    };

    const glowClasses = {
        none: '',
        gold: 'glow-gold border-amber-500/20 hover:border-amber-500/40',
        cyan: 'glow-cyan border-sky-500/20 hover:border-sky-500/40',
    };

    return (
        <div
            className={cn(
                'glass-card relative overflow-hidden p-6',
                radiusClasses[radius],
                glowClasses[glow],
                interactive && 'cursor-pointer active:scale-[0.99] transition-transform duration-200',
                className
            )}
            {...props}
        >
            {/* Subtle top specular reflection lightbar */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            {children}
        </div>
    );
}
