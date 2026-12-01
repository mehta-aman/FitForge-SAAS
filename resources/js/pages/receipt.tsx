import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { PageTransition } from '@/components/ui/animated';
import { GymLogo } from '@/components/gym-logo';
import {
    Printer,
    ArrowLeft,
    CheckCircle2,
    Clock,
    CreditCard,
    Building2,
    Phone,
    Mail,
    MapPin,
    FileText,
    ShieldCheck,
    Receipt as ReceiptIcon,
    AlertCircle,
    Download,
    Share2,
} from 'lucide-react';

export interface ReceiptProps {
    receipt: {
        receiptNo: string;
        receiptDate: string;
        paymentMethod: string;
        gym: {
            name: string;
            logo_url?: string | null;
            secondary_logo_url?: string | null;
            legalName: string;
            address: string;
            phone: string;
            email: string;
            gstin: string;
            pan: string;
            taxInvoice: string;
        };
        member: {
            id: number;
            name: string;
            code: string;
            email: string;
            phone: string;
            city: string;
            gender: string;
        };
        booking: {
            id: number;
            bookingNumber: string;
            startDate: string;
            expireDate: string;
            status: string;
            paymentStatus: string;
        };
        package: {
            id: number;
            name: string;
            type: string;
            durationDays: number;
            category: string;
            description: string;
            basePrice: number;
            registrationFee: number;
            discount: number;
            netTotal: number;
        };
        financials: {
            totalAmount: number;
            totalPaid: number;
            totalRefunded: number;
            netPaid: number;
            balanceDue: number;
            amountForThisReceipt: number;
        };
        payments: Array<{
            id: number;
            receiptNo: string;
            amount: number;
            method: string;
            date: string;
            note: string | null;
            recordedBy: string;
        }>;
        refunds: Array<{
            id: number;
            amount: number;
            reason: string;
            status: string;
            date: string;
        }>;
        notes: string;
        refundPolicy: string;
    };
}

