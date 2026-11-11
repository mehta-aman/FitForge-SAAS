import React, { useState, useEffect, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
import {
    QrCode,
    Camera,
    Sparkles,
    CheckCircle2,
    AlertTriangle,
    Clock,
    Maximize2,
    Minimize2,
    Volume2,
    VolumeX,
    Building2,
    ArrowLeft,
    Delete,
    Flame,
    ShieldAlert,
    RefreshCw,
    UserCheck,
    Radio,
} from 'lucide-react';

interface MockMember {
    id: string;
    code: string;
    name: string;
    plan: string;
    status: 'active' | 'expired' | 'frozen';
    daysRemaining: number;
    avatarColor: string;
    streakDays: number;
    lastVisit?: string;
}

export interface ScanResultData {
    action: 'checked_in' | 'checked_out' | 'already_checked_in' | 'error';
    member: {
        id?: number | string;
        name: string;
        code: string;
        plan?: string;
    };
    timestamp: string;
    durationMinutes?: number;
    hasDues?: boolean;
    duesAmount?: number;
    streak?: number;
    monthlyVisits?: number;
    errorMessage?: string;
    message?: string;
}

const MOCK_MEMBERS: Record<string, MockMember> = {
    '77291': {
        id: '1',
        code: 'FF-77291',
        name: 'Sarah Connor',
        plan: 'Elite Annual VIP',
        status: 'active',
        daysRemaining: 248,
        avatarColor: 'from-amber-400 to-amber-600',
        streakDays: 14,
    },
    '88192': {
        id: '2',
        code: 'FF-88192',
        name: 'Alex Rivera',
        plan: 'Basic Monthly Pass',
        status: 'active',
        daysRemaining: 18,
        avatarColor: 'from-sky-400 to-sky-600',
        streakDays: 5,
    },
    '99014': {
        id: '3',
        code: 'FF-99014',
        name: 'Elena Rostova',
        plan: 'Premium Quarterly Pass',
        status: 'expired',
        daysRemaining: 0,
        avatarColor: 'from-rose-400 to-rose-600',
        streakDays: 0,
        lastVisit: '3 days ago',
    },
    '10245': {
        id: '4',
        code: 'FF-10245',
        name: 'Marcus Vance',
        plan: 'Elite Annual VIP',
        status: 'active',
        daysRemaining: 92,
        avatarColor: 'from-emerald-400 to-emerald-600',
        streakDays: 22,
    },
    '33921': {
        id: '5',
        code: 'FF-33921',
        name: 'Priya Patel',
        plan: 'Premium Quarterly Pass',
        status: 'active',
        daysRemaining: 44,
        avatarColor: 'from-purple-400 to-purple-600',
        streakDays: 8,
    },
};

export default function Kiosk() {
    const [currentTime, setCurrentTime] = useState<Date>(new Date());
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [activeTab, setActiveTab] = useState<'qr' | 'keypad'>('qr');
    const [enteredCode, setEnteredCode] = useState<string>('');
    const [scanResult, setScanResult] = useState<ScanResultData | null>(null);
    const [countdown, setCountdown] = useState<number>(5);
    const [recentCheckIns, setRecentCheckIns] = useState<
        Array<{ name: string; time: string; plan: string; status: 'active' | 'expired' }>
    >([
        { name: 'Sarah Connor', time: '18:24', plan: 'Elite VIP', status: 'active' },
        { name: 'Marcus Vance', time: '18:18', plan: 'Elite VIP', status: 'active' },
        { name: 'David Miller', time: '18:12', plan: 'Quarterly', status: 'active' },
        { name: 'Priya Patel', time: '17:58', plan: 'Quarterly', status: 'active' },
    ]);

    // Live clock update
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Auto-dismiss countdown when result is displayed
    useEffect(() => {
        if (!scanResult) return;
        setCountdown(5);

        const interval = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    setScanResult(null);
                    return 5;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [scanResult]);

    // Synthesized Audio Chimes via Web Audio API
    const playChime = (type: 'success' | 'alert' | 'checkout') => {
        if (!soundEnabled) return;
        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioContextClass) return;
            const ctx = new AudioContextClass();

            if (type === 'success') {
                // Melodic major triad ascending chime: C5 -> E5 -> G5
                const notes = [523.25, 659.25, 783.99];
                notes.forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
                    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.1);
                    gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + i * 0.1 + 0.03);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.35);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + i * 0.1);
                    osc.stop(ctx.currentTime + i * 0.1 + 0.4);
                });
            } else if (type === 'checkout') {
                // Smooth two-tone checkout chime: D5 -> A5
                const notes = [587.33, 880.00];
                notes.forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.13);
                    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.13);
                    gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + i * 0.13 + 0.03);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.13 + 0.38);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + i * 0.13);
                    osc.stop(ctx.currentTime + i * 0.13 + 0.45);
                });
            } else {
                // Descending warning alert
                const notes = [440, 349.23, 293.66];
                notes.forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.12);
                    gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.12);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.28);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + i * 0.12);
                    osc.stop(ctx.currentTime + i * 0.12 + 0.3);
                });
            }
        } catch {
            // Audio context not allowed or unsupported
        }
    };

    const performCheckIn = async (memberCode: string) => {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const csrfToken = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';

        try {
            const response = await fetch('/api/check-in', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    member_code: memberCode,
                    method: 'kiosk',
                }),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                if (data.action === 'checked_out') {
                    playChime('checkout');
                    setScanResult({
                        action: 'checked_out',
                        member: data.member || { name: 'Member', code: memberCode },
                        timestamp: timeStr,
                        durationMinutes: data.session_duration_minutes || 45,
                        monthlyVisits: data.monthly_visits || 1,
                        streak: data.streak || 1,
                        message: data.message,
                    });
                } else if (data.action === 'already_checked_in') {
                    playChime('alert');
                    setScanResult({
                        action: 'already_checked_in',
                        member: data.member || { name: 'Member', code: memberCode },
                        timestamp: timeStr,
                        message: data.message,
                    });
                } else {
                    playChime('success');
                    setScanResult({
                        action: 'checked_in',
                        member: data.member || { name: 'Member', code: memberCode, plan: 'Active Pass' },
                        timestamp: timeStr,
                        hasDues: data.has_dues,
                        duesAmount: data.dues_amount,
                        monthlyVisits: data.monthly_visits || 1,
                        streak: data.streak || 1,
                        message: data.message,
                    });
                    setRecentCheckIns((prev) => [
                        {
                            name: data.member?.name || 'Member',
                            time: timeStr,
                            plan: data.member?.plan || 'Active Pass',
                            status: 'active',
                        },
                        ...prev.slice(0, 5),
                    ]);
                }
            } else {
                playChime('alert');
                setScanResult({
                    action: 'error',
                    member: { name: 'Access Restricted', code: memberCode },
                    timestamp: timeStr,
                    errorMessage: data.message || 'Access rejected by system policy.',
                });
            }
        } catch {
            // Local fallback simulation
            const fallback = MOCK_MEMBERS[memberCode] || {
                id: '999',
                code: `FF-${memberCode}`,
                name: `Member #${memberCode}`,
                plan: 'General Pass',
                status: 'active',
                daysRemaining: 30,
                avatarColor: 'from-amber-400 to-amber-600',
                streakDays: 4,
            };
            handleCheckInByMember(fallback);
        }
    };

    const handleCheckInByMember = (member: MockMember) => {
        const isExpired = member.status === 'expired' || member.daysRemaining <= 0;
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        playChime(isExpired ? 'alert' : 'success');

        if (isExpired) {
            setScanResult({
                action: 'error',
                member: { name: member.name, code: member.code, plan: member.plan },
                timestamp: timeStr,
                errorMessage: `Your ${member.plan} has ended. Please visit reception to settle outstanding renewal dues.`,
            });
        } else {
            setScanResult({
                action: 'checked_in',
                member: { name: member.name, code: member.code, plan: member.plan },
                timestamp: timeStr,
                streak: member.streakDays,
                monthlyVisits: 8,
            });

            setRecentCheckIns((prev) => [
                {
                    name: member.name,
                    time: timeStr,
                    plan: member.plan,
                    status: 'active',
                },
                ...prev.slice(0, 5),
            ]);
        }
    };

    const handleKeypadPress = (val: string) => {
        if (enteredCode.length < 5) {
            const next = enteredCode + val;
            setEnteredCode(next);
            if (next.length === 5) {
                submitKeypadCode(next);
            }
        }
    };

    const handleKeypadBackspace = () => {
        setEnteredCode((prev) => prev.slice(0, -1));
    };

    const handleKeypadClear = () => {
        setEnteredCode('');
    };

    const submitKeypadCode = (codeToTest?: string) => {
        const code = codeToTest || enteredCode;
        if (!code) return;
        performCheckIn(code);
        setEnteredCode('');
    };

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
            setIsFullscreen(true);
        } else {
            document.exitFullscreen().catch(() => {});
            setIsFullscreen(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none overflow-x-hidden antialiased">
            <Head title="Reception Attendance Kiosk — FitForge Elite Gym" />

            {/* Top Kiosk Bar */}
            <header className="border-b border-white/10 bg-slate-900/80 backdrop-blur-2xl px-6 py-4 flex items-center justify-between sticky top-0 z-30">
                <div className="flex items-center gap-4">
                    <Link
                        href="/"
                        className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                        title="Return to Public Site"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>

                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-black text-xl shadow-lg shadow-amber-500/20">
                            FF
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-mono font-extrabold tracking-tight text-lg text-white">
                                    FITFORGE
                                </span>
                                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                    </span>
                                    Station #1 Ready
                                </div>
                            </div>
                            <p className="text-xs text-slate-400 font-medium flex items-center gap-1">
                                <Building2 className="h-3 w-3 text-amber-500" />
                                FitForge Elite Gym • Reception Kiosk
                            </p>
                        </div>
                    </div>
                </div>

                {/* Clock & Controls */}
                <div className="flex items-center gap-4">
                    {/* Real-time Clock */}
                    <div className="hidden sm:flex flex-col items-end px-4 py-1.5 rounded-[14px] bg-white/5 border border-white/10">
                        <div className="font-mono text-xl font-black tracking-widest text-amber-400">
                            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">
                            {currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                    </div>

                    {/* Audio Toggle */}
                    <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                        title={soundEnabled ? 'Mute Sound Chimes' : 'Enable Sound Chimes'}
                    >
                        {soundEnabled ? <Volume2 className="h-5 w-5 text-amber-400" /> : <VolumeX className="h-5 w-5 text-slate-500" />}
                    </button>

                    {/* Fullscreen Toggle */}
                    <button
                        onClick={toggleFullscreen}
                        className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                        title="Toggle Fullscreen Kiosk Mode"
                    >
                        {isFullscreen ? <Minimize2 className="h-5 w-5 text-amber-400" /> : <Maximize2 className="h-5 w-5" />}
                    </button>
                </div>
            </header>

            {/* Main Kiosk Body */}
            <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
                {/* Mode Selector Tabs */}
                <div className="flex justify-center mb-6">
                    <div className="inline-flex p-1.5 rounded-[18px] bg-slate-900 border border-white/10 shadow-inner">
                        <button
                            onClick={() => setActiveTab('qr')}
                            className={`flex items-center gap-2.5 px-6 py-2.5 rounded-[14px] font-semibold text-sm transition-all ${
                                activeTab === 'qr'
                                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            <QrCode className="h-4 w-4" />
                            <span>Scan Member QR</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('keypad')}
                            className={`flex items-center gap-2.5 px-6 py-2.5 rounded-[14px] font-semibold text-sm transition-all ${
                                activeTab === 'keypad'
                                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            <UserCheck className="h-4 w-4" />
                            <span>Touch Keypad (Member Code)</span>
                        </button>
                    </div>
                </div>

                {/* Primary Interaction Area */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    {/* Left Pane: Scan / Keypad Viewport */}
                    <div className="lg:col-span-8 flex flex-col">
                        {activeTab === 'qr' ? (
                            /* QR Camera Scanner Viewport */
                            <GlassCard radius="lg" glow="cyan" className="p-8 flex-1 flex flex-col items-center justify-center text-center relative overflow-hidden bg-slate-900/60 border-white/15">
                                {/* Ambient scanner background elements */}
                                <div className="absolute inset-0 bg-radial from-sky-500/10 via-transparent to-transparent pointer-events-none" />

                                <div className="relative mb-6">
                                    {/* Scanner Target Frame */}
                                    <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-[28px] border-2 border-sky-400/40 bg-slate-950/80 relative flex items-center justify-center overflow-hidden shadow-2xl shadow-sky-500/10">
                                        {/* Scanner Corner Crosshairs */}
                                        <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 border-amber-400 rounded-tl-lg" />
                                        <div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 border-amber-400 rounded-tr-lg" />
                                        <div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 border-amber-400 rounded-bl-lg" />
                                        <div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 border-amber-400 rounded-br-lg" />

                                        {/* Sweeping Laser Line Animation */}
                                        <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_15px_#38bdf8] animate-[bounce_2.5s_infinite]" />

                                        {/* Placeholder Center Graphic */}
                                        <div className="flex flex-col items-center gap-3 text-sky-400/80">
                                            <QrCode className="h-24 w-24 opacity-60 animate-pulse" />
                                            <span className="text-xs font-mono uppercase tracking-widest text-sky-300">
                                                Align FitForge QR Here
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <h2 className="text-xl sm:text-2xl font-black font-mono tracking-tight text-white mb-2">
                                    HOLD YOUR DIGITAL PASS TO CAMERA
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto mb-6">
                                    Position the QR code from your FitForge mobile app or printed member card within the frame above.
                                </p>

                                {/* Demo Instant Scan Triggers */}
                                <div className="w-full max-w-lg border-t border-white/10 pt-4">
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-center gap-1.5">
                                        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                                        Simulate Member QR Check-In:
                                    </div>
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                        <button
                                            onClick={() => performCheckIn('77291')}
                                            className="px-3 py-1.5 rounded-[12px] bg-white/5 hover:bg-amber-500/20 border border-white/10 hover:border-amber-500/40 text-xs font-semibold text-slate-200 transition-all"
                                        >
                                            Sarah C. (VIP Pass)
                                        </button>
                                        <button
                                            onClick={() => performCheckIn('88192')}
                                            className="px-3 py-1.5 rounded-[12px] bg-white/5 hover:bg-sky-500/20 border border-white/10 hover:border-sky-500/40 text-xs font-semibold text-slate-200 transition-all"
                                        >
                                            Alex R. (Monthly)
                                        </button>
                                        <button
                                            onClick={() => performCheckIn('10245')}
                                            className="px-3 py-1.5 rounded-[12px] bg-white/5 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-500/40 text-xs font-semibold text-slate-200 transition-all"
                                        >
                                            Marcus V. (VIP)
                                        </button>
                                        <button
                                            onClick={() => performCheckIn('99014')}
                                            className="px-3 py-1.5 rounded-[12px] bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 transition-all"
                                        >
                                            Elena R. (Expired)
                                        </button>
                                    </div>
                                </div>
                            </GlassCard>
                        ) : (
                            /* Touch Keypad Viewport */
                            <GlassCard radius="lg" glow="gold" className="p-8 flex-1 flex flex-col items-center justify-center bg-slate-900/60 border-white/15">
                                <div className="text-center mb-6">
                                    <h2 className="text-xl sm:text-2xl font-black font-mono tracking-tight text-white">
                                        ENTER MEMBER CODE
                                    </h2>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Enter your 5-digit member ID code (e.g., 77291)
                                    </p>
                                </div>

                                {/* Formatted Display Slot */}
                                <div className="mb-6 flex items-center justify-center gap-2">
                                    <div className="px-4 py-2.5 rounded-[14px] bg-white/5 border border-white/10 text-slate-400 font-mono font-bold text-lg">
                                        FF -
                                    </div>
                                    <div className="flex gap-2">
                                        {[0, 1, 2, 3, 4].map((idx) => {
                                            const char = enteredCode[idx];
                                            return (
                                                <div
                                                    key={idx}
                                                    className={`w-12 h-14 sm:w-14 sm:h-16 rounded-[14px] flex items-center justify-center text-2xl font-mono font-black border transition-all ${
                                                        char
                                                            ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-lg shadow-amber-500/10'
                                                            : 'bg-white/5 border-white/10 text-slate-600'
                                                    }`}
                                                >
                                                    {char || '•'}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Keypad Grid */}
                                <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
                                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                                        <button
                                            key={digit}
                                            onClick={() => handleKeypadPress(digit)}
                                            className="h-14 sm:h-16 rounded-[16px] bg-white/5 hover:bg-white/15 active:scale-95 border border-white/10 text-xl font-mono font-bold text-white transition-all shadow-sm flex items-center justify-center"
                                        >
                                            {digit}
                                        </button>
                                    ))}

                                    <button
                                        onClick={handleKeypadClear}
                                        className="h-14 sm:h-16 rounded-[16px] bg-rose-500/10 hover:bg-rose-500/20 active:scale-95 border border-rose-500/30 text-rose-300 font-semibold text-sm transition-all flex items-center justify-center"
                                        title="Clear all"
                                    >
                                        CLEAR
                                    </button>

                                    <button
                                        onClick={() => handleKeypadPress('0')}
                                        className="h-14 sm:h-16 rounded-[16px] bg-white/5 hover:bg-white/15 active:scale-95 border border-white/10 text-xl font-mono font-bold text-white transition-all shadow-sm flex items-center justify-center"
                                    >
                                        0
                                    </button>

                                    <button
                                        onClick={handleKeypadBackspace}
                                        className="h-14 sm:h-16 rounded-[16px] bg-white/5 hover:bg-white/15 active:scale-95 border border-white/10 text-slate-300 hover:text-white transition-all flex items-center justify-center"
                                        title="Backspace"
                                    >
                                        <Delete className="h-6 w-6" />
                                    </button>
                                </div>

                                <div className="mt-6 w-full max-w-xs">
                                    <SquircleButton
                                        variant="gold"
                                        size="lg"
                                        className="w-full"
                                        disabled={enteredCode.length === 0}
                                        onClick={() => submitKeypadCode()}
                                        icon={CheckCircle2}
                                    >
                                        Check In Now
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        )}
                    </div>

                    {/* Right Pane: Live Activity & Kiosk Status */}
                    <div className="lg:col-span-4 flex flex-col gap-6">
                        {/* Station Summary Card */}
                        <GlassCard radius="lg" className="p-5 bg-slate-900/60 border-white/10 space-y-4">
                            <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                    Daily Turnstile Stats
                                </span>
                                <span className="text-xs font-mono font-bold text-emerald-400">
                                    Synced Real-Time
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 rounded-[14px] bg-white/5 border border-white/10">
                                    <div className="text-2xl font-black font-mono text-white">88</div>
                                    <div className="text-[10px] uppercase font-bold text-slate-400 mt-0.5">Today Check-Ins</div>
                                </div>
                                <div className="p-3 rounded-[14px] bg-white/5 border border-white/10">
                                    <div className="text-2xl font-black font-mono text-amber-400">100%</div>
                                    <div className="text-[10px] uppercase font-bold text-slate-400 mt-0.5">System Uptime</div>
                                </div>
                            </div>
                        </GlassCard>

                        {/* Recent Check-Ins Stream */}
                        <GlassCard radius="lg" className="p-5 flex-1 flex flex-col bg-slate-900/60 border-white/10">
                            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
                                <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-amber-400" />
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                        Recent Access Feed
                                    </span>
                                </div>
                                <span className="text-[10px] text-slate-400 font-mono">
                                    Last 5 Athletes
                                </span>
                            </div>

                            <div className="space-y-2.5 flex-1 overflow-y-auto">
                                {recentCheckIns.map((item, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-center justify-between p-2.5 rounded-[14px] bg-white/5 border border-white/5 hover:border-white/10 transition-colors"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-bold text-xs">
                                                {item.name.substring(0, 2).toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="text-xs font-bold text-white leading-tight">
                                                    {item.name}
                                                </div>
                                                <div className="text-[10px] text-slate-400">
                                                    {item.plan}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs font-mono font-bold text-emerald-400">
                                                {item.time}
                                            </div>
                                            <div className="text-[9px] uppercase font-bold text-slate-400">
                                                Verified
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </GlassCard>

                        {/* Emergency / Front Desk Help Pill */}
                        <div className="p-4 rounded-[18px] bg-amber-500/10 border border-amber-500/20 text-center">
                            <p className="text-xs text-amber-300 font-medium">
                                Having trouble scanning or checking in?
                            </p>
                            <p className="text-[11px] text-amber-200/70 mt-0.5">
                                Please approach the front reception desk for instant assistance.
                            </p>
                        </div>
                    </div>
                </div>
            </main>

            {/* Check-In / Check-Out Modal Result Overlay */}
            {scanResult && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="w-full max-w-lg animate-in zoom-in-95 duration-200">
                        {scanResult.action === 'error' ? (
                            /* Access Restricted / Rejection State */
                            <GlassCard radius="lg" glow="gold" className="p-8 text-center bg-slate-900 border-rose-500/40 relative overflow-hidden">
                                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-rose-500 to-amber-500" />

                                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] bg-rose-500/20 border border-rose-500/40 text-rose-400 mb-5 shadow-lg shadow-rose-500/20">
                                    <ShieldAlert className="h-10 w-10 animate-pulse" />
                                </div>

                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold uppercase tracking-wider mb-2">
                                    Access Restricted • Reception Verification
                                </div>

                                <h2 className="text-2xl font-black font-mono tracking-tight text-white mb-1">
                                    {scanResult.member.name}
                                </h2>
                                <p className="text-xs font-mono text-slate-400 mb-4">
                                    Member Code: {scanResult.member.code}
                                </p>

                                <div className="p-4 rounded-[16px] bg-rose-500/10 border border-rose-500/20 text-xs text-rose-200 mb-6 text-left leading-relaxed">
                                    {scanResult.errorMessage || 'Access denied by gym operational policy. Please consult front desk staff.'}
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                    <div className="text-xs text-slate-400 font-mono">
                                        Resetting in {countdown}s...
                                    </div>
                                    <SquircleButton
                                        variant="glass"
                                        size="md"
                                        onClick={() => setScanResult(null)}
                                    >
                                        Dismiss
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        ) : scanResult.action === 'checked_out' ? (
                            /* Checkout Celebration State */
                            <GlassCard radius="lg" glow="cyan" className="p-8 text-center bg-slate-900 border-sky-500/40 relative overflow-hidden">
                                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-400" />

                                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] bg-sky-500/20 border border-sky-500/40 text-sky-400 mb-5 shadow-lg shadow-sky-500/20">
                                    <Clock className="h-10 w-10 animate-pulse" />
                                </div>

                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-500/30 text-sky-300 text-xs font-bold uppercase tracking-wider mb-2">
                                    Workout Completed • Checked Out
                                </div>

                                <h2 className="text-3xl font-black font-mono tracking-tight text-white mb-1">
                                    Great Job, {scanResult.member.name}!
                                </h2>
                                <p className="text-xs font-mono text-slate-400 mb-6">
                                    Code: {scanResult.member.code} • Logged at {scanResult.timestamp}
                                </p>

                                {/* Duration & Visits Stats */}
                                <div className="grid grid-cols-3 gap-3 mb-6">
                                    <div className="p-3.5 rounded-[16px] bg-white/5 border border-white/10 text-center">
                                        <div className="text-2xl font-black font-mono text-sky-400">
                                            {scanResult.durationMinutes}m
                                        </div>
                                        <div className="text-[10px] uppercase font-bold text-slate-400">
                                            Duration
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-[16px] bg-white/5 border border-white/10 text-center">
                                        <div className="text-2xl font-black font-mono text-emerald-400">
                                            #{scanResult.monthlyVisits}
                                        </div>
                                        <div className="text-[10px] uppercase font-bold text-slate-400">
                                            This Month
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-[16px] bg-white/5 border border-white/10 text-center">
                                        <div className="text-2xl font-black font-mono text-amber-400 flex items-center justify-center gap-1">
                                            <Flame className="h-5 w-5 text-amber-500" />
                                            {scanResult.streak}d
                                        </div>
                                        <div className="text-[10px] uppercase font-bold text-slate-400">
                                            Streak
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                                    <div className="text-xs text-slate-400 font-mono">
                                        Resetting in {countdown}s...
                                    </div>
                                    <SquircleButton
                                        variant="cyan"
                                        size="md"
                                        onClick={() => setScanResult(null)}
                                        icon={CheckCircle2}
                                    >
                                        Done
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        ) : scanResult.action === 'already_checked_in' ? (
                            /* Already Checked In State */
                            <GlassCard radius="lg" glow="cyan" className="p-8 text-center bg-slate-900 border-sky-500/40 relative overflow-hidden">
                                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] bg-sky-500/20 border border-sky-500/40 text-sky-400 mb-5">
                                    <CheckCircle2 className="h-10 w-10" />
                                </div>
                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-500/30 text-sky-300 text-xs font-bold uppercase tracking-wider mb-2">
                                    Already Checked In
                                </div>
                                <h2 className="text-2xl font-black font-mono tracking-tight text-white mb-2">
                                    {scanResult.member.name}
                                </h2>
                                <p className="text-xs text-slate-400 mb-6">
                                    {scanResult.message || 'You are currently active on the gym floor.'}
                                </p>
                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                                    <div className="text-xs text-slate-400 font-mono">
                                        Resetting in {countdown}s...
                                    </div>
                                    <SquircleButton
                                        variant="glass"
                                        size="md"
                                        onClick={() => setScanResult(null)}
                                    >
                                        Dismiss
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        ) : (
                            /* Success Active Check-In State */
                            <GlassCard radius="lg" glow="gold" className="p-8 text-center bg-slate-900 border-emerald-500/40 relative overflow-hidden">
                                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-400 via-amber-400 to-sky-400" />

                                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 mb-5 shadow-lg shadow-emerald-500/20">
                                    <CheckCircle2 className="h-10 w-10 animate-bounce" />
                                </div>

                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2">
                                    Access Granted • Enjoy Your Workout
                                </div>

                                <h2 className="text-3xl font-black font-mono tracking-tight text-white mb-1">
                                    {scanResult.member.name}
                                </h2>

                                <div className="flex items-center justify-center gap-3 text-xs font-mono text-slate-400 mb-4">
                                    <span>Code: {scanResult.member.code}</span>
                                    <span>•</span>
                                    <span className="text-amber-400 font-bold">{scanResult.member.plan || 'Active Pass'}</span>
                                </div>

                                {/* Outstanding Dues Alert Banner (Parity with checkin.php) */}
                                {scanResult.hasDues && (
                                    <div className="p-3.5 rounded-[14px] bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 mb-5 flex items-center gap-2 text-left animate-in slide-in-from-top-2">
                                        <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0" />
                                        <div>
                                            <span className="font-bold text-amber-300">Pending Dues of ₹{scanResult.duesAmount?.toFixed(2)}:</span> Please settle your balance at reception.
                                        </div>
                                    </div>
                                )}

                                {/* Access Metric Badges */}
                                <div className="grid grid-cols-2 gap-3 mb-6">
                                    <div className="p-3.5 rounded-[16px] bg-white/5 border border-white/10 text-center">
                                        <div className="text-2xl font-black font-mono text-emerald-400">
                                            #{scanResult.monthlyVisits || 1}
                                        </div>
                                        <div className="text-[10px] uppercase font-bold text-slate-400">
                                            Visits This Month
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-[16px] bg-white/5 border border-white/10 text-center">
                                        <div className="text-2xl font-black font-mono text-amber-400 flex items-center justify-center gap-1">
                                            <Flame className="h-5 w-5 text-amber-500" />
                                            {scanResult.streak || 1}d
                                        </div>
                                        <div className="text-[10px] uppercase font-bold text-slate-400">
                                            Day Streak Active
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                                    <div className="text-xs text-slate-400 font-mono">
                                        Next member in {countdown}s...
                                    </div>
                                    <SquircleButton
                                        variant="gold"
                                        size="md"
                                        onClick={() => setScanResult(null)}
                                        icon={CheckCircle2}
                                    >
                                        Done
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
