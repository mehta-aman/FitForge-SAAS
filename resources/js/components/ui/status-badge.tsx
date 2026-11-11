import React from 'react';
import { cn } from '@/lib/utils';

export type StatusType =
    | 'active'
    | 'scheduled'
    | 'frozen'
    | 'expired'
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'paid'
    | 'unpaid'
    | 'partial'
    | 'refunded';

export interface StatusBadgeProps {
    status: StatusType;
    label?: string;
    size?: 'sm' | 'md';
    showDot?: boolean;
    className?: string;
}

export function StatusBadge({
    status,
    label,
    size = 'md',
    showDot = true,
    className,
}: StatusBadgeProps) {
    const statusConfig: Record<
        StatusType,
        { label: string; bg: string; text: string; dot: string; border: string }
    > = {
        active: {
            label: 'Active',
            bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
            text: 'text-emerald-700 dark:text-emerald-400',
            dot: 'bg-emerald-500',
            border: 'border-emerald-500/25',
        },
        scheduled: {
            label: 'Scheduled',
            bg: 'bg-sky-500/10 dark:bg-sky-500/15',
            text: 'text-sky-700 dark:text-sky-400',
            dot: 'bg-sky-500',
            border: 'border-sky-500/25',
        },
        frozen: {
            label: 'Frozen',
            bg: 'bg-cyan-500/10 dark:bg-cyan-500/15',
            text: 'text-cyan-700 dark:text-cyan-400',
            dot: 'bg-cyan-500',
            border: 'border-cyan-500/25',
        },
        expired: {
            label: 'Expired',
            bg: 'bg-zinc-500/10 dark:bg-zinc-500/15',
            text: 'text-zinc-700 dark:text-zinc-400',
            dot: 'bg-zinc-400',
            border: 'border-zinc-500/25',
        },
        pending: {
            label: 'Pending',
            bg: 'bg-amber-500/10 dark:bg-amber-500/15',
            text: 'text-amber-700 dark:text-amber-400',
            dot: 'bg-amber-500',
            border: 'border-amber-500/25',
        },
        approved: {
            label: 'Approved',
            bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
            text: 'text-emerald-700 dark:text-emerald-400',
            dot: 'bg-emerald-500',
            border: 'border-emerald-500/25',
        },
        rejected: {
            label: 'Rejected',
            bg: 'bg-rose-500/10 dark:bg-rose-500/15',
            text: 'text-rose-700 dark:text-rose-400',
            dot: 'bg-rose-500',
            border: 'border-rose-500/25',
        },
        paid: {
            label: 'Paid',
            bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
            text: 'text-emerald-700 dark:text-emerald-400',
            dot: 'bg-emerald-500',
            border: 'border-emerald-500/25',
        },
        unpaid: {
            label: 'Unpaid',
            bg: 'bg-rose-500/10 dark:bg-rose-500/15',
            text: 'text-rose-700 dark:text-rose-400',
            dot: 'bg-rose-500',
            border: 'border-rose-500/25',
        },
        partial: {
            label: 'Partial',
            bg: 'bg-amber-500/10 dark:bg-amber-500/15',
            text: 'text-amber-700 dark:text-amber-400',
            dot: 'bg-amber-500',
            border: 'border-amber-500/25',
        },
        refunded: {
            label: 'Refunded',
            bg: 'bg-purple-500/10 dark:bg-purple-500/15',
            text: 'text-purple-700 dark:text-purple-400',
            dot: 'bg-purple-500',
            border: 'border-purple-500/25',
        },
    };

    const config = statusConfig[status] || {
        label: status,
        bg: 'bg-muted',
        text: 'text-muted-foreground',
        dot: 'bg-muted-foreground',
        border: 'border-border',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 font-medium border rounded-full select-none',
                config.bg,
                config.text,
                config.border,
                size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
                className
            )}
        >
            {showDot && (
                <span
                    className={cn(
                        'rounded-full animate-pulse',
                        config.dot,
                        size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2'
                    )}
                />
            )}
            <span>{label || config.label}</span>
        </span>
    );
}
