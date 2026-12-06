import React from 'react';

interface AnatomicalMuscleMapProps {
    primaryMuscle?: string | null;
    secondaryMuscles?: string[] | string | null;
    className?: string;
}

function normalizeMuscleKey(value?: string | null): string {
    const v = (value || '').toLowerCase();
    if (v.includes('chest') || v.includes('pec')) return 'chest';
    if (v.includes('back') || v.includes('lat') || v.includes('rhomboid'))
        return 'back';
    if (v.includes('shoulder') || v.includes('delt') || v.includes('trap'))
        return 'shoulders';
    if (v.includes('bicep')) return 'biceps';
    if (v.includes('tricep')) return 'triceps';
    if (v.includes('forearm') || v.includes('wrist')) return 'forearms';
    if (v.includes('quad')) return 'quads';
    if (v.includes('hamstring')) return 'hamstrings';
    if (v.includes('glute')) return 'glutes';
    if (v.includes('calf') || v.includes('calves')) return 'calves';
    if (v.includes('core') || v.includes('ab') || v.includes('oblique'))
        return 'core';
    if (
        v.includes('full') ||
        v.includes('cardio') ||
        v.includes('mobility') ||
        v.includes('flex')
    ) {
        return 'full';
    }
    return 'core';
}

/**
 * Dark-studio Front & Back 3D-shaded anatomical mannequin highlighting exact
 * primary (#F01824) and secondary (#F59E0B) target muscle groups.
 */
