import React from 'react';
import { usePage } from '@inertiajs/react';
import { BrandLogo } from '@/components/brand-logo';

export default function AppLogo() {
    const page = usePage();
    const props = page.props as any;
    const name = props.name || 'FITFORGE';

    return (
        <div className="flex items-center gap-2.5">
            <BrandLogo variant="symbol" size="sm" className="h-7 w-auto" priority />
            <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="font-extrabold tracking-tight truncate text-foreground font-mono">
                    {name}
                </span>
                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    SaaS Platform
                </span>
            </div>
        </div>
    );
}
