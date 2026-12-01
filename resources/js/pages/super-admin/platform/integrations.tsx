import React from 'react';
import { useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Network,
    CreditCard,
    Mail,
    MessageSquare,
    Shield,
    Save,
} from 'lucide-react';

interface IntegrationData {
    stripe_enabled: boolean;
    stripe_mode: string;
    razorpay_enabled: boolean;
    resend_smtp_enabled: boolean;
    twilio_sms_enabled: boolean;
    cloudflare_turnstile_enabled: boolean;
}

interface IntegrationsProps {
    integrations: IntegrationData;
}

export default function IntegrationsView({ integrations }: IntegrationsProps) {
    const form = useForm({
        stripe_enabled: integrations?.stripe_enabled ?? true,
        stripe_mode: integrations?.stripe_mode || 'sandbox',
        razorpay_enabled: integrations?.razorpay_enabled ?? true,
        resend_smtp_enabled: integrations?.resend_smtp_enabled ?? true,
        twilio_sms_enabled: integrations?.twilio_sms_enabled ?? false,
        cloudflare_turnstile_enabled: integrations?.cloudflare_turnstile_enabled ?? true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/super-admin/platform/integrations');
    };

    return (
        <SuperAdminLayout
            title="Integrations & External Gateway Connectors"
            subtitle="Payment processors, transactional SMTP, SMS telecommunications, and anti-bot verification"
            breadcrumbs={[
                { label: 'Platform Management' },
                { label: 'Integrations & APIs' },
            ]}
        >
            <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
                <SuperAdminPageHeader
                    title="Integrations & External Gateway Connectors"
                    subtitle="Payment processors, transactional SMTP, SMS telecommunications, and anti-bot verification"
                    icon={Network}
                    actions={
                        <SquircleButton type="submit" variant="primary" size="sm" disabled={form.processing} icon={Save}>
                            {form.processing ? 'Saving...' : 'Save Gateways'}
                        </SquircleButton>
                    }
                />

                <div className="flex items-center justify-between bg-muted/30 border border-border/60 rounded-xl px-4 py-3">
                    <p className="text-xs text-muted-foreground">Manage third-party gateway connectors, API status, and environment modes.</p>
                    <span className="text-[11px] font-mono text-brand-gold font-medium">Gateway Topology</span>
                </div>

                <div className="space-y-4">
                    {/* Stripe */}
                    <GlassCard className="p-5 sm:p-6 space-y-4 border border-border">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3.5">
                                <div className="h-10 w-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                                    <CreditCard className="h-5 w-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-foreground">Stripe Billing & Subscriptions</h4>
                                    <p className="text-xs text-muted-foreground">Global credit card & recurring SaaS billing gateway</p>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={form.data.stripe_enabled}
                                onChange={(e) => form.setData('stripe_enabled', e.target.checked)}
                                className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-5 w-5"
                            />
                        </div>
                        {form.data.stripe_enabled && (
                            <div className="pt-3 border-t border-border flex items-center gap-4 text-xs">
                                <label className="text-muted-foreground font-medium">Environment Mode:</label>
                                <select
                                    value={form.data.stripe_mode}
                                    onChange={(e) => form.setData('stripe_mode', e.target.value)}
                                    className="bg-background border border-border rounded-lg px-3 py-1.5 text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                >
                                    <option value="sandbox">Sandbox / Test</option>
                                    <option value="live">Live Production</option>
                                </select>
                            </div>
                        )}
                    </GlassCard>

                    {/* Razorpay */}
                    <GlassCard className="p-5 sm:p-6 space-y-3 border border-border">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3.5">
                                <div className="h-10 w-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
                                    <CreditCard className="h-5 w-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-foreground">Razorpay Unified Payments</h4>
                                    <p className="text-xs text-muted-foreground">UPI, Netbanking, Cards & Auto-Debit for Indian Gyms</p>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={form.data.razorpay_enabled}
                                onChange={(e) => form.setData('razorpay_enabled', e.target.checked)}
                                className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-5 w-5"
                            />
                        </div>
                    </GlassCard>

                    {/* Resend SMTP */}
                    <GlassCard className="p-5 sm:p-6 space-y-3 border border-border">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3.5">
                                <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                                    <Mail className="h-5 w-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-foreground">Resend Transactional Email</h4>
                                    <p className="text-xs text-muted-foreground">High-deliverability onboarding emails, OTPs, and invoices</p>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={form.data.resend_smtp_enabled}
                                onChange={(e) => form.setData('resend_smtp_enabled', e.target.checked)}
                                className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-5 w-5"
                            />
                        </div>
                    </GlassCard>

                    {/* Twilio SMS */}
                    <GlassCard className="p-5 sm:p-6 space-y-3 border border-border">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3.5">
                                <div className="h-10 w-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                                    <MessageSquare className="h-5 w-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-foreground">Twilio Telephony & SMS</h4>
                                    <p className="text-xs text-muted-foreground">Direct mobile SMS membership reminders and OTP delivery</p>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={form.data.twilio_sms_enabled}
                                onChange={(e) => form.setData('twilio_sms_enabled', e.target.checked)}
                                className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-5 w-5"
                            />
                        </div>
                    </GlassCard>

                    {/* Cloudflare Turnstile */}
                    <GlassCard className="p-5 sm:p-6 space-y-3 border border-border">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3.5">
                                <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                                    <Shield className="h-5 w-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-foreground">Cloudflare Turnstile CAPTCHA Protection</h4>
                                    <p className="text-xs text-muted-foreground">Invisible privacy-preserving bot detection on public self-registration</p>
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={form.data.cloudflare_turnstile_enabled}
                                onChange={(e) => form.setData('cloudflare_turnstile_enabled', e.target.checked)}
                                className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-5 w-5"
                            />
                        </div>
                    </GlassCard>
                </div>
            </form>
        </SuperAdminLayout>
    );
}
