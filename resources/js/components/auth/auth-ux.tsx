import React from 'react';
import { AlertTriangle, Check, Sparkles } from 'lucide-react';

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'hotmal.com': 'hotmail.com',
    'hotmial.com': 'hotmail.com',
    'outlok.com': 'outlook.com',
    'iclod.com': 'icloud.com',
};

/**
 * Suggests a corrected email address when a common domain typo is detected.
 */
export function getEmailTypoSuggestion(email: string): string | null {
    const trimmed = email.trim();
    const atIndex = trimmed.indexOf('@');
    if (atIndex <= 0) return null;

    const localPart = trimmed.slice(0, atIndex);
    const domain = trimmed.slice(atIndex + 1).toLowerCase();
    const correctedDomain = COMMON_DOMAIN_TYPOS[domain];

    return correctedDomain ? `${localPart}@${correctedDomain}` : null;
}

/**
 * Clickable email typo correction hint chip.
 */
export function EmailTypoHint({
    email,
    onApply,
}: {
    email: string;
    onApply: (corrected: string) => void;
}) {
    const suggestion = getEmailTypoSuggestion(email);
    if (!suggestion) return null;

    return (
        <button
            type="button"
            onClick={() => onApply(suggestion)}
            className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-brand-red/30 bg-brand-red/10 px-2.5 py-0.5 text-[11px] font-medium text-brand-red transition-colors hover:bg-brand-red/15"
        >
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>
                Did you mean <strong className="underline">{suggestion}</strong>?
            </span>
        </button>
    );
}

/**
 * Subtle Caps Lock active badge for password inputs.
 */
export function CapsLockWarning({ visible }: { visible: boolean }) {
    if (!visible) return null;

    return (
        <div
            role="status"
            className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300"
        >
            <AlertTriangle className="h-3 w-3 shrink-0" />
            <span>Caps Lock is on</span>
        </div>
    );
}

/**
 * Real-time password strength bar & checklist for account registration flows.
 */
export function PasswordStrengthMeter({ password }: { password: string }) {
    if (!password) return null;

    const checks = [
        { label: '8+ chars', ok: password.length >= 8 },
        { label: 'Uppercase', ok: /[A-Z]/.test(password) },
        { label: 'Number', ok: /\d/.test(password) },
        { label: 'Symbol', ok: /[^A-Za-z0-9]/.test(password) },
    ];

    const score = checks.filter((c) => c.ok).length;
    const strengthLabel =
        score <= 1
            ? 'Weak'
            : score === 2
              ? 'Fair'
              : score === 3
                ? 'Good'
                : 'Strong';

    const barColor =
        score <= 1
            ? 'bg-brand-red'
            : score === 2
              ? 'bg-amber-500'
              : score === 3
                ? 'bg-sky-500'
                : 'bg-emerald-500';

    return (
        <div className="mt-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
                <div className="grid flex-1 grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((segment) => (
                        <div
                            key={segment}
                            className={`h-1 rounded-full transition-colors duration-200 ${
                                score >= segment
                                    ? barColor
                                    : 'bg-foreground/10 dark:bg-white/10'
                            }`}
                        />
                    ))}
                </div>
                <span className="text-[11px] font-semibold text-muted-foreground">
                    {strengthLabel}
                </span>
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1">
                {checks.map((check) => (
                    <span
                        key={check.label}
                        className={`inline-flex items-center gap-1 text-[11px] transition-colors ${
                            check.ok
                                ? 'font-medium text-emerald-600 dark:text-emerald-400'
                                : 'text-muted-foreground'
                        }`}
                    >
                        <Check
                            className={`h-3 w-3 ${
                                check.ok ? 'opacity-100' : 'opacity-30'
                            }`}
                        />
                        {check.label}
                    </span>
                ))}
            </div>
        </div>
    );
}
