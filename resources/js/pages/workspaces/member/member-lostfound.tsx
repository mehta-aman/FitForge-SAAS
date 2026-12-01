import React, { useState } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { DataTable } from '@/components/ui/data-table';
import { PageHeader } from '@/components/ui/page-header';
import { Sparkles, Clock, CheckCircle2, Plus } from 'lucide-react';
import type { LiveDatabase, LostAndFoundItem } from '@/types/dashboard';
import { AddLostItemSheet } from '../lostfound/add-lost-item-sheet';
import { ClaimLostItemSheet } from '../lostfound/claim-lost-item-sheet';

interface MemberLostFoundProps {
    liveDatabase: LiveDatabase;
}

export function MemberLostFound({ liveDatabase }: MemberLostFoundProps) {
    const items = liveDatabase?.lostAndFound || [];
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [itemToClaim, setItemToClaim] = useState<LostAndFoundItem | null>(null);

    const totalLogged = items.length;
    const awaitingOwner = items.filter((i) => i.status === 'found').length;
    const claimedCount = items.filter((i) => i.status === 'claimed').length;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Universal PageHeader */}
            <PageHeader
                title="Facility Lost & Found Board"
                subtitle="Search items turned in across gym zones, report lost belongings, and claim your belongings"
                eyebrow="FACILITY OPERATIONS"
                icon={Sparkles}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-mono font-bold bg-muted border border-border text-foreground">
                        {totalLogged} ITEMS
                    </span>
                }
                actions={
                    <SquircleButton variant="primary" size="sm" icon={Plus} onClick={() => setIsAddOpen(true)}>
                        Report Found Item
                    </SquircleButton>
                }
            />

            {/* KPI Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiWidget title="Total Items Logged" value={String(totalLogged)} icon={Sparkles} accent="red" description="Reported in facility" />
                <KpiWidget title="Awaiting Owner" value={String(awaitingOwner)} icon={Clock} accent="cyan" description="Secured at front desk" />
                <KpiWidget title="Reunited / Claimed" value={String(claimedCount)} icon={CheckCircle2} accent="neutral" description="Returned to verified owner" />
            </div>

            {/* Items Table */}
            <DataTable headers={['Item', 'Category', 'Location Found', 'Date Reported', 'Turned In By', 'Status', 'Action']}>
                {items.length === 0 ? (
                    <tr>
                        <td colSpan={7} className="px-5 py-8 text-center text-xs text-muted-foreground">
                            No lost & found items currently recorded in this facility.
                        </td>
                    </tr>
                ) : (
                    items.map((item: any) => (
                        <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3.5 font-medium text-foreground">
                                {item.itemName}
                                {item.description && <div className="text-[11px] text-muted-foreground font-normal">{item.description}</div>}
                            </td>
                            <td className="px-5 py-3.5">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-medium bg-muted border border-border text-foreground">
                                    {item.category}
                                </span>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{item.locationFound}</td>
                            <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">{item.foundDate}</td>
                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{item.reportedBy}</td>
                            <td className="px-5 py-3.5">
                                {item.status === 'claimed' ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                        Claimed by {item.claimedByName || 'Owner'}
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[10px] font-medium bg-brand-gold/10 text-brand-gold border border-brand-gold/20">
                                        Unclaimed / At Desk
                                    </span>
                                )}
                            </td>
                            <td className="px-5 py-3.5">
                                {item.status === 'found' ? (
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        className="text-[11px] px-2 py-1"
                                        onClick={() => setItemToClaim(item)}
                                    >
                                        Claim Item
                                    </SquircleButton>
                                ) : (
                                    <span className="text-[11px] font-mono text-muted-foreground">Settled</span>
                                )}
                            </td>
                        </tr>
                    ))
                )}
            </DataTable>

            {/* Sheets */}
            <AddLostItemSheet isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
            <ClaimLostItemSheet item={itemToClaim} onClose={() => setItemToClaim(null)} />
        </div>
    );
}
