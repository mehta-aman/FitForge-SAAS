import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Clock,
    CheckCircle2,
    XCircle,
    Building2,
    Users,
    Mail,
    Phone,
    MapPin,
    Calendar,
    ArrowLeft,
    Sparkles,
    CreditCard,
    FileText,
    Check,
    AlertCircle,
    Download,
    ExternalLink,
} from 'lucide-react';

interface ApplicationDetailProps {
    application: {
        id: number;
        uuid: string;
        gym_name: string;
        slug: string;
        business_type: string;
        owner_name: string;
        owner_email: string;
        owner_phone?: string;
        address?: string;
        city?: string;
        state?: string;
        country?: string;
        postal_code?: string;
        plan_name: string;
        plan_code: string;
        billing_cycle: string;
        quoted_price: number;
        currency: string;
        application_status: string;
        payment_status: string;
        payment_method: string;
        transaction_reference?: string;
        proof_attachment_url?: string;
        admin_notes?: string;
        rejection_reason?: string;
        verified_by_name?: string;
        created_gym_id?: number;
        created_at: string;
        reviewed_at?: string;
    };
    saasPlans: Array<{ id: number; name: string; code: string; price_monthly: number }>;
}

export default function ApplicationShow({ application, saasPlans }: ApplicationDetailProps) {
    const [selectedPlan, setSelectedPlan] = useState<string>(application.plan_code || 'pro');
    const [isVerifying, setIsVerifying] = useState(false);
    const [isApproving, setIsApproving] = useState(false);

    const handleVerifyPayment = () => {
        if (confirm(`Confirm receipt of ${application.currency} ${application.quoted_price} for '${application.gym_name}'?`)) {
            setIsVerifying(true);
            router.post(`/super-admin/applications/${application.id}/verify-payment`, {}, {
                onFinish: () => setIsVerifying(false),
            });
        }
    };

    const handleApprove = () => {
        if (confirm(`Execute turnkey activation for '${application.gym_name}' on the '${selectedPlan.toUpperCase()}' tier?`)) {
            setIsApproving(true);
            router.post(`/super-admin/applications/${application.id}/approve`, {
                plan_code: selectedPlan,
            }, {
                onFinish: () => setIsApproving(false),
            });
        }
    };

    const handleReject = () => {
        const reason = prompt(`Enter formal rejection reason for '${application.gym_name}':`, 'Payment proof or organization details could not be verified.');
        if (reason !== null && reason.trim() !== '') {
            router.post(`/super-admin/applications/${application.id}/reject`, { reason });
        }
    };

    return (
        <SuperAdminLayout title={`Application — ${application.gym_name}`}>
            <SuperAdminPageHeader
                title={application.gym_name}
                subtitle={`Application #${application.id} • ${application.slug}.fitforge.com • Submitted ${application.created_at}`}
                icon={Building2}
                backHref="/super-admin/applications"
                backLabel="Back to Applications Queue"
                actions={
                    <div className="flex items-center gap-2 flex-wrap">
                        {application.payment_status !== 'paid' && (
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                icon={CreditCard}
                                disabled={isVerifying}
                                onClick={handleVerifyPayment}
                            >
                                {isVerifying ? 'Verifying...' : 'Verify Payment Proof'}
                            </SquircleButton>
                        )}
                        {application.application_status !== 'approved' && (
                            <>
                                <SquircleButton
                                    variant="primary"
                                    size="sm"
                                    icon={Check}
                                    disabled={isApproving}
                                    onClick={handleApprove}
                                >
                                    {isApproving ? 'Activating...' : 'Approve & Turnkey Activate'}
                                </SquircleButton>
                                <SquircleButton
                                    variant="destructive"
                                    size="sm"
                                    onClick={handleReject}
                                >
                                    Reject Application
                                </SquircleButton>
                            </>
                        )}
                    </div>
                }
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Organization & Owner Details */}
                <div className="lg:col-span-7 space-y-6">
                    <GlassCard className="p-6 space-y-4">
                        <h3 className="font-bold text-sm text-foreground flex items-center gap-2 border-b border-border pb-3">
                            <Building2 className="h-4 w-4 text-brand-red" />
                            <span>Facility Organization Information</span>
                        </h3>
                        <div className="space-y-3 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Gym Name:</span>
                                <span className="font-bold text-foreground">{application.gym_name}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Desired Subdomain:</span>
                                <span className="font-mono font-bold text-foreground">{application.slug}.fitforge.com</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Physical Address:</span>
                                <span className="text-foreground">{application.address || 'Unlisted'}, {application.city}, {application.state}</span>
                            </div>
                            <div className="flex justify-between py-1.5">
                                <span className="text-muted-foreground">Business Type:</span>
                                <span className="uppercase font-mono text-muted-foreground">{application.business_type}</span>
                            </div>
                        </div>
                    </GlassCard>

                    <GlassCard className="p-6 space-y-4">
                        <h3 className="font-bold text-sm text-foreground flex items-center gap-2 border-b border-border pb-3">
                            <Users className="h-4 w-4 text-brand-red" />
                            <span>Owner Account & Credentials</span>
                        </h3>
                        <div className="space-y-3 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Owner Full Name:</span>
                                <span className="font-bold text-foreground">{application.owner_name}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Owner Email:</span>
                                <span className="font-mono text-foreground">{application.owner_email}</span>
                            </div>
                            <div className="flex justify-between py-1.5">
                                <span className="text-muted-foreground">Owner Contact Phone:</span>
                                <span className="font-mono text-foreground">{application.owner_phone || 'N/A'}</span>
                            </div>
                        </div>
                    </GlassCard>

                    {application.rejection_reason && (
                        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300 space-y-1">
                            <div className="font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                                <XCircle className="h-4 w-4 text-rose-400" />
                                Rejection Justification
                            </div>
                            <p>{application.rejection_reason}</p>
                        </div>
                    )}
                </div>

                {/* Right Column: Quoted Plan, Payment Proof & Activation */}
                <div className="lg:col-span-5 space-y-6">
                    <GlassCard className="p-6 space-y-4">
                        <h3 className="font-bold text-sm text-foreground flex items-center gap-2 border-b border-border pb-3">
                            <CreditCard className="h-4 w-4 text-brand-red" />
                            <span>Selected SaaS Plan & Quoted Price</span>
                        </h3>

                        <div className="space-y-3 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Requested Tier:</span>
                                <span className="font-mono font-bold text-brand-red">{application.plan_name}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Billing Interval:</span>
                                <span className="uppercase font-mono font-bold text-foreground">{application.billing_cycle}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Quoted Price:</span>
                                <span className="font-mono font-black text-lg text-foreground">
                                    {application.currency === 'INR' ? '₹' : '$'}{application.quoted_price}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/40">
                                <span className="text-muted-foreground">Payment Status:</span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    application.payment_status === 'paid'
                                        ? 'bg-emerald-500/15 text-emerald-500'
                                        : 'bg-amber-500/15 text-amber-500'
                                }`}>
                                    {application.payment_status.replace('_', ' ')}
                                </span>
                            </div>
                            {application.transaction_reference && (
                                <div className="flex justify-between py-1.5">
                                    <span className="text-muted-foreground">Transaction Ref / UTR:</span>
                                    <span className="font-mono font-bold text-foreground">{application.transaction_reference}</span>
                                </div>
                            )}
                        </div>

                        {/* Plan override selector before approval */}
                        {application.application_status !== 'approved' && (
                            <div className="pt-3 border-t border-border">
                                <label className="text-muted-foreground block mb-1 font-medium text-xs">Assign Operating Tier upon Approval:</label>
                                <select
                                    value={selectedPlan}
                                    onChange={(e) => setSelectedPlan(e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground font-semibold focus:border-brand-red focus:outline-none"
                                >
                                    {saasPlans.map((p) => (
                                        <option key={p.id} value={p.code}>
                                            {p.name} (₹{p.price_monthly}/mo)
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </GlassCard>

                    {/* Payment Verification Proof Box */}
                    <GlassCard className="p-6 space-y-3">
                        <h3 className="font-bold text-sm text-foreground flex items-center gap-2 border-b border-border pb-3">
                            <FileText className="h-4 w-4 text-brand-red" />
                            <span>Payment Verification Evidence</span>
                        </h3>
                        {application.proof_attachment_url ? (
                            <div className="space-y-3">
                                <div className="rounded-lg border border-border overflow-hidden bg-muted/20 p-2 text-center">
                                    <img
                                        src={application.proof_attachment_url}
                                        alt="Payment Receipt Proof"
                                        className="max-h-60 mx-auto rounded object-contain"
                                    />
                                </div>
                                <a
                                    href={application.proof_attachment_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-brand-red hover:underline flex items-center gap-1 font-semibold"
                                >
                                    <ExternalLink className="h-3.5 w-3.5" /> Open Full Resolution Receipt
                                </a>
                            </div>
                        ) : (
                            <p className="text-xs text-muted-foreground py-3">
                                No physical receipt uploaded. Payment verified via reference number: <span className="font-mono text-foreground font-bold">{application.transaction_reference || 'N/A'}</span>
                            </p>
                        )}
                    </GlassCard>
                </div>
            </div>
        </SuperAdminLayout>
    );
}
