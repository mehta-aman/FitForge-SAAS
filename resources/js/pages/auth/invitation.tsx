import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BrandLogo } from '@/components/brand-logo';
import { Building2, ShieldCheck, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';

interface Props {
    status?: string;
    message?: string;
    invitation?: {
        uuid: string;
        email: string;
        role: string;
        role_label: string;
        gym_name: string;
        gym_slug?: string;
        inviter_name: string;
        expires_at?: string;
    };
    gym?: {
        name: string;
    };
    user_exists?: boolean;
    is_authenticated?: boolean;
    authenticated_email?: string | null;
    email_matches?: boolean | null;
}

export default function InvitationView({
    status,
    message,
    invitation,
    gym,
    user_exists,
    is_authenticated,
    authenticated_email,
    email_matches,
}: Props) {
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [loading, setLoading] = useState(false);

    // Extract token from current URL pathname
    const token = typeof window !== 'undefined'
        ? window.location.pathname.split('/')[2] || ''
        : '';

    const handleAccept = (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        const payload: Record<string, string> = {};
        if (!is_authenticated) {
            if (user_exists) {
                payload.password = password;
            } else {
                payload.name = name;
                payload.password = password;
                payload.password_confirmation = passwordConfirmation;
            }
        }

        router.post(`/invitations/${token}/accept`, payload, {
            onFinish: () => setLoading(false),
        });
    };

    const handleDecline = () => {
        if (!confirm('Are you sure you want to decline this staff invitation?')) return;
        setLoading(true);
        router.post(`/invitations/${token}/decline`, {}, {
            onFinish: () => setLoading(false),
        });
    };

    // Terminal or invalid states
    if (status && status !== 'pending') {
        const isExpired = status === 'expired';
        const isAccepted = status === 'accepted';

        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-slate-100">
                <Head title="Staff Invitation — FitForge" />
                <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-2xl backdrop-blur-xl">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-slate-400">
                        {isAccepted ? (
                            <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                        ) : isExpired ? (
                            <AlertCircle className="h-8 w-8 text-amber-400" />
                        ) : (
                            <XCircle className="h-8 w-8 text-rose-400" />
                        )}
                    </div>
                    <h2 className="text-xl font-bold text-white">
                        {isAccepted ? 'Invitation Already Accepted' : isExpired ? 'Invitation Expired' : 'Invitation Unavailable'}
                    </h2>
                    <p className="mt-2 text-sm text-slate-400">
                        {message ?? 'This staff invitation link is no longer valid.'}
                    </p>
                    <div className="mt-6">
                        <Button
                            variant="outline"
                            onClick={() => router.visit('/login')}
                            className="w-full border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white"
                        >
                            Return to Login
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    const gymName = invitation?.gym_name ?? gym?.name ?? 'FitForge Facility';

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-slate-100 sm:px-6 lg:px-8">
            <Head title={`Staff Invitation — ${gymName}`} />

            <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl">
                {/* Header */}
                <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
                        <Building2 className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">{gymName}</h2>
                    <p className="mt-1 text-sm text-slate-400">
                        {invitation?.inviter_name} has invited you to join the staff team.
                    </p>
                </div>

                {/* Role Details */}
                <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="text-slate-400">Designated Role</span>
                        <span className="font-semibold text-emerald-400">{invitation?.role_label}</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-slate-400">Invited Email</span>
                        <span className="font-mono text-xs text-slate-300">{invitation?.email}</span>
                    </div>
                </div>

                {/* Email mismatch warning */}
                {is_authenticated && email_matches === false && (
                    <div className="rounded-xl border border-rose-900/40 bg-rose-950/20 p-3 text-xs text-rose-300">
                        <p className="font-semibold">Account Mismatch</p>
                        <p className="mt-1">
                            You are logged in as <strong>{authenticated_email}</strong>, but this invitation was issued to{' '}
                            <strong>{invitation?.email}</strong>. Please log out and sign in with the correct account.
                        </p>
                    </div>
                )}

                {/* Acceptance Form */}
                <form onSubmit={handleAccept} className="space-y-4">
                    {!is_authenticated && !user_exists && (
                        <>
                            <div className="space-y-1">
                                <Label htmlFor="name" className="text-xs text-slate-300">Full Name</Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter your name"
                                    className="border-slate-700 bg-slate-950 text-white"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="password" className="text-xs text-slate-300">Create Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="At least 12 characters"
                                    className="border-slate-700 bg-slate-950 text-white"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="password_confirmation" className="text-xs text-slate-300">Confirm Password</Label>
                                <Input
                                    id="password_confirmation"
                                    type="password"
                                    required
                                    value={passwordConfirmation}
                                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                                    placeholder="Re-enter password"
                                    className="border-slate-700 bg-slate-950 text-white"
                                />
                            </div>
                        </>
                    )}

                    {!is_authenticated && user_exists && (
                        <div className="space-y-1">
                            <Label htmlFor="existing_password" className="text-xs text-slate-300">Enter Your Password</Label>
                            <Input
                                id="existing_password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter password for this account"
                                className="border-slate-700 bg-slate-950 text-white"
                            />
                        </div>
                    )}

                    <div className="pt-2 space-y-2">
                        <Button
                            type="submit"
                            disabled={loading || (is_authenticated && email_matches === false)}
                            className="w-full bg-emerald-600 font-semibold text-white hover:bg-emerald-500"
                        >
                            <ShieldCheck className="mr-2 h-4 w-4" />
                            {is_authenticated
                                ? 'Accept & Join Facility'
                                : user_exists
                                ? 'Log In & Accept'
                                : 'Create Account & Accept'}
                        </Button>

                        <Button
                            type="button"
                            variant="ghost"
                            disabled={loading}
                            onClick={handleDecline}
                            className="w-full text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                        >
                            Decline Invitation
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
