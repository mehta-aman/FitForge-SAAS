import React, { useState, useEffect, useCallback } from 'react';
import {
    Users,
    UserPlus,
    Mail,
    Shield,
    RotateCw,
    Ban,
    CheckCircle2,
    Clock,
    AlertCircle,
    UserCheck,
    Briefcase,
    Crown,
    Trash2,
    Edit3,
    Check,
    X,
    Sparkles,
    ShieldAlert,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { SquircleButton } from '@/components/ui/squircle-button';

interface StaffMember {
    id: number;
    name: string;
    email: string;
    role: 'owner' | 'manager' | 'trainer' | 'floor_staff' | string;
    role_label: string;
    status: 'approved' | 'pending' | 'inactive' | 'suspended' | 'rejected' | string;
    global_approval_status: 'approved' | 'pending' | 'rejected' | string;
    job_title: string;
    hire_date: string | null;
    is_owner: boolean;
    can_edit: boolean;
    can_deactivate: boolean;
    can_approve: boolean;
}

interface FacilityInvitationItem {
    id: number;
    uuid: string;
    email: string;
    role: string;
    role_label: string;
    status: string;
    is_expired: boolean;
    expires_at: string | null;
    inviter_name: string;
    created_at: string | null;
    can_resend: boolean;
    can_revoke: boolean;
}

interface FacilityStaffTabProps {
    currentUserRole: string;
    facilityName?: string;
}

export function FacilityStaffTab({ currentUserRole, facilityName }: FacilityStaffTabProps) {
    const [staff, setStaff] = useState<StaffMember[]>([]);
    const [invitations, setInvitations] = useState<FacilityInvitationItem[]>([]);
    const [callerIsOwner, setCallerIsOwner] = useState<boolean>(currentUserRole === 'owner');
    const [loading, setLoading] = useState<boolean>(true);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    // Modals state
    const [inviteModalOpen, setInviteModalOpen] = useState<boolean>(false);
    const [inviteEmail, setInviteEmail] = useState<string>('');
    const [inviteRole, setInviteRole] = useState<string>(currentUserRole === 'owner' ? 'trainer' : 'floor_staff');
    const [inviteJobTitle, setInviteJobTitle] = useState<string>('');
    const [submittingInvite, setSubmittingInvite] = useState<boolean>(false);

    // Edit Role state
    const [editTarget, setEditTarget] = useState<StaffMember | null>(null);
    const [editRole, setEditRole] = useState<string>('trainer');
    const [editJobTitle, setEditJobTitle] = useState<string>('');
    const [submittingEdit, setSubmittingEdit] = useState<boolean>(false);

    // Deactivate state
    const [deactivateTarget, setDeactivateTarget] = useState<StaffMember | null>(null);
    const [submittingDeactivate, setSubmittingDeactivate] = useState<boolean>(false);

    // Approve state
    const [approveTarget, setApproveTarget] = useState<StaffMember | null>(null);
    const [submittingApprove, setSubmittingApprove] = useState<boolean>(false);

    // Action in progress tracking
    const [actionId, setActionId] = useState<string | null>(null);

    const getCsrfToken = () => {
        return (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';
    };

    const fetchStaffData = useCallback(async () => {
        try {
            setLoading(true);
            const [staffRes, invRes] = await Promise.all([
                fetch('/api/facility/staff', {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                }),
                fetch('/api/facility/invitations', {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                }),
            ]);

            if (staffRes.ok) {
                const staffJson = await staffRes.json();
                setStaff(staffJson.staff || []);
                if (staffJson.caller_is_owner !== undefined) {
                    setCallerIsOwner(staffJson.caller_is_owner);
                }
            }

            if (invRes.ok) {
                const invJson = await invRes.json();
                setInvitations(invJson.invitations || []);
            }
        } catch (err: any) {
            console.error('Failed to load facility staff:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStaffData();
    }, [fetchStaffData]);

    const handleSendInvitation = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmittingInvite(true);
        setFeedback(null);

        try {
            const res = await fetch('/api/facility/invitations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    email: inviteEmail,
                    role: inviteRole,
                    metadata: inviteJobTitle ? { job_title: inviteJobTitle } : null,
                }),
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setFeedback({ type: 'success', message: data.message || 'Invitation sent successfully.' });
                setInviteModalOpen(false);
                setInviteEmail('');
                setInviteJobTitle('');
                fetchStaffData();
            } else {
                setFeedback({ type: 'error', message: data.message || 'Failed to dispatch invitation.' });
            }
        } catch (err: any) {
            setFeedback({ type: 'error', message: err.message || 'Network error occurred.' });
        } finally {
            setSubmittingInvite(false);
        }
    };

    const handleResendInvitation = async (uuid: string) => {
        setActionId(`resend-${uuid}`);
        setFeedback(null);

        try {
            const res = await fetch(`/api/facility/invitations/${uuid}/resend`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setFeedback({ type: 'success', message: data.message || 'Invitation resent successfully.' });
                fetchStaffData();
            } else {
                setFeedback({ type: 'error', message: data.message || 'Failed to resend invitation.' });
            }
        } catch (err: any) {
            setFeedback({ type: 'error', message: err.message || 'Network error.' });
        } finally {
            setActionId(null);
        }
    };

    const handleRevokeInvitation = async (uuid: string) => {
        if (!confirm('Are you sure you want to revoke this pending staff invitation?')) return;

        setActionId(`revoke-${uuid}`);
        setFeedback(null);

        try {
            const res = await fetch(`/api/facility/invitations/${uuid}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setFeedback({ type: 'success', message: data.message || 'Invitation revoked.' });
                fetchStaffData();
            } else {
                setFeedback({ type: 'error', message: data.message || 'Failed to revoke invitation.' });
            }
        } catch (err: any) {
            setFeedback({ type: 'error', message: err.message || 'Network error.' });
        } finally {
            setActionId(null);
        }
    };

    const handleUpdateStaff = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editTarget) return;

        setSubmittingEdit(true);
        setFeedback(null);

        try {
            const res = await fetch(`/api/facility/staff/${editTarget.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    role: editRole,
                    job_title: editJobTitle,
                }),
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setFeedback({ type: 'success', message: data.message || 'Staff member updated.' });
                setEditTarget(null);
                fetchStaffData();
            } else {
                setFeedback({ type: 'error', message: data.message || 'Failed to update staff member.' });
            }
        } catch (err: any) {
            setFeedback({ type: 'error', message: err.message || 'Network error.' });
        } finally {
            setSubmittingEdit(false);
        }
    };

    const handleDeactivateStaff = async () => {
        if (!deactivateTarget) return;

        setSubmittingDeactivate(true);
        setFeedback(null);

        try {
            const res = await fetch(`/api/facility/staff/${deactivateTarget.id}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setFeedback({ type: 'success', message: data.message || 'Staff member deactivated.' });
                setDeactivateTarget(null);
                fetchStaffData();
            } else {
                setFeedback({ type: 'error', message: data.message || 'Failed to deactivate staff member.' });
            }
        } catch (err: any) {
            setFeedback({ type: 'error', message: err.message || 'Network error.' });
        } finally {
            setSubmittingDeactivate(false);
        }
    };

    const handleApproveStaff = async () => {
        if (!approveTarget) return;

        setSubmittingApprove(true);
        setFeedback(null);

        try {
            const res = await fetch(`/api/facility/staff/${approveTarget.id}/approve`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setFeedback({ type: 'success', message: data.message || 'Staff application approved.' });
                setApproveTarget(null);
                fetchStaffData();
            } else {
                setFeedback({ type: 'error', message: data.message || 'Failed to approve staff application.' });
            }
        } catch (err: any) {
            setFeedback({ type: 'error', message: err.message || 'Network error.' });
        } finally {
            setSubmittingApprove(false);
        }
    };

    const getRoleBadge = (role: string, isOwner: boolean) => {
        if (isOwner || role === 'owner') {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-red/15 text-brand-red border border-brand-red/30">
                    <Crown className="w-3 h-3" /> Facility Owner
                </span>
            );
        }
        if (role === 'manager') {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
                    <Shield className="w-3 h-3" /> Facility Manager
                </span>
            );
        }
        if (role === 'trainer') {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    <UserCheck className="w-3 h-3" /> Fitness Trainer
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                <Briefcase className="w-3 h-3" /> Floor Staff
            </span>
        );
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'approved':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <Check className="w-3 h-3" /> Active
                    </span>
                );
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Clock className="w-3 h-3" /> Pending Review
                    </span>
                );
            case 'inactive':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20">
                        <Ban className="w-3 h-3" /> Inactive
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-border">
                        {status}
                    </span>
                );
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-300">
            {/* Header / Actions Banner */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-[20px] border border-border/80 bg-card p-6 shadow-sm">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
                            <Users className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-brand-red">
                            Staff & Delegated Administration
                        </span>
                    </div>
                    <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground font-mono">
                        Facility Team & Permissions
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Manage trainers, floor staff, and managers assigned to this facility. Enforces multi-tenant isolation and role delegation boundaries.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <SquircleButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => fetchStaffData()}
                        disabled={loading}
                        icon={RotateCw}
                    >
                        <span>Refresh</span>
                    </SquircleButton>

                    <SquircleButton
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => {
                            setInviteModalOpen(true);
                            setFeedback(null);
                        }}
                        icon={UserPlus}
                    >
                        <span>Invite Staff Member</span>
                    </SquircleButton>
                </div>
            </div>

            {/* Feedback alert */}
            {feedback && (
                <div
                    className={`flex items-start gap-3 p-4 rounded-[14px] border ${
                        feedback.type === 'success'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                            : 'bg-destructive/10 border-destructive/30 text-destructive'
                    }`}
                >
                    {feedback.type === 'success' ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-destructive" />
                    )}
                    <div className="flex-1 text-sm font-medium">{feedback.message}</div>
                    <button
                        type="button"
                        onClick={() => setFeedback(null)}
                        className="text-muted-foreground hover:text-foreground"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Staff Roster Table */}
            <div className="rounded-[20px] border border-border/80 bg-card overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-border/80 flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-bold text-foreground">Active Staff Roster</h3>
                        <p className="text-xs text-muted-foreground">
                            {staff.length} staff member{staff.length === 1 ? '' : 's'} registered in {facilityName || 'this facility'}.
                        </p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground border-b border-border/80 uppercase">
                            <tr>
                                <th className="px-6 py-3.5">Staff Member</th>
                                <th className="px-6 py-3.5">Role</th>
                                <th className="px-6 py-3.5">Designation</th>
                                <th className="px-6 py-3.5">Facility Access</th>
                                <th className="px-6 py-3.5">Platform Status</th>
                                <th className="px-6 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {loading && staff.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-sm text-muted-foreground">
                                        <div className="flex items-center justify-center gap-2">
                                            <RotateCw className="w-4 h-4 animate-spin text-brand-red" />
                                            <span>Loading team directory...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : staff.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-sm text-muted-foreground">
                                        No staff members found. Click "Invite Staff Member" above to add team members.
                                    </td>
                                </tr>
                            ) : (
                                staff.map((member) => (
                                    <tr key={member.id} className="hover:bg-muted/20 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted font-bold text-xs uppercase text-foreground">
                                                    {member.name.slice(0, 2)}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-foreground flex items-center gap-1.5">
                                                        <span>{member.name}</span>
                                                        {member.is_owner && (
                                                            <span className="text-[10px] text-brand-red font-bold uppercase tracking-wider">
                                                                (Owner)
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">{member.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {getRoleBadge(member.role, member.is_owner)}
                                        </td>
                                        <td className="px-6 py-4 text-xs font-medium text-foreground">
                                            {member.job_title}
                                        </td>
                                        <td className="px-6 py-4">
                                            {getStatusBadge(member.status)}
                                        </td>
                                        <td className="px-6 py-4">
                                            {member.global_approval_status === 'approved' ? (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                                    <Check className="w-3 h-3" /> Approved
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400" title="Awaiting Platform Super-Admin Verification">
                                                    <Clock className="w-3 h-3" /> Awaiting Global
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                {member.can_approve && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setApproveTarget(member)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-[8px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 transition-colors"
                                                        title="Approve Membership Application"
                                                    >
                                                        <Check className="w-3 h-3" />
                                                        <span>Approve</span>
                                                    </button>
                                                )}

                                                {member.can_edit && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditTarget(member);
                                                            setEditRole(member.role);
                                                            setEditJobTitle(member.job_title);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[8px] border border-border bg-background hover:bg-muted transition-colors"
                                                        title="Modify Staff Role & Designation"
                                                    >
                                                        <Edit3 className="w-3 h-3" />
                                                        <span>Edit</span>
                                                    </button>
                                                )}

                                                {member.can_deactivate && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeactivateTarget(member)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[8px] border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors"
                                                        title="Deactivate Staff Membership"
                                                    >
                                                        <Ban className="w-3 h-3" />
                                                        <span>Deactivate</span>
                                                    </button>
                                                )}

                                                {!member.can_edit && !member.can_deactivate && !member.can_approve && (
                                                    <span className="text-xs text-muted-foreground italic px-2">
                                                        Protected
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pending Invitations Section */}
            <div className="rounded-[20px] border border-border/80 bg-card overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-border/80 flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-bold text-foreground">Pending & Issued Invitations</h3>
                        <p className="text-xs text-muted-foreground">
                            Cryptographically dispatched staff invitations. Tokens are never exposed in plaintext.
                        </p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground border-b border-border/80 uppercase">
                            <tr>
                                <th className="px-6 py-3.5">Recipient Email</th>
                                <th className="px-6 py-3.5">Assigned Role</th>
                                <th className="px-6 py-3.5">Status</th>
                                <th className="px-6 py-3.5">Invited By</th>
                                <th className="px-6 py-3.5">Expires</th>
                                <th className="px-6 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {invitations.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-sm text-muted-foreground">
                                        No outstanding invitations for this facility.
                                    </td>
                                </tr>
                            ) : (
                                invitations.map((inv) => (
                                    <tr key={inv.id} className="hover:bg-muted/20 transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs font-semibold text-foreground">
                                            {inv.email}
                                        </td>
                                        <td className="px-6 py-4">
                                            {getRoleBadge(inv.role, false)}
                                        </td>
                                        <td className="px-6 py-4">
                                            {inv.status === 'pending' && !inv.is_expired ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                                    <Clock className="w-3 h-3" /> Pending
                                                </span>
                                            ) : inv.status === 'accepted' ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                                    <Check className="w-3 h-3" /> Accepted
                                                </span>
                                            ) : inv.status === 'revoked' ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20">
                                                    <X className="w-3 h-3" /> Revoked
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                                                    <AlertCircle className="w-3 h-3" /> Expired
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-xs text-muted-foreground">
                                            {inv.inviter_name}
                                        </td>
                                        <td className="px-6 py-4 text-xs text-muted-foreground">
                                            {inv.expires_at ? new Date(inv.expires_at).toLocaleDateString() : '—'}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {inv.can_resend && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleResendInvitation(inv.uuid)}
                                                        disabled={actionId === `resend-${inv.uuid}`}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[8px] border border-border bg-background hover:bg-muted transition-colors disabled:opacity-50"
                                                        title="Rotate Token & Resend Email"
                                                    >
                                                        <RotateCw className={`w-3 h-3 ${actionId === `resend-${inv.uuid}` ? 'animate-spin' : ''}`} />
                                                        <span>Resend</span>
                                                    </button>
                                                )}

                                                {inv.can_revoke && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRevokeInvitation(inv.uuid)}
                                                        disabled={actionId === `revoke-${inv.uuid}`}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[8px] border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                                                        title="Revoke Invitation"
                                                    >
                                                        <Ban className="w-3 h-3" />
                                                        <span>Revoke</span>
                                                    </button>
                                                )}

                                                {!inv.can_resend && !inv.can_revoke && (
                                                    <span className="text-xs text-muted-foreground">—</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL 1: INVITE STAFF MEMBER */}
            {inviteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="w-full max-w-lg rounded-[24px] border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between pb-4 border-b border-border">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
                                    <UserPlus className="h-4 w-4" />
                                </span>
                                <div>
                                    <h3 className="text-lg font-bold text-foreground">Invite Staff Member</h3>
                                    <p className="text-xs text-muted-foreground">
                                        Send a secure, cryptographically signed invitation email.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInviteModalOpen(false)}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSendInvitation} className="mt-5 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-foreground mb-1.5">
                                    Staff Email Address <span className="text-destructive">*</span>
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={inviteEmail}
                                    onChange={(e) => setInviteEmail(e.target.value)}
                                    placeholder="coach.john@example.com"
                                    className="w-full rounded-[12px] border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-red/50 focus:border-brand-red"
                                />
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Canonicalized automatically: trimmed, lowercased, and validated against internal whitespace.
                                </p>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-foreground mb-1.5">
                                    Authorized Role <span className="text-destructive">*</span>
                                </label>
                                <select
                                    value={inviteRole}
                                    onChange={(e) => setInviteRole(e.target.value)}
                                    className="w-full rounded-[12px] border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-red/50 focus:border-brand-red"
                                >
                                    {callerIsOwner && (
                                        <option value="manager">Facility Manager (Operational Management)</option>
                                    )}
                                    <option value="trainer">Fitness Trainer (Client Coaching & Workouts)</option>
                                    <option value="floor_staff">Floor Staff (Desk & Front Attendance)</option>
                                </select>
                                {!callerIsOwner && (
                                    <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                                        Note: Facility Managers may invite trainers and floor staff only.
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-foreground mb-1.5">
                                    Designation / Job Title (Optional)
                                </label>
                                <input
                                    type="text"
                                    value={inviteJobTitle}
                                    onChange={(e) => setInviteJobTitle(e.target.value)}
                                    placeholder="e.g. Senior CrossFit Specialist"
                                    className="w-full rounded-[12px] border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-red/50 focus:border-brand-red"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => setInviteModalOpen(false)}
                                    disabled={submittingInvite}
                                    className="px-4 py-2 text-xs font-semibold rounded-[12px] border border-border hover:bg-muted transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submittingInvite}
                                    className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-[12px] bg-brand-red text-white shadow-sm hover:bg-brand-red-hover transition-all disabled:opacity-50"
                                >
                                    {submittingInvite ? (
                                        <>
                                            <RotateCw className="w-3.5 h-3.5 animate-spin" />
                                            <span>Dispatching...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Mail className="w-3.5 h-3.5" />
                                            <span>Send Invitation Email</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: EDIT ROLE & DESIGNATION */}
            {editTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="w-full max-w-lg rounded-[24px] border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between pb-4 border-b border-border">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
                                    <Edit3 className="h-4 w-4" />
                                </span>
                                <div>
                                    <h3 className="text-lg font-bold text-foreground">Modify Staff Role</h3>
                                    <p className="text-xs text-muted-foreground">{editTarget.name} ({editTarget.email})</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditTarget(null)}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUpdateStaff} className="mt-5 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-foreground mb-1.5">
                                    Role Assignment <span className="text-destructive">*</span>
                                </label>
                                <select
                                    value={editRole}
                                    onChange={(e) => setEditRole(e.target.value)}
                                    className="w-full rounded-[12px] border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-red/50 focus:border-brand-red"
                                >
                                    <option value="manager">Facility Manager</option>
                                    <option value="trainer">Fitness Trainer</option>
                                    <option value="floor_staff">Floor Staff</option>
                                </select>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    Changes take effect immediately and flush Spatie permission team caches.
                                </p>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-foreground mb-1.5">
                                    Job Title / Designation
                                </label>
                                <input
                                    type="text"
                                    value={editJobTitle}
                                    onChange={(e) => setEditJobTitle(e.target.value)}
                                    placeholder="e.g. Head Trainer"
                                    className="w-full rounded-[12px] border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-red/50 focus:border-brand-red"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => setEditTarget(null)}
                                    disabled={submittingEdit}
                                    className="px-4 py-2 text-xs font-semibold rounded-[12px] border border-border hover:bg-muted transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submittingEdit}
                                    className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-[12px] bg-brand-red text-white shadow-sm hover:bg-brand-red-hover transition-all disabled:opacity-50"
                                >
                                    {submittingEdit ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: DEACTIVATE CONFIRMATION */}
            {deactivateTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="w-full max-w-md rounded-[24px] border border-destructive/40 bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
                                <ShieldAlert className="h-5 w-5" />
                            </span>
                            <div>
                                <h3 className="text-lg font-bold text-foreground">Deactivate Staff Access</h3>
                                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                                    Are you sure you want to deactivate <span className="font-semibold text-foreground">{deactivateTarget.name}</span>?
                                    Their operational access to this facility will be suspended immediately. Historical logs, client profiles, and records are safely preserved non-destructively.
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setDeactivateTarget(null)}
                                disabled={submittingDeactivate}
                                className="px-4 py-2 text-xs font-semibold rounded-[12px] border border-border hover:bg-muted transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleDeactivateStaff}
                                disabled={submittingDeactivate}
                                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-[12px] bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 transition-all disabled:opacity-50"
                            >
                                {submittingDeactivate ? 'Deactivating...' : 'Confirm Deactivation'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 4: APPROVE APPLICATION CONFIRMATION */}
            {approveTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="w-full max-w-md rounded-[24px] border border-emerald-500/40 bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                <UserCheck className="h-5 w-5" />
                            </span>
                            <div>
                                <h3 className="text-lg font-bold text-foreground">Approve Staff Application</h3>
                                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                                    Approve <span className="font-semibold text-foreground">{approveTarget.name}</span>'s membership application as <span className="font-semibold text-foreground">{approveTarget.job_title}</span>.
                                    Note: If their platform account is pending super-admin verification, operational access will be granted once global platform approval completes.
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setApproveTarget(null)}
                                disabled={submittingApprove}
                                className="px-4 py-2 text-xs font-semibold rounded-[12px] border border-border hover:bg-muted transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleApproveStaff}
                                disabled={submittingApprove}
                                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-[12px] bg-emerald-600 text-white shadow-sm hover:bg-emerald-500 transition-all disabled:opacity-50"
                            >
                                {submittingApprove ? 'Approving...' : 'Approve Application'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
