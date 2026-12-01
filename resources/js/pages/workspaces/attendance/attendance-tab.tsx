import React, { useState } from 'react';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { DataTable } from '@/components/ui/data-table';
import { router, usePage } from '@inertiajs/react';
import { Users, Clock, Shield, Printer, QrCode, CheckCircle2, AlertCircle } from 'lucide-react';
import type { LiveDatabase } from '@/types/dashboard';

interface AttendanceTabProps {
    liveDatabase: LiveDatabase;
    onOpenQrPoster: () => void;
}

export function AttendanceTab({ liveDatabase, onOpenQrPoster }: AttendanceTabProps) {
    const logs = liveDatabase?.attendanceLogs || [];
    const flash = (usePage().props as any)?.flash;
    const [checkingOutId, setCheckingOutId] = useState<number | null>(null);
    const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const handleCheckOut = (logId: number, memberName?: string) => {
        setCheckingOutId(logId);
        setStatusNotice(null);
        router.post('/api/check-out', {
            attendance_id: logId,
        }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: (page) => {
                const pageFlash = (page?.props as any)?.flash;
                if (pageFlash?.error) {
                    setStatusNotice({ type: 'error', text: pageFlash.error });
                } else {
                    setStatusNotice({
                        type: 'success',
                        text: pageFlash?.success || `Checked out ${memberName || 'member'} successfully.`,
                    });
                }
            },
            onError: () => {
                setStatusNotice({ type: 'error', text: 'Failed to check out member. Please try again.' });
            },
            onFinish: () => setCheckingOutId(null),
        });
    };

    const kioskUrl = liveDatabase?.gym?.slug ? `/kiosk/${liveDatabase.gym.slug}` : '/kiosk';
    const activeFloorCount = liveDatabase?.counts?.activeFloor ?? logs.filter(a => a.status === 'active_on_floor').length;
    const displayedSuccess = statusNotice?.type === 'success' ? statusNotice.text : flash?.success;
    const displayedError = statusNotice?.type === 'error' ? statusNotice.text : flash?.error;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-foreground">Attendance & Access Operations</h2>
                    <p className="text-xs text-muted-foreground">Contactless in-app QR scans, reception desk kiosk, and duplicate double-tap guards.</p>
                </div>
                <div className="flex items-center gap-2">
                    <SquircleButton variant="outline" size="sm" icon={Printer} onClick={onOpenQrPoster}>
                        Gym QR Poster
                    </SquircleButton>
                    <SquircleButton variant="gold" size="sm" icon={QrCode} onClick={() => window.open(kioskUrl, '_blank')}>
                        Launch Reception Kiosk
                    </SquircleButton>
                </div>
            </div>

            {displayedSuccess && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-500">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{displayedSuccess}</span>
                </div>
            )}
            {displayedError && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-500">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{displayedError}</span>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KpiWidget title="Live Floor Headcount" value={String(activeFloorCount)} icon={Users} accent="cyan" description="Currently active on floor" />
                <KpiWidget title="Peak Hour Rate" value="6:00 - 8:30 PM" icon={Clock} accent="neutral" description="Historical peak load" />
                <KpiWidget title="Scanner Cooldown" value="10 Mins" icon={Shield} accent="gold" description="Atomic anti-double-tap guard" />
            </div>

            <DataTable headers={['Member', 'Member Code', 'Check-In', 'Session / Duration', 'Access Method', 'Floor Status', 'Action']}>
                {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-5 py-3.5 font-medium text-foreground">{log.name}</td>
                        <td className="px-5 py-3.5 font-mono text-xs text-brand-gold">{log.memberCode}</td>
                        <td className="px-5 py-3.5 text-xs text-foreground font-mono">{log.checkInTime || log.time}</td>
                        <td className="px-5 py-3.5 text-xs text-foreground font-mono">
                            {log.checkOutTime ? (
                                <span className="text-muted-foreground">{log.checkOutTime} ({log.durationMinutes}m)</span>
                            ) : (
                                <span className="text-cyan-600 dark:text-cyan-400 font-semibold">On Floor ({log.durationMinutes || 1}m)</span>
                            )}
                        </td>
                        <td className="px-5 py-3.5 text-xs capitalize text-muted-foreground">{log.method.replace('_', ' ')}</td>
                        <td className="px-5 py-3.5">
                            {log.status === 'active_on_floor' ? (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                                    Active on Floor
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                    Completed
                                </span>
                            )}
                        </td>
                        <td className="px-5 py-3.5">
                            {log.status === 'active_on_floor' ? (
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    className="text-xs text-red-500 hover:text-red-600 border-red-500/30"
                                    disabled={checkingOutId === log.id}
                                    onClick={() => handleCheckOut(log.id, log.name)}
                                >
                                    {checkingOutId === log.id ? 'Checking Out...' : 'Check Out'}
                                </SquircleButton>
                            ) : (
                                <span className="text-xs text-muted-foreground font-mono">—</span>
                            )}
                        </td>
                    </tr>
                ))}
            </DataTable>
        </div>
    );
}
