import React, { useState } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { router } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock,
    RefreshCw,
    XCircle,
    Plus,
} from 'lucide-react';
import type { LiveDatabase, PackageItem } from '@/types/dashboard';
import { PackageFormSheet } from './package-form-sheet';

interface MembershipsTabProps {
    liveDatabase: LiveDatabase;
}

export function MembershipsTab({ liveDatabase }: MembershipsTabProps) {
    const currency = liveDatabase?.currencySymbol || '₹';
    const packages = liveDatabase?.packages || [];
    const counts = liveDatabase?.counts || {
        activeMemberships: 0,
        scheduledMemberships: 0,
        frozenMemberships: 0,
        expiredMemberships: 0,
    };

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [packageToEdit, setPackageToEdit] = useState<PackageItem | null>(null);

    const handleDeactivate = (pkgId: number, name: string) => {
        if (!confirm(`Are you sure you want to deactivate package "${name}"? Existing active memberships will be preserved.`)) return;
        router.delete(`/api/packages/${pkgId}`);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-foreground">Tiered Membership Packages & Lifecycle Engine</h2>
                    <p className="text-xs text-muted-foreground">Configured pricing tiers, duration options, early chained renewals (Rule B), and medical freezes (Rule A).</p>
                </div>
                <SquircleButton variant="gold" size="sm" icon={Plus} onClick={() => setIsCreateOpen(true)}>
                    Create New Package
                </SquircleButton>
            </div>

            {/* Lifecycle State Counters */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiWidget 
                    title="Active Passes" 
                    value={String(counts.activeMemberships)} 
                    icon={CheckCircle2} 
                    accent="gold" 
                    description="Access granted & active" 
                />
                <KpiWidget 
                    title="Scheduled Renewals" 
                    value={String(counts.scheduledMemberships)} 
                    icon={Clock} 
                    accent="cyan" 
                    description="Chained future start date (Rule B)" 
                />
                <KpiWidget 
                    title="Frozen Holds" 
                    value={String(counts.frozenMemberships)} 
                    icon={RefreshCw} 
                    accent="neutral" 
                    description="Medical / vacation hold (Rule A)" 
                />
                <KpiWidget 
                    title="Expired Passes" 
                    value={String(counts.expiredMemberships)} 
                    icon={XCircle} 
                    accent="rose" 
                    description="Pending renewal action" 
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(packages.length > 0 ? packages : [
                    { id: 'template_1', is_template: true, name: 'Basic Monthly Pass', package_name: 'Basic Monthly Pass', price: 2500, duration_days: 30, package_type: 'standard', description: 'Strength & Conditioning — Unlimited floor access.' },
                    { id: 'template_2', is_template: true, name: 'Premium Quarterly Pass', package_name: 'Premium Quarterly Pass', price: 6500, duration_days: 90, package_type: 'crossfit', description: 'CrossFit & Cardio — Unlimited floor and scanner access.' },
                    { id: 'template_3', is_template: true, name: 'Elite Annual Pass', package_name: 'Elite Annual Pass', price: 18000, duration_days: 365, package_type: 'vip', description: 'All Access VIP — Full amenity access + locker.' },
                ]).map((pkg: any) => (
                    <GlassCard key={pkg.id} radius="lg" glow="gold" className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[4px] bg-brand-gold/10 text-brand-gold border border-brand-gold/20">
                                {pkg.package_type || 'Standard'}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono">{pkg.duration_days} Days</span>
                        </div>
                        <h3 className="text-xl font-bold text-foreground">{pkg.name || pkg.package_name}</h3>
                        <div className="text-3xl font-mono font-medium tracking-tight text-foreground">
                            {currency}{Number(pkg.price || pkg.package_price).toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{pkg.description || 'Full floor and scanner access.'}</p>
                        <div className="pt-2 flex items-center gap-2">
                            <SquircleButton 
                                variant="outline" 
                                size="sm" 
                                className="w-full"
                                onClick={() => setPackageToEdit(pkg)}
                            >
                                {pkg.is_template ? 'Configure & Save' : 'Edit Tier'}
                            </SquircleButton>
                            {!pkg.is_template && (
                                <SquircleButton 
                                    variant="outline" 
                                    size="sm" 
                                    className="text-xs text-red-500 hover:text-red-600 border-red-500/30"
                                    onClick={() => handleDeactivate(pkg.id, pkg.name || pkg.package_name)}
                                >
                                    Deactivate
                                </SquircleButton>
                            )}
                        </div>
                    </GlassCard>
                ))}
            </div>

            <PackageFormSheet
                isOpen={isCreateOpen || !!packageToEdit}
                onClose={() => {
                    setIsCreateOpen(false);
                    setPackageToEdit(null);
                }}
                packageToEdit={packageToEdit}
                currencySymbol={currency}
            />
        </div>
    );
}
