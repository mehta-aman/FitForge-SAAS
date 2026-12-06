import React from 'react';
import { useAppearance, type Appearance } from '@/hooks/use-appearance';
import { Sun, Moon, Laptop } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ThemeToggleProps {
    variant?: 'pill' | 'dropdown' | 'compact';
    className?: string;
}

export function ThemeToggle({ variant = 'pill', className }: ThemeToggleProps) {
    const { appearance, resolvedAppearance, updateAppearance } = useAppearance();

    if (variant === 'compact') {
        const isDark = resolvedAppearance === 'dark';
        return (
            <button
                type="button"
                onClick={(e) =>
                    updateAppearance(isDark ? 'light' : 'dark', e)
                }
                aria-label={
                    isDark ? 'Switch to light mode' : 'Switch to dark mode'
                }
                className={cn(
                    'relative flex h-9 min-h-[36px] w-9 min-w-[36px] cursor-pointer items-center justify-center overflow-hidden rounded-[8px] border border-border bg-card text-foreground transition-transform duration-200 hover:bg-muted focus-visible:ring-2 focus-visible:ring-brand-red/50 focus-visible:outline-none active:scale-90',
                    className,
                )}
            >
                {isDark ? (
                    <Sun
                        className="h-4 w-4 text-brand-red transition-transform duration-300"
                        aria-hidden="true"
                    />
                ) : (
                    <Moon
                        className="h-4 w-4 text-foreground transition-transform duration-300"
                        aria-hidden="true"
                    />
                )}
            </button>
        );
    }

    const options: {
        value: Appearance;
        label: string;
        icon: React.ComponentType<{
            className?: string;
            'aria-hidden'?: boolean | 'true' | 'false';
        }>;
    }[] = [
        { value: 'light', label: 'Light', icon: Sun },
        { value: 'dark', label: 'Dark', icon: Moon },
        { value: 'system', label: 'System', icon: Laptop },
    ];

    return (
        <div
            className={cn(
                'inline-flex items-center gap-1 rounded-[8px] border border-border bg-muted/40 p-1',
                className,
            )}
        >
            {options.map(({ value, label, icon: Icon }) => {
                const isActive = appearance === value;
                return (
                    <button
                        key={value}
                        type="button"
                        onClick={(e) => updateAppearance(value, e)}
                        aria-label={`Set appearance to ${label}`}
                        aria-pressed={isActive}
                        className={cn(
                            'flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-all select-none active:scale-95',
                            isActive
                                ? 'bg-card font-semibold text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <Icon
                            className={cn(
                                'h-3.5 w-3.5 shrink-0',
                                isActive &&
                                    (value === 'dark' || value === 'light') &&
                                    'text-brand-red',
                            )}
                            aria-hidden="true"
                        />
                        <span className="hidden sm:inline">{label}</span>
                    </button>
                );
            })}
        </div>
    );
}
