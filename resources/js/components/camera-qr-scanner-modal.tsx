import React, { useState, useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import jsQR from 'jsqr';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Input } from '@/components/ui/input';
import {
    Camera,
    Flashlight,
    RotateCcw,
    CheckCircle2,
    AlertCircle,
    ScanLine,
    QrCode,
    Upload,
    LoaderCircle,
} from 'lucide-react';

interface CameraQrScannerModalProps {
    isOpen: boolean;
    onClose: () => void;
    memberCode?: string;
    qrToken?: string;
    gymQrToken?: string;
}

export function CameraQrScannerModal({
    isOpen,
    onClose,
    memberCode,
    qrToken,
    gymQrToken,
}: CameraQrScannerModalProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const scanLoopRef = useRef<number | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const mountedRef = useRef(true);

    const [cameraActive, setCameraActive] = useState(false);
    const [cameraStarting, setCameraStarting] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
    const [torchOn, setTorchOn] = useState(false);
    const [hasTorch, setHasTorch] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [scanSuccess, setScanSuccess] = useState<string | null>(null);
    const [manualCode, setManualCode] = useState('');

    const isScanningRef = useRef(false);
    const scanSuccessRef = useRef<string | null>(null);

    isScanningRef.current = isScanning;
    scanSuccessRef.current = scanSuccess;

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            stopCamera();
        };
    }, []);

    // Stop camera tracks cleanly using mutable streamRef (never stale closure)
    const stopCamera = () => {
        if (scanLoopRef.current) {
            cancelAnimationFrame(scanLoopRef.current);
            scanLoopRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => {
                try {
                    track.stop();
                } catch {
                    // Ignore already-stopped track errors
                }
            });
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setCameraActive(false);
        setCameraStarting(false);
        setHasTorch(false);
        setTorchOn(false);
    };

    // Initialize or tear down camera when modal opens/closes
    useEffect(() => {
        if (!isOpen) {
            stopCamera();
            isScanningRef.current = false;
            scanSuccessRef.current = null;
            setIsScanning(false);
            setScanSuccess(null);
            setCameraError(null);
            return;
        }

        // Slight delay ensures Radix Dialog Portal has mounted <video ref={videoRef} /> in DOM
        const timer = window.setTimeout(() => {
            void startCamera();
        }, 80);

        return () => {
            window.clearTimeout(timer);
            stopCamera();
        };
    }, [isOpen, facingMode]);

    // Ensure stream is bound whenever videoRef finishes mounting or stream arrives
    useEffect(() => {
        const video = videoRef.current;
        const activeStream = streamRef.current;
        if (!isOpen || !cameraActive || !video || !activeStream) return;

        if (video.srcObject !== activeStream) {
            video.srcObject = activeStream;
        }
        video.setAttribute('playsinline', 'true');
        video.setAttribute('webkit-playsinline', 'true');
        video.muted = true;
        void video.play().catch(() => {
            // Safari/Android might auto-start after metadata loaded
        });
    }, [isOpen, cameraActive]);

    const acquireMediaStream = async (preferredFacing: 'environment' | 'user'): Promise<MediaStream> => {
        const attempts: MediaStreamConstraints[] = [
            {
                video: {
                    facingMode: { ideal: preferredFacing },
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                },
                audio: false,
            },
            {
                video: { facingMode: { ideal: preferredFacing } },
                audio: false,
            },
            {
                video: true,
                audio: false,
            },
        ];

        let lastErr: unknown;
        for (const constraints of attempts) {
            try {
                return await navigator.mediaDevices.getUserMedia(constraints);
            } catch (err: any) {
                lastErr = err;
                // Stop retrying fallback constraints on explicit permission denial
                if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
                    throw err;
                }
            }
        }
        throw lastErr;
    };

    const startCamera = async () => {
        if (!isOpen || !mountedRef.current) return;

        setCameraError(null);
        setCameraStarting(true);

        if (typeof window !== 'undefined' && !window.isSecureContext) {
            setCameraStarting(false);
            setCameraError(
                'Live browser camera requires HTTPS on mobile. Open the Cloudflare HTTPS link or tap "Snap Gym QR Photo" below.',
            );
            return;
        }

        if (!navigator?.mediaDevices?.getUserMedia) {
            setCameraStarting(false);
            setCameraError(
                'Live video stream is unavailable in this browser. Tap "Snap Gym QR Photo" below to scan with your phone camera.',
            );
            return;
        }

        try {
            stopCamera();
            setCameraStarting(true);

            const mediaStream = await acquireMediaStream(facingMode);

            if (!mountedRef.current || !isOpen) {
                mediaStream.getTracks().forEach((t) => t.stop());
                return;
            }

            streamRef.current = mediaStream;
            setCameraActive(true);
            setCameraStarting(false);

            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
                videoRef.current.setAttribute('playsinline', 'true');
                videoRef.current.setAttribute('webkit-playsinline', 'true');
                videoRef.current.muted = true;
                await videoRef.current.play().catch(() => {});
            }

            const track = mediaStream.getVideoTracks()[0];
            const capabilities: any = track?.getCapabilities ? track.getCapabilities() : {};
            if (capabilities && 'torch' in capabilities) {
                setHasTorch(true);
            }

            startBarcodeDetection();
        } catch (err: any) {
            if (!mountedRef.current) return;
            setCameraStarting(false);

            const errName = err?.name || '';
            if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
                setCameraError(
                    'Camera permission was denied. Enable camera access in browser settings or tap "Snap Gym QR Photo" below.',
                );
            } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
                setCameraError(
                    'Camera is currently in use by another app. Close it and retry, or tap "Snap Gym QR Photo" below.',
                );
            } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
                setCameraError(
                    'No active camera lens was found. Use "Snap Gym QR Photo" or enter the gym QR token manually below.',
                );
            } else {
                setCameraError(
                    'Unable to start live viewfinder on this device. Tap "Snap Gym QR Photo" below to scan directly.',
                );
            }
        }
    };

    const toggleTorch = async () => {
        const activeStream = streamRef.current;
        if (!activeStream) return;
        const track = activeStream.getVideoTracks()[0];
        if (track && hasTorch) {
            try {
                const nextState = !torchOn;
                await (track as any).applyConstraints({
                    advanced: [{ torch: nextState }],
                });
                setTorchOn(nextState);
            } catch {
                // Torch unsupported on current lens
            }
        }
    };

    const toggleFacingMode = () => {
        setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
    };

    // Universal jsQR frame loop (iOS Safari, Android Chrome, Desktop)
    const startBarcodeDetection = () => {
        if (typeof window === 'undefined') return;

        if (!canvasRef.current) {
            canvasRef.current = document.createElement('canvas');
        }

        let lastScanAt = 0;

        const scanFrame = (now: number) => {
            if (!streamRef.current || !mountedRef.current) return;

            const video = videoRef.current;
            if (!video || isScanningRef.current || scanSuccessRef.current) {
                scanLoopRef.current = requestAnimationFrame(scanFrame);
                return;
            }

            if (now - lastScanAt >= 120 && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
                lastScanAt = now;
                const canvas = canvasRef.current;
                if (canvas) {
                    const targetWidth = Math.min(video.videoWidth, 640);
                    const scale = targetWidth / video.videoWidth;
                    const targetHeight = Math.round(video.videoHeight * scale);

                    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
                        canvas.width = targetWidth;
                        canvas.height = targetHeight;
                    }

                    const ctx = canvas.getContext('2d', { willReadFrequently: true });
                    if (ctx) {
                        ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
                        const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
                        const decoded = jsQR(imageData.data, targetWidth, targetHeight, {
                            inversionAttempts: 'attemptBoth',
                        });
                        if (decoded?.data) {
                            void handleProcessCode(decoded.data);
                            return;
                        }
                    }
                }
            }

            scanLoopRef.current = requestAnimationFrame(scanFrame);
        };

        scanLoopRef.current = requestAnimationFrame(scanFrame);
    };

    // Native Phone Camera Photo Capture Fallback (works over both HTTP & HTTPS)
    const handlePhotoQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        setCameraError(null);
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const maxSide = 1200;
                const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                const width = Math.max(1, Math.round(img.width * scale));
                const height = Math.max(1, Math.round(img.height * scale));

                const canvas = canvasRef.current || document.createElement('canvas');
                canvasRef.current = canvas;
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (!ctx) {
                    setCameraError('Unable to decode captured image in browser canvas.');
                    return;
                }

                ctx.drawImage(img, 0, 0, width, height);
                const imageData = ctx.getImageData(0, 0, width, height);
                const decoded = jsQR(imageData.data, width, height, {
                    inversionAttempts: 'attemptBoth',
                });

                if (decoded?.data) {
                    void handleProcessCode(decoded.data);
                } else {
                    setCameraError('No QR code detected in the photo. Hold closer to the Kiosk QR screen and try again.');
                }
            };
            img.onerror = () => {
                setCameraError('Could not read selected image file.');
            };
            img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
    };

    const handleProcessCode = async (codeToSubmit: string) => {
        const trimmed = codeToSubmit.trim();
        if (!trimmed || isScanningRef.current || scanSuccessRef.current) return;
        isScanningRef.current = true;
        setIsScanning(true);
        setCameraError(null);

        try {
            if (navigator?.vibrate) {
                navigator.vibrate([40, 60, 40]);
            }

            const csrfToken =
                (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement | null)?.content || '';

            const isGymQrPayload =
                trimmed.includes('/kiosk/scan/') || trimmed.toUpperCase().startsWith('GYM-QR-');

            const endpoint = isGymQrPayload ? '/api/kiosk/scan-gym-qr' : '/api/check-in';
            const payload = isGymQrPayload
                ? { qr_token: trimmed }
                : { member_code: trimmed, method: 'qr_scan' };

            const response = await fetch(endpoint, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setScanSuccess(data.message || `Attendance marked for ${data.member?.name || 'Athlete'}.`);
                stopCamera();

                setTimeout(() => {
                    router.reload({ only: ['liveDatabase'] });
                    onClose();
                }, 1700);
            } else {
                setCameraError(data.message || 'Check-in failed. Please verify your membership code or dues.');
                isScanningRef.current = false;
                setIsScanning(false);
            }
        } catch {
            setCameraError('Network error connecting to facility check-in terminal.');
            isScanningRef.current = false;
            setIsScanning(false);
        }
    };

    const handleDirectCheckIn = () => {
        const targetCode = gymQrToken || qrToken || memberCode || '';
        if (!targetCode) {
            setCameraError('No gym token or member code found. Scan the kiosk QR or enter a code below.');
            return;
        }
        void handleProcessCode(targetCode);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-md p-0 overflow-hidden bg-card border-border shadow-2xl rounded-[20px]">
                <DialogHeader className="p-5 pb-3 border-b border-border">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-[10px] bg-brand-red/10 border border-brand-red/25 flex items-center justify-center">
                                <ScanLine className="w-4 h-4 text-brand-red" />
                            </div>
                            <div>
                                <DialogTitle className="text-base font-bold text-foreground">
                                    Scan Gym Kiosk QR
                                </DialogTitle>
                                <DialogDescription className="text-xs text-muted-foreground">
                                    Point your camera at the reception kiosk QR to mark attendance live.
                                </DialogDescription>
                            </div>
                        </div>
                    </div>
                </DialogHeader>

                <div className="p-5 space-y-4">
                    {/* Viewfinder Window */}
                    <div className="relative w-full aspect-square max-h-[290px] rounded-[16px] overflow-hidden bg-black flex items-center justify-center border border-border">
                        {/* Always mounted so videoRef is valid immediately when getUserMedia resolves inside Dialog Portal */}
                        <video
                            ref={videoRef}
                            className={`w-full h-full object-cover transition-opacity duration-200 ${
                                cameraActive && !scanSuccess ? 'opacity-100' : 'opacity-0 pointer-events-none'
                            }`}
                            autoPlay
                            playsInline
                            muted
                        />

                        {/* Scanner Reticle Overlay */}
                        {cameraActive && !scanSuccess && (
                            <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8">
                                <div className="relative w-48 h-48 border-2 border-dashed border-white/40 rounded-[12px]">
                                    <div className="absolute -top-1 -left-1 w-5 h-5 border-t-3 border-l-3 border-brand-red rounded-tl-[4px]" />
                                    <div className="absolute -top-1 -right-1 w-5 h-5 border-t-3 border-r-3 border-brand-red rounded-tr-[4px]" />
                                    <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-3 border-l-3 border-brand-red rounded-bl-[4px]" />
                                    <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-3 border-r-3 border-brand-red rounded-br-[4px]" />
                                    <div className="absolute left-2 right-2 h-0.5 bg-brand-red shadow-[0_0_8px_#F01824] animate-bounce" />
                                </div>
                            </div>
                        )}

                        {/* Success State Overlay */}
                        {scanSuccess && (
                            <div className="absolute inset-0 bg-emerald-950/92 flex flex-col items-center justify-center p-6 text-center text-white animate-in zoom-in-95">
                                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mb-3">
                                    <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                                </div>
                                <h4 className="text-lg font-black text-white">Attendance Marked!</h4>
                                <p className="text-xs text-emerald-200 mt-1 max-w-[260px]">
                                    {scanSuccess}
                                </p>
                                <span className="text-[10px] text-emerald-300/80 mt-2 font-mono">
                                    Kiosk notified live &bull; Updating dashboard...
                                </span>
                            </div>
                        )}

                        {/* Starting / Error / Fallback State */}
                        {(!cameraActive || cameraError) && !scanSuccess && (
                            <div className="absolute inset-0 bg-neutral-950/92 flex flex-col items-center justify-center p-5 text-center text-white space-y-3">
                                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                                    {cameraStarting ? (
                                        <LoaderCircle className="w-6 h-6 text-brand-red animate-spin" />
                                    ) : (
                                        <Camera className="w-6 h-6 text-white/80" />
                                    )}
                                </div>
                                <p className="text-xs text-white/85 max-w-[270px] leading-relaxed">
                                    {cameraStarting
                                        ? 'Starting your device camera...'
                                        : cameraError || 'Camera view ready. Align scanner with facility QR display.'}
                                </p>

                                {!cameraStarting && (
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                        <SquircleButton
                                            variant="outline"
                                            size="sm"
                                            icon={Camera}
                                            onClick={() => void startCamera()}
                                            className="text-xs border-white/25 text-white hover:bg-white/10"
                                        >
                                            Retry Camera
                                        </SquircleButton>
                                        <SquircleButton
                                            variant="primary"
                                            size="sm"
                                            icon={Upload}
                                            onClick={() => fileInputRef.current?.click()}
                                            className="text-xs"
                                        >
                                            Snap QR Photo
                                        </SquircleButton>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Hidden native mobile camera capture fallback */}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={handlePhotoQrUpload}
                            className="hidden"
                        />

                        {/* Camera Controls Bar */}
                        {cameraActive && !scanSuccess && (
                            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md text-white text-xs">
                                <span className="text-[10px] uppercase font-bold tracking-wider text-white/85 flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                                    Live Scanner
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="px-2 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white"
                                        title="Capture Photo of QR"
                                    >
                                        Photo
                                    </button>
                                    {hasTorch && (
                                        <button
                                            type="button"
                                            onClick={toggleTorch}
                                            className={`p-1.5 rounded-full ${torchOn ? 'bg-amber-400 text-black' : 'hover:bg-white/20 text-white'}`}
                                            title="Toggle Flashlight"
                                        >
                                            <Flashlight className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={toggleFacingMode}
                                        className="p-1.5 rounded-full hover:bg-white/20 text-white"
                                        title="Switch Camera"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Camera Error Message */}
                    {cameraError && (
                        <div className="p-3 rounded-[10px] bg-rose-500/10 border border-rose-500/25 flex items-start gap-2 text-xs text-rose-500 dark:text-rose-400">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{cameraError}</span>
                        </div>
                    )}

                    {/* Quick Photo Scan / Direct Token / Manual Entry */}
                    <div className="space-y-2.5">
                        <div className="grid grid-cols-2 gap-2">
                            <SquircleButton
                                variant="outline"
                                size="md"
                                icon={Camera}
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isScanning || !!scanSuccess}
                                className="w-full font-bold justify-center text-xs"
                            >
                                Snap QR Photo
                            </SquircleButton>

                            <SquircleButton
                                variant="primary"
                                size="md"
                                icon={QrCode}
                                onClick={handleDirectCheckIn}
                                disabled={isScanning || !!scanSuccess}
                                className="w-full font-bold shadow-md shadow-brand-red/20 justify-center text-xs"
                            >
                                {isScanning ? 'Checking In...' : 'Quick Pass In'}
                            </SquircleButton>
                        </div>

                        {/* Manual Code Input option */}
                        <div className="pt-2 border-t border-border flex items-center gap-2">
                            <Input
                                placeholder="Enter GYM-QR token or member code..."
                                value={manualCode}
                                onChange={(e) => setManualCode(e.target.value)}
                                className="h-9 text-xs font-mono"
                            />
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                disabled={!manualCode.trim() || isScanning}
                                onClick={() => void handleProcessCode(manualCode)}
                            >
                                Verify
                            </SquircleButton>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
