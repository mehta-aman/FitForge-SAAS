import React from 'react';
import { useAppearance, Appearance } from '@/hooks/use-appearance';
import { Sun, Moon, Laptop } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ThemeToggleProps {
    variant?: 'pill' | 'dropdown' | 'compact';
    className?: string;
}

export function ThemeToggle({ variant = 'pill', className }: ThemeToggleProps) {
    const { appearance, updateAppearance } = useAppearance();

    if (variant === 'compact') {
        const isDark = appearance === 'dark';
        return (
            <button
                type="button"
                onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className={cn(
                    'relative flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-[8px] border border-border bg-card text-foreground transition-transform active:scale-95 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/50 cursor-pointer',
                    className
                )}
            >
                {isDark ? (
                    <Sun className="h-4 w-4 text-brand-red transition-all" aria-hidden="true" />
                ) : (
                    <Moon className="h-4 w-4 text-foreground transition-all" aria-hidden="true" />
                )}
            </button>
        );
    }

    const options: { value: Appearance; label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }> }[] = [
        { value: 'light', label: 'Light', icon: Sun },
        { value: 'dark', label: 'Dark', icon: Moon },
        { value: 'system', label: 'System', icon: Laptop },
    ];

    return (
        <div
            className={cn(
                'inline-flex items-center gap-1 rounded-[8px] border border-border bg-muted/40 p-1',
                className
            )}
        >
            {options.map(({ value, label, icon: Icon }) => {
                const isActive = appearance === value;
                return (
                    <button
                        key={value}
                        type="button"
                        onClick={() => updateAppearance(value)}
                        aria-label={`Set appearance to ${label}`}
                        aria-pressed={isActive}
                        className={cn(
                            'flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-all select-none cursor-pointer',
                            isActive
                                ? 'bg-card text-foreground shadow-xs font-semibold'
                                : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <Icon
                            className={cn(
                                'h-3.5 w-3.5 shrink-0',
                                isActive && value === 'dark' && 'text-brand-red',
                                isActive && value === 'light' && 'text-brand-red'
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