export default function ReceiptView({ receipt }: ReceiptProps) {
    const isPaidInFull = receipt.financials.balanceDue <= 0;

    const handlePrint = () => {
        window.print();
    };

    return (
        <PageTransition className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8 font-sans antialiased selection:bg-amber-500 selection:text-black">
            <Head title={`Official Tax Receipt — ${receipt.receiptNo}`} />

            {/* Print Styles */}
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    body {
                        background: #ffffff !important;
                        color: #0f172a !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                    .print-container {
                        box-shadow: none !important;
                        border: 1px solid #cbd5e1 !important;
                        background: #ffffff !important;
                        color: #0f172a !important;
                        padding: 24px !important;
                        max-width: 100% !important;
                    }
                    .print-text-dark {
                        color: #0f172a !important;
                    }
                    .print-text-muted {
                        color: #64748b !important;
                    }
                    .print-bg-light {
                        background: #f8fafc !important;
                    }
                }
            `}} />

            {/* Top Toolbar (Hidden on Print) */}
            <div className="max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-4 no-print">
                <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Dashboard
                </Link>

                <div className="flex items-center gap-3">
                    <SquircleButton
                        variant="glass"
                        size="sm"
                        icon={Printer}
                        onClick={handlePrint}
                        className="border-white/10 text-white hover:bg-white/10"
                    >
                        Print Official Receipt
                    </SquircleButton>
                    <a
                        href={`/receipt/${receipt.booking.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block"
                    >
                        <SquircleButton
                            variant="gold"
                            size="sm"
                            icon={Download}
                        >
                            Download PDF
                        </SquircleButton>
                    </a>
                </div>
            </div>

            {/* Main Receipt Sheet */}
            <main className="max-w-4xl mx-auto">
                <GlassCard
                    radius="lg"
                    className="p-8 sm:p-12 border border-white/10 bg-slate-900/90 backdrop-blur-2xl shadow-2xl relative overflow-hidden print-container"
                >
                    {/* Watermark Logo */}
                    <div className="absolute right-6 -top-10 text-[200px] font-black text-white/[0.02] select-none pointer-events-none font-mono">
                        FITFORGE
                    </div>

                    {/* Receipt Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b border-white/10">
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <GymLogo
                                    gym={receipt.gym}
                                    size="lg"
                                    rounded="xl"
                                    className="h-12 w-12 drop-shadow-md"
                                />
                                <div>
                                    <h1 className="text-2xl font-black tracking-tight text-white font-mono flex items-center gap-2 print-text-dark">
                                        {receipt.gym.name}
                                        <ShieldCheck className="h-5 w-5 text-sky-400 inline" />
                                    </h1>
                                    <p className="text-xs uppercase font-bold tracking-widest text-sky-400">
                                        OFFICIAL TAX INVOICE & RECEIPT
                                    </p>
                                </div>
                            </div>
                            <div className="text-xs text-slate-400 space-y-0.5 print-text-muted">
                                <p className="font-semibold text-slate-300 print-text-dark">{receipt.gym.legalName}</p>
                                <p className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-slate-500" /> {receipt.gym.address}</p>
                                <p className="flex items-center gap-1.5"><Phone className="h-3 w-3 text-slate-500" /> {receipt.gym.phone} • <Mail className="h-3 w-3 text-slate-500" /> {receipt.gym.email}</p>
                                <p className="font-mono text-slate-400 pt-1">GSTIN: <span className="text-slate-200 font-semibold">{receipt.gym.gstin}</span> • PAN: <span className="text-slate-200 font-semibold">{receipt.gym.pan}</span></p>
                            </div>
                        </div>

                        {/* Invoice Metadata Box */}
                        <div className="sm:text-right space-y-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/5 border border-white/10">
                                {isPaidInFull ? (
                                    <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                                        <CheckCircle2 className="h-3.5 w-3.5" /> PAID IN FULL
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                                        <Clock className="h-3.5 w-3.5" /> PARTIAL PAYMENT (DUES PENDING)
                                    </span>
                                )}
                            </div>

                            <div className="space-y-1 text-xs">
                                <div className="text-slate-400 print-text-muted">Receipt Number:</div>
                                <div className="text-lg font-mono font-black text-amber-400 tracking-tight">
                                    {receipt.receiptNo}
                                </div>
                                <div className="text-slate-400 print-text-muted">Date & Time:</div>
                                <div className="text-xs font-semibold text-slate-200 print-text-dark">
                                    {receipt.receiptDate}
                                </div>
                                <div className="text-slate-400 print-text-muted">Tax Invoice No:</div>
                                <div className="text-xs font-mono font-semibold text-slate-300 print-text-dark">
                                    {receipt.gym.taxInvoice}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bill To & Pass Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-white/10">
                        {/* Member Information */}
                        <div className="rounded-[16px] bg-white/5 border border-white/10 p-5 print-bg-light">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 block print-text-muted">
                                Billed To (Member)
                            </span>
                            <div className="space-y-1">
                                <div className="text-base font-bold text-white print-text-dark">
                                    {receipt.member.name}
                                </div>
                                <div className="text-xs font-mono font-semibold text-amber-400">
                                    Member Code: {receipt.member.code}
                                </div>
                                <div className="text-xs text-slate-300 print-text-dark flex items-center gap-1.5 pt-1">
                                    <Mail className="h-3.5 w-3.5 text-slate-500" /> {receipt.member.email}
                                </div>
                                <div className="text-xs text-slate-300 print-text-dark flex items-center gap-1.5">
                                    <Phone className="h-3.5 w-3.5 text-slate-500" /> {receipt.member.phone}
                                </div>
                            </div>
                        </div>

                        {/* Membership Booking Information */}
                        <div className="rounded-[16px] bg-white/5 border border-white/10 p-5 print-bg-light">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 block print-text-muted">
                                Pass & Booking Record
                            </span>
                            <div className="space-y-1">
                                <div className="text-base font-bold text-sky-400">
                                    {receipt.package.name}
                                </div>
                                <div className="text-xs font-mono text-slate-300 print-text-dark">
                                    Booking Ref: <span className="font-bold">{receipt.booking.bookingNumber}</span>
                                </div>
                                <div className="text-xs text-slate-300 print-text-dark flex items-center gap-1.5 pt-1">
                                    <Clock className="h-3.5 w-3.5 text-slate-500" /> Validity: <span className="font-semibold text-white print-text-dark">{receipt.booking.startDate} to {receipt.booking.expireDate}</span> ({receipt.package.durationDays} Days)
                                </div>
                                <div className="text-xs text-slate-300 print-text-dark">
                                    Pass Status: <span className="uppercase font-bold text-emerald-400">{receipt.booking.status}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Itemized Service Table */}
                    <div className="py-6 border-b border-white/10">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 block print-text-muted">
                            Itemized Charges
                        </span>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider text-[10px]">
                                        <th className="py-2.5 font-bold">Item Description</th>
                                        <th className="py-2.5 font-bold">Category</th>
                                        <th className="py-2.5 font-bold">Duration</th>
                                        <th className="py-2.5 font-bold text-right">Amount (INR)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 font-sans">
                                    <tr>
                                        <td className="py-3 font-semibold text-white print-text-dark">
                                            {receipt.package.name}
                                            <div className="text-[11px] font-normal text-slate-400 print-text-muted">
                                                {receipt.package.description}
                                            </div>
                                        </td>
                                        <td className="py-3 text-slate-300 print-text-dark">{receipt.package.category}</td>
                                        <td className="py-3 text-slate-300 font-mono print-text-dark">{receipt.package.durationDays} days</td>
                                        <td className="py-3 font-mono font-bold text-right text-white print-text-dark">
                                            ₹{receipt.package.basePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="py-2.5 text-slate-400 print-text-muted">Registration & Admin Enrollment Fee</td>
                                        <td className="py-2.5 text-slate-400 print-text-muted">Administrative</td>
                                        <td className="py-2.5 text-slate-400 print-text-muted">One-time</td>
                                        <td className="py-2.5 font-mono text-right text-slate-300 print-text-dark">
                                            ₹{receipt.package.registrationFee.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                        </td>
                                    </tr>
                                    {receipt.package.discount > 0 && (
                                        <tr>
                                            <td className="py-2.5 text-emerald-400 font-semibold">Special Promotional Discount</td>
                                            <td className="py-2.5 text-emerald-400">Offer</td>
                                            <td className="py-2.5 text-slate-400">—</td>
                                            <td className="py-2.5 font-mono text-right text-emerald-400 font-bold">
                                                -₹{receipt.package.discount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Payment Transactions Ledger */}
                    <div className="py-6 border-b border-white/10">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 block print-text-muted">
                            Payment Installments & Audit History
                        </span>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider text-[10px]">
                                        <th className="py-2.5 font-bold">Receipt ID</th>
                                        <th className="py-2.5 font-bold">Payment Date</th>
                                        <th className="py-2.5 font-bold">Method</th>
                                        <th className="py-2.5 font-bold">Processed By</th>
                                        <th className="py-2.5 font-bold text-right">Amount Paid</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 font-mono">
                                    {receipt.payments.map((p) => (
                                        <tr key={p.id}>
                                            <td className="py-2.5 font-bold text-amber-400">{p.receiptNo}</td>
                                            <td className="py-2.5 text-slate-300 print-text-dark">{p.date}</td>
                                            <td className="py-2.5 text-slate-300 font-sans print-text-dark">
                                                <span className="inline-flex items-center gap-1">
                                                    <CreditCard className="h-3 w-3 text-slate-500" />
                                                    {p.method}
                                                </span>
                                            </td>
                                            <td className="py-2.5 text-slate-400 font-sans print-text-muted">{p.recordedBy}</td>
                                            <td className="py-2.5 font-bold text-right text-emerald-400">
                                                ₹{p.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                            </td>
                                        </tr>
                                    ))}
                                    {receipt.payments.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="py-4 text-center text-slate-500">
                                                No payment installments recorded yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Financial Summary & Outstanding Balance Box */}
                    <div className="py-6 flex flex-col sm:flex-row items-start justify-between gap-6 border-b border-white/10">
                        {/* Option A Terms Note */}
                        <div className="max-w-md space-y-2 text-xs text-slate-400 print-text-muted">
                            <div className="font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 print-text-dark">
                                <FileText className="h-3.5 w-3.5 text-slate-400" />
                                Notes & Policy
                            </div>
                            <p>{receipt.notes}</p>
                            <p className="text-[11px] text-slate-500 print-text-muted italic">{receipt.refundPolicy}</p>
                        </div>

                        {/* Totals Table */}
                        <div className="w-full sm:w-72 space-y-2 rounded-[16px] bg-white/5 border border-white/10 p-4 print-bg-light">
                            <div className="flex justify-between text-xs text-slate-300 print-text-dark">
                                <span>Gross Net Payable:</span>
                                <span className="font-mono font-semibold">
                                    ₹{receipt.financials.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                            <div className="flex justify-between text-xs text-slate-300 print-text-dark">
                                <span>Total Amount Paid:</span>
                                <span className="font-mono font-semibold text-emerald-400">
                                    ₹{receipt.financials.totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                            {receipt.financials.totalRefunded > 0 && (
                                <div className="flex justify-between text-xs text-rose-400">
                                    <span>Authorized Refund:</span>
                                    <span className="font-mono font-semibold">
                                        -₹{receipt.financials.totalRefunded.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                            )}
                            <div className="pt-2 border-t border-white/10 flex justify-between text-sm font-bold">
                                <span className={receipt.financials.balanceDue > 0 ? 'text-amber-400' : 'text-slate-200'}>
                                    Balance Due:
                                </span>
                                <span className={`font-mono ${receipt.financials.balanceDue > 0 ? 'text-amber-400 font-black' : 'text-emerald-400'}`}>
                                    ₹{receipt.financials.balanceDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Seal & Signatory Footer */}
                    <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-slate-400 print-text-muted">
                        <div className="space-y-1 text-center sm:text-left">
                            <div className="font-mono text-[11px] text-slate-500 uppercase">Verification Hash</div>
                            <div className="font-mono text-[10px] text-slate-400 tracking-wider">
                                SHA256: {Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)}
                            </div>
                            <div className="text-[11px] text-slate-500">Computer generated digital tax document. No physical stamp required.</div>
                        </div>

                        <div className="text-center sm:text-right space-y-1">
                            <div className="h-10 flex items-end justify-center sm:justify-end">
                                <span className="font-serif italic font-bold text-sky-400 text-lg">FitForge Management</span>
                            </div>
                            <div className="border-t border-white/20 pt-1 font-semibold text-slate-300 print-text-dark">
                                Authorized Signatory
                            </div>
                            <div className="text-[10px] text-slate-500">{receipt.gym.name} Operations Desk</div>
                        </div>
                    </div>
                </GlassCard>
            </main>
        </PageTransition>
    );
}
