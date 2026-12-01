/**
 * FitForge SaaS — Centralized Brand Identity Configuration
 * Official Brand System: Colors, Typography, Logo Hierarchy & Asset Mappings
 */

export const BRAND_COLORS = {
    carbonBlack: '#080808',
    graphite: '#151515',
    racingRed: '#F01824',
    white: '#FFFFFF',
    steelGrey: '#777777',
} as const;

export const BRAND_SLOGAN = 'FITFORGE • TRAIN • TRACK • PROGRESS';

export type LogoVariant =
    | 'primary'      // Primary lockup: Horizontal F monogram + FitForge wordmark
    | 'symbol'       // Standalone Angular F monogram
    | 'stacked'      // Centered stacked lockup (F on top, FitForge below)
    | 'horizontal'   // Explicit horizontal lockup
    | 'fitness'      // Dumbbell-integrated FitForge logo
    | 'emblem'       // Hexagonal emblem badge
    | 'wordmark'     // Italic FitForge wordmark
    | 'promotional'  // Dynamic underlined promotional wordmark
    | 'app_icon_dark'
    | 'app_icon_red'
    | 'app_icon_light';

export type LogoTheme = 'dark' | 'light' | 'auto';

export type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'custom';

export interface LogoAssetDefinition {
    dark: string;
    light: string;
    pngDark: string;
    pngLight?: string;
    alt: string;
    aspectRatio: string;
    viewBox?: string;
}

export const BRAND_ASSETS: Record<LogoVariant, LogoAssetDefinition> = {
    primary: {
        dark: '/brand/fitforge/logos/00_primary_horizontal.svg',
        light: '/brand/fitforge/logos/00_primary_horizontal_light.svg',
        pngDark: '/brand/fitforge/logos/02_primary_lockup.png',
        alt: 'FitForge Gym Management SaaS',
        aspectRatio: '664 / 180',
        viewBox: '0 0 664 180',
    },
    horizontal: {
        dark: '/brand/fitforge/logos/00_primary_horizontal.svg',
        light: '/brand/fitforge/logos/00_primary_horizontal_light.svg',
        pngDark: '/brand/fitforge/logos/02_primary_lockup.png',
        alt: 'FitForge Gym Management SaaS',
        aspectRatio: '664 / 180',
        viewBox: '0 0 664 180',
    },
    symbol: {
        dark: '/brand/fitforge/logos/01_f_monogram_primary.svg',
        light: '/brand/fitforge/logos/01_f_monogram_primary_light.svg',
        pngDark: '/brand/fitforge/logos/01_f_monogram_primary.png',
        alt: 'FitForge Monogram',
        aspectRatio: '307 / 222',
        viewBox: '0 0 307 222',
    },
    stacked: {
        dark: '/brand/fitforge/logos/02_primary_lockup.svg',
        light: '/brand/fitforge/logos/02_primary_lockup_light.svg',
        pngDark: '/brand/fitforge/logos/02_primary_lockup.png',
        alt: 'FitForge Lockup',
        aspectRatio: '401 / 245',
        viewBox: '0 0 401 245',
    },
    fitness: {
        dark: '/brand/fitforge/logos/03_barbell_lockup_top.svg',
        light: '/brand/fitforge/logos/03_barbell_lockup_top_light.svg',
        pngDark: '/brand/fitforge/logos/03_barbell_lockup_top.png',
        alt: 'FitForge Athletic Edition',
        aspectRatio: '377 / 223',
        viewBox: '0 0 377 223',
    },
    emblem: {
        dark: '/brand/fitforge/logos/04_hexagon_emblem.svg',
        light: '/brand/fitforge/logos/04_hexagon_emblem_light.svg',
        pngDark: '/brand/fitforge/logos/04_hexagon_emblem.png',
        alt: 'FitForge Hexagonal Emblem',
        aspectRatio: '250 / 263',
        viewBox: '0 0 250 263',
    },
    wordmark: {
        dark: '/brand/fitforge/logos/12_wordmark_white.svg',
        light: '/brand/fitforge/logos/12_wordmark_white_light.svg',
        pngDark: '/brand/fitforge/logos/12_wordmark_white.png',
        alt: 'FitForge Wordmark',
        aspectRatio: '263 / 82',
        viewBox: '0 0 263 82',
    },
    promotional: {
        dark: '/brand/fitforge/logos/05_wordmark_underline.svg',
        light: '/brand/fitforge/logos/05_wordmark_underline_light.svg',
        pngDark: '/brand/fitforge/logos/05_wordmark_underline.png',
        alt: 'FitForge Promotional Mark',
        aspectRatio: '463 / 128',
        viewBox: '0 0 463 128',
    },
    app_icon_dark: {
        dark: '/brand/fitforge/app-icons/07_app_icon_dark.svg',
        light: '/brand/fitforge/app-icons/07_app_icon_dark.svg',
        pngDark: '/brand/fitforge/app-icons/07_app_icon_dark.png',
        alt: 'FitForge App Icon Dark',
        aspectRatio: '1 / 1',
        viewBox: '0 0 512 512',
    },
    app_icon_red: {
        dark: '/brand/fitforge/app-icons/08_app_icon_red.svg',
        light: '/brand/fitforge/app-icons/08_app_icon_red.svg',
        pngDark: '/brand/fitforge/app-icons/08_app_icon_red.png',
        alt: 'FitForge App Icon Red',
        aspectRatio: '1 / 1',
        viewBox: '0 0 512 512',
    },
    app_icon_light: {
        dark: '/brand/fitforge/app-icons/09_app_icon_light.svg',
        light: '/brand/fitforge/app-icons/09_app_icon_light.svg',
        pngDark: '/brand/fitforge/app-icons/09_app_icon_light.png',
        alt: 'FitForge App Icon Light',
        aspectRatio: '1 / 1',
        viewBox: '0 0 512 512',
    },
};

export const LOGO_SIZE_MAP: Record<LogoSize, { heightClass: string; maxHeight: number }> = {
    xs: { heightClass: 'h-4', maxHeight: 16 },
    sm: { heightClass: 'h-6', maxHeight: 24 },
    md: { heightClass: 'h-8 sm:h-9', maxHeight: 36 },
    lg: { heightClass: 'h-11 sm:h-12', maxHeight: 48 },
    xl: { heightClass: 'h-16 sm:h-20', maxHeight: 80 },
    custom: { heightClass: '', maxHeight: 0 },
};
