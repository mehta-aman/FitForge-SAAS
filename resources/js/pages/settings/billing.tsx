import React, { useState } from 'react';
import { Head, useForm, usePage, Link } from '@inertiajs/react';
import Heading from '@/components/heading';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Button } from '@/components/ui/button';
import {
    CreditCard,
    Check,
    Sparkles,
    Shield,
    Zap,
    Building2,
    Calendar,
    ArrowRight,
    CheckCircle2,
    AlertCircle,
    Receipt,
} from 'lucide-react';

interface SaasPlan {
    id: string;
    name: string;
    price_inr: string;
    price_usd: string;
    period: string;
    features: string[];
}

interface MemberBooking {
    id: number;
    booking_number: string;
    package_name: string;
    status: string;
    start_date: string;
    expire_date: string;
    total_amount: number;
    paid_amount: number;
    balance_due: number;
    payment_status: string;
}

interface Props {
    isOwnerOrAdmin: boolean;
    gym?: {
        id: number;
        name: string;
        slug: string;
        plan: string;
        currency_symbol: string;
    };
    currentPlan: string;
    saasPlans: SaasPlan[];
    memberBookings?: MemberBooking[];
}

export default function Billing({ isOwnerOrAdmin, gym, currentPlan, saasPlans, memberBookings = [] }: Props) {
    const { flash } = usePage().props as any;
    const [selectedPlan, setSelectedPlan] = useState<string>(currentPlan);

    const { post, processing } = useForm({
        plan: selectedPlan,
    });

    const handleUpgrade = (planId: string) => {
        setSelectedPlan(planId);
        post('/settings/billing/plan', {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Billing & Plans — FitForge" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={isOwnerOrAdmin ? "SaaS Platform Subscription" : "Membership Passes & Invoices"}
                    description={
                        isOwnerOrAdmin
                            ? "Manage your gym's commercial software tier, cloud subdomain provisioning, and feature licensing."
                            : "Review your active gym membership passes, expiration dates, balance dues, and payment tax receipts."
                    }
                />

                {/* Status Notice */}
                {flash?.status && (
                    <div className="p-3.5 rounded-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flash.status}</span>
                    </div>
                )}

                {/* GYM OWNER VIEW: SAAS LICENSES */}
                {isOwnerOrAdmin && (
                    <div className="space-y-6">
                        {/* Current Plan Overview Card */}
                        <div className="p-5 rounded-[12px] bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Current Operating Tier</span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-brand-red border border-amber-500/30">
                                        {currentPlan.toUpperCase()}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold tracking-tight text-foreground font-mono mt-1">
                                    {saasPlans.find((p) => p.id === currentPlan)?.name || 'Pro Athletic Club'}
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Cloud Tenant: <span className="font-mono text-foreground font-bold">{gym?.slug}.fitforge.com</span> &middot; Active SLA Protection
                                </p>
                            </div>

                            <div className="text-left sm:text-right">
                                <span className="text-2xl font-black text-brand-red font-mono">
                                    {saasPlans.find((p) => p.id === currentPlan)?.price_inr || '₹7,999'}
                                </span>
                                <span className="text-xs text-muted-foreground"> / month</span>
                                <p className="text-[11px] text-emerald-400 font-semibold mt-1 flex items-center gap-1 justify-start sm:justify-end">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> License Active
                                </p>
                            </div>
                        </div>

                        {/* Tier Comparison & Upgrade Grid */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Available Subscription Tiers
                            </h4>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {saasPlans.map((plan) => {
                                    const isCurrent = plan.id === currentPlan;
                                    return (
                                        <div
                                            key={plan.id}
                                            className={`p-4 rounded-[12px] border flex flex-col justify-between transition-all ${
                                                isCurrent
                                                    ? 'bg-brand-red/5 border-brand-red/30 ring-1 ring-brand-red/20'
                                                    : 'bg-card border-border hover:border-border/80'
                                            }`}
                                        >
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-bold text-sm text-foreground">{plan.name}</span>
                                                    {isCurrent && (
                                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-500/20 text-brand-red">
                                                            Current
                                                        </span>
                                                    )}
                                                </div>

                                                <div>
                                                    <span className="text-xl font-black font-mono text-foreground">{plan.price_inr}</span>
                                                    <span className="text-xs text-muted-foreground"> {plan.period}</span>
                                                </div>

                                                <ul className="space-y-1.5 text-xs text-muted-foreground">
                                                    {plan.features.map((feat, i) => (
                                                        <li key={i} className="flex items-start gap-1.5 text-[11px]">
                                                            <Check className="w-3.5 h-3.5 text-brand-red shrink-0 mt-0.5" />
                                                            <span>{feat}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            <div className="pt-4 mt-4 border-t border-border">
                                                {isCurrent ? (
                                                    <Button
                                                        disabled
                                                        variant="outline"
                                                        size="sm"
                                                        className="w-full rounded-[8px] text-xs font-semibold"
                                                    >
                                                        Current Plan
                                                    </Button>
                                                ) : (
                                                    <SquircleButton
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={() => handleUpgrade(plan.id)}
                                                        disabled={processing}
                                                        className="w-full text-xs font-bold"
                                                    >
                                                        Switch to {plan.name}
                                                    </SquircleButton>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* ATHLETE MEMBER VIEW: PASS LEDGER */}
                {!isOwnerOrAdmin && (
                    <div className="space-y-4">
                        <div className="overflow-x-auto rounded-[12px] border border-border bg-card">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="border-b border-border text-muted-foreground bg-muted/40 font-semibold uppercase tracking-wider text-[10px]">
                                        <th className="py-3 px-4">Booking Pass</th>
                                        <th className="py-3 px-4">Package</th>
                                        <th className="py-3 px-4">Validity</th>
                                        <th className="py-3 px-4">Paid / Due</th>
                                        <th className="py-3 px-4">Status</th>
                                        <th className="py-3 px-4 text-right">Receipt</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {memberBookings.length > 0 ? (
                                        memberBookings.map((b) => (
                                            <tr key={b.id} className="hover:bg-muted/20 transition-colors">
                                                <td className="py-3 px-4 font-mono font-bold text-foreground">
                                                    {b.booking_number}
                                                </td>
                                                <td className="py-3 px-4 font-medium text-foreground">
                                                    {b.package_name}
                                                </td>
                                                <td className="py-3 px-4 text-muted-foreground">
                                                    {b.start_date} &rarr; {b.expire_date}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className="font-bold text-foreground">₹{b.paid_amount}</span>
                                                    {b.balance_due > 0 && (
                                                        <span className="text-brand-red text-[11px] font-semibold block">
                                                            Due: ₹{b.balance_due}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                                        b.status === 'active'
                                                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}>
                                                        {b.status}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <Link
                                                        href={`/receipt/${b.id}`}
                                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-red hover:underline"
                                                    >
                                                        <Receipt className="w-3.5 h-3.5" /> View Receipt
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={6} className="py-6 text-center text-muted-foreground text-xs">
                                                No pass bookings found on your account.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

Billing.layout = {
    breadcrumbs: [
        {
            title: 'Billing settings',
            href: '/settings/billing',
        },
    ],
};
