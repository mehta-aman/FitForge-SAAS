import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    Sparkles,
    Plus,
    Check,
    X,
    Users,
    HardDrive,
    Globe,
    Bot,
    Edit3,
    Layers,
    Shield,
} from 'lucide-react';

interface SaasPlanItem {
    id: number;
    name: string;
    code: string;
    description?: string;
    price_monthly: number;
    price_quarterly?: number;
    price_yearly?: number;
    setup_fee: number;
    trial_days: number;
    currency: string;
    max_members: number;
    max_staff: number;
    max_branches: number;
    storage_limit_mb: number;
    has_ai_coach: boolean;
    has_custom_domain: boolean;
    has_webrtc_kiosk: boolean;
    has_api_access: boolean;
    status: string;
    active_subscriptions_count: number;
}

interface PlansProps {
    plans: SaasPlanItem[];
}

export default function SaasPlans({ plans }: PlansProps) {
    const [showModal, setShowModal] = useState(false);
    const [editingPlan, setEditingPlan] = useState<SaasPlanItem | null>(null);

    const form = useForm({
        name: '',
        code: '',
        description: '',
        price_monthly: 7999,
        price_quarterly: 21999,
        price_yearly: 79999,
        setup_fee: 0,
        trial_days: 14,
        currency: 'INR',
        max_members: 750,
        max_staff: 20,
        max_branches: 1,
        storage_limit_mb: 5120,
        has_ai_coach: true,
        has_custom_domain: true,
        has_webrtc_kiosk: true,
        has_api_access: false,
        status: 'active',
    });

    const openCreate = () => {
        setEditingPlan(null);
        form.reset();
        setShowModal(true);
    };

    const openEdit = (plan: SaasPlanItem) => {
        setEditingPlan(plan);
        form.setData({
            name: plan.name,
            code: plan.code,
            description: plan.description || '',
            price_monthly: plan.price_monthly,
            price_quarterly: plan.price_quarterly || 0,
            price_yearly: plan.price_yearly || 0,
            setup_fee: plan.setup_fee,
            trial_days: plan.trial_days,
            currency: plan.currency,
            max_members: plan.max_members,
            max_staff: plan.max_staff,
            max_branches: plan.max_branches,
            storage_limit_mb: plan.storage_limit_mb,
            has_ai_coach: plan.has_ai_coach,
            has_custom_domain: plan.has_custom_domain,
            has_webrtc_kiosk: plan.has_webrtc_kiosk,
            has_api_access: plan.has_api_access,
            status: plan.status,
        });
        setShowModal(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingPlan) {
            form.put(`/super-admin/saas/plans/${editingPlan.id}`, {
                onSuccess: () => setShowModal(false),
            });
        } else {
            form.post('/super-admin/saas/plans', {
                onSuccess: () => setShowModal(false),
            });
        }
    };

    return (
        <SuperAdminLayout title="SaaS Plans & Tiers">
            <SuperAdminPageHeader
                title="SaaS Subscription Plans & Pricing Tiers"
                subtitle="Configure platform subscription packages, pricing intervals, capacity quotas, and feature entitlements."
                icon={Sparkles}
                actions={
                    <SquircleButton variant="gold" size="sm" icon={Plus} onClick={openCreate}>
                        Create Plan Tier
                    </SquircleButton>
                }
            />

            {/* Plans Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {plans.map((p) => (
                    <GlassCard key={p.id} className="p-6 flex flex-col justify-between space-y-5 relative">
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="font-mono text-xs uppercase px-2.5 py-0.5 rounded-full bg-brand-gold/20 text-brand-gold border border-brand-gold/30 font-bold">
                                    {p.code}
                                </span>
                                <StatusBadge status={p.status} />
                            </div>

                            <h3 className="text-base font-bold text-foreground">{p.name}</h3>
                            <p className="text-xs text-muted-foreground min-h-[36px]">{p.description}</p>

                            <div className="pt-2 border-t border-border/60">
                                <div className="text-xl font-bold font-mono text-foreground">
                                    ₹{p.price_monthly.toLocaleString()}
                                    <span className="text-xs text-muted-foreground font-normal"> / month</span>
                                </div>
                                <div className="text-[11px] font-mono text-muted-foreground">
                                    Annual: ₹{(p.price_yearly || p.price_monthly * 10).toLocaleString()} / yr
                                </div>
                            </div>

                            {/* Features list */}
                            <div className="space-y-2 pt-2 border-t border-border/60 text-xs">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Max Athletes:</span>
                                    <span className="font-mono font-bold text-foreground">
                                        {p.max_members === -1 ? 'Unlimited' : p.max_members}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Max Coaches & Staff:</span>
                                    <span className="font-mono font-bold text-foreground">
                                        {p.max_staff === -1 ? 'Unlimited' : p.max_staff}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Storage Quota:</span>
                                    <span className="font-mono font-bold text-foreground">
                                        {Math.round(p.storage_limit_mb / 1024)} GB
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>AI Biometric Coach:</span>
                                    {p.has_ai_coach ? (
                                        <Check className="h-4 w-4 text-emerald-500" />
                                    ) : (
                                        <X className="h-4 w-4 text-muted-foreground" />
                                    )}
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Custom Domain Routing:</span>
                                    {p.has_custom_domain ? (
                                        <Check className="h-4 w-4 text-emerald-500" />
                                    ) : (
                                        <X className="h-4 w-4 text-muted-foreground" />
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-border/60 flex items-center justify-between">
                            <span className="text-xs font-mono text-brand-gold font-bold">
                                {p.active_subscriptions_count} Active Gyms
                            </span>
                            <SquircleButton variant="outline" size="sm" icon={Edit3} onClick={() => openEdit(p)}>
                                Edit Tier
                            </SquircleButton>
                        </div>
                    </GlassCard>
                ))}
            </div>

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <div className="bg-background border border-border rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <h3 className="font-bold text-base text-foreground">
                                {editingPlan ? `Edit SaaS Plan: ${editingPlan.name}` : 'Create New SaaS Plan'}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-4 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Plan Display Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.name}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Internal Code (Unique) *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.code}
                                        onChange={(e) => form.setData('code', e.target.value)}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="font-semibold block mb-1">Marketing Description</label>
                                <textarea
                                    rows={2}
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Monthly (₹) *</label>
                                    <input
                                        type="number"
                                        required
                                        value={form.data.price_monthly}
                                        onChange={(e) => form.setData('price_monthly', parseFloat(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Quarterly (₹)</label>
                                    <input
                                        type="number"
                                        value={form.data.price_quarterly}
                                        onChange={(e) => form.setData('price_quarterly', parseFloat(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Yearly (₹)</label>
                                    <input
                                        type="number"
                                        value={form.data.price_yearly}
                                        onChange={(e) => form.setData('price_yearly', parseFloat(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1">Max Athletes (-1=unlimited)</label>
                                    <input
                                        type="number"
                                        value={form.data.max_members}
                                        onChange={(e) => form.setData('max_members', parseInt(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Max Coaches & Staff</label>
                                    <input
                                        type="number"
                                        value={form.data.max_staff}
                                        onChange={(e) => form.setData('max_staff', parseInt(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1">Trial Days</label>
                                    <input
                                        type="number"
                                        value={form.data.trial_days}
                                        onChange={(e) => form.setData('trial_days', parseInt(e.target.value))}
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-mono"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-3">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.data.has_ai_coach}
                                        onChange={(e) => form.setData('has_ai_coach', e.target.checked)}
                                        className="rounded border-border text-brand-gold"
                                    />
                                    <span>AI Biometric Coach</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.data.has_custom_domain}
                                        onChange={(e) => form.setData('has_custom_domain', e.target.checked)}
                                        className="rounded border-border text-brand-gold"
                                    />
                                    <span>Custom Domain Routing</span>
                                </label>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
                                <SquircleButton type="button" variant="outline" size="sm" onClick={() => setShowModal(false)}>
                                    Cancel
                                </SquircleButton>
                                <SquircleButton type="submit" variant="gold" size="sm" disabled={form.processing}>
                                    {form.processing ? 'Saving...' : 'Save Plan Tier'}
                                </SquircleButton>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </SuperAdminLayout>
    );
}
