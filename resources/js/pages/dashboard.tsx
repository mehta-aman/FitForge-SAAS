import React, { useState, useMemo, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { PortalLayout } from '@/layouts/portal-layout';
import { GlassCard } from '@/components/ui/glass-card';
import { KpiWidget } from '@/components/ui/kpi-widget';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge, StatusType } from '@/components/ui/status-badge';
import { DataTable } from '@/components/ui/data-table';
import { ModalSheet } from '@/components/ui/modal-sheet';
import {
    TrendingUp,
    Users,
    CreditCard,
    Dumbbell,
    QrCode,
    Shield,
    Sparkles,
    Plus,
    Search,
    Printer,
    Clock,
    Activity,
    CheckCircle2,
    XCircle,
    Eye,
    RefreshCw,
    Download,
    Check,
    Layers,
    DollarSign,
    Lock,
    Settings,
    AlertCircle,
    Building2,
    Flame,
    Calendar,
    Zap,
    CheckSquare,
    Globe,
    Sliders,
    UserCheck,
    Heart,
    FileText,
    ChevronRight,
} from 'lucide-react';

interface MemberRecord {
    id: number;
    code: string;
    name: string;
    email: string;
    phone: string;
    plan: string;
    status: StatusType;
    expiryDate: string;
    gender: string;
    height: string;
    weight: string;
    emergencyContact: {
        name: string;
        phone: string;
    };
    medicalNotes: string;
}

interface AttendanceLog {
    id: number;
    memberCode: string;
    name: string;
    time: string;
    method: 'qr_scan' | 'kiosk' | 'manual';
    passStatus: StatusType;
}

interface PaymentTransaction {
    id: number;
    receiptNo: string;
    memberName: string;
    memberCode: string;
    plan: string;
    amount: string;
    method: 'Cash' | 'Card' | 'UPI';
    date: string;
    status: StatusType;
}

interface RefundRequest {
    id: number;
    memberName: string;
    memberCode: string;
    plan: string;
    requestedAmount: string;
    requestedBy: string;
    reason: string;
    date: string;
    status: StatusType;
}

