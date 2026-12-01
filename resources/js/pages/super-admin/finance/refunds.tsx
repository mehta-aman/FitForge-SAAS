import React from 'react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import {
    RotateCcw,
    CheckCircle2,
    Shield,
} from 'lucide-react';

export default function Refunds() {
    return (
        <SuperAdminLayout title="Refund Management">
            <SuperAdminPageHeader
                title="SaaS Subscription Refund Management"
                subtitle="Review, authorize, and audit software licensing refund requests from gym tenants."
                icon={RotateCcw}
            />

            <GlassCard className="p-12 text-center space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
                    <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-foreground">Zero Active Refund Disputes</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    There are currently no disputed SaaS payments or pending subscription refund requests.
                </p>
            </GlassCard>
        </SuperAdminLayout>
    );
}
