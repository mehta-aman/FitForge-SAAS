import React, { useState } from 'react';
import { useForm, router, Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    LifeBuoy,
    Building2,
    Send,
    Lock,
} from 'lucide-react';

interface ReplyItem {
    id: number;
    user_name: string;
    user_role: string;
    message: string;
    is_internal_note: boolean;
    created_at: string;
}

interface TicketDetail {
    id: number;
    ticket_number: string;
    subject: string;
    gym_name: string;
    gym_id: number;
    creator_name: string;
    creator_email?: string;
    category: string;
    priority: string;
    status: string;
    created_at: string;
    resolved_at?: string;
    replies: ReplyItem[];
}

interface TicketShowProps {
    ticket: TicketDetail;
}

export default function TicketShow({ ticket }: TicketShowProps) {
    const [isInternalNote, setIsInternalNote] = useState(false);

    const replyForm = useForm({
        message: '',
        is_internal_note: false,
    });

    const statusForm = useForm({
        status: ticket.status,
    });

    const handleSendReply = (e: React.FormEvent) => {
        e.preventDefault();
        replyForm.setData('is_internal_note', isInternalNote);
        replyForm.post(`/super-admin/customer/tickets/${ticket.id}/reply`, {
            onSuccess: () => {
                replyForm.reset();
                setIsInternalNote(false);
            },
        });
    };

    const handleUpdateStatus = (newStatus: string) => {
        statusForm.setData('status', newStatus);
        router.post(`/super-admin/customer/tickets/${ticket.id}/status`, {
            status: newStatus,
        });
    };

    return (
        <SuperAdminLayout
            title={`Ticket #${ticket.ticket_number}`}
            subtitle={ticket.subject}
            breadcrumbs={[
                { label: 'Customer Operations' },
                { label: 'Support Tickets', href: '/super-admin/customer/tickets' },
                { label: `#${ticket.ticket_number}` },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title={`Ticket #${ticket.ticket_number}`}
                    subtitle={ticket.subject}
                    icon={LifeBuoy}
                    backHref="/super-admin/customer/tickets"
                    backLabel="Back to Tickets Inbox"
                    actions={
                        <div className="flex items-center gap-2.5">
                            <span className="text-xs sm:text-sm text-muted-foreground font-medium">Status:</span>
                            <select
                                value={ticket.status}
                                onChange={(e) => handleUpdateStatus(e.target.value)}
                                className="bg-background border border-border rounded-lg px-3 py-1.5 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                            >
                                <option value="open">Open</option>
                                <option value="in_progress">In Progress</option>
                                <option value="resolved">Resolved</option>
                                <option value="closed">Closed</option>
                            </select>
                        </div>
                    }
                />

                {/* Main Content Layout */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Conversation thread */}
                    <div className="md:col-span-2 space-y-4">
                        <div className="space-y-3">
                            {ticket.replies.length === 0 ? (
                                <GlassCard className="p-8 text-center text-muted-foreground text-sm border border-border">
                                    No reply history yet. Be the first to respond below.
                                </GlassCard>
                            ) : (
                                ticket.replies.map((reply) => (
                                    <GlassCard
                                        key={reply.id}
                                        className={`p-5 space-y-2.5 border ${
                                            reply.is_internal_note
                                                ? 'bg-amber-500/5 border-amber-500/30'
                                                : 'border-border'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between text-xs sm:text-sm">
                                            <div className="flex items-center gap-2 font-semibold text-foreground">
                                                <span>{reply.user_name}</span>
                                                {reply.is_internal_note ? (
                                                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded font-mono font-medium">
                                                        <Lock className="h-3 w-3" /> Internal Note
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground font-normal capitalize">
                                                        ({reply.user_role})
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-xs text-muted-foreground">{reply.created_at}</span>
                                        </div>

                                        <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                                            {reply.message}
                                        </p>
                                    </GlassCard>
                                ))
                            )}
                        </div>

                        {/* Reply Composer */}
                        <GlassCard className="p-5 space-y-4 border border-border">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <span className="text-xs sm:text-sm font-semibold text-foreground">Reply to Inquiry</span>
                                <label className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground cursor-pointer font-medium">
                                    <input
                                        type="checkbox"
                                        checked={isInternalNote}
                                        onChange={(e) => setIsInternalNote(e.target.checked)}
                                        className="rounded bg-background border-border text-amber-500 focus:ring-amber-500/40 h-4 w-4"
                                    />
                                    <span>Private Internal Staff Note</span>
                                </label>
                            </div>

                            <form onSubmit={handleSendReply} className="space-y-4">
                                <textarea
                                    value={replyForm.data.message}
                                    onChange={(e) => replyForm.setData('message', e.target.value)}
                                    rows={4}
                                    placeholder={
                                        isInternalNote
                                            ? 'Write an internal staff observation (visible only to platform team)...'
                                            : 'Type your message to the gym administrator...'
                                    }
                                    className={`w-full bg-background border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-gold/40 ${
                                        isInternalNote ? 'border-amber-500/50' : 'border-border'
                                    }`}
                                    required
                                />

                                <div className="flex justify-end">
                                    <SquircleButton
                                        type="submit"
                                        variant={isInternalNote ? 'secondary' : 'primary'}
                                        size="md"
                                        disabled={replyForm.processing}
                                        icon={Send}
                                    >
                                        {replyForm.processing ? 'Submitting...' : (isInternalNote ? 'Save Internal Note' : 'Send Reply')}
                                    </SquircleButton>
                                </div>
                            </form>
                        </GlassCard>
                    </div>

                    {/* Ticket Metadata Sidebar */}
                    <GlassCard className="p-4 sm:p-5 md:col-span-1 space-y-4 h-fit border border-border">
                        <div className="border-b border-border pb-3">
                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Ticket Status</div>
                            <div className="mt-1">
                                <StatusBadge
                                    status={ticket.status === 'resolved' ? 'active' : ticket.status === 'open' ? 'pending' : 'active'}
                                    label={ticket.status.replace(/_/g, ' ')}
                                />
                            </div>
                        </div>

                        <div className="space-y-3.5 text-xs sm:text-sm">
                            <div>
                                <span className="text-[11px] text-muted-foreground uppercase tracking-wider block font-medium">Facility / Gym</span>
                                <span className="font-medium text-foreground flex items-center gap-1.5 mt-0.5">
                                    <Building2 className="h-3.5 w-3.5 text-brand-gold" />
                                    {ticket.gym_name}
                                </span>
                            </div>

                            <div>
                                <span className="text-[11px] text-muted-foreground uppercase tracking-wider block font-medium">Submitted By</span>
                                <span className="font-medium text-foreground mt-0.5 block">{ticket.creator_name}</span>
                                {ticket.creator_email && (
                                    <span className="text-[11px] text-muted-foreground">{ticket.creator_email}</span>
                                )}
                            </div>

                            <div>
                                <span className="text-[11px] text-muted-foreground uppercase tracking-wider block font-medium">Category</span>
                                <span className="font-medium text-foreground capitalize mt-0.5 block">{ticket.category}</span>
                            </div>

                            <div>
                                <span className="text-[11px] text-muted-foreground uppercase tracking-wider block font-medium">Priority</span>
                                <span className="font-medium capitalize mt-0.5 block">{ticket.priority}</span>
                            </div>

                            <div>
                                <span className="text-[11px] text-muted-foreground uppercase tracking-wider block font-medium">Opened</span>
                                <span className="text-muted-foreground mt-0.5 block font-mono text-[11px]">{ticket.created_at}</span>
                            </div>

                            {ticket.resolved_at && (
                                <div>
                                    <span className="text-[11px] text-muted-foreground uppercase tracking-wider block font-medium">Resolved At</span>
                                    <span className="text-emerald-500 font-medium mt-0.5 block font-mono text-[11px]">{ticket.resolved_at}</span>
                                </div>
                            )}
                        </div>
                    </GlassCard>
                </div>
            </div>
        </SuperAdminLayout>
    );
}
