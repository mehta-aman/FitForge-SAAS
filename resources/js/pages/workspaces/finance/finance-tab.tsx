import React, { useState } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable } from '@/components/ui/data-table';
import {
    CreditCard,
    Lock,
    Shield,
    ShieldCheck,
    DollarSign,
    Download,
    Receipt as ReceiptIcon,
    AlertCircle,
    Building2,
    Users,
} from 'lucide-react';
import type { LiveDatabase, DashboardRole, RefundRequest } from '@/types/dashboard';
import { CollectDuesSheet } from './collect-dues-sheet';
import { RefundActionSheet } from './refund-action-sheet';
import { AssignRefundSheet } from './assign-refund-sheet';
import { RequestRefundSheet } from './request-refund-sheet';

interface FinanceTabProps {
    activeRole: DashboardRole;
    activeSubtab?: string;
    liveDatabase: LiveDatabase;
    isCollectPaymentOpen: boolean;
    onCloseCollectPayment: () => void;
    onOpenCollectPayment: () => void;
    requestRefundData: { bookingId: number; memberName: string; maxAmount: number } | null;
    onCloseRequestRefund: () => void;
}

export function FinanceTab({
    activeRole,
    activeSubtab = 'all',
    liveDatabase,
    isCollectPaymentOpen,
    onCloseCollectPayment,
    onOpenCollectPayment,
    requestRefundData,
    onCloseRequestRefund,
}: FinanceTabProps) {
    const currency = liveDatabase?.currencySymbol || '₹';
    const payments = liveDatabase?.payments || [];
    const refundQueue = liveDatabase?.refundRequests || [];
    const tenantGyms = liveDatabase?.tenantGyms || [];

    const [selectedRefund, setSelectedRefund] = useState<RefundRequest | null>(null);
    const [assignRefund, setAssignRefund] = useState<RefundRequest | null>(null);

    return (
        <div className="space-y-8 animate-in fade-in duration-300">
            {/* 1. ATHLETE MEMBER RECEIPTS */}
            {activeRole === 'member' && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-brand-red" />
                                <span>My Invoices & Payment Receipts</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Itemized tax receipts for gym floor passes and coaching add-ons.</p>
                        </div>
                    </div>

                    <DataTable headers={['Receipt #', 'Plan', 'Amount Paid', 'Payment Method', 'Date Issued', 'Status', 'PDF Receipt']}>
                        {payments.map((inv) => (
                            <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3.5 font-mono text-xs font-bold text-brand-red">{inv.receiptNo}</td>
                                <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{inv.plan}</td>
                                <td className="px-5 py-3.5 font-mono text-xs font-bold text-foreground">{inv.amount}</td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">{inv.method}</td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">{inv.date}</td>
                                <td className="px-5 py-3.5"><StatusBadge status={inv.status} /></td>
                                <td className="px-5 py-3.5">
                                    <SquircleButton 
                                        variant="outline" 
                                        size="sm" 
                                        icon={Download}
                                        onClick={() => window.open(`/receipt/${inv.bookingId || 1}/pdf`, '_blank')}
                                    >
                                        Download PDF
                                    </SquircleButton>
                                </td>
                            </tr>
                        ))}
                    </DataTable>
                </div>
            )}

            {/* 2. MANAGER (OPTION A STRICT SHIELD) */}
            {activeRole === 'manager' && (
                <div className="space-y-6">
                    <GlassCard radius="lg" className="p-6 border-brand-red/30 bg-brand-red/10 space-y-2">
                        <div className="flex items-center gap-2 text-brand-red font-bold text-sm">
                            <Lock className="h-5 w-5" />
                            <span>OPTION A FINANCIAL SECURITY SHIELD ACTIVE</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Under FitForge Multi-Tenant Security Option A, gym floor managers and front desk staff are strictly barred from viewing gross gym revenue totals, cash collection ledgers, or arbitrary member transaction histories. You are authorized to review only the specific refund cases assigned to your front desk queue.
                        </p>
                    </GlassCard>

                    <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <Shield className="h-4 w-4 text-brand-red" />
                            <span>My Desk Assigned Refund Cases</span>
                        </h3>
                        <DataTable headers={['Case ID', 'Member', 'Plan', 'Refund Amount', 'Submitted By', 'Operational Reason', 'Status', 'Action']}>
                            {refundQueue.map((rf) => (
                                <tr key={rf.id} className="hover:bg-muted/30 transition-colors">
                                    <td className="px-5 py-3.5 font-mono text-xs font-bold">REF-{rf.id}</td>
                                    <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{rf.memberName}</td>
                                    <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.plan}</td>
                                    <td className="px-5 py-3.5 font-mono font-bold text-xs text-red-500">{rf.requestedAmount}</td>
                                    <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.requestedBy}</td>
                                    <td className="px-5 py-3.5 text-xs text-foreground max-w-xs truncate">{rf.reason}</td>
                                    <td className="px-5 py-3.5"><StatusBadge status={rf.status} /></td>
                                    <td className="px-5 py-3.5">
                                        {rf.status === 'pending' ? (
                                            <SquircleButton variant="primary" size="sm" onClick={() => setSelectedRefund(rf)}>
                                                Verify Case
                                            </SquircleButton>
                                        ) : (
                                            <span className="text-xs text-muted-foreground font-semibold">Processed</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </DataTable>
                    </div>
                </div>
            )}

            {/* 3. SUPER_ADMIN (PLATFORM SAAS SUBSCRIPTIONS) */}
            {activeRole === 'super_admin' && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-brand-red" />
                                <span>Multi-Tenant Platform SaaS Billing</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Monthly Recurring Revenue collected across all tenant gym subscriptions via Stripe Connect.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <KpiWidget title="Total Platform MRR" value={`${currency}8,40,000`} icon={CreditCard} accent="red" trend={{ value: '+18.4%', isPositive: true }} description="Subscription ARR: ₹1.008 Cr" />
                        <KpiWidget title="Active Paying Tenants" value="11 / 12" icon={Building2} accent="cyan" description="1 suspended tenant" />
                        <KpiWidget title="Payment Gateway Health" value="100%" icon={Shield} accent="neutral" description="Stripe Connect & Razorpay Webhooks" />
                    </div>

                    <DataTable headers={['Tenant Gym', 'Plan Tier', 'Monthly Fee', 'Billing Cycle', 'Status']}>
                        {tenantGyms.map((gym: any) => (
                            <tr key={gym.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3.5 font-medium text-foreground">{gym.name}</td>
                                <td className="px-5 py-3.5 text-xs">{gym.plan || 'Pro Athletic Club'}</td>
                                <td className="px-5 py-3.5 font-mono text-xs font-bold text-foreground">{gym.mrr || `${currency}18,000`} / mo</td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">Auto-Renews 1st of month</td>
                                <td className="px-5 py-3.5"><StatusBadge status={gym.status || 'active'} /></td>
                            </tr>
                        ))}
                    </DataTable>
                </div>
            )}

            {/* 4. OWNER (FULL FINANCIAL CONTROL) */}
            {activeRole === 'owner' && (
                <>
                    {/* Financial Metrics */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <KpiWidget title="Month-to-Date Collections" value={liveDatabase?.counts?.revenueMTD ?? `${currency}0.00`} icon={CreditCard} accent="emerald" trend={{ value: 'Live Cashflow', isPositive: true }} description="Gross verified collections" />
                        <KpiWidget title="Outstanding Member Dues" value={liveDatabase?.counts?.outstandingDues ?? `${currency}0.00`} icon={AlertCircle} accent="rose" trend={{ value: 'Receivables', isPositive: false }} description="Receivables pending collection" />
                        <KpiWidget title="Authorized Refunds" value={liveDatabase?.counts?.authorizedRefunds ?? `${currency}0.00`} icon={Shield} accent="cyan" description={`Owner approved cases (${refundQueue.filter(r => r.status === 'approved').length})`} />
                    </div>

                    {/* Financial Reconciliation Status */}
                    {liveDatabase?.reconciliation && (
                        <div className="p-4 rounded-[12px] bg-emerald-500/10 border border-emerald-500/25 text-foreground flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-[8px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 shrink-0">
                                    <ShieldCheck className="h-5 w-5" />
                                </div>
                                <div>
                                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                                        <span>Option A Financial Invariant Reconciled</span>
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        All active membership ledgers satisfy <code className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px]">paid_amount + balance_due = total_amount</code> with zero balance discrepancies.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Section 1: Itemized Payment Ledger */}
                    {(activeSubtab === 'all' || activeSubtab === 'ledger') && (
                        <div className="space-y-3">
                            <h3 className="text-sm font-semibold text-foreground">Itemized Transaction Ledger</h3>
                            <DataTable headers={['Receipt #', 'Member', 'Plan', 'Amount', 'Method', 'Date', 'Status', 'Official Receipt']}>
                                {payments.map((tx) => (
                                    <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-brand-red">{tx.receiptNo}</td>
                                        <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{tx.memberName}</td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{tx.plan}</td>
                                        <td className="px-5 py-3.5 font-mono font-bold text-xs text-foreground">{tx.amount}</td>
                                        <td className="px-5 py-3.5 text-xs">{tx.method}</td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{tx.date}</td>
                                        <td className="px-5 py-3.5"><StatusBadge status={tx.status} /></td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-1.5">
                                                <SquircleButton
                                                    variant="outline"
                                                    size="sm"
                                                    icon={ReceiptIcon}
                                                    onClick={() => window.open(`/receipt/${tx.bookingId || 1}`, '_blank')}
                                                >
                                                    View
                                                </SquircleButton>
                                                <a href={`/receipt/${tx.bookingId || 1}/pdf`} target="_blank" rel="noreferrer">
                                                    <SquircleButton
                                                        variant="ghost"
                                                        size="sm"
                                                        icon={Download}
                                                        title="Download Official PDF"
                                                    >
                                                        PDF
                                                    </SquircleButton>
                                                </a>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </DataTable>
                        </div>
                    )}

                    {/* Section 2: Option A Restricted Refund Review Queue */}
                    {(activeSubtab === 'all' || activeSubtab === 'refunds') && (
                        <div className="space-y-3">
                            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                <Shield className="h-4 w-4 text-brand-red" />
                                <span>Refund Review Queue (Manager Submissions)</span>
                            </h3>
                            <DataTable headers={['Case ID', 'Member', 'Plan', 'Refund Amount', 'Submitted By', 'Assigned Manager', 'Operational Reason', 'Status', 'Action']}>
                                {refundQueue.map((rf) => (
                                    <tr key={rf.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-5 py-3.5 font-mono text-xs font-bold">REF-{rf.id}</td>
                                        <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{rf.memberName}</td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.plan}</td>
                                        <td className="px-5 py-3.5 font-mono font-bold text-xs text-red-500">{rf.requestedAmount}</td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.requestedBy}</td>
                                        <td className="px-5 py-3.5 text-xs">
                                            <span className={`inline-block px-2 py-0.5 rounded-[4px] text-[10px] font-medium ${
                                                rf.assignedTo && rf.assignedTo !== 'Unassigned' 
                                                    ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20' 
                                                    : 'bg-muted text-muted-foreground'
                                            }`}>
                                                {rf.assignedTo || 'Unassigned'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-foreground max-w-xs truncate">{rf.reason}</td>
                                        <td className="px-5 py-3.5"><StatusBadge status={rf.status} /></td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-1.5">
                                                {rf.status === 'pending' ? (
                                                    <>
                                                        <SquircleButton variant="primary" size="sm" onClick={() => setSelectedRefund(rf)}>
                                                            Audit Case
                                                        </SquircleButton>
                                                        <SquircleButton variant="outline" size="sm" onClick={() => setAssignRefund(rf)}>
                                                            Assign
                                                        </SquircleButton>
                                                    </>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground font-semibold">Processed</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </DataTable>
                        </div>
                    )}
                </>
            )}

            {/* Modals */}
            <CollectDuesSheet
                isOpen={isCollectPaymentOpen}
                onClose={onCloseCollectPayment}
                members={liveDatabase?.members || []}
                currencySymbol={currency}
            />

            <RefundActionSheet
                refund={selectedRefund}
                onClose={() => setSelectedRefund(null)}
            />

            <AssignRefundSheet
                refund={assignRefund}
                onClose={() => setAssignRefund(null)}
                managers={liveDatabase?.managers || []}
            />

            <RequestRefundSheet
                data={requestRefundData}
                onClose={onCloseRequestRefund}
                currencySymbol={currency}
            />
        </div>
    );
}
