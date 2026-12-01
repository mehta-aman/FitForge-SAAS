import React, { useState } from 'react';
import { useForm, router, Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    User,
    Building2,
    Calendar,
    Phone,
    Mail,
    CreditCard,
    Clock,
    Activity,
    Shield,
    Edit3,
    ArrowLeft,
    CheckCircle2,
    X,
} from 'lucide-react';

interface MemberDetail {
    id: number;
    name: string;
    email: string;
    phone?: string;
    gender?: string;
    birthdate?: string;
    status: string;
    gym_name: string;
    gym_id: number;
    member_code: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    fitness_goals?: string;
    created_at: string;
}

interface BookingItem {
    id: number;
    booking_number: string;
    package_name: string;
    status: string;
    start_date: string;
    expire_date: string;
    total_amount: number;
    balance_due: number;
}

interface AttendanceItem {
    id: number;
    check_in_time: string;
    check_out_time: string;
    method: string;
    status: string;
}

interface MemberShowProps {
    member: MemberDetail;
    bookings: BookingItem[];
    attendances: AttendanceItem[];
}

export default function MemberShow({ member, bookings, attendances }: MemberShowProps) {
    const [showEditModal, setShowEditModal] = useState(false);

    const form = useForm({
        name: member.name,
        email: member.email,
        phone: member.phone || '',
        status: member.status,
    });

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        form.put(`/super-admin/members/${member.id}`, {
            onSuccess: () => setShowEditModal(false),
        });
    };

    return (
        <SuperAdminLayout
            title={`Athlete: ${member.name}`}
            subtitle={`Member Code: ${member.member_code} • ${member.gym_name}`}
            breadcrumbs={[
                { label: 'Business Management', href: '/super-admin/gyms' },
                { label: 'All Gym Members', href: '/super-admin/members' },
                { label: member.name },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title={member.name}
                    subtitle={`Member Code: ${member.member_code} • ${member.gym_name}`}
                    icon={User}
                    backHref="/super-admin/members"
                    backLabel="Back to Member Directory"
                    badge={<StatusBadge status={member.status === 'active' ? 'active' : 'suspended'} label={member.status} />}
                    actions={
                        <SquircleButton
                            onClick={() => setShowEditModal(true)}
                            variant="gold"
                            size="sm"
                            icon={Edit3}
                        >
                            Edit Profile
                        </SquircleButton>
                    }
                />

                {/* Profile Overview Card */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <GlassCard className="p-6 md:col-span-1 space-y-4">
                        <div className="flex items-center gap-3 border-b border-border pb-4">
                            <div className="h-12 w-12 rounded-full bg-brand-gold/20 border border-brand-gold/30 flex items-center justify-center text-brand-gold font-bold text-lg">
                                {member.name.charAt(0)}
                            </div>
                            <div>
                                <h3 className="font-bold text-foreground text-base">{member.name}</h3>
                                <p className="text-xs font-mono text-brand-gold font-medium">{member.member_code}</p>
                            </div>
                        </div>

                        <div className="space-y-3 text-xs sm:text-sm text-foreground">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs">Status</span>
                                <StatusBadge
                                    status={member.status === 'active' ? 'active' : 'suspended'}
                                    label={member.status}
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs">Facility / Gym</span>
                                <span className="font-semibold text-foreground text-xs sm:text-sm">{member.gym_name}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs">Email</span>
                                <span className="text-foreground text-xs sm:text-sm">{member.email}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs">Phone</span>
                                <span className="text-foreground text-xs sm:text-sm">{member.phone || 'N/A'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground text-xs">Joined</span>
                                <span className="text-muted-foreground text-[11px] font-mono">{member.created_at}</span>
                            </div>
                        </div>

                        {member.emergency_contact_name && (
                            <div className="pt-3 border-t border-border space-y-1">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Emergency Contact</div>
                                <div className="text-xs sm:text-sm text-foreground">{member.emergency_contact_name} ({member.emergency_contact_phone || 'No phone'})</div>
                            </div>
                        )}
                    </GlassCard>

                    {/* Bookings & Membership Passes */}
                    <GlassCard className="p-6 md:col-span-2 space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <CreditCard className="h-4.5 w-4.5 text-brand-gold" />
                                <span>Membership Passes & Packages</span>
                            </h3>
                            <span className="text-[11px] text-muted-foreground font-mono">{bookings.length} Registered Passes</span>
                        </div>

                        <div className="space-y-3">
                            {bookings.length === 0 ? (
                                <p className="text-xs sm:text-sm text-muted-foreground py-6 text-center">No membership packages active or on record.</p>
                            ) : (
                                bookings.map((b) => (
                                    <div key={b.id} className="p-3 bg-muted/40 border border-border rounded-xl flex items-center justify-between">
                                        <div className="space-y-1">
                                            <div className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-2">
                                                {b.package_name}
                                                <span className="text-[11px] font-mono text-muted-foreground">#{b.booking_number}</span>
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                Valid: {b.start_date} → {b.expire_date}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs sm:text-sm font-bold text-foreground font-mono">₹{b.total_amount.toLocaleString()}</div>
                                            {b.balance_due > 0 ? (
                                                <div className="text-[11px] text-amber-500 font-medium">Due: ₹{b.balance_due.toLocaleString()}</div>
                                            ) : (
                                                <div className="text-[11px] text-emerald-500 font-medium">Paid in full</div>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Recent Floor Attendance */}
                        <div className="pt-4 border-t border-border space-y-3">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Clock className="h-4.5 w-4.5 text-brand-cyan" />
                                <span>Recent Floor Attendances</span>
                            </h3>

                            {attendances.length === 0 ? (
                                <p className="text-xs sm:text-sm text-muted-foreground py-4">No recorded gate check-ins.</p>
                            ) : (
                                <div className="divide-y divide-border max-h-48 overflow-y-auto">
                                    {attendances.map((a) => (
                                        <div key={a.id} className="py-2 flex items-center justify-between text-xs sm:text-sm">
                                            <div className="text-foreground">
                                                <span className="font-medium">{a.check_in_time}</span>
                                                <span className="text-muted-foreground ml-2">({a.method})</span>
                                            </div>
                                            <span className="text-muted-foreground font-mono text-[11px]">{a.check_out_time}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </GlassCard>
                </div>
            </div>

            {/* Edit Modal */}
            {showEditModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <GlassCard className="max-w-md w-full p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="font-bold text-foreground text-base">Edit Member Details</h3>
                            <button onClick={() => setShowEditModal(false)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-3.5">
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Full Name</label>
                                <input
                                    type="text"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-gold"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Email</label>
                                <input
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-gold"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Phone</label>
                                <input
                                    type="text"
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-gold"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Account Status</label>
                                <select
                                    value={form.data.status}
                                    onChange={(e) => form.setData('status', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-gold"
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                    <option value="suspended">Suspended</option>
                                </select>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-3">
                                <SquircleButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setShowEditModal(false)}
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton type="submit" variant="gold" size="sm" disabled={form.processing}>
                                    Save Changes
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            )}
        </SuperAdminLayout>
    );
}
