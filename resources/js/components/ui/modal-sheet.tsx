import React from 'react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetFooter,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export interface ModalSheetProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    side?: 'top' | 'bottom' | 'left' | 'right';
    className?: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
}

export function ModalSheet({
    isOpen,
    onClose,
    title,
    description,
    side = 'right',
    className,
    children,
    footer,
}: ModalSheetProps) {
    return (
        <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <SheetContent
                side={side}
                className={cn(
                    'bg-card border-border flex flex-col shadow-xl',
                    side === 'right' && 'w-full sm:max-w-md md:max-w-lg',
                    side === 'left' && 'w-full sm:max-w-md md:max-w-lg',
                    side === 'bottom' && 'rounded-t-[14px] max-h-[90vh]',
                    className
                )}
            >
                <SheetHeader className="pb-4 border-b border-border">
                    <SheetTitle className="text-base font-semibold text-foreground">
                        {title}
                    </SheetTitle>
                    {description && (
                        <SheetDescription className="text-xs text-muted-foreground">
                            {description}
                        </SheetDescription>
                    )}
                </SheetHeader>

                <div className="flex-1 overflow-y-auto py-4 px-1">
                    {children}
                </div>

                {footer && (
                    <SheetFooter className="pt-4 border-t border-border">
                        {footer}
                    </SheetFooter>
                )}
            </SheetContent>
        </Sheet>
    );
}
