import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';
import { SquircleButton } from '@/components/ui/squircle-button';
import { GlassCard } from '@/components/ui/glass-card';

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
                'flex flex-col items-center justify-center py-12 px-6 text-center border-dashed border-border/80',
                className
            )}
        >
            <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-muted/60 text-muted-foreground border border-border/60 mb-4 shadow-inner">
                <Icon className="h-7 w-7 stroke-[1.5]" />
            </div>

            <h3 className="text-base font-semibold text-foreground tracking-tight">
                {title}
            </h3>

            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
                {description}
            </p>

            {action && (
                <div className="mt-5">
                    <SquircleButton
                        variant="gold"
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
