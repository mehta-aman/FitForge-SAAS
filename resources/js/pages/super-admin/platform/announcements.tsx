import React from 'react';
import { useForm } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Megaphone,
    Save,
    Trash2,
} from 'lucide-react';

interface AnnouncementData {
    message?: string;
    type?: string;
    expires_at?: string;
    updated_at?: string;
}

interface AnnouncementsProps {
    announcement: AnnouncementData | null;
}

export default function PlatformAnnouncements({ announcement }: AnnouncementsProps) {
    const form = useForm({
        message: announcement?.message || '',
        type: announcement?.type || 'info',
        expires_at: announcement?.expires_at ? announcement.expires_at.slice(0, 16) : '',
        active: !!announcement?.message,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/super-admin/platform/announcements');
    };

    const handleClear = () => {
        form.setData({
            message: '',
            type: 'info',
            expires_at: '',
            active: false,
        });
    };

    return (
        <SuperAdminLayout
            title="Platform Announcements & Broadcasts"
            subtitle="Display system-wide banners across all tenant gym portals and member applications"
            breadcrumbs={[
                { label: 'Platform Management' },
                { label: 'Platform Announcements' },
            ]}
        >
            <div className="space-y-6 max-w-4xl">
                <SuperAdminPageHeader
                    title="Platform Announcements & Broadcasts"
                    subtitle="Display system-wide banners across all tenant gym portals and member applications"
                    icon={Megaphone}
                />

                {/* Live Preview */}
                <GlassCard className="p-5 sm:p-6 space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Live Broadcast Banner Preview
                    </h3>
                    {form.data.active && form.data.message ? (
                        <div
                            className={`p-4 sm:p-5 rounded-xl border flex items-start gap-3 transition-colors ${
                                form.data.type === 'critical'
                                    ? 'bg-rose-500/15 border-rose-500/30 text-rose-300 dark:text-rose-200'
                                    : form.data.type === 'warning'
                                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 dark:text-amber-200'
                                    : form.data.type === 'scheduled_maintenance'
                                    ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300 dark:text-indigo-200'
                                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 dark:text-emerald-200'
                            }`}
                        >
                            <Megaphone className="h-5 w-5 shrink-0 mt-0.5" />
                            <div className="space-y-1">
                                <div className="text-xs font-semibold uppercase tracking-wide">
                                    Platform Notice: {form.data.type.replace(/_/g, ' ')}
                                </div>
                                <div className="text-sm font-medium">{form.data.message}</div>
                                {form.data.expires_at && (
                                    <div className="text-xs opacity-75">
                                        Valid until: {new Date(form.data.expires_at).toLocaleString()}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="p-6 rounded-xl border border-dashed border-border text-center text-xs sm:text-sm text-muted-foreground">
                            No active announcement banner currently broadcasted.
                        </div>
                    )}
                </GlassCard>

                {/* Edit Form */}
                <GlassCard className="p-6 space-y-5">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-border">
                            <label className="text-sm font-bold text-foreground">Broadcast Configuration</label>
                            <label className="flex items-center gap-2 text-xs text-foreground font-medium cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.data.active}
                                    onChange={(e) => form.setData('active', e.target.checked)}
                                    className="rounded bg-background border-border text-brand-gold focus:ring-brand-gold/40 h-4 w-4"
                                />
                                Enable Platform Banner
                            </label>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Banner Type / Severity</label>
                            <select
                                value={form.data.type}
                                onChange={(e) => form.setData('type', e.target.value)}
                                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                            >
                                <option value="info">Information (Emerald)</option>
                                <option value="warning">Warning / Notice (Amber)</option>
                                <option value="critical">Critical Outage / Alert (Rose)</option>
                                <option value="scheduled_maintenance">Scheduled Maintenance (Indigo)</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Broadcast Message</label>
                            <textarea
                                value={form.data.message}
                                onChange={(e) => form.setData('message', e.target.value)}
                                rows={3}
                                placeholder="e.g. FitForge scheduled maintenance on Sunday 2:00 AM - 4:00 AM IST. All services will remain uninterrupted..."
                                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Expiration Timestamp (Optional)</label>
                            <input
                                type="datetime-local"
                                value={form.data.expires_at}
                                onChange={(e) => form.setData('expires_at', e.target.value)}
                                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                            />
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-border">
                            <button
                                type="button"
                                onClick={handleClear}
                                className="text-xs text-rose-500 hover:text-rose-400 flex items-center gap-1.5 font-medium transition-colors"
                            >
                                <Trash2 className="h-4 w-4" />
                                Clear / Deactivate Banner
                            </button>

                            <SquircleButton type="submit" variant="primary" size="sm" disabled={form.processing} icon={Save}>
                                {form.processing ? 'Publishing...' : 'Publish Broadcast'}
                            </SquircleButton>
                        </div>
                    </form>
                </GlassCard>
            </div>
        </SuperAdminLayout>
    );
}
