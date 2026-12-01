import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AthleteNavigationItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    id: string;
    label: string;
    icon: LucideIcon;
    isActive: boolean;
    mode?: 'desktop-expanded' | 'desktop-compact' | 'tablet' | 'mobile' | 'mobile-top';
    badge?: number | string;
    onClick: () => void;
}

export const AthleteNavigationItem = React.forwardRef<HTMLButtonElement, AthleteNavigationItemProps>(
    (
        {
            id,
            label,
            icon: Icon,
            isActive,
            mode = 'desktop-expanded',
            badge,
            onClick,
            className,
            ...props
        },
        ref
    ) => {
        // Mobile floating top navigation item
        if (mode === 'mobile-top') {
            return (
                <button
                    ref={ref}
                    type="button"
                    onClick={onClick}
                    aria-label={label}
                    title={label}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                        'flex items-center justify-center gap-1.5 h-9 sm:h-10 px-2 sm:px-3 rounded-full min-h-[40px] select-none relative',
                        'transition-all duration-150 outline-none active:scale-95 text-xs font-semibold shrink-0',
                        isActive
                            ? 'bg-brand-red text-white shadow-[0_2px_10px_rgba(240,24,36,0.35)]'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/40',
                        className
                    )}
                    {...props}
                >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline leading-none">{label}</span>
                    {badge && (
                        <span
                            className={cn(
                                'flex h-3.5 min-w-3.5 px-1 items-center justify-center rounded-full text-[9px] font-bold',
                                isActive ? 'bg-white text-brand-red' : 'bg-brand-red text-white'
                            )}
                        >
                            {badge}
                        </span>
                    )}
                </button>
            );
        }

        // Mobile bottom floating capsule navigation item
        if (mode === 'mobile') {
            return (
                <button
                    ref={ref}
                    type="button"
                    onClick={onClick}
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                        'flex flex-col items-center justify-center flex-1 h-full min-h-[44px] py-1.5 px-2 select-none relative',
                        'transition-all duration-200 outline-none active:scale-95 group',
                        isActive ? 'text-brand-red font-bold' : 'text-muted-foreground hover:text-foreground',
                        className
                    )}
                    {...props}
                >
                    <div className="relative">
                        <Icon
                            className={cn(
                                'h-5 w-5 transition-transform duration-200',
                                isActive ? 'scale-110 text-brand-red' : 'group-hover:scale-105'
                            )}
                        />
                        {badge && (
                            <span className="absolute -top-1 -right-2 flex h-3.5 min-w-3.5 px-0.5 items-center justify-center rounded-full bg-brand-red text-[9px] font-bold text-white">
                                {badge}
                            </span>
                        )}
                    </div>
                    <span
                        className={cn(
                            'text-[10px] mt-1 tracking-tight leading-none transition-all duration-200',
                            isActive ? 'font-bold text-brand-red' : 'font-medium'
                        )}
                    >
                        {label}
                    </span>

                    {/* Active Bottom Glow Pill */}
                    {isActive && (
                        <div
                            aria-hidden="true"
                            className="absolute -bottom-1 w-6 h-1 rounded-full bg-brand-red shadow-[0_0_8px_rgba(240,24,36,0.6)] animate-in fade-in zoom-in-75 duration-200"
                        />
                    )}
                </button>
            );
        }

        // Tablet horizontal floating dock item
        if (mode === 'tablet') {
            return (
                <button
                    ref={ref}
                    type="button"
                    onClick={onClick}
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                        'flex items-center gap-2 h-11 px-3.5 rounded-full min-h-[44px] select-none relative',
                        'transition-all duration-200 outline-none active:scale-95 group font-medium text-xs',
                        isActive
                            ? 'bg-brand-red text-white font-bold shadow-[0_2px_12px_rgba(240,24,36,0.3)]'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/40',
                        className
                    )}
                    {...props}
                >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                    {badge && (
                        <span
                            className={cn(
                                'flex h-4 min-w-4 px-1 items-center justify-center rounded-full text-[10px] font-bold',
                                isActive ? 'bg-white text-brand-red' : 'bg-brand-red text-white'
                            )}
                        >
                            {badge}
                        </span>
                    )}
                </button>
            );
        }

        // Desktop vertical compact mode (icon only with tooltip)
        if (mode === 'desktop-compact') {
            return (
                <button
                    ref={ref}
                    type="button"
                    onClick={onClick}
                    title={label}
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                        'flex items-center justify-center h-12 w-12 rounded-[16px] select-none relative',
                        'transition-all duration-200 outline-none active:scale-95 group',
                        isActive
                            ? 'bg-brand-red text-white font-bold shadow-[0_2px_14px_rgba(240,24,36,0.35)]'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/50',
                        className
                    )}
                    {...props}
                >
                    <Icon className="h-5 w-5" />
                    {badge && (
                        <span
                            className={cn(
                                'absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full text-[10px] font-bold',
                                isActive ? 'bg-white text-brand-red' : 'bg-brand-red text-white'
                            )}
                        >
                            {badge}
                        </span>
                    )}
                </button>
            );
        }

        // Desktop vertical expanded mode (icon + label + active indicator bar)
        return (
            <button
                ref={ref}
                type="button"
                onClick={onClick}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                    'w-full flex items-center justify-between h-12 px-4 rounded-[16px] select-none relative group',
                    'transition-all duration-200 outline-none active:scale-[0.98] text-xs font-semibold',
                    isActive
                        ? 'bg-brand-red text-white shadow-[0_2px_14px_rgba(240,24,36,0.35)]'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50',
                    className
                )}
                {...props}
            >
                <div className="flex items-center gap-3">
                    <Icon
                        className={cn(
                            'h-4.5 w-4.5 transition-transform duration-200',
                            isActive ? 'scale-110' : 'group-hover:scale-105'
                        )}
                    />
                    <span className="tracking-tight">{label}</span>
                </div>

                {badge && (
                    <span
                        className={cn(
                            'flex h-4 min-w-4 px-1.5 items-center justify-center rounded-full text-[10px] font-bold',
                            isActive ? 'bg-white text-brand-red' : 'bg-brand-red text-white'
                        )}
                    >
                        {badge}
                    </span>
                )}
            </button>
        );
    }
);

AthleteNavigationItem.displayName = 'AthleteNavigationItem';
