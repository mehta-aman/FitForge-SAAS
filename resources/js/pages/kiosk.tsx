import React, { useState, useEffect, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { PageTransition } from '@/components/ui/animated';
import { GymLogo, useGymFavicon } from '@/components/gym-logo';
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
    UserCheck,
    MapPin,
    Phone,
} from 'lucide-react';

export interface KioskGym {
    id: number;
    name: string;
    slug: string;
    brand_color?: string;
    currency_symbol?: string;
    logo_url?: string | null;
    secondary_logo_url?: string | null;
    favicon_url?: string | null;
    address?: string | null;
    phone?: string | null;
    operating_hours?: string | null;
}

export interface KioskStation {
    id: number;
    name: string;
    station_code: string;
    status: string;
    sound_enabled: boolean;
    keypad_enabled: boolean;
    camera_scanner_enabled: boolean;
}

export interface DailyStats {
    todayCheckIns: number;
    activeOnFloor: number;
    systemUptime: string;
}

export interface RecentCheckInItem {
    name: string;
    code: string;
    plan: string;
    time: string;
    status: string;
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

export interface KioskProps {
    isDemo?: boolean;
    gym?: KioskGym;
    kiosk?: KioskStation;
    dailyStats?: DailyStats;
    recentCheckIns?: RecentCheckInItem[];
    auth?: {
        id: number;
        name: string;
        role: string;
    } | null;
}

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
};

