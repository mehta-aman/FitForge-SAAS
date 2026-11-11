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
                aria-label="Toggle theme"
                className={cn(
                    'relative flex h-9 w-9 items-center justify-center rounded-[12px] border border-border/80 bg-background/60 backdrop-blur-md text-foreground transition-transform active:scale-95 hover:bg-muted/60',
                    className
                )}
            >
                {isDark ? (
                    <Sun className="h-4 w-4 text-amber-400 transition-all" />
                ) : (
                    <Moon className="h-4 w-4 text-sky-600 transition-all" />
                )}
            </button>
        );
    }

    const options: { value: Appearance; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
        { value: 'light', label: 'Light', icon: Sun },
        { value: 'dark', label: 'Dark', icon: Moon },
        { value: 'system', label: 'System', icon: Laptop },
    ];

    return (
        <div
            className={cn(
                'inline-flex items-center gap-1 rounded-[14px] border border-border/70 bg-muted/40 p-1 backdrop-blur-md',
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
                        className={cn(
                            'flex items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-xs font-medium transition-all select-none',
                            isActive
                                ? 'bg-background text-foreground shadow-sm font-semibold'
                                : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <Icon className={cn('h-3.5 w-3.5', isActive && value === 'dark' && 'text-amber-400', isActive && value === 'light' && 'text-amber-600')} />
                        <span className="hidden sm:inline">{label}</span>
                    </button>
                );
            })}
        </div>
    );
}
