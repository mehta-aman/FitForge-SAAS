import React, { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { AuthShell } from '@/components/auth/auth-shell';
import {
    CapsLockWarning,
    EmailTypoHint,
} from '@/components/auth/auth-ux';
import { DemoQuickLogin } from '@/components/auth/demo-quick-login';
import { BrandLogo } from '@/components/brand-logo';
import InputError from '@/components/input-error';
import PasskeyVerify from '@/components/passkey-verify';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail } from 'lucide-react';

interface Props {
    status?: string;
    canResetPassword?: boolean;
}

/**
 * Apple Liquid Glass sign-in page styled in FitForge Racing Red.
 *
 * Frontend stays clean and neutral while the backend Fortify + Workspace
 * dispatcher handles unified multi-role routing transparently.
 */
export default function Login({ status, canResetPassword = true }: Props) {
    const { tenant } = usePage().props as {
        tenant?: { name: string; slug: string } | null;
    };

    const [showPassword, setShowPassword] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(store.url(), {
            onFinish: () => reset('password'),
        });
    };

    const handleKeyState = (e: React.KeyboardEvent<HTMLInputElement>) => {
        setCapsLockOn(e.getModifierState('CapsLock'));
    };

    const fillDemoCredentials = (email: string, password: string) => {
        setData((prev) => ({
            ...prev,
            email,
            password,
        }));
    };

    return (
        <AuthShell
            maxWidthClass="max-w-[448px]"
            headerAction={
                <Link
                    href={register()}
                    className="liquid-glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-red/40 hover:text-brand-red"
                >
                    Create account
                </Link>
            }
        >
            <Head
                title={
                    tenant ? `Sign in — ${tenant.name}` : 'Sign in — FitForge'
                }
            />

            <div className="space-y-5">
                {/* Apple Liquid Glass Card */}
                <div className="liquid-glass-card rounded-[26px] p-6 sm:p-8">
                    {/* Segmented Pill Switcher */}
                    <div className="liquid-glass-pill mb-6 grid grid-cols-2 rounded-2xl p-1">
                        <span className="rounded-xl bg-white py-2 text-center text-xs font-bold text-foreground shadow-sm dark:bg-white/12 dark:text-white">
                            Sign in
                        </span>
                        <Link
                            href={register()}
                            className="rounded-xl py-2 text-center text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                        >
                            Create account
                        </Link>
                    </div>

                    <div className="mb-6 space-y-1.5">
                        {!tenant && (
                            <div className="mb-2 inline-flex items-center gap-2">
                                <BrandLogo
                                    variant="symbol"
                                    size="xs"
                                    className="h-4 w-auto"
                                />
                                <span className="text-[11px] font-bold tracking-widest text-brand-red uppercase">
                                    FitForge
                                </span>
                            </div>
                        )}
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            {tenant
                                ? `Sign in to ${tenant.name}`
                                : 'Welcome back'}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {tenant
                                ? `Enter your email and password to access ${tenant.name}.`
                                : 'Enter your email and password to continue.'}
                        </p>
                    </div>

                    {status && (
                        <div className="mb-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            {status}
                        </div>
                    )}

                    {/* WebAuthn passkey quick sign-in when browser supports it */}
                    <PasskeyVerify />

                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="email"
                                className="text-xs font-semibold text-foreground"
                            >
                                Email address
                            </Label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    required
                                    autoFocus
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                />
                            </div>
                            <EmailTypoHint
                                email={data.email}
                                onApply={(corrected) =>
                                    setData('email', corrected)
                                }
                            />
                            <InputError message={errors.email} />
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <Label
                                    htmlFor="password"
                                    className="text-xs font-semibold text-foreground"
                                >
                                    Password
                                </Label>
                                {canResetPassword && (
                                    <Link
                                        href={request()}
                                        className="text-xs font-semibold text-brand-red transition-colors hover:text-brand-red-hover hover:underline"
                                    >
                                        Forgot password?
                                    </Link>
                                )}
                            </div>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    onKeyDown={handleKeyState}
                                    onKeyUp={handleKeyState}
                                    onBlur={() => setCapsLockOn(false)}
                                    required
                                    autoComplete="current-password"
                                    placeholder="Enter your password"
                                    className="liquid-glass-input h-11.5 w-full rounded-[14px] pr-11 pl-10 text-sm text-foreground placeholder:text-muted-foreground"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((prev) => !prev)
                                    }
                                    aria-label={
                                        showPassword
                                            ? 'Hide password'
                                            : 'Show password'
                                    }
                                    tabIndex={-1}
                                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                            <CapsLockWarning visible={capsLockOn} />
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center gap-2.5 pt-0.5">
                            <Checkbox
                                id="remember"
                                checked={data.remember}
                                onCheckedChange={(checked) =>
                                    setData('remember', Boolean(checked))
                                }
                            />
                            <Label
                                htmlFor="remember"
                                className="cursor-pointer text-xs font-medium text-muted-foreground"
                            >
                                Keep me signed in
                            </Label>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="liquid-red-button mt-2 inline-flex h-11.5 w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-4 text-sm font-bold disabled:pointer-events-none disabled:opacity-60"
                        >
                            {processing ? (
                                <>
                                    <Spinner />
                                    <span>Signing in...</span>
                                </>
                            ) : (
                                <>
                                    <span>Sign in</span>
                                    <ArrowRight className="h-4 w-4" />
                                </>
                            )}
                        </button>
                    </form>

                    {!tenant && (
                        <div className="mt-6 border-t border-black/[0.06] pt-4 text-center text-xs text-muted-foreground dark:border-white/[0.08]">
                            <p className="flex items-center justify-center gap-1.5">
                                <Building2 className="h-3.5 w-3.5 text-brand-red" />
                                <span>Managing a fitness facility?</span>
                                <Link
                                    href="/register-gym"
                                    className="font-semibold text-foreground underline-offset-4 transition-colors hover:text-brand-red hover:underline"
                                >
                                    Register your gym
                                </Link>
                            </p>
                        </div>
                    )}
                </div>

                {/* TODO(launch): Remove DemoQuickLogin before final public production launch */}
                <DemoQuickLogin
                    onFillCredentials={fillDemoCredentials}
                    activeEmail={data.email}
                />
            </div>
        </AuthShell>
    );
}
