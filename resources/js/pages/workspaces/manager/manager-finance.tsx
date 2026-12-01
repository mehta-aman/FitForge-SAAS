import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Shield } from 'lucide-react';
import { FinanceTab } from '../finance/finance-tab';
import type { LiveDatabase } from '@/types/dashboard';

interface ManagerFinanceProps {
    liveDatabase: LiveDatabase;
    isCollectPaymentOpen: boolean;
    onCloseCollectPayment: () => void;
    onOpenCollectPayment: () => void;
    requestRefundData: { bookingId: number; memberName: string; maxAmount: number } | null;
    onCloseRequestRefund: () => void;
}

export function ManagerFinance({
    liveDatabase,
    isCollectPaymentOpen,
    onCloseCollectPayment,
    onOpenCollectPayment,
    requestRefundData,
    onCloseRequestRefund,
}: ManagerFinanceProps) {
    const refundQueue = liveDatabase?.refundRequests || [];
    const pendingCases = refundQueue.filter((r) => r.status === 'pending').length;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Assigned Refund Claims & Verification"
                subtitle="Manager refund verification queue and front-desk fee adjustments (Option A Shield Active)"
                eyebrow="OPTION A RESTRICTED"
                icon={Shield}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        {pendingCases} PENDING CASES
                    </span>
                }
            />

            <FinanceTab
                activeRole="manager"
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
