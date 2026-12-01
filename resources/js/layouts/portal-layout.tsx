import React from 'react';
import { Head } from '@inertiajs/react';
import { PageTransition } from '@/components/ui/animated';
import { cn } from '@/lib/utils';

export interface PortalLayoutProps {
    title?: string;
    role?: 'super_admin' | 'owner' | 'manager' | 'trainer' | 'member';
    gymName?: string;
    brandColor?: string;
    className?: string;
    children: React.ReactNode;
}

export function PortalLayout({
    title = 'FitForge',
    role,
    gymName,
    brandColor,
    className,
    children,
}: PortalLayoutProps) {
    const tenantStyle = brandColor
        ? ({
              '--tenant-primary': brandColor,
              '--tenant-primary-hover': brandColor,
          } as React.CSSProperties)
        : undefined;

    return (
        <div
            className={cn('w-full min-h-full px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] mx-auto tenant-scope', className)}
            style={tenantStyle}
            data-portal-role={role}
            data-gym-name={gymName}
        >
            <Head title={title} />
            <PageTransition>
                {children}
            </PageTransition>
        </div>
    );
}
