import { Head, Link } from '@inertiajs/react';
import { AuthShell } from '@/components/auth/auth-shell';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';

interface Props {
    gym?: {
        name: string;
        slug: string;
        currency_symbol: string;
        brand_color?: string | null;
        logo_url?: string | null;
        status: string;
    } | null;
}

/**
 * Apple Liquid Glass facility onboarding confirmation page styled in FitForge Racing Red.
 */
export default function RegisterGymSuccess({ gym }: Props) {
    const gymName = gym?.name || 'Your Facility';
    const slug = gym?.slug || 'your-gym';

    return (
        <AuthShell maxWidthClass="max-w-xl">
            <Head title="Application Submitted — FitForge" />

            <div className="liquid-glass-card space-y-6 rounded-[26px] p-7 text-center sm:p-10">
                {gym?.logo_url ? (
                    <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-white p-1.5 shadow-sm dark:border-white/15 dark:bg-zinc-900">
                        <img
                            src={gym.logo_url}
                            alt={gymName}
                            className="h-full w-full object-contain"
                        />
                    </div>
                ) : (
                    <div
                        className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-red/30 bg-brand-red/12 text-brand-red shadow-sm"
                        style={
                            gym?.brand_color
                                ? {
                                      borderColor: `${gym.brand_color}4D`,
                                      backgroundColor: `${gym.brand_color}1F`,
                                      color: gym.brand_color,
                                  }
                                : undefined
                        }
                    >
                        <Clock className="h-7 w-7" />
                    </div>
                )}

                <div className="space-y-2">
                    <span className="inline-block rounded-full border border-brand-red/30 bg-brand-red/10 px-3 py-1 text-[11px] font-bold tracking-wider text-brand-red uppercase">
                        Pending verification
                    </span>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        Application received
                    </h1>
                    <p className="mx-auto max-w-md text-sm text-muted-foreground">
                        Thank you for registering{' '}
                        <strong className="text-foreground">{gymName}</strong>{' '}
                        on FitForge. Our onboarding team is reviewing your
                        facility details.
                    </p>
                </div>

                <div className="liquid-glass-subtle space-y-2.5 rounded-2xl p-4 text-left text-xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">
                            Reserved portal URL
                        </span>
                        <span className="font-mono font-semibold text-brand-red">
                            https://{slug}.fitforge.app
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">
                            Estimated review time
                        </span>
                        <span className="font-medium text-foreground">
                            Within 24 hours
                        </span>
                    </div>
                </div>

                <ul className="space-y-2 border-t border-black/[0.06] pt-4 text-left text-xs text-muted-foreground dark:border-white/[0.08]">
                    <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span>
                            Your owner account has been created and secured.
                        </span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span>
                            Once approved, your dedicated portal and staff tools
                            activate automatically.
                        </span>
                    </li>
                    <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span>
                            Your reception QR check-in poster will be ready on
                            your first sign-in.
                        </span>
                    </li>
                </ul>

                <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
                    <Link href="/" className="w-full sm:w-auto">
                        <span className="liquid-red-button inline-flex h-10.5 w-full items-center justify-center rounded-[14px] px-6 text-xs font-bold">
                            Return to home
                        </span>
                    </Link>
                    <Link href="/login" className="w-full sm:w-auto">
                        <span className="liquid-glass-pill inline-flex h-10.5 w-full items-center justify-center gap-1.5 rounded-[14px] px-6 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red">
                            Sign in
                            <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                    </Link>
                </div>
            </div>
        </AuthShell>
    );
}
