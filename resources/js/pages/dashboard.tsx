import React, { useState, useMemo, useEffect } from 'react';
import { Head, usePage, router } from '@inertiajs/react';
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
    ShieldCheck,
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
    Receipt as ReceiptIcon,
    Scale,
    Tag,
    PackageOpen,
} from 'lucide-react';

interface MemberRecord {
    id: number;
    code: string;
    name: string;
    email: string;
    phone: string;
    plan: string;
    status: StatusType;
    startDate?: string;
    expiryDate: string;
    bookingId?: number;
    bookingNumber?: string;
    packageId?: number;
    paidAmount?: number;
    totalAmount?: number;
    balanceDue?: number;
    isFrozen?: boolean;
    freezeInfo?: {
        id: number;
        startDate: string;
        endDate: string;
        reason?: string;
    } | null;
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
    userId?: number;
    memberCode: string;
    name: string;
    time: string;
    checkInTime?: string;
    checkOutTime?: string | null;
    durationMinutes?: number;
    method: 'qr_scan' | 'kiosk' | 'manual';
    status?: 'active_on_floor' | 'completed';
    passStatus: StatusType;
}

interface PaymentTransaction {
    id: number;
    bookingId?: number;
    receiptNo: string;
    memberName: string;
    memberCode: string;
    plan: string;
    amount: string;
    method: 'Cash' | 'Card' | 'UPI' | 'Bank Transfer';
    date: string;
    status: StatusType;
}

interface RefundRequest {
    id: number;
    bookingId?: number;
    memberName: string;
    memberCode: string;
    plan: string;
    requestedAmount: string;
    rawAmount?: number;
    requestedBy: string;
    assignedTo?: string;
    assignedToUserId?: number | null;
    reason: string;
    date: string;
    status: StatusType;
    reviewNote?: string | null;
}

interface LostAndFoundItem {
    id: number;
    itemName: string;
    category: string;
    description: string | null;
    locationFound: string;
    foundDate: string;
    status: 'found' | 'claimed' | 'disposed';
    reportedBy: string;
    claimedByName: string | null;
    claimedAt: string | null;
}

interface MeasurementRecord {
    id: number;
    userId: number;
    memberName: string;
    weightKg: number;
    heightCm: number;
    bodyFatPercentage: number;
    chestCm: number;
    waistCm: number;
    hipsCm: number;
    armsCm: number;
    thighsCm: number;
    recordedDate: string;
    notes: string | null;
}

