import { Link } from '@inertiajs/react';
import { BrandLogo } from '@/components/brand-logo';
import { home } from '@/routes';
import { PageTransition } from '@/components/ui/animated';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10 selection:bg-amber-500 selection:text-slate-950">
            <PageTransition className="w-full max-w-sm">
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col items-center gap-4">
                        <Link
                            href={home()}
                            className="flex flex-col items-center gap-2"
                        >
                            <BrandLogo
                                variant="stacked"
                                size="lg"
                                className="h-14 sm:h-16 w-auto mb-1"
                                priority
                            />
                            <span className="sr-only">{title}</span>
                        </Link>

                        <div className="space-y-2 text-center">
                            <h1 className="type-h3">{title}</h1>
                            <p className="text-center type-body">
                                {description}
                            </p>
                        </div>
                    </div>
                    {children}
                </div>
            </PageTransition>
        </div>
    );
}
