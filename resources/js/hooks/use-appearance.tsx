import type React from 'react';
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

export type ResolvedAppearance = 'light' | 'dark';
export type Appearance = ResolvedAppearance | 'system';

export type ThemeTransitionOrigin =
    | MouseEvent
    | React.MouseEvent<HTMLElement>
    | { clientX: number; clientY: number };

export type UseAppearanceReturn = {
    readonly appearance: Appearance;
    readonly resolvedAppearance: ResolvedAppearance;
    readonly updateAppearance: (
        mode: Appearance,
        origin?: ThemeTransitionOrigin,
    ) => void;
};

type ViewTransitionDocument = Document & {
    startViewTransition?: (updateCallback: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
    };
};

const listeners = new Set<() => void>();
let currentAppearance: Appearance = 'system';

const prefersDark = (): boolean => {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const setCookie = (name: string, value: string, days = 365): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const maxAge = days * 24 * 60 * 60;
    document.cookie = `${name}=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

const getStoredAppearance = (): Appearance => {
    if (typeof window === 'undefined') {
        return 'system';
    }

    return (localStorage.getItem('appearance') as Appearance) || 'system';
};

const isDarkMode = (appearance: Appearance): boolean => {
    return appearance === 'dark' || (appearance === 'system' && prefersDark());
};

const applyTheme = (appearance: Appearance): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const isDark = isDarkMode(appearance);

    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
};

const subscribe = (callback: () => void) => {
    listeners.add(callback);

    return () => listeners.delete(callback);
};

const notify = (): void => listeners.forEach((listener) => listener());

const mediaQuery = (): MediaQueryList | null => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.matchMedia('(prefers-color-scheme: dark)');
};

const handleSystemThemeChange = (): void => applyTheme(currentAppearance);

const handleStorageChange = (event: StorageEvent): void => {
    if (event.key === 'appearance' && event.newValue) {
        currentAppearance = event.newValue as Appearance;
        applyTheme(currentAppearance);
        notify();
    }
};

function resolveBubbleCenter(origin?: ThemeTransitionOrigin): {
    x: number;
    y: number;
} {
    if (typeof window === 'undefined') {
        return { x: 0, y: 0 };
    }

    if (
        origin &&
        'currentTarget' in origin &&
        origin.currentTarget instanceof HTMLElement
    ) {
        const rect = origin.currentTarget.getBoundingClientRect();
        if (rect.width > 0 || rect.height > 0) {
            return {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
            };
        }
    }

    if (
        origin &&
        typeof origin.clientX === 'number' &&
        typeof origin.clientY === 'number' &&
        (origin.clientX !== 0 || origin.clientY !== 0)
    ) {
        return { x: origin.clientX, y: origin.clientY };
    }

    return {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
    };
}

export function initializeTheme(): void {
    if (typeof window === 'undefined') {
        return;
    }

    if (!localStorage.getItem('appearance')) {
        localStorage.setItem('appearance', 'system');
        setCookie('appearance', 'system');
    }

    currentAppearance = getStoredAppearance();
    applyTheme(currentAppearance);

    // Set up system theme change listener
    mediaQuery()?.addEventListener('change', handleSystemThemeChange);

    // Set up cross-tab synchronization listener
    window.addEventListener('storage', handleStorageChange);
}

export function useAppearance(): UseAppearanceReturn {
    const appearance: Appearance = useSyncExternalStore(
        subscribe,
        () => currentAppearance,
        () => 'system',
    );

    const resolvedAppearance: ResolvedAppearance = isDarkMode(appearance)
        ? 'dark'
        : 'light';

    const updateAppearance = (
        mode: Appearance,
        origin?: ThemeTransitionOrigin,
    ): void => {
        const wasDark = isDarkMode(currentAppearance);
        const nextIsDark = isDarkMode(mode);

        const commit = () => {
            currentAppearance = mode;
            localStorage.setItem('appearance', mode);
            setCookie('appearance', mode);
            applyTheme(mode);
            notify();
        };

        if (typeof document === 'undefined' || typeof window === 'undefined') {
            commit();
            return;
        }

        const doc = document as ViewTransitionDocument;
        const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;

        // Only animate circular bubble when visual theme actually flips and API is supported
        if (
            !doc.startViewTransition ||
            reducedMotion ||
            wasDark === nextIsDark
        ) {
            commit();
            return;
        }

        const rawCenter = resolveBubbleCenter(origin);
        const x = Math.round(rawCenter.x);
        const y = Math.round(rawCenter.y);
        const endRadius = Math.ceil(
            Math.hypot(
                Math.max(x, window.innerWidth - x),
                Math.max(y, window.innerHeight - y),
            ),
        );

        const isReversingToLight = wasDark && !nextIsDark;

        // Inject unprefixed z-order rules so forward (expand) and reverse (contract) work in every browser
        let styleEl = document.getElementById(
            'fitforge-theme-vt-layer',
        ) as HTMLStyleElement | null;
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'fitforge-theme-vt-layer';
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = isReversingToLight
            ? '::view-transition-old(root){z-index:2147483647;}::view-transition-new(root){z-index:1;}'
            : '::view-transition-old(root){z-index:1;}::view-transition-new(root){z-index:2147483647;}';

        // Pause page CSS transitions/animations before snapshot so GPU composites pure bitmap layers cleanly
        document.documentElement.classList.add('theme-transitioning');

        const transition = doc.startViewTransition(() => {
            flushSync(() => {
                commit();
            });
        });

        transition.ready
            .then(() => {
                const startCircle = `circle(0px at ${x}px ${y}px)`;
                const fullCircle = `circle(${endRadius}px at ${x}px ${y}px)`;

                document.documentElement.animate(
                    {
                        clipPath: isReversingToLight
                            ? [fullCircle, startCircle]
                            : [startCircle, fullCircle],
                    },
                    {
                        duration: 850,
                        easing: 'cubic-bezier(0.37, 0, 0.63, 1)',
                        fill: 'both',
                        pseudoElement: isReversingToLight
                            ? '::view-transition-old(root)'
                            : '::view-transition-new(root)',
                    },
                );
            })
            .catch(() => {
                // View transition aborted (e.g. rapid double click) - theme state already committed
            });

        void transition.finished
            .catch(() => undefined)
            .finally(() => {
                document.documentElement.classList.remove(
                    'theme-transitioning',
                );
                if (styleEl && styleEl.textContent !== '') {
                    styleEl.textContent = '';
                }
            });
    };

    return { appearance, resolvedAppearance, updateAppearance } as const;
}
