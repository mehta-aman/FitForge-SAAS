import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';
import { SquircleButton } from '@/components/ui/squircle-button';
import { GlassCard } from '@/components/ui/glass-card';
import { BrandLogo } from '@/components/brand-logo';

export interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: {
        label: string;
        onClick: () => void;
        icon?: LucideIcon;
    };
    className?: string;
}

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <GlassCard
            radius="lg"
            className={cn(
                'relative overflow-hidden flex flex-col items-center justify-center py-8 sm:py-12 px-4 sm:px-6 text-center border-dashed border-border/80',
                className
            )}
        >
            {/* Subtle Brand Watermark */}
            <BrandLogo
                variant="symbol"
                className="absolute -bottom-6 -right-6 h-28 w-auto opacity-[0.03] pointer-events-none select-none"
                aria-hidden="true"
            />
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center squircle-lg bg-muted/60 text-muted-foreground border border-border/60 mb-3 sm:mb-4 shadow-inner">
                <Icon className="h-6 w-6 sm:h-7 sm:w-7 stroke-[1.5]" aria-hidden="true" />
            </div>

            <h3 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                {title}
            </h3>

            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
                {description}
            </p>

            {action && (
                <div className="mt-4 sm:mt-5">
                    <SquircleButton
                        variant="primary"
                        size="md"
                        icon={action.icon}
                        onClick={action.onClick}
                    >
                        {action.label}
                    </SquircleButton>
                </div>
            )}
        </GlassCard>
    );
}
