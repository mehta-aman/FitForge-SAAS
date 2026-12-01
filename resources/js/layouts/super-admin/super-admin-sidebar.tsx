import React, { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { BrandLogo } from '@/components/brand-logo';
import {
    LayoutDashboard,
    BarChart3,
    Activity,
    Building2,
    Clock,
    Users,
    UserCheck,
    Briefcase,
    Layers,
    Package,
    CreditCard,
    Sparkles,
    CalendarCheck,
    Receipt,
    FileText,
    AlertTriangle,
    RotateCcw,
    TrendingUp,
    Shield,
    Database,
    Search,
    Download,
    Archive,
    Trash2,
    Dumbbell,
    Bot,
    Flag,
    Megaphone,
    Mail,
    Globe,
    Palette,
    Cpu,
    LifeBuoy,
    MessageSquare,
    AlertCircle,
    UserCog,
    KeyRound,
    History,
    ShieldAlert,
    Server,
    HardDrive,
    Settings,
    ChevronDown,
    ChevronRight,
    ExternalLink,
    X,
} from 'lucide-react';

interface NavItem {
    title: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeVariant?: 'default' | 'gold' | 'emerald' | 'amber' | 'rose';
}

interface NavGroup {
    id: string;
    title: string;
    items: NavItem[];
}

export function SuperAdminSidebar({
    collapsed,
    onToggle,
    mobileOpen = false,
    onCloseMobile,
}: {
    collapsed: boolean;
    onToggle: () => void;
    mobileOpen?: boolean;
    onCloseMobile?: () => void;
}) {
    const { url } = usePage();
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
        overview: true,
        tenants: true,
        catalog: true,
        commercial: true,
        operations: true,
    });

    const toggleGroup = (id: string) => {
        setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const navGroups: NavGroup[] = [
        {
            id: 'overview',
            title: 'Overview',
            items: [
                { title: 'Dashboard', href: '/super-admin/dashboard', icon: LayoutDashboard },
                { title: 'Product Analytics', href: '/super-admin/analytics', icon: BarChart3 },
            ],
        },
        {
            id: 'tenants',
            title: 'Gym Management',
            items: [
                { title: 'Gym Directory', href: '/super-admin/gyms', icon: Building2 },
                { title: 'Gym Applications', href: '/super-admin/applications', icon: Clock },
                { title: 'Gym Owners', href: '/super-admin/owners', icon: Users },
                { title: 'Data Management', href: '/super-admin/data', icon: Database },
            ],
        },
        {
            id: 'catalog',
            title: 'Global Catalog',
            items: [
                { title: 'Exercise Library', href: '/super-admin/exercises', icon: Dumbbell },
            ],
        },
        {
            id: 'commercial',
            title: 'SaaS Monetization',
            items: [
                { title: 'SaaS Plans', href: '/super-admin/saas/plans', icon: Sparkles },
                { title: 'Subscriptions', href: '/super-admin/saas/subscriptions', icon: Layers },
                { title: 'Finance & Revenue', href: '/super-admin/finance', icon: Receipt },
                { title: 'SaaS Invoices', href: '/super-admin/finance/invoices', icon: CreditCard },
            ],
        },
        {
            id: 'operations',
            title: 'Support & Security',
            items: [
                { title: 'Customer Support', href: '/super-admin/customer/tickets', icon: LifeBuoy },
                { title: 'Platform Admins', href: '/super-admin/security/administrators', icon: UserCog },
                { title: 'Security & Audit', href: '/super-admin/security/audit-logs', icon: Shield },
                { title: 'Platform Settings', href: '/super-admin/security/settings', icon: Settings },
            ],
        },
    ];

    const isCurrent = (href: string) => {
        if (href === '/super-admin/dashboard') {
            return url === '/super-admin/dashboard' || url === '/super-admin';
        }
        return url.startsWith(href);
    };

    return (
        <aside
            className={cn(
                'fixed top-0 bottom-0 left-0 z-40 flex flex-col bg-sidebar/95 backdrop-blur-xl border-r border-sidebar-border transition-all duration-300 ease-in-out',
                // Desktop: always visible, width matches collapsed state
                'lg:translate-x-0',
                collapsed ? 'lg:w-20' : 'lg:w-72',
                // Mobile & Tablet: off-canvas drawer controlled by mobileOpen
                mobileOpen ? 'translate-x-0 w-72 shadow-2xl' : '-translate-x-full w-72'
            )}
        >
            {/* Header Brand */}
            <div className="h-14 flex items-center justify-between px-4 border-b border-sidebar-border/60">
                <Link
                    href="/super-admin/dashboard"
                    onClick={() => onCloseMobile?.()}
                    className="flex items-center gap-2.5 min-w-0"
                >
                    <BrandLogo
                        variant="symbol"
                        size="sm"
                        className="h-8 w-auto shrink-0"
                        priority
                    />
                    {(!collapsed || mobileOpen) && (
                        <div className="flex flex-col min-w-0">
                            <span className="font-extrabold text-xs text-foreground tracking-tight flex items-center gap-1.5 truncate">
                                FITFORGE
                                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-brand-red/10 text-brand-red border border-brand-red/30">
                                    CORE
                                </span>
                            </span>
                            <span className="text-[10px] text-muted-foreground truncate font-mono">Platform Super Admin</span>
                        </div>
                    )}
                </Link>

                {/* Mobile Drawer Close Button */}
                <button
                    type="button"
                    onClick={onCloseMobile}
                    className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
                    aria-label="Close navigation menu"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            {/* Navigation Groups List */}
            <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-3 scrollbar-thin scrollbar-thumb-sidebar-border">
                {navGroups.map((group) => {
                    const isOpen = openGroups[group.id] ?? false;
                    const hasActiveChild = group.items.some((item) => isCurrent(item.href));
                    const isExpandedView = !collapsed || mobileOpen;

                    return (
                        <div key={group.id} className="space-y-0.5">
                            {isExpandedView ? (
                                <button
                                    onClick={() => toggleGroup(group.id)}
                                    className={`w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer ${
                                        hasActiveChild
                                            ? 'text-brand-red font-bold'
                                            : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50'
                                    }`}
                                >
                                    <span>{group.title}</span>
                                    {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                </button>
                            ) : (
                                <div className="h-px bg-sidebar-border/40 my-1.5" />
                            )}

                            {(isOpen || !isExpandedView) && (
                                <div className="space-y-0.5 mt-0.5">
                                    {group.items.map((item) => {
                                        const active = isCurrent(item.href);
                                        const Icon = item.icon;

                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                onClick={() => onCloseMobile?.()}
                                                title={!isExpandedView ? item.title : undefined}
                                                className={`group flex items-center gap-3 px-3 py-2 rounded-lg text-xs sm:text-[13px] font-medium transition-all ${
                                                    active
                                                        ? 'bg-brand-red text-white font-semibold shadow-xs'
                                                        : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                                                }`}
                                            >
                                                <Icon
                                                    className={`h-4.5 w-4.5 shrink-0 transition-transform ${
                                                        active ? 'text-white scale-105' : 'text-muted-foreground group-hover:text-foreground'
                                                    }`}
                                                />
                                                {isExpandedView && (
                                                    <span className="truncate flex-1">{item.title}</span>
                                                )}
                                                {isExpandedView && item.badge !== undefined && (
                                                    <span
                                                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                                                            active
                                                                ? 'bg-white/20 text-white'
                                                                : 'bg-sidebar-border text-muted-foreground'
                                                        }`}
                                                    >
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Bottom Facility Switch Link */}
            <div className="p-2.5 border-t border-sidebar-border/60">
                <Link
                    href="/dashboard"
                    onClick={() => onCloseMobile?.()}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-brand-red hover:bg-sidebar-accent rounded-lg transition-colors"
                >
                    <ExternalLink className="h-4 w-4 shrink-0" />
                    {(!collapsed || mobileOpen) && <span>Switch to Tenant Portal</span>}
                </Link>
            </div>
        </aside>
    );
}
