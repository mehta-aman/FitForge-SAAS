import React, { useState, useMemo } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable } from '@/components/ui/data-table';
import { router } from '@inertiajs/react';
import {
    Activity,
    Zap,
    Users,
    Flame,
    TrendingUp,
    Building2,
    Search,
    Plus,
    Eye,
    Bell,
    CheckCircle2,
} from 'lucide-react';
import type { LiveDatabase, DashboardRole, MemberRecord } from '@/types/dashboard';
import { AddMemberSheet } from './add-member-sheet';
import { MemberProfileInspector } from './member-profile-inspector';
import { EditMemberSheet } from './edit-member-sheet';
import { RenewPassSheet } from './renew-pass-sheet';
import { FreezePassSheet } from './freeze-pass-sheet';
import { ApproveMemberSheet } from './approve-member-sheet';

interface MembersTabProps {
    activeRole: DashboardRole;
    liveDatabase: LiveDatabase;
    isAddMemberOpen: boolean;
    onCloseAddMember: () => void;
    onOpenAddMember: () => void;
    onRequestRefund?: (bookingId: number, memberName: string, maxAmount: number) => void;
}

export function MembersTab({
    activeRole,
    liveDatabase,
    isAddMemberOpen,
    onCloseAddMember,
    onOpenAddMember,
    onRequestRefund,
}: MembersTabProps) {
    const [memberSearch, setMemberSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [trainerFilter, setTrainerFilter] = useState('all');

    // Modals
    const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null);
    const [approveMember, setApproveMember] = useState<MemberRecord | null>(null);
    const [editMember, setEditMember] = useState<MemberRecord | null>(null);
    const [renewMember, setRenewMember] = useState<MemberRecord | null>(null);
    const [freezeMember, setFreezeMember] = useState<MemberRecord | null>(null);

    const [isUnfreezing, setIsUnfreezing] = useState(false);
    const [isDeactivating, setIsDeactivating] = useState(false);
    const [isProcessingStatus, setIsProcessingStatus] = useState(false);

    const members = liveDatabase?.members || [];
    const tenantGyms = liveDatabase?.tenantGyms || [];
    const trainers = liveDatabase?.trainers || [];

    const pendingCount = useMemo(() => {
        return members.filter((m) => (m.membershipStatus || '').toLowerCase() === 'pending').length;
    }, [members]);

    const filteredMembers = useMemo(() => {
        return members.filter((m) => {
            const matchesSearch =
                m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
                m.email.toLowerCase().includes(memberSearch.toLowerCase()) ||
                m.phone.toLowerCase().includes(memberSearch.toLowerCase()) ||
                m.code.toLowerCase().includes(memberSearch.toLowerCase());

            const memberStatus = (m.status || '').toLowerCase();
            const membershipStatus = (m.membershipStatus || '').toLowerCase();

            const matchesStatus =
                statusFilter === 'all' ||
                memberStatus === statusFilter.toLowerCase() ||
                membershipStatus === statusFilter.toLowerCase();

            const matchesTrainer =
                trainerFilter === 'all' ||
                (trainerFilter === 'unassigned' && !m.assignedTrainer) ||
                (m.assignedTrainer && String(m.assignedTrainer.id) === trainerFilter);

            return matchesSearch && matchesStatus && matchesTrainer;
        });
    }, [members, memberSearch, statusFilter, trainerFilter]);

    const handleUnfreeze = (bookingId: number) => {
        if (!confirm('Resume membership now? Expiry date will be extended relative to original expiry (Rule A).')) return;
        setIsUnfreezing(true);
        router.post('/api/memberships/unfreeze', {
            booking_id: bookingId,
            reason: 'Staff counter unfreeze action',
        }, {
            onSuccess: () => {
                setIsUnfreezing(false);
                setSelectedMember(null);
            },
            onError: () => setIsUnfreezing(false),
        });
    };

    const handleDeactivate = (userId: number, name: string) => {
        if (!confirm(`Are you sure you want to deactivate member ${name}? This will revoke facility reception access.`)) return;
        setIsDeactivating(true);
        router.delete(`/api/members/${userId}`, {
            onSuccess: () => {
                setIsDeactivating(false);
                setSelectedMember(null);
            },
            onError: () => setIsDeactivating(false),
        });
    };

    const handleStartApprove = (member: MemberRecord) => {
        setSelectedMember(null);
        setApproveMember(member);
    };

    const handleReject = (memberId: number) => {
        if (!confirm('Reject this member application?')) return;
        setIsProcessingStatus(true);
        router.post(`/api/members/${memberId}/reject`, {}, {
            onSuccess: () => {
                setIsProcessingStatus(false);
                setSelectedMember(null);
            },
            onError: () => setIsProcessingStatus(false),
        });
    };

    const handleAssignTrainer = (memberId: number, trainerId: number | null) => {
        if (trainerId) {
            router.post(`/api/members/${memberId}/trainer`, {
                trainer_id: trainerId,
            }, {
                onSuccess: () => setSelectedMember(null),
            });
        } else {
            router.delete(`/api/members/${memberId}/trainer`, {
                onSuccess: () => setSelectedMember(null),
            });
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* 1. ATHLETE PERSONAL BIOMETRICS */}
            {activeRole === 'member' && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                <Activity className="h-4 w-4 text-brand-gold" />
                                <span>Personal Fitness Biometrics & Composition</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Historical body measurements, weight progression, and consistency streaks.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <KpiWidget title="Current Body Weight" value="82.5 kg" icon={Activity} accent="gold" trend={{ value: '-3.5 kg total', isPositive: true }} description="Target: 78.0 kg" />
                        <KpiWidget title="Estimated Body Fat" value="14.2%" icon={Zap} accent="cyan" trend={{ value: '-2.1%', isPositive: true }} description="DEXA scan calibrated" />
                        <KpiWidget title="Height / Stature" value="178 cm" icon={Users} accent="neutral" description="Calculated BMI: 26.0 (Athletic)" />
                        <KpiWidget title="Daily Calorie Goal" value="2,650 kcal" icon={Flame} accent="gold" description="High-protein hypertrophy split" />
                    </div>

                    <GlassCard radius="lg" className="p-6 space-y-4">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-brand-gold" />
                            <span>Weight Progression Log</span>
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="p-4 rounded-[8px] bg-muted/40 border border-border">
                                <div className="text-xs text-muted-foreground">Joining Baseline (Nov 2025)</div>
                                <div className="text-2xl font-bold font-mono text-foreground mt-1">86.0 kg</div>
                                <div className="text-[10px] text-muted-foreground mt-0.5">Initial onboarding assessment</div>
                            </div>
                            <div className="p-4 rounded-[8px] bg-muted/40 border border-border">
                                <div className="text-xs text-muted-foreground">6-Month Checkpoint (May 2026)</div>
                                <div className="text-2xl font-bold font-mono text-brand-gold mt-1">84.2 kg</div>
                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">-1.8 kg lean recomposition</div>
                            </div>
                            <div className="p-4 rounded-[8px] bg-emerald-500/10 border border-emerald-500/25">
                                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Current Weigh-In (Nov 2026)</div>
                                <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">82.5 kg</div>
                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">-3.5 kg total progress</div>
                            </div>
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* 2. SUPER_ADMIN GYM TENANTS */}
            {activeRole === 'super_admin' && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-brand-gold" />
                                <span>Multi-Tenant Gym Instances</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Provisioned gyms on the FitForge shared database multi-tenant architecture.</p>
                        </div>
                        <SquircleButton variant="gold" size="sm" icon={Plus} onClick={() => router.visit('/super-admin/gyms')}>
                            Provision New Gym
                        </SquircleButton>
                    </div>

                    <DataTable headers={['Gym Name', 'Subdomain Slug', 'City', 'Plan Tier', 'Active Athletes', 'MRR Fee', 'Tenant Status', 'Action']}>
                        {tenantGyms.map((gym: any) => (
                            <tr key={gym.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3.5 font-medium text-foreground">{gym.name}</td>
                                <td className="px-5 py-3.5 font-mono text-xs text-brand-gold">{gym.slug}.fitforge.com</td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">{gym.city || 'Central Wing'}</td>
                                <td className="px-5 py-3.5 text-xs">{gym.plan || 'Pro Athletic Club'}</td>
                                <td className="px-5 py-3.5 font-mono text-xs font-bold">{gym.members || 142}</td>
                                <td className="px-5 py-3.5 font-mono text-xs font-bold text-foreground">{gym.mrr || `${liveDatabase?.currencySymbol || '₹'}18,000`}</td>
                                <td className="px-5 py-3.5"><StatusBadge status={gym.status || 'active'} /></td>
                                <td className="px-5 py-3.5">
                                    <SquircleButton variant="outline" size="sm" onClick={() => router.visit('/super-admin/gyms')}>
                                        Inspect
                                    </SquircleButton>
                                </td>
                            </tr>
                        ))}
                    </DataTable>
                </div>
            )}

            {/* 3. OWNER, MANAGER & TRAINER FULL MEMBER DIRECTORY OR DEDICATED INSPECTED PROFILE */}
            {(activeRole === 'owner' || activeRole === 'manager' || activeRole === 'trainer') && (
                selectedMember ? (
                    <MemberProfileInspector
                        member={selectedMember}
                        currencySymbol={liveDatabase?.currencySymbol || '₹'}
                        trainers={trainers}
                        onBack={() => setSelectedMember(null)}
                        onEarlyRenew={(m) => {
                            setSelectedMember(null);
                            setRenewMember(m);
                        }}
                        onFreeze={(m) => {
                            setSelectedMember(null);
                            setFreezeMember(m);
                        }}
                        onUnfreeze={handleUnfreeze}
                        onEdit={(m) => {
                            setSelectedMember(null);
                            setEditMember(m);
                        }}
                        onDeactivate={handleDeactivate}
                        onRequestRefund={onRequestRefund}
                        onApprove={handleStartApprove}
                        onReject={handleReject}
                        onAssignTrainer={handleAssignTrainer}
                        isUnfreezing={isUnfreezing}
                        isDeactivating={isDeactivating}
                        isProcessingStatus={isProcessingStatus}
                    />
                ) : (
                <>
                    {/* Pending Applications Banner */}
                    {pendingCount > 0 && (
                        <div className="p-3.5 rounded-[8px] bg-amber-500/10 border border-amber-500/30 text-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <Bell className="h-5 w-5 text-amber-500 shrink-0" />
                                <div>
                                    <div className="font-semibold text-xs">
                                        {pendingCount} Pending Member Application{pendingCount > 1 ? 's' : ''} Awaiting Review
                                    </div>
                                    <div className="text-[11px] text-muted-foreground">
                                        Review new registrations to grant floor access and assign membership passes.
                                    </div>
                                </div>
                            </div>
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                className="shrink-0 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                                onClick={() => setStatusFilter('pending')}
                            >
                                Filter Pending Applications ({pendingCount})
                            </SquircleButton>
                        </div>
                    )}

                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1 max-w-md">
                            <div className="relative w-full">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <input
                                    type="text"
                                    value={memberSearch}
                                    onChange={(e) => setMemberSearch(e.target.value)}
                                    placeholder="Search by name, email, phone, or FF-code..."
                                    className="w-full rounded-[8px] border border-border bg-background pl-10 pr-4 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-gold"
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {/* Filter Status Pills */}
                            <div className="flex items-center gap-1 rounded-[8px] border border-border p-1 bg-muted/40 overflow-x-auto max-w-full">
                                {['all', 'active', 'pending', 'frozen', 'scheduled', 'expired', 'inactive'].map((st) => (
                                    <button
                                        key={st}
                                        type="button"
                                        onClick={() => setStatusFilter(st)}
                                        className={`px-2.5 py-1 rounded-[6px] text-xs font-medium capitalize transition-all shrink-0 ${
                                            statusFilter === st
                                                ? 'bg-card text-foreground shadow-xs font-semibold'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {st}
                                    </button>
                                ))}
                            </div>

                            {/* Trainer Filter */}
                            {trainers.length > 0 && (
                                <select
                                    value={trainerFilter}
                                    onChange={(e) => setTrainerFilter(e.target.value)}
                                    className="rounded-[8px] border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:border-brand-gold focus:outline-none"
                                >
                                    <option value="all">All Trainers</option>
                                    <option value="unassigned">Unassigned</option>
                                    {trainers.map((t) => (
                                        <option key={t.id} value={String(t.id)}>
                                            {t.name}
                                        </option>
                                    ))}
                                </select>
                            )}

                            <SquircleButton
                                variant="gold"
                                size="sm"
                                icon={Plus}
                                onClick={onOpenAddMember}
                            >
                                Add Member
                            </SquircleButton>
                        </div>
                    </div>

                    <DataTable
                        headers={['Member', 'Member Code', 'Package Plan', 'Lifecycle / Pass', 'Assigned Coach', 'Pass Expiry', 'Actions']}
                        isEmpty={filteredMembers.length === 0}
                        emptyMessage="No members match the current search filters."
                    >
                        {filteredMembers.map((member) => (
                            <tr key={member.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3.5">
                                    <div className="font-semibold text-foreground">{member.name}</div>
                                    <div className="text-xs text-muted-foreground">{member.email}</div>
                                </td>
                                <td className="px-5 py-3.5 font-mono text-xs font-medium text-brand-gold">
                                    {member.code}
                                </td>
                                <td className="px-5 py-3.5 text-xs text-foreground">{member.plan}</td>
                                <td className="px-5 py-3.5">
                                    <div className="flex flex-col gap-1 items-start">
                                        <StatusBadge status={member.status} />
                                        {member.membershipStatus === 'pending' && (
                                            <span className="text-[10px] font-semibold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                                Pending Review
                                            </span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">
                                    {member.assignedTrainer ? (
                                        <span className="font-medium text-foreground">{member.assignedTrainer.name}</span>
                                    ) : (
                                        <span className="text-muted-foreground italic">Unassigned</span>
                                    )}
                                </td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">{member.expiryDate}</td>
                                <td className="px-5 py-3.5">
                                    <div className="flex items-center gap-1.5">
                                        <SquircleButton
                                            variant="outline"
                                            size="sm"
                                            icon={Eye}
                                            onClick={() => setSelectedMember(member)}
                                        >
                                            Inspect
                                        </SquircleButton>
                                        {member.membershipStatus === 'pending' && (
                                            <SquircleButton
                                                variant="gold"
                                                size="sm"
                                                icon={CheckCircle2}
                                                onClick={() => handleStartApprove(member)}
                                            >
                                                Approve
                                            </SquircleButton>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </DataTable>
                </>
                )
            )}

            {/* Modals */}
            <AddMemberSheet
                isOpen={isAddMemberOpen}
                onClose={onCloseAddMember}
                packages={liveDatabase?.packages || []}
                currencySymbol={liveDatabase?.currencySymbol || '₹'}
                trainers={trainers}
            />

            <ApproveMemberSheet
                isOpen={!!approveMember}
                member={approveMember}
                onClose={() => setApproveMember(null)}
                packages={liveDatabase?.packages || []}
                currencySymbol={liveDatabase?.currencySymbol || '₹'}
            />

            <EditMemberSheet
                member={editMember}
                onClose={() => setEditMember(null)}
            />

            <RenewPassSheet
                member={renewMember}
                onClose={() => setRenewMember(null)}
                packages={liveDatabase?.packages || []}
                currencySymbol={liveDatabase?.currencySymbol || '₹'}
            />

            <FreezePassSheet
                member={freezeMember}
                onClose={() => setFreezeMember(null)}
            />
        </div>
    );
}
