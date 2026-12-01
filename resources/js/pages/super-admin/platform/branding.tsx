import React from 'react';
import { useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Palette,
    Save,
} from 'lucide-react';

interface BrandingData {
    platform_name: string;
    support_email: string;
    primary_color: string;
    dark_mode_default: boolean;
    whitelabel_footer: string;
}

interface BrandingProps {
    branding: BrandingData;
}

export default function PlatformBranding({ branding }: BrandingProps) {
    const form = useForm({
        platform_name: branding?.platform_name || 'FitForge Enterprise',
        support_email: branding?.support_email || 'support@fitforge.com',
        primary_color: branding?.primary_color || '#F59E0B',
        dark_mode_default: branding?.dark_mode_default ?? true,
        whitelabel_footer: branding?.whitelabel_footer || 'Powered by FitForge SaaS Platform Engine',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/super-admin/platform/branding');
    };

    return (
        <SuperAdminLayout
            title="Platform Branding & White-Label Theme"
            subtitle="Centralized theme defaults, typography palette, and platform identity tokens"
            breadcrumbs={[
                { label: 'Platform Management' },
                { label: 'Branding Management' },
            ]}
        >
            <div className="space-y-6 max-w-3xl">
                <SuperAdminPageHeader
                    title="Platform Branding & White-Label Theme"
                    subtitle="Centralized theme defaults, typography palette, and platform identity tokens"
                    icon={Palette}
                />

                <GlassCard className="p-6 sm:p-8 space-y-6 border border-border">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="flex items-center gap-3.5 border-b border-border pb-4">
                            <div className="h-11 w-11 rounded-xl bg-brand-gold/15 border border-brand-gold/30 flex items-center justify-center text-brand-gold">
                                <Palette className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm text-foreground">Global SaaS Theme Tokens</h3>
                                <p className="text-xs text-muted-foreground">Applies across platform super admin and default tenant portals</p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Platform Brand Name</label>
                            <input
                                type="text"
                                value={form.data.platform_name}
                                onChange={(e) => form.setData('platform_name', e.target.value)}
                                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Primary Support Email</label>
                            <input
                                type="email"
                                value={form.data.support_email}
                                onChange={(e) => form.setData('support_email', e.target.value)}
                                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Primary Brand Accent Color</label>
                            <div className="flex items-center gap-3">
                                <input
                                    type="color"
                                    value={form.data.primary_color}
                                    onChange={(e) => form.setData('primary_color', e.target.value)}
                                    className="h-9 w-18 bg-background border border-border rounded-lg cursor-pointer p-1"
                                />
                                <span className="font-mono text-xs text-foreground font-semibold px-2.5 py-1 bg-muted rounded-md border border-border">
                                    {form.data.primary_color}
                                </span>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">White-Label Footer Byline</label>
                            <input
                                type="text"
                                value={form.data.whitelabel_footer}
                                onChange={(e) => form.setData('whitelabel_footer', e.target.value)}
                                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                required
                            />
                        </div>

                        <div className="pt-2">
                            <label className="flex items-center gap-3 text-xs text-foreground font-medium cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.data.dark_mode_default}
                                    onChange={(e) => form.setData('dark_mode_default', e.target.checked)}
                                    className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-4 w-4"
                                />
                                Default to High-Contrast OLED Dark Theme Platform-Wide
                            </label>
                        </div>

                        <div className="flex justify-end pt-4 border-t border-border">
                            <SquircleButton type="submit" variant="primary" size="sm" disabled={form.processing} icon={Save}>
                                {form.processing ? 'Saving...' : 'Save Theme Tokens'}
                            </SquircleButton>
                        </div>
                    </form>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
