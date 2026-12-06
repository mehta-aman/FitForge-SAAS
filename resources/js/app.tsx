/**
 * FitForge Inertia + React Application Entrypoint.
 *
 * Configures page titles, persistent layout shells per surface, global
 * Tooltip/Toast providers, and initial light/dark theme hydration.
 */
import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import { initLiquidGlassNav } from '@/lib/liquid-glass';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'FitForge';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            // Standalone surfaces supply their own full-bleed or role-specific layout shells
            case name === 'welcome':
            case name === 'kiosk':
            case name === 'kiosk-scan':
            case name === 'receipt':
            case name === 'gym/portal':
            case name === 'design-system':
            case name === 'auth/login':
            case name === 'auth/register':
            case name === 'auth/register-gym':
            case name === 'auth/register-gym-success':
            case name.startsWith('super-admin/'):
            case name === 'workspaces/member':
            case name === 'dashboard':
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
initLiquidGlassNav();
