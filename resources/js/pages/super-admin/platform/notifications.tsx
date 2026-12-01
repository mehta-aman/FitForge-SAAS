import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Bell,
    Mail,
    Save,
} from 'lucide-react';

interface NotificationTemplate {
    subject: string;
    body: string;
}

interface NotificationsProps {
    templates: Record<string, NotificationTemplate>;
}

export default function NotificationTemplates({ templates }: NotificationsProps) {
    const [selectedKey, setSelectedKey] = useState<string>(Object.keys(templates)[0] || 'welcome_member');

    const form = useForm({
        template_key: selectedKey,
        subject: templates[selectedKey]?.subject || '',
        body: templates[selectedKey]?.body || '',
    });

    const handleSelect = (key: string) => {
        setSelectedKey(key);
        form.setData({
            template_key: key,
            subject: templates[key]?.subject || '',
            body: templates[key]?.body || '',
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/super-admin/platform/notifications');
    };

    const templateLabels: Record<string, string> = {
        welcome_member: 'Athlete Welcome & Pass Activation',
        invoice_paid: 'SaaS Payment Receipt & Confirmation',
        membership_expiring: 'Membership Pass Expiration Reminder',
    };

    return (
        <SuperAdminLayout
            title="Notification Templates"
            subtitle="Configure automated email, SMS, and in-app alert templates with dynamic placeholders"
            breadcrumbs={[
                { label: 'Platform Management' },
                { label: 'Notification Templates' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Notification Templates"
                    subtitle="Configure automated email, SMS, and in-app alert templates with dynamic placeholders"
                    icon={Bell}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Template List */}
                    <GlassCard className="p-4 space-y-2 md:col-span-1 border border-border">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 px-2">
                            System Event Triggers
                        </h3>
                        <div className="space-y-1">
                            {Object.keys(templates).map((key) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => handleSelect(key)}
                                    className={`w-full text-left p-2.5 rounded-lg text-xs font-medium transition-all flex items-center justify-between ${
                                        selectedKey === key
                                            ? 'bg-brand-gold/15 text-brand-gold border border-brand-gold/40 shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent'
                                    }`}
                                >
                                    <span>{templateLabels[key] || key}</span>
                                    <Mail className="h-4 w-4 shrink-0" />
                                </button>
                            ))}
                        </div>
                    </GlassCard>

                    {/* Template Editor */}
                    <GlassCard className="p-6 md:col-span-2 space-y-5 border border-border">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                                <h3 className="font-bold text-foreground text-sm">
                                    {templateLabels[selectedKey] || selectedKey}
                                </h3>
                                <p className="text-xs text-muted-foreground">Automated transactional notification trigger</p>
                            </div>
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                                {selectedKey}
                            </span>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Subject Line</label>
                                <input
                                    type="text"
                                    value={form.data.subject}
                                    onChange={(e) => form.setData('subject', e.target.value)}
                                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Message Body (Markdown / Plain Text)</label>
                                <textarea
                                    value={form.data.body}
                                    onChange={(e) => form.setData('body', e.target.value)}
                                    rows={8}
                                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-brand-gold/40 leading-relaxed"
                                    required
                                />
                            </div>

                            <div className="p-3 bg-muted/40 border border-border rounded-xl text-xs text-muted-foreground space-y-1.5">
                                <span className="font-semibold text-foreground">Available Dynamic Placeholders:</span>
                                <div className="font-mono text-[11px] text-brand-gold flex flex-wrap gap-2 pt-0.5">
                                    <span className="bg-background px-2 py-0.5 rounded border border-border">{'{{name}}'}</span>
                                    <span className="bg-background px-2 py-0.5 rounded border border-border">{'{{gym_name}}'}</span>
                                    <span className="bg-background px-2 py-0.5 rounded border border-border">{'{{owner_name}}'}</span>
                                    <span className="bg-background px-2 py-0.5 rounded border border-border">{'{{amount}}'}</span>
                                    <span className="bg-background px-2 py-0.5 rounded border border-border">{'{{days}}'}</span>
                                </div>
                            </div>

                            <div className="flex justify-end pt-2">
                                <SquircleButton type="submit" variant="primary" size="sm" disabled={form.processing} icon={Save}>
                                    {form.processing ? 'Saving...' : 'Save Template'}
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            </div>
        </SuperAdminLayout>
    );
}
