import React from 'react';
import { useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Shield,
    Clock,
    Key,
    Save,
} from 'lucide-react';

interface SecuritySettingsData {
    mfa_required_for_admins: boolean;
    mfa_required_for_owners: boolean;
    session_lifetime_minutes: number;
    max_login_attempts: number;
    lockout_duration_minutes: number;
    password_min_length: number;
    password_require_symbols: boolean;
}

interface SecuritySettingsProps {
    settings: SecuritySettingsData;
}

export default function PlatformSecuritySettings({ settings }: SecuritySettingsProps) {
    const form = useForm({
        mfa_required_for_admins: settings?.mfa_required_for_admins ?? true,
        mfa_required_for_owners: settings?.mfa_required_for_owners ?? false,
        session_lifetime_minutes: settings?.session_lifetime_minutes || 120,
        max_login_attempts: settings?.max_login_attempts || 5,
        lockout_duration_minutes: settings?.lockout_duration_minutes || 15,
        password_min_length: settings?.password_min_length || 8,
        password_require_symbols: settings?.password_require_symbols ?? true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/super-admin/security/settings');
    };

    return (
        <SuperAdminLayout
            title="Platform Security Policies"
            subtitle="MFA enforcement, credential complexity rules, session lifetimes, and brute-force lockouts"
            breadcrumbs={[
                { label: 'Security & System' },
                { label: 'Platform Settings' },
            ]}
        >
            <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
                <SuperAdminPageHeader
                    title="Platform Security Policies"
                    subtitle="MFA enforcement, credential complexity rules, session lifetimes, and brute-force lockouts"
                    icon={Shield}
                    actions={
                        <SquircleButton type="submit" variant="primary" size="sm" disabled={form.processing} icon={Save}>
                            {form.processing ? 'Saving...' : 'Save Policies'}
                        </SquircleButton>
                    }
                />

                <GlassCard className="p-6 sm:p-8 space-y-6 border border-border">
                    {/* MFA */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-bold text-foreground border-b border-border pb-3 flex items-center gap-2.5">
                            <Shield className="h-5 w-5 text-emerald-500" />
                            Authentication & Multi-Factor Enforcement
                        </h3>

                        <div className="space-y-3.5">
                            <label className="flex items-center gap-3 text-xs text-foreground font-medium cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.data.mfa_required_for_admins}
                                    onChange={(e) => form.setData('mfa_required_for_admins', e.target.checked)}
                                    className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-4 w-4"
                                />
                                Require Two-Factor Authentication (TOTP / Passkey) for all Super Admins
                            </label>

                            <label className="flex items-center gap-3 text-xs text-foreground font-medium cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.data.mfa_required_for_owners}
                                    onChange={(e) => form.setData('mfa_required_for_owners', e.target.checked)}
                                    className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-4 w-4"
                                />
                                Enforce Two-Factor Authentication for Gym Owners & Administrators
                            </label>
                        </div>
                    </div>

                    {/* Session & Rate Limiting */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-bold text-foreground border-b border-border pb-3 pt-2 flex items-center gap-2.5">
                            <Clock className="h-5 w-5 text-indigo-400" />
                            Session & Brute-Force Rate Limiting
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Session Lifetime (Minutes)</label>
                                <input
                                    type="number"
                                    value={form.data.session_lifetime_minutes}
                                    onChange={(e) => form.setData('session_lifetime_minutes', parseInt(e.target.value) || 120)}
                                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                    min="15"
                                    max="1440"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Max Failed Login Attempts</label>
                                <input
                                    type="number"
                                    value={form.data.max_login_attempts}
                                    onChange={(e) => form.setData('max_login_attempts', parseInt(e.target.value) || 5)}
                                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                    min="3"
                                    max="20"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">IP Lockout Duration (Minutes)</label>
                                <input
                                    type="number"
                                    value={form.data.lockout_duration_minutes}
                                    onChange={(e) => form.setData('lockout_duration_minutes', parseInt(e.target.value) || 15)}
                                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                    min="1"
                                    max="120"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Password Standards */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-bold text-foreground border-b border-border pb-3 pt-2 flex items-center gap-2.5">
                            <Key className="h-5 w-5 text-brand-gold" />
                            Password Complexity Standards
                        </h3>

                        <div className="space-y-3.5">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Minimum Password Length</label>
                                <input
                                    type="number"
                                    value={form.data.password_min_length}
                                    onChange={(e) => form.setData('password_min_length', parseInt(e.target.value) || 8)}
                                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                    min="8"
                                    max="32"
                                />
                            </div>

                            <label className="flex items-center gap-3 text-xs text-foreground font-medium cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.data.password_require_symbols}
                                    onChange={(e) => form.setData('password_require_symbols', e.target.checked)}
                                    className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-4 w-4"
                                />
                                Require Special Symbols & Mixed Numeric Digits
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-border">
                        <SquircleButton type="submit" variant="primary" size="sm" disabled={form.processing} icon={Save}>
                            {form.processing ? 'Saving...' : 'Save Security Policies'}
                        </SquircleButton>
                    </div>
                </GlassCard>
            </form>
        </SuperAdminLayout>
    );
}
