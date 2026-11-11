import React from 'react';
import { cn } from '@/lib/utils';
import { GlassCard } from '@/components/ui/glass-card';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

export interface KpiWidgetProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: {
        value: string;
        isPositive: boolean;
        label?: string;
    };
    description?: string;
    accent?: 'gold' | 'cyan' | 'neutral' | 'rose' | 'emerald';
    className?: string;
}

export function KpiWidget({
    title,
    value,
    icon: Icon,
    trend,
    description,
    accent = 'gold',
    className,
}: KpiWidgetProps) {
    const accentIconClasses = {
        gold: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
        cyan: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20',
        rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20',
        emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
        neutral: 'bg-muted text-foreground border border-border',
    };

    return (
        <GlassCard radius="md" className={cn('flex flex-col justify-between', className)}>
            <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {title}
                </span>
                <div className={cn('flex h-10 w-10 items-center justify-center rounded-[12px]', accentIconClasses[accent])}>
                    <Icon className="h-5 w-5" />
                </div>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
                <div className="text-3xl font-bold tracking-tight text-foreground font-mono">
                    {value}
                </div>
                {trend && (
                    <div
                        className={cn(
                            'flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                            trend.isPositive
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        )}
                    >
                        {trend.isPositive ? (
                            <TrendingUp className="h-3 w-3" />
                        ) : (
                            <TrendingDown className="h-3 w-3" />
                        )}
                        <span>{trend.value}</span>
                    </div>
                )}
            </div>

            {description && (
                <p className="mt-2 text-xs text-muted-foreground">
                    {description}
                </p>
            )}
        </GlassCard>
    );
}
