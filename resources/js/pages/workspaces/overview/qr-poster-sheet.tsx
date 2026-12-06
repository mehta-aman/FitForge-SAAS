import React from 'react';
import { usePage } from '@inertiajs/react';
import { QRCodeSVG } from 'qrcode.react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Printer } from 'lucide-react';
import type { GymData } from '@/types/dashboard';

interface QrPosterSheetProps {
    isOpen: boolean;
    onClose: () => void;
    gym?: GymData;
}

export function QrPosterSheet({ isOpen, onClose, gym }: QrPosterSheetProps) {
    const pageProps = usePage().props as { tenant?: { qr_token?: string; slug?: string } };
    const qrToken = gym?.qr_token || pageProps.tenant?.qr_token || gym?.slug || 'GYM-QR-STATION';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const scanValue = origin ? `${origin}/kiosk/scan/${encodeURIComponent(qrToken)}` : qrToken;

    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title="Printable Gym QR Attendance Poster"
            description="Vector wall poster for contactless front-desk member check-in."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Close</SquircleButton>
                    <SquircleButton variant="primary" icon={Printer} onClick={() => window.print()}>Print Poster</SquircleButton>
                </div>
            }
        >
            <div className="flex flex-col items-center justify-center p-4 text-center space-y-4">
                <div className="rounded-[20px] border border-brand-red/25 p-6 bg-card flex flex-col items-center shadow-lg">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#F01824] to-[#C9101B] text-white font-black text-lg mb-3 shadow-[0_6px_18px_-4px_rgba(240,24,36,0.5)]">
                        FF
                    </div>
                    <h3 className="text-base font-black tracking-tight text-foreground font-mono uppercase">
                        {gym?.name || 'FITFORGE CLUB'}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-4">Official Front Desk QR Check-In Station</p>
                    <div className="rounded-[16px] bg-white p-4 flex flex-col items-center justify-center shadow-md border-2 border-[#F01824]/25">
                        <QRCodeSVG
                            value={scanValue}
                            size={176}
                            level="M"
                            bgColor="#FFFFFF"
                            fgColor="#09090B"
                        />
                        <span className="mt-2.5 text-[10px] font-mono font-bold text-slate-900 tracking-tight">
                            {qrToken}
                        </span>
                    </div>
                    <p className="mt-4 text-[11px] text-muted-foreground">
                        Scan with smartphone camera or FitForge scanner to notify reception kiosk live.
                    </p>
                </div>
            </div>
        </ModalSheet>
    );
}
