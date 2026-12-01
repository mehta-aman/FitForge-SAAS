import React from 'react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Printer, QrCode } from 'lucide-react';
import type { GymData } from '@/types/dashboard';

interface QrPosterSheetProps {
    isOpen: boolean;
    onClose: () => void;
    gym?: GymData;
}

export function QrPosterSheet({ isOpen, onClose, gym }: QrPosterSheetProps) {
    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title="Printable Gym QR Attendance Poster"
            description="Vector wall poster for contactless front-desk member check-in."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Close</SquircleButton>
                    <SquircleButton variant="gold" icon={Printer} onClick={() => window.print()}>Print Poster</SquircleButton>
                </div>
            }
        >
            <div className="flex flex-col items-center justify-center p-4 text-center space-y-4">
                <div className="rounded-[12px] border border-border p-6 bg-card flex flex-col items-center shadow-xs">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-brand-gold text-slate-950 font-black text-lg mb-3">
                        FF
                    </div>
                    <h3 className="text-base font-bold tracking-tight text-foreground font-mono uppercase">
                        {gym?.name || 'FITFORGE CENTRAL CLUB'}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-4">Official Front Desk QR Check-In Station</p>
                    <div className="h-44 w-44 rounded-[10px] bg-white p-3 flex items-center justify-center shadow-sm">
                        <div className="h-full w-full border-2 border-slate-950 rounded-[8px] flex flex-col items-center justify-center gap-1">
                            <QrCode className="h-24 w-24 text-slate-950" />
                            <span className="text-[9px] font-mono font-bold text-slate-950 tracking-tighter">
                                {gym?.slug || 'GYM-QR-CENTRAL-001'}
                            </span>
                        </div>
                    </div>
                    <p className="mt-4 text-[11px] text-muted-foreground">Scan with smartphone camera or reception kiosk.</p>
                </div>
            </div>
        </ModalSheet>
    );
}
