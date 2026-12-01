import React from 'react';
import { Link } from '@inertiajs/react';
import { useAppearance } from '@/hooks/use-appearance';
import {
    BRAND_ASSETS,
    BRAND_SLOGAN,
    LOGO_SIZE_MAP,
    LogoVariant,
    LogoTheme,
    LogoSize,
} from '@/config/brand';
import { cn } from '@/lib/utils';

export interface BrandLogoProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    variant?: LogoVariant;
    theme?: LogoTheme;
    size?: LogoSize;
    className?: string;
    priority?: boolean;
    showSlogan?: boolean;
    href?: string;
    fallbackRaster?: boolean;
    asLink?: boolean;
}

export function BrandLogo({
    variant = 'primary',
    theme = 'auto',
    size = 'md',
    className,
    priority = false,
    showSlogan = false,
    href,
    fallbackRaster = false,
    asLink = false,
    alt,
    ...props
}: BrandLogoProps) {
    const { resolvedAppearance } = useAppearance();

    // Determine color scheme
    const isDark =
        theme === 'dark'
            ? true
            : theme === 'light'
            ? false
            : resolvedAppearance === 'dark';

    const assetDef = BRAND_ASSETS[variant] || BRAND_ASSETS.primary;
    const sizeConfig = LOGO_SIZE_MAP[size] || LOGO_SIZE_MAP.md;

    const sourceUrl = fallbackRaster
        ? assetDef.pngDark
        : isDark
        ? assetDef.dark
        : assetDef.light;

    const altText = alt || assetDef.alt;

    const imageElement = (
        <img
            src={sourceUrl}
            alt={altText}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            style={{ aspectRatio: assetDef.aspectRatio }}
            className={cn(
                'w-auto object-contain shrink-0 transition-opacity duration-150',
                sizeConfig.heightClass,
                className
            )}
            {...props}
        />
    );

    if (showSlogan) {
        const contentWithSlogan = (
            <div className="inline-flex flex-col items-center">
                {imageElement}
                <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-muted-foreground mt-1 select-none font-mono">
                    {BRAND_SLOGAN}
                </span>
            </div>
        );

        if (asLink || href) {
            return (
                <Link
                    href={href || '/'}
                    className="inline-flex flex-col items-center group transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                    {contentWithSlogan}
                </Link>
            );
        }

        return contentWithSlogan;
    }

    if (asLink || href) {
        return (
            <Link
                href={href || '/'}
                className="inline-flex items-center group transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
                {imageElement}
            </Link>
        );
    }

    return imageElement;
}

export default BrandLogo;
