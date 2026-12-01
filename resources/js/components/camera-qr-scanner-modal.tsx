import React, { useState, useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Input } from '@/components/ui/input';
import {
    Camera,
    Flashlight,
    RotateCcw,
    X,
    CheckCircle2,
    AlertCircle,
    ScanLine,
    QrCode,
    Sparkles,
} from 'lucide-react';

interface CameraQrScannerModalProps {
    isOpen: boolean;
    onClose: () => void;
    memberCode?: string;
    qrToken?: string;
}

export function CameraQrScannerModal({
    isOpen,
    onClose,
    memberCode,
    qrToken,
}: CameraQrScannerModalProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [cameraActive, setCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
    const [torchOn, setTorchOn] = useState(false);
    const [hasTorch, setHasTorch] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [scanSuccess, setScanSuccess] = useState<string | null>(null);
    const [manualCode, setManualCode] = useState('');
    const scanLoopRef = useRef<number | null>(null);

    // Initialize or tear down camera when modal opens/closes
    useEffect(() => {
        if (!isOpen) {
            stopCamera();
            setScanSuccess(null);
            setCameraError(null);
            return;
        }

        startCamera();

        return () => {
            stopCamera();
        };
    }, [isOpen, facingMode]);

    const startCamera = async () => {
        setCameraError(null);
        setCameraActive(false);

        if (!navigator?.mediaDevices?.getUserMedia) {
            setCameraError('Camera access is not supported by your browser or environment.');
            return;
        }

        try {
            // Stop any existing stream
            stopCamera();

            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: facingMode,
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                },
                audio: false,
            });

            setStream(mediaStream);
            setCameraActive(true);

            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
                videoRef.current.setAttribute('playsinline', 'true');
                videoRef.current.play().catch(() => {});
            }

            // Check for torch capability
            const track = mediaStream.getVideoTracks()[0];
            const capabilities: any = track?.getCapabilities ? track.getCapabilities() : {};
            if (capabilities && 'torch' in capabilities) {
                setHasTorch(true);
            }

            // Start BarcodeDetector loop if supported
            startBarcodeDetection(mediaStream);
        } catch (err: any) {
            console.warn('Camera initialization notice:', err);
            setCameraError(
                err?.name === 'NotAllowedError'
                    ? 'Camera permission was denied. Please allow camera permissions to scan facility QR codes.'
                    : 'Unable to access device camera. You can still check in using simulated scan or manual code.'
            );
        }
    };

    const stopCamera = () => {
        if (scanLoopRef.current) {
            cancelAnimationFrame(scanLoopRef.current);
            scanLoopRef.current = null;
        }
        if (stream) {
            stream.getTracks().forEach((track) => track.stop());
            setStream(null);
        }
        setCameraActive(false);
        setTorchOn(false);
    };

    const toggleTorch = async () => {
        if (!stream) return;
        const track = stream.getVideoTracks()[0];
        if (track && hasTorch) {
            try {
                const nextState = !torchOn;
                await (track as any).applyConstraints({
                    advanced: [{ torch: nextState }],
                });
                setTorchOn(nextState);
            } catch (e) {
                console.warn('Torch constraint error:', e);
            }
        }
    };

    const toggleFacingMode = () => {
        setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
    };

    // Native BarcodeDetector auto-scan loop
    const startBarcodeDetection = (activeStream: MediaStream) => {
        if (typeof window === 'undefined') return;
        const BarcodeDetectorClass = (window as any).BarcodeDetector;

        if (!BarcodeDetectorClass) return;

        try {
            const detector = new BarcodeDetectorClass({ formats: ['qr_code'] });

            const scanFrame = async () => {
                if (!videoRef.current || videoRef.current.readyState < 2) {
                    scanLoopRef.current = requestAnimationFrame(scanFrame);
                    return;
                }

                try {
                    const barcodes = await detector.detect(videoRef.current);
                    if (barcodes && barcodes.length > 0) {
                        const rawValue = barcodes[0].rawValue;
                        if (rawValue) {
                            handleProcessCode(rawValue);
                            return;
                        }
                    }
                } catch {
                    // Frame detection error, continue next frame
                }

                scanLoopRef.current = requestAnimationFrame(scanFrame);
            };

            scanLoopRef.current = requestAnimationFrame(scanFrame);
        } catch {
            // Barcode detector failed to initialize
        }
    };

    const handleProcessCode = async (codeToSubmit: string) => {
        if (isScanning || scanSuccess) return;
        setIsScanning(true);

        try {
            // Vibrate device if supported
            if (navigator?.vibrate) {
                navigator.vibrate([40, 60, 40]);
            }

            const response = await fetch('/api/check-in', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as any)?.content || '',
                },
                body: JSON.stringify({
                    member_code: codeToSubmit.trim(),
                    method: 'qr_scan',
                }),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setScanSuccess(data.message || `Check-in confirmed for ${data.member?.name || 'Athlete'}.`);
                stopCamera();

                // Reload router props to refresh liveDatabase counts and logs
                setTimeout(() => {
                    router.reload({ only: ['liveDatabase'] });
                    onClose();
                }, 1800);
            } else {
                setCameraError(data.message || 'Check-in failed. Please verify your membership code or dues.');
                setIsScanning(false);
            }
        } catch (err) {
            setCameraError('Network error connecting to facility check-in terminal.');
            setIsScanning(false);
        }
    };

    // Quick test / simulate check-in
    const handleSimulateScan = () => {
        const targetCode = qrToken || memberCode || 'FF-00001';
        handleProcessCode(targetCode);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-md p-0 overflow-hidden bg-card border-border shadow-2xl rounded-[16px]">
                <DialogHeader className="p-5 pb-3 border-b border-border">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-[8px] bg-brand-red/10 border border-brand-red/25 flex items-center justify-center">
                                <ScanLine className="w-4 h-4 text-brand-red" />
                            </div>
                            <div>
                                <DialogTitle className="text-base font-bold text-foreground">
                                    Camera QR Check-In
                                </DialogTitle>
                                <DialogDescription className="text-xs text-muted-foreground">
                                    Point your camera at the gym kiosk or turnstile screen to scan in.
                                </DialogDescription>
                            </div>
                        </div>
                    </div>
                </DialogHeader>

                <div className="p-5 space-y-4">
                    {/* Viewfinder Window */}
                    <div className="relative w-full aspect-square max-h-[300px] rounded-[12px] overflow-hidden bg-black flex items-center justify-center border border-border">
                        {cameraActive && !scanSuccess && (
                            <video
                                ref={videoRef}
                                className="w-full h-full object-cover"
                                autoPlay
                                playsInline
                                muted
                            />
                        )}

                        {/* Scanner Reticle Overlay */}
                        {!scanSuccess && (
                            <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8">
                                <div className="relative w-48 h-48 border-2 border-dashed border-white/40 rounded-[12px]">
                                    {/* Corner Accents */}
                                    <div className="absolute -top-1 -left-1 w-5 h-5 border-t-3 border-l-3 border-brand-red rounded-tl-[4px]" />
                                    <div className="absolute -top-1 -right-1 w-5 h-5 border-t-3 border-r-3 border-brand-red rounded-tr-[4px]" />
                                    <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-3 border-l-3 border-brand-red rounded-bl-[4px]" />
                                    <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-3 border-r-3 border-brand-red rounded-br-[4px]" />

                                    {/* Animated Laser Scanline */}
                                    <div className="absolute left-2 right-2 h-0.5 bg-brand-red shadow-[0_0_8px_#F01824] animate-bounce" />
                                </div>
                            </div>
                        )}

                        {/* Success State Overlay */}
                        {scanSuccess && (
                            <div className="absolute inset-0 bg-emerald-950/90 flex flex-col items-center justify-center p-6 text-center text-white animate-in zoom-in-95">
                                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mb-3">
                                    <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                                </div>
                                <h4 className="text-lg font-black text-white">Access Granted!</h4>
                                <p className="text-xs text-emerald-200 mt-1 max-w-[260px]">
                                    {scanSuccess}
                                </p>
                                <span className="text-[10px] text-emerald-300/80 mt-2 font-mono">
                                    Refreshing your workout dashboard...
                                </span>
                            </div>
                        )}

                        {/* Camera Disabled / Fallback State */}
                        {(!cameraActive || cameraError) && !scanSuccess && (
                            <div className="absolute inset-0 bg-neutral-900/90 flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
                                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                                    <Camera className="w-6 h-6 text-white/70" />
                                </div>
                                <p className="text-xs text-white/80 max-w-[260px]">
                                    {cameraError || 'Camera view ready. Align scanner with facility QR display.'}
                                </p>
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    icon={Camera}
                                    onClick={startCamera}
                                    className="text-xs border-white/20 text-white hover:bg-white/10"
                                >
                                    Enable Camera
                                </SquircleButton>
                            </div>
                        )}

                        {/* Camera Controls Bar */}
                        {cameraActive && !scanSuccess && (
                            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white text-xs">
                                <span className="text-[10px] uppercase font-bold tracking-wider text-white/80">
                                    Live Viewfinder
                                </span>
                                <div className="flex items-center gap-2">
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
                        <div className="p-3 rounded-[8px] bg-rose-500/10 border border-rose-500/20 flex items-center gap-2 text-xs text-rose-400">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{cameraError}</span>
                        </div>
                    )}

                    {/* Instant Action: Scan Kiosk QR Simulation / Direct Check-In */}
                    <div className="space-y-2">
                        <SquircleButton
                            variant="primary"
                            size="md"
                            icon={QrCode}
                            onClick={handleSimulateScan}
                            disabled={isScanning || !!scanSuccess}
                            className="w-full font-bold shadow-md shadow-brand-red/20 justify-center"
                        >
                            {isScanning ? 'Verifying Pass...' : 'Check In With My Pass Token'}
                        </SquircleButton>

                        {/* Manual Code Input option */}
                        <div className="pt-2 border-t border-border flex items-center gap-2">
                            <Input
                                placeholder="Or enter member code / token..."
                                value={manualCode}
                                onChange={(e) => setManualCode(e.target.value)}
                                className="h-9 text-xs font-mono"
                            />
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                disabled={!manualCode.trim() || isScanning}
                                onClick={() => handleProcessCode(manualCode)}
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
