import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
    Building2,
    Shield,
    CheckCircle2,
    XCircle,
    Clock,
    Users,
    Activity,
    ExternalLink,
    Search,
    Sparkles,
    AlertTriangle,
    QrCode,
    Check,
    Layers,
    ArrowRight,
    LoaderCircle,
} from 'lucide-react';

interface GymItem {
    id: number;
    name: string;
    slug: string;
    brand_color: string;
    currency_symbol: string;
    qr_token?: string;
    address?: string;
    phone?: string;
    email?: string;
    created_at: string;
    users_count?: number;
    bookings_count?: number;
    owner?: {
        id: number;
        name: string;
        email: string;
        phone?: string;
    };
    min_initial_payment_type?: string;
    min_initial_payment_val?: number;
}

interface Props {
    pendingGyms: GymItem[];
    activeGyms: GymItem[];
    stats: {
        total_gyms: number;
        active_gyms: number;
        pending_applications: number;
        total_platform_users: number;
    };
}

export default function SuperAdminGyms({ pendingGyms, activeGyms, stats }: Props) {
    const { flash } = usePage().props as any;
    const [actionInProgress, setActionInProgress] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const handleApprove = (gymId: number, gymName: string) => {
        if (!confirm(`Are you sure you want to approve and provision tenant '${gymName}'?`)) {
            return;
        }
        setActionInProgress(gymId);
        router.post(
            `/api/super-admin/gyms/${gymId}/approve`,
            {},
            {
                onFinish: () => setActionInProgress(null),
            }
        );
    };

    const handleReject = (gymId: number, gymName: string) => {
        const reason = prompt(`Reason for rejecting '${gymName}':`, 'Did not meet facility verification guidelines.');
        if (reason === null) return;

        setActionInProgress(gymId);
        router.post(
            `/api/super-admin/gyms/${gymId}/reject`,
            { reason },
            {
                onFinish: () => setActionInProgress(null),
            }
        );
    };

    const filteredActiveGyms = activeGyms.filter(
        (g) =>
            g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            g.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
            g.owner?.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col p-4 sm:p-6 lg:p-8">
            <Head title="Platform Super Admin — Tenant Provisioning Queue" />

            {/* Navigation Header */}
            <header className="max-w-7xl mx-auto w-full flex items-center justify-between pb-6 border-b border-white/10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-500 via-indigo-600 to-amber-400 p-[1px] shadow-lg shadow-purple-500/20">
                        <div className="w-full h-full bg-slate-950/90 rounded-[15px] flex items-center justify-center">
                            <Shield className="w-5 h-5 text-purple-400" />
                        </div>
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-lg tracking-tight">Platform Super Admin</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                SaaS Ops
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">Tenant Lifecycle, Review Queue & Provisioning Engine</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <ThemeToggle />
                    <Link href="/dashboard">
                        <SquircleButton variant="outline" className="text-xs px-3.5 py-1.5 border-white/15">
                            Gym Dashboard
                        </SquircleButton>
                    </Link>
                </div>
            </header>

            {/* Main Super Admin Area */}
            <main className="max-w-7xl mx-auto w-full py-6 space-y-8 flex-1">
                {/* Flash Banner */}
                {flash?.status && (
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                        <span>{flash.status}</span>
                    </div>
                )}

                {/* KPI Overview Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <GlassCard className="p-5 border-white/10 backdrop-blur-xl">
                        <div className="flex items-center justify-between text-muted-foreground mb-2">
                            <span className="text-xs uppercase tracking-wider font-semibold">Total Facilities</span>
                            <Building2 className="w-4 h-4 text-sky-400" />
                        </div>
                        <div className="text-2xl font-black">{stats.total_gyms}</div>
                        <p className="text-[11px] text-muted-foreground mt-1">Tenant records in database</p>
                    </GlassCard>

                    <GlassCard className="p-5 border-amber-500/20 bg-amber-500/5 backdrop-blur-xl">
                        <div className="flex items-center justify-between text-amber-400 mb-2">
                            <span className="text-xs uppercase tracking-wider font-bold">Pending Review</span>
                            <Clock className="w-4 h-4 animate-pulse" />
                        </div>
                        <div className="text-2xl font-black text-amber-300">{stats.pending_applications}</div>
                        <p className="text-[11px] text-amber-200/70 mt-1">Awaiting tenant approval</p>
                    </GlassCard>

                    <GlassCard className="p-5 border-emerald-500/20 bg-emerald-500/5 backdrop-blur-xl">
                        <div className="flex items-center justify-between text-emerald-400 mb-2">
                            <span className="text-xs uppercase tracking-wider font-bold">Active Tenants</span>
                            <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div className="text-2xl font-black text-emerald-300">{stats.active_gyms}</div>
                        <p className="text-[11px] text-emerald-200/70 mt-1">Provisioned subdomains</p>
                    </GlassCard>

                    <GlassCard className="p-5 border-white/10 backdrop-blur-xl">
                        <div className="flex items-center justify-between text-muted-foreground mb-2">
                            <span className="text-xs uppercase tracking-wider font-semibold">Platform Users</span>
                            <Users className="w-4 h-4 text-indigo-400" />
                        </div>
                        <div className="text-2xl font-black">{stats.total_platform_users}</div>
                        <p className="text-[11px] text-muted-foreground mt-1">Total owners, staff & members</p>
                    </GlassCard>
                </div>

                {/* SECTION 1: PENDING GYM APPLICATIONS QUEUE */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                                <Clock className="w-4 h-4 text-amber-400" /> Pending Gym Applications Queue
                                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300">
                                    {pendingGyms.length}
                                </span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Review applicant credentials before provisioning tenant subdomain, QR tokens, and Spatie RBAC teams.
                            </p>
                        </div>
                    </div>

                    {pendingGyms.length === 0 ? (
                        <GlassCard className="p-8 text-center border-dashed border-white/10 text-muted-foreground">
                            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-50" />
                            <p className="text-sm font-semibold">All gym applications reviewed!</p>
                            <p className="text-xs mt-1">There are currently no tenant requests waiting in the queue.</p>
                        </GlassCard>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {pendingGyms.map((gym) => (
                                <GlassCard key={gym.id} className="p-6 border-amber-500/30 bg-amber-500/5 space-y-4">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <div
                                                    className="w-3.5 h-3.5 rounded-full border border-white/20"
                                                    style={{ backgroundColor: gym.brand_color || '#6366f1' }}
                                                />
                                                <h3 className="font-bold text-base text-foreground">{gym.name}</h3>
                                            </div>
                                            <p className="text-xs font-mono text-amber-400 mt-1">
                                                Subdomain: https://{gym.slug}.fitforge.app
                                            </p>
                                        </div>
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                            Pending
                                        </span>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1.5">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Applicant Owner:</span>
                                            <span className="font-semibold">{gym.owner?.name || 'N/A'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Owner Email:</span>
                                            <span className="font-mono text-foreground">{gym.owner?.email || 'N/A'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Owner Phone:</span>
                                            <span>{gym.owner?.phone || gym.phone || 'N/A'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Currency:</span>
                                            <span className="font-bold text-amber-300">{gym.currency_symbol}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Rule C Policy:</span>
                                            <span>
                                                {gym.min_initial_payment_val}{' '}
                                                {gym.min_initial_payment_type === 'percentage' ? '%' : gym.currency_symbol} min deposit
                                            </span>
                                        </div>
                                        <div className="flex justify-between border-t border-white/10 pt-1.5 text-[11px]">
                                            <span className="text-muted-foreground">Applied Date:</span>
                                            <span>{gym.created_at}</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 pt-2">
                                        <SquircleButton
                                            onClick={() => handleApprove(gym.id, gym.name)}
                                            disabled={actionInProgress === gym.id}
                                            className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs py-2.5 flex items-center justify-center gap-2"
                                        >
                                            {actionInProgress === gym.id ? (
                                                <LoaderCircle className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <>
                                                    <Check className="w-4 h-4 stroke-[3]" /> Approve & Provision
                                                </>
                                            )}
                                        </SquircleButton>

                                        <SquircleButton
                                            onClick={() => handleReject(gym.id, gym.name)}
                                            disabled={actionInProgress === gym.id}
                                            variant="outline"
                                            className="text-xs px-4 py-2.5 text-rose-400 border-rose-500/20 hover:bg-rose-500/10"
                                        >
                                            Reject
                                        </SquircleButton>
                                    </div>
                                </GlassCard>
                            ))}
                        </div>
                    )}
                </div>

                {/* SECTION 2: ACTIVE PROVISIONED TENANTS */}
                <div className="space-y-4 pt-4 border-t border-white/10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Active Provisioned Facilities
                                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300">
                                    {activeGyms.length}
                                </span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Live tenant clubs operating on FitForge SaaS.</p>
                        </div>

                        <div className="relative w-full sm:w-64">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search facilities..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.02]">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-white/10 text-muted-foreground bg-white/5 font-semibold uppercase tracking-wider text-[10px]">
                                    <th className="py-3 px-4">Facility & Subdomain</th>
                                    <th className="py-3 px-4">Owner</th>
                                    <th className="py-3 px-4">QR Checkin Token</th>
                                    <th className="py-3 px-4">Users / Passes</th>
                                    <th className="py-3 px-4">Currency</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredActiveGyms.map((g) => (
                                    <tr key={g.id} className="hover:bg-white/[0.02] transition-colors">
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center gap-2.5">
                                                <div
                                                    className="w-3 h-3 rounded-full shrink-0"
                                                    style={{ backgroundColor: g.brand_color || '#6366f1' }}
                                                />
                                                <div>
                                                    <p className="font-bold text-foreground text-xs">{g.name}</p>
                                                    <p className="text-[11px] font-mono text-muted-foreground">
                                                        {g.slug}.fitforge.app
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <p className="font-medium text-foreground">{g.owner?.name || 'N/A'}</p>
                                            <p className="text-[11px] text-muted-foreground font-mono">{g.owner?.email}</p>
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-[11px] text-indigo-300">
                                            {g.qr_token || 'N/A'}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className="font-bold text-foreground">{g.users_count || 0}</span> members &middot;{' '}
                                            <span className="text-muted-foreground">{g.bookings_count || 0} passes</span>
                                        </td>
                                        <td className="py-3.5 px-4 font-bold text-amber-400">{g.currency_symbol}</td>
                                        <td className="py-3.5 px-4">
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                Active
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-right">
                                            <Link href={`/dashboard`} className="inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-semibold transition-colors">
                                                Open <ArrowRight className="w-3 h-3" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            <footer className="max-w-7xl mx-auto w-full text-center py-4 text-xs text-muted-foreground border-t border-white/10 mt-8">
                FitForge SaaS Platform &copy; {new Date().getFullYear()} &middot; Multi-Tenant Commercial Architecture
            </footer>
        </div>
    );
}
