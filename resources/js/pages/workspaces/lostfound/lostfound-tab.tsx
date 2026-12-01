import React, { useState } from 'react';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { DataTable } from '@/components/ui/data-table';
import { Sparkles, Clock, CheckCircle2, Plus } from 'lucide-react';
import type { LiveDatabase, LostAndFoundItem } from '@/types/dashboard';
import { AddLostItemSheet } from './add-lost-item-sheet';
import { ClaimLostItemSheet } from './claim-lost-item-sheet';

interface LostFoundTabProps {
    liveDatabase: LiveDatabase;
}

export function LostFoundTab({ liveDatabase }: LostFoundTabProps) {
    const items = liveDatabase?.lostAndFound || [];
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [itemToClaim, setItemToClaim] = useState<LostAndFoundItem | null>(null);

    const totalLogged = items.length;
    const awaitingOwner = items.filter((i) => i.status === 'found').length;
    const claimedCount = items.filter((i) => i.status === 'claimed').length;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-brand-red" />
                        <span>Gym Floor Lost & Found Hub</span>
                    </h2>
                    <p className="text-xs text-muted-foreground">Log turned-in items, search reported possessions, and verify owner return signatures.</p>
                </div>
                <SquircleButton variant="primary" size="sm" icon={Plus} onClick={() => setIsAddOpen(true)}>
                    Report Found Item
                </SquircleButton>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiWidget title="Total Items Logged" value={String(totalLogged)} icon={Sparkles} accent="red" description="Reported in facility" />
                <KpiWidget title="Awaiting Owner" value={String(awaitingOwner)} icon={Clock} accent="cyan" description="Secured at front desk" />
                <KpiWidget title="Reunited / Claimed" value={String(claimedCount)} icon={CheckCircle2} accent="neutral" description="Returned to owner" />
            </div>

            <DataTable
                headers={['Item', 'Category', 'Location Found', 'Date Reported', 'Turned In By', 'Status', 'Action']}
                isEmpty={items.length === 0}
                emptyMessage="No lost & found items currently recorded in this facility."
            >
                {items.map((item: any) => (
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
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[10px] font-medium bg-brand-red/10 text-brand-red border border-brand-red/20">
                                    Unclaimed / At Desk
                                </span>
                            )}
                        </td>
                        <td className="px-5 py-3.5">
                            {item.status === 'found' ? (
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    className="text-xs"
                                    onClick={() => setItemToClaim(item)}
                                >
                                    Claim Item
                                </SquircleButton>
                            ) : (
                                <span className="text-xs font-mono text-muted-foreground">Reunited</span>
                            )}
                        </td>
                    </tr>
                ))}
            </DataTable>

            <AddLostItemSheet
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
            />

            <ClaimLostItemSheet
                item={itemToClaim}
                onClose={() => setItemToClaim(null)}
            />
        </div>
    );
}
