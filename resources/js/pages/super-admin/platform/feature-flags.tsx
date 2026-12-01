import React from 'react';
import { useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    ToggleLeft,
    ToggleRight,
    Sliders,
    Shield,
    Bot,
    QrCode,
    Globe,
    Save,
} from 'lucide-react';

interface FeatureFlagsProps {
    flags: Record<string, boolean>;
}

export default function FeatureFlags({ flags }: FeatureFlagsProps) {
    const form = useForm({
        flags: { ...flags },
    });

    const toggleFlag = (key: string) => {
        form.setData('flags', {
            ...form.data.flags,
            [key]: !form.data.flags[key],
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/super-admin/platform/feature-flags');
    };

    const flagDescriptions: Record<string, { title: string; desc: string; icon: any }> = {
        kiosk_webrtc_scanner: {
            title: 'Kiosk WebRTC Camera Scanner',
            desc: 'Enables in-browser high-framerate QR barcode scanning for member gym gate check-ins.',
            icon: QrCode,
        },
        financial_shield: {
            title: 'Financial Revenue Shield',
            desc: 'Enforces strict separation of FitForge SaaS subscription receivables and gym member booking ledgers.',
            icon: Shield,
        },
        biometric_calculator: {
            title: 'Biometric & Metabolic Calculator',
            desc: 'Unlocks BMI, BMR, TDEE and body composition tracking across athlete profiles.',
            icon: Sliders,
        },
        hevy_workout_engine: {
            title: 'Advanced Workout Routine Logger',
            desc: 'Enables multi-set, RPE, rest-timer, and personal record tracking interface.',
            icon: Sliders,
        },
        subdomain_enforcement: {
            title: 'Subdomain Dedicated Portal Routing',
            desc: 'Routes {slug}.fitforge.com requests to tenant-isolated branded self-registration portal.',
            icon: Globe,
        },
        ai_workout_generator: {
            title: 'AI Workout & Nutrition Engine',
            desc: 'Allows gym members and coaches to generate customized weekly routines via Gemini/OpenAI.',
            icon: Bot,
        },
        multi_factor_enforcement: {
            title: 'Mandatory Multi-Factor Authentication',
            desc: 'Requires 2FA TOTP / Passkey verification for all Platform Super Admins.',
            icon: Shield,
        },
        public_self_registration: {
            title: 'Public Gym Onboarding Wizard',
            desc: 'Exposes self-serve gym registration wizard at /register-gym for prospective gym owners.',
            icon: Globe,
        },
    };

    return (
        <SuperAdminLayout
            title="Feature Flags & Kill-Switches"
            subtitle="Platform-wide runtime feature toggles and emergency operational kill switches"
            breadcrumbs={[
                { label: 'Platform Management' },
                { label: 'Feature Flags' },
            ]}
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                <SuperAdminPageHeader
                    title="Feature Flags & Kill-Switches"
                    subtitle="Platform-wide runtime feature toggles and emergency operational kill switches"
                    icon={ToggleLeft}
                    actions={
                        <SquircleButton type="submit" variant="primary" size="md" disabled={form.processing} icon={Save}>
                            {form.processing ? 'Saving...' : 'Save Feature Flags'}
                        </SquircleButton>
                    }
                />

                <div className="flex items-center justify-between bg-muted/30 border border-border/60 rounded-xl px-4 py-3">
                    <p className="text-xs sm:text-sm text-muted-foreground">
                        Changes take effect immediately across all cached tenant application servers.
                    </p>
                    <span className="text-xs font-mono text-brand-gold font-medium">Live Runtime Toggles</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(form.data.flags).map(([key, enabled]) => {
                        const meta = flagDescriptions[key] || {
                            title: key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
                            desc: 'Runtime platform feature toggle.',
                            icon: Sliders,
                        };
                        const Icon = meta.icon;

                        return (
                            <GlassCard
                                key={key}
                                className={`p-5 space-y-3 cursor-pointer transition-all duration-200 border ${
                                    enabled
                                        ? 'border-emerald-500/50 bg-emerald-500/5 shadow-sm shadow-emerald-500/5'
                                        : 'border-border bg-card/60 hover:border-border/80'
                                }`}
                                onClick={() => toggleFlag(key)}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div
                                            className={`h-10 w-10 rounded-xl flex items-center justify-center transition-colors ${
                                                enabled
                                                    ? 'bg-emerald-500/20 text-emerald-400'
                                                    : 'bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-xs sm:text-sm text-foreground">{meta.title}</h4>
                                            <p className="font-mono text-[10px] text-muted-foreground">{key}</p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        aria-label={`Toggle ${meta.title}`}
                                        className={`transition-colors p-1 rounded focus:outline-none focus:ring-2 focus:ring-brand-gold/50 ${
                                            enabled ? 'text-emerald-500' : 'text-muted-foreground/60'
                                        }`}
                                    >
                                        {enabled ? (
                                            <ToggleRight className="h-8 w-8" />
                                        ) : (
                                            <ToggleLeft className="h-8 w-8" />
                                        )}
                                    </button>
                                </div>

                                <p className="text-xs text-muted-foreground leading-relaxed">{meta.desc}</p>
                            </GlassCard>
                        );
                    })}
                </div>
            </form>
        </SuperAdminLayout>
    );
}
