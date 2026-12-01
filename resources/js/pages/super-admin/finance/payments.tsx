import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    CreditCard,
    Search,
    Plus,
    Filter,
    Receipt,
    CheckCircle2,
    Calendar,
    X,
} from 'lucide-react';

interface PaymentItem {
    id: number;
    payment_reference: string;
    gym_id: number;
    gym_name: string;
    amount: number;
    amount_formatted: string;
    payment_method: string;
    transaction_id: string;
    status: string;
    payment_date: string;
    recorded_by: string;
    notes?: string;
}

interface PaymentsProps {
    payments: {
        data: PaymentItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    gyms: { id: number; name: string; slug: string }[];
    filters: { search: string; status: string; method: string };
}

export default function Payments({ payments, gyms, filters }: PaymentsProps) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [methodFilter, setMethodFilter] = useState(filters.method || '');
    const [showRecordModal, setShowRecordModal] = useState(false);

    const recordForm = useForm({
        gym_id: gyms[0]?.id || 1,
        amount: 7999,
        payment_method: 'Bank Transfer',
        transaction_id: '',
        extend_months: 1,
        notes: '',
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/super-admin/finance/payments', { search: searchTerm, method: methodFilter }, { preserveState: true });
    };

    const submitPayment = (e: React.FormEvent) => {
        e.preventDefault();
        recordForm.post('/super-admin/finance/payments', {
            onSuccess: () => {
                setShowRecordModal(false);
                recordForm.reset();
            },
        });
    };

    return (
        <SuperAdminLayout title="SaaS Payments Ledger">
            <SuperAdminPageHeader
                title="FitForge SaaS Payments Ledger"
                subtitle="Master record of licensing subscription fees collected from gym facilities."
                icon={CreditCard}
                actions={
                    <SquircleButton variant="gold" size="sm" icon={Plus} onClick={() => setShowRecordModal(true)}>
                        Record B2B Payment
                    </SquircleButton>
                }
            />

            {/* Filter Bar */}
            <GlassCard className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 max-w-md">
                        <Search className="h-4.5 w-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search payment reference, facility, transaction ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9.5 pr-4 py-2.5 bg-muted/40 border border-border/60 rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                        />
                    </div>
                    <SquircleButton type="submit" variant="outline" size="sm">
                        Search
                    </SquircleButton>
                </form>

                <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end text-xs font-mono">
                    {['', 'Bank Transfer', 'UPI', 'Stripe', 'Razorpay', 'Cash'].map((m) => (
                        <button
                            key={m}
                            onClick={() => {
                                setMethodFilter(m);
                                router.get('/super-admin/finance/payments', { search: searchTerm, method: m }, { preserveState: true });
                            }}
                            className={`px-3 py-1.5 rounded-lg border transition-colors font-medium ${
                                methodFilter === m
                                    ? 'bg-brand-gold text-slate-950 border-brand-gold font-bold shadow-sm'
                                    : 'border-border/60 text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {m === '' ? 'ALL' : m}
                        </button>
                    ))}
                </div>
            </GlassCard>

            {/* Ledger Table */}
            <GlassCard className="p-0 overflow-hidden border border-border">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm text-foreground">
                        <thead className="bg-muted/50 border-b border-border/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-2.5">Reference No</th>
                                <th className="px-4 py-2.5">Facility</th>
                                <th className="px-4 py-2.5">Amount</th>
                                <th className="px-4 py-2.5">Method / Txn</th>
                                <th className="px-4 py-2.5">Date</th>
                                <th className="px-4 py-2.5">Recorded By</th>
                                <th className="px-4 py-2.5">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {payments.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                        No payments recorded in ledger.
                                    </td>
                                </tr>
                            ) : (
                                payments.data.map((p) => (
                                    <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold text-brand-gold text-xs sm:text-sm">
                                            {p.payment_reference}
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap font-medium text-foreground text-xs sm:text-sm">
                                            {p.gym_name}
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold text-emerald-500 text-xs sm:text-sm">
                                            {p.amount_formatted}
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap">
                                            <div className="font-medium text-foreground text-xs sm:text-sm">{p.payment_method}</div>
                                            <div className="text-[11px] text-muted-foreground font-mono truncate max-w-[150px]">
                                                {p.transaction_id}
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap font-mono text-muted-foreground text-xs">
                                            {p.payment_date}
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground text-xs">
                                            {p.recorded_by}
                                        </td>
                                        <td className="px-4 py-2.5 whitespace-nowrap">
                                            <StatusBadge status={p.status} />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {payments.last_page > 1 && (
                    <div className="p-4 border-t border-border/60 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                            Page {payments.current_page} of {payments.last_page}
                        </span>
                        <div className="flex items-center gap-1">
                            {payments.links.map((link, i) => (
                                <a
                                    key={i}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                                        link.active
                                            ? 'bg-brand-gold text-black border-brand-gold font-bold'
                                            : link.url
                                            ? 'border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/50'
                                            : 'border-transparent text-muted-foreground/40 pointer-events-none'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </GlassCard>

            {/* Record Payment Modal */}
            {showRecordModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <div className="bg-background border border-border rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <h3 className="font-bold text-base text-foreground">Record B2B SaaS Payment</h3>
                            <button onClick={() => setShowRecordModal(false)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={submitPayment} className="space-y-4 text-xs">
                            <div>
                                <label className="font-semibold block mb-1">Paying Gym Facility *</label>
                                <select
                                    value={recordForm.data.gym_id}
                                    onChange={(e) => recordForm.setData('gym_id', parseInt(e.target.value))}
                                    className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                >
                                    {gyms.map((g) => (
                                        <option key={g.id} value={g.id}>
                                            {g.name} ({g.slug}.fitforge.com)
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Amount Collected (₹) *</label>
                                    <input
                                        type="number"
                                        required
                                        min={1}
                                        value={recordForm.data.amount}
                                        onChange={(e) => recordForm.setData('amount', parseFloat(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Payment Method *</label>
                                    <select
                                        value={recordForm.data.payment_method}
                                        onChange={(e) => recordForm.setData('payment_method', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                    >
                                        <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                                        <option value="UPI">UPI / QR</option>
                                        <option value="Razorpay">Razorpay Gateway</option>
                                        <option value="Stripe">Stripe Connect</option>
                                        <option value="Cash">Cash Handover</option>
                                        <option value="Cheque">Bank Cheque</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Transaction / Reference ID</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. UTR-9988223344"
                                        value={recordForm.data.transaction_id}
                                        onChange={(e) => recordForm.setData('transaction_id', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Extend Contract Validity (Months)</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={36}
                                        value={recordForm.data.extend_months}
                                        onChange={(e) => recordForm.setData('extend_months', parseInt(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="font-semibold block mb-1">Audit Notes</label>
                                <textarea
                                    rows={2}
                                    placeholder="Quarterly subscription payment for Q1 2027"
                                    value={recordForm.data.notes}
                                    onChange={(e) => recordForm.setData('notes', e.target.value)}
                                    className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
                                <SquircleButton type="button" variant="outline" size="sm" onClick={() => setShowRecordModal(false)}>
                                    Cancel
                                </SquircleButton>
                                <SquircleButton type="submit" variant="gold" size="sm" disabled={recordForm.processing}>
                                    {recordForm.processing ? 'Recording...' : 'Record Payment'}
                                </SquircleButton>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </SuperAdminLayout>
    );
}