export default function Dashboard() {
    const { auth, liveDatabase } = usePage().props as any;
    const initialRole = (auth?.user?.role || 'owner') as 'owner' | 'manager' | 'trainer' | 'member' | 'super_admin';
    const [activeRole, setActiveRole] = useState<'owner' | 'manager' | 'trainer' | 'member' | 'super_admin'>(initialRole);

    // Active Navigation Tab
    const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'memberships' | 'attendance' | 'fitness' | 'finance' | 'lostfound' | 'settings'>('overview');

    // Modals & Sheets
    const [addMemberOpen, setAddMemberOpen] = useState(false);
    const [collectPaymentOpen, setCollectPaymentOpen] = useState(false);
    const [qrPosterOpen, setQrPosterOpen] = useState(false);
    const [refundActionOpen, setRefundActionOpen] = useState<RefundRequest | null>(null);
    const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null);

    // Phase 4: Membership Lifecycle Modals
    const [renewMemberOpen, setRenewMemberOpen] = useState<MemberRecord | null>(null);
    const [freezeMemberOpen, setFreezeMemberOpen] = useState<MemberRecord | null>(null);
    const [createPackageOpen, setCreatePackageOpen] = useState(false);

    // Step 3: Option A Refund Form States
    const [ownerAuditNote, setOwnerAuditNote] = useState('');
    const [isSubmittingRefundAction, setIsSubmittingRefundAction] = useState(false);
    const [requestRefundOpen, setRequestRefundOpen] = useState<{ bookingId: number; memberName: string; maxAmount: number } | null>(null);
    const [refundRequestAmount, setRefundRequestAmount] = useState('');
    const [refundRequestReason, setRefundRequestReason] = useState('');
    const [isSubmittingRefundRequest, setIsSubmittingRefundRequest] = useState(false);

    // Step 5: Lost & Found Form States
    const [addLostFoundOpen, setAddLostFoundOpen] = useState(false);
    const [lostItemName, setLostItemName] = useState('');
    const [lostCategory, setLostCategory] = useState('Electronics');
    const [lostLocation, setLostLocation] = useState('Cardio Deck');
    const [lostDate, setLostDate] = useState(new Date().toISOString().split('T')[0]);
    const [lostDescription, setLostDescription] = useState('');
    const [isSubmittingLost, setIsSubmittingLost] = useState(false);
    const [claimItemOpen, setClaimItemOpen] = useState<LostAndFoundItem | null>(null);
    const [claimantName, setClaimantName] = useState('');
    const [isSubmittingClaim, setIsSubmittingClaim] = useState(false);

    // Step 6: Measurement Form States
    const [addMeasurementOpen, setAddMeasurementOpen] = useState(false);
    const [measureWeight, setMeasureWeight] = useState('80.0');
    const [measureHeight, setMeasureHeight] = useState('178');
    const [measureBodyFat, setMeasureBodyFat] = useState('16.5');
    const [measureChest, setMeasureChest] = useState('106');
    const [measureWaist, setMeasureWaist] = useState('84');
    const [measureHips, setMeasureHips] = useState('100');
    const [measureArms, setMeasureArms] = useState('38');
    const [measureNotes, setMeasureNotes] = useState('Routine progress measurement check.');
    const [isSubmittingMeasurement, setIsSubmittingMeasurement] = useState(false);

    // Attendance Checkout State
    const [checkingOutId, setCheckingOutId] = useState<number | null>(null);

    // Phase 4: Form States
    const [renewPackageId, setRenewPackageId] = useState<string>('');
    const [renewPaidAmount, setRenewPaidAmount] = useState<string>('');
    const [renewMethod, setRenewMethod] = useState<'Cash' | 'Card' | 'UPI' | 'Bank Transfer'>('Cash');
    const [isSubmittingRenew, setIsSubmittingRenew] = useState(false);

    const [freezeStartDate, setFreezeStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [freezeDays, setFreezeDays] = useState('14');
    const [freezeReason, setFreezeReason] = useState('Medical Hold / Travel');
    const [isSubmittingFreeze, setIsSubmittingFreeze] = useState(false);

    // Phase 5: Financial Operations Form States
    const [enrollName, setEnrollName] = useState('');
    const [enrollEmail, setEnrollEmail] = useState('');
    const [enrollPhone, setEnrollPhone] = useState('');
    const [enrollPackageId, setEnrollPackageId] = useState('');
    const [enrollDeposit, setEnrollDeposit] = useState('');
    const [enrollMethod, setEnrollMethod] = useState<'Cash' | 'Card' | 'UPI' | 'Bank Transfer'>('Cash');
    const [isSubmittingEnroll, setIsSubmittingEnroll] = useState(false);

    const [collectBookingId, setCollectBookingId] = useState('');
    const [collectAmount, setCollectAmount] = useState('');
    const [collectMethod, setCollectMethod] = useState<'Cash' | 'Card' | 'UPI' | 'Bank Transfer'>('Cash');
    const [collectNote, setCollectNote] = useState('');
    const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

    const [assignRefundOpen, setAssignRefundOpen] = useState<RefundRequest | null>(null);
    const [assignManagerId, setAssignManagerId] = useState('');
    const [isSubmittingAssign, setIsSubmittingAssign] = useState(false);

    const [pkgName, setPkgName] = useState('');
    const [pkgType, setPkgType] = useState('standard');
    const [pkgDuration, setPkgDuration] = useState('30');
    const [pkgPrice, setPkgPrice] = useState('2500');
    const [pkgDesc, setPkgDesc] = useState('');
    const [isSubmittingPkg, setIsSubmittingPkg] = useState(false);

    const [isUnfreezing, setIsUnfreezing] = useState(false);

    const handleUnfreeze = (bookingId: number) => {
        if (!confirm('Resume membership now? Expiry date will be extended relative to original expiry (Rule A).')) return;
        setIsUnfreezing(true);
        router.post('/api/memberships/unfreeze', {
            booking_id: bookingId,
            reason: 'Staff counter unfreeze action',
        }, {
            onSuccess: () => {
                setIsUnfreezing(false);
                setSelectedMember(null);
            },
            onError: () => setIsUnfreezing(false),
        });
    };

    // OBS-01: Renewal UI Double-Click Debounce & In-Flight Protection
    const handleRenewSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmittingRenew || !renewMemberOpen || !renewPackageId) return;
        setIsSubmittingRenew(true);
        router.post('/api/memberships/renew', {
            user_id: renewMemberOpen.id,
            package_id: Number(renewPackageId),
            paid_amount: renewPaidAmount !== '' ? Number(renewPaidAmount) : undefined,
            payment_method: renewMethod,
        }, {
            onSuccess: () => {
                setIsSubmittingRenew(false);
                setRenewMemberOpen(null);
                setSelectedMember(null);
            },
            onError: () => setIsSubmittingRenew(false),
        });
    };

    // OBS-02: Fast Enrollment with Rule C Initial Partial Deposit
    const handleEnrollSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmittingEnroll || !enrollName || !enrollEmail || !enrollPhone || !enrollPackageId) return;
        setIsSubmittingEnroll(true);
        router.post('/api/members', {
            name: enrollName,
            email: enrollEmail,
            phone: enrollPhone,
            package_id: Number(enrollPackageId),
            paid_amount: enrollDeposit !== '' ? Number(enrollDeposit) : undefined,
            payment_method: enrollMethod,
        }, {
            onSuccess: () => {
                setIsSubmittingEnroll(false);
                setAddMemberOpen(false);
                setEnrollName('');
                setEnrollEmail('');
                setEnrollPhone('');
                setEnrollPackageId('');
                setEnrollDeposit('');
            },
            onError: () => setIsSubmittingEnroll(false),
        });
    };

    // Installment / Dues Collection
    const handleCollectPaymentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmittingPayment || !collectBookingId || !collectAmount) return;
        setIsSubmittingPayment(true);
        router.post('/api/payments', {
            booking_id: Number(collectBookingId),
            amount: Number(collectAmount),
            payment_method: collectMethod,
            note: collectNote || 'Installment collected at counter',
        }, {
            onSuccess: () => {
                setIsSubmittingPayment(false);
                setCollectPaymentOpen(false);
                setCollectBookingId('');
                setCollectAmount('');
                setCollectNote('');
            },
            onError: () => setIsSubmittingPayment(false),
        });
    };

    // Option A: Assign Refund Case to Manager
    const handleAssignRefundSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmittingAssign || !assignRefundOpen || !assignManagerId) return;
        setIsSubmittingAssign(true);
        router.post('/api/refunds/assign', {
            refund_id: assignRefundOpen.id,
            assigned_to_user_id: Number(assignManagerId),
        }, {
            onSuccess: () => {
                setIsSubmittingAssign(false);
                setAssignRefundOpen(null);
                setAssignManagerId('');
            },
            onError: () => setIsSubmittingAssign(false),
        });
    };

    const handleFreezeSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!freezeMemberOpen || !freezeMemberOpen.bookingId) return;
        setIsSubmittingFreeze(true);
        router.post('/api/memberships/freeze', {
            booking_id: freezeMemberOpen.bookingId,
            start_date: freezeStartDate,
            freeze_days: Number(freezeDays),
            reason: freezeReason,
        }, {
            onSuccess: () => {
                setIsSubmittingFreeze(false);
                setFreezeMemberOpen(null);
                setSelectedMember(null);
            },
            onError: () => setIsSubmittingFreeze(false),
        });
    };

    const handleCreatePackageSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!pkgName) return;
        setIsSubmittingPkg(true);
        router.post('/api/packages', {
            package_name: pkgName,
            package_type: pkgType,
            duration_days: Number(pkgDuration),
            price: Number(pkgPrice),
            description: pkgDesc,
        }, {
            onSuccess: () => {
                setIsSubmittingPkg(false);
                setCreatePackageOpen(false);
                setPkgName('');
                setPkgDesc('');
            },
            onError: () => setIsSubmittingPkg(false),
        });
    };

    const handleCheckOutAttendance = (attendanceId: number) => {
        setCheckingOutId(attendanceId);
        router.post('/api/check-out', { attendance_id: attendanceId }, {
            preserveScroll: true,
            onFinish: () => setCheckingOutId(null),
        });
    };

    const handleRefundAction = (action: 'approve' | 'reject' | 'process') => {
        if (!refundActionOpen) return;
        setIsSubmittingRefundAction(true);
        router.post('/api/refunds/action', {
            refund_id: refundActionOpen.id,
            action,
            review_note: ownerAuditNote || (action === 'approve' ? 'Approved by Owner under Option A policy' : 'Rejected after administrative review'),
        }, {
            onSuccess: () => {
                setIsSubmittingRefundAction(false);
                setRefundActionOpen(null);
                setOwnerAuditNote('');
            },
            onError: () => setIsSubmittingRefundAction(false),
        });
    };

    const handleRequestRefundSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!requestRefundOpen || !refundRequestAmount) return;
        setIsSubmittingRefundRequest(true);
        router.post('/api/refunds/request', {
            booking_id: requestRefundOpen.bookingId,
            requested_amount: Number(refundRequestAmount),
            reason: refundRequestReason,
        }, {
            onSuccess: () => {
                setIsSubmittingRefundRequest(false);
                setRequestRefundOpen(null);
                setRefundRequestAmount('');
                setRefundRequestReason('');
            },
            onError: () => setIsSubmittingRefundRequest(false),
        });
    };

    const handleMeasurementSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!measureWeight) return;
        setIsSubmittingMeasurement(true);
        router.post('/api/measurements', {
            weight_kg: Number(measureWeight),
            height_cm: measureHeight ? Number(measureHeight) : undefined,
            body_fat_percentage: measureBodyFat ? Number(measureBodyFat) : undefined,
            chest_cm: measureChest ? Number(measureChest) : undefined,
            waist_cm: measureWaist ? Number(measureWaist) : undefined,
            hips_cm: measureHips ? Number(measureHips) : undefined,
            arms_cm: measureArms ? Number(measureArms) : undefined,
            recorded_date: new Date().toISOString().split('T')[0],
            notes: measureNotes,
        }, {
            onSuccess: () => {
                setIsSubmittingMeasurement(false);
                setAddMeasurementOpen(false);
            },
            onError: () => setIsSubmittingMeasurement(false),
        });
    };

    const handleLostFoundSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!lostItemName || !lostLocation) return;
        setIsSubmittingLost(true);
        router.post('/api/lost-found', {
            item_name: lostItemName,
            category: lostCategory,
            location_found: lostLocation,
            found_date: lostDate,
            description: lostDescription,
        }, {
            onSuccess: () => {
                setIsSubmittingLost(false);
                setAddLostFoundOpen(false);
                setLostItemName('');
                setLostDescription('');
            },
            onError: () => setIsSubmittingLost(false),
        });
    };

    const handleClaimSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!claimItemOpen || !claimantName) return;
        setIsSubmittingClaim(true);
        router.post(`/api/lost-found/${claimItemOpen.id}/claim`, {
            claimed_by_name: claimantName,
        }, {
            onSuccess: () => {
                setIsSubmittingClaim(false);
                setClaimItemOpen(null);
                setClaimantName('');
            },
            onError: () => setIsSubmittingClaim(false),
        });
    };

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
            if (['overview', 'members', 'memberships', 'attendance', 'fitness', 'finance', 'lostfound', 'settings'].includes(hash)) {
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
                    { id: 'lostfound', label: 'Lost & Found', icon: Sparkles },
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
                    { id: 'lostfound', label: 'Lost & Found', icon: Sparkles },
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
                    { id: 'lostfound', label: 'Lost & Found', icon: Sparkles },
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
                    {/* ROLE 1: MEMBER OVERVIEW (Step 8: Member Glass Portal) */}
                    {activeRole === 'member' && (() => {
                        const pass = liveDatabase?.memberPass || {
                            id: 1,
                            bookingNumber: 'FF-77291',
                            status: 'active',
                            planName: 'Elite Annual VIP Pass • 24/7 Floor Access',
                            startDate: '01 Jan 2026',
                            expiryDate: '31 Dec 2026',
                            daysRemaining: 248,
                            paidAmount: 18000,
                            balanceDue: 0,
                            totalAmount: 18000,
                            paymentStatus: 'full',
                            memberCode: 'FF-77291',
                            qrToken: 'QR-CENTRAL-001',
                        };

                        const activeWorkout = liveDatabase?.dayWorkout || memberTodayWorkout;

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                                    {/* Digital Access Pass */}
                                    <GlassCard radius="lg" glow="gold" className="lg:col-span-5 p-6 flex flex-col justify-between space-y-5 bg-gradient-to-b from-amber-500/10 via-background/60 to-background/90 border-amber-500/30">
                                        <div className="flex items-center justify-between">
                                            <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                                                pass.status === 'active'
                                                    ? 'bg-amber-500/20 border border-amber-500/40 text-amber-500'
                                                    : pass.status === 'frozen'
                                                    ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-400'
                                                    : pass.status === 'pending'
                                                    ? 'bg-rose-500/20 border border-rose-500/40 text-rose-400'
                                                    : 'bg-muted border border-border text-muted-foreground'
                                            }`}>
                                                <Sparkles className="h-3 w-3" />
                                                <span>{pass.status === 'active' ? 'Active Pass' : pass.status === 'frozen' ? 'Pass Frozen' : pass.status === 'pending' ? 'Pending Deposit' : 'Pass Expired'}</span>
                                            </div>
                                            <span className="font-mono text-xs font-bold text-muted-foreground">{pass.memberCode}</span>
                                        </div>

                                        <div className="flex flex-col items-center text-center my-2 space-y-3">
                                            <div className="p-4 rounded-[22px] bg-slate-950 border-2 border-amber-500/40 shadow-xl shadow-amber-500/10 relative group">
                                                <QrCode className="h-32 w-32 text-amber-400" />
                                                <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-slate-950/90 rounded-[20px] transition-opacity text-[10px] font-mono text-amber-300 font-bold px-2 text-center">
                                                    {pass.qrToken}
                                                </span>
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-black text-foreground font-mono">{auth?.user?.name || 'Member Athlete'}</h3>
                                                <p className="text-xs text-muted-foreground">{pass.planName}</p>
                                                <p className="text-[11px] text-muted-foreground font-mono mt-0.5">Valid until: {pass.expiryDate}</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/80 text-center">
                                            <div className="p-2.5 rounded-[12px] bg-muted/40">
                                                <div className="text-xl font-black font-mono text-emerald-500">{pass.daysRemaining}</div>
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

                                        <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                                            <SquircleButton variant="gold" size="sm" className="w-full text-xs" icon={QrCode} onClick={() => window.open('/kiosk', '_blank')}>
                                                Scan Door Pass
                                            </SquircleButton>
                                            <a href={`/receipt/${pass.id}/pdf`} target="_blank" rel="noreferrer" className="w-full sm:w-auto">
                                                <SquircleButton variant="outline" size="sm" className="w-full text-xs border-white/15" icon={Printer}>
                                                    PDF Receipt
                                                </SquircleButton>
                                            </a>
                                        </div>
                                    </GlassCard>

                                    {/* Today's Workout Split & Logger */}
                                    <GlassCard radius="lg" className="lg:col-span-7 p-6 flex flex-col justify-between space-y-5">
                                        <div className="flex items-center justify-between border-b border-border/80 pb-3">
                                            <div>
                                                <div className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                                                    <Dumbbell className="h-3.5 w-3.5" />
                                                    <span>{activeWorkout.day ? `${activeWorkout.day} Split` : 'Today’s Routine'} • {activeWorkout.splitName}</span>
                                                </div>
                                                <h3 className="text-lg font-black text-foreground mt-0.5">{activeWorkout.focus}</h3>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-xs font-mono font-bold text-emerald-500">
                                                    {Object.values(completedSets).filter(Boolean).length} / {activeWorkout.exercises.length} Completed
                                                </span>
                                                <div className="text-[10px] text-muted-foreground">Est. {activeWorkout.duration}</div>
                                            </div>
                                        </div>

                                        <div className="space-y-2.5">
                                            {activeWorkout.exercises.map((ex: any) => {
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
                                                                    {ex.sets} • Target: {ex.weight}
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
                                            <span className="text-muted-foreground">Coach Tip: Rest 60-90s between compound movements for maximum ATP resynthesis.</span>
                                            <SquircleButton variant="glass" size="sm" icon={CheckSquare} onClick={() => alert('Workout session saved to athlete ledger!')}>
                                                Log Workout
                                            </SquircleButton>
                                        </div>
                                    </GlassCard>
                                </div>
                            </div>
                        );
                    })()}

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
                            <h2 className="text-lg font-bold text-foreground">Tiered Membership Packages & Lifecycle Engine</h2>
                            <p className="text-xs text-muted-foreground">Configured pricing tiers, duration options, early chained renewals (Rule B), and medical freezes (Rule A).</p>
                        </div>
                        <SquircleButton variant="gold" size="sm" icon={Plus} onClick={() => setCreatePackageOpen(true)}>
                            Create New Package
                        </SquircleButton>
                    </div>

                    {/* Phase 4 Lifecycle State Counters */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <KpiWidget 
                            title="Active Passes" 
                            value={String(liveDatabase?.counts?.activeMemberships ?? 0)} 
                            icon={CheckCircle2} 
                            accent="gold" 
                            description="Access granted & active" 
                        />
                        <KpiWidget 
                            title="Scheduled Renewals" 
                            value={String(liveDatabase?.counts?.scheduledMemberships ?? 0)} 
                            icon={Clock} 
                            accent="cyan" 
                            description="Chained future start date (Rule B)" 
                        />
                        <KpiWidget 
                            title="Frozen Holds" 
                            value={String(liveDatabase?.counts?.frozenMemberships ?? 0)} 
                            icon={RefreshCw} 
                            accent="neutral" 
                            description="Medical / vacation hold (Rule A)" 
                        />
                        <KpiWidget 
                            title="Expired Passes" 
                            value={String(liveDatabase?.counts?.expiredMemberships ?? 0)} 
                            icon={XCircle} 
                            accent="rose" 
                            description="Pending renewal action" 
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {(liveDatabase?.packages && liveDatabase.packages.length > 0 ? liveDatabase.packages : [
                            { id: 1, package_name: 'Basic Monthly Pass', price: 2500, duration_days: 30, package_type: 'standard', description: 'Strength & Conditioning — Unlimited floor access.' },
                            { id: 2, package_name: 'Premium Quarterly Pass', price: 6500, duration_days: 90, package_type: 'crossfit', description: 'CrossFit & Cardio — Unlimited floor and scanner access.' },
                            { id: 3, package_name: 'Elite Annual Pass', price: 18000, duration_days: 365, package_type: 'vip', description: 'All Access VIP — Full amenity access + locker.' },
                        ]).map((pkg: any) => (
                            <GlassCard key={pkg.id} radius="lg" glow="gold" className="p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                        {pkg.package_type || 'Standard'}
                                    </span>
                                    <span className="text-xs text-muted-foreground font-mono">{pkg.duration_days} Days</span>
                                </div>
                                <h3 className="text-xl font-extrabold text-foreground">{pkg.package_name}</h3>
                                <div className="text-3xl font-black text-foreground font-mono">₹{Number(pkg.price).toLocaleString()}</div>
                                <p className="text-xs text-muted-foreground">{pkg.description || 'Full floor and scanner access.'}</p>
                                <div className="pt-2 flex items-center gap-2">
                                    <SquircleButton variant="glass" size="sm" className="w-full">Edit Tier</SquircleButton>
                                    <SquircleButton variant="outline" size="sm">Rule Settings</SquircleButton>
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
                        <KpiWidget title="Live Floor Headcount" value={String(liveDatabase?.counts?.activeFloor ?? liveDatabase?.attendanceLogs?.filter((a: any) => a.status === 'active_on_floor')?.length ?? 2)} icon={Users} accent="cyan" description="Currently active on floor" />
                        <KpiWidget title="Peak Hour Rate" value="6:00 - 8:30 PM" icon={Clock} accent="neutral" description="Historical peak load" />
                        <KpiWidget title="Scanner Cooldown" value="10 Mins" icon={Shield} accent="gold" description="Atomic anti-double-tap guard" />
                    </div>

                    <DataTable headers={['Member', 'Member Code', 'Check-In', 'Session / Duration', 'Access Method', 'Floor Status', 'Action']}>
                        {attendanceStream.map((log) => (
                            <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3.5 font-semibold text-foreground">{log.name}</td>
                                <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">{log.memberCode}</td>
                                <td className="px-5 py-3.5 text-xs text-foreground font-mono">{log.checkInTime || log.time}</td>
                                <td className="px-5 py-3.5 text-xs text-foreground font-mono">
                                    {log.checkOutTime ? (
                                        <span className="text-muted-foreground">{log.checkOutTime} ({log.durationMinutes}m)</span>
                                    ) : (
                                        <span className="text-sky-500 font-bold">On Floor ({log.durationMinutes || 1}m)</span>
                                    )}
                                </td>
                                <td className="px-5 py-3.5 text-xs capitalize">{log.method.replace('_', ' ')}</td>
                                <td className="px-5 py-3.5">
                                    {log.status === 'active_on_floor' ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                                            <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-ping" />
                                            Active on Floor
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                            Completed
                                        </span>
                                    )}
                                </td>
                                <td className="px-5 py-3.5">
                                    {log.status === 'active_on_floor' ? (
                                        <SquircleButton
                                            variant="glass"
                                            size="sm"
                                            className="text-xs text-rose-400 hover:text-rose-300 border-rose-500/30"
                                            disabled={checkingOutId === log.id}
                                            onClick={() => handleCheckOutAttendance(log.id)}
                                        >
                                            {checkingOutId === log.id ? 'Checking Out...' : 'Check Out'}
                                        </SquircleButton>
                                    ) : (
                                        <span className="text-xs text-muted-foreground font-mono">—</span>
                                    )}
                                </td>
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

                    {/* Parity with profile.php: Body Measurements & Anthropometric Ledger */}
                    <div className="space-y-4 pt-6 border-t border-border">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                            <div>
                                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <Scale className="h-4 w-4 text-amber-500" />
                                    <span>Body Measurements & Anthropometric Ledger</span>
                                </h3>
                                <p className="text-xs text-muted-foreground">Historical body weight, circumferences, and body fat tracking (Parity with profile.php).</p>
                            </div>
                            <SquircleButton variant="gold" size="sm" icon={Plus} onClick={() => setAddMeasurementOpen(true)}>
                                Log New Measurement
                            </SquircleButton>
                        </div>

                        <DataTable headers={['Date', 'Athlete', 'Weight (kg)', 'Body Fat %', 'Waist (cm)', 'Chest (cm)', 'Arms (cm)', 'Notes']}>
                            {(liveDatabase?.measurements && liveDatabase.measurements.length > 0 ? liveDatabase.measurements : [
                                { id: 1, recordedDate: '2026-11-10', memberName: 'Sarah Connor', weightKg: 82.5, bodyFatPercentage: 16.2, waistCm: 84.0, chestCm: 107.5, armsCm: 38.5, notes: 'Great 2.5kg drop; waist down 4cm.' },
                                { id: 2, recordedDate: '2026-10-10', memberName: 'Sarah Connor', weightKg: 85.0, bodyFatPercentage: 18.5, waistCm: 88.0, chestCm: 106.0, armsCm: 37.5, notes: 'Baseline measurement at enrollment.' },
                            ]).map((m: any) => (
                                <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                                    <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">{m.recordedDate}</td>
                                    <td className="px-5 py-3.5 font-semibold text-foreground">{m.memberName}</td>
                                    <td className="px-5 py-3.5 font-mono font-bold text-xs text-amber-500">{m.weightKg} kg</td>
                                    <td className="px-5 py-3.5 font-mono text-xs text-foreground">{m.bodyFatPercentage ? `${m.bodyFatPercentage}%` : '—'}</td>
                                    <td className="px-5 py-3.5 font-mono text-xs text-foreground">{m.waistCm ? `${m.waistCm} cm` : '—'}</td>
                                    <td className="px-5 py-3.5 font-mono text-xs text-foreground">{m.chestCm ? `${m.chestCm} cm` : '—'}</td>
                                    <td className="px-5 py-3.5 font-mono text-xs text-foreground">{m.armsCm ? `${m.armsCm} cm` : '—'}</td>
                                    <td className="px-5 py-3.5 text-xs text-muted-foreground max-w-xs truncate">{m.notes || '—'}</td>
                                </tr>
                            ))}
                        </DataTable>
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

                            {/* Financial Reconciliation Status (Owner Audit) */}
                            {liveDatabase?.reconciliation && (
                                <div className="p-4 rounded-[16px] bg-emerald-500/10 border border-emerald-500/20 text-foreground flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 rounded-[12px] bg-emerald-500/20 text-emerald-500">
                                            <ShieldCheck className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                                                <span>Option A Financial Invariant Reconciled</span>
                                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                All <strong className="text-foreground">{liveDatabase.reconciliation.total_bookings_audited}</strong> active membership ledgers satisfy <code className="text-emerald-400 font-mono text-[11px]">paid_amount + balance_due = total_amount</code> with zero balance discrepancies.
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs font-mono font-bold bg-background/80 px-3 py-1.5 rounded-[10px] border border-border">
                                        <span className="text-muted-foreground">Discrepancies:</span>
                                        <span className="text-emerald-500">{liveDatabase.reconciliation.discrepancies_count}</span>
                                    </div>
                                </div>
                            )}

                            {/* Section 1: Itemized Payment Ledger */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-bold text-foreground">Itemized Transaction Ledger</h3>
                                <DataTable headers={['Receipt #', 'Member', 'Plan', 'Amount', 'Method', 'Date', 'Status', 'Official Receipt']}>
                                    {paymentLedger.map((tx) => (
                                        <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-400">{tx.receiptNo}</td>
                                            <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{tx.memberName}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{tx.plan}</td>
                                            <td className="px-5 py-3.5 font-mono font-bold text-xs text-foreground">{tx.amount}</td>
                                            <td className="px-5 py-3.5 text-xs">{tx.method}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{tx.date}</td>
                                            <td className="px-5 py-3.5"><StatusBadge status={tx.status} /></td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-1.5">
                                                    <SquircleButton
                                                        variant="glass"
                                                        size="sm"
                                                        icon={ReceiptIcon}
                                                        onClick={() => window.open(`/receipt/${tx.bookingId || 1}`, '_blank')}
                                                    >
                                                        View
                                                    </SquircleButton>
                                                    <a href={`/receipt/${tx.bookingId || 1}/pdf`} target="_blank" rel="noreferrer">
                                                        <SquircleButton
                                                            variant="outline"
                                                            size="sm"
                                                            icon={Download}
                                                            title="Download Official PDF"
                                                        >
                                                            PDF
                                                        </SquircleButton>
                                                    </a>
                                                </div>
                                            </td>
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
                                <DataTable headers={['Case ID', 'Member', 'Plan', 'Refund Amount', 'Submitted By', 'Assigned Manager', 'Operational Reason', 'Status', 'Action']}>
                                    {refundQueue.map((rf) => (
                                        <tr key={rf.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="px-5 py-3.5 font-mono text-xs font-bold">REF-{rf.id}</td>
                                            <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{rf.memberName}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.plan}</td>
                                            <td className="px-5 py-3.5 font-mono font-bold text-xs text-rose-500">{rf.requestedAmount}</td>
                                            <td className="px-5 py-3.5 text-xs text-muted-foreground">{rf.requestedBy}</td>
                                            <td className="px-5 py-3.5 text-xs">
                                                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    rf.assignedTo && rf.assignedTo !== 'Unassigned' 
                                                        ? 'bg-sky-500/10 text-sky-500 border border-sky-500/20' 
                                                        : 'bg-muted text-muted-foreground'
                                                }`}>
                                                    {rf.assignedTo || 'Unassigned'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-xs text-foreground max-w-xs truncate">{rf.reason}</td>
                                            <td className="px-5 py-3.5"><StatusBadge status={rf.status} /></td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-1.5">
                                                    {rf.status === 'pending' ? (
                                                        <>
                                                            <SquircleButton variant="gold" size="sm" onClick={() => setRefundActionOpen(rf)}>
                                                                Audit Case
                                                            </SquircleButton>
                                                            <SquircleButton variant="glass" size="sm" onClick={() => setAssignRefundOpen(rf)}>
                                                                Assign
                                                            </SquircleButton>
                                                        </>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground font-semibold">Processed</span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </DataTable>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* TAB: LOST & FOUND HUB (PARITY WITH lost-found.php) */}
            {activeTab === 'lostfound' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                                <Sparkles className="h-5 w-5 text-amber-500" />
                                <span>Gym Floor Lost & Found Hub</span>
                            </h2>
                            <p className="text-xs text-muted-foreground">Log turned-in items, search reported possessions, and verify owner return signatures.</p>
                        </div>
                        <SquircleButton variant="gold" size="sm" icon={Plus} onClick={() => setAddLostFoundOpen(true)}>
                            Report Found Item
                        </SquircleButton>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <KpiWidget title="Total Items Logged" value={String(liveDatabase?.lostAndFound?.length ?? 2)} icon={Sparkles} accent="gold" description="Reported in facility" />
                        <KpiWidget title="Awaiting Owner" value={String(liveDatabase?.lostAndFound?.filter((i: any) => i.status === 'found')?.length ?? 1)} icon={Clock} accent="cyan" description="Secured at front desk" />
                        <KpiWidget title="Reunited / Claimed" value={String(liveDatabase?.lostAndFound?.filter((i: any) => i.status === 'claimed')?.length ?? 1)} icon={CheckCircle2} accent="neutral" description="Returned to owner" />
                    </div>

                    <DataTable headers={['Item', 'Category', 'Location Found', 'Date Reported', 'Turned In By', 'Status', 'Action']}>
                        {(liveDatabase?.lostAndFound && liveDatabase.lostAndFound.length > 0 ? liveDatabase.lostAndFound : [
                            { id: 1, itemName: 'Fitbit Charge 5 Black Band', category: 'Electronics', locationFound: 'Cardio Deck Treadmill 4', foundDate: '2026-11-09', status: 'found', reportedBy: 'Front Desk Staff', claimedByName: null },
                            { id: 2, itemName: 'Nike 700ml Gym Shaker Bottle', category: 'Accessories', locationFound: "Men's Locker Room", foundDate: '2026-11-06', status: 'claimed', reportedBy: 'Pooja Sharma', claimedByName: 'Deepak Joshi' },
                        ]).map((item: any) => (
                            <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                                <td className="px-5 py-3.5 font-semibold text-foreground">
                                    {item.itemName}
                                    {item.description && <div className="text-[11px] text-muted-foreground font-normal">{item.description}</div>}
                                </td>
                                <td className="px-5 py-3.5">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-muted border border-border text-foreground">
                                        {item.category}
                                    </span>
                                </td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">{item.locationFound}</td>
                                <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">{item.foundDate}</td>
                                <td className="px-5 py-3.5 text-xs text-muted-foreground">{item.reportedBy}</td>
                                <td className="px-5 py-3.5">
                                    {item.status === 'claimed' ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                            Claimed by {item.claimedByName || 'Owner'}
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                            Unclaimed / At Desk
                                        </span>
                                    )}
                                </td>
                                <td className="px-5 py-3.5">
                                    {item.status === 'found' ? (
                                        <SquircleButton
                                            variant="glass"
                                            size="sm"
                                            className="text-xs"
                                            onClick={() => {
                                                setClaimItemOpen(item);
                                                setClaimantName('');
                                            }}
                                        >
                                            Claim Item
                                        </SquircleButton>
                                    ) : (
                                        <span className="text-xs font-mono text-muted-foreground">Reunited</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </DataTable>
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

            {/* MODAL 1: ADD NEW MEMBER SHEET (WITH RULE C PARTIAL DEPOSIT - OBS-02) */}
            <ModalSheet
                isOpen={addMemberOpen}
                onClose={() => setAddMemberOpen(false)}
                title="Register New Gym Member"
                description="Creates global user credentials, tenant membership pivot, member profile, and initial deposit."
                footer={
                    <div className="flex items-center justify-end gap-2 w-full">
                        <SquircleButton variant="ghost" onClick={() => setAddMemberOpen(false)}>Cancel</SquircleButton>
                        <SquircleButton 
                            variant="gold" 
                            icon={Check} 
                            disabled={isSubmittingEnroll}
                            onClick={handleEnrollSubmit}
                        >
                            {isSubmittingEnroll ? 'Registering...' : 'Register & Issue Pass'}
                        </SquircleButton>
                    </div>
                }
            >
                <form onSubmit={handleEnrollSubmit} className="space-y-4 text-xs">
                    <div>
                        <label className="text-muted-foreground block mb-1">Full Legal Name *</label>
                        <input 
                            type="text" 
                            required
                            value={enrollName}
                            onChange={(e) => setEnrollName(e.target.value)}
                            placeholder="e.g. Aman Mehta" 
                            className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" 
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="text-muted-foreground block mb-1">Email Address *</label>
                            <input 
                                type="email" 
                                required
                                value={enrollEmail}
                                onChange={(e) => setEnrollEmail(e.target.value)}
                                placeholder="member@example.com" 
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" 
                            />
                        </div>
                        <div>
                            <label className="text-muted-foreground block mb-1">Mobile Phone *</label>
                            <input 
                                type="tel" 
                                required
                                value={enrollPhone}
                                onChange={(e) => setEnrollPhone(e.target.value)}
                                placeholder="+91 98765 43210" 
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" 
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-muted-foreground block mb-1">Select Membership Plan *</label>
                        <select 
                            required
                            value={enrollPackageId}
                            onChange={(e) => {
                                setEnrollPackageId(e.target.value);
                                const selected = (liveDatabase?.packages || []).find((p: any) => p.id === Number(e.target.value));
                                if (selected) {
                                    setEnrollDeposit(String(selected.price));
                                }
                            }}
                            className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground"
                        >
                            <option value="">-- Choose Membership Package --</option>
                            {(liveDatabase?.packages || []).map((pkg: any) => (
                                <option key={pkg.id} value={pkg.id}>
                                    {pkg.package_name} — ₹{Number(pkg.price).toLocaleString()} ({pkg.duration_days} Days)
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Rule C Initial Partial Deposit Guidance & Balance Due Display */}
                    {enrollPackageId && (
                        <div className="p-3.5 rounded-[14px] bg-muted/40 border border-border space-y-2">
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-muted-foreground">Package Net Total:</span>
                                <span className="font-mono font-bold text-foreground">
                                    ₹{Number((liveDatabase?.packages || []).find((p: any) => p.id === Number(enrollPackageId))?.price || 0).toLocaleString()}
                                </span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-muted-foreground">Rule C Policy Requirement:</span>
                                <span className="font-semibold text-amber-500">
                                    Min 50% Deposit (₹{Math.round(Number((liveDatabase?.packages || []).find((p: any) => p.id === Number(enrollPackageId))?.price || 0) * 0.5).toLocaleString()})
                                </span>
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1 font-semibold">Initial Collected Deposit (₹)</label>
                                <input 
                                    type="number" 
                                    value={enrollDeposit}
                                    onChange={(e) => setEnrollDeposit(e.target.value)}
                                    className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground" 
                                />
                            </div>
                            <div className="flex justify-between items-center text-xs pt-1 border-t border-border">
                                <span className="text-muted-foreground">Calculated Remaining Balance Due:</span>
                                <span className="font-mono font-bold text-rose-500">
                                    ₹{Math.max(0, Number((liveDatabase?.packages || []).find((p: any) => p.id === Number(enrollPackageId))?.price || 0) - (Number(enrollDeposit) || 0)).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="text-muted-foreground block mb-1">Deposit Payment Method</label>
                        <div className="grid grid-cols-4 gap-2">
                            {(['Cash', 'UPI', 'Card', 'Bank Transfer'] as const).map((m) => (
                                <button 
                                    key={m} 
                                    type="button" 
                                    onClick={() => setEnrollMethod(m)}
                                    className={`py-2 rounded-[10px] border text-xs font-semibold transition-all ${
                                        enrollMethod === m 
                                            ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-bold' 
                                            : 'border-border bg-muted/30 text-foreground hover:bg-muted'
                                    }`}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>
                </form>
            </ModalSheet>

            {/* MODAL 2: COLLECT MEMBER PAYMENT SHEET */}
            <ModalSheet
                isOpen={collectPaymentOpen}
                onClose={() => setCollectPaymentOpen(false)}
                title="Collect Member Payment"
                description="Logs installment or full cash collection into immutable financial ledger."
                footer={
                    <div className="flex items-center justify-end gap-2 w-full">
                        <SquircleButton variant="ghost" onClick={() => setCollectPaymentOpen(false)}>Cancel</SquircleButton>
                        <SquircleButton 
                            variant="cyan" 
                            icon={Check} 
                            disabled={isSubmittingPayment}
                            onClick={handleCollectPaymentSubmit}
                        >
                            {isSubmittingPayment ? 'Logging...' : 'Confirm Receipt'}
                        </SquircleButton>
                    </div>
                }
            >
                <form onSubmit={handleCollectPaymentSubmit} className="space-y-4 text-xs">
                    <div>
                        <label className="text-muted-foreground block mb-1">Select Member & Membership Pass *</label>
                        <select 
                            required
                            value={collectBookingId}
                            onChange={(e) => {
                                setCollectBookingId(e.target.value);
                                const selectedMember = (liveDatabase?.members || []).find((m: any) => m.bookingId === Number(e.target.value));
                                if (selectedMember && selectedMember.balanceDue) {
                                    setCollectAmount(String(selectedMember.balanceDue));
                                }
                            }}
                            className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground"
                        >
                            <option value="">-- Choose Member with Booking --</option>
                            {(liveDatabase?.members || []).map((m: any) => (
                                <option key={m.id} value={m.bookingId || m.id}>
                                    {m.name} ({m.code}) &mdash; {m.plan}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Payment Amount (₹) *</label>
                        <input 
                            type="number" 
                            required
                            value={collectAmount}
                            onChange={(e) => setCollectAmount(e.target.value)}
                            placeholder="Enter payment amount" 
                            className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground" 
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Payment Method</label>
                        <div className="grid grid-cols-4 gap-2">
                            {(['Cash', 'UPI', 'Card', 'Bank Transfer'] as const).map((m) => (
                                <button 
                                    key={m} 
                                    type="button" 
                                    onClick={() => setCollectMethod(m)}
                                    className={`py-2 rounded-[10px] border text-xs font-semibold transition-all ${
                                        collectMethod === m 
                                            ? 'border-cyan-500 bg-cyan-500/10 text-cyan-500 font-bold' 
                                            : 'border-border bg-muted/30 text-foreground hover:bg-muted'
                                    }`}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1">Transaction Note</label>
                        <input 
                            type="text" 
                            value={collectNote}
                            onChange={(e) => setCollectNote(e.target.value)}
                            placeholder="Counter installment payment / UPI Ref No." 
                            className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground" 
                        />
                    </div>
                </form>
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
                        <h3 className="text-lg font-black tracking-tight text-foreground font-mono uppercase">
                            {liveDatabase?.gym?.name || 'FITFORGE CENTRAL CLUB'}
                        </h3>
                        <p className="text-xs text-muted-foreground mb-4">Official Front Desk QR Check-In Station</p>
                        <div className="h-48 w-48 rounded-[18px] bg-white p-3 flex items-center justify-center shadow-lg">
                            {/* Vector QR with Real Tenant Token */}
                            <div className="h-full w-full border-4 border-slate-950 rounded-[12px] flex flex-col items-center justify-center gap-1">
                                <QrCode className="h-28 w-28 text-slate-950" />
                                <span className="text-[9px] font-mono font-bold text-slate-950 tracking-tighter">
                                    {liveDatabase?.gym?.qr_token || 'GYM-QR-CENTRAL-001'}
                                </span>
                            </div>
                        </div>
                        <p className="mt-4 text-[11px] text-muted-foreground">Scan with your smartphone camera or reception kiosk.</p>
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
                            <SquircleButton
                                variant="danger"
                                icon={XCircle}
                                disabled={isSubmittingRefundAction}
                                onClick={() => handleRefundAction('reject')}
                            >
                                Reject Refund
                            </SquircleButton>
                            <SquircleButton
                                variant="gold"
                                icon={CheckCircle2}
                                disabled={isSubmittingRefundAction}
                                onClick={() => handleRefundAction('approve')}
                            >
                                {isSubmittingRefundAction ? 'Processing...' : 'Approve & Adjust Ledger'}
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
                            <textarea
                                value={ownerAuditNote}
                                onChange={(e) => setOwnerAuditNote(e.target.value)}
                                placeholder="Document justification for approval or operational reason for rejection..."
                                rows={3}
                                className="w-full rounded-[12px] border border-border bg-background p-2.5 text-foreground"
                            />
                        </div>
                    </div>
                </ModalSheet>
            )}

            {/* MODAL 4B: OPTION A ASSIGN REFUND TO MANAGER */}
            {assignRefundOpen && (
                <ModalSheet
                    isOpen={!!assignRefundOpen}
                    onClose={() => setAssignRefundOpen(null)}
                    title={`Assign Refund Investigation: REF-${assignRefundOpen.id}`}
                    description="Option A Delegation: Assign this specific case to an authorized manager for investigation."
                    footer={
                        <div className="flex items-center justify-end gap-2 w-full">
                            <SquircleButton variant="ghost" onClick={() => setAssignRefundOpen(null)}>Cancel</SquircleButton>
                            <SquircleButton 
                                variant="gold" 
                                icon={Check} 
                                disabled={isSubmittingAssign || !assignManagerId}
                                onClick={handleAssignRefundSubmit}
                            >
                                {isSubmittingAssign ? 'Assigning...' : 'Assign Case'}
                            </SquircleButton>
                        </div>
                    }
                >
                    <form onSubmit={handleAssignRefundSubmit} className="space-y-4 text-xs">
                        <div className="p-3 rounded-[12px] bg-muted/40 border border-border space-y-1">
                            <div className="text-muted-foreground">Member: <strong className="text-foreground">{assignRefundOpen.memberName} ({assignRefundOpen.memberCode})</strong></div>
                            <div className="text-muted-foreground">Requested Amount: <strong className="text-rose-500 font-mono">{assignRefundOpen.requestedAmount}</strong></div>
                            <div className="text-muted-foreground">Reason: <span className="text-foreground">{assignRefundOpen.reason}</span></div>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Select Floor Manager</label>
                            <select 
                                required
                                value={assignManagerId}
                                onChange={(e) => setAssignManagerId(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground"
                            >
                                <option value="">-- Choose Authorized Manager --</option>
                                {(liveDatabase?.managers || []).map((mgr: any) => (
                                    <option key={mgr.id} value={mgr.id}>
                                        {mgr.name} ({mgr.email})
                                    </option>
                                ))}
                            </select>
                            <span className="text-[10px] text-muted-foreground block mt-1">
                                Under Option A, this manager will receive case-specific access to inspect this refund and its official receipt.
                            </span>
                        </div>
                    </form>
                </ModalSheet>
            )}

            {/* MODAL 5: INSPECT MEMBER PROFILE & LIFECYCLE TELEMETRY */}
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
                                <span className="text-[11px] font-mono text-muted-foreground block">
                                    Expires: {selectedMember.expiryDate}
                                </span>
                            </div>
                            <StatusBadge status={selectedMember.status} />
                        </div>

                        {/* Phase 4: Lifecycle Banner & State Alert */}
                        {selectedMember.status === 'frozen' && (
                            <div className="p-3.5 rounded-[12px] bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold flex items-center gap-1.5">
                                        <RefreshCw className="h-4 w-4" /> Medical / Vacation Hold Active
                                    </span>
                                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-500/20">Rule A</span>
                                </div>
                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                    Upon resumption, membership expiration date will be automatically extended by the exact duration of this hold.
                                </p>
                                {selectedMember.freezeInfo && (
                                    <div className="text-[10px] font-mono p-2 rounded-[8px] bg-background/50 border border-border space-y-0.5">
                                        <div>Hold Period: {selectedMember.freezeInfo.startDate} to {selectedMember.freezeInfo.endDate}</div>
                                        <div>Reason: {selectedMember.freezeInfo.reason || 'Medical / Travel'}</div>
                                    </div>
                                )}
                                <div className="pt-1">
                                    <SquircleButton 
                                        variant="gold" 
                                        size="sm" 
                                        className="w-full" 
                                        icon={RefreshCw}
                                        disabled={isUnfreezing}
                                        onClick={() => selectedMember.bookingId && handleUnfreeze(selectedMember.bookingId)}
                                    >
                                        {isUnfreezing ? 'Resuming Pass...' : 'Resume / Unfreeze Membership (Rule A)'}
                                    </SquircleButton>
                                </div>
                            </div>
                        )}

                        {selectedMember.status === 'scheduled' && (
                            <div className="p-3.5 rounded-[12px] bg-sky-500/10 border border-sky-500/30 text-sky-600 dark:text-sky-400 space-y-1">
                                <div className="font-bold flex items-center gap-1.5">
                                    <Clock className="h-4 w-4" /> Chained Early Renewal Scheduled (Rule B)
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    This pass starts automatically on <strong className="text-foreground">{selectedMember.startDate}</strong> (one calendar day after the active pass expires). Zero paid days are lost.
                                </p>
                            </div>
                        )}

                        {selectedMember.status === 'expired' && (
                            <div className="p-3.5 rounded-[12px] bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 space-y-2">
                                <div className="font-bold flex items-center gap-1.5">
                                    <XCircle className="h-4 w-4" /> Membership Expired
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Pass expired on {selectedMember.expiryDate}. Floor kiosk access is currently denied.
                                </p>
                                <SquircleButton 
                                    variant="gold" 
                                    size="sm" 
                                    className="w-full" 
                                    icon={Sparkles}
                                    onClick={() => {
                                        setRenewMemberOpen(selectedMember);
                                        setRenewPackageId(String(selectedMember.packageId || (liveDatabase?.packages?.[0]?.id || 1)));
                                    }}
                                >
                                    Renew Membership Now
                                </SquircleButton>
                            </div>
                        )}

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

                        {/* Lifecycle Action Buttons */}
                        {selectedMember.status === 'active' && (
                            <div className="pt-2 grid grid-cols-2 gap-2">
                                <SquircleButton 
                                    variant="gold" 
                                    size="sm" 
                                    icon={Sparkles}
                                    onClick={() => {
                                        setRenewMemberOpen(selectedMember);
                                        setRenewPackageId(String(selectedMember.packageId || (liveDatabase?.packages?.[0]?.id || 1)));
                                    }}
                                >
                                    Early Renew (Rule B)
                                </SquircleButton>
                                <SquircleButton 
                                    variant="outline" 
                                    size="sm" 
                                    icon={Clock}
                                    onClick={() => {
                                        setFreezeMemberOpen(selectedMember);
                                    }}
                                >
                                    Freeze Hold (Rule A)
                                </SquircleButton>
                            </div>
                        )}

                        {/* Financial Receipt & Refund Actions */}
                        {selectedMember.bookingId && (
                            <div className="pt-2 grid grid-cols-2 gap-2 border-t border-border">
                                <SquircleButton
                                    variant="glass"
                                    size="sm"
                                    icon={ReceiptIcon}
                                    onClick={() => window.open(`/receipt/${selectedMember.bookingId}`, '_blank')}
                                >
                                    Tax Receipt
                                </SquircleButton>
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    className="text-rose-400 hover:text-rose-300 border-rose-500/30"
                                    onClick={() => {
                                        setRequestRefundOpen({
                                            bookingId: selectedMember.bookingId!,
                                            memberName: selectedMember.name,
                                            maxAmount: selectedMember.paidAmount || 1000,
                                        });
                                        setRefundRequestAmount(String(selectedMember.paidAmount || 1000));
                                    }}
                                >
                                    Request Refund
                                </SquircleButton>
                            </div>
                        )}
                    </div>
                </ModalSheet>
            )}

            {/* MODAL 6: EARLY RENEW MEMBERSHIP PASS (RULE B) */}
            {renewMemberOpen && (
                <ModalSheet
                    isOpen={!!renewMemberOpen}
                    onClose={() => setRenewMemberOpen(null)}
                    title={`Early Renew Membership: ${renewMemberOpen.name}`}
                    description="Implements Rule B: Chained start date guarantees zero lost days."
                    footer={
                        <div className="flex items-center justify-end gap-2 w-full">
                            <SquircleButton variant="ghost" onClick={() => setRenewMemberOpen(null)}>Cancel</SquircleButton>
                            <SquircleButton 
                                variant="gold" 
                                icon={Sparkles} 
                                disabled={isSubmittingRenew}
                                onClick={handleRenewSubmit}
                            >
                                {isSubmittingRenew ? 'Processing...' : 'Confirm Chained Renewal'}
                            </SquircleButton>
                        </div>
                    }
                >
                    <form onSubmit={handleRenewSubmit} className="space-y-4 text-xs">
                        <div className="p-3 rounded-[12px] bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 space-y-1">
                            <div className="font-bold flex items-center gap-1.5">
                                <Sparkles className="h-4 w-4" /> Rule B Protection
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Active pass expires on <strong className="text-foreground">{renewMemberOpen.expiryDate}</strong>. The renewal pass will automatically be scheduled to activate on the very next calendar day.
                            </p>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Select Renewal Package</label>
                            <select 
                                value={renewPackageId} 
                                onChange={(e) => setRenewPackageId(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground font-semibold"
                            >
                                {(liveDatabase?.packages || []).map((pkg: any) => (
                                    <option key={pkg.id} value={pkg.id}>
                                        {pkg.package_name} — ₹{Number(pkg.price).toLocaleString()} ({pkg.duration_days} Days)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Initial Payment Amount (₹) [Rule C Threshold]</label>
                            <input 
                                type="number" 
                                placeholder="Leave empty for full package price"
                                value={renewPaidAmount}
                                onChange={(e) => setRenewPaidAmount(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground" 
                            />
                            <span className="text-[10px] text-muted-foreground block mt-1">Minimum 50% deposit required for instant active authorization.</span>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Payment Method</label>
                            <div className="grid grid-cols-4 gap-2">
                                {(['Cash', 'UPI', 'Card', 'Bank Transfer'] as const).map((m) => (
                                    <button 
                                        key={m} 
                                        type="button" 
                                        onClick={() => setRenewMethod(m)}
                                        className={`py-2 rounded-[10px] border text-xs font-semibold transition-all ${
                                            renewMethod === m 
                                                ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-bold' 
                                                : 'border-border bg-muted/30 text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </form>
                </ModalSheet>
            )}

            {/* MODAL 7: MEDICAL / VACATION FREEZE PASS (RULE A) */}
            {freezeMemberOpen && (
                <ModalSheet
                    isOpen={!!freezeMemberOpen}
                    onClose={() => setFreezeMemberOpen(null)}
                    title={`Apply Membership Hold: ${freezeMemberOpen.name}`}
                    description="Implements Rule A: Freezes pass and extends expiration by exact hold days upon resumption."
                    footer={
                        <div className="flex items-center justify-end gap-2 w-full">
                            <SquircleButton variant="ghost" onClick={() => setFreezeMemberOpen(null)}>Cancel</SquircleButton>
                            <SquircleButton 
                                variant="gold" 
                                icon={Clock} 
                                disabled={isSubmittingFreeze}
                                onClick={handleFreezeSubmit}
                            >
                                {isSubmittingFreeze ? 'Freezing...' : 'Apply Membership Freeze'}
                            </SquircleButton>
                        </div>
                    }
                >
                    <form onSubmit={handleFreezeSubmit} className="space-y-4 text-xs">
                        <div className="p-3 rounded-[12px] bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 space-y-1">
                            <div className="font-bold flex items-center gap-1.5">
                                <Clock className="h-4 w-4" /> Rule A Guarantee
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                The member will not lose any active days. Upon unfreezing, the expiration date ({freezeMemberOpen.expiryDate}) will be pushed forward by the calculated hold duration.
                            </p>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Freeze Effective Start Date</label>
                            <input 
                                type="date" 
                                value={freezeStartDate}
                                onChange={(e) => setFreezeStartDate(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground font-mono" 
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Requested Duration (Days)</label>
                            <input 
                                type="number" 
                                min="1" 
                                max="180" 
                                value={freezeDays}
                                onChange={(e) => setFreezeDays(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-foreground font-bold" 
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Operational / Medical Reason</label>
                            <textarea 
                                rows={3} 
                                value={freezeReason}
                                onChange={(e) => setFreezeReason(e.target.value)}
                                placeholder="Document reason (e.g. Orthopedic surgery, travel, relocation)..."
                                className="w-full rounded-[12px] border border-border bg-background p-2.5 text-foreground" 
                            />
                        </div>
                    </form>
                </ModalSheet>
            )}

            {/* MODAL 8: CREATE MEMBERSHIP PACKAGE */}
            <ModalSheet
                isOpen={createPackageOpen}
                onClose={() => setCreatePackageOpen(false)}
                title="Create Tiered Membership Package"
                description="Configure pricing, duration, and access privileges for new member signups."
                footer={
                    <div className="flex items-center justify-end gap-2 w-full">
                        <SquircleButton variant="ghost" onClick={() => setCreatePackageOpen(false)}>Cancel</SquircleButton>
                        <SquircleButton 
                            variant="gold" 
                            icon={Plus} 
                            disabled={isSubmittingPkg}
                            onClick={handleCreatePackageSubmit}
                        >
                            {isSubmittingPkg ? 'Creating...' : 'Publish Package'}
                        </SquircleButton>
                    </div>
                }
            >
                <form onSubmit={handleCreatePackageSubmit} className="space-y-4 text-xs">
                    <div>
                        <label className="text-muted-foreground block mb-1">Package Name</label>
                        <input 
                            type="text" 
                            placeholder="e.g. Student Semester Pass" 
                            value={pkgName}
                            onChange={(e) => setPkgName(e.target.value)}
                            className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground font-semibold" 
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-muted-foreground block mb-1">Package Type</label>
                            <select 
                                value={pkgType}
                                onChange={(e) => setPkgType(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground"
                            >
                                <option value="standard">Standard</option>
                                <option value="vip">VIP All-Access</option>
                                <option value="crossfit">CrossFit</option>
                                <option value="student">Student</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-muted-foreground block mb-1">Duration (Days)</label>
                            <input 
                                type="number" 
                                min="1" 
                                value={pkgDuration}
                                onChange={(e) => setPkgDuration(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-foreground font-bold" 
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-muted-foreground block mb-1">Price (₹)</label>
                        <input 
                            type="number" 
                            min="0" 
                            value={pkgPrice}
                            onChange={(e) => setPkgPrice(e.target.value)}
                            className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground" 
                        />
                    </div>

                    <div>
                        <label className="text-muted-foreground block mb-1">Description & Privileges</label>
                        <textarea 
                            rows={3} 
                            value={pkgDesc}
                            onChange={(e) => setPkgDesc(e.target.value)}
                            placeholder="Included amenities, locker privileges, trainer sessions..."
                            className="w-full rounded-[12px] border border-border bg-background p-2.5 text-foreground" 
                        />
                    </div>
                </form>
            </ModalSheet>

            {/* MODAL 9: REQUEST REFUND APPLICATION */}
            {requestRefundOpen && (
                <ModalSheet
                    isOpen={!!requestRefundOpen}
                    onClose={() => setRequestRefundOpen(null)}
                    title={`Request Refund: ${requestRefundOpen.memberName}`}
                    description="Submit membership refund case for Owner evaluation under Option A policy."
                    footer={
                        <div className="flex items-center justify-end gap-2 w-full">
                            <SquircleButton variant="ghost" onClick={() => setRequestRefundOpen(null)}>Cancel</SquircleButton>
                            <SquircleButton
                                variant="gold"
                                icon={CreditCard}
                                disabled={isSubmittingRefundRequest}
                                onClick={handleRequestRefundSubmit}
                            >
                                {isSubmittingRefundRequest ? 'Submitting...' : 'Submit Refund Case'}
                            </SquircleButton>
                        </div>
                    }
                >
                    <form onSubmit={handleRequestRefundSubmit} className="space-y-4 text-xs">
                        <div className="p-3 rounded-[12px] bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 space-y-1">
                            <div className="font-bold flex items-center gap-1.5">
                                <Shield className="h-4 w-4" /> Option A Governance Notice
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                All refunds must be audited and authorized by an executive gym owner. Requested amount cannot exceed the verified paid balance of ₹{requestRefundOpen.maxAmount.toLocaleString()}.
                            </p>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Refund Amount (₹)</label>
                            <input
                                type="number"
                                min="1"
                                max={requestRefundOpen.maxAmount}
                                value={refundRequestAmount}
                                onChange={(e) => setRefundRequestAmount(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground"
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Reason for Refund Application</label>
                            <textarea
                                rows={3}
                                value={refundRequestReason}
                                onChange={(e) => setRefundRequestReason(e.target.value)}
                                placeholder="State member medical reason, relocation, or administrative cause..."
                                className="w-full rounded-[12px] border border-border bg-background p-2.5 text-foreground"
                                required
                            />
                        </div>
                    </form>
                </ModalSheet>
            )}

            {/* MODAL 10: LOG BODY MEASUREMENT RECORD */}
            {addMeasurementOpen && (
                <ModalSheet
                    isOpen={addMeasurementOpen}
                    onClose={() => setAddMeasurementOpen(false)}
                    title="Log Anthropometric Measurement"
                    description="Record weight, circumferences, and body fat percentage (Parity with profile.php)."
                    footer={
                        <div className="flex items-center justify-end gap-2 w-full">
                            <SquircleButton variant="ghost" onClick={() => setAddMeasurementOpen(false)}>Cancel</SquircleButton>
                            <SquircleButton
                                variant="gold"
                                icon={Scale}
                                disabled={isSubmittingMeasurement}
                                onClick={handleMeasurementSubmit}
                            >
                                {isSubmittingMeasurement ? 'Saving...' : 'Save Measurement'}
                            </SquircleButton>
                        </div>
                    }
                >
                    <form onSubmit={handleMeasurementSubmit} className="space-y-4 text-xs">
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="text-muted-foreground block mb-1">Weight (kg)*</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="20"
                                    max="350"
                                    value={measureWeight}
                                    onChange={(e) => setMeasureWeight(e.target.value)}
                                    className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono font-bold text-foreground"
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1">Height (cm)</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    value={measureHeight}
                                    onChange={(e) => setMeasureHeight(e.target.value)}
                                    className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-foreground"
                                />
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1">Body Fat %</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={measureBodyFat}
                                    onChange={(e) => setMeasureBodyFat(e.target.value)}
                                    className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-foreground"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div>
                                <label className="text-muted-foreground block mb-1">Waist (cm)</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    value={measureWaist}
                                    onChange={(e) => setMeasureWaist(e.target.value)}
                                    className="w-full rounded-[10px] border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
                                />
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1">Chest (cm)</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    value={measureChest}
                                    onChange={(e) => setMeasureChest(e.target.value)}
                                    className="w-full rounded-[10px] border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
                                />
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1">Hips (cm)</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    value={measureHips}
                                    onChange={(e) => setMeasureHips(e.target.value)}
                                    className="w-full rounded-[10px] border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
                                />
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1">Arms (cm)</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    value={measureArms}
                                    onChange={(e) => setMeasureArms(e.target.value)}
                                    className="w-full rounded-[10px] border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Physique Notes & Observations</label>
                            <textarea
                                rows={2}
                                value={measureNotes}
                                onChange={(e) => setMeasureNotes(e.target.value)}
                                placeholder="Diet adherence, caliper pinches, trainer comments..."
                                className="w-full rounded-[12px] border border-border bg-background p-2.5 text-foreground"
                            />
                        </div>
                    </form>
                </ModalSheet>
            )}

            {/* MODAL 11: REPORT LOST OR FOUND ITEM */}
            {addLostFoundOpen && (
                <ModalSheet
                    isOpen={addLostFoundOpen}
                    onClose={() => setAddLostFoundOpen(false)}
                    title="Report Found Item to Front Desk"
                    description="Log misplaced belongings found on gym floor or locker rooms (Parity with lost-found.php)."
                    footer={
                        <div className="flex items-center justify-end gap-2 w-full">
                            <SquircleButton variant="ghost" onClick={() => setAddLostFoundOpen(false)}>Cancel</SquircleButton>
                            <SquircleButton
                                variant="gold"
                                icon={Sparkles}
                                disabled={isSubmittingLost}
                                onClick={handleLostFoundSubmit}
                            >
                                {isSubmittingLost ? 'Publishing...' : 'Log Item'}
                            </SquircleButton>
                        </div>
                    }
                >
                    <form onSubmit={handleLostFoundSubmit} className="space-y-4 text-xs">
                        <div>
                            <label className="text-muted-foreground block mb-1">Item Name*</label>
                            <input
                                type="text"
                                placeholder="e.g. Apple Watch Series 8, Black Nike Bottle"
                                value={lostItemName}
                                onChange={(e) => setLostItemName(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-semibold text-foreground"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-muted-foreground block mb-1">Category</label>
                                <select
                                    value={lostCategory}
                                    onChange={(e) => setLostCategory(e.target.value)}
                                    className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground"
                                >
                                    <option value="Electronics">Electronics</option>
                                    <option value="Accessories">Accessories</option>
                                    <option value="Apparel">Apparel & Footwear</option>
                                    <option value="Shaker Bottle">Shaker Bottle</option>
                                    <option value="Keys & Wallet">Keys & Wallet</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-muted-foreground block mb-1">Location Found*</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Cardio Deck Treadmill 4"
                                    value={lostLocation}
                                    onChange={(e) => setLostLocation(e.target.value)}
                                    className="w-full rounded-[12px] border border-border bg-background px-3 py-2 text-foreground"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Date Found</label>
                            <input
                                type="date"
                                value={lostDate}
                                onChange={(e) => setLostDate(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-mono text-foreground"
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Description & Distinguishing Features</label>
                            <textarea
                                rows={2}
                                value={lostDescription}
                                onChange={(e) => setLostDescription(e.target.value)}
                                placeholder="Color, scratches, brands, lock combination if any..."
                                className="w-full rounded-[12px] border border-border bg-background p-2.5 text-foreground"
                            />
                        </div>
                    </form>
                </ModalSheet>
            )}

            {/* MODAL 12: CLAIM LOST & FOUND ITEM */}
            {claimItemOpen && (
                <ModalSheet
                    isOpen={!!claimItemOpen}
                    onClose={() => setClaimItemOpen(null)}
                    title={`Claim Belonging: ${claimItemOpen.itemName}`}
                    description="Verify member identity and sign off on returned item handover."
                    footer={
                        <div className="flex items-center justify-end gap-2 w-full">
                            <SquircleButton variant="ghost" onClick={() => setClaimItemOpen(null)}>Cancel</SquircleButton>
                            <SquircleButton
                                variant="gold"
                                icon={CheckCircle2}
                                disabled={isSubmittingClaim}
                                onClick={handleClaimSubmit}
                            >
                                {isSubmittingClaim ? 'Handing Over...' : 'Confirm Handover & Reunited'}
                            </SquircleButton>
                        </div>
                    }
                >
                    <form onSubmit={handleClaimSubmit} className="space-y-4 text-xs">
                        <div className="p-3 rounded-[12px] bg-muted/40 border border-border space-y-1">
                            <div className="font-semibold text-foreground">{claimItemOpen.itemName}</div>
                            <div className="text-[11px] text-muted-foreground">Found at: {claimItemOpen.locationFound} on {claimItemOpen.foundDate}</div>
                        </div>

                        <div>
                            <label className="text-muted-foreground block mb-1">Owner / Claimant Full Name*</label>
                            <input
                                type="text"
                                placeholder="e.g. Deepak Joshi"
                                value={claimantName}
                                onChange={(e) => setClaimantName(e.target.value)}
                                className="w-full rounded-[12px] border border-border bg-background px-3 py-2 font-semibold text-foreground"
                                required
                            />
                        </div>
                    </form>
                </ModalSheet>
            )}
        </PortalLayout>
    );
}
