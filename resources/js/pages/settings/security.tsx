import { Form, Head, useForm } from '@inertiajs/react';
import React, { useRef, useState } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { edit } from '@/routes/security';
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManagePasskeys from '@/components/manage-passkeys';
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import ManageTwoFactor from '@/components/manage-two-factor';
import {
    Laptop,
    Smartphone,
    Globe,
    CheckCircle2,
    LogOut,
    ShieldAlert,
    Clock,
    Lock,
} from 'lucide-react';

interface SessionItem {
    id: string;
    ip_address: string;
    is_current_device: boolean;
    last_active: string;
    user_agent?: string;
}

type Props = {
    passwordRules: string;
    sessions?: SessionItem[];
} & ManagePasskeysProps &
    ManageTwoFactorProps;

export default function Security(props: Props) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const [logoutModalOpen, setLogoutModalOpen] = useState(false);

    const {
        data: logoutData,
        setData: setLogoutData,
        delete: destroySessions,
        processing: logoutProcessing,
        errors: logoutErrors,
        reset: resetLogout,
    } = useForm({
        password: '',
    });

    const handleLogoutOtherSessions = (e: React.FormEvent) => {
        e.preventDefault();
        destroySessions('/settings/sessions', {
            preserveScroll: true,
            onSuccess: () => {
                setLogoutModalOpen(false);
                resetLogout();
            },
        });
    };

    return (
        <>
            <Head title="Security Settings — FitForge" />

            <h1 className="sr-only">Security settings</h1>

            {/* SECTION 1: PASSWORD */}
            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Update Password"
                    description="Ensure your account is using a long, random password to stay secure."
                />

                <Form
                    {...SecurityController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    resetOnError={[
                        'password',
                        'password_confirmation',
                        'current_password',
                    ]}
                    resetOnSuccess
                    onError={(errors) => {
                        if (errors.password) {
                            passwordInput.current?.focus();
                        }

                        if (errors.current_password) {
                            currentPasswordInput.current?.focus();
                        }
                    }}
                    className="space-y-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <div className="grid gap-1.5">
                                <Label htmlFor="current_password" className="text-xs font-semibold">
                                    Current Password
                                </Label>

                                <PasswordInput
                                    id="current_password"
                                    ref={currentPasswordInput}
                                    name="current_password"
                                    className="block w-full rounded-[8px]"
                                    autoComplete="current-password"
                                    placeholder="Enter current password"
                                />

                                <InputError message={errors.current_password} />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="password" className="text-xs font-semibold">New Password</Label>

                                    <PasswordInput
                                        id="password"
                                        ref={passwordInput}
                                        name="password"
                                        className="block w-full rounded-[8px]"
                                        autoComplete="new-password"
                                        placeholder="Min 8 characters"
                                        passwordrules={props.passwordRules}
                                    />

                                    <InputError message={errors.password} />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="password_confirmation" className="text-xs font-semibold">
                                        Confirm New Password
                                    </Label>

                                    <PasswordInput
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        className="block w-full rounded-[8px]"
                                        autoComplete="new-password"
                                        placeholder="Repeat new password"
                                        passwordrules={props.passwordRules}
                                    />

                                    <InputError
                                        message={errors.password_confirmation}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-4 pt-1">
                                <Button
                                    disabled={processing}
                                    data-test="update-password-button"
                                    className="rounded-[8px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                                >
                                    Save New Password
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            {/* SECTION 2: TWO FACTOR AUTH */}
            <div className="pt-6 border-t border-border">
                <ManageTwoFactor
                    canManageTwoFactor={props.canManageTwoFactor}
                    requiresConfirmation={props.requiresConfirmation}
                    twoFactorEnabled={props.twoFactorEnabled}
                />
            </div>

            {/* SECTION 3: PASSKEYS / HARDWARE KEYS */}
            <div className="pt-6 border-t border-border">
                <ManagePasskeys
                    canManagePasskeys={props.canManagePasskeys}
                    passkeys={props.passkeys}
                />
            </div>

            {/* SECTION 4: ACTIVE BROWSER SESSIONS */}
            <div className="pt-6 border-t border-border space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <Heading
                            variant="small"
                            title="Active Device Sessions"
                            description="Monitor and manage all web sessions currently logged into your FitForge account across mobile phones, desk kiosks, and laptops."
                        />
                    </div>
                    {props.sessions && props.sessions.length > 1 && (
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            onClick={() => setLogoutModalOpen(true)}
                            className="text-xs border-rose-500/30 text-rose-400 hover:bg-rose-500/10"
                            icon={LogOut}
                        >
                            Log Out Other Devices
                        </SquircleButton>
                    )}
                </div>

                <div className="space-y-2.5">
                    {props.sessions && props.sessions.length > 0 ? (
                        props.sessions.map((session) => {
                            const isMobile = session.user_agent?.toLowerCase().includes('mobile') || session.user_agent?.toLowerCase().includes('android') || session.user_agent?.toLowerCase().includes('iphone');
                            const DeviceIcon = isMobile ? Smartphone : Laptop;

                            return (
                                <div
                                    key={session.id}
                                    className={`p-3.5 rounded-[10px] border flex items-center justify-between gap-3 text-xs transition-colors ${
                                        session.is_current_device
                                            ? 'bg-amber-500/5 border-amber-500/30'
                                            : 'bg-card border-border'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-[8px] ${session.is_current_device ? 'bg-amber-500/20 text-brand-gold' : 'bg-muted text-muted-foreground'}`}>
                                            <DeviceIcon className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-foreground">
                                                    {isMobile ? 'Mobile Smartphone' : 'Desktop Browser'}
                                                </span>
                                                {session.is_current_device && (
                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                                                        This Device
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                                                IP: {session.ip_address} &middot; Active {session.last_active}
                                            </p>
                                        </div>
                                    </div>

                                    {session.is_current_device ? (
                                        <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                                            <CheckCircle2 className="w-3.5 h-3.5" /> Live
                                        </div>
                                    ) : (
                                        <span className="text-[11px] text-muted-foreground">Session active</span>
                                    )}
                                </div>
                            );
                        })
                    ) : (
                        <div className="p-4 rounded-[10px] bg-card border border-border text-xs text-muted-foreground text-center">
                            Standard single-session protection active.
                        </div>
                    )}
                </div>

                {/* Log Out Other Sessions Modal */}
                {logoutModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
                        <div className="w-full max-w-md p-6 rounded-[14px] bg-card border border-border space-y-4 shadow-2xl">
                            <div className="flex items-start gap-3">
                                <div className="p-2 rounded-[8px] bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                    <ShieldAlert className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm text-foreground">Log Out Other Device Sessions</h3>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Please enter your password to confirm terminating all active sessions on other phones and computers.
                                    </p>
                                </div>
                            </div>

                            <form onSubmit={handleLogoutOtherSessions} className="space-y-4">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="session_password" className="text-xs font-semibold">Your Password</Label>
                                    <PasswordInput
                                        id="session_password"
                                        value={logoutData.password}
                                        onChange={(e) => setLogoutData('password', e.target.value)}
                                        className="rounded-[8px]"
                                        placeholder="Enter password to verify"
                                        autoFocus
                                    />
                                    <InputError message={logoutErrors.password} />
                                </div>

                                <div className="flex items-center justify-end gap-2.5 pt-2">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setLogoutModalOpen(false);
                                            resetLogout();
                                        }}
                                        className="rounded-[8px] text-xs"
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={logoutProcessing}
                                        className="rounded-[8px] text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white"
                                    >
                                        {logoutProcessing ? 'Terminating...' : 'Log Out Other Devices'}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

Security.layout = {
    breadcrumbs: [
        {
            title: 'Security settings',
            href: edit(),
        },
    ],
};
