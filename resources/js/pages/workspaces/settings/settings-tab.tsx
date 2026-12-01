import React, { useState, useEffect, useRef } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { router } from '@inertiajs/react';
import { normalizeGymAssetUrl } from '@/components/gym-logo';
import {
    Settings,
    Globe,
    Building2,
    Palette,
    Phone,
    Clock,
    ShieldCheck,
    Coins,
    Check,
    Upload,
    Image as ImageIcon,
    AlertCircle,
    Info,
    Calendar,
    Compass,
    Lock,
    Sparkles,
    ArrowUpRight,
    Zap,
} from 'lucide-react';
import type { LiveDatabase } from '@/types/dashboard';

interface SettingsTabProps {
    liveDatabase: LiveDatabase;
    userRole?: 'owner' | 'manager' | 'super_admin' | string;
}

export function SettingsTab({ liveDatabase, userRole = 'owner' }: SettingsTabProps) {
    const gymData = (liveDatabase as any)?.gym || {};
    const isManagerOnly = userRole === 'manager';

    // Active Section with URL Query Parameter Deep Linking
    const validSections = ['all', 'profile', 'branding', 'contact', 'hours', 'membership', 'regional', 'subscription'];
    const resolveInitialSection = (): 'all' | 'profile' | 'branding' | 'contact' | 'hours' | 'membership' | 'regional' | 'subscription' => {
        if (typeof window === 'undefined') return 'all';
        const params = new URLSearchParams(window.location.search);
        const subtab = params.get('subtab') || params.get('section');
        if (subtab && validSections.includes(subtab)) {
            return subtab as any;
        }
        const tab = params.get('tab');
        if (tab && validSections.includes(tab)) {
            return tab as any;
        }
        return 'all';
    };

    const [activeSection, setActiveSection] = useState<'all' | 'profile' | 'branding' | 'contact' | 'hours' | 'membership' | 'regional' | 'subscription'>(resolveInitialSection);

    const handleSelectSection = (secId: 'all' | 'profile' | 'branding' | 'contact' | 'hours' | 'membership' | 'regional' | 'subscription') => {
        setActiveSection(secId);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            if (secId !== 'all') {
                url.searchParams.set('subtab', secId);
            } else {
                url.searchParams.delete('subtab');
            }
            window.history.pushState({ section: secId }, '', url.toString());
        }
    };

    // Current SaaS plan data
    const currentPlan = (liveDatabase as any)?.currentPlan || gymData?.settings?.plan || 'pro';
    const saasPlans = [
        {
            id: 'starter',
            name: 'Starter Club',
            price_inr: '₹3,999',
            period: '/ month',
            popular: false,
            features: [
                'Up to 200 active gym members',
                'Contactless QR reception kiosk station',
                '430+ exercise catalog & routine builder',
                'Standard payment logging & receipts',
            ],
        },
        {
            id: 'pro',
            name: 'Pro Athletic Club',
            price_inr: '₹7,999',
            period: '/ month',
            popular: true,
            features: [
                'Up to 750 active gym members',
                `Dedicated cloud subdomain (${gymData?.slug || 'gym'}.fitforge.com)`,
                'Option A Financial Shield & Staff RBAC',
                'Rule A, B, C membership lifecycle automation',
                'Mifflin-St Jeor BMR/TDEE biometric engine',
            ],
        },
        {
            id: 'enterprise',
            name: 'Enterprise Network',
            price_inr: '₹14,999',
            period: '/ month',
            popular: false,
            features: [
                'Unlimited active gym members & facilities',
                'Custom apex domain SSL support',
                'Multi-location centralized executive overview',
                'Dedicated account manager & SLA guarantee',
            ],
        },
    ];

    const handleUpdateSaasPlan = (newPlan: string) => {
        router.post('/settings/billing/plan', { plan: newPlan }, {
            preserveScroll: true,
            onSuccess: () => {
                setSaveSuccess(`SaaS platform tier updated to ${newPlan.toUpperCase()}.`);
            },
            onError: (err) => {
                setSaveError(Object.values(err).join(' '));
            },
        });
    };

    useEffect(() => {
        const handlePopState = () => {
            setActiveSection(resolveInitialSection());
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    // Section 1: General Profile
    const [gymName, setGymName] = useState(gymData?.name || '');
    const [slug, setSlug] = useState(gymData?.slug || '');
    const [description, setDescription] = useState(gymData?.description || '');

    // Section 2: Branding
    const [brandColor, setBrandColor] = useState(gymData?.brand_color || '#6366f1');
    const [customDomain, setCustomDomain] = useState(gymData?.custom_domain || '');
    const [logoUrl, setLogoUrl] = useState(gymData?.logo_url || '');
    const [secondaryLogoUrl, setSecondaryLogoUrl] = useState(gymData?.secondary_logo_url || '');
    const [faviconUrl, setFaviconUrl] = useState(gymData?.favicon_url || '');

    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [secondaryLogoFile, setSecondaryLogoFile] = useState<File | null>(null);
    const [faviconFile, setFaviconFile] = useState<File | null>(null);

    const logoInputRef = useRef<HTMLInputElement>(null);
    const secondaryLogoInputRef = useRef<HTMLInputElement>(null);
    const faviconInputRef = useRef<HTMLInputElement>(null);

    // Section 3: Contact & Location
    const [phone, setPhone] = useState(gymData?.phone || '');
    const [email, setEmail] = useState(gymData?.email || '');
    const [address, setAddress] = useState(gymData?.address || '');
    const [city, setCity] = useState(gymData?.city || '');
    const [stateVal, setStateVal] = useState(gymData?.state || '');
    const [postalCode, setPostalCode] = useState(gymData?.postal_code || '');
    const [website, setWebsite] = useState(gymData?.website || '');
    const [socialInstagram, setSocialInstagram] = useState(gymData?.social_links?.instagram || '');
    const [socialFacebook, setSocialFacebook] = useState(gymData?.social_links?.facebook || '');

    // Section 4: Operating Hours & Schedule
    const [openingTime, setOpeningTime] = useState(gymData?.opening_time || '06:00');
    const [closingTime, setClosingTime] = useState(gymData?.closing_time || '22:00');
    const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const [operatingDays, setOperatingDays] = useState<string[]>(
        Array.isArray(gymData?.operating_days) ? gymData.operating_days : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    );

    // Section 5: Membership & Rule C Deposit Policies
    const [minType, setMinType] = useState<'percentage' | 'fixed'>(gymData?.min_initial_payment_type || 'percentage');
    const [minVal, setMinVal] = useState(String(gymData?.min_initial_payment_val ?? 30));
    const [requireApproval, setRequireApproval] = useState<boolean>(Boolean(gymData?.require_member_approval));
    const [allowOnlineReg, setAllowOnlineReg] = useState<boolean>(gymData?.allow_online_registration !== false);

    // Section 6: Regional & Units
    const [timezone, setTimezone] = useState(gymData?.timezone || 'Asia/Kolkata');
    const [currency, setCurrency] = useState(gymData?.currency || 'INR');
    const [currencySymbol, setCurrencySymbol] = useState(gymData?.currency_symbol || '₹');
    const [weightUnit, setWeightUnit] = useState(gymData?.weight_unit || 'kg');
    const [heightUnit, setHeightUnit] = useState(gymData?.height_unit || 'cm');

    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);

    useEffect(() => {
        if (gymData) {
            setGymName(gymData.name || '');
            setSlug(gymData.slug || '');
            setDescription(gymData.description || '');
            setBrandColor(gymData.brand_color || '#6366f1');
            setCustomDomain(gymData.custom_domain || '');
            setLogoUrl(gymData.logo_url || '');
            setSecondaryLogoUrl(gymData.secondary_logo_url || '');
            setFaviconUrl(gymData.favicon_url || '');

            setPhone(gymData.phone || '');
            setEmail(gymData.email || '');
            setAddress(gymData.address || '');
            setCity(gymData.city || '');
            setStateVal(gymData.state || '');
            setPostalCode(gymData.postal_code || '');
            setWebsite(gymData.website || '');
            setSocialInstagram(gymData.social_links?.instagram || '');
            setSocialFacebook(gymData.social_links?.facebook || '');

            setOpeningTime(gymData.opening_time || '06:00');
            setClosingTime(gymData.closing_time || '22:00');
            if (Array.isArray(gymData.operating_days)) {
                setOperatingDays(gymData.operating_days);
            }

            setMinType(gymData.min_initial_payment_type || 'percentage');
            setMinVal(String(gymData.min_initial_payment_val ?? 30));
            setRequireApproval(Boolean(gymData.require_member_approval));
            setAllowOnlineReg(gymData.allow_online_registration !== false);

            setTimezone(gymData.timezone || 'Asia/Kolkata');
            setCurrency(gymData.currency || 'INR');
            setCurrencySymbol(gymData.currency_symbol || '₹');
            setWeightUnit(gymData.weight_unit || 'kg');
            setHeightUnit(gymData.height_unit || 'cm');
        }
    }, [gymData]);

    const toggleOperatingDay = (day: string) => {
        if (isManagerOnly) return;
        setOperatingDays((prev) =>
            prev.includes(day)
                ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) // keep at least 1 day
                : [...prev, day]
        );
    };

    const handleCurrencyChange = (newCur: string) => {
        setCurrency(newCur);
        const map: Record<string, string> = {
            INR: '₹',
            USD: '$',
            EUR: '€',
            GBP: '£',
            AED: 'AED',
            CAD: '$',
            AUD: '$',
            SGD: '$',
        };
        if (map[newCur]) {
            setCurrencySymbol(map[newCur]);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setSaveSuccess(null);
        setSaveError(null);

        // When manager updates, submit strictly to membership policy endpoint
        if (isManagerOnly) {
            router.post(
                '/api/settings/gym/membership-policy',
                {
                    min_initial_payment_type: minType,
                    min_initial_payment_val: Number(minVal),
                    require_member_approval: requireApproval,
                    allow_online_registration: allowOnlineReg,
                },
                {
                    onSuccess: () => {
                        setSaveSuccess('Membership deposit policy updated successfully.');
                        setIsSaving(false);
                    },
                    onError: (errors) => {
                        setSaveError(Object.values(errors).join(' '));
                        setIsSaving(false);
                    },
                }
            );
            return;
        }

        // Full Owner Settings Submit via FormData to support file uploads
        const formData = new FormData();
        formData.append('name', gymName);
        formData.append('slug', slug);
        formData.append('description', description);
        formData.append('brand_color', brandColor);
        formData.append('custom_domain', customDomain);

        if (logoFile) formData.append('logo', logoFile);
        if (secondaryLogoFile) formData.append('secondary_logo', secondaryLogoFile);
        if (faviconFile) formData.append('favicon', faviconFile);

        formData.append('phone', phone);
        formData.append('email', email);
        formData.append('address', address);
        formData.append('city', city);
        formData.append('state', stateVal);
        formData.append('postal_code', postalCode);
        formData.append('website', website);
        formData.append('social_links[instagram]', socialInstagram);
        formData.append('social_links[facebook]', socialFacebook);

        formData.append('opening_time', openingTime);
        formData.append('closing_time', closingTime);
        operatingDays.forEach((day, idx) => {
            formData.append(`operating_days[${idx}]`, day);
        });

        formData.append('min_initial_payment_type', minType);
        formData.append('min_initial_payment_val', minVal);
        formData.append('require_member_approval', requireApproval ? '1' : '0');
        formData.append('allow_online_registration', allowOnlineReg ? '1' : '0');

        formData.append('timezone', timezone);
        formData.append('currency', currency);
        formData.append('currency_symbol', currencySymbol);
        formData.append('weight_unit', weightUnit);
        formData.append('height_unit', heightUnit);

        router.post('/api/settings/gym', formData, {
            forceFormData: true,
            onSuccess: () => {
                setSaveSuccess('Facility settings, branding and policies updated successfully.');
                setIsSaving(false);
            },
            onError: (errors) => {
                setSaveError(Object.values(errors).join(' '));
                setIsSaving(false);
            },
        });
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                        <Settings className="h-5 w-5 text-brand-red" />
                        <span>Gym Configuration & Operational Settings</span>
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        {isManagerOnly
                            ? 'Configure authorized front-desk membership deposit thresholds and check-in policies.'
                            : 'Manage your facility profile, branding assets, hours, timezone, and Rule C deposit rules.'}
                    </p>
                </div>

                {gymData?.slug && (
                    <SquircleButton
                        variant="outline"
                        size="sm"
                        icon={Globe}
                        onClick={() => window.open(`/gym/${gymData.slug}`, '_blank')}
                    >
                        Public Portal ({gymData.slug})
                    </SquircleButton>
                )}
            </div>

            {/* Notifications */}
            {saveSuccess && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{saveSuccess}</span>
                </div>
            )}
            {saveError && (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{saveError}</span>
                </div>
            )}

            {/* Navigation Pills */}
            {!isManagerOnly && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-muted/30 p-1 text-xs">
                    {[
                        { id: 'all', label: 'All Settings', icon: Settings },
                        { id: 'profile', label: 'General Profile', icon: Building2 },
                        { id: 'branding', label: 'Branding & Media', icon: Palette },
                        { id: 'contact', label: 'Contact & Location', icon: Phone },
                        { id: 'hours', label: 'Operating Hours', icon: Clock },
                        { id: 'membership', label: 'Membership & Rule C', icon: ShieldCheck },
                        { id: 'regional', label: 'Regional & Units', icon: Compass },
                        { id: 'subscription', label: 'SaaS Plan & Billing', icon: Sparkles },
                    ].map((sec) => {
                        const Icon = sec.icon;
                        const isCurrent = activeSection === sec.id;
                        return (
                            <button
                                key={sec.id}
                                type="button"
                                onClick={() => handleSelectSection(sec.id as any)}
                                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all cursor-pointer ${
                                    isCurrent
                                        ? 'bg-background text-foreground shadow-sm ring-1 ring-brand-red/30 font-semibold'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Icon className={`h-3.5 w-3.5 ${isCurrent ? 'text-brand-red' : 'text-muted-foreground'}`} />
                                <span>{sec.label}</span>
                            </button>
                        );
                    })}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Manager Policy Notice */}
                {isManagerOnly && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                        <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-semibold">Manager Restricted Scope: </span>
                            Facility profile, branding, and opening hours are restricted to the facility Owner. As a Manager, you are authorized to configure the Membership Deposit Threshold (Rule C) and registration admission rules.
                        </div>
                    </div>
                )}

                {/* 1. General Profile */}
                {(!isManagerOnly && (activeSection === 'all' || activeSection === 'profile')) && (
                    <GlassCard radius="lg" className="p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-2.5">
                            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-brand-red" />
                                <span>1. Facility Profile & Identity</span>
                            </h3>
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-muted text-muted-foreground">
                                Status: {gymData?.status || 'active'}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Facility Legal Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={gymName}
                                    onChange={(e) => setGymName(e.target.value)}
                                    placeholder="e.g. Iron Haven Athletic Club"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Public Subdomain Slug *</label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        required
                                        value={slug}
                                        onChange={(e) => setSlug(e.target.value)}
                                        placeholder="e.g. iron-haven"
                                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-brand-red focus:border-brand-red focus:outline-none"
                                    />
                                    <span className="text-xs font-mono text-muted-foreground whitespace-nowrap">.fitforge.com</span>
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-1">
                                    Note: Historical receipts & billing records retain their immutable transaction prefixes.
                                </p>
                            </div>

                            <div className="md:col-span-2">
                                <label className="text-muted-foreground block mb-1 font-medium">Gym Bio / Description</label>
                                <textarea
                                    rows={2}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Brief bio for the member mobile portal, equipment highlights, and facility philosophy..."
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>
                        </div>
                    </GlassCard>
                )}

                {/* 2. Branding & Media */}
                {(!isManagerOnly && (activeSection === 'all' || activeSection === 'branding')) && (
                    <GlassCard radius="lg" className="p-6 space-y-4">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                            <Palette className="h-4 w-4 text-brand-red" />
                            <span>2. Visual Branding & Media Assets</span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            {/* Primary Logo */}
                            <div className="rounded-lg border border-border/80 p-3 space-y-2 bg-muted/20">
                                <label className="text-foreground block font-medium flex items-center justify-between">
                                    <span>Primary Logo</span>
                                    <span className="text-[10px] text-muted-foreground">Max 2MB</span>
                                </label>
                                <div className="flex items-center gap-3">
                                    {logoFile || logoUrl ? (
                                        <img
                                            src={logoFile ? URL.createObjectURL(logoFile) : (normalizeGymAssetUrl(logoUrl) || logoUrl)}
                                            alt="Logo preview"
                                            className="h-10 w-10 object-contain rounded border border-border bg-background p-1"
                                        />
                                    ) : (
                                        <div className="h-10 w-10 flex items-center justify-center rounded border border-dashed border-border bg-background text-muted-foreground">
                                            <ImageIcon className="h-5 w-5" />
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        ref={logoInputRef}
                                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                        onChange={(e) => e.target.files?.[0] && setLogoFile(e.target.files[0])}
                                        className="hidden"
                                    />
                                    <SquircleButton
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        icon={Upload}
                                        onClick={() => logoInputRef.current?.click()}
                                    >
                                        Select File
                                    </SquircleButton>
                                </div>
                            </div>

                            {/* Secondary Logo */}
                            <div className="rounded-lg border border-border/80 p-3 space-y-2 bg-muted/20">
                                <label className="text-foreground block font-medium flex items-center justify-between">
                                    <span>Secondary / Dark Logo</span>
                                    <span className="text-[10px] text-muted-foreground">Max 2MB</span>
                                </label>
                                <div className="flex items-center gap-3">
                                    {secondaryLogoFile || secondaryLogoUrl ? (
                                        <img
                                            src={secondaryLogoFile ? URL.createObjectURL(secondaryLogoFile) : (normalizeGymAssetUrl(secondaryLogoUrl) || secondaryLogoUrl)}
                                            alt="Secondary preview"
                                            className="h-10 w-10 object-contain rounded border border-border bg-background p-1"
                                        />
                                    ) : (
                                        <div className="h-10 w-10 flex items-center justify-center rounded border border-dashed border-border bg-background text-muted-foreground">
                                            <ImageIcon className="h-5 w-5" />
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        ref={secondaryLogoInputRef}
                                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                        onChange={(e) => e.target.files?.[0] && setSecondaryLogoFile(e.target.files[0])}
                                        className="hidden"
                                    />
                                    <SquircleButton
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        icon={Upload}
                                        onClick={() => secondaryLogoInputRef.current?.click()}
                                    >
                                        Select File
                                    </SquircleButton>
                                </div>
                            </div>

                            {/* Favicon */}
                            <div className="rounded-lg border border-border/80 p-3 space-y-2 bg-muted/20">
                                <label className="text-foreground block font-medium flex items-center justify-between">
                                    <span>Browser Favicon</span>
                                    <span className="text-[10px] text-muted-foreground">Max 1MB</span>
                                </label>
                                <div className="flex items-center gap-3">
                                    {faviconFile || faviconUrl ? (
                                        <img
                                            src={faviconFile ? URL.createObjectURL(faviconFile) : (normalizeGymAssetUrl(faviconUrl) || faviconUrl)}
                                            alt="Favicon preview"
                                            className="h-8 w-8 object-contain rounded border border-border bg-background p-0.5"
                                        />
                                    ) : (
                                        <div className="h-8 w-8 flex items-center justify-center rounded border border-dashed border-border bg-background text-muted-foreground">
                                            <ImageIcon className="h-4 w-4" />
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        ref={faviconInputRef}
                                        accept="image/x-icon,image/png,image/svg+xml"
                                        onChange={(e) => e.target.files?.[0] && setFaviconFile(e.target.files[0])}
                                        className="hidden"
                                    />
                                    <SquircleButton
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        icon={Upload}
                                        onClick={() => faviconInputRef.current?.click()}
                                    >
                                        Select File
                                    </SquircleButton>
                                </div>
                            </div>

                            {/* Brand Color & Custom Apex Domain */}
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Brand Accent Color</label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        value={brandColor}
                                        onChange={(e) => setBrandColor(e.target.value)}
                                        className="size-8 rounded-[6px] border border-border cursor-pointer bg-transparent p-0.5"
                                    />
                                    <input
                                        type="text"
                                        value={brandColor}
                                        onChange={(e) => setBrandColor(e.target.value)}
                                        className="w-full rounded-[8px] border border-border bg-background px-2.5 py-1.5 font-mono text-xs uppercase"
                                    />
                                </div>
                            </div>

                            <div className="md:col-span-2">
                                <label className="text-muted-foreground block mb-1 font-medium">Custom Apex Domain</label>
                                <input
                                    type="text"
                                    value={customDomain}
                                    onChange={(e) => setCustomDomain(e.target.value)}
                                    placeholder="e.g. gym.ironhaven.com (requires CNAME mapping)"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-mono focus:border-brand-red focus:outline-none"
                                />
                            </div>
                        </div>
                    </GlassCard>
                )}

                {/* 3. Contact & Location */}
                {(!isManagerOnly && (activeSection === 'all' || activeSection === 'contact')) && (
                    <GlassCard radius="lg" className="p-6 space-y-4">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                            <Phone className="h-4 w-4 text-brand-red" />
                            <span>3. Contact Channels & Physical Location</span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Front Desk Phone</label>
                                <input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+91 11 4455 6677"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Official Contact Email</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="contact@gym.com"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Official Website</label>
                                <input
                                    type="url"
                                    value={website}
                                    onChange={(e) => setWebsite(e.target.value)}
                                    placeholder="https://ironhaven.fit"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div className="md:col-span-3">
                                <label className="text-muted-foreground block mb-1 font-medium">Physical Street Address</label>
                                <input
                                    type="text"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="Main Athletic Wing, Ground Floor, Sector 14"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">City</label>
                                <input
                                    type="text"
                                    value={city}
                                    onChange={(e) => setCity(e.target.value)}
                                    placeholder="New Delhi"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">State / Province</label>
                                <input
                                    type="text"
                                    value={stateVal}
                                    onChange={(e) => setStateVal(e.target.value)}
                                    placeholder="Delhi"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Postal / PIN Code</label>
                                <input
                                    type="text"
                                    value={postalCode}
                                    onChange={(e) => setPostalCode(e.target.value)}
                                    placeholder="110001"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Instagram Profile</label>
                                <input
                                    type="text"
                                    value={socialInstagram}
                                    onChange={(e) => setSocialInstagram(e.target.value)}
                                    placeholder="@ironhavengym"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Facebook Page</label>
                                <input
                                    type="text"
                                    value={socialFacebook}
                                    onChange={(e) => setSocialFacebook(e.target.value)}
                                    placeholder="fb.com/ironhavengym"
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-red focus:outline-none"
                                />
                            </div>
                        </div>
                    </GlassCard>
                )}

                {/* 4. Operating Hours & Schedule */}
                {(!isManagerOnly && (activeSection === 'all' || activeSection === 'hours')) && (
                    <GlassCard radius="lg" className="p-6 space-y-4">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                            <Clock className="h-4 w-4 text-brand-red" />
                            <span>4. Operating Hours & Days of Operation</span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Facility Opening Time (24h)</label>
                                <input
                                    type="time"
                                    value={openingTime}
                                    onChange={(e) => setOpeningTime(e.target.value)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-mono focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Facility Closing Time (24h)</label>
                                <input
                                    type="time"
                                    value={closingTime}
                                    onChange={(e) => setClosingTime(e.target.value)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-mono focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="text-muted-foreground block mb-2 font-medium">Active Days of Operation</label>
                                <div className="flex flex-wrap gap-2">
                                    {allDays.map((day) => {
                                        const isSelected = operatingDays.includes(day);
                                        return (
                                            <button
                                                key={day}
                                                type="button"
                                                onClick={() => toggleOperatingDay(day)}
                                                className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-all ${
                                                    isSelected
                                                        ? 'border-brand-red bg-brand-red/10 text-brand-red shadow-sm'
                                                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                                                }`}
                                            >
                                                {day}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </GlassCard>
                )}

                {/* 5. Membership & Rule C Deposit Rules (Manager & Owner) */}
                {(activeSection === 'all' || activeSection === 'membership') && (
                    <GlassCard radius="lg" className="p-6 space-y-4 border-l-4 border-l-brand-red">
                        <div className="flex items-center justify-between border-b border-border pb-2.5">
                            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-brand-red" />
                                <span>5. Membership Deposit Policy (Rule C) & Admission</span>
                            </h3>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold">
                                Manager & Owner Authorized
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Rule C Policy Type</label>
                                <select
                                    value={minType}
                                    onChange={(e) => setMinType(e.target.value as any)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-red focus:outline-none"
                                >
                                    <option value="percentage">Percentage (%) of Total Amount</option>
                                    <option value="fixed">Fixed Minimum Amount ({currencySymbol})</option>
                                </select>
                                <p className="text-[10px] text-muted-foreground mt-1">
                                    Determines whether members must clear a minimum percentage or flat deposit before floor check-in is granted.
                                </p>
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">
                                    Deposit Threshold ({minType === 'percentage' ? '%' : currencySymbol})
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    max={minType === 'percentage' ? 100 : 100000}
                                    value={minVal}
                                    onChange={(e) => setMinVal(e.target.value)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono font-bold text-brand-red focus:border-brand-red focus:outline-none"
                                />
                                <p className="text-[10px] text-muted-foreground mt-1">
                                    {minType === 'percentage'
                                        ? `Example: On a ${currencySymbol}10,000 package, member must pay at least ${currencySymbol}${(10000 * Number(minVal || 0) / 100).toFixed(0)} to check in.`
                                        : `Example: Member must pay at least ${currencySymbol}${Number(minVal || 0).toFixed(0)} regardless of package price.`}
                                </p>
                            </div>

                            <div className="rounded-lg border border-border/80 p-3 bg-muted/20 flex items-center justify-between">
                                <div>
                                    <span className="font-medium text-foreground block">Require Manual Staff Approval</span>
                                    <span className="text-[10px] text-muted-foreground">New member registrations stay pending until reviewed by front-desk.</span>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={requireApproval}
                                    onChange={(e) => setRequireApproval(e.target.checked)}
                                    className="size-4 rounded border-border accent-brand-red cursor-pointer"
                                />
                            </div>

                            <div className="rounded-lg border border-border/80 p-3 bg-muted/20 flex items-center justify-between">
                                <div>
                                    <span className="font-medium text-foreground block">Allow Public Online Registration</span>
                                    <span className="text-[10px] text-muted-foreground">Prospective athletes can register via the public facility portal.</span>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={allowOnlineReg}
                                    onChange={(e) => setAllowOnlineReg(e.target.checked)}
                                    className="size-4 rounded border-border accent-brand-red cursor-pointer"
                                />
                            </div>
                        </div>
                    </GlassCard>
                )}

                {/* 6. Regional Preferences & Units */}
                {(!isManagerOnly && (activeSection === 'all' || activeSection === 'regional')) && (
                    <GlassCard radius="lg" className="p-6 space-y-4">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 border-b border-border pb-2.5">
                            <Compass className="h-4 w-4 text-brand-red" />
                            <span>6. Regional Localization & Measurement Units</span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Facility Timezone *</label>
                                <select
                                    value={timezone}
                                    onChange={(e) => setTimezone(e.target.value)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-foreground focus:border-brand-red focus:outline-none"
                                >
                                    <option value="Asia/Kolkata">Asia/Kolkata (IST +05:30)</option>
                                    <option value="Asia/Dubai">Asia/Dubai (GST +04:00)</option>
                                    <option value="Europe/London">Europe/London (GMT/BST)</option>
                                    <option value="America/New_York">America/New_York (EST/EDT)</option>
                                    <option value="America/Chicago">America/Chicago (CST/CDT)</option>
                                    <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                                    <option value="Asia/Singapore">Asia/Singapore (SGT +08:00)</option>
                                    <option value="Australia/Sydney">Australia/Sydney (AEST +10:00)</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Default Currency</label>
                                <select
                                    value={currency}
                                    onChange={(e) => handleCurrencyChange(e.target.value)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-medium text-foreground focus:border-brand-red focus:outline-none"
                                >
                                    <option value="INR">INR — Indian Rupee (₹)</option>
                                    <option value="USD">USD — US Dollar ($)</option>
                                    <option value="EUR">EUR — Euro (€)</option>
                                    <option value="GBP">GBP — British Pound (£)</option>
                                    <option value="AED">AED — UAE Dirham</option>
                                    <option value="CAD">CAD — Canadian Dollar ($)</option>
                                    <option value="AUD">AUD — Australian Dollar ($)</option>
                                    <option value="SGD">SGD — Singapore Dollar ($)</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Currency Symbol</label>
                                <input
                                    type="text"
                                    value={currencySymbol}
                                    onChange={(e) => setCurrencySymbol(e.target.value)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-bold focus:border-brand-red focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Weight Measurement Unit</label>
                                <select
                                    value={weightUnit}
                                    onChange={(e) => setWeightUnit(e.target.value)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-red focus:outline-none"
                                >
                                    <option value="kg">Kilograms (kg)</option>
                                    <option value="lbs">Pounds (lbs)</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-muted-foreground block mb-1 font-medium">Height Measurement Unit</label>
                                <select
                                    value={heightUnit}
                                    onChange={(e) => setHeightUnit(e.target.value)}
                                    className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground font-medium focus:border-brand-red focus:outline-none"
                                >
                                    <option value="cm">Centimeters (cm)</option>
                                    <option value="in">Inches (in)</option>
                                </select>
                            </div>
                        </div>
                    </GlassCard>
                )}

                {/* Section 7: SaaS Platform Subscription & Commercial Tier */}
                {!isManagerOnly && (activeSection === 'all' || activeSection === 'subscription') && (
                    <GlassCard radius="lg" className="p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
                            <div>
                                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <Sparkles className="h-4 w-4 text-brand-red" />
                                    <span>FitForge SaaS Platform Subscription</span>
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Your facility&apos;s commercial operating license, cloud subdomain, and feature capacity.
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">Active Plan:</span>
                                <span className="px-2.5 py-1 rounded-[6px] text-xs font-black uppercase tracking-wider bg-brand-red/15 text-brand-red border border-brand-red/30 font-mono">
                                    {currentPlan.toUpperCase()}
                                </span>
                                <SquircleButton
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    icon={ArrowUpRight}
                                    onClick={() => router.visit('/settings/billing')}
                                >
                                    Billing & Invoices
                                </SquircleButton>
                            </div>
                        </div>

                        {/* 3 SaaS Tiers Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {saasPlans.map((plan) => {
                                const isSelected = currentPlan === plan.id;
                                return (
                                    <div
                                        key={plan.id}
                                        className={`p-4 rounded-[12px] border transition-all flex flex-col justify-between ${
                                            isSelected
                                                ? 'bg-brand-red/5 border-brand-red/40 shadow-xs ring-1 ring-brand-red/30'
                                                : 'bg-card border-border hover:border-border-strong'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                <span className="text-xs font-bold text-foreground font-mono">{plan.name}</span>
                                                {isSelected ? (
                                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-brand-red/20 text-brand-red">
                                                        Current
                                                    </span>
                                                ) : plan.popular ? (
                                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-muted text-muted-foreground">
                                                        Popular
                                                    </span>
                                                ) : null}
                                            </div>
                                            <div className="mb-3">
                                                <span className="text-xl font-black text-foreground font-mono">{plan.price_inr}</span>
                                                <span className="text-xs text-muted-foreground ml-1">{plan.period}</span>
                                            </div>
                                            <ul className="space-y-1.5 mb-4 text-[11px] text-muted-foreground">
                                                {plan.features.map((feat, idx) => (
                                                    <li key={idx} className="flex items-start gap-1.5">
                                                        <Check className="w-3.5 h-3.5 text-brand-red shrink-0 mt-0.5" />
                                                        <span>{feat}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        <SquircleButton
                                            type="button"
                                            variant={isSelected ? 'outline' : 'primary'}
                                            size="sm"
                                            disabled={isSelected}
                                            onClick={() => handleUpdateSaasPlan(plan.id)}
                                            className="w-full justify-center"
                                        >
                                            {isSelected ? 'Active Plan' : `Switch to ${plan.name}`}
                                        </SquircleButton>
                                    </div>
                                );
                            })}
                        </div>
                    </GlassCard>
                )}

                {/* Save Bar */}
                <div className="flex items-center justify-end gap-3 pt-2">
                    <SquircleButton
                        variant="primary"
                        type="submit"
                        icon={Check}
                        disabled={isSaving}
                    >
                        {isSaving
                            ? 'Saving Configuration...'
                            : isManagerOnly
                            ? 'Save Rule C Deposit Policies'
                            : 'Save Facility Settings & Apply Rules'}
                    </SquircleButton>
                </div>
            </form>
        </div>
    );
}
