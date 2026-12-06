import React, { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { Cake, Check, X } from 'lucide-react';
import { BirthdateSelectField } from '@/components/onboarding/member-biometrics-wizard';

/**
 * Displays a compact one-click prompt for any logged-in user whose users.birthdate
 * has not yet been recorded (legacy accounts, owners, trainers, staff, or existing members).
 */
export function MissingBirthdateBanner() {
    const { auth } = usePage().props as {
        auth?: {
            user?: {
                id: number;
                name?: string;
                birthdate?: string | null;
            } | null;
        };
    };

    const user = auth?.user;
    const [dismissed, setDismissed] = useState(false);
    const [birthdate, setBirthdate] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | undefined>(undefined);

    if (!user || user.birthdate || dismissed) {
        return null;
    }

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!birthdate) {
            setError('Please select Day, Month, and Year.');
            return;
        }
        setSaving(true);
        setError(undefined);
        router.patch(
            '/api/user/birthdate',
            { birthdate },
            {
                preserveScroll: true,
                onSuccess: () => setSaving(false),
                onError: (errs) => {
                    setSaving(false);
                    setError(errs.birthdate || 'Unable to save birthdate.');
                },
            },
        );
    };

    return (
        <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-4 py-3 text-xs backdrop-blur-md">
            <form
                onSubmit={handleSave}
                className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
            >
                <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                        <Cake className="h-4 w-4" />
                    </span>
                    <div>
                        <p className="font-bold text-foreground">
                            Add your birthdate to complete your account profile
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            Your date of birth powers age-calibrated BMR,
                            calorie tracking, and account completeness.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-end gap-2">
                    <div className="w-full sm:w-72">
                        <BirthdateSelectField
                            value={birthdate}
                            onChange={setBirthdate}
                            label="Date of Birth"
                            surface="workspace"
                            error={error}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={saving || !birthdate}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] bg-brand-red px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Check className="h-3.5 w-3.5" />
                        <span>{saving ? 'Saving...' : 'Save Birthdate'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setDismissed(true)}
                        aria-label="Dismiss birthdate reminder"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-border text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </form>
        </div>
    );
}
