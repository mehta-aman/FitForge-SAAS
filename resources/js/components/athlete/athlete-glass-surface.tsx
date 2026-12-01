import React from 'react';
import { cn } from '@/lib/utils';

export interface AthleteGlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
    elevation?: 'flat' | 'raised' | 'floating';
    rounded?: 'sm' | 'md' | 'lg' | 'xl' | 'card' | 'nav' | 'full';
    interactive?: boolean;
    children?: React.ReactNode;
}

const roundedMap = {
    sm: 'rounded-[12px]',
    md: 'rounded-[16px]',
    lg: 'rounded-[20px]',
    xl: 'rounded-[24px]',
    card: 'rounded-[24px]',
    nav: 'rounded-[32px]',
    full: 'rounded-full',
};

const elevationMap = {
    flat: 'shadow-none',
    raised: 'shadow-[0_4px_20px_-4px_rgba(0,0,0,0.25)] dark:shadow-[0_4px_24px_-4px_rgba(0,0,0,0.6)]',
    floating: 'shadow-[0_8px_32px_-6px_rgba(0,0,0,0.35)] dark:shadow-[0_12px_40px_-8px_rgba(0,0,0,0.8)]',
};

export const AthleteGlassSurface = React.forwardRef<HTMLDivElement, AthleteGlassSurfaceProps>(
    (
        {
            elevation = 'raised',
            rounded = 'card',
            interactive = false,
            className,
            children,
            ...props
        },
        ref
    ) => {
        return (
            <div
                ref={ref}
                className={cn(
                    // Liquid Glass Translucency & Fallbacks
                    'backdrop-blur-xl bg-white/80 dark:bg-[#151515]/80',
                    'supports-[not(backdrop-filter:blur(1px))]:bg-white supports-[not(backdrop-filter:blur(1px))]:dark:bg-[#151515]',
                    // Subtle reflective borders
                    'border border-black/[0.08] dark:border-white/[0.08]',
                    // Ambient highlights
                    'relative overflow-hidden transition-all duration-200',
                    roundedMap[rounded],
                    elevationMap[elevation],
                    interactive &&
                        'hover:border-black/15 dark:hover:border-white/15 hover:shadow-lg active:scale-[0.99] cursor-pointer',
                    className
                )}
                {...props}
            >
                {/* Subtle top reflective edge highlight */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent"
                />
                {children}
            </div>
        );
    }
);

AthleteGlassSurface.displayName = 'AthleteGlassSurface';
