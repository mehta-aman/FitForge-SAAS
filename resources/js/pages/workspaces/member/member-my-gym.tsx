import React, { useState, useMemo } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { GymLogo } from '@/components/gym-logo';
import { router } from '@inertiajs/react';
import {
    Building2,
    ShieldCheck,
    MapPin,
    Phone,
    Mail,
    Clock,
    Calendar,
    CreditCard,
    QrCode,
    Sparkles,
    Search,
    ArrowRight,
    CheckCircle2,
    AlertCircle,
    X,
    Check,
    Dumbbell,
    SlidersHorizontal,
    Layers,
    ChevronRight,
    ExternalLink,
    AlertTriangle,
} from 'lucide-react';
import type { LiveDatabase } from '@/types/dashboard';

interface MemberMyGymProps {
    liveDatabase: LiveDatabase;
    auth: any;
    onNavigateTab?: (tab: string) => void;
}

export function MemberMyGym({ liveDatabase, auth, onNavigateTab }: MemberMyGymProps) {
    const myGymData = liveDatabase?.myGym || {};
    const approvedGym = myGymData?.approved_gym || (liveDatabase?.gym ? {
        id: liveDatabase.gym.id,
        name: liveDatabase.gym.name,
        slug: liveDatabase.gym.slug,
        logo_url: liveDatabase.gym.logo_url,
        brand_color: liveDatabase.gym.brand_color || '#F01824',
        address: liveDatabase.gym.address || 'Main Athletic Facility',
        city: liveDatabase.gym.city || 'Central Hub',
        state: liveDatabase.gym.state || 'Metropolitan',
        phone: liveDatabase.gym.phone || '+91 11 4455 6677',
        email: liveDatabase.gym.email || `contact@${liveDatabase.gym.slug}.fitforge.com`,
        description: liveDatabase.gym.description || 'Premier athletic training facility featuring professional strength, cardio, and conditioning equipment.',
        opening_time: liveDatabase.gym.opening_time || '05:30:00',
        closing_time: liveDatabase.gym.closing_time || '22:30:00',
        currency_symbol: liveDatabase.gym.currency_symbol || '₹',
        amenities: [
            'Cardio & Functional Training Zone',
            'Olympic Free Weights & Barbells',
            'Contactless QR Entry Station',
            'Locker Rooms, Steam & Private Showers',
            'Certified Strength Coaches',
        ],
    } : null);

    const activeMembership = myGymData?.active_membership || (liveDatabase?.memberPass ? {
        id: 1,
        booking_number: liveDatabase.memberPass.bookingNumber || 'BKG-ACTIVE',
        package_name: liveDatabase.memberPass.planName || 'Active Membership Pass',
        package_type: liveDatabase.memberPass.planType || 'Standard',
        duration_days: 30,
        price: 0,
        price_formatted: '',
        start_date: liveDatabase.memberPass.startDate || 'Current',
        expire_date: liveDatabase.memberPass.expireDate || 'Active',
        days_remaining: liveDatabase.memberPass.daysRemaining ?? 30,
        payment_status: liveDatabase.memberPass.paymentStatus || 'full',
        status: 'active',
        member_code: liveDatabase.memberProfile?.member_code || 'FF-10001',
        qr_checkin_token: liveDatabase.memberProfile?.qr_checkin_token || 'QR-FITFORGE',
    } : null);

    const pendingRequests = myGymData?.pending_requests || [];
    const gymPackages = myGymData?.gym_packages || liveDatabase?.packages || [];
    const allGyms = myGymData?.all_gyms || [];

    // Active View Mode: 'mygym' | 'directory'
    const [viewMode, setViewMode] = useState<'mygym' | 'directory'>(
        approvedGym ? 'mygym' : (pendingRequests.length > 0 ? 'mygym' : 'directory')
    );

    // Directory Search & Filter
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCity, setSelectedCity] = useState('all');

    // Join Request Modal
    const [selectedGymForRequest, setSelectedGymForRequest] = useState<any | null>(null);
    const [selectedPackageId, setSelectedPackageId] = useState<string>('');
    const [preferredStartDate, setPreferredStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [requestNotes, setRequestNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [requestSuccessMsg, setRequestSuccessMsg] = useState<string | null>(null);

    // Unique cities from all gyms
    const cities = useMemo(() => {
        const set = new Set<string>();
        allGyms.forEach((g: any) => {
            if (g.city) set.add(g.city);
        });
        return Array.from(set);
    }, [allGyms]);

    // Filtered gyms
    const filteredGyms = useMemo(() => {
        return allGyms.filter((g: any) => {
            const matchesSearch =
                g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (g.city && g.city.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (g.address && g.address.toLowerCase().includes(searchQuery.toLowerCase()));

            const matchesCity = selectedCity === 'all' || g.city === selectedCity;

            return matchesSearch && matchesCity;
        });
    }, [allGyms, searchQuery, selectedCity]);

    // Handle Request to Join Submission
    const handleOpenJoinModal = (gym: any) => {
        setSelectedGymForRequest(gym);
        setSelectedPackageId(gym.packages?.[0]?.id ? String(gym.packages[0].id) : '');
        setRequestNotes('');
        setRequestSuccessMsg(null);
    };

    const handleSubmitJoinRequest = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedGymForRequest) return;

        setIsSubmitting(true);
        router.post(`/api/member/gyms/${selectedGymForRequest.id}/request-join`, {
            package_id: selectedPackageId ? Number(selectedPackageId) : null,
            preferred_start_date: preferredStartDate,
            notes: requestNotes,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setRequestSuccessMsg(`Your membership request has been sent to ${selectedGymForRequest.name}! Management will review and assign your plan.`);
                setTimeout(() => {
                    setSelectedGymForRequest(null);
                    setViewMode('mygym');
                    router.reload();
                }, 1800);
            },
            onError: (errors) => {
                setIsSubmitting(false);
                alert(Object.values(errors)[0] || 'Unable to submit request. Please try again.');
            },
        });
    };

    // Handle Cancel Pending Request
    const handleCancelRequest = (gymId: number, gymName: string) => {
        if (!confirm(`Are you sure you want to withdraw your membership application for ${gymName}?`)) return;

        router.post(`/api/member/gyms/${gymId}/cancel-request`, {}, {
            onSuccess: () => {
                router.reload();
            },
        });
    };

    const user = auth?.user;

    return (
        <div className="space-y-8 animate-in fade-in duration-300">
            {/* Top Header & View Mode Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-6">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-red/10 text-brand-red border border-brand-red/20">
                            <Building2 className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-brand-red font-mono">
                            FitForge Facility Network
                        </span>
                    </div>
                    <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground font-mono">
                        {viewMode === 'mygym' && approvedGym ? approvedGym.name : 'My Gym & Facility Network'}
                    </h1>
                    <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                        {approvedGym
                            ? 'Your official registered athletic club, membership pass telemetry, and facility schedule.'
                            : 'Explore registered training facilities near you, compare membership packages, and submit your join request.'}
                    </p>
                </div>

                {/* View Switcher Tabs */}
                <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center rounded-xl border border-border p-1 bg-muted/30">
                        <button
                            type="button"
                            onClick={() => setViewMode('mygym')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                                viewMode === 'mygym'
                                    ? 'bg-background text-foreground shadow-xs font-bold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Building2 className="h-3.5 w-3.5" />
                            <span>My Facility</span>
                            {approvedGym && (
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            )}
                            {!approvedGym && pendingRequests.length > 0 && (
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setViewMode('directory')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                                viewMode === 'directory'
                                    ? 'bg-background text-foreground shadow-xs font-bold'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Search className="h-3.5 w-3.5" />
                            <span>Find a Gym ({allGyms.length})</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* VIEW 1: MY REGISTERED & APPROVED FACILITY */}
            {viewMode === 'mygym' && approvedGym && (
                <div className="space-y-6">
                    {/* Facility Hero Banner Card */}
                    <GlassCard className="p-6 sm:p-8 relative overflow-hidden border border-border/80 shadow-md">
                        {/* Decorative Top Accent */}
                        <div
                            className="absolute top-0 left-0 right-0 h-1.5"
                            style={{ backgroundColor: approvedGym.brand_color || '#F01824' }}
                        />

                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                            {/* Left Facility Info */}
                            <div className="space-y-4 max-w-2xl">
                                <div className="flex items-center gap-3.5">
                                    <GymLogo
                                        gym={approvedGym}
                                        size="lg"
                                        rounded="2xl"
                                        className="shadow-md"
                                    />

                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground font-mono">
                                                {approvedGym.name}
                                            </h2>
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 uppercase">
                                                <CheckCircle2 className="h-3 w-3" /> Approved Facility
                                            </span>
                                        </div>
                                        <p className="text-xs text-muted-foreground font-mono mt-0.5 flex items-center gap-1.5">
                                            <span>{approvedGym.slug}.fitforge.com</span>
                                            <span>&middot;</span>
                                            <span>Member since {approvedGym.joined_at || 'Recently'}</span>
                                        </p>
                                    </div>
                                </div>

                                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                    {approvedGym.description}
                                </p>

                                {/* Facility Metadata Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                                    <div className="p-3 rounded-xl bg-muted/40 border border-border/60 flex items-start gap-2.5">
                                        <MapPin className="h-4 w-4 text-brand-red shrink-0 mt-0.5" />
                                        <div>
                                            <div className="font-semibold text-foreground">Facility Address</div>
                                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                                {approvedGym.address}, {approvedGym.city} {approvedGym.state}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-3 rounded-xl bg-muted/40 border border-border/60 flex items-start gap-2.5">
                                        <Clock className="h-4 w-4 text-brand-red shrink-0 mt-0.5" />
                                        <div>
                                            <div className="font-semibold text-foreground">Facility Hours</div>
                                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                                {approvedGym.opening_time} – {approvedGym.closing_time}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-3 rounded-xl bg-muted/40 border border-border/60 flex items-start gap-2.5">
                                        <Phone className="h-4 w-4 text-brand-red shrink-0 mt-0.5" />
                                        <div>
                                            <div className="font-semibold text-foreground">Front Desk Reception</div>
                                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                                {approvedGym.phone}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Amenities Chips */}
                                <div className="pt-2">
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                                        Included Facility Amenities
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {approvedGym.amenities?.map((amenity: string, i: number) => (
                                            <span
                                                key={i}
                                                className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-muted/60 border border-border text-foreground flex items-center gap-1.5"
                                            >
                                                <Check className="h-3 w-3 text-emerald-500" />
                                                <span>{amenity}</span>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Right Active Membership Pass Card */}
                            {activeMembership && (
                                <div className="w-full lg:w-80 shrink-0">
                                    <div className="rounded-2xl border-2 border-brand-red/30 bg-gradient-to-br from-card via-card to-brand-red/5 p-5 shadow-lg space-y-4">
                                        <div className="flex items-center justify-between border-b border-border/80 pb-3">
                                            <div className="flex items-center gap-2">
                                                <GymLogo gym={approvedGym} size="xs" rounded="md" />
                                                <span className="font-mono text-xs font-black tracking-wider uppercase text-foreground">
                                                    ATHLETE PASS
                                                </span>
                                            </div>
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500/15 text-emerald-500 uppercase border border-emerald-500/30">
                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                                                ACTIVE
                                            </span>
                                        </div>

                                        <div className="space-y-1">
                                            <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                                                Assigned Training Plan
                                            </div>
                                            <h3 className="text-lg font-black text-foreground font-mono leading-tight">
                                                {activeMembership.package_name}
                                            </h3>
                                            <p className="text-xs text-muted-foreground font-mono">
                                                Booking Ref: {activeMembership.booking_number}
                                            </p>
                                        </div>

                                        {/* Pass Telemetry Details */}
                                        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                                            <div className="p-2 rounded-lg bg-muted/40 border border-border/50">
                                                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Valid Until</span>
                                                <span className="font-semibold text-foreground">{activeMembership.expire_date}</span>
                                            </div>
                                            <div className="p-2 rounded-lg bg-muted/40 border border-border/50">
                                                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Days Left</span>
                                                <span className="font-bold text-brand-red font-mono">{activeMembership.days_remaining} Days</span>
                                            </div>
                                        </div>

                                        {/* Reception Check-In QR Token */}
                                        <div className="text-center pt-2 border-t border-border/80 space-y-2">
                                            <div className="flex justify-center p-3 rounded-xl bg-white border border-border shadow-xs max-w-[140px] mx-auto">
                                                {activeMembership.qr_checkin_token ? (
                                                    <img
                                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(activeMembership.qr_checkin_token)}`}
                                                        alt="Check-in QR Code"
                                                        className="size-28 object-contain"
                                                    />
                                                ) : (
                                                    <QrCode className="size-28 text-slate-900" />
                                                )}
                                            </div>
                                            <div className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                                                Pass Code: {activeMembership.member_code}
                                            </div>
                                            <p className="text-[10px] text-muted-foreground leading-tight">
                                                Scan at front desk terminal to record floor attendance
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </GlassCard>

                    {/* Available Packages at this Gym */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Layers className="h-4 w-4 text-brand-red" />
                                <span>{approvedGym.name} Membership Packages</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => setViewMode('directory')}
                                className="text-xs font-semibold text-brand-red hover:underline flex items-center gap-1 cursor-pointer"
                            >
                                <span>Explore Other Facilities</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {gymPackages.map((pkg: any) => (
                                <GlassCard key={pkg.id} className="p-5 flex flex-col justify-between space-y-4 hover:border-brand-red/40 transition-all">
                                    <div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-muted text-foreground border border-border">
                                                {pkg.package_type || 'Standard Plan'}
                                            </span>
                                            <span className="text-xs font-mono text-muted-foreground">
                                                {pkg.duration_days} Days Access
                                            </span>
                                        </div>

                                        <h4 className="text-base font-bold text-foreground mt-2 font-mono">
                                            {pkg.name || pkg.package_name}
                                        </h4>

                                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                            {pkg.description || 'Full facility access, functional zone, and locker amenities.'}
                                        </p>
                                    </div>

                                    <div className="pt-3 border-t border-border/80 flex items-baseline justify-between">
                                        <div>
                                            <span className="text-xl font-black text-foreground font-mono">
                                                {pkg.price_formatted || `₹${Number(pkg.price).toFixed(2)}`}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground ml-1">/ term</span>
                                        </div>

                                        {activeMembership?.package_name === (pkg.name || pkg.package_name) ? (
                                            <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                                                <CheckCircle2 className="h-3.5 w-3.5" /> Current Plan
                                            </span>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">Available at Counter</span>
                                        )}
                                    </div>
                                </GlassCard>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW 2: PENDING APPLICATION STATUS (When member is awaiting gym approval) */}
            {viewMode === 'mygym' && !approvedGym && pendingRequests.length > 0 && (
                <div className="space-y-6">
                    {pendingRequests.map((req: any) => (
                        <GlassCard
                            key={req.gym_id}
                            className="p-6 sm:p-8 border-2 border-amber-500/40 bg-gradient-to-br from-card via-card to-amber-500/5 shadow-lg relative overflow-hidden"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="h-12 w-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
                                            <Clock className="h-6 w-6 animate-pulse" />
                                        </div>

                                        <div>
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/30 mb-1">
                                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping" />
                                                Membership Request Under Review
                                            </span>
                                            <h2 className="text-xl sm:text-2xl font-black text-foreground font-mono">
                                                {req.gym_name}
                                            </h2>
                                        </div>
                                    </div>

                                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 leading-relaxed max-w-2xl space-y-2">
                                        <p>
                                            <strong>Application Status:</strong> Your request to join <strong>{req.gym_name}</strong> was submitted on <strong>{req.requested_at || 'Today'}</strong>.
                                        </p>
                                        <p>
                                            The gym's management and reception desk are currently reviewing your profile. Once accepted, they will assign your training plan, issue your digital entry pass, and your facility portal will unlock automatically.
                                        </p>
                                    </div>

                                    {/* Request Summary */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                                        <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase block">Preferred Plan</span>
                                            <span className="font-semibold text-foreground">
                                                {req.package ? `${req.package.name} (${req.package.price_formatted})` : 'General Membership Inquiry'}
                                            </span>
                                        </div>

                                        <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase block">Facility Location</span>
                                            <span className="font-semibold text-foreground">
                                                {req.city}, {req.state || 'India'}
                                            </span>
                                        </div>

                                        <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase block">Reception Contact</span>
                                            <span className="font-semibold text-foreground">
                                                {req.phone || req.email || 'Reception Desk'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex flex-col gap-2 shrink-0 sm:self-center">
                                    <button
                                        type="button"
                                        onClick={() => handleCancelRequest(req.gym_id, req.gym_name)}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-all cursor-pointer text-center"
                                    >
                                        Withdraw Application
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setViewMode('directory')}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold text-foreground bg-muted hover:bg-muted/80 border border-border transition-all cursor-pointer text-center"
                                    >
                                        Browse Other Gyms
                                    </button>
                                </div>
                            </div>
                        </GlassCard>
                    ))}
                </div>
            )}

            {/* VIEW 3: NO GYM LINKED STATE (Empty state prompting directory exploration) */}
            {viewMode === 'mygym' && !approvedGym && pendingRequests.length === 0 && (
                <GlassCard className="p-10 text-center space-y-6 border-dashed border-border/80">
                    <div className="h-16 w-16 rounded-3xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red mx-auto shadow-sm">
                        <Building2 className="h-8 w-8" />
                    </div>

                    <div className="max-w-md mx-auto space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-foreground font-mono">
                            You Are Not Registered with a Gym Yet
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground">
                            Connect your profile to a FitForge partner facility to activate your digital check-in pass, schedule coaching sessions, and receive customized workout routines.
                        </p>
                    </div>

                    <SquircleButton
                        variant="primary"
                        size="md"
                        icon={Search}
                        onClick={() => setViewMode('directory')}
                        className="font-bold"
                    >
                        Find and Join a Gym Near You
                    </SquircleButton>
                </GlassCard>
            )}

            {/* VIEW 4: GYM DIRECTORY / FIND A GYM */}
            {viewMode === 'directory' && (
                <div className="space-y-6">
                    {/* Search & City Filter Bar */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by gym name, city, or neighborhood..."
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-border text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand-red/40"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* City Filter Pills */}
                        {cities.length > 0 && (
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCity('all')}
                                    className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                        selectedCity === 'all'
                                            ? 'bg-brand-red text-white font-bold shadow-xs'
                                            : 'bg-card border border-border text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    All Cities
                                </button>
                                {cities.map((city) => (
                                    <button
                                        key={city}
                                        type="button"
                                        onClick={() => setSelectedCity(city)}
                                        className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                            selectedCity === city
                                                ? 'bg-brand-red text-white font-bold shadow-xs'
                                                : 'bg-card border border-border text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {city}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Gyms Grid */}
                    {filteredGyms.length === 0 ? (
                        <GlassCard className="p-8 text-center space-y-3">
                            <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto" />
                            <p className="text-sm font-semibold text-foreground">No gyms found matching your query.</p>
                            <p className="text-xs text-muted-foreground">Try clearing your search terms or selecting 'All Cities'.</p>
                        </GlassCard>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {filteredGyms.map((gym: any) => {
                                const isCurrentApproved = approvedGym && Number(approvedGym.id) === Number(gym.id);
                                const isPending = pendingRequests.some((r: any) => Number(r.gym_id) === Number(gym.id));

                                return (
                                    <GlassCard
                                        key={gym.id}
                                        className="p-6 flex flex-col justify-between space-y-5 hover:border-brand-red/40 transition-all border border-border/80 shadow-sm relative overflow-hidden group"
                                    >
                                        {/* Top Accent Bar */}
                                        <div
                                            className="absolute top-0 left-0 right-0 h-1 transition-all group-hover:h-1.5"
                                            style={{ backgroundColor: gym.brand_color || '#F01824' }}
                                        />

                                        <div className="space-y-3.5">
                                            {/* Gym Identity Header */}
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-3">
                                                    <GymLogo
                                                        gym={gym}
                                                        size="md"
                                                        rounded="xl"
                                                        className="h-11 w-11 shadow-xs"
                                                    />

                                                    <div>
                                                        <h4 className="text-base font-bold text-foreground font-mono leading-tight">
                                                            {gym.name}
                                                        </h4>
                                                        <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                                            <MapPin className="h-3 w-3 text-brand-red shrink-0" />
                                                            <span>{gym.city}, {gym.state || 'India'}</span>
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Status Pill */}
                                                {isCurrentApproved && (
                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                                                        My Gym
                                                    </span>
                                                )}
                                                {isPending && !isCurrentApproved && (
                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                                        Pending
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                                {gym.description}
                                            </p>

                                            {/* Facility Details */}
                                            <div className="p-3 rounded-xl bg-muted/30 border border-border/60 text-[11px] space-y-1.5">
                                                <div className="flex items-center justify-between text-muted-foreground">
                                                    <span>Facility Hours:</span>
                                                    <span className="font-semibold text-foreground">{gym.opening_time} – {gym.closing_time}</span>
                                                </div>
                                                <div className="flex items-center justify-between text-muted-foreground">
                                                    <span>Available Plans:</span>
                                                    <span className="font-semibold text-foreground">{gym.packages_count} Plans from {gym.starting_price_formatted}</span>
                                                </div>
                                            </div>

                                            {/* Amenities Tags */}
                                            <div className="flex flex-wrap gap-1.5 pt-1">
                                                {gym.amenities?.slice(0, 3).map((a: string, i: number) => (
                                                    <span
                                                        key={i}
                                                        className="px-2 py-0.5 rounded-md text-[10px] bg-muted/50 border border-border/50 text-muted-foreground"
                                                    >
                                                        {a}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Bottom Actions */}
                                        <div className="pt-3 border-t border-border/80">
                                            {isCurrentApproved ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setViewMode('mygym')}
                                                    className="w-full py-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 font-bold text-xs flex items-center justify-center gap-1.5 border border-emerald-500/30 cursor-pointer"
                                                >
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    <span>Active Home Facility</span>
                                                </button>
                                            ) : isPending ? (
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-semibold text-amber-500 flex items-center gap-1">
                                                        <Clock className="h-3.5 w-3.5 animate-pulse" />
                                                        <span>Request Pending</span>
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCancelRequest(gym.id, gym.name)}
                                                        className="text-[11px] text-rose-500 hover:underline font-semibold cursor-pointer"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <SquircleButton
                                                    variant="primary"
                                                    size="sm"
                                                    className="w-full text-xs font-bold"
                                                    icon={ArrowRight}
                                                    onClick={() => handleOpenJoinModal(gym)}
                                                >
                                                    Request to Join Gym
                                                </SquircleButton>
                                            )}
                                        </div>
                                    </GlassCard>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* MODAL: REQUEST TO JOIN GYM */}
            {selectedGymForRequest && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
                    <GlassCard className="w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 border border-border shadow-2xl relative">
                        {/* Close button */}
                        <button
                            type="button"
                            onClick={() => setSelectedGymForRequest(null)}
                            className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        {/* Modal Header */}
                        <div className="flex items-center gap-3.5 border-b border-border/80 pb-4">
                            <GymLogo
                                gym={selectedGymForRequest}
                                size="md"
                                rounded="xl"
                                className="h-12 w-12 shadow-sm"
                            />

                            <div>
                                <span className="text-[10px] uppercase font-bold tracking-wider text-brand-red font-mono">
                                    Membership Application
                                </span>
                                <h3 className="text-xl font-black text-foreground font-mono">
                                    Request to Join {selectedGymForRequest.name}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    {selectedGymForRequest.address}, {selectedGymForRequest.city}
                                </p>
                            </div>
                        </div>

                        {requestSuccessMsg ? (
                            <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
                                <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
                                <h4 className="text-base font-bold text-foreground">Application Submitted Successfully!</h4>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    {requestSuccessMsg}
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmitJoinRequest} className="space-y-5">
                                {/* Package Selection */}
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-foreground block">
                                        Select Preferred Membership Package
                                    </label>
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                        {selectedGymForRequest.packages?.map((pkg: any) => (
                                            <label
                                                key={pkg.id}
                                                className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                                                    selectedPackageId === String(pkg.id)
                                                        ? 'bg-brand-red/10 border-brand-red text-foreground shadow-xs'
                                                        : 'bg-card border-border/70 hover:bg-muted/40 text-muted-foreground hover:text-foreground'
                                                }`}
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    <input
                                                        type="radio"
                                                        name="package_id"
                                                        value={pkg.id}
                                                        checked={selectedPackageId === String(pkg.id)}
                                                        onChange={() => setSelectedPackageId(String(pkg.id))}
                                                        className="text-brand-red focus:ring-brand-red"
                                                    />
                                                    <div>
                                                        <div className="text-xs font-bold text-foreground">{pkg.name}</div>
                                                        <div className="text-[10px] text-muted-foreground">
                                                            {pkg.duration_days} Days Access &middot; {pkg.package_type || 'Standard'}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="text-right">
                                                    <span className="text-sm font-black font-mono text-foreground">
                                                        {pkg.price_formatted}
                                                    </span>
                                                </div>
                                            </label>
                                        ))}

                                        <label
                                            className={`flex items-center p-3 rounded-xl border transition-all cursor-pointer ${
                                                selectedPackageId === ''
                                                    ? 'bg-brand-red/10 border-brand-red text-foreground shadow-xs'
                                                    : 'bg-card border-border/70 hover:bg-muted/40 text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="package_id"
                                                value=""
                                                checked={selectedPackageId === ''}
                                                onChange={() => setSelectedPackageId('')}
                                                className="text-brand-red focus:ring-brand-red mr-2.5"
                                            />
                                            <div>
                                                <div className="text-xs font-bold text-foreground">General Membership Inquiry</div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    Let the gym front desk discuss options and assign the best package
                                                </div>
                                            </div>
                                        </label>
                                    </div>
                                </div>

                                {/* Preferred Start Date */}
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-foreground block">
                                        Preferred Start Date
                                    </label>
                                    <input
                                        type="date"
                                        value={preferredStartDate}
                                        onChange={(e) => setPreferredStartDate(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-brand-red/40"
                                    />
                                </div>

                                {/* Goals & Notes */}
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-foreground block">
                                        Your Fitness Goals & Training Notes
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={requestNotes}
                                        onChange={(e) => setRequestNotes(e.target.value)}
                                        placeholder="e.g. Looking for strength training, morning cardio, personal trainer inquiry..."
                                        className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-brand-red/40"
                                    />
                                </div>

                                {/* Applicant Review Box */}
                                <div className="p-3 rounded-xl bg-muted/40 border border-border/70 text-xs text-muted-foreground space-y-1">
                                    <div className="font-semibold text-foreground">Applicant Information:</div>
                                    <div>Name: <span className="font-medium text-foreground">{user?.name}</span></div>
                                    <div>Email: <span className="font-medium text-foreground">{user?.email}</span></div>
                                    {user?.phone && <div>Phone: <span className="font-medium text-foreground">{user?.phone}</span></div>}
                                </div>

                                {/* Modal Actions */}
                                <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/80">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedGymForRequest(null)}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>

                                    <SquircleButton
                                        type="submit"
                                        disabled={isSubmitting}
                                        variant="primary"
                                        size="md"
                                        className="font-bold text-xs px-6"
                                    >
                                        {isSubmitting ? 'Submitting Request...' : 'Submit Join Request'}
                                    </SquircleButton>
                                </div>
                            </form>
                        )}
                    </GlassCard>
                </div>
            )}
        </div>
    );
}

export default MemberMyGym;
