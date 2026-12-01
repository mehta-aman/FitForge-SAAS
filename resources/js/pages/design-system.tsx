import React, { useState } from 'react';
import { PortalLayout } from '@/layouts/portal-layout';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge, StatusType } from '@/components/ui/status-badge';
import { DataTable } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { BrandLogo } from '@/components/brand-logo';
import { BRAND_COLORS, BRAND_SLOGAN, LogoVariant } from '@/config/brand';
import {
    Dumbbell,
    Users,
    CreditCard,
    TrendingUp,
    Shield,
    QrCode,
    Sparkles,
    CheckCircle2,
    Calendar,
    Layers,
    Search,
    SlidersHorizontal,
} from 'lucide-react';

export default function DesignSystemShowcase() {
    const [sheetOpen, setSheetOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [activeRole, setActiveRole] = useState<'owner' | 'manager' | 'trainer' | 'member'>('owner');

    const sampleTableHeaders = ['Member', 'Package Plan', 'Status', 'Pass Expiry', 'Actions'];
    const sampleTableRows = [
        {
            name: 'Atul Sharma',
            email: 'atul@gmail.com',
            plan: 'Elite Annual Pass',
            status: 'active' as StatusType,
            expiry: '2027-11-10',
        },
        {
            name: 'Pooja Verma',
            email: 'pooja@gmail.com',
            plan: 'Premium Quarterly',
            status: 'frozen' as StatusType,
            expiry: '2027-04-15',
        },
        {
            name: 'Rohan Malhotra',
            email: 'rohan@gmail.com',
            plan: 'Basic Monthly',
            status: 'scheduled' as StatusType,
            expiry: '2027-01-01',
        },
        {
            name: 'Deepak Joshi',
            email: 'df@gmail.com',
            plan: 'Starter Pass',
            status: 'expired' as StatusType,
            expiry: '2026-10-30',
        },
    ];

    const allStatuses: StatusType[] = [
        'active',
        'scheduled',
        'frozen',
        'expired',
        'pending',
        'approved',
        'rejected',
        'paid',
        'unpaid',
        'partial',
        'refunded',
    ];

    return (
        <PortalLayout
            title="Design System & Component Foundation"
            role={activeRole}
            gymName="FitForge Elite Gym"
        >
            <div className="space-y-10">
                {/* Header Banner */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-6">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <Sparkles className="h-3.5 w-3.5" />
                            </span>
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                Phase 2 Architectural Milestone
                            </span>
                        </div>
                        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground font-mono">
                            Apple iOS Glassmorphism Design System
                        </h1>
                        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                            Production-grade design tokens, dark/light theme switching, and accessible athletic SaaS components.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <ThemeToggle variant="pill" />
                        <div className="flex items-center rounded-[12px] border border-border/80 p-0.5 bg-muted/30">
                            {(['owner', 'manager', 'trainer', 'member'] as const).map((r) => (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => setActiveRole(r)}
                                    className={`px-2.5 py-1 text-[11px] font-semibold capitalize rounded-[10px] transition-all ${
                                        activeRole === r
                                            ? 'bg-background text-foreground shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {r}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Section 0: Brand Identity & Master Logo System */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-brand-red" />
                            <span>FitForge Brand Identity System</span>
                        </h2>
                        <span className="font-mono text-xs text-muted-foreground uppercase tracking-widest">{BRAND_SLOGAN}</span>
                    </div>

                    {/* Brand Color Tokens Palette */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <div className="p-3.5 rounded-xl border border-border/60 bg-[#080808] text-white">
                            <div className="text-xs font-bold">Carbon Black</div>
                            <div className="text-[10px] font-mono text-zinc-400 mt-0.5">{BRAND_COLORS.carbonBlack}</div>
                            <div className="text-[9px] uppercase tracking-wider text-zinc-500 mt-2">Primary Dark</div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-border/60 bg-[#151515] text-white">
                            <div className="text-xs font-bold">Graphite</div>
                            <div className="text-[10px] font-mono text-zinc-400 mt-0.5">{BRAND_COLORS.graphite}</div>
                            <div className="text-[9px] uppercase tracking-wider text-zinc-500 mt-2">Surface Dark</div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-border/60 bg-[#F01824] text-white shadow-sm shadow-red-500/20">
                            <div className="text-xs font-bold">Racing Red</div>
                            <div className="text-[10px] font-mono text-white/80 mt-0.5">{BRAND_COLORS.racingRed}</div>
                            <div className="text-[9px] uppercase tracking-wider text-white/70 mt-2">Primary Accent</div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-border/60 bg-[#FFFFFF] text-black">
                            <div className="text-xs font-bold">Pure White</div>
                            <div className="text-[10px] font-mono text-zinc-600 mt-0.5">{BRAND_COLORS.white}</div>
                            <div className="text-[9px] uppercase tracking-wider text-zinc-500 mt-2">High Contrast</div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-border/60 bg-[#777777] text-white">
                            <div className="text-xs font-bold">Steel Grey</div>
                            <div className="text-[10px] font-mono text-white/80 mt-0.5">{BRAND_COLORS.steelGrey}</div>
                            <div className="text-[9px] uppercase tracking-wider text-white/70 mt-2">Neutral Tone</div>
                        </div>
                    </div>

                    {/* Logo Variants Matrix */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                        <GlassCard className="p-5 flex flex-col items-center justify-between text-center gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Primary Lockup</div>
                            <div className="py-2 flex items-center justify-center min-h-[60px]">
                                <BrandLogo variant="primary" size="md" className="h-9 w-auto" />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">Horizontal SaaS Header</span>
                        </GlassCard>

                        <GlassCard className="p-5 flex flex-col items-center justify-between text-center gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">F Monogram</div>
                            <div className="py-2 flex items-center justify-center min-h-[60px]">
                                <BrandLogo variant="symbol" size="md" className="h-9 w-auto" />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">Collapsed Sidebar & Icons</span>
                        </GlassCard>

                        <GlassCard className="p-5 flex flex-col items-center justify-between text-center gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stacked Lockup</div>
                            <div className="py-2 flex items-center justify-center min-h-[60px]">
                                <BrandLogo variant="stacked" size="md" className="h-10 w-auto" />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">Authentication Views</span>
                        </GlassCard>

                        <GlassCard className="p-5 flex flex-col items-center justify-between text-center gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hexagon Emblem</div>
                            <div className="py-2 flex items-center justify-center min-h-[60px]">
                                <BrandLogo variant="emblem" size="md" className="h-10 w-auto" />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">Secondary Brand Badge</span>
                        </GlassCard>

                        <GlassCard className="p-5 flex flex-col items-center justify-between text-center gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Promotional Mark</div>
                            <div className="py-2 flex items-center justify-center min-h-[60px]">
                                <BrandLogo variant="promotional" size="sm" className="h-7 w-auto" />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">Marketing & Banners</span>
                        </GlassCard>

                        <GlassCard className="p-5 flex flex-col items-center justify-between text-center gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Athletic Edition</div>
                            <div className="py-2 flex items-center justify-center min-h-[60px]">
                                <BrandLogo variant="fitness" size="md" className="h-9 w-auto" />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">Fitness Equipment & Gyms</span>
                        </GlassCard>

                        <GlassCard className="p-5 flex flex-col items-center justify-between text-center gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Dark App Icon</div>
                            <div className="py-2 flex items-center justify-center min-h-[60px]">
                                <BrandLogo variant="app_icon_dark" size="md" className="h-11 w-auto rounded-xl shadow-md" />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">iOS & Android PWA</span>
                        </GlassCard>

                        <GlassCard className="p-5 flex flex-col items-center justify-between text-center gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Red App Icon</div>
                            <div className="py-2 flex items-center justify-center min-h-[60px]">
                                <BrandLogo variant="app_icon_red" size="md" className="h-11 w-auto rounded-xl shadow-md" />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">Special Athlete Edition</span>
                        </GlassCard>
                    </div>
                </section>

                {/* Section 1: KPI Widgets with Glass Effect */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-amber-500" />
                            <span>Executive KPI Metrics</span>
                        </h2>
                        <span className="text-xs text-muted-foreground">Real-time gym pulse</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <KpiWidget
                            title="Active Members"
                            value="342"
                            icon={Users}
                            accent="gold"
                            trend={{ value: '+14.2%', isPositive: true }}
                            description="Active monthly passes"
                        />
                        <KpiWidget
                            title="Today Check-Ins"
                            value="88"
                            icon={QrCode}
                            accent="cyan"
                            trend={{ value: '+8.1%', isPositive: true }}
                            description="Scanner & kiosk logs"
                        />
                        <KpiWidget
                            title="Monthly Revenue"
                            value="₹2,45,000"
                            icon={CreditCard}
                            accent="gold"
                            trend={{ value: '+19.5%', isPositive: true }}
                            description="Owner-only ledger"
                        />
                        <KpiWidget
                            title="Active Routines"
                            value="19"
                            icon={Dumbbell}
                            accent="neutral"
                            description="Custom workout splits"
                        />
                    </div>
                </section>

                {/* Section 2: Glass Cards & Squircles */}
                <section className="space-y-4">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Layers className="h-4 w-4 text-amber-500" />
                        <span>Glassmorphic Surface Radii (Squircles)</span>
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <GlassCard radius="sm" className="space-y-2">
                            <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                12px Squircle (Small)
                            </div>
                            <h3 className="text-base font-semibold text-foreground">Compact Action Card</h3>
                            <p className="text-xs text-muted-foreground">
                                Designed for quick secondary action cards, popovers, and list items.
                            </p>
                        </GlassCard>

                        <GlassCard radius="md" glow="cyan" className="space-y-2">
                            <div className="text-xs font-bold text-sky-500 uppercase tracking-wider">
                                18px Squircle (Medium)
                            </div>
                            <h3 className="text-base font-semibold text-foreground">Standard Content Surface</h3>
                            <p className="text-xs text-muted-foreground">
                                Used for metrics, forms, data tables, and modal dialog panels.
                            </p>
                        </GlassCard>

                        <GlassCard radius="lg" glow="gold" className="space-y-2">
                            <div className="text-xs font-bold text-amber-500 uppercase tracking-wider">
                                28px Squircle (Large)
                            </div>
                            <h3 className="text-base font-semibold text-foreground">Featured Hero Card</h3>
                            <p className="text-xs text-muted-foreground">
                                Apple-inspired 28px curvature for member routine dashboards and hero banners.
                            </p>
                        </GlassCard>
                    </div>
                </section>

                {/* Section 3: Squircle Buttons */}
                <section className="space-y-4">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-amber-500" />
                        <span>Athletic Squircle Buttons</span>
                    </h2>

                    <GlassCard radius="md" className="space-y-6">
                        <div className="flex flex-wrap items-center gap-3">
                            <SquircleButton variant="gold" size="md" icon={QrCode}>
                                Gold Primary
                            </SquircleButton>
                            <SquircleButton variant="cyan" size="md" icon={Dumbbell}>
                                Cyan Athletic
                            </SquircleButton>
                            <SquircleButton variant="primary" size="md">
                                Default Primary
                            </SquircleButton>
                            <SquircleButton variant="secondary" size="md">
                                Secondary
                            </SquircleButton>
                            <SquircleButton variant="glass" size="md">
                                Frosted Glass
                            </SquircleButton>
                            <SquircleButton variant="outline" size="md">
                                Outline
                            </SquircleButton>
                            <SquircleButton variant="danger" size="md">
                                Destructive
                            </SquircleButton>
                            <SquircleButton variant="gold" size="md" isLoading>
                                Loading
                            </SquircleButton>
                            <SquircleButton variant="gold" size="md" onClick={() => setSheetOpen(true)}>
                                Open Modal Sheet
                            </SquircleButton>
                        </div>
                    </GlassCard>
                </section>

                {/* Section 4: Lifecycle Status Badges */}
                <section className="space-y-4">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span>Membership & Pass Status Badges</span>
                    </h2>

                    <GlassCard radius="md">
                        <div className="flex flex-wrap items-center gap-2.5">
                            {allStatuses.map((st) => (
                                <StatusBadge key={st} status={st} />
                            ))}
                        </div>
                    </GlassCard>
                </section>

                {/* Section 5: Responsive Data Table */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Users className="h-4 w-4 text-amber-500" />
                            <span>Responsive Member Directory Table</span>
                        </h2>
                        <span className="text-xs text-muted-foreground">Multi-tenant scoped</span>
                    </div>

                    <DataTable
                        headers={sampleTableHeaders}
                        pagination={{
                            currentPage: currentPage,
                            totalPages: 3,
                            onPageChange: (p) => setCurrentPage(p),
                        }}
                    >
                        {sampleTableRows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-4 font-medium text-foreground whitespace-nowrap">
                                    <div className="flex flex-col">
                                        <span className="font-semibold">{row.name}</span>
                                        <span className="text-xs text-muted-foreground">{row.email}</span>
                                    </div>
                                </td>
                                <td className="px-5 py-4 text-xs font-mono text-muted-foreground whitespace-nowrap">
                                    {row.plan}
                                </td>
                                <td className="px-5 py-4 whitespace-nowrap">
                                    <StatusBadge status={row.status} size="sm" />
                                </td>
                                <td className="px-5 py-4 text-xs text-muted-foreground whitespace-nowrap font-mono">
                                    {row.expiry}
                                </td>
                                <td className="px-5 py-4 whitespace-nowrap">
                                    <SquircleButton variant="glass" size="sm">
                                        View
                                    </SquircleButton>
                                </td>
                            </tr>
                        ))}
                    </DataTable>
                </section>

                {/* Section 6: Empty State Component */}
                <section className="space-y-4">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-amber-500" />
                        <span>Empty & Placeholder State Pattern</span>
                    </h2>

                    <EmptyState
                        icon={Dumbbell}
                        title="No workout routine scheduled for today"
                        description="You haven't scheduled a workout for today. Choose an athletic split from our preset library or build a custom routine."
                        action={{
                            label: 'Browse Routine Presets',
                            icon: Dumbbell,
                            onClick: () => alert('Navigating to Workout Presets Hub'),
                        }}
                    />
                </section>
            </div>

            {/* Modal Sheet Demo */}
            <ModalSheet
                isOpen={sheetOpen}
                onClose={() => setSheetOpen(false)}
                title="Member Action Sheet"
                description="Perform operational actions on member pass or attendance record."
                side="right"
                footer={
                    <div className="flex w-full items-center justify-end gap-2">
                        <SquircleButton variant="ghost" size="sm" onClick={() => setSheetOpen(false)}>
                            Cancel
                        </SquircleButton>
                        <SquircleButton variant="gold" size="sm" onClick={() => setSheetOpen(false)}>
                            Save Changes
                        </SquircleButton>
                    </div>
                }
            >
                <div className="space-y-4 text-xs text-muted-foreground">
                    <p>
                        This modal sheet renders as a sliding panel on desktop screens and transforms into an accessible bottom drawer on mobile devices.
                    </p>
                    <div className="rounded-[14px] border border-border p-3 bg-muted/30">
                        <span className="font-semibold text-foreground">Pass Status:</span> Active (Valid until Nov 10, 2027)
                    </div>
                </div>
            </ModalSheet>
        </PortalLayout>
    );
}
