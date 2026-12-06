import React, { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/brand-logo';
import { cn } from '@/lib/utils';

export interface GymBrandIdentity {
    name?: string | null;
    logo_url?: string | null;
    secondary_logo_url?: string | null;
    favicon_url?: string | null;
    brand_color?: string | null;
}

export interface GymLogoProps {
    gym?: GymBrandIdentity | null;
    variant?: 'primary' | 'secondary';
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
    imgClassName?: string;
    fallback?: React.ReactNode;
    rounded?: 'md' | 'lg' | 'xl' | '2xl' | 'full';
    framed?: boolean;
}

/**
 * Normalize local storage asset URLs (e.g. http://localhost:8000/storage/...) to root-relative paths (/storage/...)
 * so uploaded gym logos load reliably regardless of hostname (localhost, 127.0.0.1, or tenant subdomains).
 */
export function normalizeGymAssetUrl(url?: string | null): string | null {
    if (!url) return null;
    const trimmed = url.trim();
    if (!trimmed) return null;

    const match = trimmed.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/storage\/.+)$/i);
    if (match) {
        return match[1];
    }

    return trimmed;
}

const SIZE_CLASSES: Record<
    NonNullable<GymLogoProps['size']>,
    { img: string; box: string; fallbackHeight: string }
> = {
    xs: { img: 'h-6 w-auto max-w-[96px]', box: 'h-6 w-6', fallbackHeight: 'h-4 w-auto' },
    sm: { img: 'h-8 w-auto max-w-[128px]', box: 'h-8 w-8', fallbackHeight: 'h-6 w-auto' },
    md: { img: 'h-10 w-auto max-w-[160px]', box: 'h-10 w-10', fallbackHeight: 'h-8 w-auto' },
    lg: { img: 'h-14 w-auto max-w-[210px]', box: 'h-14 w-14', fallbackHeight: 'h-10 w-auto' },
    xl: { img: 'h-20 w-auto max-w-[280px]', box: 'h-20 w-20', fallbackHeight: 'h-14 w-auto' },
};

const ROUNDED_CLASSES: Record<NonNullable<GymLogoProps['rounded']>, string> = {
    md: 'rounded-lg',
    lg: 'rounded-xl',
    xl: 'rounded-2xl',
    '2xl': 'rounded-[18px]',
    full: 'rounded-full',
};

/**
 * Renders the gym's uploaded primary or secondary logo when available, with an automatic
 * graceful fallback to the FitForge platform symbol (or custom fallback element) on missing/broken assets.
 */
export function GymLogo({
    gym,
    variant = 'primary',
    size = 'md',
    className,
    imgClassName,
    fallback,
    rounded = 'xl',
    framed = false,
}: GymLogoProps) {
    const rawUrl =
        variant === 'secondary'
            ? gym?.secondary_logo_url || gym?.logo_url
            : gym?.logo_url || gym?.secondary_logo_url;

    const resolvedUrl = normalizeGymAssetUrl(rawUrl);
    const [failedUrl, setFailedUrl] = useState<string | null>(null);

    const isBroken = !resolvedUrl || failedUrl === resolvedUrl;
    const sizeSpec = SIZE_CLASSES[size];

    if (isBroken) {
        if (fallback) {
            return <>{fallback}</>;
        }
        return (
            <BrandLogo
                variant="symbol"
                size={size === 'xl' ? 'lg' : size}
                className={cn(sizeSpec.fallbackHeight, className)}
                priority
            />
        );
    }

    if (framed) {
        return (
            <div
                className={cn(
                    'inline-flex shrink-0 items-center justify-center overflow-hidden bg-white/95 dark:bg-slate-900/90 border border-border/70 shadow-sm p-0.5',
                    sizeSpec.box,
                    ROUNDED_CLASSES[rounded],
                    className
                )}
            >
                <img
                    src={resolvedUrl}
                    alt={gym?.name ? `${gym.name} Logo` : 'Gym Logo'}
                    loading="eager"
                    decoding="async"
                    onError={() => setFailedUrl(resolvedUrl)}
                    className={cn('h-full w-full object-contain', imgClassName)}
                />
            </div>
        );
    }

    return (
        <img
            src={resolvedUrl}
            alt={gym?.name ? `${gym.name} Logo` : 'Gym Logo'}
            loading="eager"
            decoding="async"
            onError={() => setFailedUrl(resolvedUrl)}
            className={cn(
                'shrink-0 object-contain select-none',
                sizeSpec.img,
                className,
                imgClassName
            )}
        />
    );
}

/**
 * Dynamically updates the browser tab's favicon when viewing a gym with an uploaded favicon_url.
 */
export function useGymFavicon(faviconUrl?: string | null): void {
    const normalized = normalizeGymAssetUrl(faviconUrl);

    useEffect(() => {
        if (!normalized || typeof document === 'undefined') return;

        let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
        const previousHref = link?.getAttribute('href') || null;

        if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
        }

        link.href = normalized;

        return () => {
            if (link && previousHref) {
                link.href = previousHref;
            }
        };
    }, [normalized]);
}
