import React from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';
import {
    CreditCard,
    Download,
    Receipt as ReceiptIcon,
    ShieldCheck,
    Calendar,
    DollarSign,
} from 'lucide-react';
import type { LiveDatabase } from '@/types/dashboard';

interface MemberFinanceProps {
    liveDatabase: LiveDatabase;
}

export function MemberFinance({ liveDatabase }: MemberFinanceProps) {
    const currency = liveDatabase?.currencySymbol || '₹';
    const payments = liveDatabase?.payments || [];
    const pass = liveDatabase?.memberPass;

    const totalPaid = payments.reduce((acc: number, p: any) => acc + (p.rawAmount || 0), 0);
    const balanceDue = pass?.balanceDue ?? 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="My Invoices & Payment Receipts"
                subtitle="Official tax receipts and payment ledger for your gym memberships and coaching add-ons"
                eyebrow="PERSONAL LEDGER"
                icon={CreditCard}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                        OFFICIAL RECEIPTS
                    </span>
                }
            />

            {/* Financial Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <KpiWidget
                    title="Total Paid to Date"
                    value={`${currency}${totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    icon={ShieldCheck}
                    accent="red"
                    description="Verified transactions on record"
                />
                <KpiWidget
                    title="Outstanding Dues"
                    value={`${currency}${Number(balanceDue).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    icon={DollarSign}
                    accent={balanceDue > 0 ? 'red' : 'neutral'}
                    description={balanceDue > 0 ? 'Pending counter clearance' : 'All balances settled'}
                />
                <KpiWidget
                    title="Active Membership Pass"
                    value={pass?.planName || 'Floor Pass'}
                    icon={Calendar}
                    accent="cyan"
                    description={`Expires: ${pass?.expiryDate || 'N/A'}`}
                />
            </div>

            {/* Itemized Transactions Table */}
            <div className="space-y-4">
                <DataTable headers={['Receipt #', 'Plan', 'Amount Paid', 'Payment Method', 'Date Issued', 'Status', 'PDF Receipt']}>
                    {payments.length === 0 ? (
                        <tr>
                            <td colSpan={7} className="px-5 py-8 text-center text-xs text-muted-foreground">
                                No payment transaction records found for your account.
                            </td>
                        </tr>
                    ) : (
                        payments.map((inv: any) => {
                            const targetBookingId = inv.bookingId || pass?.id || inv.id;
                            return (
                                <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-brand-gold">{inv.receiptNo}</td>
                                    <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{inv.plan}</td>
                                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-foreground">{inv.amount}</td>
                                    <td className="px-5 py-3.5 text-xs text-muted-foreground">{inv.method}</td>
                                    <td className="px-5 py-3.5 text-xs text-muted-foreground">{inv.date}</td>
                                    <td className="px-5 py-3.5">
                                        <StatusBadge status={inv.status || 'approved'} />
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <a
                                            href={`/receipt/${targetBookingId}/pdf${inv.id ? `?pay=${inv.id}` : ''}`}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <SquircleButton
                                                variant="outline"
                                                size="sm"
                                                icon={Download}
                                                className="text-[11px] px-2.5 py-1"
                                            >
                                                Download PDF
                                            </SquircleButton>
                                        </a>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </DataTable>
            </div>
        </div>
    );
}
