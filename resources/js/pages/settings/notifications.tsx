import React, { useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import Heading from '@/components/heading';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
    Bell,
    Mail,
    Smartphone,
    CheckCircle2,
    Shield,
    Receipt,
    Clock,
    Save,
} from 'lucide-react';

interface Props {
    preferences: {
        email_checkin: boolean;
        email_receipt: boolean;
        email_freeze_expiry: boolean;
        email_security_login: boolean;
        sms_due_alerts: boolean;
        marketing_updates: boolean;
    };
}

export default function Notifications({ preferences }: Props) {
    const { flash } = usePage().props as any;

    const { data, setData, patch, processing, recentlySuccessful } = useForm({
        ...preferences,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        patch('/settings/notifications', {
            preserveScroll: true,
        });
    };

    const toggle = (key: keyof typeof preferences) => {
        setData(key, !data[key]);
    };

    return (
        <>
            <Head title="Notification Preferences — FitForge" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Notification Channels & Telemetry"
                    description="Configure automated dispatch channels for digital passes, dues receipts, check-in audit logs, and security challenges."
                />

                {flash?.status && (
                    <div className="p-3.5 rounded-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flash.status}</span>
                    </div>
                )}

                <form onSubmit={submit} className="space-y-6">
                    {/* Operational Alerts */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-brand-gold" /> Facility & Pass Activity Alerts
                        </h4>

                        <div className="space-y-2.5">
                            <div className="p-3.5 rounded-[10px] bg-card border border-border flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    id="email_checkin"
                                    checked={data.email_checkin}
                                    onChange={() => toggle('email_checkin')}
                                    className="mt-0.5 rounded border-input text-amber-500 focus:ring-amber-500"
                                />
                                <div>
                                    <label htmlFor="email_checkin" className="text-xs font-bold text-foreground cursor-pointer">
                                        Kiosk Reception Check-In Notification
                                    </label>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">
                                        Receive an instant email confirmation each time your pass scans at the reception kiosk terminal.
                                    </p>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-[10px] bg-card border border-border flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    id="email_receipt"
                                    checked={data.email_receipt}
                                    onChange={() => toggle('email_receipt')}
                                    className="mt-0.5 rounded border-input text-amber-500 focus:ring-amber-500"
                                />
                                <div>
                                    <label htmlFor="email_receipt" className="text-xs font-bold text-foreground cursor-pointer">
                                        Itemized Tax Receipt & Payment Confirmations
                                    </label>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">
                                        Automatically dispatch a downloadable PDF receipt to your email whenever a payment is logged.
                                    </p>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-[10px] bg-card border border-border flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    id="email_freeze_expiry"
                                    checked={data.email_freeze_expiry}
                                    onChange={() => toggle('email_freeze_expiry')}
                                    className="mt-0.5 rounded border-input text-amber-500 focus:ring-amber-500"
                                />
                                <div>
                                    <label htmlFor="email_freeze_expiry" className="text-xs font-bold text-foreground cursor-pointer">
                                        Rule A Membership Freeze & Expiration Reminders
                                    </label>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">
                                        Get notified 3 days prior to your membership pass expiring or a temporary pass freeze lifting.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Security Alerts */}
                    <div className="space-y-3 pt-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <Shield className="w-3.5 h-3.5 text-brand-gold" /> Security & Account Safeguards
                        </h4>

                        <div className="p-3.5 rounded-[10px] bg-card border border-border flex items-start gap-3">
                            <input
                                type="checkbox"
                                id="email_security_login"
                                checked={data.email_security_login}
                                onChange={() => toggle('email_security_login')}
                                className="mt-0.5 rounded border-input text-amber-500 focus:ring-amber-500"
                            />
                            <div>
                                <label htmlFor="email_security_login" className="text-xs font-bold text-foreground cursor-pointer">
                                    New Device Sign-In Challenge Alerts
                                </label>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    Receive a security notice whenever your account is accessed from a new IP address or unrecognized browser.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                        <SquircleButton
                            type="submit"
                            variant="gold"
                            size="sm"
                            disabled={processing}
                            icon={Save}
                        >
                            {processing ? 'Saving...' : 'Save Notification Preferences'}
                        </SquircleButton>

                        {recentlySuccessful && (
                            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 animate-in fade-in">
                                <CheckCircle2 className="w-4 h-4" /> Preferences updated
                            </span>
                        )}
                    </div>
                </form>
            </div>
        </>
    );
}

Notifications.layout = {
    breadcrumbs: [
        {
            title: 'Notification preferences',
            href: '/settings/notifications',
        },
    ],
};
