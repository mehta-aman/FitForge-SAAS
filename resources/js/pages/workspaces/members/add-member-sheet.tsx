import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { SquircleButton } from '@/components/ui/squircle-button';
import { Check, KeyRound } from 'lucide-react';
import type { PackageItem } from '@/types/dashboard';

interface AddMemberSheetProps {
    isOpen: boolean;
    onClose: () => void;
    packages: PackageItem[];
    currencySymbol?: string;
    trainers?: Array<{ id: number; name: string }>;
}

const DEFAULT_MEMBER_PASSWORD = 'welcome@123';

export function AddMemberSheet({
    isOpen,
    onClose,
    packages = [],
    currencySymbol = '₹',
    trainers = [],
}: AddMemberSheetProps) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState(DEFAULT_MEMBER_PASSWORD);
    const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [height, setHeight] = useState('175 cm');
    const [weight, setWeight] = useState('75 kg');
    const [fitnessGoals, setFitnessGoals] = useState('');
    const [emergencyName, setEmergencyName] = useState('');
    const [emergencyPhone, setEmergencyPhone] = useState('');
    const [medicalNotes, setMedicalNotes] = useState('');
    const [trainerId, setTrainerId] = useState('');
    const [packageId, setPackageId] = useState('');
    const [deposit, setDeposit] = useState('');
    const [method, setMethod] = useState<'Cash' | 'Card' | 'UPI' | 'Bank Transfer'>('Cash');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !name || !email || !phone || !packageId) return;

        setIsSubmitting(true);
        router.post('/api/members', {
            name,
            email,
            phone,
            password: password.trim() || DEFAULT_MEMBER_PASSWORD,
            gender,
            date_of_birth: dateOfBirth || undefined,
            height: height.trim() || undefined,
            weight: weight.trim() || undefined,
            fitness_goals: fitnessGoals || undefined,
            emergency_name: emergencyName || undefined,
            emergency_phone: emergencyPhone || undefined,
            medical_notes: medicalNotes || undefined,
            trainer_id: trainerId ? Number(trainerId) : undefined,
            package_id: Number(packageId),
            paid_amount: deposit !== '' ? Number(deposit) : undefined,
            payment_method: method,
        }, {
            onSuccess: () => {
                setIsSubmitting(false);
                setName('');
                setEmail('');
                setPhone('');
                setPassword(DEFAULT_MEMBER_PASSWORD);
                setGender('male');
                setDateOfBirth('');
                setHeight('175 cm');
                setWeight('75 kg');
                setFitnessGoals('');
                setEmergencyName('');
                setEmergencyPhone('');
                setMedicalNotes('');
                setTrainerId('');
                setPackageId('');
                setDeposit('');
                onClose();
            },
            onError: () => setIsSubmitting(false),
        });
    };

    const selectedPkg = packages.find((p: any) => p.id === Number(packageId));
    const pkgPrice = Number(selectedPkg?.price || (selectedPkg as any)?.package_price || 0);
    const minDeposit = Math.round(pkgPrice * 0.5);
    const calculatedDue = Math.max(0, pkgPrice - (Number(deposit) || 0));

    return (
        <ModalSheet
            isOpen={isOpen}
            onClose={onClose}
            title="Register New Gym Member"
            description="Creates member login credentials (default: welcome@123), unique numeric FF-ID, dedicated profile, and pass."
            footer={
                <div className="flex items-center justify-end gap-2 w-full">
                    <SquircleButton variant="ghost" onClick={onClose}>Cancel</SquircleButton>
                    <SquircleButton
                        variant="gold"
                        icon={Check}
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                    >
                        {isSubmitting ? 'Registering...' : 'Register & Issue Pass'}
                    </SquircleButton>
                </div>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Full Legal Name *</label>
                    <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Aman Mehta"
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Email Address *</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="member@example.com"
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Mobile Phone *</label>
                        <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                </div>

                {/* Default Login Password Notice & Input */}
                <div className="rounded-[8px] border border-brand-gold/30 bg-brand-gold/5 p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                        <label className="text-foreground font-semibold flex items-center gap-1.5">
                            <KeyRound className="h-3.5 w-3.5 text-brand-gold" />
                            <span>Member Login Password</span>
                        </label>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-gold/15 text-brand-gold font-bold">
                            Default: welcome@123
                        </span>
                    </div>
                    <input
                        type="text"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={DEFAULT_MEMBER_PASSWORD}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-1.5 font-mono text-foreground focus:border-brand-gold focus:outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Gender</label>
                        <select
                            value={gender}
                            onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Date of Birth</label>
                        <input
                            type="date"
                            value={dateOfBirth}
                            onChange={(e) => setDateOfBirth(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Height</label>
                        <input
                            type="text"
                            value={height}
                            onChange={(e) => setHeight(e.target.value)}
                            placeholder="175 cm"
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Weight</label>
                        <input
                            type="text"
                            value={weight}
                            onChange={(e) => setWeight(e.target.value)}
                            placeholder="75 kg"
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Fitness Goals</label>
                    <input
                        type="text"
                        value={fitnessGoals}
                        onChange={(e) => setFitnessGoals(e.target.value)}
                        placeholder="e.g. Hypertrophy, Fat loss, Athletic strength"
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Emergency Contact Name</label>
                        <input
                            type="text"
                            value={emergencyName}
                            onChange={(e) => setEmergencyName(e.target.value)}
                            placeholder="Parent / Spouse Name"
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Emergency Contact Phone</label>
                        <input
                            type="tel"
                            value={emergencyPhone}
                            onChange={(e) => setEmergencyPhone(e.target.value)}
                            placeholder="+91 98765 00000"
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Medical / Injury Notes</label>
                    <input
                        type="text"
                        value={medicalNotes}
                        onChange={(e) => setMedicalNotes(e.target.value)}
                        placeholder="Any injuries, allergies, or constraints"
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                    />
                </div>

                {trainers.length > 0 && (
                    <div>
                        <label className="text-muted-foreground block mb-1 font-medium">Assigned Dedicated Trainer (Optional)</label>
                        <select
                            value={trainerId}
                            onChange={(e) => setTrainerId(e.target.value)}
                            className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                        >
                            <option value="">-- No Trainer Assigned --</option>
                            {trainers.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Select Membership Plan *</label>
                    <select
                        required
                        value={packageId}
                        onChange={(e) => {
                            setPackageId(e.target.value);
                            const selected = packages.find((p: any) => p.id === Number(e.target.value));
                            if (selected) {
                                const price = (selected as any).package_price || selected.price;
                                setDeposit(String(price));
                            }
                        }}
                        className="w-full rounded-[8px] border border-border bg-background px-3 py-2 text-foreground focus:border-brand-gold focus:outline-none"
                    >
                        <option value="">-- Choose Membership Package --</option>
                        {packages.map((pkg: any) => (
                            <option key={pkg.id} value={pkg.id}>
                                {pkg.name || pkg.package_name} — {currencySymbol}{Number(pkg.price || pkg.package_price).toLocaleString()} ({pkg.duration_days} Days)
                            </option>
                        ))}
                    </select>
                </div>

                {/* Rule C Initial Partial Deposit Guidance & Balance Due Display */}
                {packageId && (
                    <div className="p-3.5 rounded-[8px] bg-muted/40 border border-border space-y-2">
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-muted-foreground">Package Net Total:</span>
                            <span className="font-mono font-bold text-foreground">
                                {currencySymbol}{pkgPrice.toLocaleString()}
                            </span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-muted-foreground">Rule C Policy Requirement:</span>
                            <span className="font-semibold text-brand-gold">
                                Min 50% Deposit ({currencySymbol}{minDeposit.toLocaleString()})
                            </span>
                        </div>
                        <div>
                            <label className="text-muted-foreground block mb-1 font-medium">Initial Collected Deposit ({currencySymbol})</label>
                            <input
                                type="number"
                                value={deposit}
                                onChange={(e) => setDeposit(e.target.value)}
                                className="w-full rounded-[8px] border border-border bg-background px-3 py-2 font-mono text-base font-bold text-foreground focus:border-brand-gold focus:outline-none"
                            />
                        </div>
                        <div className="flex justify-between items-center text-xs pt-1 border-t border-border">
                            <span className="text-muted-foreground">Calculated Remaining Balance Due:</span>
                            <span className="font-mono font-bold text-red-500">
                                {currencySymbol}{calculatedDue.toLocaleString()}
                            </span>
                        </div>
                    </div>
                )}

                <div>
                    <label className="text-muted-foreground block mb-1 font-medium">Deposit Payment Method</label>
                    <div className="grid grid-cols-4 gap-2">
                        {(['Cash', 'UPI', 'Card', 'Bank Transfer'] as const).map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => setMethod(m)}
                                className={`py-2 rounded-[6px] border text-xs font-semibold transition-all cursor-pointer ${
                                    method === m
                                        ? 'border-brand-gold bg-brand-gold/15 text-brand-gold font-bold'
                                        : 'border-border bg-card text-foreground hover:bg-muted'
                                }`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>
            </form>
        </ModalSheet>
    );
}
