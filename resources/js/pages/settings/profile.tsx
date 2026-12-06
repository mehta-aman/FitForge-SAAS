import React, { useState } from 'react';
import { Head, useForm, usePage, Link } from '@inertiajs/react';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { BirthdateSelectField } from '@/components/onboarding/member-biometrics-wizard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    User as UserIcon,
    Mail,
    Phone,
    Calendar,
    Shield,
    Building2,
    CheckCircle2,
    Sparkles,
    HeartPulse,
    Award,
    Dumbbell,
    Save,
    ExternalLink,
} from 'lucide-react';
import { send } from '@/routes/verification';

interface Props {
    mustVerifyEmail: boolean;
    status?: string;
    profileUser?: {
        id: number;
        name: string;
        email: string;
        role: string;
        phone?: string;
        gender?: string;
        birthdate?: string;
        avatar_url?: string;
        email_verified_at?: string;
        gym?: {
            id: number;
            name: string;
            slug: string;
            currency_symbol: string;
        };
    };
    memberProfile?: {
        member_code?: string;
        first_name?: string | null;
        last_name?: string | null;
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
    };
    employeeProfile?: {
        job_title?: string;
        specialization?: string;
        bio?: string;
        hourly_rate?: number;
    };
}

export default function Profile({
    mustVerifyEmail,
    status,
    profileUser,
    memberProfile,
    employeeProfile,
}: Props) {
    const { auth } = usePage().props as any;
    const user = profileUser || auth?.user;

    const { data, setData, patch, processing, errors, recentlySuccessful } =
        useForm({
            name: user?.name || '',
            email: user?.email || '',
            phone: user?.phone || '',
            gender: user?.gender || 'male',
            birthdate: user?.birthdate ? user.birthdate.substring(0, 10) : '',
            avatar_url: user?.avatar_url || '',
            emergency_contact_name: memberProfile?.emergency_contact_name || '',
            emergency_contact_phone:
                memberProfile?.emergency_contact_phone || '',
            fitness_goals: memberProfile?.fitness_goals || '',
            medical_conditions: memberProfile?.medical_conditions || '',
            height: memberProfile?.height || '',
            weight: memberProfile?.weight || '',
            job_title: employeeProfile?.job_title || '',
            specialization: employeeProfile?.specialization || '',
            bio: employeeProfile?.bio || '',
        });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        patch('/settings/profile', {
            preserveScroll: true,
        });
    };

    const isMember = user?.role === 'member' || Boolean(memberProfile);
    const isTrainer =
        user?.role === 'trainer' ||
        user?.role === 'coach' ||
        Boolean(employeeProfile);

    return (
        <>
            <Head title="Profile Settings — FitForge" />

            {/* Role & Affiliation Banner */}
            <div className="flex flex-col justify-between gap-3 rounded-[12px] border border-border bg-card p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-[10px] border border-brand-red/25 bg-brand-red/10 text-lg font-black text-brand-red">
                        {data.name.substring(0, 2).toUpperCase() || 'FF'}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-foreground">
                                {user?.name}
                            </span>
                            <span className="rounded-full border border-brand-red/20 bg-brand-red/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-brand-red uppercase">
                                {user?.role?.replace('_', ' ')}
                            </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Building2 className="h-3.5 w-3.5 text-brand-red" />
                            {user?.gym?.name || 'Platform Universal Context'}
                            {user?.gym?.slug && (
                                <span className="font-mono text-[10px] text-muted-foreground">
                                    ({user.gym.slug}.fitforge.com)
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                {memberProfile?.member_code && (
                    <div className="text-left sm:text-right">
                        <span className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                            Member Pass Code
                        </span>
                        <div className="font-mono text-xs font-bold text-brand-red">
                            {memberProfile.member_code}
                        </div>
                    </div>
                )}
            </div>

            {/* Profile Update Form */}
            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Athlete & Staff Telemetry"
                    description="Keep your personal identification and emergency contact credentials up to date across all gym facilities."
                />

                <form onSubmit={submit} className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Name */}
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="name"
                                className="text-xs font-semibold"
                            >
                                Full Legal Name
                            </Label>
                            <Input
                                id="name"
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                required
                                className="rounded-[8px]"
                                placeholder="e.g. Marcus Aurelius"
                            />
                            <InputError message={errors.name} />
                        </div>

                        {/* Email */}
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="email"
                                className="text-xs font-semibold"
                            >
                                Account Email
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={(e) =>
                                    setData('email', e.target.value)
                                }
                                required
                                className="rounded-[8px]"
                                placeholder="athlete@fitforge.com"
                            />
                            <InputError message={errors.email} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        {/* Phone */}
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="phone"
                                className="text-xs font-semibold"
                            >
                                Phone Number
                            </Label>
                            <Input
                                id="phone"
                                value={data.phone}
                                onChange={(e) =>
                                    setData('phone', e.target.value)
                                }
                                className="rounded-[8px]"
                                placeholder="+91 98765 43210"
                            />
                            <InputError message={errors.phone} />
                        </div>

                        {/* Gender */}
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="gender"
                                className="text-xs font-semibold"
                            >
                                Gender
                            </Label>
                            <select
                                id="gender"
                                value={data.gender}
                                onChange={(e) =>
                                    setData('gender', e.target.value)
                                }
                                className="h-9 rounded-[8px] border border-input bg-background px-3 text-xs text-foreground focus:ring-1 focus:ring-brand-red focus:outline-none"
                            >
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                                <option value="prefer_not_to_say">
                                    Prefer not to say
                                </option>
                            </select>
                            <InputError message={errors.gender} />
                        </div>

                        {/* Birthdate */}
                        <BirthdateSelectField
                            value={data.birthdate}
                            onChange={(val) => setData('birthdate', val)}
                            label="Date of Birth"
                            surface="workspace"
                            error={errors.birthdate}
                        />
                    </div>

                    {/* Email Verification Banner */}
                    {mustVerifyEmail && user?.email_verified_at === null && (
                        <div className="rounded-[10px] border border-brand-red/20 bg-brand-red/10 p-3.5 text-xs">
                            <p className="font-medium text-foreground">
                                Your email address is unverified.{' '}
                                <Link
                                    href={send()}
                                    as="button"
                                    className="font-bold text-brand-red underline hover:text-red-400"
                                >
                                    Click here to re-send the verification link.
                                </Link>
                            </p>
                            {status === 'verification-link-sent' && (
                                <p className="mt-1.5 font-semibold text-emerald-400">
                                    A new verification link has been sent to
                                    your email.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Member Specific Fields: Emergency Contact, Biometrics & Goals */}
                    {isMember && (
                        <div className="space-y-4 border-t border-border pt-4">
                            <div className="flex items-center gap-2">
                                <HeartPulse className="h-4 w-4 text-rose-500" />
                                <span className="text-xs font-bold tracking-wider text-foreground uppercase">
                                    Athlete Telemetry & Emergency Safeguards
                                </span>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="height" className="text-xs">
                                        Stature / Height
                                    </Label>
                                    <Input
                                        id="height"
                                        value={data.height}
                                        onChange={(e) =>
                                            setData('height', e.target.value)
                                        }
                                        className="rounded-[8px]"
                                        placeholder="e.g. 178 cm"
                                    />
                                    <InputError message={errors.height} />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label htmlFor="weight" className="text-xs">
                                        Body Weight
                                    </Label>
                                    <Input
                                        id="weight"
                                        value={data.weight}
                                        onChange={(e) =>
                                            setData('weight', e.target.value)
                                        }
                                        className="rounded-[8px]"
                                        placeholder="e.g. 80 kg"
                                    />
                                    <InputError message={errors.weight} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="emergency_contact_name"
                                        className="text-xs"
                                    >
                                        Emergency Contact Name
                                    </Label>
                                    <Input
                                        id="emergency_contact_name"
                                        value={data.emergency_contact_name}
                                        onChange={(e) =>
                                            setData(
                                                'emergency_contact_name',
                                                e.target.value,
                                            )
                                        }
                                        className="rounded-[8px]"
                                        placeholder="Guardian or Spouse Name"
                                    />
                                    <InputError
                                        message={errors.emergency_contact_name}
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="emergency_contact_phone"
                                        className="text-xs"
                                    >
                                        Emergency Contact Phone
                                    </Label>
                                    <Input
                                        id="emergency_contact_phone"
                                        value={data.emergency_contact_phone}
                                        onChange={(e) =>
                                            setData(
                                                'emergency_contact_phone',
                                                e.target.value,
                                            )
                                        }
                                        className="rounded-[8px]"
                                        placeholder="+91 99887 76655"
                                    />
                                    <InputError
                                        message={errors.emergency_contact_phone}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="fitness_goals"
                                    className="text-xs"
                                >
                                    Primary Athletic Goals
                                </Label>
                                <Input
                                    id="fitness_goals"
                                    value={data.fitness_goals}
                                    onChange={(e) =>
                                        setData('fitness_goals', e.target.value)
                                    }
                                    className="rounded-[8px]"
                                    placeholder="e.g. Hypertrophy, 100kg bench press, sub-20min 5k"
                                />
                                <InputError message={errors.fitness_goals} />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="medical_conditions"
                                    className="text-xs"
                                >
                                    Medical Conditions & Safety Disclosures
                                </Label>
                                <textarea
                                    id="medical_conditions"
                                    value={data.medical_conditions}
                                    onChange={(e) =>
                                        setData(
                                            'medical_conditions',
                                            e.target.value,
                                        )
                                    }
                                    rows={2}
                                    className="rounded-[8px] border border-input bg-background p-3 text-xs text-foreground focus:ring-1 focus:ring-brand-red focus:outline-none"
                                    placeholder="Disclose any cardiovascular conditions, asthma, or previous injuries..."
                                />
                                <InputError
                                    message={errors.medical_conditions}
                                />
                            </div>
                        </div>
                    )}

                    {/* Trainer Specific Fields: Coaching Specialization & Bio */}
                    {isTrainer && (
                        <div className="space-y-4 border-t border-border pt-4">
                            <div className="flex items-center gap-2">
                                <Award className="h-4 w-4 text-brand-red" />
                                <span className="text-xs font-bold tracking-wider text-foreground uppercase">
                                    Coaching Credentials & Public Bio
                                </span>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="job_title"
                                        className="text-xs"
                                    >
                                        Professional Title
                                    </Label>
                                    <Input
                                        id="job_title"
                                        value={data.job_title}
                                        onChange={(e) =>
                                            setData('job_title', e.target.value)
                                        }
                                        className="rounded-[8px]"
                                        placeholder="e.g. Senior Strength Coach"
                                    />
                                    <InputError message={errors.job_title} />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="specialization"
                                        className="text-xs"
                                    >
                                        Specialization
                                    </Label>
                                    <Input
                                        id="specialization"
                                        value={data.specialization}
                                        onChange={(e) =>
                                            setData(
                                                'specialization',
                                                e.target.value,
                                            )
                                        }
                                        className="rounded-[8px]"
                                        placeholder="e.g. Powerlifting, Olympic Lifts"
                                    />
                                    <InputError
                                        message={errors.specialization}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="bio" className="text-xs">
                                    Coaching Bio
                                </Label>
                                <textarea
                                    id="bio"
                                    value={data.bio}
                                    onChange={(e) =>
                                        setData('bio', e.target.value)
                                    }
                                    rows={3}
                                    className="rounded-[8px] border border-input bg-background p-3 text-xs text-foreground focus:ring-1 focus:ring-brand-red focus:outline-none"
                                    placeholder="Summary of coaching philosophy, certifications, and athlete experience..."
                                />
                                <InputError message={errors.bio} />
                            </div>
                        </div>
                    )}

                    {/* Submit Actions */}
                    <div className="flex items-center gap-3 pt-3">
                        <SquircleButton
                            type="submit"
                            variant="primary"
                            size="sm"
                            disabled={processing}
                            icon={Save}
                        >
                            {processing ? 'Saving...' : 'Save Profile Changes'}
                        </SquircleButton>

                        {recentlySuccessful && (
                            <span className="flex animate-in items-center gap-1.5 text-xs font-semibold text-emerald-400 fade-in">
                                <CheckCircle2 className="h-4 w-4" /> Changes
                                saved
                            </span>
                        )}
                    </div>
                </form>
            </div>

            {/* Account Deletion */}
            <div className="border-t border-border pt-6">
                <DeleteUser />
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: '/settings/profile',
        },
    ],
};
