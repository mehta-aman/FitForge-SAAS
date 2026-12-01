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
    | 'refunded'
    | 'suspended'
    | 'cancelled'
    | 'inactive'
    | 'verified';

export interface StatusBadgeProps {
    status: StatusType | string;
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
            bg: 'bg-status-active-bg',
            text: 'text-status-active',
            dot: 'bg-status-active',
            border: 'border-status-active-border',
        },
        scheduled: {
            label: 'Scheduled',
            bg: 'bg-status-scheduled-bg',
            text: 'text-status-scheduled',
            dot: 'bg-status-scheduled',
            border: 'border-status-scheduled-border',
        },
        frozen: {
            label: 'Frozen',
            bg: 'bg-status-frozen-bg',
            text: 'text-status-frozen',
            dot: 'bg-status-frozen',
            border: 'border-status-frozen-border',
        },
        expired: {
            label: 'Expired',
            bg: 'bg-status-expired-bg',
            text: 'text-status-expired',
            dot: 'bg-status-expired',
            border: 'border-status-expired-border',
        },
        pending: {
            label: 'Pending',
            bg: 'bg-status-pending-bg',
            text: 'text-status-pending',
            dot: 'bg-status-pending',
            border: 'border-status-pending-border',
        },
        approved: {
            label: 'Approved',
            bg: 'bg-status-approved-bg',
            text: 'text-status-approved',
            dot: 'bg-status-approved',
            border: 'border-status-approved-border',
        },
        rejected: {
            label: 'Rejected',
            bg: 'bg-status-rejected-bg',
            text: 'text-status-rejected',
            dot: 'bg-status-rejected',
            border: 'border-status-rejected-border',
        },
        paid: {
            label: 'Paid',
            bg: 'bg-status-paid-bg',
            text: 'text-status-paid',
            dot: 'bg-status-paid',
            border: 'border-status-paid-border',
        },
        unpaid: {
            label: 'Unpaid',
            bg: 'bg-status-unpaid-bg',
            text: 'text-status-unpaid',
            dot: 'bg-status-unpaid',
            border: 'border-status-unpaid-border',
        },
        partial: {
            label: 'Partial',
            bg: 'bg-status-partial-bg',
            text: 'text-status-partial',
            dot: 'bg-status-partial',
            border: 'border-status-partial-border',
        },
        refunded: {
            label: 'Refunded',
            bg: 'bg-status-refunded-bg',
            text: 'text-status-refunded',
            dot: 'bg-status-refunded',
            border: 'border-status-refunded-border',
        },
        suspended: {
            label: 'Suspended',
            bg: 'bg-rose-500/15',
            text: 'text-rose-400',
            dot: 'bg-rose-400',
            border: 'border-rose-500/30',
        },
        cancelled: {
            label: 'Cancelled',
            bg: 'bg-muted',
            text: 'text-muted-foreground',
            dot: 'bg-muted-foreground',
            border: 'border-border',
        },
        inactive: {
            label: 'Inactive',
            bg: 'bg-muted',
            text: 'text-muted-foreground',
            dot: 'bg-muted-foreground',
            border: 'border-border',
        },
        verified: {
            label: 'Verified',
            bg: 'bg-emerald-500/15',
            text: 'text-emerald-400',
            dot: 'bg-emerald-400',
            border: 'border-emerald-500/30',
        },
    };

    const config = (statusConfig as Record<string, { label: string; bg: string; text: string; dot: string; border: string }>)[status] || {
        label: status,
        bg: 'bg-muted',
        text: 'text-muted-foreground',
        dot: 'bg-muted-foreground',
        border: 'border-border',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 font-semibold border rounded-[6px] select-none transition-colors duration-150',
                config.bg,
                config.text,
                config.border,
                size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
                className
            )}
        >
            {showDot && (
                <span
                    aria-hidden="true"
                    className={cn(
                        'rounded-full shrink-0',
                        config.dot,
                        size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2'
                    )}
                />
            )}
            <span>{label || config.label}</span>
        </span>
    );
}
