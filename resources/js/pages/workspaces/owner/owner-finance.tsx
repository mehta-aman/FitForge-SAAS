import React, { useState, useEffect, useCallback } from 'react';
import { usePage } from '@inertiajs/react';
import { PageHeader } from '@/components/ui/page-header';
import { SquircleButton } from '@/components/ui/squircle-button';
import { DollarSign, CreditCard, Download, Receipt, Shield, CheckCircle2 } from 'lucide-react';
import { FinanceTab } from '../finance/finance-tab';
import type { LiveDatabase } from '@/types/dashboard';

interface OwnerFinanceProps {
    liveDatabase: LiveDatabase;
    isCollectPaymentOpen: boolean;
    onCloseCollectPayment: () => void;
    onOpenCollectPayment: () => void;
    requestRefundData: { bookingId: number; memberName: string; maxAmount: number } | null;
    onCloseRequestRefund: () => void;
}

const validSubtabs = ['all', 'ledger', 'refunds'] as const;
type FinanceSubtab = (typeof validSubtabs)[number];

export function OwnerFinance({
    liveDatabase,
    isCollectPaymentOpen,
    onCloseCollectPayment,
    onOpenCollectPayment,
    requestRefundData,
    onCloseRequestRefund,
}: OwnerFinanceProps) {
    const { flash } = usePage().props as any;
    const refundQueue = liveDatabase?.refundRequests || [];
    const pendingRefundsCount = refundQueue.filter((r) => r.status === 'pending').length;

    const resolveInitialSubtab = useCallback((): FinanceSubtab => {
        if (typeof window === 'undefined') return 'all';
        const params = new URLSearchParams(window.location.search);
        const sub = params.get('subtab');
        if (sub && validSubtabs.includes(sub as FinanceSubtab)) {
            return sub as FinanceSubtab;
        }
        return 'all';
    }, []);

    const [activeSubtab, setActiveSubtab] = useState<FinanceSubtab>(resolveInitialSubtab);

    const handleSelectSubtab = (sub: FinanceSubtab) => {
        setActiveSubtab(sub);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('tab', 'finance');
            if (sub !== 'all') {
                url.searchParams.set('subtab', sub);
            } else {
                url.searchParams.delete('subtab');
            }

            if (window.location.search !== url.search) {
                window.history.pushState({ tab: 'finance', subtab: sub }, '', url.toString());
            }

            window.dispatchEvent(
                new CustomEvent('fitforge:nav', {
                    detail: { tab: 'finance', subtab: sub, role: 'owner' },
                })
            );
        }
    };

    useEffect(() => {
        const handlePopState = () => {
            setActiveSubtab(resolveInitialSubtab());
        };

        const handleCustomNav = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail && detail.tab === 'finance' && detail.subtab) {
                if (validSubtabs.includes(detail.subtab)) {
                    setActiveSubtab(detail.subtab);
                }
            }
        };

        window.addEventListener('popstate', handlePopState);
        window.addEventListener('hashchange', handlePopState);
        window.addEventListener('fitforge:nav', handleCustomNav);

        return () => {
            window.removeEventListener('popstate', handlePopState);
            window.removeEventListener('hashchange', handlePopState);
            window.removeEventListener('fitforge:nav', handleCustomNav);
        };
    }, [resolveInitialSubtab]);

    const subtabItems = [
        { id: 'all' as const, label: 'All Financials', icon: DollarSign },
        { id: 'ledger' as const, label: 'Itemized Ledger', icon: Receipt },
        {
            id: 'refunds' as const,
            label: 'Refund Authorizations',
            icon: Shield,
            count: pendingRefundsCount > 0 ? pendingRefundsCount : undefined,
        },
    ];

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="Financial Center & Option A Governance"
                subtitle="Gross cashflow ledger, front desk dues collections, and refund authorization queue"
                eyebrow="FINANCIAL GOVERNANCE"
                icon={DollarSign}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        OPTION A GOVERNANCE
                    </span>
                }
                actions={
                    <div className="flex items-center gap-2 flex-wrap">
                        <SquircleButton variant="primary" size="sm" icon={CreditCard} onClick={onOpenCollectPayment}>
                            Collect Dues
                        </SquircleButton>
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            icon={Download}
                            onClick={() => window.open('/api/finance/export', '_blank')}
                        >
                            Export CSV
                        </SquircleButton>
                    </div>
                }
            />

            {/* Flash Feedback Banner */}
            {flash?.success && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400 animate-in fade-in">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="font-medium">{flash.success}</span>
                </div>
            )}

            {/* Level 2 In-Page Contextual Navigation Sub-tabs */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-muted/30 p-1 text-xs">
                {subtabItems.map((item) => {
                    const Icon = item.icon;
                    const isCurrent = activeSubtab === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectSubtab(item.id)}
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all cursor-pointer ${
                                isCurrent
                                    ? 'bg-background text-foreground shadow-sm ring-1 ring-brand-red/30 font-semibold'
                                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                            }`}
                        >
                            <Icon className={`h-3.5 w-3.5 ${isCurrent ? 'text-brand-red' : 'text-muted-foreground'}`} />
                            <span>{item.label}</span>
                            {item.count !== undefined && (
                                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-brand-red text-white">
                                    {item.count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            <FinanceTab
                activeRole="owner"
                activeSubtab={activeSubtab}
                liveDatabase={liveDatabase}
                isCollectPaymentOpen={isCollectPaymentOpen}
                onCloseCollectPayment={onCloseCollectPayment}
                onOpenCollectPayment={onOpenCollectPayment}
                requestRefundData={requestRefundData}
                onCloseRequestRefund={onCloseRequestRefund}
            />
        </div>
    );
}
