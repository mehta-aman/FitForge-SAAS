import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    ShieldCheck,
    UserPlus,
    X,
} from 'lucide-react';

interface AdminUser {
    id: number;
    name: string;
    email: string;
    phone?: string;
    status: string;
    created_at: string;
    last_active: string;
}

interface AdministratorsProps {
    administrators: AdminUser[];
}

export default function PlatformAdministrators({ administrators }: AdministratorsProps) {
    const [showModal, setShowModal] = useState(false);

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
    });

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/super-admin/security/administrators', {
            onSuccess: () => {
                setShowModal(false);
                form.reset();
            },
        });
    };

    const handleToggleStatus = (admin: AdminUser) => {
        if (confirm(`Toggle status for administrator ${admin.name}?`)) {
            router.post(`/super-admin/security/administrators/${admin.id}/toggle`);
        }
    };

    return (
        <SuperAdminLayout
            title="Platform Administrators"
            subtitle="Operators with global platform super-administrator privileges and system control"
            breadcrumbs={[
                { label: 'Security & System' },
                { label: 'Platform Administrators' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Platform Administrators"
                    subtitle="Operators with global platform super-administrator privileges and system control"
                    icon={ShieldCheck}
                    actions={
                        <SquircleButton onClick={() => setShowModal(true)} variant="primary" size="md" icon={UserPlus}>
                            Provision Platform Admin
                        </SquircleButton>
                    }
                />

                <div className="flex items-center justify-between bg-muted/30 border border-border/60 rounded-xl px-4 py-3">
                    <p className="text-xs sm:text-sm text-muted-foreground">
                        {administrators.length} designated Platform Super Administrators with root platform authority.
                    </p>
                    <span className="text-xs font-mono text-brand-gold font-medium">Root Access Tier</span>
                </div>

                <GlassCard className="overflow-hidden border border-border">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm text-foreground">
                            <thead className="bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
                                <tr>
                                    <th className="py-2.5 px-4 font-semibold">Administrator</th>
                                    <th className="py-2.5 px-4 font-semibold">Contact</th>
                                    <th className="py-2.5 px-4 font-semibold">Authority</th>
                                    <th className="py-2.5 px-4 font-semibold">Status</th>
                                    <th className="py-2.5 px-4 font-semibold">Last Active</th>
                                    <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {administrators.map((admin) => (
                                    <tr key={admin.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="py-2.5 px-4">
                                            <div className="font-medium text-foreground flex items-center gap-2 text-xs sm:text-sm">
                                                <div className="h-7 w-7 rounded-full bg-brand-gold/15 text-brand-gold font-semibold flex items-center justify-center text-xs">
                                                    {admin.name.charAt(0)}
                                                </div>
                                                {admin.name}
                                            </div>
                                        </td>
                                        <td className="py-2.5 px-4 text-xs">
                                            <div className="text-foreground font-mono">{admin.email}</div>
                                            <div className="text-[11px] text-muted-foreground">{admin.phone || 'No phone'}</div>
                                        </td>
                                        <td className="py-2.5 px-4">
                                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-brand-gold bg-brand-gold/10 px-2 py-0.5 rounded-md border border-brand-gold/30">
                                                <ShieldCheck className="h-3 w-3" />
                                                super_admin
                                            </span>
                                        </td>
                                        <td className="py-2.5 px-4">
                                            <StatusBadge
                                                status={admin.status === 'active' ? 'active' : 'suspended'}
                                                label={admin.status}
                                            />
                                        </td>
                                        <td className="py-2.5 px-4 text-xs text-muted-foreground">
                                            {admin.last_active}
                                        </td>
                                        <td className="py-2.5 px-4 text-right">
                                            <button
                                                onClick={() => handleToggleStatus(admin)}
                                                className="px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80 rounded-md transition-colors"
                                            >
                                                {admin.status === 'active' ? 'Suspend' : 'Reactivate'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </GlassCard>
            </div>

            {/* Create Admin Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
                    <GlassCard className="max-w-md w-full p-6 space-y-4 border border-border shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="font-semibold text-base text-foreground">Provision Super Administrator</h3>
                            <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground p-1">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Full Name</label>
                                <input
                                    type="text"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email</label>
                                <input
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Phone</label>
                                <input
                                    type="text"
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                    className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-muted-foreground mb-1.5">Initial Password</label>
                                <input
                                    type="password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                                    required
                                    minLength={8}
                                />
                            </div>

                            <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    Cancel
                                </button>
                                <SquircleButton type="submit" variant="primary" size="md" disabled={form.processing}>
                                    {form.processing ? 'Provisioning...' : 'Provision Account'}
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            )}
        </SuperAdminLayout>
    );
}