export function AnatomicalMuscleMap({
    primaryMuscle,
    secondaryMuscles,
    className = '',
}: AnatomicalMuscleMapProps) {
    const primary = normalizeMuscleKey(primaryMuscle);
    const secondaryList = (
        Array.isArray(secondaryMuscles)
            ? secondaryMuscles
            : typeof secondaryMuscles === 'string'
              ? secondaryMuscles.split(',')
              : []
    ).map((m) => normalizeMuscleKey(m));

    const fillFor = (zone: string): string => {
        if (primary === 'full') return 'url(#primaryGlow)';
        if (primary === zone) return 'url(#primaryGlow)';
        if (secondaryList.includes(zone)) return 'url(#secondaryGlow)';
        return 'transparent';
    };

    const opacityFor = (zone: string): number => {
        if (primary === 'full') return 0.55;
        if (primary === zone) return 0.92;
        if (secondaryList.includes(zone)) return 0.58;
        return 0;
    };

    return (
        <svg
            viewBox="0 0 480 270"
            fill="none"
            className={className}
            role="img"
            aria-label={`Target muscle anatomy: ${primaryMuscle || 'Full Body'}`}
        >
            <defs>
                <radialGradient id="mmBg" cx="50%" cy="45%" r="65%">
                    <stop offset="0%" stopColor="#232834" />
                    <stop offset="60%" stopColor="#141720" />
                    <stop offset="100%" stopColor="#0C0E13" />
                </radialGradient>
                <linearGradient id="mmBody" x1="0.2" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#E2E8F0" />
                    <stop offset="55%" stopColor="#94A3B8" />
                    <stop offset="100%" stopColor="#475569" />
                </linearGradient>
                <linearGradient id="mmShorts" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#2E333D" />
                    <stop offset="100%" stopColor="#14161B" />
                </linearGradient>
                <radialGradient id="primaryGlow" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#FF6B4A" />
                    <stop offset="55%" stopColor="#F01824" />
                    <stop offset="100%" stopColor="#991B1B" />
                </radialGradient>
                <radialGradient id="secondaryGlow" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#FBBF24" />
                    <stop offset="65%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                </radialGradient>
                <filter
                    id="mmBloom"
                    x="-40%"
                    y="-40%"
                    width="180%"
                    height="180%"
                >
                    <feGaussianBlur stdDeviation="4" result="b" />
                    <feMerge>
                        <feMergeNode in="b" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
            </defs>

            <rect width="480" height="270" fill="url(#mmBg)" />
            <ellipse
                cx="145"
                cy="245"
                rx="58"
                ry="8"
                fill="#000000"
                fillOpacity="0.55"
            />
            <ellipse
                cx="335"
                cy="245"
                rx="58"
                ry="8"
                fill="#000000"
                fillOpacity="0.55"
            />

            {/* ================= FRONT MANNEQUIN (x=145) ================= */}
            <g transform="translate(145, 16)">
                {/* Head & Neck */}
                <ellipse cx="0" cy="18" rx="11" ry="14" fill="url(#mmBody)" />
                <rect
                    x="-5"
                    y="29"
                    width="10"
                    height="9"
                    rx="3"
                    fill="url(#mmBody)"
                />
                {/* Torso */}
                <path
                    d="M-24,40 Q0,34 24,40 L18,98 Q0,103 -18,98 Z"
                    fill="url(#mmBody)"
                />
                {/* Arms */}
                <path
                    d="M-24,42 L-38,84 L-44,122 L-35,124 L-27,86 L-18,50 Z"
                    fill="url(#mmBody)"
                />
                <path
                    d="M24,42 L38,84 L44,122 L35,124 L27,86 L18,50 Z"
                    fill="url(#mmBody)"
                />
                {/* Legs */}
                <path
                    d="M-17,98 L-21,158 L-23,216 L-11,218 L-6,158 L-2,102 Z"
                    fill="url(#mmBody)"
                />
                <path
                    d="M17,98 L21,158 L23,216 L11,218 L6,158 L2,102 Z"
                    fill="url(#mmBody)"
                />
                {/* Shorts */}
                <path
                    d="M-19,95 Q0,91 19,95 L22,126 L4,128 L0,116 L-4,128 L-22,126 Z"
                    fill="url(#mmShorts)"
                />

                {/* Muscle Highlight Overlays (Front) */}
                {/* Chest */}
                <ellipse
                    cx="-9"
                    cy="54"
                    rx="9"
                    ry="7"
                    fill={fillFor('chest')}
                    fillOpacity={opacityFor('chest')}
                    filter="url(#mmBloom)"
                />
                <ellipse
                    cx="9"
                    cy="54"
                    rx="9"
                    ry="7"
                    fill={fillFor('chest')}
                    fillOpacity={opacityFor('chest')}
                    filter="url(#mmBloom)"
                />
                {/* Shoulders */}
                <circle
                    cx="-22"
                    cy="44"
                    r="7"
                    fill={fillFor('shoulders')}
                    fillOpacity={opacityFor('shoulders')}
                    filter="url(#mmBloom)"
                />
                <circle
                    cx="22"
                    cy="44"
                    r="7"
                    fill={fillFor('shoulders')}
                    fillOpacity={opacityFor('shoulders')}
                    filter="url(#mmBloom)"
                />
                {/* Biceps */}
                <ellipse
                    cx="-26"
                    cy="67"
                    rx="4.5"
                    ry="11"
                    transform="rotate(14 -26 67)"
                    fill={fillFor('biceps')}
                    fillOpacity={opacityFor('biceps')}
                    filter="url(#mmBloom)"
                />
                <ellipse
                    cx="26"
                    cy="67"
                    rx="4.5"
                    ry="11"
                    transform="rotate(-14 26 67)"
                    fill={fillFor('biceps')}
                    fillOpacity={opacityFor('biceps')}
                    filter="url(#mmBloom)"
                />
                {/* Forearms */}
                <ellipse
                    cx="-37"
                    cy="99"
                    rx="4"
                    ry="13"
                    transform="rotate(10 -37 99)"
                    fill={fillFor('forearms')}
                    fillOpacity={opacityFor('forearms')}
                    filter="url(#mmBloom)"
                />
                <ellipse
                    cx="37"
                    cy="99"
                    rx="4"
                    ry="13"
                    transform="rotate(-10 37 99)"
                    fill={fillFor('forearms')}
                    fillOpacity={opacityFor('forearms')}
                    filter="url(#mmBloom)"
                />
                {/* Core / Abs */}
                <rect
                    x="-10"
                    y="65"
                    width="20"
                    height="31"
                    rx="6"
                    fill={fillFor('core')}
                    fillOpacity={opacityFor('core')}
                    filter="url(#mmBloom)"
                />
                {/* Quads */}
                <ellipse
                    cx="-12"
                    cy="144"
                    rx="7"
                    ry="19"
                    fill={fillFor('quads')}
                    fillOpacity={opacityFor('quads')}
                    filter="url(#mmBloom)"
                />
                <ellipse
                    cx="12"
                    cy="144"
                    rx="7"
                    ry="19"
                    fill={fillFor('quads')}
                    fillOpacity={opacityFor('quads')}
                    filter="url(#mmBloom)"
                />
            </g>

            {/* ================= BACK MANNEQUIN (x=335) ================= */}
            <g transform="translate(335, 16)">
                <ellipse cx="0" cy="18" rx="11" ry="14" fill="url(#mmBody)" />
                <rect
                    x="-5"
                    y="29"
                    width="10"
                    height="9"
                    rx="3"
                    fill="url(#mmBody)"
                />
                <path
                    d="M-24,40 Q0,34 24,40 L18,98 Q0,103 -18,98 Z"
                    fill="url(#mmBody)"
                />
                <path
                    d="M-24,42 L-38,84 L-44,122 L-35,124 L-27,86 L-18,50 Z"
                    fill="url(#mmBody)"
                />
                <path
                    d="M24,42 L38,84 L44,122 L35,124 L27,86 L18,50 Z"
                    fill="url(#mmBody)"
                />
                <path
                    d="M-17,98 L-21,158 L-23,216 L-11,218 L-6,158 L-2,102 Z"
                    fill="url(#mmBody)"
                />
                <path
                    d="M17,98 L21,158 L23,216 L11,218 L6,158 L2,102 Z"
                    fill="url(#mmBody)"
                />
                <path
                    d="M-19,95 Q0,91 19,95 L22,126 L4,128 L0,116 L-4,128 L-22,126 Z"
                    fill="url(#mmShorts)"
                />

                {/* Muscle Highlight Overlays (Back) */}
                {/* Upper & Mid Back / Lats */}
                <path
                    d="M-20,46 L0,41 L20,46 L14,88 L0,92 L-14,88 Z"
                    fill={fillFor('back')}
                    fillOpacity={opacityFor('back')}
                    filter="url(#mmBloom)"
                />
                {/* Rear Delts / Traps */}
                <circle
                    cx="-22"
                    cy="44"
                    r="7"
                    fill={fillFor('shoulders')}
                    fillOpacity={opacityFor('shoulders')}
                    filter="url(#mmBloom)"
                />
                <circle
                    cx="22"
                    cy="44"
                    r="7"
                    fill={fillFor('shoulders')}
                    fillOpacity={opacityFor('shoulders')}
                    filter="url(#mmBloom)"
                />
                {/* Triceps */}
                <ellipse
                    cx="-26"
                    cy="67"
                    rx="4.5"
                    ry="11"
                    transform="rotate(14 -26 67)"
                    fill={fillFor('triceps')}
                    fillOpacity={opacityFor('triceps')}
                    filter="url(#mmBloom)"
                />
                <ellipse
                    cx="26"
                    cy="67"
                    rx="4.5"
                    ry="11"
                    transform="rotate(-14 26 67)"
                    fill={fillFor('triceps')}
                    fillOpacity={opacityFor('triceps')}
                    filter="url(#mmBloom)"
                />
                {/* Glutes */}
                <ellipse
                    cx="-10"
                    cy="109"
                    rx="10"
                    ry="11"
                    fill={fillFor('glutes')}
                    fillOpacity={opacityFor('glutes')}
                    filter="url(#mmBloom)"
                />
                <ellipse
                    cx="10"
                    cy="109"
                    rx="10"
                    ry="11"
                    fill={fillFor('glutes')}
                    fillOpacity={opacityFor('glutes')}
                    filter="url(#mmBloom)"
                />
                {/* Hamstrings */}
                <ellipse
                    cx="-12"
                    cy="146"
                    rx="6.5"
                    ry="18"
                    fill={fillFor('hamstrings')}
                    fillOpacity={opacityFor('hamstrings')}
                    filter="url(#mmBloom)"
                />
                <ellipse
                    cx="12"
                    cy="146"
                    rx="6.5"
                    ry="18"
                    fill={fillFor('hamstrings')}
                    fillOpacity={opacityFor('hamstrings')}
                    filter="url(#mmBloom)"
                />
                {/* Calves */}
                <ellipse
                    cx="-14"
                    cy="186"
                    rx="5.5"
                    ry="14"
                    fill={fillFor('calves')}
                    fillOpacity={opacityFor('calves')}
                    filter="url(#mmBloom)"
                />
                <ellipse
                    cx="14"
                    cy="186"
                    rx="5.5"
                    ry="14"
                    fill={fillFor('calves')}
                    fillOpacity={opacityFor('calves')}
                    filter="url(#mmBloom)"
                />
            </g>

            {/* Subtle Front / Back labels */}
            <text
                x="145"
                y="258"
                textAnchor="middle"
                fill="#64748B"
                fontSize="9"
                fontFamily="ui-monospace, monospace"
                fontWeight="700"
                letterSpacing="0.08em"
            >
                ANTERIOR
            </text>
            <text
                x="335"
                y="258"
                textAnchor="middle"
                fill="#64748B"
                fontSize="9"
                fontFamily="ui-monospace, monospace"
                fontWeight="700"
                letterSpacing="0.08em"
            >
                POSTERIOR
            </text>
        </svg>
    );
}
