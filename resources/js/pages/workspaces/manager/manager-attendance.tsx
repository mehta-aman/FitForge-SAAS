import React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { SquircleButton } from '@/components/ui/squircle-button';
import { QrCode } from 'lucide-react';
import { AttendanceTab } from '../attendance/attendance-tab';
import type { LiveDatabase } from '@/types/dashboard';

interface ManagerAttendanceProps {
    liveDatabase: LiveDatabase;
    onOpenQrPoster: () => void;
}

export function ManagerAttendance({ liveDatabase, onOpenQrPoster }: ManagerAttendanceProps) {
    const activeFloorCount = liveDatabase?.counts?.activeFloor || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <PageHeader
                title="Attendance Hub & Turnstile Desk"
                subtitle="Turnstile event logs, manual attendance entries, and desk QR scanner"
                eyebrow="ATTENDANCE DESK"
                icon={QrCode}
                badge={
                    <span className="px-2 py-0.5 rounded-[6px] text-xs font-bold uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        {activeFloorCount} ON FLOOR
                    </span>
                }
                actions={
                    <SquircleButton variant="outline" size="sm" icon={QrCode} onClick={onOpenQrPoster}>
                        Print Reception QR Poster
                    </SquircleButton>
                }
            />

            <AttendanceTab
                liveDatabase={liveDatabase}
                onOpenQrPoster={onOpenQrPoster}
            />
        </div>
    );
}
