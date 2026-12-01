import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    FileText,
    Search,
    Download,
    AlertTriangle,
} from 'lucide-react';

interface InvoiceItem {
    id: number;
    invoice_number: string;
    gym_id: number;
    gym_name: string;
    billing_period: string;
    total_amount: number;
    total_formatted: string;
    paid_amount: number;
    due_date: string;
    is_overdue: boolean;
    status: string;
}

interface InvoicesProps {
    invoices: {
        data: InvoiceItem[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url?: string | null; label: string; active: boolean }[];
    };
    filters: { search: string; status: string };
}

export default function Invoices({ invoices, filters }: InvoicesProps) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/super-admin/finance/invoices', { search: searchTerm }, { preserveState: true });
    };

    return (
        <SuperAdminLayout title="SaaS Invoices & Receipts">
            <SuperAdminPageHeader
                title="SaaS Tax Invoices & Billing Records"
                subtitle="B2B invoices issued to gym facilities for software access, white-label branding, and hardware kiosks."
                icon={FileText}
                actions={
                    <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                        <span className="font-bold text-foreground">{invoices.total}</span> Invoices Generated
                    </div>
                }
            />

            <GlassCard className="p-4">
                <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-md">
                    <div className="relative flex-1">
                        <Search className="h-4.5 w-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search invoice number, facility..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9.5 pr-4 py-2.5 bg-muted/40 border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                        />
                    </div>
                    <SquircleButton type="submit" variant="outline" size="sm">
                        Search
                    </SquircleButton>
                </form>
            </GlassCard>

            <GlassCard className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm text-foreground">
                        <thead className="bg-muted/50 border-b border-border/60 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-3">Invoice Number</th>
                                <th className="px-4 py-3">Facility</th>
                                <th className="px-4 py-3">Billing Cycle</th>
                                <th className="px-4 py-3">Amount Due</th>
                                <th className="px-4 py-3">Due Date</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {invoices.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground text-xs sm:text-sm">
                                        No invoices generated yet.
                                    </td>
                                </tr>
                            ) : (
                                invoices.data.map((inv) => (
                                    <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-brand-gold text-xs">
                                            {inv.invoice_number}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap font-semibold text-foreground text-xs sm:text-sm">
                                            {inv.gym_name}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground font-mono text-[11px]">
                                            {inv.billing_period}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-foreground text-xs sm:text-sm">
                                            {inv.total_formatted}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className="font-mono text-foreground text-xs">{inv.due_date}</span>
                                            {inv.is_overdue && (
                                                <span className="text-[11px] text-rose-500 font-bold block">
                                                    Overdue
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <StatusBadge status={inv.status} />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </GlassCard>
        </SuperAdminLayout>
    );
}
