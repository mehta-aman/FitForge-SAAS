import { LoginGreetingModal } from '@/components/onboarding/login-greeting-modal';
import { MissingBirthdateBanner } from '@/components/onboarding/missing-birthdate-banner';
import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import type { BreadcrumbItem } from '@/types';

export default function AppLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    return (
        <AppLayoutTemplate breadcrumbs={breadcrumbs}>
            <LoginGreetingModal />
            <MissingBirthdateBanner />
            {children}
        </AppLayoutTemplate>
    );
}
