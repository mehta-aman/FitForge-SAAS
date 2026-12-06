import React, { useEffect, useRef, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { QRCodeSVG } from 'qrcode.react';
import { GymLogo, useGymFavicon } from '@/components/gym-logo';
import { PageTransition } from '@/components/ui/animated';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
    AlertTriangle,
    ArrowLeft,
    Building2,
    CheckCircle2,
    Clock,
    Delete,
    Flame,
    Maximize2,
    Minimize2,
    QrCode,
    Radio,
    ShieldAlert,
    Smartphone,
    Sparkles,
    UserCheck,
    Volume2,
    VolumeX,
    X,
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
    qr_token?: string;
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
    kioskScanUrl?: string;
    latestEventId?: number;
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
        avatarColor: 'from-[#FF2A36] to-[#C9101B]',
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

/**
 * Multi-Tenant Reception Attendance Kiosk styled in Apple Liquid Glass + FitForge Racing Red.
 * Supports USB barcode wedges, live device camera QR scanning, numeric touch keypad,
 * full PC keyboard navigation, Web Audio chimes, and light/dark studio themes.
 */
export default function Kiosk(props: KioskProps) {
    const isDemo = Boolean(props.isDemo);
    const gym = props.gym;
    const kiosk = props.kiosk;

    const gymName =
        gym?.name ||
        (isDemo
            ? 'FitForge Elite Gym (Demo Sandbox)'
            : 'FitForge Attendance Kiosk');
    const stationCode =
        kiosk?.station_code || (isDemo ? 'KSK-DEMO-01' : 'KSK-STATION-01');
    const stationName = kiosk?.name || 'Reception Kiosk';
    const brandColor = gym?.brand_color || '#F01824';
    const currencySymbol = gym?.currency_symbol || '₹';
    useGymFavicon(gym?.favicon_url);

    const [currentTime, setCurrentTime] = useState<Date>(new Date());
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(
        kiosk?.sound_enabled ?? true,
    );
    const [activeTab, setActiveTab] = useState<'qr' | 'keypad'>('qr');
    const [enteredCode, setEnteredCode] = useState<string>('');
    const [activeKeyFlash, setActiveKeyFlash] = useState<string | null>(null);
    const [scanResult, setScanResult] = useState<ScanResultData | null>(null);
    const [countdown, setCountdown] = useState<number>(5);
    const [liveSyncConnected, setLiveSyncConnected] = useState<boolean>(
        !isDemo && Boolean(gym?.slug && gym.slug !== 'demo'),
    );

    // Real-time event tracking refs (prevents duplicate sound chimes on local keypad actions)
    const latestEventIdRef = useRef<number>(props.latestEventId ?? 0);
    const localCheckInAtRef = useRef<{
        action: string;
        code: string;
        at: number;
    } | null>(null);
    const playChimeRef = useRef<(type: 'success' | 'alert' | 'checkout') => void>(
        () => {},
    );

    const kioskQrValue =
        props.kioskScanUrl ||
        gym?.qr_token ||
        (isDemo ? 'GYM-QR-DEMO-SANDBOX' : 'GYM-QR-STATION');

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
        },
    );

    const [recentCheckIns, setRecentCheckIns] = useState<RecentCheckInItem[]>(
        props.recentCheckIns || [],
    );

    // Live clock update
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Real-time DB polling for mobile member QR scans (/api/kiosk/{slug}/live)
    useEffect(() => {
        if (isDemo || !gym?.slug || gym.slug === 'demo') return;

        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | null = null;
        let inFlight = false;

        const scheduleNext = (delayMs = 1500) => {
            if (cancelled) return;
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => {
                void pollLiveFeed();
            }, delayMs);
        };

        const pollLiveFeed = async () => {
            if (cancelled || inFlight) return;
            if (typeof document !== 'undefined' && document.hidden) {
                scheduleNext(2000);
                return;
            }

            inFlight = true;
            try {
                const res = await fetch(
                    `/api/kiosk/${encodeURIComponent(gym.slug)}/live?after_id=${latestEventIdRef.current}`,
                    {
                        credentials: 'same-origin',
                        headers: { Accept: 'application/json' },
                    },
                );
                if (!res.ok || cancelled) {
                    setLiveSyncConnected(false);
                    scheduleNext(3000);
                    return;
                }

                const data = await res.json();
                if (cancelled) return;

                setLiveSyncConnected(true);
                if (typeof data.latestEventId === 'number') {
                    latestEventIdRef.current = data.latestEventId;
                }
                if (data.dailyStats) {
                    setStats(data.dailyStats);
                }
                if (Array.isArray(data.recentCheckIns)) {
                    setRecentCheckIns(data.recentCheckIns);
                }

                if (Array.isArray(data.events) && data.events.length > 0) {
                    const latestEvent = data.events[data.events.length - 1] as ScanResultData & {
                        id?: number;
                    };
                    const normalizedEventCode = String(
                        latestEvent.member?.code || '',
                    )
                        .replace(/^FF-/i, '')
                        .trim();
                    const recentLocal = localCheckInAtRef.current;
                    const isLocalEcho =
                        recentLocal &&
                        Date.now() - recentLocal.at < 6000 &&
                        recentLocal.action === latestEvent.action &&
                        recentLocal.code === normalizedEventCode;

                    if (!isLocalEcho) {
                        if (latestEvent.action === 'checked_in') {
                            playChimeRef.current('success');
                        } else if (latestEvent.action === 'checked_out') {
                            playChimeRef.current('checkout');
                        } else {
                            playChimeRef.current('alert');
                        }
                        setScanResult(latestEvent);
                    }
                }
            } catch {
                if (!cancelled) setLiveSyncConnected(false);
            } finally {
                inFlight = false;
                if (!cancelled) scheduleNext(1500);
            }
        };

        const handleVisibilityChange = () => {
            if (!document.hidden && !cancelled) {
                void pollLiveFeed();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        scheduleNext(1200);

        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
        };
    }, [isDemo, gym?.slug]);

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
            const AudioContextClass =
                window.AudioContext ||
                (window as unknown as { webkitAudioContext: typeof AudioContext })
                    .webkitAudioContext;
            if (!AudioContextClass) return;
            const ctx = new AudioContextClass();

            if (type === 'success') {
                const notes = [523.25, 659.25, 783.99];
                notes.forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
                    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.1);
                    gain.gain.linearRampToValueAtTime(
                        0.25,
                        ctx.currentTime + i * 0.1 + 0.03,
                    );
                    gain.gain.exponentialRampToValueAtTime(
                        0.001,
                        ctx.currentTime + i * 0.1 + 0.35,
                    );
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + i * 0.1);
                    osc.stop(ctx.currentTime + i * 0.1 + 0.4);
                });
            } else if (type === 'checkout') {
                const notes = [587.33, 880.0];
                notes.forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(
                        freq,
                        ctx.currentTime + i * 0.13,
                    );
                    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.13);
                    gain.gain.linearRampToValueAtTime(
                        0.25,
                        ctx.currentTime + i * 0.13 + 0.03,
                    );
                    gain.gain.exponentialRampToValueAtTime(
                        0.001,
                        ctx.currentTime + i * 0.13 + 0.38,
                    );
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + i * 0.13);
                    osc.stop(ctx.currentTime + i * 0.13 + 0.45);
                });
            } else {
                const notes = [440, 349.23, 293.66];
                notes.forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(
                        freq,
                        ctx.currentTime + i * 0.12,
                    );
                    gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.12);
                    gain.gain.exponentialRampToValueAtTime(
                        0.001,
                        ctx.currentTime + i * 0.12 + 0.28,
                    );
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

    playChimeRef.current = playChime;

    // Execute Check-In / Check-Out via Gym Turnstile API
    const performCheckIn = async (memberCode: string) => {
        const timeStr = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
        });
        const csrfToken =
            (
                document.querySelector(
                    'meta[name="csrf-token"]',
                ) as HTMLMetaElement
            )?.content || '';

        const endpoint =
            gym?.slug && !isDemo
                ? `/api/kiosk/${gym.slug}/check-in`
                : '/api/check-in';

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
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
                const resolvedCode = String(data.member?.code || memberCode)
                    .replace(/^FF-/i, '')
                    .trim();
                localCheckInAtRef.current = {
                    action: data.action || 'checked_in',
                    code: resolvedCode,
                    at: Date.now(),
                };

                if (data.action === 'checked_out') {
                    playChime('checkout');
                    setScanResult({
                        action: 'checked_out',
                        member: data.member || {
                            name: 'Member',
                            code: memberCode,
                        },
                        timestamp: timeStr,
                        durationMinutes: data.session_duration_minutes || 45,
                        monthlyVisits: data.monthly_visits || 1,
                        streak: data.streak || 1,
                        message: data.message,
                    });
                    setStats((prev) => ({
                        ...prev,
                        activeOnFloor: Math.max(
                            0,
                            data.active_on_floor ?? prev.activeOnFloor - 1,
                        ),
                    }));
                } else if (data.action === 'already_checked_in') {
                    playChime('alert');
                    setScanResult({
                        action: 'already_checked_in',
                        member: data.member || {
                            name: 'Member',
                            code: memberCode,
                        },
                        timestamp: timeStr,
                        message: data.message,
                    });
                } else {
                    playChime('success');
                    setScanResult({
                        action: 'checked_in',
                        member: data.member || {
                            name: 'Member',
                            code: memberCode,
                            plan: 'Active Pass',
                        },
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
                        activeOnFloor:
                            data.active_on_floor ?? prev.activeOnFloor + 1,
                    }));
                }
            } else {
                localCheckInAtRef.current = {
                    action: 'error',
                    code: memberCode.replace(/^FF-/i, '').trim(),
                    at: Date.now(),
                };
                playChime('alert');
                setScanResult({
                    action: 'error',
                    member: { name: 'Access Restricted', code: memberCode },
                    timestamp: timeStr,
                    errorMessage:
                        data.message || 'Access rejected by system policy.',
                });
            }
        } catch {
            if (isDemo) {
                const fallback = MOCK_MEMBERS[memberCode] || {
                    id: '999',
                    code: `FF-${memberCode}`,
                    name: `Member #${memberCode}`,
                    plan: 'General Pass',
                    status: 'active',
                    daysRemaining: 30,
                    avatarColor: 'from-[#FF2A36] to-[#C9101B]',
                    streakDays: 4,
                };
                handleCheckInByMember(fallback);
            } else {
                playChime('alert');
                setScanResult({
                    action: 'error',
                    member: { name: 'Connection Error', code: memberCode },
                    timestamp: timeStr,
                    errorMessage:
                        'Unable to communicate with the gym turnstile server. Please ask the front desk reception for assistance.',
                });
            }
        }
    };

    const handleCheckInByMember = (member: MockMember) => {
        const isExpired =
            member.status === 'expired' || member.daysRemaining <= 0;
        const timeStr = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
        });

        playChime(isExpired ? 'alert' : 'success');

        if (isExpired) {
            setScanResult({
                action: 'error',
                member: {
                    name: member.name,
                    code: member.code,
                    plan: member.plan,
                },
                timestamp: timeStr,
                errorMessage: `Your ${member.plan} has ended. Please visit reception to settle outstanding renewal dues.`,
            });
        } else {
            setScanResult({
                action: 'checked_in',
                member: {
                    name: member.name,
                    code: member.code,
                    plan: member.plan,
                },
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
            if (
                tagName === 'input' ||
                tagName === 'textarea' ||
                tagName === 'select'
            ) {
                return;
            }

            // 1. If a result modal is open, Escape/Enter/Space dismisses it cleanly
            if (scanResultRef.current) {
                if (
                    e.key === 'Escape' ||
                    e.key === 'Enter' ||
                    e.key === ' '
                ) {
                    e.preventDefault();
                    setScanResult(null);
                }
                return;
            }

            const isFocusedButtonOrLink = Boolean(
                target?.closest('button, a'),
            );

            // 2. Digit keys (0-9 on top row or Numpad) work anywhere on PC
            if (/^[0-9]$/.test(e.key)) {
                e.preventDefault();

                if (
                    activeTabRef.current === 'qr' &&
                    qrBufferRef.current.length > 0
                ) {
                    qrBufferRef.current += e.key;
                    if (qrResetTimerRef.current)
                        clearTimeout(qrResetTimerRef.current);
                    qrResetTimerRef.current = setTimeout(() => {
                        qrBufferRef.current = '';
                    }, 1500);
                    return;
                }

                if (activeTabRef.current !== 'keypad') {
                    setActiveTab('keypad');
                    activeTabRef.current = 'keypad';
                }

                handleKeypadPress(e.key);
                return;
            }

            // 3. Backspace deletes last digit
            if (e.key === 'Backspace') {
                if (
                    activeTabRef.current === 'qr' &&
                    qrBufferRef.current.length > 0
                ) {
                    e.preventDefault();
                    qrBufferRef.current = qrBufferRef.current.slice(0, -1);
                    return;
                }
                if (
                    activeTabRef.current === 'keypad' ||
                    codeRef.current.length > 0
                ) {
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

            // 5. Enter submits buffered QR scan or keypad code
            if (e.key === 'Enter') {
                if (
                    activeTabRef.current === 'qr' &&
                    qrBufferRef.current.length >= 4
                ) {
                    e.preventDefault();
                    const scanned = qrBufferRef.current.trim();
                    qrBufferRef.current = '';
                    performCheckInRef.current(scanned);
                    return;
                }

                if (
                    activeTabRef.current === 'keypad' &&
                    codeRef.current.length > 0 &&
                    (!isFocusedButtonOrLink ||
                        target?.getAttribute('data-kiosk-submit') === 'true')
                ) {
                    e.preventDefault();
                    submitKeypadCode();
                    return;
                }
                return;
            }

            // 6. Toggle to Keypad with K
            if (e.key === 'k' || e.key === 'K') {
                if (!qrBufferRef.current) {
                    e.preventDefault();
                    setActiveTab('keypad');
                    keypadTabBtnRef.current?.focus();
                }
                return;
            }

            // 7. Capture USB QR scanner wedge characters on QR tab
            if (
                activeTabRef.current === 'qr' &&
                e.key.length === 1 &&
                /^[a-zA-Z0-9\-_]$/.test(e.key)
            ) {
                if (
                    (e.key === 'm' || e.key === 'M') &&
                    qrBufferRef.current === ''
                ) {
                    e.preventDefault();
                    setSoundEnabled((prev) => !prev);
                    return;
                }
                if (
                    (e.key === 'f' || e.key === 'F') &&
                    qrBufferRef.current === ''
                ) {
                    e.preventDefault();
                    toggleFullscreen();
                    return;
                }
                qrBufferRef.current += e.key;
                if (qrResetTimerRef.current)
                    clearTimeout(qrResetTimerRef.current);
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
    const keypadOrder = [
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7',
        '8',
        '9',
        'clear',
        '0',
        'backspace',
    ];
    const handleKeypadGridArrow = (e: React.KeyboardEvent, keyId: string) => {
        const idx = keypadOrder.indexOf(keyId);
        if (idx === -1) return;

        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % keypadOrder.length;
        else if (e.key === 'ArrowLeft')
            nextIdx = (idx - 1 + keypadOrder.length) % keypadOrder.length;
        else if (e.key === 'ArrowDown')
            nextIdx = (idx + 3) % keypadOrder.length;
        else if (e.key === 'ArrowUp')
            nextIdx = (idx - 3 + keypadOrder.length) % keypadOrder.length;

        if (nextIdx !== -1) {
            e.preventDefault();
            keypadBtnRefs.current[keypadOrder[nextIdx]]?.focus();
        }
    };

    return (
        <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#EDEDEF] font-sans text-foreground antialiased select-none selection:bg-brand-red/20 selection:text-foreground dark:bg-[#080808]">
            <Head title={`Reception Attendance Kiosk — ${gymName}`} />

            {/* Atmospheric Refractive Canvas Behind Liquid Glass Surfaces */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 overflow-hidden"
            >
                <div className="absolute -top-44 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(240,24,36,0.22)_0%,rgba(201,16,27,0.08)_45%,transparent_72%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(240,24,36,0.28)_0%,rgba(201,16,27,0.1)_45%,transparent_72%)]" />
                <div className="absolute top-1/3 -left-36 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(240,24,36,0.12)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(240,24,36,0.16)_0%,transparent_70%)]" />
                <div className="absolute -right-24 -bottom-24 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(191,192,194,0.34)_0%,transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(255,255,255,0.06)_0%,transparent_70%)]" />
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.026)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.026)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)] bg-[size:44px_44px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.032)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.032)_1px,transparent_1px)]" />
            </div>

            {/* Fixed Floating Apple Liquid Glass Top Kiosk Bar */}
            <header className="fixed inset-x-0 top-3 z-40 mx-auto w-full max-w-7xl px-3 sm:top-4 sm:px-6 lg:px-8">
                <div className="liquid-glass-nav flex h-16 items-center justify-between gap-3 rounded-full px-3.5 sm:h-[70px] sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                        <Link
                            href={gym?.slug && !isDemo ? `/gym/${gym.slug}` : '/'}
                            className="liquid-glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red"
                            title={
                                gym?.slug && !isDemo
                                    ? `Return to ${gymName} Portal`
                                    : 'Return to Public Site'
                            }
                            aria-label={
                                gym?.slug && !isDemo
                                    ? `Return to ${gymName} Portal`
                                    : 'Return to Public Site'
                            }
                        >
                            <ArrowLeft className="h-4.5 w-4.5" />
                        </Link>

                        <GymLogo
                            gym={gym}
                            size="md"
                            rounded="lg"
                            className="shrink-0 drop-shadow-sm"
                        />

                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-mono text-sm font-black tracking-wide text-foreground sm:text-base">
                                    {gymName.toUpperCase()}
                                </span>

                                <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-700 uppercase sm:inline-flex dark:text-emerald-400">
                                    <span className="relative flex h-2 w-2">
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                                    </span>
                                    {stationCode} Ready
                                </span>

                                {isDemo && (
                                    <span className="hidden items-center gap-1 rounded-full border border-brand-red/30 bg-brand-red/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-brand-red uppercase md:inline-flex">
                                        <Sparkles className="h-3 w-3" />
                                        Demo Sandbox
                                    </span>
                                )}
                            </div>

                            <p className="mt-0.5 hidden items-center gap-1.5 text-[11px] font-medium text-muted-foreground sm:flex">
                                <Building2
                                    className="h-3 w-3 shrink-0"
                                    style={{ color: brandColor }}
                                />
                                <span className="truncate">
                                    {gymName} &bull; {stationName}
                                </span>
                                {gym?.address && (
                                    <>
                                        <span>&bull;</span>
                                        <span className="max-w-[200px] truncate">
                                            {gym.address}
                                        </span>
                                    </>
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Clock & Station Controls */}
                    <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                        <div className="liquid-glass-pill hidden flex-col items-end rounded-full px-4 py-1 lg:flex">
                            <div
                                className="font-mono text-sm font-black tracking-widest"
                                style={{ color: brandColor }}
                            >
                                {currentTime.toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    second: '2-digit',
                                })}
                            </div>
                            <div className="text-[10px] font-medium text-muted-foreground">
                                {currentTime.toLocaleDateString(undefined, {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                })}
                            </div>
                        </div>

                        <ThemeToggle variant="compact" />

                        <button
                            type="button"
                            onClick={() => setSoundEnabled(!soundEnabled)}
                            className="liquid-glass-pill flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:border-brand-red/40 hover:text-foreground"
                            title={
                                soundEnabled
                                    ? 'Mute Sound Chimes (M)'
                                    : 'Enable Sound Chimes (M)'
                            }
                            aria-label={
                                soundEnabled
                                    ? 'Mute Sound Chimes'
                                    : 'Enable Sound Chimes'
                            }
                            aria-pressed={!soundEnabled}
                        >
                            {soundEnabled ? (
                                <Volume2
                                    className="h-4 w-4"
                                    style={{ color: brandColor }}
                                />
                            ) : (
                                <VolumeX className="h-4 w-4" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={toggleFullscreen}
                            className="liquid-glass-pill hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:border-brand-red/40 hover:text-foreground sm:flex"
                            title="Toggle Fullscreen Kiosk Mode (F)"
                            aria-label="Toggle Fullscreen Kiosk Mode"
                            aria-pressed={isFullscreen}
                        >
                            {isFullscreen ? (
                                <Minimize2
                                    className="h-4 w-4"
                                    style={{ color: brandColor }}
                                />
                            ) : (
                                <Maximize2 className="h-4 w-4" />
                            )}
                        </button>
                    </div>
                </div>
            </header>

            <PageTransition className="relative z-10 flex flex-1 flex-col">
                <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-4 pt-24 pb-8 sm:px-6 sm:pt-28 sm:pb-10 lg:px-8">
                    {/* Liquid Glass Segmented Mode Switcher */}
                    <div className="mb-6 flex justify-center">
                        <div
                            role="tablist"
                            aria-label="Kiosk Check-In Mode"
                            className="liquid-glass-pill inline-flex gap-1 rounded-2xl p-1.5"
                        >
                            <button
                                ref={qrTabBtnRef}
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'qr'}
                                onClick={() => setActiveTab('qr')}
                                onKeyDown={(e) => {
                                    if (
                                        e.key === 'ArrowRight' ||
                                        e.key === 'ArrowLeft'
                                    ) {
                                        e.preventDefault();
                                        setActiveTab('keypad');
                                        keypadTabBtnRef.current?.focus();
                                    }
                                }}
                                className={`flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition-all sm:px-6 sm:text-sm ${
                                    activeTab === 'qr'
                                        ? 'liquid-red-button shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <QrCode className="h-4 w-4" />
                                <span>Gym QR Code</span>
                            </button>
                            <button
                                ref={keypadTabBtnRef}
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'keypad'}
                                onClick={() => setActiveTab('keypad')}
                                onKeyDown={(e) => {
                                    if (
                                        e.key === 'ArrowRight' ||
                                        e.key === 'ArrowLeft'
                                    ) {
                                        e.preventDefault();
                                        setActiveTab('qr');
                                        qrTabBtnRef.current?.focus();
                                    }
                                }}
                                className={`flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition-all sm:px-6 sm:text-sm ${
                                    activeTab === 'keypad'
                                        ? 'liquid-red-button shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <UserCheck className="h-4 w-4" />
                                <span>Touch Keypad (Member Code)</span>
                            </button>
                        </div>
                    </div>

                    {/* Primary Interaction Area */}
                    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                        {/* Left Pane: QR Scanner or Touch Keypad */}
                        <div className="flex flex-col lg:col-span-8">
                            {activeTab === 'qr' ? (
                                <div className="liquid-glass-card relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-[28px] p-6 text-center sm:p-10">
                                    {/* Subtle studio scanner glow */}
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(240,24,36,0.08)_0%,transparent_65%)]"
                                    />

                                    <div className="relative mb-6">
                                        {/* Gym Kiosk QR Code Display Frame */}
                                        <div className="liquid-glass-subtle relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-[28px] border-brand-red/30 shadow-xl sm:h-76 sm:w-76">
                                            <div className="rounded-2xl bg-white p-3.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)] sm:p-4">
                                                <QRCodeSVG
                                                    value={kioskQrValue}
                                                    size={208}
                                                    level="M"
                                                    bgColor="#FFFFFF"
                                                    fgColor="#09090B"
                                                    className="h-44 w-44 sm:h-52 sm:w-52"
                                                />
                                            </div>

                                            {/* Scanner Corner Crosshairs */}
                                            <div
                                                className="pointer-events-none absolute top-4 left-4 h-6 w-6 rounded-tl-lg border-t-4 border-l-4"
                                                style={{
                                                    borderColor: brandColor,
                                                }}
                                            />
                                            <div
                                                className="pointer-events-none absolute top-4 right-4 h-6 w-6 rounded-tr-lg border-t-4 border-r-4"
                                                style={{
                                                    borderColor: brandColor,
                                                }}
                                            />
                                            <div
                                                className="pointer-events-none absolute bottom-4 left-4 h-6 w-6 rounded-bl-lg border-b-4 border-l-4"
                                                style={{
                                                    borderColor: brandColor,
                                                }}
                                            />
                                            <div
                                                className="pointer-events-none absolute right-4 bottom-4 h-6 w-6 rounded-br-lg border-r-4 border-b-4"
                                                style={{
                                                    borderColor: brandColor,
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <h2 className="mb-2 font-mono text-xl font-black tracking-tight text-foreground sm:text-2xl">
                                        SCAN GYM QR TO CHECK IN
                                    </h2>
                                    <p className="mx-auto mb-5 max-w-md text-xs text-muted-foreground sm:text-sm">
                                        Scan this live turnstile QR with your
                                        smartphone camera or the FitForge mobile
                                        scanner. Attendance updates on this
                                        screen automatically.
                                    </p>

                                    {/* Live Station Sync & Gym QR Token Pills */}
                                    <div className="mb-5 flex flex-wrap items-center justify-center gap-2.5">
                                        <span className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-foreground">
                                            <Radio
                                                className={`h-3.5 w-3.5 ${
                                                    isDemo || liveSyncConnected
                                                        ? 'animate-pulse text-emerald-500'
                                                        : 'text-amber-500'
                                                }`}
                                            />
                                            <span>
                                                {isDemo
                                                    ? 'Demo Sandbox Mode'
                                                    : liveSyncConnected
                                                      ? 'Live Station Sync • Active'
                                                      : 'Reconnecting Live Sync...'}
                                            </span>
                                        </span>

                                        {gym?.qr_token && (
                                            <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-[11px] font-bold tracking-wide text-muted-foreground">
                                                <Smartphone className="h-3.5 w-3.5 text-brand-red" />
                                                <span>{gym.qr_token}</span>
                                            </span>
                                        )}
                                    </div>

                                    {/* Demo Instant Scan Triggers - STRICTLY RENDERED IN DEMO MODE ONLY */}
                                    {isDemo && (
                                        <div className="w-full max-w-lg border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                                            <div className="mb-3 flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-wider text-brand-red uppercase">
                                                <Sparkles className="h-3.5 w-3.5" />
                                                Demo Simulation Triggers
                                                (Sandbox Only)
                                            </div>
                                            <div className="flex flex-wrap items-center justify-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        performCheckIn('77291')
                                                    }
                                                    className="liquid-glass-pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold text-foreground transition-all hover:border-brand-red/40 hover:text-brand-red"
                                                >
                                                    Sarah C. (VIP Pass)
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        performCheckIn('88192')
                                                    }
                                                    className="liquid-glass-pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold text-foreground transition-all hover:border-sky-500/40 hover:text-sky-600 dark:hover:text-sky-400"
                                                >
                                                    Alex R. (Monthly)
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        performCheckIn('10245')
                                                    }
                                                    className="liquid-glass-pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold text-foreground transition-all hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400"
                                                >
                                                    Marcus V. (VIP)
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        performCheckIn('99014')
                                                    }
                                                    className="cursor-pointer rounded-full border border-brand-red/35 bg-brand-red/10 px-3.5 py-1.5 text-xs font-semibold text-brand-red transition-all hover:bg-brand-red/20"
                                                >
                                                    Elena R. (Expired)
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <p className="mt-5 font-mono text-[11px] text-muted-foreground">
                                        PC Keyboard: Type member digits{' '}
                                        <span className="font-semibold text-foreground">
                                            0–9
                                        </span>{' '}
                                        directly or press{' '}
                                        <span className="font-semibold text-foreground">
                                            K
                                        </span>{' '}
                                        for Keypad &bull;{' '}
                                        <span className="font-semibold text-foreground">
                                            M
                                        </span>{' '}
                                        Mute &bull;{' '}
                                        <span className="font-semibold text-foreground">
                                            F
                                        </span>{' '}
                                        Fullscreen
                                    </p>
                                </div>
                            ) : (
                                /* Touch Keypad Viewport */
                                <div className="liquid-glass-card flex flex-1 flex-col items-center justify-center rounded-[28px] p-6 sm:p-10">
                                    <div className="mb-6 text-center">
                                        <h2 className="font-mono text-xl font-black tracking-tight text-foreground sm:text-2xl">
                                            ENTER MEMBER CODE
                                        </h2>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Enter your 5-digit member ID code
                                            (type on PC keyboard or tap below)
                                        </p>
                                    </div>

                                    {/* Formatted Display Slot */}
                                    <div className="mb-6 flex items-center justify-center gap-2">
                                        <div className="liquid-glass-pill rounded-[14px] px-4 py-2.5 font-mono text-lg font-bold text-muted-foreground">
                                            FF -
                                        </div>
                                        <div className="flex gap-2">
                                            {[0, 1, 2, 3, 4].map((idx) => {
                                                const char = enteredCode[idx];
                                                return (
                                                    <div
                                                        key={idx}
                                                        className={`flex h-14 w-11 items-center justify-center rounded-[14px] border font-mono text-2xl font-black transition-all sm:h-16 sm:w-14 ${
                                                            char
                                                                ? 'border-brand-red bg-brand-red/12 text-brand-red shadow-sm'
                                                                : 'liquid-glass-input text-muted-foreground/50'
                                                        }`}
                                                    >
                                                        {char || '•'}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Keypad Grid */}
                                    <div
                                        className="grid w-full max-w-xs grid-cols-3 gap-3"
                                        role="group"
                                        aria-label="Numeric Member Code Keypad"
                                    >
                                        {[
                                            '1',
                                            '2',
                                            '3',
                                            '4',
                                            '5',
                                            '6',
                                            '7',
                                            '8',
                                            '9',
                                        ].map((digit) => (
                                            <button
                                                key={digit}
                                                ref={(el) => {
                                                    keypadBtnRefs.current[
                                                        digit
                                                    ] = el;
                                                }}
                                                type="button"
                                                onClick={() =>
                                                    handleKeypadPress(digit)
                                                }
                                                onKeyDown={(e) =>
                                                    handleKeypadGridArrow(
                                                        e,
                                                        digit,
                                                    )
                                                }
                                                aria-label={`Digit ${digit}`}
                                                className={`flex h-14 cursor-pointer items-center justify-center rounded-[16px] border font-mono text-xl font-bold transition-all active:scale-95 sm:h-16 ${
                                                    activeKeyFlash === digit
                                                        ? 'scale-95 border-brand-red bg-brand-red/18 text-brand-red shadow-sm'
                                                        : 'liquid-glass-subtle text-foreground hover:border-brand-red/35'
                                                }`}
                                            >
                                                {digit}
                                            </button>
                                        ))}

                                        <button
                                            ref={(el) => {
                                                keypadBtnRefs.current['clear'] =
                                                    el;
                                            }}
                                            type="button"
                                            onClick={handleKeypadClear}
                                            onKeyDown={(e) =>
                                                handleKeypadGridArrow(
                                                    e,
                                                    'clear',
                                                )
                                            }
                                            aria-label="Clear entered code"
                                            className={`flex h-14 cursor-pointer items-center justify-center rounded-[16px] border text-xs font-bold tracking-wider transition-all active:scale-95 sm:h-16 ${
                                                activeKeyFlash === 'clear'
                                                    ? 'scale-95 border-brand-red bg-brand-red/25 text-brand-red'
                                                    : 'border-brand-red/30 bg-brand-red/10 text-brand-red hover:bg-brand-red/18'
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
                                            onClick={() =>
                                                handleKeypadPress('0')
                                            }
                                            onKeyDown={(e) =>
                                                handleKeypadGridArrow(e, '0')
                                            }
                                            aria-label="Digit 0"
                                            className={`flex h-14 cursor-pointer items-center justify-center rounded-[16px] border font-mono text-xl font-bold transition-all active:scale-95 sm:h-16 ${
                                                activeKeyFlash === '0'
                                                    ? 'scale-95 border-brand-red bg-brand-red/18 text-brand-red shadow-sm'
                                                    : 'liquid-glass-subtle text-foreground hover:border-brand-red/35'
                                            }`}
                                        >
                                            0
                                        </button>

                                        <button
                                            ref={(el) => {
                                                keypadBtnRefs.current[
                                                    'backspace'
                                                ] = el;
                                            }}
                                            type="button"
                                            onClick={handleKeypadBackspace}
                                            onKeyDown={(e) =>
                                                handleKeypadGridArrow(
                                                    e,
                                                    'backspace',
                                                )
                                            }
                                            aria-label="Backspace"
                                            className={`flex h-14 cursor-pointer items-center justify-center rounded-[16px] border transition-all active:scale-95 sm:h-16 ${
                                                activeKeyFlash === 'backspace'
                                                    ? 'scale-95 border-brand-red bg-brand-red/18 text-brand-red'
                                                    : 'liquid-glass-subtle text-muted-foreground hover:border-brand-red/35 hover:text-foreground'
                                            }`}
                                            title="Backspace"
                                        >
                                            <Delete className="h-6 w-6" />
                                        </button>
                                    </div>

                                    <div className="mt-6 w-full max-w-xs">
                                        <button
                                            type="button"
                                            data-kiosk-submit="true"
                                            disabled={enteredCode.length === 0}
                                            onClick={() => submitKeypadCode()}
                                            className={`liquid-red-button inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-4 text-sm font-bold disabled:pointer-events-none disabled:opacity-45 ${
                                                activeKeyFlash === 'submit'
                                                    ? 'scale-[0.98] ring-2 ring-brand-red/40'
                                                    : ''
                                            }`}
                                        >
                                            <CheckCircle2 className="h-4.5 w-4.5" />
                                            <span>Check In Now</span>
                                        </button>
                                    </div>

                                    <p className="mt-4 text-center font-mono text-[11px] text-muted-foreground">
                                        PC Keyboard:{' '}
                                        <span className="font-semibold text-foreground">
                                            0–9
                                        </span>{' '}
                                        Digits &bull;{' '}
                                        <span className="font-semibold text-foreground">
                                            Arrow Keys
                                        </span>{' '}
                                        Navigate &bull;{' '}
                                        <span className="font-semibold text-foreground">
                                            Enter
                                        </span>{' '}
                                        Submit &bull;{' '}
                                        <span className="font-semibold text-foreground">
                                            Esc
                                        </span>{' '}
                                        Clear
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Right Pane: Live Turnstile Stats & Recent Check-Ins */}
                        <div className="flex flex-col gap-6 lg:col-span-4">
                            {/* Daily Turnstile Stats Card */}
                            <div className="liquid-glass-card space-y-4 rounded-[26px] p-5">
                                <div className="flex items-center justify-between border-b border-black/[0.06] pb-3 dark:border-white/[0.08]">
                                    <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                                        Daily Turnstile Stats
                                    </span>
                                    <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                        <span className="relative flex h-2 w-2">
                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                                        </span>
                                        Live Sync
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="liquid-glass-subtle rounded-[16px] p-3.5">
                                        <div className="font-mono text-2xl font-black text-foreground">
                                            {stats.todayCheckIns}
                                        </div>
                                        <div className="mt-0.5 text-[10px] font-bold text-muted-foreground uppercase">
                                            Today Check-Ins
                                        </div>
                                    </div>
                                    <div className="liquid-glass-subtle rounded-[16px] p-3.5">
                                        <div className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">
                                            {stats.activeOnFloor}
                                        </div>
                                        <div className="mt-0.5 text-[10px] font-bold text-muted-foreground uppercase">
                                            Active On Floor
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Recent Access Feed */}
                            <div className="liquid-glass-card flex flex-1 flex-col rounded-[26px] p-5">
                                <div className="mb-4 flex items-center justify-between border-b border-black/[0.06] pb-3 dark:border-white/[0.08]">
                                    <div className="flex items-center gap-2">
                                        <Clock
                                            className="h-4 w-4"
                                            style={{ color: brandColor }}
                                        />
                                        <span className="text-xs font-bold tracking-wider text-foreground uppercase">
                                            Recent Access Feed
                                        </span>
                                    </div>
                                    <span className="font-mono text-[10px] text-muted-foreground">
                                        {recentCheckIns.length} Logged Today
                                    </span>
                                </div>

                                <div className="max-h-[340px] flex-1 space-y-2.5 overflow-y-auto">
                                    {recentCheckIns.length === 0 ? (
                                        <div className="flex h-48 flex-col items-center justify-center rounded-[16px] border border-dashed border-border/80 bg-black/[0.02] p-4 text-center dark:bg-white/[0.02]">
                                            <UserCheck className="mb-2 h-8 w-8 text-muted-foreground/50" />
                                            <p className="text-xs font-semibold text-muted-foreground">
                                                No Check-Ins Yet Today
                                            </p>
                                            <p className="mt-1 max-w-[200px] text-[11px] text-muted-foreground/80">
                                                Scan a member QR pass or use the
                                                keypad to log the first visit.
                                            </p>
                                        </div>
                                    ) : (
                                        recentCheckIns.map((item, idx) => (
                                            <div
                                                key={idx}
                                                className="liquid-glass-subtle flex items-center justify-between rounded-[14px] p-2.5 transition-colors hover:border-brand-red/30"
                                            >
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <div
                                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-xs font-bold text-white"
                                                        style={{
                                                            backgroundColor:
                                                                brandColor,
                                                        }}
                                                    >
                                                        {item.name
                                                            .substring(0, 2)
                                                            .toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="truncate text-xs leading-tight font-bold text-foreground">
                                                            {item.name}
                                                        </div>
                                                        <div className="truncate text-[10px] text-muted-foreground">
                                                            {item.plan} &bull;{' '}
                                                            {item.code}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                                        {item.time}
                                                    </div>
                                                    <div className="text-[9px] font-bold text-muted-foreground uppercase">
                                                        {item.status ===
                                                        'checked_out'
                                                            ? 'Checked Out'
                                                            : 'Verified'}
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Front Desk Reception Assistance */}
                            <div className="liquid-glass-subtle rounded-[20px] border-brand-red/25 p-4 text-center">
                                <p className="text-xs font-semibold text-foreground">
                                    Having trouble scanning or checking in?
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                    Please approach the front reception desk for
                                    instant assistance.
                                </p>
                            </div>
                        </div>
                    </div>
                </main>
            </PageTransition>

            {/* Check-In / Check-Out Liquid Glass Dialog Overlay */}
            {scanResult && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Kiosk Check-In Result"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md animate-in fade-in duration-200"
                >
                    <div className="w-full max-w-lg animate-in zoom-in-95 duration-200">
                        {scanResult.action === 'error' ? (
                            <div className="liquid-glass-card relative overflow-hidden rounded-[28px] border-brand-red/45 p-8 text-center">
                                <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-[#FF2A36] to-[#C9101B]" />

                                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[24px] border border-brand-red/35 bg-brand-red/12 text-brand-red shadow-sm">
                                    <ShieldAlert className="h-10 w-10 animate-pulse" />
                                </div>

                                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-brand-red/30 bg-brand-red/10 px-3 py-1 text-xs font-bold tracking-wider text-brand-red uppercase">
                                    Access Restricted &bull; Turnstile Security
                                </div>

                                <h2 className="mb-1 font-mono text-2xl font-black tracking-tight text-foreground">
                                    {scanResult.member.name}
                                </h2>
                                <p className="mb-4 font-mono text-xs text-muted-foreground">
                                    Member Code: {scanResult.member.code}
                                </p>

                                <div className="mb-6 rounded-[16px] border border-brand-red/25 bg-brand-red/10 p-4 text-left text-xs leading-relaxed text-foreground">
                                    {scanResult.errorMessage ||
                                        'Access denied by gym operational policy. Please consult front desk staff.'}
                                </div>

                                <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                                    <div className="font-mono text-xs text-muted-foreground">
                                        Resetting in {countdown}s...
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setScanResult(null)}
                                        className="liquid-glass-pill cursor-pointer rounded-xl px-4 py-2 text-xs font-bold text-foreground hover:border-brand-red/40"
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        ) : scanResult.action === 'checked_out' ? (
                            <div className="liquid-glass-card relative overflow-hidden rounded-[28px] border-sky-500/40 p-8 text-center">
                                <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-sky-400 to-indigo-500" />

                                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[24px] border border-sky-500/35 bg-sky-500/12 text-sky-500 shadow-sm dark:text-sky-400">
                                    <Clock className="h-10 w-10 animate-pulse" />
                                </div>

                                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/12 px-3 py-1 text-xs font-bold tracking-wider text-sky-600 uppercase dark:text-sky-300">
                                    Workout Completed &bull; Checked Out
                                </div>

                                <h2 className="mb-1 font-mono text-3xl font-black tracking-tight text-foreground">
                                    Great Job, {scanResult.member.name}!
                                </h2>
                                <p className="mb-6 font-mono text-xs text-muted-foreground">
                                    Code: {scanResult.member.code} &bull; Logged
                                    at {scanResult.timestamp}
                                </p>

                                <div className="mb-6 grid grid-cols-3 gap-3">
                                    <div className="liquid-glass-subtle rounded-[16px] p-3.5 text-center">
                                        <div className="font-mono text-2xl font-black text-sky-600 dark:text-sky-400">
                                            {scanResult.durationMinutes}m
                                        </div>
                                        <div className="text-[10px] font-bold text-muted-foreground uppercase">
                                            Duration
                                        </div>
                                    </div>
                                    <div className="liquid-glass-subtle rounded-[16px] p-3.5 text-center">
                                        <div className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">
                                            #{scanResult.monthlyVisits}
                                        </div>
                                        <div className="text-[10px] font-bold text-muted-foreground uppercase">
                                            This Month
                                        </div>
                                    </div>
                                    <div className="liquid-glass-subtle rounded-[16px] p-3.5 text-center">
                                        <div
                                            className="flex items-center justify-center gap-1 font-mono text-2xl font-black"
                                            style={{ color: brandColor }}
                                        >
                                            <Flame className="h-5 w-5 text-brand-red" />
                                            {scanResult.streak}d
                                        </div>
                                        <div className="text-[10px] font-bold text-muted-foreground uppercase">
                                            Streak
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                                    <div className="font-mono text-xs text-muted-foreground">
                                        Resetting in {countdown}s...
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setScanResult(null)}
                                        className="liquid-red-button inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold"
                                    >
                                        <CheckCircle2 className="h-4 w-4" />
                                        Done
                                    </button>
                                </div>
                            </div>
                        ) : scanResult.action === 'already_checked_in' ? (
                            <div className="liquid-glass-card relative overflow-hidden rounded-[28px] border-sky-500/40 p-8 text-center">
                                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[24px] border border-sky-500/35 bg-sky-500/12 text-sky-500 dark:text-sky-400">
                                    <CheckCircle2 className="h-10 w-10" />
                                </div>
                                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/12 px-3 py-1 text-xs font-bold tracking-wider text-sky-600 uppercase dark:text-sky-300">
                                    Already Checked In
                                </div>
                                <h2 className="mb-2 font-mono text-2xl font-black tracking-tight text-foreground">
                                    {scanResult.member.name}
                                </h2>
                                <p className="mb-6 text-xs text-muted-foreground">
                                    {scanResult.message ||
                                        'You are currently active on the gym floor.'}
                                </p>
                                <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                                    <div className="font-mono text-xs text-muted-foreground">
                                        Resetting in {countdown}s...
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setScanResult(null)}
                                        className="liquid-glass-pill cursor-pointer rounded-xl px-4 py-2 text-xs font-bold text-foreground hover:border-brand-red/40"
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="liquid-glass-card relative overflow-hidden rounded-[28px] border-emerald-500/40 p-8 text-center">
                                <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-emerald-500 via-brand-red to-emerald-400" />

                                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[24px] border border-emerald-500/35 bg-emerald-500/12 text-emerald-600 shadow-sm dark:text-emerald-400">
                                    <CheckCircle2 className="h-10 w-10 animate-bounce" />
                                </div>

                                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1 text-xs font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                                    Access Granted &bull; Enjoy Your Workout
                                </div>

                                <h2 className="mb-1 font-mono text-3xl font-black tracking-tight text-foreground">
                                    {scanResult.member.name}
                                </h2>

                                <div className="mb-4 flex items-center justify-center gap-3 font-mono text-xs text-muted-foreground">
                                    <span>Code: {scanResult.member.code}</span>
                                    <span>&bull;</span>
                                    <span
                                        className="font-bold"
                                        style={{ color: brandColor }}
                                    >
                                        {scanResult.member.plan ||
                                            'Active Pass'}
                                    </span>
                                </div>

                                {scanResult.hasDues && (
                                    <div className="mb-5 flex items-center gap-2 rounded-[14px] border border-amber-500/35 bg-amber-500/12 p-3.5 text-left text-xs text-amber-800 dark:text-amber-200">
                                        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
                                        <div>
                                            <span className="font-bold">
                                                Pending Dues of {currencySymbol}
                                                {scanResult.duesAmount?.toFixed(
                                                    2,
                                                )}
                                                :
                                            </span>{' '}
                                            Please settle your balance at
                                            reception.
                                        </div>
                                    </div>
                                )}

                                <div className="mb-6 grid grid-cols-2 gap-3">
                                    <div className="liquid-glass-subtle rounded-[16px] p-3.5 text-center">
                                        <div className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">
                                            #{scanResult.monthlyVisits || 1}
                                        </div>
                                        <div className="text-[10px] font-bold text-muted-foreground uppercase">
                                            Visits This Month
                                        </div>
                                    </div>
                                    <div className="liquid-glass-subtle rounded-[16px] p-3.5 text-center">
                                        <div
                                            className="flex items-center justify-center gap-1 font-mono text-2xl font-black"
                                            style={{ color: brandColor }}
                                        >
                                            <Flame className="h-5 w-5 text-brand-red" />
                                            {scanResult.streak || 1}d
                                        </div>
                                        <div className="text-[10px] font-bold text-muted-foreground uppercase">
                                            Day Streak Active
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                                    <div className="font-mono text-xs text-muted-foreground">
                                        Next member in {countdown}s...
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setScanResult(null)}
                                        className="liquid-red-button inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold"
                                    >
                                        <CheckCircle2 className="h-4 w-4" />
                                        Done
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
