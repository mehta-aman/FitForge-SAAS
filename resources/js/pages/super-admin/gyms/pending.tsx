import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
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
} from 'lucide-react';

interface PendingGym {
    id: number;
    name: string;
    slug: string;
    currency_symbol: string;
    brand_color: string;
    address?: string;
    phone?: string;
    email?: string;
    min_initial_payment_type?: string;
    min_initial_payment_val?: number;
    created_at: string;
    owner?: {
        id: number;
        name: string;
        email: string;
        phone?: string;
    } | null;
}

interface PendingProps {
    pendingGyms: PendingGym[];
    saasPlans: { id: number; name: string; code: string; price_monthly: number }[];
}

export default function PendingGyms({ pendingGyms, saasPlans }: PendingProps) {
    const [selectedPlans, setSelectedPlans] = useState<Record<number, string>>({});

    const handlePlanChange = (gymId: number, planCode: string) => {
        setSelectedPlans((prev) => ({ ...prev, [gymId]: planCode }));
    };

    const handleApprove = (gym: PendingGym) => {
        const planCode = selectedPlans[gym.id] || 'pro';
        if (confirm(`Approve and turnkey provision '${gym.name}' on the '${planCode.toUpperCase()}' plan tier?`)) {
            router.post(`/super-admin/gyms/${gym.id}/approve`, { plan_code: planCode });
        }
    };

    const handleReject = (gym: PendingGym) => {
        const reason = prompt(`Enter formal rejection reason for '${gym.name}':`, 'Application details could not be verified.');
        if (reason !== null && reason.trim() !== '') {
            router.post(`/super-admin/gyms/${gym.id}/reject`, { reason });
        }
    };

    return (
        <SuperAdminLayout title="Pending Facility Applications">
            <SuperAdminPageHeader
                title="Pending Tenant Applications Queue"
                subtitle="Review incoming prospective gym onboarding applications, assign SaaS plan tiers, and auto-provision facility instances."
                icon={Clock}
                backHref="/super-admin/gyms"
                backLabel="Back to Gym Directory"
                actions={
                    <div className="text-xs sm:text-sm font-mono bg-muted/60 px-3.5 py-2 rounded-xl border border-border">
                        <span className="font-bold text-amber-500">{pendingGyms.length}</span> Applications Pending Review
                    </div>
                }
            />

            {pendingGyms.length === 0 ? (
                <GlassCard className="p-12 text-center space-y-3">
                    <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                        <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="text-base font-bold text-foreground">Application Queue Is Clear</h3>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
                        All incoming tenant registration requests have been reviewed, provisioned, or rejected.
                    </p>
                    <div className="pt-2">
                        <Link href="/super-admin/gyms">
                            <SquircleButton variant="outline" size="sm">
                                Return to Facilities
                            </SquircleButton>
                        </Link>
                    </div>
                </GlassCard>
            ) : (
                <div className="space-y-4">
                    {pendingGyms.map((gym) => (
                        <GlassCard key={gym.id} className="p-6 space-y-4">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-4">
                                <div className="flex items-center gap-3">
                                    <div
                                        style={{ backgroundColor: gym.brand_color || '#D99518' }}
                                        className="h-10 w-10 rounded-xl flex items-center justify-center text-black font-black text-sm shadow-md"
                                    >
                                        {gym.name.charAt(0)}
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-foreground">{gym.name}</h3>
                                        <div className="text-xs font-mono text-brand-gold flex items-center gap-2">
                                            <span>{gym.slug}.fitforge.com</span>
                                            <span className="text-muted-foreground">•</span>
                                            <span className="text-muted-foreground">Currency: {gym.currency_symbol}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
                                    <Calendar className="h-4 w-4" />
                                    <span>Submitted {gym.created_at}</span>
                                </div>
                            </div>

                            {/* Details Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                                    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                        <Users className="h-3.5 w-3.5 text-brand-gold" />
                                        <span>Owner Account</span>
                                    </div>
                                    <div className="font-bold text-foreground text-sm">{gym.owner?.name ?? 'N/A'}</div>
                                    <div className="text-muted-foreground flex items-center gap-1">
                                        <Mail className="h-3 w-3" />
                                        <span>{gym.owner?.email}</span>
                                    </div>
                                    {gym.owner?.phone && (
                                        <div className="text-muted-foreground flex items-center gap-1">
                                            <Phone className="h-3 w-3" />
                                            <span>{gym.owner.phone}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                                    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                        <Building2 className="h-3.5 w-3.5 text-brand-gold" />
                                        <span>Facility Location</span>
                                    </div>
                                    <div className="text-foreground flex items-start gap-1">
                                        <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground mt-0.5" />
                                        <span>{gym.address || 'Address not specified'}</span>
                                    </div>
                                    <div className="text-muted-foreground">
                                        Initial Down-Payment: {gym.min_initial_payment_val}{gym.min_initial_payment_type === 'percentage' ? '%' : gym.currency_symbol}
                                    </div>
                                </div>

                                <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 space-y-2">
                                    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                        <Sparkles className="h-3.5 w-3.5 text-brand-gold" />
                                        <span>Assign Initial SaaS Plan</span>
                                    </div>
                                    <select
                                        value={selectedPlans[gym.id] || 'pro'}
                                        onChange={(e) => handlePlanChange(gym.id, e.target.value)}
                                        className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-xs"
                                    >
                                        {saasPlans.map((p) => (
                                            <option key={p.id} value={p.code}>
                                                {p.name} (₹{p.price_monthly.toLocaleString()}/mo)
                                            </option>
                                        ))}
                                    </select>
                                    <div className="text-[10px] text-muted-foreground">
                                        Includes 14-day full platform evaluation trial
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center justify-end gap-3 pt-2">
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    icon={XCircle}
                                    onClick={() => handleReject(gym)}
                                >
                                    Reject Application
                                </SquircleButton>
                                <SquircleButton
                                    variant="gold"
                                    size="sm"
                                    icon={CheckCircle2}
                                    onClick={() => handleApprove(gym)}
                                >
                                    Approve & Turnkey Provision
                                </SquircleButton>
                            </div>
                        </GlassCard>
                    ))}
                </div>
            )}
        </SuperAdminLayout>
    );
}
