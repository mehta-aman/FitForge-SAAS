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
    accent?: 'red' | 'gold' | 'cyan' | 'tenant' | 'neutral' | 'rose' | 'emerald';
    className?: string;
}

export function KpiWidget({
    title,
    value,
    icon: Icon,
    trend,
    description,
    accent = 'red',
    className,
}: KpiWidgetProps) {
    const accentIconClasses = {
        red: 'bg-brand-red/10 text-brand-red border border-brand-red/20',
        gold: 'bg-brand-red/10 text-brand-red border border-brand-red/20',
        cyan: 'bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/20',
        tenant: 'bg-tenant-primary/10 text-tenant-primary border border-tenant-primary/20',
        rose: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20',
        emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
        neutral: 'bg-muted text-muted-foreground border border-border',
    };

    return (
        <GlassCard radius="md" className={cn('flex flex-col justify-between p-4 sm:p-5 min-h-[128px]', className)}>
            <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
                    {title}
                </span>
                <div className={cn('flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-[8px] shrink-0', accentIconClasses[accent])}>
                    <Icon className="h-5 w-5 sm:h-5.5 sm:w-5.5" aria-hidden="true" />
                </div>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2">
                <div className="text-2xl font-mono font-bold tracking-tight tabular-nums text-foreground">
                    {value}
                </div>
                {trend && (
                    <div
                        className={cn(
                            'flex items-center gap-1 rounded-[6px] px-1.5 py-0.5 text-[11px] font-mono font-medium tabular-nums shrink-0',
                            trend.isPositive
                                ? 'bg-status-active-bg text-status-active border border-status-active-border'
                                : 'bg-status-rejected-bg text-status-rejected border border-status-rejected-border'
                        )}
                    >
                        {trend.isPositive ? (
                            <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />
                        ) : (
                            <TrendingDown className="h-3 w-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>{trend.value}</span>
                    </div>
                )}
            </div>

            {description && (
                <p className="mt-1 text-xs text-muted-foreground truncate">
                    {description}
                </p>
            )}
        </GlassCard>
    );
}
