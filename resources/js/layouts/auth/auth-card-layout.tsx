import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import { BrandLogo } from '@/components/brand-logo';
import { PageTransition } from '@/components/ui/animated';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { home } from '@/routes';

export default function AuthCardLayout({
    children,
    title,
    description,
}: PropsWithChildren<{
    name?: string;
    title?: string;
    description?: string;
}>) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted/30 p-6 md:p-10">
            <PageTransition className="flex w-full max-w-md flex-col gap-6">
                <Link
                    href={home()}
                    className="flex items-center justify-center self-center"
                >
                    <BrandLogo
                        variant="stacked"
                        size="lg"
                        className="h-14 sm:h-16 w-auto"
                        priority
                    />
                </Link>

                <div className="flex flex-col gap-6">
                    <Card className="rounded-[20px] border-border/80 shadow-lg">
                        <CardHeader className="px-8 pt-8 pb-0 text-center">
                            <CardTitle className="type-h3">{title}</CardTitle>
                            <CardDescription className="type-body">{description}</CardDescription>
                        </CardHeader>
                        <CardContent className="px-8 py-8">
                            {children}
                        </CardContent>
                    </Card>
                </div>
            </PageTransition>
        </div>
    );
}
