import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { CheckCircle2, Clock, Globe, Shield, Building2, ArrowRight } from 'lucide-react';

interface Props {
    gym?: {
        name: string;
        slug: string;
        currency_symbol: string;
        status: string;
    } | null;
}

export default function RegisterGymSuccess({ gym }: Props) {
    const gymName = gym?.name || 'Your Facility';
    const slug = gym?.slug || 'your-gym';

    return (
        <div className="min-h-screen bg-background text-foreground antialiased selection:bg-amber-500 selection:text-slate-950 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
            <Head title="Application Submitted — FitForge SaaS" />

            <header className="max-w-5xl mx-auto w-full flex items-center justify-between py-4">
                <Link href="/" className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 via-indigo-600 to-sky-400 p-[1px] shadow-lg shadow-indigo-500/20">
                        <div className="w-full h-full bg-slate-950/90 rounded-[15px] flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-amber-400" />
                        </div>
                    </div>
                    <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-slate-100 via-slate-200 to-slate-400 bg-clip-text text-transparent">
                        FitForge <span className="text-amber-400 font-black">SaaS</span>
                    </span>
                </Link>
                <ThemeToggle />
            </header>

            <main className="max-w-xl mx-auto w-full my-auto py-8">
                <GlassCard className="p-8 sm:p-12 text-center border-white/10 shadow-2xl backdrop-blur-2xl space-y-6">
                    <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
                        <Clock className="w-8 h-8 animate-pulse" />
                    </div>

                    <div>
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/20 inline-block mb-3">
                            Status: Pending Super Admin Approval
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Application Submitted!</h1>
                        <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
                            Thank you for registering <strong className="text-foreground">{gymName}</strong> with FitForge SaaS.
                            Your facility has been entered into the Platform Super Admin approval queue.
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-left space-y-2 text-xs font-mono">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Reserved Subdomain:</span>
                            <span className="text-amber-400 font-bold">https://{slug}.fitforge.app</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Estimated Review:</span>
                            <span className="text-foreground">Under 24 hours</span>
                        </div>
                    </div>

                    <div className="text-xs text-muted-foreground text-left space-y-2 border-t border-white/10 pt-4">
                        <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>Your owner account has been securely created.</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>Upon approval, your subdomain and Spatie RBAC team will activate automatically.</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>A unique receptionist check-in QR poster will be generated for your front desk.</span>
                        </div>
                    </div>

                    <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
                        <Link href="/">
                            <SquircleButton className="w-full sm:w-auto bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-6 py-2.5">
                                Return to Homepage
                            </SquircleButton>
                        </Link>
                        <Link href="/quick-login/superadmin">
                            <SquircleButton variant="outline" className="w-full sm:w-auto text-xs px-6 py-2.5 border-white/15">
                                Review as Super Admin &rarr;
                            </SquircleButton>
                        </Link>
                    </div>
                </GlassCard>
            </main>

            <footer className="max-w-5xl mx-auto w-full text-center py-4 text-xs text-muted-foreground">
                FitForge SaaS Platform &copy; {new Date().getFullYear()}
            </footer>
        </div>
    );
}