export default function Dashboard() {
    const { auth, liveDatabase } = usePage().props as any;
    const initialRole = (auth?.user?.role || 'owner') as 'owner' | 'manager' | 'trainer' | 'member' | 'super_admin';
    const [activeRole, setActiveRole] = useState<'owner' | 'manager' | 'trainer' | 'member' | 'super_admin'>(initialRole);

    // Active Navigation Tab
    const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'memberships' | 'attendance' | 'fitness' | 'finance' | 'settings'>('overview');

    // Modals & Sheets
    const [addMemberOpen, setAddMemberOpen] = useState(false);
    const [collectPaymentOpen, setCollectPaymentOpen] = useState(false);
    const [qrPosterOpen, setQrPosterOpen] = useState(false);
    const [refundActionOpen, setRefundActionOpen] = useState<RefundRequest | null>(null);
    const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null);

    // Member workout state
    const [completedSets, setCompletedSets] = useState<Record<number, boolean>>({
        0: true,
        1: true,
        2: false,
        3: false,
    });

    // Filter states
    const [memberSearch, setMemberSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [selectedMuscle, setSelectedMuscle] = useState<string>('all');

    // Synchronize activeRole when user logs in with different account
    useEffect(() => {
        if (auth?.user?.role) {
            setActiveRole(auth.user.role);
        }
    }, [auth?.user?.role]);

    // Listen to window hash for instant navigation
    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash.replace('#', '');
            if (['overview', 'members', 'memberships', 'attendance', 'fitness', 'finance', 'settings'].includes(hash)) {
                setActiveTab(hash as any);
            }
        };

        handleHashChange();
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    // Sample Data (Faithful to Codebase A gymdb and Codebase B fitforlife)
    const fallbackMembers: MemberRecord[] = [
        {
            id: 1,
            code: 'FF-84920',
            name: 'Atul Sharma',
            email: 'atul@gmail.com',
            phone: '+91 9811223344',
            plan: 'Elite Annual Pass',
            status: 'active',
            expiryDate: '2027-11-10',
            gender: 'Male',
            height: '178 cm',
            weight: '82.5 kg',
            emergencyContact: { name: 'Sunita Sharma', phone: '+91 9811229988' },
            medicalNotes: 'Mild lower back strain; avoid heavy conventional deadlifts.',
        },
        {
            id: 2,
            code: 'FF-84921',
            name: 'Pooja Verma',
            email: 'pooja@gmail.com',
            phone: '+91 9822334455',
            plan: 'Premium Quarterly',
            status: 'frozen',
            expiryDate: '2027-04-15',
            gender: 'Female',
            height: '165 cm',
            weight: '58.0 kg',
            emergencyContact: { name: 'Kavita Verma', phone: '+91 9822331122' },
            medicalNotes: 'Medical freeze active until 2026-12-01 (Ankle recovery).',
        },
        {
            id: 3,
            code: 'FF-84922',
            name: 'Rohan Malhotra',
            email: 'rohan@gmail.com',
            phone: '+91 9833445566',
            plan: 'Basic Monthly',
            status: 'scheduled',
            expiryDate: '2027-01-01',
            gender: 'Male',
            height: '182 cm',
            weight: '76.0 kg',
            emergencyContact: { name: 'Rajesh Malhotra', phone: '+91 9833449900' },
            medicalNotes: 'None reported.',
        },
        {
            id: 4,
            code: 'FF-84923',
            name: 'Deepak Joshi',
            email: 'df@gmail.com',
            phone: '+91 9844556677',
            plan: 'Starter Pass',
            status: 'expired',
            expiryDate: '2026-10-30',
            gender: 'Male',
            height: '172 cm',
            weight: '70.0 kg',
            emergencyContact: { name: 'Alok Joshi', phone: '+91 9844550011' },
            medicalNotes: 'Asthma inhaler in gym bag.',
        },
        {
            id: 5,
            code: 'FF-84924',
            name: 'Priya Patel',
            email: 'priya@fitforge.local',
            phone: '+91 9855667788',
            plan: 'Elite Annual Pass',
            status: 'active',
            expiryDate: '2027-09-14',
            gender: 'Female',
            height: '168 cm',
            weight: '62.0 kg',
            emergencyContact: { name: 'Vikram Patel', phone: '+91 9855662233' },
            medicalNotes: 'None.',
        },
    ];

    const membersData: MemberRecord[] = liveDatabase?.members?.length ? liveDatabase.members : fallbackMembers;

    const fallbackAttendanceStream: AttendanceLog[] = [
        { id: 1, memberCode: 'FF-84920', name: 'Atul Sharma', time: '10:42 AM', method: 'qr_scan', passStatus: 'active' },
        { id: 2, memberCode: 'FF-84924', name: 'Priya Patel', time: '10:35 AM', method: 'qr_scan', passStatus: 'active' },
        { id: 3, memberCode: 'FF-84922', name: 'Rohan Malhotra', time: '10:18 AM', method: 'kiosk', passStatus: 'scheduled' },
        { id: 4, memberCode: 'FF-84923', name: 'Deepak Joshi', time: '09:55 AM', method: 'manual', passStatus: 'expired' },
        { id: 5, memberCode: 'FF-84921', name: 'Pooja Verma', time: '08:30 AM', method: 'qr_scan', passStatus: 'frozen' },
    ];

    const attendanceStream: AttendanceLog[] = liveDatabase?.attendanceLogs?.length ? liveDatabase.attendanceLogs : fallbackAttendanceStream;

    const fallbackPaymentLedger: PaymentTransaction[] = [
        { id: 101, receiptNo: 'RCP-2026-089', memberName: 'Atul Sharma', memberCode: 'FF-84920', plan: 'Elite Annual Pass', amount: '₹14,000', method: 'UPI', date: '2026-11-10', status: 'paid' },
        { id: 102, receiptNo: 'RCP-2026-088', memberName: 'Priya Patel', memberCode: 'FF-84924', plan: 'Elite Annual Pass', amount: '₹7,000', method: 'Card', date: '2026-11-09', status: 'partial' },
        { id: 103, receiptNo: 'RCP-2026-087', memberName: 'Rohan Malhotra', memberCode: 'FF-84922', plan: 'Basic Monthly', amount: '₹2,500', method: 'Cash', date: '2026-11-08', status: 'paid' },
        { id: 104, receiptNo: 'RCP-2026-086', memberName: 'Karan Singh', memberCode: 'FF-84918', plan: 'VIP 6-Month Pass', amount: '₹8,500', method: 'UPI', date: '2026-11-06', status: 'paid' },
    ];

    const paymentLedger: PaymentTransaction[] = liveDatabase?.payments?.length ? liveDatabase.payments : fallbackPaymentLedger;

    const fallbackRefundQueue: RefundRequest[] = [
        {
            id: 201,
            memberName: 'Deepak Joshi',
            memberCode: 'FF-84923',
            plan: 'Starter Pass',
            requestedAmount: '₹1,500',
            requestedBy: 'Pooja Sharma (Manager)',
            reason: 'Medical relocation out of city within 7-day guarantee period.',
            date: '2026-11-11',
            status: 'pending',
        },
        {
            id: 202,
            memberName: 'Aman Verma',
            memberCode: 'FF-84880',
            plan: 'Premium Quarterly',
            requestedAmount: '₹3,000',
            requestedBy: 'Pooja Sharma (Manager)',
            reason: 'Double billing transaction glitch on UPI provider gateway.',
            date: '2026-11-09',
            status: 'approved',
        },
    ];

    const refundQueue: RefundRequest[] = liveDatabase?.refundRequests?.length ? liveDatabase.refundRequests : fallbackRefundQueue;

    const exerciseCatalog = [
        { id: 1, name: 'Barbell Incline Bench Press', muscle: 'Chest', equipment: 'Barbell', difficulty: 'Intermediate' },
        { id: 2, name: 'Dumbbell Romanian Deadlift', muscle: 'Legs', equipment: 'Dumbbells', difficulty: 'Intermediate' },
        { id: 3, name: 'Weighted Pull-Ups', muscle: 'Back', equipment: 'Bodyweight', difficulty: 'Advanced' },
        { id: 4, name: 'Overhead Barbell Military Press', muscle: 'Shoulders', equipment: 'Barbell', difficulty: 'Advanced' },
        { id: 5, name: 'Incline Dumbbell Bicep Curl', muscle: 'Arms', equipment: 'Dumbbells', difficulty: 'Beginner' },
        { id: 6, name: 'Hanging Leg Raises', muscle: 'Core', equipment: 'Bodyweight', difficulty: 'Intermediate' },
    ];

    const filteredMembers = useMemo(() => {
        return membersData.filter((member) => {
            const matchesSearch =
                member.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
                member.email.toLowerCase().includes(memberSearch.toLowerCase()) ||
                member.code.toLowerCase().includes(memberSearch.toLowerCase()) ||
                member.phone.includes(memberSearch);

            const matchesStatus = statusFilter === 'all' || member.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [memberSearch, statusFilter]);

    const filteredExercises = useMemo(() => {
        if (selectedMuscle === 'all') return exerciseCatalog;
        return exerciseCatalog.filter((e) => e.muscle.toLowerCase() === selectedMuscle.toLowerCase());
    }, [selectedMuscle]);

    const tenantGyms = [
        { id: 1, name: 'FitForge Elite Gym', slug: 'elite', plan: 'Enterprise Pro', members: 342, status: 'active' as StatusType, mrr: '₹14,999', city: 'Mumbai' },
        { id: 2, name: 'CrossFit Nexus', slug: 'nexus', plan: 'Pro Club', members: 215, status: 'active' as StatusType, mrr: '₹9,999', city: 'Bengaluru' },
        { id: 3, name: 'Pulse Fitness Arena', slug: 'pulse', plan: 'Starter Growth', members: 89, status: 'active' as StatusType, mrr: '₹4,999', city: 'Delhi' },
        { id: 4, name: 'Iron Haven Gym', slug: 'ironhaven', plan: 'Enterprise Pro', members: 140, status: 'suspended' as StatusType, mrr: '₹14,999', city: 'Pune' },
    ];

    const trainerClients = [
        { id: 1, name: 'Sarah Connor', code: 'FF-77291', plan: 'Elite VIP', goal: 'Hypertrophy & Strength', routine: 'Push-Pull-Legs Split', adherence: '94%', lastWorkout: 'Today, 08:30 AM', avatar: 'SC' },
        { id: 2, name: 'Atul Sharma', code: 'FF-84920', plan: 'Elite Annual', goal: 'Powerlifting / Rehab', routine: 'Upper / Lower (Low Spine Load)', adherence: '88%', lastWorkout: 'Yesterday', avatar: 'AS' },
        { id: 3, name: 'Alex Rivera', code: 'FF-88192', plan: 'Monthly Pass', goal: 'Athletic Conditioning', routine: 'Full Body HIIT & Cardio', adherence: '78%', lastWorkout: '2 days ago', avatar: 'AR' },
    ];

    const memberTodayWorkout = {
        splitName: 'Day 3: Push Hypertrophy',
        focus: 'Chest, Front Delts & Triceps',
        duration: '60 Mins',
        exercises: [
            { id: 0, name: 'Barbell Flat Bench Press', sets: '4 sets x 8 reps', weight: '85 kg', targetReps: '8 reps' },
            { id: 1, name: 'Incline Dumbbell Press', sets: '3 sets x 10 reps', weight: '28 kg', targetReps: '10 reps' },
            { id: 2, name: 'Cable Lateral Raise', sets: '4 sets x 12 reps', weight: '12 kg', targetReps: '12 reps' },
            { id: 3, name: 'Triceps Overhead Extension', sets: '3 sets x 12 reps', weight: '25 kg', targetReps: '12 reps' },
        ],
    };

    const memberInvoices = [
        { id: 1, invoiceNo: 'INV-2026-0819', desc: 'Elite Annual VIP Membership (12 Months)', amount: '₹18,000', method: 'Card (Visa •••• 4242)', date: '2026-10-15', status: 'verified' as StatusType },
        { id: 2, invoiceNo: 'INV-2025-0412', desc: 'Personal Trainer Coaching Add-On (10 Sessions)', amount: '₹6,000', method: 'UPI (GPay)', date: '2025-11-01', status: 'verified' as StatusType },
    ];

    const roleTabs = useMemo(() => {
        switch (activeRole) {
            case 'manager':
                return [
                    { id: 'overview', label: 'Desk Overview', icon: TrendingUp },
                    { id: 'members', label: 'Member Roster', icon: Users },
                    { id: 'memberships', label: 'Membership Plans', icon: Layers },
                    { id: 'attendance', label: 'Attendance & Kiosk', icon: QrCode },
                    { id: 'finance', label: 'Assigned Refunds', icon: Shield },
                ];
            case 'trainer':
                return [
                    { id: 'overview', label: 'Coach Hub', icon: TrendingUp },
                    { id: 'members', label: 'My Athletes', icon: Users },
                    { id: 'fitness', label: 'Workout Builder', icon: Dumbbell },
                ];
            case 'member':
                return [
                    { id: 'overview', label: 'Today Schedule', icon: Calendar },
                    { id: 'fitness', label: 'My Workouts', icon: Dumbbell },
                    { id: 'members', label: 'My Biometrics', icon: Activity },
                    { id: 'finance', label: 'My Receipts', icon: CreditCard },
                ];
            case 'super_admin':
                return [
                    { id: 'overview', label: 'Platform SaaS', icon: Building2 },
                    { id: 'members', label: 'Gym Tenants', icon: Users },
                    { id: 'finance', label: 'SaaS Subscriptions', icon: CreditCard },
                ];
            case 'owner':
            default:
                return [
                    { id: 'overview', label: 'Overview', icon: TrendingUp },
                    { id: 'members', label: 'Members', icon: Users },
                    { id: 'memberships', label: 'Memberships', icon: Layers },
                    { id: 'attendance', label: 'Attendance & QR', icon: QrCode },
                    { id: 'fitness', label: 'Fitness & Workouts', icon: Dumbbell },
                    { id: 'finance', label: 'Financials & Refunds', icon: Shield },
                    { id: 'settings', label: 'Settings & RBAC', icon: Settings },
                ];
        }
    }, [activeRole]);

    return (
        <PortalLayout
            title={`${activeRole.replace('_', ' ').toUpperCase()} Console — FitForge`}
            role={activeRole}
            gymName={activeRole === 'super_admin' ? 'FitForge Platform Architecture' : 'FitForge Elite Gym'}
        >
            <Head title={`${activeRole.replace('_', ' ').toUpperCase()} Console`} />

            {/* Interactive Testing Persona Switcher Bar */}
            <div className="mb-6 p-4 rounded-[18px] bg-slate-900/60 dark:bg-slate-900/90 border border-amber-500/30 backdrop-blur-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg shadow-amber-500/5">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-black text-sm shadow-md">
                        {activeRole.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                        <div className="text-xs font-bold text-foreground flex items-center gap-2">
                            <span>Logged In: <strong>{auth?.user?.name || 'Test User'}</strong></span>
                            <span className="text-muted-foreground font-mono font-normal">({auth?.user?.email || 'user@fitforge.com'})</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[10px] font-extrabold text-amber-500 uppercase tracking-wider">
                                {activeRole.replace('_', ' ')}
                            </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                            Switch test personas on the fly to inspect each dashboard portal, or log out to log in with that specific account:
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
                    {[
                        { role: 'owner', label: '👑 Owner', email: 'owner@fitforge.com' },
                        { role: 'manager', label: '📋 Manager', email: 'manager@fitforge.com' },
                        { role: 'trainer', label: '🏋️ Trainer', email: 'trainer@fitforge.com' },
                        { role: 'member', label: '🏃 Member', email: 'member@fitforge.com' },
                        { role: 'super_admin', label: '🌐 SuperAdmin', email: 'superadmin@fitforge.com' },
                    ].map((item) => (
                        <button
                            key={item.role}
                            type="button"
                            onClick={() => {
                                setActiveRole(item.role as any);
                                setActiveTab('overview');
                            }}
                            className={`px-3 py-1.5 rounded-[12px] text-xs font-bold transition-all ${
                                activeRole === item.role
                                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md shadow-amber-500/20'
                                    : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/60'
                            }`}
                            title={`Switch view to ${item.label} (${item.email})`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Sub-Navigation Pill Header */}
            <div className="mb-8 flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            <Sparkles className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            {activeRole === 'super_admin' ? 'FitForge Multi-Tenant Core Architecture' : 'FitForge Elite Club Operating Console'}
                        </span>
                    </div>
                    <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground font-mono sm:text-3xl capitalize">
                        {activeRole === 'owner' && 'Executive Control Center'}
                        {activeRole === 'manager' && 'Front Desk & Operations Console'}
                        {activeRole === 'trainer' && 'Coach & Personal Trainer Hub'}
                        {activeRole === 'member' && 'Athlete Performance Portal'}
                        {activeRole === 'super_admin' && 'Platform Super-Admin Console'}
                    </h1>
                </div>

                {/* Sub-Navigation Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 rounded-[16px] border border-border/80 bg-muted/40 p-1.5 backdrop-blur-md">
                    {roleTabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                    setActiveTab(tab.id as any);
                                    window.location.hash = tab.id;
                                }}
                                className={`flex items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-xs font-semibold transition-all ${
                                    isActive
                                        ? 'bg-background text-foreground shadow-sm ring-1 ring-border'
                                        : 'text-muted-foreground hover:bg-background/40 hover:text-foreground'
                                }`}
                            >
                                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-amber-500' : ''}`} />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                    {/* ROLE 1: MEMBER OVERVIEW */}
                    {activeRole === 'member' && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                                {/* Digital Access Pass */}
                                <GlassCard radius="lg" glow="gold" className="lg:col-span-5 p-6 flex flex-col justify-between space-y-5 bg-gradient-to-b from-amber-500/10 via-background/60 to-background/90 border-amber-500/30">
                                    <div className="flex items-center justify-between">
                                        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-3 py-1 text-xs font-bold text-amber-500 uppercase tracking-wider">
                                            <Sparkles className="h-3 w-3" />
                                            Active VIP Pass
                                        </div>
                                        <span className="font-mono text-xs font-bold text-muted-foreground">FF-77291</span>
                                    </div>

                                    <div className="flex flex-col items-center text-center my-2 space-y-3">
                                        <div className="p-4 rounded-[22px] bg-slate-950 border-2 border-amber-500/40 shadow-xl shadow-amber-500/10">
                                            <QrCode className="h-32 w-32 text-amber-400" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-black text-foreground font-mono">Sarah Connor</h3>
                                            <p className="text-xs text-muted-foreground">Elite Annual VIP Pass • 24/7 Floor Access</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/80 text-center">
                                        <div className="p-2.5 rounded-[12px] bg-muted/40">
                                            <div className="text-xl font-black font-mono text-emerald-500">248</div>
                                            <div className="text-[10px] uppercase font-bold text-muted-foreground">Days Left</div>
                                        </div>
                                        <div className="p-2.5 rounded-[12px] bg-muted/40">
                                            <div className="text-xl font-black font-mono text-amber-500 flex items-center justify-center gap-1">
                                                <Flame className="h-4 w-4 text-amber-500" />
                                                14
                                            </div>
                                            <div className="text-[10px] uppercase font-bold text-muted-foreground">Day Streak</div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 pt-2">
                                        <SquircleButton variant="gold" size="sm" className="w-full" icon={QrCode} onClick={() => window.open('/kiosk', '_blank')}>
                                            Scan At Reception
                                        </SquircleButton>
                                    </div>
                                </GlassCard>

                                {/* Today's Workout Split & Logger */}
                                <GlassCard radius="lg" className="lg:col-span-7 p-6 flex flex-col justify-between space-y-5">
                                    <div className="flex items-center justify-between border-b border-border/80 pb-3">
                                        <div>
                                            <div className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                                                <Dumbbell className="h-3.5 w-3.5" />
                                                <span>Today's Routine • {memberTodayWorkout.splitName}</span>
                                            </div>
                                            <h3 className="text-lg font-black text-foreground mt-0.5">{memberTodayWorkout.focus}</h3>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs font-mono font-bold text-emerald-500">2 / 4 Sets Completed</span>
                                            <div className="text-[10px] text-muted-foreground">Estimated {memberTodayWorkout.duration}</div>
                                        </div>
                                    </div>

                                    <div className="space-y-2.5">
                                        {memberTodayWorkout.exercises.map((ex) => {
                                            const isDone = completedSets[ex.id];
                                            return (
                                                <div
                                                    key={ex.id}
                                                    onClick={() => setCompletedSets(prev => ({ ...prev, [ex.id]: !prev[ex.id] }))}
                                                    className={`p-3.5 rounded-[14px] border cursor-pointer transition-all flex items-center justify-between ${
                                                        isDone
                                                            ? 'bg-emerald-500/10 border-emerald-500/30 text-foreground'
                                                            : 'bg-muted/30 border-border/60 hover:border-amber-500/40 text-muted-foreground'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                                                            isDone ? 'bg-emerald-500 text-slate-950' : 'border border-muted-foreground text-transparent'
                                                        }`}>
                                                            ✓
                                                        </div>
                                                        <div>
                                                            <div className={`text-xs font-bold ${isDone ? 'text-foreground line-through' : 'text-foreground'}`}>
                                                                {ex.name}
                                                            </div>
                                                            <div className="text-[11px] text-muted-foreground">
                                                                {ex.sets} • Target {ex.weight}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="text-right font-mono text-xs font-bold text-amber-500">
                                                        {ex.weight}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="p-3 rounded-[12px] bg-muted/40 border border-border/60 flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">Coach Note: Focus on 3-second eccentric contraction on incline presses.</span>
                                        <SquircleButton variant="glass" size="sm" icon={CheckSquare}>Log Workout</SquircleButton>
                                    </div>
                                </GlassCard>
                            </div>
                        </div>
                    )}

                    {/* ROLE 2: TRAINER OVERVIEW */}
                    {activeRole === 'trainer' && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <KpiWidget title="Assigned Athletes" value="14" icon={Users} accent="gold" description="Athletes under active coaching" />
                                <KpiWidget title="Sessions Scheduled Today" value="5" icon={Calendar} accent="cyan" description="Personal training slots" />
                                <KpiWidget title="Active Workout Splits" value="12" icon={Dumbbell} accent="neutral" description="Hevy-style customized splits" />
                                <KpiWidget title="Client 30-Day Consistency" value="91%" icon={TrendingUp} accent="gold" trend={{ value: '+4.2%', isPositive: true }} description="Target gym check-in compliance" />
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="lg:col-span-2 space-y-4">
                                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <Users className="h-4 w-4 text-amber-500" />
                                        <span>My Coached Athletes Roster</span>
                                    </h3>
                                    <DataTable headers={['Athlete', 'Member Code', 'Primary Goal', 'Active Routine', 'Consistency', 'Action']}>
                                        {trainerClients.map((client) => (
                                            <tr key={client.id} className="hover:bg-muted/30 transition-colors">
                                                <td className="px-5 py-3.5 font-semibold text-foreground flex items-center gap-2.5">
                                                    <div className="h-7 w-7 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 text-xs font-bold flex items-center justify-center">
                                                        {client.avatar}
                                                    </div>
                                                    <span>{client.name}</span>
                                                </td>
                                                <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">{client.code}</td>
                                                <td className="px-5 py-3.5 text-xs text-foreground">{client.goal}</td>
                                                <td className="px-5 py-3.5 text-xs text-muted-foreground">{client.routine}</td>
                                                <td className="px-5 py-3.5 font-mono font-bold text-xs text-emerald-500">{client.adherence}</td>
                                                <td className="px-5 py-3.5">
                                                    <SquircleButton variant="glass" size="sm" onClick={() => setActiveTab('fitness')}>
                                                        Edit Split
                                                    </SquircleButton>
                                                </td>
                                            </tr>
                                        ))}
                                    </DataTable>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <Sparkles className="h-4 w-4 text-amber-500" />
                                        <span>Coach Actions</span>
                                    </h3>
                                    <GlassCard radius="lg" className="p-5 space-y-3">
                                        <SquircleButton variant="gold" className="w-full justify-start text-xs font-semibold" icon={Dumbbell} onClick={() => setActiveTab('fitness')}>
                                            Design New Workout Routine
                                        </SquircleButton>
                                        <SquircleButton variant="cyan" className="w-full justify-start text-xs font-semibold" icon={Activity} onClick={() => setActiveTab('members')}>
                                            Log Client Biometrics & Weight
                                        </SquircleButton>
                                        <SquircleButton variant="glass" className="w-full justify-start text-xs font-semibold" icon={Calendar} onClick={() => window.open('/kiosk', '_blank')}>
                                            Verify Floor Attendance
                                        </SquircleButton>
                                    </GlassCard>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ROLE 3: PLATFORM SUPER_ADMIN OVERVIEW */}
                    {activeRole === 'super_admin' && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <KpiWidget title="Active Tenant Gyms" value="12" icon={Building2} accent="gold" trend={{ value: '+2 this month', isPositive: true }} description="Multi-tenant SaaS instances" />
                                <KpiWidget title="Monthly Recurring Revenue" value="₹8,40,000" icon={CreditCard} accent="cyan" trend={{ value: '+18.4%', isPositive: true }} description="Verified SaaS platform subscriptions" />
                                <KpiWidget title="Global System Health" value="99.98%" icon={Shield} accent="gold" description="Tenant database & Redis uptime" />
                                <KpiWidget title="Total Athletes Managed" value="4,180" icon={Users} accent="neutral" description="Across all provisioned gyms" />
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <Building2 className="h-4 w-4 text-amber-500" />
                                        <span>Multi-Tenant Gym Directory</span>
                                    </h3>
                                    <SquircleButton variant="gold" size="sm" icon={Plus}>
                                        Provision New Gym Tenant
                                    </SquircleButton>
                                </div>

                                <DataTable headers={['Gym Name', 'Subdomain Slug', 'Location', 'Subscription Plan', 'Active Athletes', 'MRR Fee', 'Tenant Status']}>
                                    {tenantGyms.map((gym) => (
                                        <tr key={gym.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="px-5 py-3.5 font-semibold text-foreground">{gym.name}</td>
                                            <td className="px-5 py-3.5 font-mono text-xs text-amber-500">{gym.slug}.fitforge.com</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{gym.city}</td>
                                            <td className="px-5 py-3.5 text-xs">{gym.plan}</td>
                                            <td className="px-5 py-3.5 font-mono text-xs font-bold">{gym.members}</td>
                                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-foreground">{gym.mrr}</td>
                                            <td className="px-5 py-3.5"><StatusBadge status={gym.status} /></td>
                                        </tr>
                                    ))}
                                </DataTable>
                            </div>
                        </div>
                    )}

                    {/* ROLE 4 & 5: OWNER & MANAGER OVERVIEW */}
                    {(activeRole === 'owner' || activeRole === 'manager') && (
                        <>
                            {/* Top 4 KPI Widgets */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <KpiWidget
                                    title="Active Members"
                                    value="342"
                                    icon={Users}
                                    accent="gold"
                                    trend={{ value: '+14.2%', isPositive: true }}
                                    description="Active monthly & annual passes"
                                />
                                <KpiWidget
                                    title="Today Check-Ins"
                                    value="88"
                                    icon={QrCode}
                                    accent="cyan"
                                    trend={{ value: '+8.1%', isPositive: true }}
                                    description="Contactless scanner & kiosk logs"
                                />
                                {activeRole === 'owner' ? (
                                    <KpiWidget
                                        title="Monthly Revenue"
                                        value="₹2,45,000"
                                        icon={CreditCard}
                                        accent="gold"
                                        trend={{ value: '+19.5%', isPositive: true }}
                                        description="Owner-only collection ledger"
                                    />
                                ) : (
                                    <KpiWidget
                                        title="Pending Pass Renewals"
                                        value="14"
                                        icon={Clock}
                                        accent="gold"
                                        trend={{ value: '-3 from yesterday', isPositive: true }}
                                        description="Floor desk renewal collection"
                                    />
                                )}
                                <KpiWidget
                                    title="Active Routines"
                                    value="19"
                                    icon={Dumbbell}
                                    accent="neutral"
                                    description="Assigned client workout splits"
                                />
                            </div>

                            {/* Middle Section: Quick Actions & Live Check-In Stream */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Column 1: Live Real-Time Floor Stream (2/3 width) */}
                                <div className="lg:col-span-2 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                            <Activity className="h-4 w-4 text-emerald-500" />
                                            <span>Real-Time Check-In Stream</span>
                                        </h2>
                                        <span className="text-xs text-muted-foreground">Auto-refreshed via kiosk & scan</span>
                                    </div>

                                    <DataTable
                                        headers={['Member', 'Member Code', 'Check-In Time', 'Method', 'Pass Status']}
                                    >
                                        {attendanceStream.map((log) => (
                                            <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                                                <td className="px-5 py-3.5 font-semibold text-foreground flex items-center gap-2.5">
                                                    <div className="h-7 w-7 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 text-xs font-bold flex items-center justify-center">
                                                        {log.name.charAt(0)}
                                                    </div>
                                                    <span>{log.name}</span>
                                                </td>
                                                <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">
                                                    {log.memberCode}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-foreground flex items-center gap-1.5">
                                                    <Clock className="h-3.5 w-3.5 text-amber-500" />
                                                    <span>{log.time}</span>
                                                </td>
                                                <td className="px-5 py-3.5 text-xs">
                                                    <span className="capitalize px-2 py-0.5 rounded-full bg-muted border border-border text-[11px] font-medium">
                                                        {log.method.replace('_', ' ')}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <StatusBadge status={log.passStatus} />
                                                </td>
                                            </tr>
                                        ))}
                                    </DataTable>
                                </div>

                                {/* Column 2: Quick Action Shortcuts & Operational Commands */}
                                <div className="space-y-4">
                                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                        <Sparkles className="h-4 w-4 text-amber-500" />
                                        <span>Operational Commands</span>
                                    </h2>

                                    <GlassCard radius="lg" className="space-y-3 p-5">
                                        <p className="text-xs text-muted-foreground mb-4">
                                            Execute high-frequency gym desk actions with single-click glass sheets.
                                        </p>

                                        <SquircleButton
                                            variant="gold"
                                            className="w-full justify-start text-xs font-semibold"
                                            icon={Plus}
                                            onClick={() => setAddMemberOpen(true)}
                                        >
                                            Register New Member
                                        </SquircleButton>

                                        <SquircleButton
                                            variant="cyan"
                                            className="w-full justify-start text-xs font-semibold"
                                            icon={DollarSign}
                                            onClick={() => setCollectPaymentOpen(true)}
                                        >
                                            Collect Member Payment
                                        </SquircleButton>

                                        <SquircleButton
                                            variant="glass"
                                            className="w-full justify-start text-xs font-semibold"
                                            icon={Printer}
                                            onClick={() => setQrPosterOpen(true)}
                                        >
                                            Print Gym Wall QR Poster
                                        </SquircleButton>

                                        <SquircleButton
                                            variant="outline"
                                            className="w-full justify-start text-xs font-semibold"
                                            icon={Shield}
                                            onClick={() => {
                                                setActiveTab('finance');
                                                window.location.hash = 'finance';
                                            }}
                                        >
                                            Review Refund Approvals ({refundQueue.filter(r => r.status === 'pending').length})
                                        </SquircleButton>
                                    </GlassCard>

                                    {/* Option A Financial Security Shield Banner */}
                                    <GlassCard radius="md" glow="gold" className="p-4 space-y-2">
                                        <div className="flex items-center gap-2 text-amber-500 text-xs font-bold uppercase tracking-wider">
                                            <Lock className="h-3.5 w-3.5" />
                                            <span>Option A Financial Shield Active</span>
                                        </div>
                                        <p className="text-xs text-muted-foreground leading-relaxed">
                                            {activeRole === 'owner'
                                                ? 'Gross revenue and dues ledgers are strictly barred to operations managers and floor staff. Full audit trail recorded.'
                                                : 'Financial transaction ledgers and revenue numbers are restricted to gym owners. Your account is authorized for desk registrations and assigned refund reviews only.'}
                                        </p>
                                    </GlassCard>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* TAB 2: MEMBER DIRECTORY & BIOMETRICS */}
            {activeTab === 'members' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                    {/* ROLE 1: MEMBER PERSONAL BIOMETRICS */}
                    {activeRole === 'member' && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                        <Activity className="h-4 w-4 text-amber-500" />
                                        <span>Personal Fitness Biometrics & Composition</span>
                                    </h2>
                                    <p className="text-xs text-muted-foreground">Historical body measurements, weight progression, and consistency streaks.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <KpiWidget title="Current Body Weight" value="82.5 kg" icon={Activity} accent="gold" trend={{ value: '-3.5 kg total', isPositive: true }} description="Target: 78.0 kg" />
                                <KpiWidget title="Estimated Body Fat" value="14.2%" icon={Zap} accent="cyan" trend={{ value: '-2.1%', isPositive: true }} description="DEXA scan calibrated" />
                                <KpiWidget title="Height / Stature" value="178 cm" icon={Users} accent="neutral" description="Calculated BMI: 26.0 (Athletic)" />
                                <KpiWidget title="Daily Calorie Goal" value="2,650 kcal" icon={Flame} accent="gold" description="High-protein hypertrophy split" />
                            </div>

                            <GlassCard radius="lg" className="p-6 space-y-4">
                                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4 text-amber-500" />
                                    <span>Weight Progression Log</span>
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="p-4 rounded-[14px] bg-muted/40 border border-border/60">
                                        <div className="text-xs text-muted-foreground">Joining Baseline (Nov 2025)</div>
                                        <div className="text-2xl font-black font-mono text-foreground mt-1">86.0 kg</div>
                                        <div className="text-[10px] text-muted-foreground mt-0.5">Initial onboarding assessment</div>
                                    </div>
                                    <div className="p-4 rounded-[14px] bg-muted/40 border border-border/60">
                                        <div className="text-xs text-muted-foreground">6-Month Checkpoint (May 2026)</div>
                                        <div className="text-2xl font-black font-mono text-amber-500 mt-1">84.2 kg</div>
                                        <div className="text-[10px] text-emerald-500 mt-0.5">-1.8 kg lean recomposition</div>
                                    </div>
                                    <div className="p-4 rounded-[14px] bg-emerald-500/10 border border-emerald-500/30">
                                        <div className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">Current Weigh-In (Nov 2026)</div>
                                        <div className="text-2xl font-black font-mono text-emerald-500 mt-1">82.5 kg</div>
                                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">-3.5 kg total progress</div>
                                    </div>
                                </div>
                            </GlassCard>
                        </div>
                    )}

                    {/* ROLE 2: SUPER_ADMIN GYM TENANTS */}
                    {activeRole === 'super_admin' && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                        <Building2 className="h-4 w-4 text-amber-500" />
                                        <span>Multi-Tenant Gym Instances</span>
                                    </h2>
                                    <p className="text-xs text-muted-foreground">Provisioned gyms on the FitForge shared database multi-tenant architecture.</p>
                                </div>
                                <SquircleButton variant="gold" size="sm" icon={Plus}>
                                    Provision New Gym
                                </SquircleButton>
                            </div>

                            <DataTable headers={['Gym Name', 'Subdomain Slug', 'City', 'Plan Tier', 'Active Athletes', 'MRR Fee', 'Tenant Status', 'Action']}>
                                {tenantGyms.map((gym) => (
                                    <tr key={gym.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-5 py-3.5 font-semibold text-foreground">{gym.name}</td>
                                        <td className="px-5 py-3.5 font-mono text-xs text-amber-500">{gym.slug}.fitforge.com</td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{gym.city}</td>
                                        <td className="px-5 py-3.5 text-xs">{gym.plan}</td>
                                        <td className="px-5 py-3.5 font-mono text-xs font-bold">{gym.members}</td>
                                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-foreground">{gym.mrr}</td>
                                        <td className="px-5 py-3.5"><StatusBadge status={gym.status} /></td>
                                        <td className="px-5 py-3.5">
                                            <SquircleButton variant="glass" size="sm">
                                                Switch Context
                                            </SquircleButton>
                                        </td>
                                    </tr>
                                ))}
                            </DataTable>
                        </div>
                    )}

                    {/* ROLE 3: OWNER, MANAGER & TRAINER FULL MEMBER DIRECTORY */}
                    {(activeRole === 'owner' || activeRole === 'manager' || activeRole === 'trainer') && (
                        <>
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-3 flex-1 max-w-md">
                                    <div className="relative w-full">
                                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <input
                                            type="text"
                                            value={memberSearch}
                                            onChange={(e) => setMemberSearch(e.target.value)}
                                            placeholder="Search by name, email, phone, or FF-code..."
                                            className="w-full rounded-[14px] border border-border/80 bg-background/80 pl-10 pr-4 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/50 backdrop-blur-md"
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {/* Filter Status Pills */}
                                    <div className="flex items-center gap-1 rounded-[14px] border border-border/80 p-1 bg-muted/40">
                                        {['all', 'active', 'frozen', 'scheduled', 'expired'].map((st) => (
                                            <button
                                                key={st}
                                                type="button"
                                                onClick={() => setStatusFilter(st)}
                                                className={`px-3 py-1 rounded-[10px] text-xs font-semibold capitalize transition-all ${
                                                    statusFilter === st
                                                        ? 'bg-background text-foreground shadow-sm'
                                                        : 'text-muted-foreground hover:text-foreground'
                                                }`}
                                            >
                                                {st}
                                            </button>
                                        ))}
                                    </div>

                                    <SquircleButton
                                        variant="gold"
                                        size="sm"
                                        icon={Plus}
                                        onClick={() => setAddMemberOpen(true)}
                                    >
                                        Add Member
                                    </SquircleButton>
                                </div>
                            </div>

                            <DataTable
                                headers={['Member', 'Member Code', 'Package Plan', 'Status', 'Pass Expiry', 'Actions']}
                                isEmpty={filteredMembers.length === 0}
                                emptyMessage="No members match the current search filters."
                            >
                                {filteredMembers.map((member) => (
                                    <tr key={member.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-5 py-3.5">
                                            <div className="font-semibold text-foreground">{member.name}</div>
                                            <div className="text-xs text-muted-foreground">{member.email}</div>
                                        </td>
                                        <td className="px-5 py-3.5 font-mono text-xs font-medium text-amber-600 dark:text-amber-400">
                                            {member.code}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-foreground">{member.plan}</td>
                                        <td className="px-5 py-3.5">
                                            <StatusBadge status={member.status} />
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{member.expiryDate}</td>
                                        <td className="px-5 py-3.5">
                                            <SquircleButton
                                                variant="glass"
                                                size="sm"
                                                icon={Eye}
                                                onClick={() => setSelectedMember(member)}
                                            >
                                                Inspect
                                            </SquircleButton>
                                        </td>
                                    </tr>
                                ))}
                            </DataTable>
                        </>
                    )}
                </div>
            )}

            {/* TAB 3: MEMBERSHIPS & PACKAGES */}
            {activeTab === 'memberships' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-foreground">Tiered Membership Packages</h2>
                            <p className="text-xs text-muted-foreground">Configured pricing tiers, duration options, and automated pass renewal rules.</p>
                        </div>
                        <SquircleButton variant="gold" size="sm" icon={Plus}>
                            Create New Package
                        </SquircleButton>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { title: 'Basic Monthly Pass', price: '₹2,500', duration: '1 Month', category: 'Strength & Conditioning', badge: 'Popular' },
                            { title: 'Premium Quarterly Pass', price: '₹6,500', duration: '3 Months', category: 'CrossFit & Cardio', badge: 'Save 15%' },
                            { title: 'Elite Annual Pass', price: '₹18,000', duration: '12 Months', category: 'All Access VIP', badge: 'Best Value' },
                        ].map((pkg, idx) => (
                            <GlassCard key={idx} radius="lg" glow="gold" className="p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                        {pkg.badge}
                                    </span>
                                    <span className="text-xs text-muted-foreground">{pkg.duration}</span>
                                </div>
                                <h3 className="text-xl font-extrabold text-foreground">{pkg.title}</h3>
                                <div className="text-3xl font-black text-foreground font-mono">{pkg.price}</div>
                                <p className="text-xs text-muted-foreground">{pkg.category} — Unlimited floor and scanner access.</p>
                                <div className="pt-2 flex items-center gap-2">
                                    <SquircleButton variant="glass" size="sm" className="w-full">Edit Plan</SquircleButton>
                                    <SquircleButton variant="outline" size="sm">Freeze Rules</SquircleButton>
                                </div>
                            </GlassCard>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB 4: ATTENDANCE & QR OPERATIONS */}
            {activeTab === 'attendance' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-foreground">Attendance & Access Operations</h2>
                            <p className="text-xs text-muted-foreground">Contactless in-app QR scans, reception desk kiosk, and duplicate double-tap guards.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <SquircleButton variant="glass" size="sm" icon={Printer} onClick={() => setQrPosterOpen(true)}>
                                Gym QR Poster
                            </SquircleButton>
                            <SquircleButton variant="gold" size="sm" icon={QrCode} onClick={() => window.open('/kiosk', '_blank')}>
                                Launch Reception Kiosk
                            </SquircleButton>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <KpiWidget title="Live Floor Headcount" value="47" icon={Users} accent="cyan" description="Currently checked in" />
                        <KpiWidget title="Peak Hour Rate" value="6:00 - 8:30 PM" icon={Clock} accent="neutral" description="Historical peak load" />
                        <KpiWidget title="Scanner Cooldown" value="10 Mins" icon={Shield} accent="gold" description="Atomic Redis anti-double-tap lock" />
                    </div>

                    <DataTable headers={['Member', 'Member Code', 'Check-In Timestamp', 'Access Method', 'Pass Health']}>
                        {attendanceStream.map((log) => (
                            <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3.5 font-semibold text-foreground">{log.name}</td>
                                <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">{log.memberCode}</td>
                                <td className="px-5 py-3.5 text-xs text-foreground">{log.time}</td>
                                <td className="px-5 py-3.5 text-xs capitalize">{log.method.replace('_', ' ')}</td>
                                <td className="px-5 py-3.5"><StatusBadge status={log.passStatus} /></td>
                            </tr>
                        ))}
                    </DataTable>
                </div>
            )}

            {/* TAB 5: FITNESS & WORKOUTS */}
            {activeTab === 'fitness' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-bold text-foreground">Exercise Catalog & Routine Presets</h2>
                            <p className="text-xs text-muted-foreground">Categorized muscle library inspired by Hevy, drag-and-drop routines, and coach splits.</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {['all', 'chest', 'back', 'legs', 'shoulders', 'arms', 'core'].map((muscle) => (
                                <button
                                    key={muscle}
                                    type="button"
                                    onClick={() => setSelectedMuscle(muscle)}
                                    className={`px-3 py-1 rounded-[10px] text-xs font-semibold capitalize transition-all ${
                                        selectedMuscle === muscle
                                            ? 'bg-amber-500 text-slate-950 font-bold'
                                            : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {muscle}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredExercises.map((exercise) => (
                            <GlassCard key={exercise.id} radius="md" className="p-4 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted border border-border text-foreground">
                                        {exercise.muscle}
                                    </span>
                                    <span className="text-xs text-muted-foreground">{exercise.difficulty}</span>
                                </div>
                                <h4 className="text-sm font-bold text-foreground">{exercise.name}</h4>
                                <p className="text-xs text-muted-foreground">Equipment: {exercise.equipment}</p>
                                <SquircleButton variant="glass" size="sm" className="w-full text-xs">
                                    Assign to Split
                                </SquircleButton>
                            </GlassCard>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB 6: FINANCIALS & REFUNDS (OPTION A SERVER-SIDE ENFORCED) */}
            {activeTab === 'finance' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                    {/* ROLE 1: MEMBER RECEIPTS */}
                    {activeRole === 'member' && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                        <CreditCard className="h-4 w-4 text-amber-500" />
                                        <span>My Invoices & Payment Receipts</span>
                                    </h2>
                                    <p className="text-xs text-muted-foreground">Itemized tax receipts for gym floor passes and coaching add-ons.</p>
                                </div>
                            </div>

                            <DataTable headers={['Invoice ID', 'Membership Item', 'Amount Paid', 'Payment Method', 'Date Issued', 'Status', 'PDF Receipt']}>
                                {memberInvoices.map((inv) => (
                                    <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-amber-500">{inv.invoiceNo}</td>
                                        <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{inv.desc}</td>
                                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-foreground">{inv.amount}</td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{inv.method}</td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">{inv.date}</td>
                                        <td className="px-5 py-3.5"><StatusBadge status={inv.status} /></td>
                                        <td className="px-5 py-3.5">
                                            <SquircleButton variant="glass" size="sm" icon={Download}>
                                                Download PDF
                                            </SquircleButton>
                                        </td>
                                    </tr>
                                ))}
                            </DataTable>
                        </div>
                    )}

                    {/* ROLE 2: MANAGER (OPTION A STRICT ENFORCEMENT) */}
                    {activeRole === 'manager' && (
                        <div className="space-y-6">
                            {/* Option A Financial Shield Active Warning */}
                            <GlassCard radius="lg" glow="gold" className="p-6 border-amber-500/40 bg-amber-500/10 space-y-2">
                                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-sm">
                                    <Lock className="h-5 w-5" />
                                    <span>OPTION A FINANCIAL SECURITY SHIELD ACTIVE</span>
                                </div>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Under FitForge Multi-Tenant Security Option A, gym floor managers and front desk staff are strictly barred from viewing gross gym revenue totals, cash collection ledgers, or arbitrary member transaction histories. You are authorized to review only the specific refund cases assigned to your front desk queue.
                                </p>
                            </GlassCard>

                            {/* Manager Assigned Refund Review Queue */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                    <Shield className="h-4 w-4 text-amber-500" />
                                    <span>My Desk Assigned Refund Cases</span>
                                </h3>
                                <DataTable headers={['Case ID', 'Member', 'Plan', 'Refund Amount', 'Submitted By', 'Operational Reason', 'Status', 'Action']}>
                                    {refundQueue.map((rf) => (
                                        <tr key={rf.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="px-5 py-3.5 font-mono text-xs font-bold">REF-{rf.id}</td>
                                            <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{rf.memberName}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.plan}</td>
                                            <td className="px-5 py-3.5 font-mono font-bold text-xs text-rose-500">{rf.requestedAmount}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.requestedBy}</td>
                                            <td className="px-5 py-3.5 text-xs text-foreground max-w-xs truncate">{rf.reason}</td>
                                            <td className="px-5 py-3.5"><StatusBadge status={rf.status} /></td>
                                            <td className="px-5 py-3.5">
                                                {rf.status === 'pending' ? (
                                                    <SquircleButton variant="gold" size="sm" onClick={() => setRefundActionOpen(rf)}>
                                                        Verify Case
                                                    </SquircleButton>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground font-semibold">Processed</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </DataTable>
                            </div>
                        </div>
                    )}

                    {/* ROLE 3: SUPER_ADMIN (PLATFORM SAAS SUBSCRIPTIONS) */}
                    {activeRole === 'super_admin' && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                        <CreditCard className="h-4 w-4 text-amber-500" />
                                        <span>Multi-Tenant Platform SaaS Billing</span>
                                    </h2>
                                    <p className="text-xs text-muted-foreground">Monthly Recurring Revenue collected across all tenant gym subscriptions via Stripe Connect.</p>
                                </div>
                                <SquircleButton variant="cyan" size="sm" icon={Download}>
                                    Export MRR Audit
                                </SquircleButton>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <KpiWidget title="Total Platform MRR" value="₹8,40,000" icon={CreditCard} accent="gold" trend={{ value: '+18.4%', isPositive: true }} description="Subscription ARR: ₹1.008 Cr" />
                                <KpiWidget title="Active Paying Tenants" value="11 / 12" icon={Building2} accent="cyan" description="1 suspended tenant" />
                                <KpiWidget title="Payment Gateway Health" value="100%" icon={Shield} accent="neutral" description="Stripe Connect & Razorpay Webhooks" />
                            </div>

                            <DataTable headers={['Tenant Gym', 'Plan Tier', 'Monthly Fee', 'Billing Cycle', 'Status']}>
                                {tenantGyms.map((gym) => (
                                    <tr key={gym.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-5 py-3.5 font-semibold text-foreground">{gym.name}</td>
                                        <td className="px-5 py-3.5 text-xs">{gym.plan}</td>
                                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-foreground">{gym.mrr} / mo</td>
                                        <td className="px-5 py-3.5 text-xs text-muted-foreground">Auto-Renews 1st of month</td>
                                        <td className="px-5 py-3.5"><StatusBadge status={gym.status} /></td>
                                    </tr>
                                ))}
                            </DataTable>
                        </div>
                    )}

                    {/* ROLE 4: OWNER (FULL FINANCIAL CONTROL) */}
                    {activeRole === 'owner' && (
                        <>
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                        <Lock className="h-4 w-4 text-amber-500" />
                                        <span>Financial Platform & Option A Governance</span>
                                    </h2>
                                    <p className="text-xs text-muted-foreground">Immutable payment records, receivables dues aging, and restricted refund workflows.</p>
                                </div>
                                <SquircleButton variant="cyan" size="sm" icon={Download}>
                                    Export Accounting CSV
                                </SquircleButton>
                            </div>

                            {/* Financial Metrics */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <KpiWidget title="Month-to-Date Collections" value="₹2,45,000" icon={CreditCard} accent="gold" trend={{ value: '+19.5%', isPositive: true }} description="Gross verified cash flow" />
                                <KpiWidget title="Outstanding Member Dues" value="₹38,500" icon={AlertCircle} accent="neutral" trend={{ value: '-4.2%', isPositive: true }} description="Receivables pending collection" />
                                <KpiWidget title="Authorized Refunds" value="₹4,500" icon={Shield} accent="cyan" description="Owner approved cases (2)" />
                            </div>

                            {/* Section 1: Itemized Payment Ledger */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-bold text-foreground">Itemized Transaction Ledger</h3>
                                <DataTable headers={['Receipt #', 'Member', 'Plan', 'Amount', 'Method', 'Date', 'Status']}>
                                    {paymentLedger.map((tx) => (
                                        <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-400">{tx.receiptNo}</td>
                                            <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{tx.memberName}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{tx.plan}</td>
                                            <td className="px-5 py-3.5 font-mono font-bold text-xs text-foreground">{tx.amount}</td>
                                            <td className="px-5 py-3.5 text-xs">{tx.method}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{tx.date}</td>
                                            <td className="px-5 py-3.5"><StatusBadge status={tx.status} /></td>
                                        </tr>
                                    ))}
                                </DataTable>
                            </div>

                            {/* Section 2: Option A Restricted Refund Review Queue */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                    <Shield className="h-4 w-4 text-amber-500" />
                                    <span>Refund Review Queue (Manager Submissions)</span>
                                </h3>
                                <DataTable headers={['Case ID', 'Member', 'Plan', 'Refund Amount', 'Submitted By', 'Operational Reason', 'Status', 'Action']}>
                                    {refundQueue.map((rf) => (
                                        <tr key={rf.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="px-5 py-3.5 font-mono text-xs font-bold">REF-{rf.id}</td>
                                            <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{rf.memberName}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.plan}</td>
                                            <td className="px-5 py-3.5 font-mono font-bold text-xs text-rose-500">{rf.requestedAmount}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.requestedBy}</td>
                                            <td className="px-5 py-3.5 text-xs text-foreground max-w-xs truncate">{rf.reason}</td>
                                            <td className="px-5 py-3.5"><StatusBadge status={rf.status} /></td>
                                            <td className="px-5 py-3.5">
                                                {rf.status === 'pending' ? (
                                                    <SquircleButton variant="gold" size="sm" onClick={() => setRefundActionOpen(rf)}>
                                                        Audit Case
                                                    </SquircleButton>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground font-semibold">Processed</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </DataTable>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* TAB 7: GYM SETTINGS & SPATIE RBAC */}
            {activeTab === 'settings' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                    <div>
                        <h2 className="text-lg font-bold text-foreground">Gym Facility Settings & Spatie RBAC</h2>
                        <p className="text-xs text-muted-foreground">Tenant branding, business hours, and individual staff permission overrides (28 granular permissions).</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <GlassCard radius="lg" className="p-6 space-y-4">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-amber-500" />
                                <span>Gym Tenant Branding</span>
                            </h3>
                            <div className="space-y-3 text-xs">
                                <div>
                                    <label className="text-muted-foreground block mb-1">Gym Name</label>
                                    <input type="text" readOnly value="FitForge Elite Gym" className="w-full rounded-[10px] border border-border bg-muted/40 px-3 py-2 text-foreground font-semibold" />
                                </div>
                                <div>
                                    <label className="text-muted-foreground block mb-1">Subdomain Slug</label>
                                    <input type="text" readOnly value="elite" className="w-full rounded-[10px] border border-border bg-muted/40 px-3 py-2 font-mono text-amber-500" />
                                </div>
                                <div>
                                    <label className="text-muted-foreground block mb-1">Custom Domain</label>
                                    <input type="text" placeholder="e.g. elitegym.com (CNAME verified)" className="w-full rounded-[10px] border border-border bg-background px-3 py-2 text-foreground" />
                                </div>
                            </div>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-6 space-y-4">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Lock className="h-4 w-4 text-amber-500" />
                                <span>Financial Policy Constraints</span>
                            </h3>
                            <div className="space-y-3 text-xs">
                                <div>
                                    <label className="text-muted-foreground block mb-1">Minimum Initial Payment (%)</label>
                                    <input type="text" defaultValue="40%" className="w-full rounded-[10px] border border-border bg-background px-3 py-2 font-mono text-foreground" />
                                </div>
                                <div>
                                    <label className="text-muted-foreground block mb-1">Early Renewal Grace Period</label>
                                    <input type="text" defaultValue="14 Days" className="w-full rounded-[10px] border border-border bg-background px-3 py-2 font-mono text-foreground" />
                                </div>
                                <div>
                                    <label className="text-muted-foreground block mb-1">Max Freeze Duration Allowed</label>
                                    <input type="text" defaultValue="60 Days per Year" className="w-full rounded-[10px] border border-border bg-background px-3 py-2 font-mono text-foreground" />
                                </div>
                            </div>
                        </GlassCard>
                    </div>
                </div>
            )}

            {/* MODAL 1: ADD NEW MEMBER SHEET */}
            <ModalSheet
                isOpen={addMemberOpen}
                onClose={() => setAddMemberOpen(false)}
                title="Register New Gym Member"
                description="Creates global user credentials, tenant membership pivot, and member profile."
                footer={
                    <div className="flex items-center justify-end gap-2 w-full">
                        <SquircleButton variant="ghost" onClick={() => setAddMemberOpen(false)}>Cancel</SquircleButton>
                        <SquircleButton variant="gold" icon={Check} onClick={() => setAddMemberOpen(false)}>Register & Issue Pass</SquircleButton>
                    </div>
                }
            >
                <div className="space-y-4 text-xs">
                    <div>
                        <label className="text-muted-foreground block mb-1">Full Legal Name</label>
                        <input type="text" placeholder="e.g. Aman Mehta" className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Email Address</label>
                        <input type="email" placeholder="e.g. member@example.com" className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Mobile Phone</label>
                        <input type="tel" placeholder="+91 98765 43210" className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-muted-foreground block mb-1">Height (cm)</label>
                            <input type="number" placeholder="178" className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" />
                        </div>
                        <div>
                            <label className="text-muted-foreground block mb-1">Target Weight (kg)</label>
                            <input type="number" placeholder="80" className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" />
                        </div>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Membership Plan</label>
                        <select className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground">
                            <option>Elite Annual Pass (₹18,000)</option>
                            <option>Premium Quarterly (₹6,500)</option>
                            <option>Basic Monthly (₹2,500)</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Emergency Contact (Name & Phone)</label>
                        <input type="text" placeholder="Contact Name & Emergency Phone" className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" />
                    </div>
                </div>
            </ModalSheet>

            {/* MODAL 2: COLLECT PAYMENT SHEET */}
            <ModalSheet
                isOpen={collectPaymentOpen}
                onClose={() => setCollectPaymentOpen(false)}
                title="Collect Member Payment"
                description="Logs installment or full cash collection into immutable financial ledger."
                footer={
                    <div className="flex items-center justify-end gap-2 w-full">
                        <SquircleButton variant="ghost" onClick={() => setCollectPaymentOpen(false)}>Cancel</SquircleButton>
                        <SquircleButton variant="cyan" icon={Check} onClick={() => setCollectPaymentOpen(false)}>Confirm Receipt</SquircleButton>
                    </div>
                }
            >
                <div className="space-y-4 text-xs">
                    <div>
                        <label className="text-muted-foreground block mb-1">Select Member</label>
                        <select className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground">
                            <option>Priya Patel (FF-84924) — Dues: ₹7,000</option>
                            <option>Rohan Malhotra (FF-84922) — Dues: ₹0</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Payment Amount (₹)</label>
                        <input type="number" defaultValue={7000} className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground" />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Payment Method</label>
                        <div className="grid grid-cols-3 gap-2">
                            {['UPI', 'Card', 'Cash'].map((m) => (
                                <button key={m} type="button" className="py-2 rounded-[10px] border border-border bg-muted/30 font-semibold hover:bg-muted text-foreground">
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Transaction Reference Number</label>
                        <input type="text" placeholder="UPI Ref / Bank Slip No." className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" />
                    </div>
                </div>
            </ModalSheet>

            {/* MODAL 3: GYM QR POSTER PREVIEW */}
            <ModalSheet
                isOpen={qrPosterOpen}
                onClose={() => setQrPosterOpen(false)}
                title="Printable Gym QR Attendance Poster"
                description="High-resolution vector wall poster for contactless front-desk check-in."
                footer={
                    <div className="flex items-center justify-end gap-2 w-full">
                        <SquircleButton variant="ghost" onClick={() => setQrPosterOpen(false)}>Close</SquircleButton>
                        <SquircleButton variant="gold" icon={Printer} onClick={() => window.print()}>Print Poster</SquircleButton>
                    </div>
                }
            >
                <div className="flex flex-col items-center justify-center p-6 text-center space-y-4">
                    <div className="rounded-[24px] border-2 border-dashed border-amber-500/40 p-8 bg-card flex flex-col items-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-black text-xl mb-3">
                            FF
                        </div>
                        <h3 className="text-lg font-black tracking-tight text-foreground font-mono">FITFORGE ELITE GYM</h3>
                        <p className="text-xs text-muted-foreground mb-4">Fast Contactless QR Check-In Station</p>
                        <div className="h-44 w-44 rounded-[18px] bg-white p-3 flex items-center justify-center shadow-lg">
                            {/* Simulated Vector QR */}
                            <div className="h-full w-full border-4 border-slate-950 rounded-[12px] flex flex-col items-center justify-center gap-1">
                                <QrCode className="h-28 w-28 text-slate-950" />
                                <span className="text-[9px] font-mono font-bold text-slate-950 tracking-tighter">FITFORGE-POSTER-V1</span>
                            </div>
                        </div>
                        <p className="mt-4 text-[11px] text-muted-foreground">Scan with the FitForge in-app camera scanner.</p>
                    </div>
                </div>
            </ModalSheet>

            {/* MODAL 4: AUDIT REFUND CASE */}
            {refundActionOpen && (
                <ModalSheet
                    isOpen={!!refundActionOpen}
                    onClose={() => setRefundActionOpen(null)}
                    title={`Audit Refund Application: REF-${refundActionOpen.id}`}
                    description="Owner-only review of manager refund request. Direct disbursal authority."
                    footer={
                        <div className="flex items-center justify-end gap-2 w-full">
                            <SquircleButton variant="danger" icon={XCircle} onClick={() => setRefundActionOpen(null)}>
                                Reject Refund
                            </SquircleButton>
                            <SquircleButton variant="gold" icon={CheckCircle2} onClick={() => setRefundActionOpen(null)}>
                                Approve & Disburse
                            </SquircleButton>
                        </div>
                    }
                >
                    <div className="space-y-4 text-xs">
                        <div className="p-3 rounded-[14px] bg-muted/40 border border-border space-y-2">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Member:</span>
                                <span className="font-semibold text-foreground">{refundActionOpen.memberName} ({refundActionOpen.memberCode})</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Requested Amount:</span>
                                <span className="font-mono font-bold text-rose-500 text-sm">{refundActionOpen.requestedAmount}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Submitted By:</span>
                                <span>{refundActionOpen.requestedBy}</span>
                            </div>
                        </div>
                        <div>
                            <label className="text-muted-foreground block mb-1">Operational Justification</label>
                            <p className="p-3 rounded-[12px] bg-background border border-border text-foreground leading-relaxed">
                                {refundActionOpen.reason}
                            </p>
                        </div>
                        <div>
                            <label className="text-muted-foreground block mb-1">Owner Audit Note / Decision</label>
                            <textarea placeholder="Document justification for approval or operational reason for rejection..." rows={3} className="w-full rounded-[12px] border border-border bg-background p-2.5 text-foreground" />
                        </div>
                    </div>
                </ModalSheet>
            )}

            {/* MODAL 5: INSPECT MEMBER PROFILE */}
            {selectedMember && (
                <ModalSheet
                    isOpen={!!selectedMember}
                    onClose={() => setSelectedMember(null)}
                    title={`${selectedMember.name} (${selectedMember.code})`}
                    description="Member health notes, biometrics, and active pass telemetry."
                >
                    <div className="space-y-5 text-xs">
                        <div className="flex items-center justify-between p-3 rounded-[14px] bg-muted/30 border border-border">
                            <div>
                                <span className="text-muted-foreground block text-[10px] uppercase font-bold">Current Pass</span>
                                <span className="font-semibold text-foreground text-sm">{selectedMember.plan}</span>
                            </div>
                            <StatusBadge status={selectedMember.status} />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 rounded-[12px] bg-card border border-border">
                                <span className="text-muted-foreground text-[10px] block">Height</span>
                                <span className="font-bold text-foreground font-mono">{selectedMember.height}</span>
                            </div>
                            <div className="p-3 rounded-[12px] bg-card border border-border">
                                <span className="text-muted-foreground text-[10px] block">Weight</span>
                                <span className="font-bold text-foreground font-mono">{selectedMember.weight}</span>
                            </div>
                        </div>

                        <div>
                            <span className="text-muted-foreground block text-[10px] uppercase font-bold mb-1">Medical & Injury Notes</span>
                            <div className="p-3 rounded-[12px] bg-rose-500/5 border border-rose-500/20 text-foreground">
                                {selectedMember.medicalNotes}
                            </div>
                        </div>

                        <div>
                            <span className="text-muted-foreground block text-[10px] uppercase font-bold mb-1">Emergency Contact</span>
                            <div className="p-3 rounded-[12px] bg-muted/30 border border-border text-foreground space-y-1">
                                <div className="font-semibold">{selectedMember.emergencyContact.name}</div>
                                <div className="font-mono text-muted-foreground">{selectedMember.emergencyContact.phone}</div>
                            </div>
                        </div>

                        <div className="pt-2 flex items-center gap-2">
                            <SquircleButton variant="outline" size="sm" className="w-full">Apply Medical Freeze</SquircleButton>
                            <SquircleButton variant="glass" size="sm" className="w-full">Payment History</SquircleButton>
                        </div>
                    </div>
                </ModalSheet>
            )}
        </PortalLayout>
    );
}