export default function Kiosk(props: KioskProps) {
    const isDemo = Boolean(props.isDemo);
    const gym = props.gym;
    const kiosk = props.kiosk;

    const gymName = gym?.name || (isDemo ? 'FitForge Elite Gym (Demo Sandbox)' : 'FitForge Attendance Kiosk');
    const stationCode = kiosk?.station_code || (isDemo ? 'KSK-DEMO-01' : 'KSK-STATION-01');
    const stationName = kiosk?.name || 'Reception Kiosk';
    const brandColor = gym?.brand_color || '#f01824';
    const currencySymbol = gym?.currency_symbol || '₹';
    useGymFavicon(gym?.favicon_url);

    const [currentTime, setCurrentTime] = useState<Date>(new Date());
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(kiosk?.sound_enabled ?? true);
    const [activeTab, setActiveTab] = useState<'qr' | 'keypad'>('qr');
    const [enteredCode, setEnteredCode] = useState<string>('');
    const [activeKeyFlash, setActiveKeyFlash] = useState<string | null>(null);
    const [scanResult, setScanResult] = useState<ScanResultData | null>(null);
    const [countdown, setCountdown] = useState<number>(5);

    // Race-free refs for fast PC keyboard typing & USB scanner wedge support
    const codeRef = useRef<string>('');
    const activeTabRef = useRef<'qr' | 'keypad'>(activeTab);
    const scanResultRef = useRef<ScanResultData | null>(scanResult);
    const qrBufferRef = useRef<string>('');
    const qrResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const qrTabBtnRef = useRef<HTMLButtonElement | null>(null);
    const keypadTabBtnRef = useRef<HTMLButtonElement | null>(null);
    const keypadBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    activeTabRef.current = activeTab;
    scanResultRef.current = scanResult;

    const triggerKeyFlash = (key: string) => {
        setActiveKeyFlash(key);
        if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
        flashTimerRef.current = setTimeout(() => setActiveKeyFlash(null), 160);
    };

    const setCodeSynced = (next: string) => {
        codeRef.current = next;
        setEnteredCode(next);
    };

    // Dynamic Turnstile Stats and Check-In Feed strictly scoped to this Gym
    const [stats, setStats] = useState<DailyStats>(
        props.dailyStats || {
            todayCheckIns: isDemo ? 88 : 0,
            activeOnFloor: isDemo ? 14 : 0,
            systemUptime: '100%',
        }
    );

    const [recentCheckIns, setRecentCheckIns] = useState<RecentCheckInItem[]>(
        props.recentCheckIns || []
    );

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
                const notes = [587.33, 880.0];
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

    // Execute Check-In / Check-Out via Gym Turnstile API
    const performCheckIn = async (memberCode: string) => {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const csrfToken = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';

        const endpoint = gym?.slug && !isDemo
            ? `/api/kiosk/${gym.slug}/check-in`
            : '/api/check-in';

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    member_code: memberCode,
                    gym_slug: gym?.slug,
                    gym_id: gym?.id,
                    method: activeTab === 'qr' ? 'qr_scan' : 'kiosk',
                    is_demo: isDemo,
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
                    setStats((prev) => ({
                        ...prev,
                        activeOnFloor: Math.max(0, (data.active_on_floor ?? (prev.activeOnFloor - 1))),
                    }));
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
                            code: data.member?.code || memberCode,
                            time: timeStr,
                            plan: data.member?.plan || 'Active Pass',
                            status: 'active',
                        },
                        ...prev.slice(0, 5),
                    ]);
                    setStats((prev) => ({
                        ...prev,
                        todayCheckIns: prev.todayCheckIns + 1,
                        activeOnFloor: data.active_on_floor ?? (prev.activeOnFloor + 1),
                    }));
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
            if (isDemo) {
                // Local fallback simulation in demo mode only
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
            } else {
                playChime('alert');
                setScanResult({
                    action: 'error',
                    member: { name: 'Connection Error', code: memberCode },
                    timestamp: timeStr,
                    errorMessage: 'Unable to communicate with the gym turnstile server. Please ask the front desk reception for assistance.',
                });
            }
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
                    code: member.code,
                    time: timeStr,
                    plan: member.plan,
                    status: 'active',
                },
                ...prev.slice(0, 5),
            ]);
            setStats((prev) => ({
                ...prev,
                todayCheckIns: prev.todayCheckIns + 1,
                activeOnFloor: prev.activeOnFloor + 1,
            }));
        }
    };

    const handleKeypadPress = (val: string) => {
        triggerKeyFlash(val);
        if (codeRef.current.length < 5) {
            const next = codeRef.current + val;
            setCodeSynced(next);
            if (next.length === 5) {
                submitKeypadCode(next);
            }
        }
    };

    const handleKeypadBackspace = () => {
        triggerKeyFlash('backspace');
        setCodeSynced(codeRef.current.slice(0, -1));
    };

    const handleKeypadClear = () => {
        triggerKeyFlash('clear');
        setCodeSynced('');
    };

    const submitKeypadCode = (codeToTest?: string) => {
        const code = codeToTest ?? codeRef.current;
        if (!code) return;
        triggerKeyFlash('submit');
        setCodeSynced('');
        performCheckIn(code);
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

    const performCheckInRef = useRef(performCheckIn);
    performCheckInRef.current = performCheckIn;

    // Full PC keyboard & USB barcode scanner control
    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if (e.metaKey || e.ctrlKey || e.altKey) return;

            const target = e.target as HTMLElement | null;
            const tagName = target?.tagName?.toLowerCase();
            if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
                return;
            }

            // 1. If a result modal is open, Escape/Enter/Space dismisses it cleanly
            if (scanResultRef.current) {
                if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setScanResult(null);
                }
                return;
            }

            const isFocusedButtonOrLink = Boolean(target?.closest('button, a'));

            // 2. Digit keys (0-9 on top row or Numpad) work anywhere on PC
            if (/^[0-9]$/.test(e.key)) {
                e.preventDefault();

                // If scanning a non-numeric QR/barcode token via USB scanner wedge, append to QR buffer
                if (activeTabRef.current === 'qr' && qrBufferRef.current.length > 0) {
                    qrBufferRef.current += e.key;
                    if (qrResetTimerRef.current) clearTimeout(qrResetTimerRef.current);
                    qrResetTimerRef.current = setTimeout(() => {
                        qrBufferRef.current = '';
                    }, 1500);
                    return;
                }

                // Switch from QR tab to Touch Keypad seamlessly when user types numbers on PC
                if (activeTabRef.current !== 'keypad') {
                    setActiveTab('keypad');
                    activeTabRef.current = 'keypad';
                }

                handleKeypadPress(e.key);
                return;
            }

            // 3. Backspace deletes last digit
            if (e.key === 'Backspace') {
                if (activeTabRef.current === 'qr' && qrBufferRef.current.length > 0) {
                    e.preventDefault();
                    qrBufferRef.current = qrBufferRef.current.slice(0, -1);
                    return;
                }
                if (activeTabRef.current === 'keypad' || codeRef.current.length > 0) {
                    e.preventDefault();
                    handleKeypadBackspace();
                }
                return;
            }

            // 4. Escape / Delete clears entered code or QR scanner buffer
            if (e.key === 'Escape' || e.key === 'Delete') {
                qrBufferRef.current = '';
                if (codeRef.current.length > 0) {
                    e.preventDefault();
                    handleKeypadClear();
                }
                return;
            }

            // 5. Enter submits buffered QR scan or keypad code (unless user focused a specific other button)
            if (e.key === 'Enter') {
                if (activeTabRef.current === 'qr' && qrBufferRef.current.length >= 4) {
                    e.preventDefault();
                    const scanned = qrBufferRef.current.trim();
                    qrBufferRef.current = '';
                    performCheckInRef.current(scanned);
                    return;
                }

                if (
                    activeTabRef.current === 'keypad' &&
                    codeRef.current.length > 0 &&
                    (!isFocusedButtonOrLink || target?.getAttribute('data-kiosk-submit') === 'true')
                ) {
                    e.preventDefault();
                    submitKeypadCode();
                    return;
                }
                return;
            }

            // 6. Toggle tabs quickly with Q / K or Left / Right arrows when not inside keypad grid
            if (e.key === 'k' || e.key === 'K') {
                if (!qrBufferRef.current) {
                    e.preventDefault();
                    setActiveTab('keypad');
                    keypadTabBtnRef.current?.focus();
                }
                return;
            }

            // 7. Capture USB QR scanner wedge characters on QR tab (e.g., qr_... or FF-...)
            if (activeTabRef.current === 'qr' && e.key.length === 1 && /^[a-zA-Z0-9\-_]$/.test(e.key)) {
                if ((e.key === 'm' || e.key === 'M') && qrBufferRef.current === '') {
                    e.preventDefault();
                    setSoundEnabled((prev) => !prev);
                    return;
                }
                if ((e.key === 'f' || e.key === 'F') && qrBufferRef.current === '') {
                    e.preventDefault();
                    toggleFullscreen();
                    return;
                }
                qrBufferRef.current += e.key;
                if (qrResetTimerRef.current) clearTimeout(qrResetTimerRef.current);
                qrResetTimerRef.current = setTimeout(() => {
                    qrBufferRef.current = '';
                }, 1500);
                return;
            }

            // 8. Global shortcuts (Q = QR tab, C = Clear, M = Mute, F = Fullscreen)
            if (!isFocusedButtonOrLink || activeTabRef.current === 'keypad') {
                if (e.key === 'q' || e.key === 'Q') {
                    e.preventDefault();
                    setActiveTab('qr');
                    qrTabBtnRef.current?.focus();
                } else if (e.key === 'c' || e.key === 'C') {
                    if (activeTabRef.current === 'keypad') {
                        e.preventDefault();
                        handleKeypadClear();
                    }
                } else if (e.key === 'm' || e.key === 'M') {
                    e.preventDefault();
                    setSoundEnabled((prev) => !prev);
                } else if (e.key === 'f' || e.key === 'F') {
                    e.preventDefault();
                    toggleFullscreen();
                }
            }
        };

        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, []);

    // Arrow-key navigation inside the 3x4 keypad grid
    const keypadOrder = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'backspace'];
    const handleKeypadGridArrow = (e: React.KeyboardEvent, keyId: string) => {
        const idx = keypadOrder.indexOf(keyId);
        if (idx === -1) return;

        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % keypadOrder.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + keypadOrder.length) % keypadOrder.length;
        else if (e.key === 'ArrowDown') nextIdx = (idx + 3) % keypadOrder.length;
        else if (e.key === 'ArrowUp') nextIdx = (idx - 3 + keypadOrder.length) % keypadOrder.length;

        if (nextIdx !== -1) {
            e.preventDefault();
            keypadBtnRefs.current[keypadOrder[nextIdx]]?.focus();
        }
    };

    return (
        <PageTransition className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none overflow-x-hidden antialiased">
            <Head title={`Reception Attendance Kiosk — ${gymName}`} />

            {/* Top Kiosk Bar */}
            <header className="border-b border-white/10 bg-slate-900/80 backdrop-blur-2xl px-6 py-4 flex items-center justify-between sticky top-0 z-30">
                <div className="flex items-center gap-4">
                    <Link
                        href={gym?.slug && !isDemo ? `/gym/${gym.slug}` : '/'}
                        className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                        title={gym?.slug && !isDemo ? `Return to ${gymName} Portal` : 'Return to Public Site'}
                        aria-label={gym?.slug && !isDemo ? `Return to ${gymName} Portal` : 'Return to Public Site'}
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>

                    <div className="flex items-center gap-3">
                        <GymLogo
                            gym={gym}
                            size="md"
                            rounded="lg"
                            className="drop-shadow-md"
                        />
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="type-h4 font-mono text-white tracking-wide">
                                    {gymName.toUpperCase()}
                                </span>

                                <div className="inline-flex items-center gap-1.5 squircle-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 type-pill text-[10px] text-emerald-400">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                    </span>
                                    {stationCode} Ready
                                </div>

                                {isDemo && (
                                    <div className="inline-flex items-center gap-1 squircle-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                                        <Sparkles className="h-3 w-3 text-amber-400" />
                                        Demo Sandbox
                                    </div>
                                )}
                            </div>

                            <p className="type-caption text-slate-400 font-medium flex items-center gap-1.5 mt-0.5">
                                <Building2 className="h-3 w-3" style={{ color: brandColor }} />
                                <span>{gymName} • {stationName}</span>
                                {gym?.address && (
                                    <>
                                        <span className="text-slate-600">•</span>
                                        <span className="truncate max-w-[200px] text-slate-400">{gym.address}</span>
                                    </>
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Clock & Controls */}
                <div className="flex items-center gap-4">
                    {/* Real-time Clock */}
                    <div className="hidden sm:flex flex-col items-end px-4 py-1.5 squircle-md bg-white/5 border border-white/10">
                        <div className="text-xl type-metric tracking-widest text-brand-red" style={{ color: brandColor }}>
                            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                        <div className="type-caption text-slate-400 font-medium">
                            {currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                    </div>

                    {/* Audio Toggle */}
                    <button
                        type="button"
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                        title={soundEnabled ? 'Mute Sound Chimes (M)' : 'Enable Sound Chimes (M)'}
                        aria-label={soundEnabled ? 'Mute Sound Chimes' : 'Enable Sound Chimes'}
                        aria-pressed={!soundEnabled}
                    >
                        {soundEnabled ? <Volume2 className="h-5 w-5 text-brand-red" style={{ color: brandColor }} /> : <VolumeX className="h-5 w-5 text-slate-500" />}
                    </button>

                    {/* Fullscreen Toggle */}
                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                        title="Toggle Fullscreen Kiosk Mode (F)"
                        aria-label="Toggle Fullscreen Kiosk Mode"
                        aria-pressed={isFullscreen}
                    >
                        {isFullscreen ? <Minimize2 className="h-5 w-5 text-brand-red" style={{ color: brandColor }} /> : <Maximize2 className="h-5 w-5" />}
                    </button>
                </div>
            </header>

            {/* Main Kiosk Body */}
            <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
                {/* Mode Selector Tabs */}
                <div className="flex justify-center mb-6">
                    <div
                        role="tablist"
                        aria-label="Kiosk Check-In Mode"
                        className="inline-flex p-1.5 rounded-[18px] bg-slate-900 border border-white/10 shadow-inner"
                    >
                        <button
                            ref={qrTabBtnRef}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'qr'}
                            onClick={() => setActiveTab('qr')}
                            onKeyDown={(e) => {
                                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                                    e.preventDefault();
                                    setActiveTab('keypad');
                                    keypadTabBtnRef.current?.focus();
                                }
                            }}
                            className={`flex items-center gap-2.5 px-6 py-2.5 rounded-[14px] font-semibold text-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
                                activeTab === 'qr'
                                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            <QrCode className="h-4 w-4" />
                            <span>Scan Member QR</span>
                        </button>
                        <button
                            ref={keypadTabBtnRef}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'keypad'}
                            onClick={() => setActiveTab('keypad')}
                            onKeyDown={(e) => {
                                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                                    e.preventDefault();
                                    setActiveTab('qr');
                                    qrTabBtnRef.current?.focus();
                                }
                            }}
                            className={`flex items-center gap-2.5 px-6 py-2.5 rounded-[14px] font-semibold text-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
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
                                        <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 rounded-tl-lg" style={{ borderColor: brandColor }} />
                                        <div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 rounded-tr-lg" style={{ borderColor: brandColor }} />
                                        <div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 rounded-bl-lg" style={{ borderColor: brandColor }} />
                                        <div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 rounded-br-lg" style={{ borderColor: brandColor }} />

                                        {/* Sweeping Laser Line Animation */}
                                        <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_15px_#38bdf8] animate-[bounce_2.5s_infinite]" />

                                        {/* Placeholder Center Graphic */}
                                        <div className="flex flex-col items-center gap-3 text-sky-400/80">
                                            <QrCode className="h-24 w-24 opacity-60 animate-pulse" />
                                            <span className="text-xs font-mono uppercase tracking-widest text-sky-300">
                                                Align {gymName} QR Here
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <h2 className="text-xl sm:text-2xl font-black font-mono tracking-tight text-white mb-2">
                                    HOLD YOUR DIGITAL PASS TO CAMERA
                                </h2>
                                <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto mb-6">
                                    Position the QR code from your member dashboard or digital pass card within the scanner frame.
                                </p>

                                {/* Demo Instant Scan Triggers - STRICTLY RENDERED IN DEMO MODE ONLY */}
                                {isDemo && (
                                    <div className="w-full max-w-lg border-t border-white/10 pt-4">
                                        <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-3 flex items-center justify-center gap-1.5">
                                            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                                            Demo Simulation Triggers (Sandbox Only):
                                        </div>
                                        <div className="flex flex-wrap items-center justify-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => performCheckIn('77291')}
                                                className="px-3 py-1.5 rounded-[12px] bg-white/5 hover:bg-amber-500/20 border border-white/10 hover:border-amber-500/40 text-xs font-semibold text-slate-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                                            >
                                                Sarah C. (VIP Pass)
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => performCheckIn('88192')}
                                                className="px-3 py-1.5 rounded-[12px] bg-white/5 hover:bg-sky-500/20 border border-white/10 hover:border-sky-500/40 text-xs font-semibold text-slate-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                                            >
                                                Alex R. (Monthly)
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => performCheckIn('10245')}
                                                className="px-3 py-1.5 rounded-[12px] bg-white/5 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-500/40 text-xs font-semibold text-slate-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                                            >
                                                Marcus V. (VIP)
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => performCheckIn('99014')}
                                                className="px-3 py-1.5 rounded-[12px] bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                                            >
                                                Elena R. (Expired)
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <p className="text-[11px] font-mono text-slate-500 mt-5">
                                    PC Keyboard: Type member digits <span className="text-slate-300">0–9</span> directly or press <span className="text-slate-300">K</span> for Keypad • <span className="text-slate-300">M</span> Mute • <span className="text-slate-300">F</span> Fullscreen
                                </p>
                            </GlassCard>
                        ) : (
                            /* Touch Keypad Viewport */
                            <GlassCard radius="lg" glow="red" className="p-8 flex-1 flex flex-col items-center justify-center bg-slate-900/60 border-white/15">
                                <div className="text-center mb-6">
                                    <h2 className="text-xl sm:text-2xl font-black font-mono tracking-tight text-white">
                                        ENTER MEMBER CODE
                                    </h2>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Enter your 5-digit member ID code (type on PC keyboard or tap below)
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
                                                            ? 'bg-amber-500/20 border-brand-red text-amber-300 shadow-lg shadow-amber-500/10'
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
                                <div className="grid grid-cols-3 gap-3 w-full max-w-xs" role="group" aria-label="Numeric Member Code Keypad">
                                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                                        <button
                                            key={digit}
                                            ref={(el) => {
                                                keypadBtnRefs.current[digit] = el;
                                            }}
                                            type="button"
                                            onClick={() => handleKeypadPress(digit)}
                                            onKeyDown={(e) => handleKeypadGridArrow(e, digit)}
                                            aria-label={`Digit ${digit}`}
                                            className={`h-14 sm:h-16 rounded-[16px] border text-xl font-mono font-bold text-white transition-all shadow-sm flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
                                                activeKeyFlash === digit
                                                    ? 'scale-95 bg-amber-500/30 border-amber-400 text-amber-200 shadow-lg shadow-amber-500/20'
                                                    : 'bg-white/5 hover:bg-white/15 active:scale-95 border-white/10'
                                            }`}
                                        >
                                            {digit}
                                        </button>
                                    ))}

                                    <button
                                        ref={(el) => {
                                            keypadBtnRefs.current['clear'] = el;
                                        }}
                                        type="button"
                                        onClick={handleKeypadClear}
                                        onKeyDown={(e) => handleKeypadGridArrow(e, 'clear')}
                                        aria-label="Clear entered code"
                                        className={`h-14 sm:h-16 rounded-[16px] border text-rose-300 font-semibold text-sm transition-all flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
                                            activeKeyFlash === 'clear'
                                                ? 'scale-95 bg-rose-500/35 border-rose-400 text-rose-100'
                                                : 'bg-rose-500/10 hover:bg-rose-500/20 active:scale-95 border-rose-500/30'
                                        }`}
                                        title="Clear all (Esc or Delete)"
                                    >
                                        CLEAR
                                    </button>

                                    <button
                                        ref={(el) => {
                                            keypadBtnRefs.current['0'] = el;
                                        }}
                                        type="button"
                                        onClick={() => handleKeypadPress('0')}
                                        onKeyDown={(e) => handleKeypadGridArrow(e, '0')}
                                        aria-label="Digit 0"
                                        className={`h-14 sm:h-16 rounded-[16px] border text-xl font-mono font-bold text-white transition-all shadow-sm flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
                                            activeKeyFlash === '0'
                                                ? 'scale-95 bg-amber-500/30 border-amber-400 text-amber-200 shadow-lg shadow-amber-500/20'
                                                : 'bg-white/5 hover:bg-white/15 active:scale-95 border-white/10'
                                        }`}
                                    >
                                        0
                                    </button>

                                    <button
                                        ref={(el) => {
                                            keypadBtnRefs.current['backspace'] = el;
                                        }}
                                        type="button"
                                        onClick={handleKeypadBackspace}
                                        onKeyDown={(e) => handleKeypadGridArrow(e, 'backspace')}
                                        aria-label="Backspace"
                                        className={`h-14 sm:h-16 rounded-[16px] border text-slate-300 hover:text-white transition-all flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
                                            activeKeyFlash === 'backspace'
                                                ? 'scale-95 bg-amber-500/25 border-amber-400 text-white'
                                                : 'bg-white/5 hover:bg-white/15 active:scale-95 border-white/10'
                                        }`}
                                        title="Backspace"
                                    >
                                        <Delete className="h-6 w-6" />
                                    </button>
                                </div>

                                <div className="mt-6 w-full max-w-xs">
                                    <SquircleButton
                                        variant="primary"
                                        size="lg"
                                        data-kiosk-submit="true"
                                        className={`w-full ${activeKeyFlash === 'submit' ? 'scale-[0.98] ring-2 ring-amber-400' : ''}`}
                                        disabled={enteredCode.length === 0}
                                        onClick={() => submitKeypadCode()}
                                        icon={CheckCircle2}
                                    >
                                        Check In Now
                                    </SquircleButton>
                                </div>

                                <p className="text-[11px] font-mono text-slate-500 mt-4 text-center">
                                    PC Keyboard: <span className="text-slate-300">0–9</span> Digits • <span className="text-slate-300">Arrow Keys</span> Navigate • <span className="text-slate-300">Enter</span> Submit • <span className="text-slate-300">Esc</span> Clear
                                </p>
                            </GlassCard>
                        )}
                    </div>

                    {/* Right Pane: Live Turnstile Stats & Recent Check-Ins */}
                    <div className="lg:col-span-4 flex flex-col gap-6">
                        {/* Daily Turnstile Stats Card */}
                        <GlassCard radius="lg" className="p-5 bg-slate-900/60 border-white/10 space-y-4">
                            <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                    Daily Turnstile Stats
                                </span>
                                <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                    </span>
                                    Live Sync
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3.5 rounded-[14px] bg-white/5 border border-white/10">
                                    <div className="text-2xl font-black font-mono text-white">
                                        {stats.todayCheckIns}
                                    </div>
                                    <div className="text-[10px] uppercase font-bold text-slate-400 mt-0.5">
                                        Today Check-Ins
                                    </div>
                                </div>
                                <div className="p-3.5 rounded-[14px] bg-white/5 border border-white/10">
                                    <div className="text-2xl font-black font-mono text-emerald-400">
                                        {stats.activeOnFloor}
                                    </div>
                                    <div className="text-[10px] uppercase font-bold text-slate-400 mt-0.5">
                                        Active On Floor
                                    </div>
                                </div>
                            </div>
                        </GlassCard>

                        {/* Recent Access Feed */}
                        <GlassCard radius="lg" className="p-5 flex-1 flex flex-col bg-slate-900/60 border-white/10">
                            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
                                <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-brand-red" style={{ color: brandColor }} />
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                        Recent Access Feed
                                    </span>
                                </div>
                                <span className="text-[10px] text-slate-400 font-mono">
                                    {recentCheckIns.length} Logged Today
                                </span>
                            </div>

                            <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[340px]">
                                {recentCheckIns.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-48 text-center p-4 rounded-[14px] bg-white/[0.02] border border-dashed border-white/10">
                                        <UserCheck className="h-8 w-8 text-slate-600 mb-2" />
                                        <p className="text-xs font-semibold text-slate-400">No Check-Ins Yet Today</p>
                                        <p className="text-[11px] text-slate-500 mt-1 max-w-[200px]">
                                            Scan a member QR pass or use the keypad to log the first visit.
                                        </p>
                                    </div>
                                ) : (
                                    recentCheckIns.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between p-2.5 rounded-[14px] bg-white/5 border border-white/5 hover:border-white/10 transition-colors"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div
                                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-white font-bold text-xs"
                                                    style={{ backgroundColor: brandColor }}
                                                >
                                                    {item.name.substring(0, 2).toUpperCase()}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-white leading-tight truncate">
                                                        {item.name}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 truncate">
                                                        {item.plan} • {item.code}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className="text-xs font-mono font-bold text-emerald-400">
                                                    {item.time}
                                                </div>
                                                <div className="text-[9px] uppercase font-bold text-slate-400">
                                                    {item.status === 'checked_out' ? 'Checked Out' : 'Verified'}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </GlassCard>

                        {/* Front Desk Reception Assistance */}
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
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Kiosk Check-In Result"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
                >
                    <div className="w-full max-w-lg animate-in zoom-in-95 duration-200">
                        {scanResult.action === 'error' ? (
                            /* Access Restricted / Rejection State (Strict Multi-Tenant Fail-Closed Notice) */
                            <GlassCard radius="lg" glow="red" className="p-8 text-center bg-slate-900 border-rose-500/40 relative overflow-hidden">
                                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-rose-500 to-amber-500" />

                                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] bg-rose-500/20 border border-rose-500/40 text-rose-400 mb-5 shadow-lg shadow-rose-500/20">
                                    <ShieldAlert className="h-10 w-10 animate-pulse" />
                                </div>

                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold uppercase tracking-wider mb-2">
                                    Access Restricted • Turnstile Security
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
                                        <div className="text-2xl font-black font-mono text-brand-red flex items-center justify-center gap-1" style={{ color: brandColor }}>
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
                            <GlassCard radius="lg" glow="red" className="p-8 text-center bg-slate-900 border-emerald-500/40 relative overflow-hidden">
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
                                    <span className="font-bold" style={{ color: brandColor }}>
                                        {scanResult.member.plan || 'Active Pass'}
                                    </span>
                                </div>

                                {/* Outstanding Dues Alert Banner */}
                                {scanResult.hasDues && (
                                    <div className="p-3.5 rounded-[14px] bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 mb-5 flex items-center gap-2 text-left animate-in slide-in-from-top-2">
                                        <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0" />
                                        <div>
                                            <span className="font-bold text-amber-300">Pending Dues of {currencySymbol}{scanResult.duesAmount?.toFixed(2)}:</span> Please settle your balance at reception.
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
                                        <div className="text-2xl font-black font-mono text-brand-red flex items-center justify-center gap-1" style={{ color: brandColor }}>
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
                                        variant="primary"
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
        </PageTransition>
    );
}
