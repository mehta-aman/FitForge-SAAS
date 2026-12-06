import React from 'react';
import { usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import OwnerWorkspace from '@/pages/workspaces/owner';
import ManagerWorkspace from '@/pages/workspaces/manager';
import TrainerWorkspace from '@/pages/workspaces/trainer';
import MemberWorkspace from '@/pages/workspaces/member';

/**
 * FitForge Unified Role Dispatcher & Legacy Monolith Shell.
 *
 * Safely retired in Phase 2 Step 2.5:
 * The 3,251-line legacy monolith is decomposed and delegates exclusively to
 * the dedicated role workspace orchestrators:
 * - Owner:   resources/js/pages/workspaces/owner.tsx
 * - Manager: resources/js/pages/workspaces/manager.tsx
 * - Trainer: resources/js/pages/workspaces/trainer.tsx
 * - Member:  resources/js/pages/workspaces/member.tsx
 *
 * Backward-compatibility: Preserves existing tests and legacy entry points
 * hitting GET /dashboard and expecting Inertia component('dashboard').
 */
export default function Dashboard() {
    const { auth } = usePage().props as any;
    const role = auth?.user?.role;

    // Member has dedicated standalone consumer AthleteLayout (zero outer staff sidebar/topbar)
    if (role === 'member') {
        return <MemberWorkspace />;
    }

    if (role === 'trainer') {
        return (
            <AppLayout>
                <TrainerWorkspace />
            </AppLayout>
        );
    }

    if (
        role === 'manager' ||
        role === 'gym_manager' ||
        role === 'staff' ||
        role === 'floor_staff'
    ) {
        return (
            <AppLayout>
                <ManagerWorkspace />
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <OwnerWorkspace />
        </AppLayout>
    );
}
