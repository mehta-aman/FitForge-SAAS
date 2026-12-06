import { StatusType } from '@/components/ui/status-badge';

export interface GymData {
    id: number;
    name: string;
    slug: string;
    brand_color: string;
    currency_symbol: string;
    phone?: string;
    email?: string;
    address?: string;
    city?: string;
    state?: string;
    logo_url?: string;
    secondary_logo_url?: string;
    favicon_url?: string;
    description?: string;
    opening_time?: string;
    closing_time?: string;
    custom_domain?: string;
    min_initial_payment_type?: 'percentage' | 'fixed';
    min_initial_payment_val?: number;
    status?: string;
    owner_id?: number;
    qr_token?: string;
}

export interface MemberRecord {
    id: number;
    code: string;
    name: string;
    email: string;
    phone: string;
    plan: string;
    status: StatusType;
    membershipStatus?:
        | 'approved'
        | 'active'
        | 'inactive'
        | 'suspended'
        | 'rejected'
        | 'pending'
        | string;
    userStatus?: string;
    startDate?: string;
    expiryDate: string;
    bookingId?: number;
    bookingNumber?: string;
    packageId?: number;
    requestedPackageId?: number | null;
    applicationNotes?: string | null;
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
    dateOfBirth?: string;
    fitnessGoals?: string;
    assignedTrainer?: {
        id: number;
        name: string;
        phone?: string;
        email?: string;
    } | null;
    emergencyContact: {
        name: string;
        phone: string;
    };
    medicalNotes: string;
}

export interface AttendanceLog {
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

export interface PaymentTransaction {
    id: number;
    bookingId?: number;
    receiptNo: string;
    memberName: string;
    memberCode: string;
    plan: string;
    amount: string;
    rawAmount?: number;
    method: 'Cash' | 'Card' | 'UPI' | 'Bank Transfer';
    date: string;
    status: StatusType;
}

export interface RefundRequest {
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

export interface LostAndFoundItem {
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

export interface MeasurementRecord {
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

export interface PackageItem {
    id: number;
    name: string;
    package_type: string;
    duration_days: number;
    price: number;
    price_formatted?: string;
    description?: string;
    min_initial_required?: number;
    features?: string[] | null;
}

export interface ExerciseItem {
    id: number;
    name: string;
    slug?: string;
    category: string;
    equipment: string;
    muscle_group?: string;
    targetMuscle?: string;
    secondary_muscles?: string[] | null;
    movement_pattern?: string;
    instructions?: string;
    formCue?: string;
    safety_notes?: string;
    difficulty?: string;
    difficulty_level?: string;
    videoUrl?: string;
    video_url?: string;
    thumbnail_url?: string | null;
}

export interface WorkoutRoutineSplit {
    id: number;
    name: string;
    dayOfWeek?: string;
    scheduledDay?: string;
    targetMuscle?: string;
    difficulty?: string;
    durationMinutes?: number;
    exercises: {
        id: number;
        name: string;
        category?: string;
        equipment?: string;
        sets?: number;
        reps?: number;
        targetWeightKg?: number;
        restSeconds?: number;
        formCue?: string;
    }[];
}

export interface LiveDatabase {
    gym: GymData;
    currencySymbol: string;
    myGym?: any;
    counts: {
        totalMembers: number;
        activeFloor: number;
        totalPackages: number;
        revenueMTD: string;
        outstandingDues: string;
        authorizedRefunds: string;
        pendingRefunds: number;
        activeMemberships: number;
        scheduledMemberships: number;
        frozenMemberships: number;
        expiredMemberships: number;
        pendingApplications?: number;
    };
    members: MemberRecord[];
    trainers?: Array<{
        id: number;
        name: string;
        phone?: string;
        email?: string;
    }>;
    attendanceLogs: AttendanceLog[];
    payments: PaymentTransaction[];
    refundRequests: RefundRequest[];
    packages: PackageItem[];
    workouts: any[];
    exercises: ExerciseItem[];
    lostAndFound: LostAndFoundItem[];
    measurements: MeasurementRecord[];
    workoutSplits?: any[];
    activeSplitSlug?: string;
    memberProfile?: {
        member_code?: string;
        first_name?: string | null;
        last_name?: string | null;
        avatar?: string | null;
        active_split_slug?: string | null;
        active_split_id?: number | null;
        emergency_contact_name?: string;
        emergency_contact_phone?: string;
        fitness_goals?: string;
        activity_level?: string | null;
        unit_preference?: string | null;
        medical_conditions?: string;
        height?: string;
        weight?: string;
        target_weight?: string | null;
        target_date?: string | null;
        city?: string | null;
        state?: string | null;
        address?: string | null;
        date_of_birth?: string | null;
        gender?: string | null;
        qr_checkin_token?: string;
    } | null;
    memberPass?: any;
    memberAttendanceSummary?: {
        visitsThisMonth: number;
        lastCheckIn: {
            time: string;
            date: string;
            human: string;
        } | null;
    } | null;
    dayWorkout?: any;
    presetSplits?: any[];
    memberStreak?: {
        current: number;
        longest: number;
        lastActivity: string | null;
    };
    memberNutrition?: {
        weightKg: number;
        heightCm: number;
        bodyFat: number;
        bmr: number;
        tdee: number;
        macros: {
            calories: number;
            proteinGrams: number;
            fatGrams: number;
            carbGrams: number;
            proteinPct: number;
            fatPct: number;
            carbPct: number;
        };
        bmi: number;
        bmiCategory: string;
    };
    memberTasks?: {
        id: number;
        habit_id?: number | null;
        title: string;
        category?: string;
        target_label?: string | null;
        is_completed: boolean;
    }[];
    memberHabits?: {
        id: number;
        title: string;
        category: string;
        target_label?: string | null;
        is_active: boolean;
        sort_order: number;
        completed_30d?: number;
        logged_30d?: number;
        adherence_pct?: number;
    }[];
    memberHabitReport?: {
        weeklyCompletionPct: number;
        monthlyCompletionPct: number;
        totalCompleted30d: number;
        totalLogged30d: number;
        activeHabitsCount: number;
        dailyBreakdown: {
            date: string;
            day: string;
            completed: number;
            total: number;
            pct: number;
        }[];
        habits: {
            id: number;
            title: string;
            category: string;
            target_label?: string | null;
            is_active: boolean;
            sort_order: number;
            completed_30d: number;
            logged_30d: number;
            adherence_pct: number;
        }[];
    } | null;
    weekCheckInDates?: string[];
    todayVolume?: number;
    reconciliation?: {
        totalCollected: string;
        totalPendingDues: string;
        totalAuthorizedRefunds: string;
        netCashflow: string;
        transactionCount: number;
    };
    managers?: { id: number; name: string; email: string }[];
    tenantGyms?: any[];
    canViewGrossFinancials: boolean;
}

export type DashboardRole =
    | 'owner'
    | 'manager'
    | 'trainer'
    | 'member'
    | 'super_admin';
export type DashboardTab =
    | 'overview'
    | 'members'
    | 'memberships'
    | 'attendance'
    | 'fitness'
    | 'exercises'
    | 'staff'
    | 'biometrics'
    | 'finance'
    | 'lostfound'
    | 'profile'
    | 'settings';
