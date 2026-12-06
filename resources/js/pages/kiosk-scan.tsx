import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    Clock,
    Flame,
    Loader2,
    LogOut,
    QrCode,
    RefreshCw,
    ShieldAlert,
    Sparkles,
    TrendingUp,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PageTransition } from '@/components/ui/animated';
import { cn } from '@/lib/utils';

interface KioskScanProps {
    gym: {
        id: number;
        name: string;
        slug: string;
        brand_color?: string;
        currency_symbol?: string;
        logo_url?: string | null;
        qr_token: string;
    };
    member: {
        id: number;
        name: string;
        email: string;
    };
}

interface ScanOutcome {
    status: 'loading' | 'checked_in' | 'checked_out' | 'already_checked_in' | 'error';
    message: string;
    code?: string;
    memberCode?: string;
    checkInTime?: string;
    checkOutTime?: string;
    durationMinutes?: number;
    monthlyVisits?: number;
    streak?: number;
    hasDues?: boolean;
    duesAmount?: number;
    activeOnFloor?: number;
}

function getCsrfToken(): string {
    const meta = document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement | null;
    if (meta?.content) return meta.content;
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export default function KioskScan({ gym, member }: KioskScanProps) {
    const [outcome, setOutcome] = useState<ScanOutcome>({
        status: 'loading',
        message: 'Verifying your membership & notifying the front-desk kiosk...',
    });
    const [isRetrying, setIsRetrying] = useState(false);
    const hasSubmittedRef = useRef(false);

    const submitScan = async (forceCheckout = false) => {
        setIsRetrying(true);
        setOutcome({
            status: 'loading',
            message: forceCheckout
                ? 'Recording your check-out & updating the kiosk...'
                : 'Verifying your membership & marking attendance...',
        });

        try {
            const response = await fetch('/api/kiosk/scan-gym-qr', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    qr_token: gym.qr_token,
                    force_checkout: forceCheckout,
                }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                setOutcome({
                    status: 'error',
                    code: data.code,
                    message: data.message || 'Unable to process kiosk QR check-in.',
                });
                return;
            }

            if (data.action === 'checked_in') {
                setOutcome({
                    status: 'checked_in',
                    message: data.message,
                    memberCode: data.member?.code,
                    checkInTime: data.check_in_time,
                    monthlyVisits: data.monthly_visits,
                    streak: data.streak,
                    hasDues: Boolean(data.has_dues),
                    duesAmount: Number(data.dues_amount ?? 0),
                    activeOnFloor: data.active_on_floor,
                });
            } else if (data.action === 'checked_out') {
                setOutcome({
                    status: 'checked_out',
                    message: data.message,
                    memberCode: data.member?.code,
                    checkOutTime: data.check_out_time,
                    durationMinutes: data.session_duration_minutes,
                    monthlyVisits: data.monthly_visits,
                    streak: data.streak,
                    activeOnFloor: data.active_on_floor,
                });
            } else if (data.action === 'already_checked_in') {
                setOutcome({
                    status: 'already_checked_in',
                    message: data.message,
                    memberCode: data.member?.code,
                    checkInTime: data.check_in_time,
                    activeOnFloor: data.active_on_floor,
                });
            } else {
                setOutcome({
                    status: 'error',
                    message: data.message || 'Unexpected kiosk status.',
                });
            }
        } catch {
            setOutcome({
                status: 'error',
                message: 'Connection error while reaching the gym kiosk. Please check your internet and try again.',
            });
        } finally {
            setIsRetrying(false);
        }
    };

    useEffect(() => {
        if (hasSubmittedRef.current) return;
        hasSubmittedRef.current = true;
        void submitScan(false);
    }, []);

    const currency = gym.currency_symbol || '₹';

    return (
        <>
            <Head title={`Kiosk Check-In — ${gym.name}`} />

            <div className="min-h-screen w-full bg-[#F8FAFC] dark:bg-[#050507] text-slate-900 dark:text-slate-100 relative overflow-x-hidden flex flex-col">
                {/* Ambient Apple Liquid Glass Glow */}
                <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
                    <div
                        className="absolute -top-32 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full blur-[130px] opacity-25 dark:opacity-30"
                        style={{ background: 'radial-gradient(circle, #F01824 0%, transparent 70%)' }}
                    />
                    <div className="absolute -bottom-32 -right-24 h-[360px] w-[360px] rounded-full bg-rose-500/10 blur-[110px]" />
                </div>

                {/* Floating Liquid Glass Header (outside PageTransition so fixed stays pinned) */}
                <header className="fixed inset-x-0 top-3 z-50 mx-auto w-full max-w-2xl px-3 sm:top-4 sm:px-6">
                    <div className="liquid-glass-nav rounded-full px-4 py-2.5 sm:px-5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#F01824] to-[#C9101B] flex items-center justify-center shadow-[0_6px_18px_-4px_rgba(240,24,36,0.55)] shrink-0 overflow-hidden">
                                {gym.logo_url ? (
                                    <img src={gym.logo_url} alt={gym.name} className="h-full w-full object-cover" />
                                ) : (
                                    <QrCode className="h-5 w-5 text-white" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F01824] truncate">
                                    Live Kiosk Turnstile
                                </p>
                                <h1 className="text-sm font-black tracking-tight truncate">{gym.name}</h1>
                            </div>
                        </div>

                        <Link
                            href="/dashboard"
                            className="liquid-glass-pill px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:scale-[1.02] transition shrink-0"
                        >
                            <span>Dashboard</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </header>

                <PageTransition>
                    <main className="relative z-10 flex-1 flex items-center justify-center px-4 pt-28 pb-12">
                        <div className="w-full max-w-lg liquid-glass-card rounded-[28px] p-6 sm:p-8 shadow-2xl">
                            {/* Member Identity Pill */}
                            <div className="flex items-center justify-between gap-3 mb-6">
                                <div className="liquid-glass-subtle rounded-2xl px-3.5 py-2 flex items-center gap-2.5 min-w-0">
                                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#F01824] to-[#C9101B] text-white font-black text-xs flex items-center justify-center shrink-0">
                                        {member.name.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold truncate">{member.name}</p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                            {outcome.memberCode || member.email}
                                        </p>
                                    </div>
                                </div>

                                <span className="liquid-glass-pill px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 shrink-0">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                    Live Sync
                                </span>
                            </div>

                            {/* Status Centerpiece */}
                            <div className="text-center space-y-4">
                                {outcome.status === 'loading' && (
                                    <div className="py-8 flex flex-col items-center gap-4">
                                        <div className="h-20 w-20 rounded-3xl bg-[#F01824]/15 border border-[#F01824]/30 flex items-center justify-center relative">
                                            <Loader2 className="h-9 w-9 text-[#F01824] animate-spin" />
                                        </div>
                                        <h2 className="text-xl font-black tracking-tight">Processing Kiosk Scan</h2>
                                        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm">
                                            {outcome.message}
                                        </p>
                                    </div>
                                )}

                                {outcome.status === 'checked_in' && (
                                    <div className="py-3 flex flex-col items-center gap-4">
                                        <div className="h-20 w-20 rounded-3xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shadow-[0_0_40px_-8px_rgba(16,185,129,0.55)]">
                                            <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                                        </div>
                                        <div>
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold mb-2">
                                                <Sparkles className="h-3.5 w-3.5" />
                                                Attendance Marked & Kiosk Notified
                                            </span>
                                            <h2 className="text-2xl font-black tracking-tight">Access Granted</h2>
                                            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                                                {outcome.message}
                                            </p>
                                        </div>

                                        {outcome.hasDues && (outcome.duesAmount ?? 0) > 0 && (
                                            <div className="w-full rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-left flex items-start gap-3">
                                                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                                                <div className="text-xs">
                                                    <p className="font-bold text-amber-700 dark:text-amber-300">
                                                        Pending Balance: {currency}
                                                        {outcome.duesAmount?.toLocaleString()}
                                                    </p>
                                                    <p className="text-amber-700/80 dark:text-amber-300/80 mt-0.5">
                                                        Please clear your dues at reception or inside your billing tab.
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-3 gap-2.5 w-full pt-2">
                                            <div className="liquid-glass-subtle rounded-2xl p-3 text-center">
                                                <Clock className="h-4 w-4 text-[#F01824] mx-auto mb-1" />
                                                <p className="text-base font-black">{outcome.checkInTime || 'Now'}</p>
                                                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                                                    Check-In
                                                </p>
                                            </div>
                                            <div className="liquid-glass-subtle rounded-2xl p-3 text-center">
                                                <TrendingUp className="h-4 w-4 text-[#F01824] mx-auto mb-1" />
                                                <p className="text-base font-black">{outcome.monthlyVisits ?? 1}</p>
                                                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                                                    Month Visits
                                                </p>
                                            </div>
                                            <div className="liquid-glass-subtle rounded-2xl p-3 text-center">
                                                <Flame className="h-4 w-4 text-[#F01824] mx-auto mb-1" />
                                                <p className="text-base font-black">{outcome.streak ?? 1}d</p>
                                                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                                                    Streak
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {outcome.status === 'already_checked_in' && (
                                    <div className="py-3 flex flex-col items-center gap-4">
                                        <div className="h-20 w-20 rounded-3xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center">
                                            <Clock className="h-10 w-10 text-sky-500" />
                                        </div>
                                        <div>
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 text-xs font-bold mb-2">
                                                Active On Floor Since {outcome.checkInTime}
                                            </span>
                                            <h2 className="text-2xl font-black tracking-tight">Already Checked In</h2>
                                            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                                                {outcome.message}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={isRetrying}
                                            onClick={() => void submitScan(true)}
                                            className="w-full liquid-red-button rounded-2xl py-3.5 px-5 text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            <span>Check Out & End Session</span>
                                        </button>
                                    </div>
                                )}

                                {outcome.status === 'checked_out' && (
                                    <div className="py-3 flex flex-col items-center gap-4">
                                        <div className="h-20 w-20 rounded-3xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shadow-[0_0_40px_-8px_rgba(245,158,11,0.45)]">
                                            <LogOut className="h-9 w-9 text-amber-500" />
                                        </div>
                                        <div>
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-bold mb-2">
                                                Session Logged & Kiosk Notified
                                            </span>
                                            <h2 className="text-2xl font-black tracking-tight">Checked Out</h2>
                                            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                                                {outcome.message}
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2.5 w-full pt-2">
                                            <div className="liquid-glass-subtle rounded-2xl p-3 text-center">
                                                <Clock className="h-4 w-4 text-[#F01824] mx-auto mb-1" />
                                                <p className="text-base font-black">{outcome.durationMinutes ?? 1}m</p>
                                                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                                                    Duration
                                                </p>
                                            </div>
                                            <div className="liquid-glass-subtle rounded-2xl p-3 text-center">
                                                <TrendingUp className="h-4 w-4 text-[#F01824] mx-auto mb-1" />
                                                <p className="text-base font-black">{outcome.monthlyVisits ?? 1}</p>
                                                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                                                    Month Visits
                                                </p>
                                            </div>
                                            <div className="liquid-glass-subtle rounded-2xl p-3 text-center">
                                                <Flame className="h-4 w-4 text-[#F01824] mx-auto mb-1" />
                                                <p className="text-base font-black">{outcome.streak ?? 1}d</p>
                                                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                                                    Streak
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {outcome.status === 'error' && (
                                    <div className="py-3 flex flex-col items-center gap-4">
                                        <div className="h-20 w-20 rounded-3xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center shadow-[0_0_40px_-8px_rgba(244,63,94,0.45)]">
                                            <ShieldAlert className="h-10 w-10 text-rose-500" />
                                        </div>
                                        <div>
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold mb-2">
                                                {outcome.code || 'ACCESS DENIED'}
                                            </span>
                                            <h2 className="text-2xl font-black tracking-tight">Check-In Blocked</h2>
                                            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                                                {outcome.message}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={isRetrying}
                                            onClick={() => void submitScan(false)}
                                            className="w-full liquid-glass-pill rounded-2xl py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 hover:scale-[1.01] transition cursor-pointer"
                                        >
                                            <RefreshCw className={cn('h-4 w-4', isRetrying && 'animate-spin')} />
                                            <span>Retry Check-In</span>
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Footer Actions */}
                            <div className="mt-7 pt-5 border-t border-slate-200/70 dark:border-white/10 flex flex-col sm:flex-row items-center gap-3">
                                <Link
                                    href="/dashboard"
                                    className="w-full liquid-red-button rounded-2xl py-3.5 px-5 text-sm font-black flex items-center justify-center gap-2"
                                >
                                    <span>Open Member Workspace</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </div>
                        </div>
                    </main>
                </PageTransition>
            </div>
        </>
    );
}
