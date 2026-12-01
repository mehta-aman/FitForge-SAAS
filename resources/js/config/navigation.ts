import React from 'react';
import {
    LayoutDashboard,
    Users,
    CreditCard,
    Dumbbell,
    QrCode,
    Shield,
    Sparkles,
    DollarSign,
    Layers,
    Settings,
    MonitorPlay,
    Calendar,
    Activity,
    Building2,
    Briefcase,
    Receipt,
    UserCheck,
    BarChart3,
    UserCircle,
    LifeBuoy,
} from 'lucide-react';

export interface NavSectionItem {
    id: string;
    title: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeVariant?: 'default' | 'gold' | 'cyan' | 'live' | 'red';
    isExternal?: boolean;
}

export interface NavSection {
    label: string;
    items: NavSectionItem[];
}

export interface MobileBottomNavItem {
    id: string;
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    isMore?: boolean;
}

/**
 * Clean, simplified navigation configuration for all five FitForge roles.
 * Streamlined to be intuitive, jargon-free, and easy for any user to navigate.
 */
export function getRoleNavigationSections(role: string): NavSection[] {
    switch (role) {
        case 'super_admin':
            return [
                {
                    label: 'Platform Overview',
                    items: [
                        { id: 'dashboard', title: 'Dashboard', href: '/super-admin/dashboard', icon: LayoutDashboard },
                        { id: 'analytics', title: 'Analytics', href: '/super-admin/analytics', icon: BarChart3 },
                    ],
                },
                {
                    label: 'Gyms & Tenants',
                    items: [
                        { id: 'gyms', title: 'All Gyms & Studios', href: '/super-admin/gyms', icon: Building2 },
                        { id: 'pending', title: 'Pending Approvals', href: '/super-admin/gyms/pending', icon: Building2, badge: 'TRIAGE', badgeVariant: 'red' },
                        { id: 'owners', title: 'Gym Owners', href: '/super-admin/owners', icon: Users },
                    ],
                },
                {
                    label: 'SaaS & Billing',
                    items: [
                        { id: 'plans', title: 'SaaS Plans', href: '/super-admin/saas/plans', icon: Sparkles },
                        { id: 'subscriptions', title: 'Subscriptions', href: '/super-admin/saas/subscriptions', icon: Layers },
                        { id: 'payments', title: 'All Payments', href: '/super-admin/finance/payments', icon: Receipt },
                    ],
                },
                {
                    label: 'Platform & Security',
                    items: [
                        { id: 'exercises', title: 'Master Exercises', href: '/super-admin/platform/exercises', icon: Dumbbell },
                        { id: 'tickets', title: 'Support Tickets', href: '/super-admin/customer/tickets', icon: LifeBuoy },
                        { id: 'audit_logs', title: 'Audit Logs', href: '/super-admin/security/audit-logs', icon: Shield },
                        { id: 'settings', title: 'System Settings', href: '/super-admin/security/settings', icon: Settings },
                    ],
                },
            ];

        case 'manager':
            return [
                {
                    label: 'Front Desk',
                    items: [
                        { id: 'overview', title: 'Dashboard', href: '/workspace/manager?tab=overview', icon: LayoutDashboard },
                        { id: 'members', title: 'Members', href: '/workspace/manager?tab=members', icon: Users },
                        { id: 'attendance', title: 'Attendance', href: '/workspace/manager?tab=attendance', icon: QrCode },
                        { id: 'kiosk', title: 'Reception Kiosk', href: '/kiosk', icon: MonitorPlay, badge: 'LIVE', badgeVariant: 'live' },
                    ],
                },
                {
                    label: 'Operations',
                    items: [
                        { id: 'staff', title: 'Staff Directory', href: '/workspace/manager?tab=staff', icon: Briefcase },
                        { id: 'exercises', title: 'Exercise Library', href: '/workspace/manager?tab=exercises', icon: Dumbbell },
                        { id: 'memberships', title: 'Membership Plans', href: '/workspace/manager?tab=memberships', icon: Layers },
                        { id: 'finance', title: 'Refund Requests', href: '/workspace/manager?tab=finance', icon: Shield },
                        { id: 'lostfound', title: 'Lost & Found', href: '/workspace/manager?tab=lostfound', icon: Sparkles },
                        { id: 'settings', title: 'Desk Settings', href: '/workspace/manager?tab=settings', icon: Settings },
                    ],
                },
            ];

        case 'trainer':
            return [
                {
                    label: 'Coaching',
                    items: [
                        { id: 'overview', title: 'Dashboard', href: '/workspace/trainer?tab=overview', icon: LayoutDashboard },
                        { id: 'members', title: 'My Athletes', href: '/workspace/trainer?tab=members', icon: Users },
                        { id: 'exercises', title: 'Exercise Library', href: '/workspace/trainer?tab=exercises', icon: Dumbbell },
                        { id: 'fitness', title: 'Workouts & Splits', href: '/workspace/trainer?tab=fitness', icon: Activity },
                    ],
                },
                {
                    label: 'Quick Access',
                    items: [
                        { id: 'kiosk', title: 'Check-In Kiosk', href: '/kiosk', icon: QrCode },
                    ],
                },
            ];

        case 'member':
            return [
                {
                    label: 'My Fitness',
                    items: [
                        { id: 'overview', title: 'Today & Pass', href: '/workspace/member?tab=overview', icon: Calendar },
                        { id: 'exercises', title: 'Exercise Library', href: '/workspace/member?tab=exercises', icon: Dumbbell },
                        { id: 'fitness', title: 'My Workouts', href: '/workspace/member?tab=fitness', icon: Activity },
                        { id: 'biometrics', title: 'Body Progress', href: '/workspace/member?tab=biometrics', icon: Layers },
                        { id: 'finance', title: 'My Invoices', href: '/workspace/member?tab=finance', icon: CreditCard },
                        { id: 'lostfound', title: 'Lost & Found', href: '/workspace/member?tab=lostfound', icon: Sparkles },
                    ],
                },
                {
                    label: 'Account',
                    items: [
                        { id: 'profile', title: 'My Profile', href: '/workspace/member?tab=profile', icon: UserCircle },
                    ],
                },
            ];

        case 'owner':
        default:
            return [
                {
                    label: 'Main',
                    items: [
                        { id: 'overview', title: 'Dashboard', href: '/workspace/owner?tab=overview', icon: LayoutDashboard },
                        { id: 'members', title: 'Members', href: '/workspace/owner?tab=members', icon: Users },
                        { id: 'memberships', title: 'Plans & Pricing', href: '/workspace/owner?tab=memberships', icon: Layers },
                        { id: 'finance', title: 'Payments & Dues', href: '/workspace/owner?tab=finance', icon: DollarSign },
                        { id: 'attendance', title: 'Attendance', href: '/workspace/owner?tab=attendance', icon: QrCode },
                    ],
                },
                {
                    label: 'Management',
                    items: [
                        { id: 'staff', title: 'Staff & Trainers', href: '/workspace/owner?tab=staff', icon: Briefcase },
                        { id: 'exercises', title: 'Exercise Library', href: '/workspace/owner?tab=exercises', icon: Dumbbell },
                        { id: 'fitness', title: 'Workouts & Splits', href: '/workspace/owner?tab=fitness', icon: Activity },
                        { id: 'kiosk', title: 'Reception Kiosk', href: '/kiosk', icon: MonitorPlay, badge: 'LIVE', badgeVariant: 'live' },
                        { id: 'lostfound', title: 'Lost & Found', href: '/workspace/owner?tab=lostfound', icon: Sparkles },
                        { id: 'settings', title: 'Facility Settings', href: '/workspace/owner?tab=settings', icon: Settings },
                    ],
                },
            ];
    }
}

