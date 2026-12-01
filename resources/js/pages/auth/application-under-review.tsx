import React from 'react';
import { Head, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { GymLogo } from '@/components/gym-logo';
import { Clock, ShieldAlert, LogOut, Building2 } from 'lucide-react';

interface Props {
    user: {
        name: string;
        email: string;
        global_approval_status: string;
    };
    facility: {
        name: string;
        slug?: string;
        logo_url?: string;
        membership_status: string;
        designated_role?: string;
    } | null;
    message?: string;
}

export default function ApplicationUnderReview({ user, facility, message }: Props) {
    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-slate-100 sm:px-6 lg:px-8">
            <Head title="Application Under Review — FitForge" />

            <div className="w-full max-w-md space-y-8 rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl">
                {/* Brand Logo Header */}
                <div className="flex justify-center">
                    <GymLogo gym={facility} size="lg" rounded="xl" className="shadow-md" />
                </div>

                {/* Header Icon */}
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/20">
                    <Clock className="h-8 w-8 animate-pulse" />
                </div>

                <div className="text-center">
                    <h2 className="text-2xl font-bold tracking-tight text-white">Application Under Review</h2>
                    <p className="mt-2 text-sm text-slate-400">
                        {message ?? 'Your staff onboarding application has been received and is currently under review.'}
                    </p>
                </div>

                {/* Facility & Role Information */}
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
                    {facility && (
                        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                            <span className="flex items-center gap-2 text-slate-400">
                                <Building2 className="h-4 w-4" /> Facility
                            </span>
                            <span className="font-semibold text-slate-200">{facility.name}</span>
                        </div>
                    )}
                    {facility?.designated_role && (
                        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                            <span className="text-slate-400">Designated Role</span>
                            <span className="font-medium capitalize text-amber-400">
                                {facility.designated_role.replace('_', ' ')}
                            </span>
                        </div>
                    )}
                    <div className="flex items-center justify-between">
                        <span className="text-slate-400">Account Identity</span>
                        <span className="font-mono text-xs text-slate-300">{user.email}</span>
                    </div>
                </div>

                {/* Security Sandbox Notice */}
                <div className="rounded-xl border border-blue-900/30 bg-blue-950/20 p-4 text-xs text-blue-300">
                    <div className="flex items-center gap-2 font-semibold">
                        <ShieldAlert className="h-4 w-4 text-blue-400" />
                        Operational Isolation Policy
                    </div>
                    <p className="mt-1 leading-relaxed text-blue-300/80">
                        Operational tools, member data, and financial ledgers remain strictly locked until an authorized
                        facility administrator completes verification.
                    </p>
                </div>

                {/* Actions */}
                <div className="pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleLogout}
                        className="w-full border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white"
                    >
                        <LogOut className="mr-2 h-4 w-4" />
                        Log Out
                    </Button>
                </div>
            </div>
        </div>
    );
}
