import React, { useState, useMemo } from 'react';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { DataTable } from '@/components/ui/data-table';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { PageHeader } from '@/components/ui/page-header';
import {
    Users,
    Search,
    Eye,
    Activity,
    Phone,
    FileText,
    Dumbbell,
} from 'lucide-react';
import type { LiveDatabase, MemberRecord } from '@/types/dashboard';

interface TrainerMembersProps {
    liveDatabase: LiveDatabase;
    onNavigateTab?: (tab: string) => void;
}

export function TrainerMembers({
    liveDatabase,
    onNavigateTab,
}: TrainerMembersProps) {
    const [memberSearch, setMemberSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null);

    const members = liveDatabase?.members || [];

    const filteredMembers = useMemo(() => {
        return members.filter((m) => {
            const matchesSearch =
                m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
                m.email.toLowerCase().includes(memberSearch.toLowerCase()) ||
                (m.phone && m.phone.toLowerCase().includes(memberSearch.toLowerCase())) ||
                m.code.toLowerCase().includes(memberSearch.toLowerCase());

            const matchesStatus =
                statusFilter === 'all' || m.status.toLowerCase() === statusFilter.toLowerCase();

            return matchesSearch && matchesStatus;
        });
    }, [members, memberSearch, statusFilter]);

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="Assigned Athlete Coaching Directory"
                subtitle="Personal roster scoped strictly to assigned athletes and biometric telemetry"
                eyebrow="ASSIGNED ATHLETES"
                icon={Users}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-mono font-bold bg-muted border border-border text-foreground">
                        {members.length} ATHLETES
                    </span>
                }
            />

            {/* Header & Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1 max-w-md">
                    <div className="relative w-full">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            placeholder="Search assigned athletes by name, email, code..."
                            className="w-full rounded-[8px] border border-border bg-background pl-10 pr-4 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-red"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Status Filter Pills */}
                    <div className="flex items-center gap-1 rounded-[8px] border border-border p-1 bg-muted/40">
                        {['all', 'active', 'frozen', 'scheduled', 'expired'].map((st) => (
                            <button
                                key={st}
                                type="button"
                                onClick={() => setStatusFilter(st)}
                                className={`px-3 py-1 rounded-[6px] text-xs font-medium capitalize transition-all cursor-pointer ${
                                    statusFilter === st
                                        ? 'bg-card text-foreground shadow-xs font-semibold ring-1 ring-brand-red/30'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {st}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Assigned Athletes Table */}
            <DataTable
                headers={['Athlete', 'Member Code', 'Current Plan', 'Pass Status', 'Expiry Date', 'Actions']}
                isEmpty={filteredMembers.length === 0}
                emptyMessage={
                    members.length === 0
                        ? 'No athletes currently assigned to your coaching roster.'
                        : 'No assigned athletes match the current search filters.'
                }
            >
                {filteredMembers.map((member) => (
                    <tr key={member.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-5 py-3.5">
                            <div className="font-semibold text-foreground">{member.name}</div>
                            <div className="text-xs text-muted-foreground">{member.email}</div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-brand-red">
                            {member.code}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-foreground">{member.plan}</td>
                        <td className="px-5 py-3.5">
                            <StatusBadge status={member.status} />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{member.expiryDate}</td>
                        <td className="px-5 py-3.5">
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                icon={Eye}
                                onClick={() => setSelectedMember(member)}
                            >
                                Inspect Biometrics
                            </SquircleButton>
                        </td>
                    </tr>
                ))}
            </DataTable>

            {/* Athlete Biometrics & Profile Inspection Sheet (Strictly Non-Financial) */}
            <ModalSheet
                isOpen={!!selectedMember}
                onClose={() => setSelectedMember(null)}
                title={selectedMember?.name || 'Athlete Biometrics'}
            >
                {selectedMember && (
                    <div className="space-y-6">
                        {/* Member Identity Banner */}
                        <div className="p-4 rounded-[12px] bg-muted/40 border border-border">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-xs font-mono font-bold text-brand-red">
                                        {selectedMember.code}
                                    </div>
                                    <h3 className="text-base font-bold text-foreground mt-0.5">
                                        {selectedMember.name}
                                    </h3>
                                    <div className="text-xs text-muted-foreground mt-0.5">
                                        {selectedMember.email} • {selectedMember.phone || 'No phone'}
                                    </div>
                                </div>
                                <StatusBadge status={selectedMember.status} />
                            </div>
                        </div>

                        {/* Anthropometrics & Vitals */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Activity className="h-3.5 w-3.5 text-brand-red" />
                                <span>Anthropometrics & Physical Profile</span>
                            </h4>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 rounded-[8px] bg-card border border-border text-center">
                                    <div className="text-[11px] text-muted-foreground">Height</div>
                                    <div className="text-base font-bold font-mono text-foreground mt-0.5">
                                        {selectedMember.height || '—'}
                                    </div>
                                </div>
                                <div className="p-3 rounded-[8px] bg-card border border-border text-center">
                                    <div className="text-[11px] text-muted-foreground">Weight</div>
                                    <div className="text-base font-bold font-mono text-brand-red mt-0.5">
                                        {selectedMember.weight || '—'}
                                    </div>
                                </div>
                                <div className="p-3 rounded-[8px] bg-card border border-border text-center">
                                    <div className="text-[11px] text-muted-foreground">Gender</div>
                                    <div className="text-sm font-semibold text-foreground mt-0.5 capitalize">
                                        {selectedMember.gender || 'Not specified'}
                                    </div>
                                </div>
                                <div className="p-3 rounded-[8px] bg-card border border-border text-center">
                                    <div className="text-[11px] text-muted-foreground">Training Plan</div>
                                    <div className="text-xs font-semibold text-foreground mt-0.5 truncate">
                                        {selectedMember.plan}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Medical & Health Notes */}
                        <div className="space-y-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <FileText className="h-3.5 w-3.5 text-rose-500" />
                                <span>Medical History & Health Constraints</span>
                            </h4>
                            <div className="p-3.5 rounded-[8px] bg-muted/30 border border-border text-xs text-foreground">
                                {selectedMember.medicalNotes || 'No known health conditions or exercise contraindications reported.'}
                            </div>
                        </div>

                        {/* Emergency Contact */}
                        <div className="space-y-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 text-amber-500" />
                                <span>Emergency Contact</span>
                            </h4>
                            <div className="p-3.5 rounded-[8px] bg-muted/30 border border-border text-xs">
                                <div className="font-semibold text-foreground">
                                    {selectedMember.emergencyContact?.name || 'Emergency Contact'}
                                </div>
                                <div className="text-muted-foreground font-mono mt-0.5">
                                    {selectedMember.emergencyContact?.phone || 'No emergency contact on file'}
                                </div>
                            </div>
                        </div>

                        {/* Workout Programming Action */}
                        <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedMember(null)}
                            >
                                Close
                            </SquircleButton>
                            {onNavigateTab && (
                                <SquircleButton
                                    variant="primary"
                                    size="sm"
                                    icon={Dumbbell}
                                    onClick={() => {
                                        setSelectedMember(null);
                                        onNavigateTab('fitness');
                                    }}
                                >
                                    Workout Programming
                                </SquircleButton>
                            )}
                        </div>
                    </div>
                )}
            </ModalSheet>
        </div>
    );
}