/**
 * Mobile Bottom Navigation top destinations per role.
 * Renders 4 primary triggers + 1 "More" menu button.
 */
export function getMobileBottomNavItems(role: string): MobileBottomNavItem[] {
    switch (role) {
        case 'super_admin':
            return [
                { id: 'dashboard', label: 'Dashboard', href: '/super-admin/dashboard', icon: LayoutDashboard },
                { id: 'gyms', label: 'Gyms', href: '/super-admin/gyms', icon: Building2 },
                { id: 'saas', label: 'SaaS', href: '/super-admin/saas/plans', icon: Sparkles },
                { id: 'settings', label: 'Settings', href: '/super-admin/security/settings', icon: Settings },
            ];

        case 'manager':
            return [
                { id: 'overview', label: 'Dashboard', href: '/workspace/manager?tab=overview', icon: LayoutDashboard },
                { id: 'members', label: 'Members', href: '/workspace/manager?tab=members', icon: Users },
                { id: 'attendance', label: 'Attendance', href: '/workspace/manager?tab=attendance', icon: QrCode },
                { id: 'finance', label: 'Refunds', href: '/workspace/manager?tab=finance', icon: Shield },
            ];

        case 'trainer':
            return [
                { id: 'overview', label: 'Dashboard', href: '/workspace/trainer?tab=overview', icon: LayoutDashboard },
                { id: 'members', label: 'Athletes', href: '/workspace/trainer?tab=members', icon: Users },
                { id: 'fitness', label: 'Workouts', href: '/workspace/trainer?tab=fitness', icon: Dumbbell },
                { id: 'kiosk', label: 'Kiosk', href: '/kiosk', icon: QrCode },
            ];

        case 'member':
            return [
                { id: 'overview', label: 'Today', href: '/workspace/member?tab=overview', icon: Calendar },
                { id: 'fitness', label: 'Workouts', href: '/workspace/member?tab=fitness', icon: Dumbbell },
                { id: 'biometrics', label: 'Progress', href: '/workspace/member?tab=biometrics', icon: Activity },
                { id: 'finance', label: 'Receipts', href: '/workspace/member?tab=finance', icon: CreditCard },
            ];

        case 'owner':
        default:
            return [
                { id: 'overview', label: 'Dashboard', href: '/workspace/owner?tab=overview', icon: LayoutDashboard },
                { id: 'members', label: 'Members', href: '/workspace/owner?tab=members', icon: Users },
                { id: 'finance', label: 'Payments', href: '/workspace/owner?tab=finance', icon: DollarSign },
                { id: 'settings', label: 'Settings', href: '/workspace/owner?tab=settings', icon: Settings },
            ];
    }
}
