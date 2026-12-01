import React, { useState, useMemo, useEffect } from 'react';
import { useForm, router } from '@inertiajs/react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
    UserCheck,
    QrCode,
    Shield,
    HeartPulse,
    Activity,
    Copy,
    Check,
    Save,
    Calendar,
    Phone,
    Mail,
    Building2,
    Dumbbell,
    CheckCircle2,
    ArrowRight,
    User,
    LayoutDashboard,
    Ruler,
    Scale,
    Flame,
    Zap,
    Target,
    Droplets,
    Clock,
    Sparkles,
    RotateCcw,
    TrendingUp,
    TrendingDown,
    Plus,
    Pencil,
    Trash2,
    X,
    Sliders,
} from 'lucide-react';
import type { LiveDatabase } from '@/types/dashboard';
import {
    loadSplitPresets,
    saveSplitPresets,
    loadActivePresetId,
    saveActivePresetId,
    resetSplitPresetsToDefault,
    SplitPreset,
    SplitDay,
} from '@/config/workout-split-presets';

interface MemberProfileProps {
    liveDatabase: LiveDatabase;
    auth: any;
    onNavigateTab?: (tab: string) => void;
}

type ProfileSubTab = 'overview' | 'profile_info' | 'workout_routine' | 'body_measurements' | 'fitness_matrices';

export function MemberProfile({ liveDatabase, auth, onNavigateTab }: MemberProfileProps) {
    const user = auth?.user;
    const gym = liveDatabase?.gym;
    const pass = liveDatabase?.memberPass || null;
    const profile = liveDatabase?.memberProfile || null;

    // Defensively locate authenticated athlete record from liveDatabase members array
    const members = liveDatabase?.members || [];
    const currentMemberRecord = members.find((m: any) => Number(m.id) === Number(user?.id)) || members[0] || null;

    // Sub-tab selection state with sessionStorage / URL parameter support
    const [activeSubTab, setActiveSubTab] = useState<ProfileSubTab>(() => {
        if (typeof window !== 'undefined') {
            const sessionSub = window.sessionStorage.getItem('fitforge_member_profile_subtab');
            if (sessionSub) {
                window.sessionStorage.removeItem('fitforge_member_profile_subtab');
                if (['overview', 'profile_info', 'workout_routine', 'body_measurements', 'fitness_matrices'].includes(sessionSub)) {
                    return sessionSub as ProfileSubTab;
                }
            }
            const urlParams = new URLSearchParams(window.location.search);
            const querySub = urlParams.get('subtab');
            if (querySub && ['overview', 'profile_info', 'workout_routine', 'body_measurements', 'fitness_matrices'].includes(querySub)) {
                return querySub as ProfileSubTab;
            }
        }
        return 'overview';
    });

    // Workout Routine State initialized from persistent split preset configuration and database
    const [presets, setPresets] = useState<SplitPreset[]>(() => {
        if (liveDatabase?.workoutSplits && liveDatabase.workoutSplits.length > 0) {
            return liveDatabase.workoutSplits;
        }
        return loadSplitPresets();
    });
    const [appliedPresetId, setAppliedPresetId] = useState<string>(() => {
        return liveDatabase?.activeSplitSlug || loadActivePresetId();
    });
    const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
        return liveDatabase?.activeSplitSlug || loadActivePresetId() || 'fitforge_facility_power';
    });
    const [activeDayIndex, setActiveDayIndex] = useState<number>(0);
    const [appliedToast, setAppliedToast] = useState<string | null>(null);

    // Sync database splits if available
    useEffect(() => {
        if (liveDatabase?.workoutSplits && liveDatabase.workoutSplits.length > 0) {
            setPresets(liveDatabase.workoutSplits);
            saveSplitPresets(liveDatabase.workoutSplits);
        }
        if (liveDatabase?.activeSplitSlug) {
            setAppliedPresetId(liveDatabase.activeSplitSlug);
            saveActivePresetId(liveDatabase.activeSplitSlug);
        }
    }, [liveDatabase?.workoutSplits, liveDatabase?.activeSplitSlug]);

    // Cross-tab and workspace reactivity
    useEffect(() => {
        const handlePresetsUpdated = () => {
            setPresets(loadSplitPresets());
        };
        const handleActiveChanged = (e: any) => {
            const newActive = e.detail || loadActivePresetId();
            setAppliedPresetId(newActive);
        };

        window.addEventListener('fitforge_presets_updated', handlePresetsUpdated);
        window.addEventListener('fitforge_active_preset_changed', handleActiveChanged);

        return () => {
            window.removeEventListener('fitforge_presets_updated', handlePresetsUpdated);
            window.removeEventListener('fitforge_active_preset_changed', handleActiveChanged);
        };
    }, []);

    // Also respond to sessionStorage subtab updates if navigation happens while mounted
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const sub = window.sessionStorage.getItem('fitforge_member_profile_subtab');
            if (sub && ['overview', 'profile_info', 'workout_routine', 'body_measurements', 'fitness_matrices'].includes(sub)) {
                window.sessionStorage.removeItem('fitforge_member_profile_subtab');
                setActiveSubTab(sub as ProfileSubTab);
            }
        }
    }, [activeSubTab]);

    // Edit Preset Details Modal State
    const [isEditingPreset, setIsEditingPreset] = useState(false);
    const [editPresetForm, setEditPresetForm] = useState({
        name: '',
        tagline: '',
        frequency: '',
        difficulty: '',
        description: '',
    });

    // Add New Preset Modal State
    const [isAddingPreset, setIsAddingPreset] = useState(false);
    const [newPresetForm, setNewPresetForm] = useState({
        name: '',
        tagline: '',
        frequency: '5 Training Days • 2 Rest Days',
        difficulty: 'Intermediate',
        description: '',
    });

    // Day-Wise Manual Routine Editor State
    const [isEditingDay, setIsEditingDay] = useState(false);
    const [editDayForm, setEditDayForm] = useState<{
        dayName: string;
        isRest: boolean;
        title: string;
        targetMuscles: string;
        duration: string;
        intensity: string;
        exercises: string[];
        cues: string;
    }>({
        dayName: 'Monday',
        isRest: false,
        title: '',
        targetMuscles: '',
        duration: '60 mins',
        intensity: 'High',
        exercises: [],
        cues: '',
    });
    const [newExerciseInput, setNewExerciseInput] = useState('');

    // Body Measurements Local State
    const initialMeasurements = useMemo(() => {
        if (liveDatabase?.measurements && liveDatabase.measurements.length > 0) {
            return liveDatabase.measurements;
        }
        return [
            {
                id: 101,
                userId: Number(user?.id || 1),
                memberName: user?.name || 'Aman Mehta',
                weightKg: 80.0,
                heightCm: 178,
                bodyFatPercentage: 15.2,
                chestCm: 102.0,
                waistCm: 82.0,
                hipsCm: 98.0,
                armsCm: 38.0,
                recordedAt: '2026-11-20',
                notes: 'Baseline gym onboarding assessment',
            },
            {
                id: 100,
                userId: Number(user?.id || 1),
                memberName: user?.name || 'Aman Mehta',
                weightKg: 82.5,
                heightCm: 178,
                bodyFatPercentage: 16.8,
                chestCm: 101.0,
                waistCm: 84.5,
                hipsCm: 99.0,
                armsCm: 37.2,
                recordedAt: '2026-10-15',
                notes: 'Joining fitness checkpoint',
            },
        ];
    }, [liveDatabase?.measurements, user?.id, user?.name]);

    const [measurementsList, setMeasurementsList] = useState<any[]>(initialMeasurements);
    const [logWeight, setLogWeight] = useState<string>('80.00');
    const [logBodyFat, setLogBodyFat] = useState<string>('15.0');
    const [logWaist, setLogWaist] = useState<string>('82.0');
    const [logChest, setLogChest] = useState<string>('102.0');
    const [logArms, setLogArms] = useState<string>('38.0');
    const [logNotes, setLogNotes] = useState<string>('');
    const [logSuccessToast, setLogSuccessToast] = useState<boolean>(false);

    const [copiedToken, setCopiedToken] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

    // Initial values aggregated from profile, currentMemberRecord, and user account
    let initialFirstName = profile?.first_name || '';
    let initialLastName = profile?.last_name || '';
    if (!initialFirstName && !initialLastName) {
        const rawName = (user?.name || currentMemberRecord?.name || '').trim();
        if (rawName) {
            const parts = rawName.split(/\s+/);
            initialFirstName = parts[0] || '';
            initialLastName = parts.slice(1).join(' ') || '';
        }
    }

    const initialEmail = user?.email || currentMemberRecord?.email || '';
    const initialPhone = user?.phone || currentMemberRecord?.phone || '';
    const initialAvatarUrl = user?.avatar_url || '';

    const rawBirthdate = profile?.date_of_birth
        ? profile.date_of_birth.substring(0, 10)
        : (user?.birthdate ? user.birthdate.substring(0, 10) : (currentMemberRecord?.dateOfBirth ? currentMemberRecord.dateOfBirth.substring(0, 10) : '2002-01-23'));

    const rawGender = (profile?.gender || user?.gender || currentMemberRecord?.gender || 'male').toLowerCase();
    const initialGender = rawGender === 'female' ? 'Female' : (rawGender === 'other' ? 'Other' : 'Male');

    const initialHeight = profile?.height || (currentMemberRecord?.height ? currentMemberRecord.height.replace(/[^0-9.]/g, '') : '178.00');

    const initialGoals = profile?.fitness_goals || currentMemberRecord?.fitnessGoals || 'Muscle Gain (Hypertrophy Split)';
    const initialActivityLevel = profile?.activity_level || 'Very Active (6-7 training days)';

    const rawUnitPref = profile?.unit_preference || 'metric';
    const initialUnitPref = rawUnitPref === 'imperial' || rawUnitPref.includes('Imperial') ? 'Imperial (lbs, in)' : 'Metric (kg, cm)';

    const initialTargetWeight = profile?.target_weight || '80.00';
    const initialTargetDate = profile?.target_date ? profile.target_date.substring(0, 10) : '2027-01-03';

    const initialEmergencyName = profile?.emergency_contact_name || currentMemberRecord?.emergencyContact?.name || '';
    const initialEmergencyPhone = profile?.emergency_contact_phone || currentMemberRecord?.emergencyContact?.phone || '';

    const initialCity = profile?.city || '';
    const initialState = profile?.state || '';
    const initialAddress = profile?.address || '';

    const memberCode = profile?.member_code || pass?.memberCode || currentMemberRecord?.code || `FF-${String(user?.id || 1).padStart(5, '0')}`;
    const qrToken = profile?.qr_checkin_token || pass?.qrToken || `QR-ATHLETE-${user?.id || 1}`;
    const planName = pass?.planName || currentMemberRecord?.plan || 'Standard Athlete Pass';
    const passStatus = pass?.status || currentMemberRecord?.status || 'active';
    const assignedTrainer = currentMemberRecord?.assignedTrainer || null;

    const { data, setData, post, processing, errors, recentlySuccessful } = useForm<{
        first_name: string;
        last_name: string;
        email: string;
        phone: string;
        avatar: File | null;
        avatar_url: string;
        date_of_birth: string;
        gender: string;
        height: string;
        fitness_goals: string;
        activity_level: string;
        unit_preference: string;
        target_weight: string;
        target_date: string;
        emergency_contact_name: string;
        emergency_contact_phone: string;
        city: string;
        state: string;
        address: string;
        redirect_to: string;
    }>({
        first_name: initialFirstName,
        last_name: initialLastName,
        email: initialEmail,
        phone: initialPhone,
        avatar: null,
        avatar_url: initialAvatarUrl,
        date_of_birth: rawBirthdate,
        gender: initialGender,
        height: initialHeight,
        fitness_goals: initialGoals,
        activity_level: initialActivityLevel,
        unit_preference: initialUnitPref,
        target_weight: initialTargetWeight,
        target_date: initialTargetDate,
        emergency_contact_name: initialEmergencyName,
        emergency_contact_phone: initialEmergencyPhone,
        city: initialCity,
        state: initialState,
        address: initialAddress,
        redirect_to: '/workspace/member?tab=profile',
    });

    const handleCopyCode = () => {
        navigator.clipboard.writeText(memberCode);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
    };

    const handleCopyToken = () => {
        navigator.clipboard.writeText(qrToken);
        setCopiedToken(true);
        setTimeout(() => setCopiedToken(false), 2000);
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setData('avatar', file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        } else {
            setData('avatar', null);
            setAvatarPreview(null);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/settings/profile', {
            forceFormData: true,
            preserveScroll: true,
            preserveState: true,
        });
    };

    const currentDisplayAvatar = avatarPreview || initialAvatarUrl;

    // Active Preset Resolution
    const selectedPreset = presets.find((p) => p.id === selectedPresetId) || presets[0] || {
        id: 'ppl',
        name: 'Push / Pull / Legs (PPL)',
        tagline: 'Hypertrophy Split',
        frequency: '6 Days',
        difficulty: 'Intermediate',
        description: '',
        days: [],
    };
    const activeDay = selectedPreset.days[activeDayIndex] || selectedPreset.days[0] || {
        dayName: 'Monday',
        isRest: false,
        title: 'Workout Day',
        targetMuscles: 'Full Body',
        duration: '60 mins',
        intensity: 'High',
        exercises: [],
    };

    const appliedPreset = presets.find((p) => p.id === appliedPresetId) || presets[0] || selectedPreset;
    const todayDayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
    const todayAppliedDay = appliedPreset?.days?.[todayDayIndex] || appliedPreset?.days?.[0];

    // Apply Workout Routine Split
    const handleApplySplit = async (presetId: string) => {
        saveActivePresetId(presetId);
        setAppliedPresetId(presetId);
        const targetPreset = presets.find((p) => p.id === presetId || p.slug === presetId);
        setAppliedToast(`"${targetPreset?.name || 'Selected routine'}" is now your active weekly split routine!`);
        setTimeout(() => setAppliedToast(null), 3500);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            await fetch('/api/member/active-split', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    split_slug: targetPreset?.slug || presetId,
                    split_id: targetPreset?.id && !isNaN(Number(targetPreset.id)) ? Number(targetPreset.id) : null,
                }),
            });
        } catch (err) {
            console.error('Failed to sync active split to database', err);
        }
    };

    // Restore Factory Default Presets
    const handleRestoreDefaults = () => {
        if (!confirm('Are you sure you want to reset all split presets to default factory bundles? Any custom modifications will be reset.')) {
            return;
        }
        const restored = resetSplitPresetsToDefault();
        setPresets(restored);
        saveActivePresetId('ppl');
        setAppliedPresetId('ppl');
        setSelectedPresetId('ppl');
        setActiveDayIndex(0);
        setAppliedToast('Factory default split presets restored successfully!');
        setTimeout(() => setAppliedToast(null), 3500);
    };

    // Start Editing Current Preset
    const handleStartEditPreset = () => {
        setEditPresetForm({
            name: selectedPreset.name,
            tagline: selectedPreset.tagline,
            frequency: selectedPreset.frequency,
            difficulty: selectedPreset.difficulty,
            description: selectedPreset.description,
        });
        setIsEditingPreset(true);
    };

    // Save Edited Preset
    const handleSaveEditPreset = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editPresetForm.name.trim()) return;

        const updatedPreset = {
            ...selectedPreset,
            name: editPresetForm.name.trim(),
            tagline: editPresetForm.tagline.trim(),
            frequency: editPresetForm.frequency.trim(),
            difficulty: editPresetForm.difficulty.trim(),
            description: editPresetForm.description.trim(),
        };

        const updatedPresets = presets.map((p) => (p.id === selectedPreset.id ? updatedPreset : p));

        saveSplitPresets(updatedPresets);
        setPresets(updatedPresets);
        setIsEditingPreset(false);
        setAppliedToast(`Preset "${editPresetForm.name.trim()}" updated successfully!`);
        setTimeout(() => setAppliedToast(null), 3500);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/api/workouts/splits', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    id: isNaN(Number(updatedPreset.id)) ? null : Number(updatedPreset.id),
                    name: updatedPreset.name,
                    slug: updatedPreset.slug || updatedPreset.id,
                    tagline: updatedPreset.tagline,
                    description: updatedPreset.description,
                    difficulty: updatedPreset.difficulty,
                    frequency: updatedPreset.frequency,
                    is_featured: updatedPreset.isFeatured,
                    days: updatedPreset.days,
                }),
            });
            const data = await res.json();
            if (data.success && data.splits) {
                setPresets(data.splits);
                saveSplitPresets(data.splits);
            }
        } catch (err) {
            console.error('Failed to sync split to MySQL', err);
        }
    };

    // Delete Current Preset
    const handleDeletePreset = async (presetId: string) => {
        if (presets.length <= 1) {
            alert('At least one split preset bundle must be retained.');
            return;
        }
        const target = presets.find((p) => p.id === presetId);
        if (!confirm(`Are you sure you want to delete the "${target?.name}" preset bundle?`)) {
            return;
        }

        const remaining = presets.filter((p) => p.id !== presetId);
        saveSplitPresets(remaining);
        setPresets(remaining);

        if (selectedPresetId === presetId) {
            setSelectedPresetId(remaining[0].id);
            setActiveDayIndex(0);
        }
        if (appliedPresetId === presetId) {
            saveActivePresetId(remaining[0].id);
            setAppliedPresetId(remaining[0].id);
        }

        setIsEditingPreset(false);
        setAppliedToast(`Preset "${target?.name}" removed.`);
        setTimeout(() => setAppliedToast(null), 3500);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch(`/api/workouts/splits/${presetId}`, {
                method: 'DELETE',
                headers: {
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
            });
            const data = await res.json();
            if (data.success && data.splits) {
                setPresets(data.splits);
                saveSplitPresets(data.splits);
            }
        } catch (err) {
            console.error('Failed to delete split from MySQL', err);
        }
    };

    // Start Adding New Preset
    const handleStartAddPreset = () => {
        setNewPresetForm({
            name: '',
            tagline: '',
            frequency: '5 Training Days • 2 Rest Days',
            difficulty: 'Intermediate',
            description: '',
        });
        setIsAddingPreset(true);
    };

    // Save New Preset
    const handleSaveNewPreset = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newPresetForm.name.trim()) return;

        const newId = 'preset_' + Date.now();
        const defaultDays: SplitDay[] = [
            {
                dayName: 'Monday',
                isRest: false,
                title: 'Upper Body A — Compound Foundations',
                targetMuscles: 'Chest, Upper Back, Shoulders, Arms',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Barbell Flat Bench Press (4 sets × 8 reps)',
                    'Chest-Supported Row (4 sets × 10 reps)',
                    'Overhead Dumbbell Press (3 sets × 10 reps)',
                    'Bicep & Tricep Cable Superset (3 sets × 12 reps)',
                ],
                cues: 'Focus on full range of motion with 2-second eccentric control.',
            },
            {
                dayName: 'Tuesday',
                isRest: false,
                title: 'Lower Body A — Squat & Posterior Chain',
                targetMuscles: 'Quadriceps, Hamstrings, Glutes, Core',
                duration: '60 mins',
                intensity: 'High',
                exercises: [
                    'Barbell Back Squats (4 sets × 8 reps)',
                    'Romanian Deadlifts (4 sets × 10 reps)',
                    'Walking Dumbbell Lunges (3 sets × 12 reps/leg)',
                    'Standing Calf Raises (4 sets × 15 reps)',
                ],
                cues: 'Brace abdominal wall prior to initiation of descent.',
            },
            {
                dayName: 'Wednesday',
                isRest: true,
                title: 'Active Recovery & Functional Mobility',
                targetMuscles: 'Joint Decompression & Soft Tissue Recovery',
                duration: '30 mins',
                intensity: 'Low',
                exercises: [
                    'Full-Body Foam Rolling Routine',
                    'Dynamic Hip Openers & Thoracic Rotations',
                    'Low-Intensity Incline Treadmill Walk (25 mins)',
                ],
                cues: 'Promote nutrient blood flow without systemic nervous fatigue.',
            },
            {
                dayName: 'Thursday',
                isRest: false,
                title: 'Upper Body B — Hypertrophy & Density',
                targetMuscles: 'Pectorals, Lats, Deltoids, Arms',
                duration: '55 mins',
                intensity: 'Moderate-High',
                exercises: [
                    'Incline Dumbbell Press (4 sets × 10 reps)',
                    'Lat Pulldowns (4 sets × 12 reps)',
                    'Lateral Cable Raises (4 sets × 15 reps)',
                    'Face Pulls (3 sets × 15 reps)',
                ],
                cues: 'Chasing muscular metabolic pump and mind-muscle contraction.',
            },
            {
                dayName: 'Friday',
                isRest: false,
                title: 'Lower Body B — Unilateral & Accessory Power',
                targetMuscles: 'Quads, Hamstrings, Calves, Abs',
                duration: '55 mins',
                intensity: 'Moderate-High',
                exercises: [
                    'Front Squats or Leg Press (4 sets × 10 reps)',
                    'Lying Hamstring Leg Curls (4 sets × 12 reps)',
                    'Bulgarian Split Squats (3 sets × 10 reps/side)',
                    'Hanging Leg Raises (3 sets × 15 reps)',
                ],
                cues: 'Focus on unilateral symmetry and knee tracking stability.',
            },
            {
                dayName: 'Saturday',
                isRest: false,
                title: 'Accessory, Arms & Conditioning',
                targetMuscles: 'Biceps, Triceps, Core, Aerobic Threshold',
                duration: '45 mins',
                intensity: 'Moderate',
                exercises: [
                    'Barbell Bicep Curls (4 sets × 10 reps)',
                    'Close-Grip Triceps Press (4 sets × 10 reps)',
                    'Hammer Curls & Dips Superset (3 sets × 12 reps)',
                    'Zone 2 Conditioning Cardio (20 mins)',
                ],
                cues: 'Keep rest intervals strictly under 60 seconds.',
            },
            {
                dayName: 'Sunday',
                isRest: true,
                title: 'Full Rest & Cellular Recovery',
                targetMuscles: 'CNS Restoration',
                duration: '0 mins',
                intensity: 'Rest',
                exercises: [
                    'Full Day Rest and Regeneration',
                    'Weekly Athletic Meal Preparation',
                    '8+ Hours Restorative Sleep',
                ],
                cues: 'Refuel glycogen stores and rest completely.',
            },
        ];

        const newPreset: SplitPreset = {
            id: newId,
            name: newPresetForm.name.trim(),
            tagline: newPresetForm.tagline.trim() || 'Custom Engineered Weekly Training Split',
            frequency: newPresetForm.frequency.trim() || '5 Training Days • 2 Rest Days',
            difficulty: newPresetForm.difficulty.trim() || 'Intermediate',
            description: newPresetForm.description.trim() || 'Custom athletic split customized to personal strength and recovery goals.',
            days: defaultDays,
        };

        const updatedPresets = [...presets, newPreset];
        saveSplitPresets(updatedPresets);
        setPresets(updatedPresets);
        setSelectedPresetId(newId);
        setActiveDayIndex(0);
        setIsAddingPreset(false);
        setAppliedToast(`New split bundle "${newPreset.name}" created! You can now customize each day.`);
        setTimeout(() => setAppliedToast(null), 3500);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/api/workouts/splits', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    name: newPreset.name,
                    slug: newPreset.slug || newPreset.id,
                    tagline: newPreset.tagline,
                    description: newPreset.description,
                    difficulty: newPreset.difficulty,
                    frequency: newPreset.frequency,
                    days: newPreset.days,
                }),
            });
            const data = await res.json();
            if (data.success && data.splits) {
                setPresets(data.splits);
                saveSplitPresets(data.splits);
            }
        } catch (err) {
            console.error('Failed to save new split to MySQL', err);
        }
    };

    // Start Editing Day Routine
    const handleStartEditDay = () => {
        setEditDayForm({
            dayName: activeDay.dayName,
            isRest: activeDay.isRest,
            title: activeDay.title,
            targetMuscles: activeDay.targetMuscles,
            duration: activeDay.duration,
            intensity: activeDay.intensity,
            exercises: [...activeDay.exercises],
            cues: activeDay.cues || '',
        });
        setNewExerciseInput('');
        setIsEditingDay(true);
    };

    // Add Movement to Day Routine
    const handleAddExercise = () => {
        if (!newExerciseInput.trim()) return;
        setEditDayForm((prev) => ({
            ...prev,
            exercises: [...prev.exercises, newExerciseInput.trim()],
        }));
        setNewExerciseInput('');
    };

    // Remove Movement from Day Routine
    const handleRemoveExercise = (idx: number) => {
        setEditDayForm((prev) => ({
            ...prev,
            exercises: prev.exercises.filter((_, i) => i !== idx),
        }));
    };

    // Update single exercise string
    const handleUpdateExercise = (idx: number, val: string) => {
        setEditDayForm((prev) => {
            const next = [...prev.exercises];
            next[idx] = val;
            return { ...prev, exercises: next };
        });
    };

    // Save Day Routine
    const handleSaveEditDay = async (e: React.FormEvent) => {
        e.preventDefault();
        const updatedDays = selectedPreset.days.map((d, idx) => {
            if (idx === activeDayIndex) {
                return {
                    ...d,
                    dayName: editDayForm.dayName,
                    isRest: editDayForm.isRest,
                    title: editDayForm.title.trim() || (editDayForm.isRest ? 'Rest Day' : 'Workout Session'),
                    targetMuscles: editDayForm.targetMuscles.trim() || (editDayForm.isRest ? 'Active Recovery' : 'Full Body'),
                    duration: editDayForm.duration.trim() || '60 mins',
                    intensity: editDayForm.intensity.trim() || 'Moderate',
                    exercises: editDayForm.exercises.length > 0 ? editDayForm.exercises : ['Dynamic Warmup & Baseline Movements'],
                    cues: editDayForm.cues.trim(),
                };
            }
            return d;
        });

        const updatedPreset = {
            ...selectedPreset,
            days: updatedDays,
        };

        const updatedPresets = presets.map((p) => {
            if (p.id === selectedPreset.id) {
                return updatedPreset;
            }
            return p;
        });

        saveSplitPresets(updatedPresets);
        setPresets(updatedPresets);
        setIsEditingDay(false);
        setAppliedToast(`${editDayForm.dayName} routine saved for "${selectedPreset.name}"!`);
        setTimeout(() => setAppliedToast(null), 3500);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/api/workouts/splits', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    id: isNaN(Number(updatedPreset.id)) ? null : Number(updatedPreset.id),
                    name: updatedPreset.name,
                    slug: updatedPreset.slug || updatedPreset.id,
                    tagline: updatedPreset.tagline,
                    description: updatedPreset.description,
                    difficulty: updatedPreset.difficulty,
                    frequency: updatedPreset.frequency,
                    is_featured: updatedPreset.isFeatured,
                    days: updatedDays,
                }),
            });
            const data = await res.json();
            if (data.success && data.splits) {
                setPresets(data.splits);
                saveSplitPresets(data.splits);
            }
        } catch (err) {
            console.error('Failed to sync day routine to MySQL', err);
        }
    };

    // Body Measurements Log Action
    const handleAddMeasurement = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            user_id: user?.id,
            weight_kg: parseFloat(logWeight) || 80.0,
            height_cm: parseFloat(data.height) || 178.0,
            body_fat_percentage: parseFloat(logBodyFat) || 15.0,
            chest_cm: parseFloat(logChest) || 102.0,
            waist_cm: parseFloat(logWaist) || 82.0,
            hips_cm: 98.0,
            arms_cm: parseFloat(logArms) || 38.0,
            recorded_date: new Date().toISOString().substring(0, 10),
            notes: logNotes || 'Manual athlete log entry',
        };

        const newRecord = {
            id: Date.now(),
            userId: Number(user?.id || 1),
            memberName: user?.name || 'Aman Mehta',
            weightKg: payload.weight_kg,
            heightCm: payload.height_cm,
            bodyFatPercentage: payload.body_fat_percentage,
            chestCm: payload.chest_cm,
            waistCm: payload.waist_cm,
            hipsCm: payload.hips_cm,
            armsCm: payload.arms_cm,
            recordedAt: payload.recorded_date,
            notes: payload.notes,
        };
        setMeasurementsList([newRecord, ...measurementsList]);
        setLogNotes('');
        setLogSuccessToast(true);
        setTimeout(() => setLogSuccessToast(false), 3000);

        // Persist to MySQL measurements database table
        router.post('/api/measurements', payload, {
            preserveScroll: true,
            preserveState: true,
            onError: (err) => {
                console.error('Failed to save measurement to MySQL', err);
            },
        });
    };

    // Real-Time Fitness Matrices Telemetry Calculations
    const calculatedMetrics = useMemo(() => {
        const h = parseFloat(data.height) || 178;
        const w = measurementsList[0]?.weightKg || parseFloat(profile?.weight || '80') || 80;
        const targetW = parseFloat(data.target_weight) || 75;

        // Calculate age from birthdate
        let age = 24;
        if (data.date_of_birth) {
            const birthYear = new Date(data.date_of_birth).getFullYear();
            const currentYear = new Date().getFullYear();
            if (birthYear && birthYear > 1920 && birthYear < currentYear) {
                age = currentYear - birthYear;
            }
        }

        // BMR via Mifflin-St Jeor equation
        const isFemale = data.gender.toLowerCase() === 'female';
        const bmr = Math.round(10 * w + 6.25 * h - 5 * age + (isFemale ? -161 : 5));

        // Activity Multiplier
        let multiplier = 1.725; // default Very Active
        const act = data.activity_level.toLowerCase();
        if (act.includes('sedentary')) multiplier = 1.2;
        else if (act.includes('light')) multiplier = 1.375;
        else if (act.includes('moderate')) multiplier = 1.55;
        else if (act.includes('very')) multiplier = 1.725;
        else if (act.includes('extremely') || act.includes('athlete')) multiplier = 1.9;

        const tdee = Math.round(bmr * multiplier);

        // BMI
        const heightM = h / 100;
        const bmi = parseFloat((w / (heightM * heightM)).toFixed(1));

        let bmiCategory = 'Athletic Normal';
        let bmiColor = 'text-emerald-500';
        if (bmi < 18.5) {
            bmiCategory = 'Underweight';
            bmiColor = 'text-amber-500';
        } else if (bmi >= 25.0 && bmi < 30.0) {
            bmiCategory = 'Athletic Recomposition';
            bmiColor = 'text-blue-500';
        } else if (bmi >= 30.0) {
            bmiCategory = 'High Mass Index';
            bmiColor = 'text-rose-500';
        }

        // Daily Calorie Budget based on Goal
        let calorieTarget = tdee;
        const goal = data.fitness_goals.toLowerCase();
        if (goal.includes('fat loss') || goal.includes('lean')) {
            calorieTarget = tdee - 500;
        } else if (goal.includes('gain') || goal.includes('hypertrophy')) {
            calorieTarget = tdee + 350;
        }

        // Macronutrients
        const proteinGrams = Math.round(w * 2.2); // 2.2g per kg
        const fatGrams = Math.round((calorieTarget * 0.25) / 9); // 25% fats
        const carbGrams = Math.max(50, Math.round((calorieTarget - proteinGrams * 4 - fatGrams * 9) / 4));

        // Hydration recommendation (ml)
        const waterLitres = (w * 0.035 + 0.5).toFixed(1);

        // Days remaining to target
        let daysToTarget = 90;
        if (data.target_date) {
            const targetMs = new Date(data.target_date).getTime();
            const nowMs = Date.now();
            const diffDays = Math.ceil((targetMs - nowMs) / (1000 * 60 * 60 * 24));
            if (diffDays > 0) daysToTarget = diffDays;
        }

        const weightDelta = (targetW - w).toFixed(1);

        return {
            bmr,
            tdee,
            bmi,
            bmiCategory,
            bmiColor,
            calorieTarget,
            proteinGrams,
            fatGrams,
            carbGrams,
            waterLitres,
            daysToTarget,
            weightDelta,
            currentWeight: w,
            targetWeight: targetW,
        };
    }, [data.height, data.date_of_birth, data.gender, data.activity_level, data.fitness_goals, data.target_weight, data.target_date, profile?.weight, measurementsList]);

    // Sub-tab Definitions
    const SUB_TABS = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'profile_info', label: 'Profile Info', icon: User },
        { id: 'workout_routine', label: 'Workout Routine', icon: Dumbbell, badge: '7-Day' },
        { id: 'body_measurements', label: 'Body Measurements', icon: Ruler },
        { id: 'fitness_matrices', label: 'Fitness Metrics', icon: Activity, badge: 'BMR/TDEE' },
    ];

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Canonical Page Header */}
            <PageHeader
                title="Athlete Profile & Digital Pass"
                subtitle="Manage your personal identity, biometric telemetry, emergency safeguards, and digital check-in credentials."
                eyebrow="ATHLETE IDENTITY & SAFETY TELEMETRY"
                icon={UserCheck}
                badge={
                    <span className="px-2.5 py-1 rounded-[6px] text-xs font-bold uppercase tracking-wider bg-brand-red/10 text-brand-red border border-brand-red/20 flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-brand-red" />
                        VERIFIED ATHLETE
                    </span>
                }
                actions={
                    <div className="flex items-center gap-2">
                        {onNavigateTab && (
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                icon={Activity}
                                onClick={() => onNavigateTab('biometrics')}
                            >
                                Body Progress
                            </SquircleButton>
                        )}
                        {onNavigateTab && (
                            <SquircleButton
                                variant="outline"
                                size="sm"
                                icon={Dumbbell}
                                onClick={() => onNavigateTab('exercises')}
                            >
                                Exercise Library
                            </SquircleButton>
                        )}
                    </div>
                }
            />

            {/* Quick Status / Success Banner */}
            {recentlySuccessful && (
                <div className="p-4 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div className="text-sm">
                        <span className="font-bold text-foreground">Profile successfully updated.</span>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Your athletic identity, emergency contacts, and physical telemetry have been synchronized with facility coaches and floor staff.
                        </p>
                    </div>
                </div>
            )}

            {/* Top Row: Digital Membership Pass + Facility & Coaching Safeguard */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* 1. Digital Membership Pass (7 cols on lg) */}
                <div className="lg:col-span-7">
                    <div className="relative overflow-hidden rounded-[16px] bg-gradient-to-br from-[#1b1c22] via-[#14151a] to-[#0c0d11] border border-border p-6 shadow-xl text-white">
                        {/* Glow accent */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-red/15 rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

                        {/* Pass Header */}
                        <div className="relative flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                            <div className="flex items-center gap-3">
                                {currentDisplayAvatar ? (
                                    <img
                                        src={currentDisplayAvatar}
                                        alt={data.first_name || 'Athlete'}
                                        className="w-11 h-11 rounded-[10px] object-cover border border-brand-red/40 shadow-md shadow-brand-red/20 shrink-0"
                                    />
                                ) : (
                                    <div className="w-11 h-11 rounded-[10px] bg-brand-red flex items-center justify-center font-black text-xl text-white shadow-md shadow-brand-red/30 shrink-0">
                                        FF
                                    </div>
                                )}
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-extrabold text-base tracking-tight text-white">
                                            {gym?.name || 'FitForge Athletic Club'}
                                        </h3>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-white/80 border border-white/15">
                                            Digital Pass
                                        </span>
                                    </div>
                                    <p className="text-xs text-white/60 flex items-center gap-1.5 mt-0.5">
                                        <Building2 className="w-3.5 h-3.5 text-brand-red" />
                                        {gym?.slug ? `${gym.slug}.fitforge.com` : 'Official Member Access Token'}
                                    </p>
                                </div>
                            </div>
                            <StatusBadge status={passStatus} size="sm" />
                        </div>

                        {/* Pass Body */}
                        <div className="relative grid grid-cols-1 sm:grid-cols-12 gap-6 pt-5 items-center">
                            {/* Athlete Info */}
                            <div className="sm:col-span-7 space-y-4">
                                <div>
                                    <span className="text-[10px] uppercase font-bold tracking-widest text-white/50 block">
                                        Registered Athlete
                                    </span>
                                    <h4 className="text-lg font-black text-white mt-0.5 tracking-tight">
                                        {data.first_name ? `${data.first_name} ${data.last_name || ''}`.trim() : 'FitForge Athlete'}
                                    </h4>
                                    <p className="text-xs text-white/70 font-mono mt-0.5 flex items-center gap-1.5">
                                        <Mail className="w-3 h-3 text-white/40" />
                                        {data.email}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pt-2">
                                    <div>
                                        <span className="text-[10px] uppercase font-bold tracking-widest text-white/50 block">
                                            Membership Tier
                                        </span>
                                        <p className="text-xs font-bold text-white mt-0.5">
                                            {planName}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-[10px] uppercase font-bold tracking-widest text-white/50 block">
                                            Member Identifier
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleCopyCode}
                                            className="text-xs font-mono font-bold text-brand-red mt-0.5 hover:underline flex items-center gap-1.5 transition-colors"
                                            title="Click to copy member code"
                                        >
                                            {memberCode}
                                            {copiedCode ? (
                                                <Check className="w-3 h-3 text-emerald-400" />
                                            ) : (
                                                <Copy className="w-3 h-3 text-white/50" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {pass && (
                                    <div className="pt-2 flex items-center gap-4 text-[11px] text-white/60">
                                        <div className="flex items-center gap-1.5">
                                            <Calendar className="w-3.5 h-3.5 text-brand-red" />
                                            <span>Valid to: <strong className="text-white/90">{pass.expiryDate}</strong></span>
                                        </div>
                                        {pass.daysRemaining !== undefined && (
                                            <span className="px-2 py-0.5 rounded-[4px] bg-white/10 text-white/90 font-mono font-bold text-[10px]">
                                                {pass.daysRemaining} days left
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Digital QR Pass Scanner Widget */}
                            <div className="sm:col-span-5 flex flex-col items-center justify-center p-4 rounded-[12px] bg-white/5 border border-white/10 text-center">
                                <div className="w-28 h-28 bg-white p-2 rounded-[8px] flex items-center justify-center shadow-lg relative group">
                                    <QrCode className="w-full h-full text-black stroke-[1.5]" />
                                    <div className="absolute inset-0 bg-black/80 rounded-[8px] opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity text-white text-[10px] font-bold p-1">
                                        <span>Turnstile Scanner</span>
                                        <span className="text-brand-red text-[9px]">Tap to Copy</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleCopyToken}
                                    className="mt-2.5 text-[10px] font-mono text-white/70 hover:text-white flex items-center gap-1 transition-colors"
                                    title="Copy Check-In Token"
                                >
                                    <span>{copiedToken ? 'Token Copied!' : qrToken.substring(0, 14) + '...'}</span>
                                    {copiedToken ? (
                                        <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                        <Copy className="w-3 h-3 text-white/40" />
                                    )}
                                </button>
                                <span className="text-[9px] uppercase font-bold tracking-wider text-white/40 mt-1">
                                    Digital Check-In Ready
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Coaching & Facility Safeguard Card (5 cols on lg) */}
                <div className="lg:col-span-5 space-y-4">
                    <GlassCard radius="lg" className="p-5 space-y-4 h-full flex flex-col justify-between">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Dumbbell className="w-4 h-4 text-brand-red" />
                                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                                        Assigned Coach & Staff
                                    </span>
                                </div>
                                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                    Coaching Hub
                                </span>
                            </div>

                            {assignedTrainer ? (
                                <div className="p-3.5 rounded-[10px] bg-card border border-border space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-9 h-9 rounded-full bg-brand-red/15 border border-brand-red/30 flex items-center justify-center font-bold text-xs text-brand-red">
                                                {assignedTrainer.name?.substring(0, 2).toUpperCase() || 'TR'}
                                            </div>
                                            <div>
                                                <h5 className="text-xs font-bold text-foreground">
                                                    {assignedTrainer.name}
                                                </h5>
                                                <span className="text-[10px] text-muted-foreground block">
                                                    Dedicated Personal Trainer
                                                </span>
                                            </div>
                                        </div>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                            Active Coach
                                        </span>
                                    </div>
                                    {assignedTrainer.phone && (
                                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 pt-1">
                                            <Phone className="w-3 h-3 text-brand-red" />
                                            {assignedTrainer.phone}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="p-3.5 rounded-[10px] bg-card border border-border text-center space-y-1.5">
                                    <p className="text-xs font-semibold text-foreground">Self-Directed Athlete</p>
                                    <p className="text-[11px] text-muted-foreground">
                                        You are currently not paired with an active facility coach. Inquire at the front reception desk to request personalized training.
                                    </p>
                                </div>
                            )}

                            {/* Emergency Contact Quick Badge */}
                            <div className="p-3 rounded-[10px] bg-rose-500/5 border border-rose-500/20 space-y-1">
                                <div className="flex items-center gap-2">
                                    <HeartPulse className="w-4 h-4 text-rose-500" />
                                    <span className="text-xs font-bold text-foreground">Emergency Safeguard</span>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Primary Contact:{' '}
                                    <strong className="text-foreground">
                                        {data.emergency_contact_name || 'Not configured'}
                                    </strong>
                                    {data.emergency_contact_phone && (
                                        <span className="font-mono text-muted-foreground ml-1">
                                            ({data.emergency_contact_phone})
                                        </span>
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Quick tab jumps */}
                        {onNavigateTab && (
                            <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                                <span>Need financial records?</span>
                                <button
                                    type="button"
                                    onClick={() => onNavigateTab('finance')}
                                    className="font-bold text-brand-red hover:underline flex items-center gap-1 transition-colors"
                                >
                                    <span>View Invoices & Receipts</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                    </GlassCard>
                </div>
            </div>

            {/* Sub-Navigation Menu Bar (Bottom of Digital Pass & Coach Cards) */}
            <div className="flex items-center gap-1.5 p-1.5 rounded-[12px] bg-card/70 backdrop-blur-md border border-border overflow-x-auto scrollbar-none shadow-xs">
                {SUB_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeSubTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveSubTab(tab.id as ProfileSubTab)}
                            className={cn(
                                'flex items-center gap-2 px-3.5 py-2 rounded-[8px] text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer select-none',
                                isActive
                                    ? 'bg-brand-red text-white shadow-xs font-bold'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                            )}
                        >
                            <Icon className={cn('w-4 h-4', isActive ? 'text-white' : 'text-muted-foreground')} />
                            <span>{tab.label}</span>
                            {tab.badge && (
                                <span
                                    className={cn(
                                        'px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase',
                                        isActive ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                                    )}
                                >
                                    {tab.badge}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* TAB VIEW 1: OVERVIEW */}
            {activeSubTab === 'overview' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                    {/* Top 4 KPI Metric Tiles */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <GlassCard radius="lg" className="p-4 space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Membership Status</span>
                                <Shield className="w-4 h-4 text-brand-red" />
                            </div>
                            <div className="text-xl font-bold font-mono text-foreground capitalize">
                                {passStatus}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                {planName} • {pass?.daysRemaining !== undefined ? `${pass.daysRemaining} days left` : 'Active Pass'}
                            </p>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-4 space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Physical Stature Target</span>
                                <Target className="w-4 h-4 text-brand-red" />
                            </div>
                            <div className="text-xl font-bold font-mono text-foreground">
                                {calculatedMetrics.currentWeight} kg → {calculatedMetrics.targetWeight} kg
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                {calculatedMetrics.daysToTarget} days until target date ({calculatedMetrics.weightDelta} kg delta)
                            </p>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-4 space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Active Routine Split</span>
                                <Dumbbell className="w-4 h-4 text-brand-red" />
                            </div>
                            <div className="text-xl font-bold font-mono text-foreground truncate">
                                {appliedPreset?.name || 'PPL Split'}
                            </div>
                            <p className="text-[11px] text-muted-foreground truncate">
                                Today: {todayAppliedDay?.title.split('—')[0] || 'Active Day'}
                            </p>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-4 space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Daily Calorie Budget</span>
                                <Flame className="w-4 h-4 text-brand-red" />
                            </div>
                            <div className="text-xl font-bold font-mono text-foreground">
                                {calculatedMetrics.calorieTarget} kcal
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Hydration target: {calculatedMetrics.waterLitres} L/day
                            </p>
                        </GlassCard>
                    </div>

                    {/* Today's Routine Spotlight + Biometric Card */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Routine Spotlight */}
                        <div className="lg:col-span-7">
                            <GlassCard radius="lg" className="p-6 space-y-4 h-full flex flex-col justify-between">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between border-b border-border pb-3">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-[8px] bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red">
                                                <Dumbbell className="w-4 h-4 text-brand-red" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-bold text-foreground">
                                                    Scheduled Routine — {todayAppliedDay?.dayName || 'Today'}
                                                </h4>
                                                <p className="text-xs text-muted-foreground">
                                                    Current 7-Day Athletic Split: {appliedPreset?.name}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                                            {todayAppliedDay?.isRest ? 'Rest Day' : 'Training Day'}
                                        </span>
                                    </div>

                                    <div>
                                        <h5 className="text-sm font-extrabold text-foreground">
                                            {todayAppliedDay?.title}
                                        </h5>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            Focus: {todayAppliedDay?.targetMuscles}
                                        </p>
                                    </div>

                                    <div className="space-y-2 pt-1">
                                        {todayAppliedDay?.exercises.slice(0, 4).map((ex, idx) => (
                                            <div
                                                key={idx}
                                                className="p-2.5 rounded-[8px] bg-muted/30 border border-border flex items-center justify-between text-xs"
                                            >
                                                <span className="font-medium text-foreground">{ex}</span>
                                                <span className="text-[10px] font-mono text-muted-foreground">Ex #{idx + 1}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-border flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Want to change your 7-day pattern?</span>
                                    <SquircleButton
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        icon={ArrowRight}
                                        onClick={() => setActiveSubTab('workout_routine')}
                                    >
                                        Manage Split Presets
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        </div>

                        {/* Physical Health & Metrics Snapshot */}
                        <div className="lg:col-span-5">
                            <GlassCard radius="lg" className="p-6 space-y-4 h-full flex flex-col justify-between">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between border-b border-border pb-3">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-[8px] bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red">
                                                <Activity className="w-4 h-4 text-brand-red" />
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-bold text-foreground">
                                                    Biometric Telemetry Summary
                                                </h4>
                                                <p className="text-xs text-muted-foreground">
                                                    Calibrated for metabolic and anthropometric indices
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 text-xs">
                                        <div className="p-3 rounded-[8px] bg-muted/40 border border-border">
                                            <span className="text-muted-foreground block text-[10px] uppercase font-bold">Height</span>
                                            <span className="font-mono font-bold text-foreground text-sm mt-0.5 block">{data.height} cm</span>
                                        </div>
                                        <div className="p-3 rounded-[8px] bg-muted/40 border border-border">
                                            <span className="text-muted-foreground block text-[10px] uppercase font-bold">Current Weight</span>
                                            <span className="font-mono font-bold text-foreground text-sm mt-0.5 block">{calculatedMetrics.currentWeight} kg</span>
                                        </div>
                                        <div className="p-3 rounded-[8px] bg-muted/40 border border-border">
                                            <span className="text-muted-foreground block text-[10px] uppercase font-bold">BMI Index</span>
                                            <span className="font-mono font-bold text-foreground text-sm mt-0.5 block">
                                                {calculatedMetrics.bmi} <span className="text-[10px] font-sans font-normal text-muted-foreground">({calculatedMetrics.bmiCategory})</span>
                                            </span>
                                        </div>
                                        <div className="p-3 rounded-[8px] bg-muted/40 border border-border">
                                            <span className="text-muted-foreground block text-[10px] uppercase font-bold">BMR / TDEE</span>
                                            <span className="font-mono font-bold text-foreground text-sm mt-0.5 block">{calculatedMetrics.bmr} / {calculatedMetrics.tdee}</span>
                                        </div>
                                    </div>

                                    <div className="p-3 rounded-[8px] bg-muted/20 border border-border space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-medium text-foreground">Primary Athletic Goal</span>
                                            <span className="font-bold text-brand-red truncate max-w-[180px]">{data.fitness_goals}</span>
                                        </div>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-medium text-foreground">Target Goal Date</span>
                                            <span className="font-mono text-muted-foreground">{data.target_date || 'Not set'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-border flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Need to calibrate body stats?</span>
                                    <SquircleButton
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        icon={ArrowRight}
                                        onClick={() => setActiveSubTab('profile_info')}
                                    >
                                        Edit Profile Data
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB VIEW 2: PROFILE INFO (PERSONAL IDENTITY & FITNESS PROFILE FORM) */}
            {activeSubTab === 'profile_info' && (
                <div className="animate-in fade-in duration-200">
                    <form onSubmit={handleSubmit}>
                        <GlassCard radius="lg" className="p-6 sm:p-8 space-y-6">
                            {/* Section Header */}
                            <div className="flex items-center justify-between border-b border-border pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-[10px] bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red shrink-0">
                                        <User className="w-5 h-5 text-brand-red" />
                                    </div>
                                    <div>
                                        <h3 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                                            Personal Identity &amp; Fitness Profile
                                        </h3>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            Update your registered gym information, physical baseline, and preferred units.
                                        </p>
                                    </div>
                                </div>
                                <span className="hidden sm:inline-flex px-2.5 py-1 rounded-[6px] text-[10px] font-bold uppercase tracking-wider bg-brand-red/10 text-brand-red border border-brand-red/20">
                                    Athlete Profile
                                </span>
                            </div>

                            {/* Form Input Grid */}
                            <div className="space-y-5">
                                {/* Row 1: First Name & Last Name */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                                    <div>
                                        <Label htmlFor="first_name" className="text-xs font-semibold text-foreground block mb-1.5">
                                            First Name <span className="text-brand-red">*</span>
                                        </Label>
                                        <input
                                            id="first_name"
                                            type="text"
                                            required
                                            value={data.first_name}
                                            onChange={(e) => setData('first_name', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="First Name"
                                        />
                                        {errors.first_name && <p className="text-[11px] text-destructive font-medium mt-1">{errors.first_name}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="last_name" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Last Name
                                        </Label>
                                        <input
                                            id="last_name"
                                            type="text"
                                            value={data.last_name}
                                            onChange={(e) => setData('last_name', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="Last Name"
                                        />
                                        {errors.last_name && <p className="text-[11px] text-destructive font-medium mt-1">{errors.last_name}</p>}
                                    </div>
                                </div>

                                {/* Row 2: Email Address & Mobile Number */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                                    <div>
                                        <Label htmlFor="email" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Email Address (Account Identifier) <span className="text-brand-red">*</span>
                                        </Label>
                                        <input
                                            id="email"
                                            type="email"
                                            required
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="athlete@example.com"
                                        />
                                        {errors.email && <p className="text-[11px] text-destructive font-medium mt-1">{errors.email}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="phone" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Mobile Number
                                        </Label>
                                        <input
                                            id="phone"
                                            type="tel"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="Mobile number"
                                        />
                                        {errors.phone && <p className="text-[11px] text-destructive font-medium mt-1">{errors.phone}</p>}
                                    </div>
                                </div>

                                {/* Row 3: Profile Avatar Image & Date of Birth */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                                    <div>
                                        <Label htmlFor="avatar" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Profile Avatar Image
                                        </Label>
                                        <div className="flex items-center gap-3">
                                            {currentDisplayAvatar ? (
                                                <img
                                                    src={currentDisplayAvatar}
                                                    alt="Avatar preview"
                                                    className="w-10 h-10 rounded-[10px] object-cover border border-border shadow-xs shrink-0"
                                                />
                                            ) : (
                                                <div className="w-10 h-10 rounded-[10px] bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                                                    <User className="w-5 h-5 text-muted-foreground" />
                                                </div>
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <input
                                                    id="avatar"
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/webp,image/jpg"
                                                    onChange={handleAvatarChange}
                                                    className="h-10 px-3 py-1.5 rounded-[10px] bg-background border border-input text-xs text-muted-foreground file:mr-3 file:py-1 file:px-2.5 file:rounded-[6px] file:border-0 file:text-xs file:font-semibold file:bg-muted file:text-foreground hover:file:bg-muted/80 file:cursor-pointer cursor-pointer w-full flex items-center focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors"
                                                />
                                            </div>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground mt-1.5">
                                            Max size 5MB. Formats: JPG, PNG, WEBP.
                                        </p>
                                        {errors.avatar && <p className="text-[11px] text-destructive font-medium mt-1">{errors.avatar}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="date_of_birth" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Date of Birth
                                        </Label>
                                        <input
                                            id="date_of_birth"
                                            type="date"
                                            value={data.date_of_birth}
                                            onChange={(e) => setData('date_of_birth', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                        />
                                        <p className="text-[11px] text-muted-foreground mt-1.5">
                                            Used to dynamically calculate your metabolic age.
                                        </p>
                                        {errors.date_of_birth && <p className="text-[11px] text-destructive font-medium mt-1">{errors.date_of_birth}</p>}
                                    </div>
                                </div>

                                {/* Row 4: Biological Sex / Gender & Standing Height */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                                    <div>
                                        <Label htmlFor="gender" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Biological Sex / Gender (For Metabolism Models)
                                        </Label>
                                        <select
                                            id="gender"
                                            value={data.gender}
                                            onChange={(e) => setData('gender', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full cursor-pointer"
                                        >
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                        <p className="text-[11px] text-muted-foreground mt-1.5">
                                            Strictly private. Needed for Mifflin-St Jeor formula precision.
                                        </p>
                                        {errors.gender && <p className="text-[11px] text-destructive font-medium mt-1">{errors.gender}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="height" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Standing Height (cm)
                                        </Label>
                                        <input
                                            id="height"
                                            type="text"
                                            value={data.height}
                                            onChange={(e) => setData('height', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="178.00"
                                        />
                                        <p className="text-[11px] text-muted-foreground mt-1.5">
                                            Base standing height used across BMI and BMR.
                                        </p>
                                        {errors.height && <p className="text-[11px] text-destructive font-medium mt-1">{errors.height}</p>}
                                    </div>
                                </div>

                                {/* Row 5: Primary Fitness Goal, Weekly Activity Level, Unit Preference (3 columns) */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                                    <div>
                                        <Label htmlFor="fitness_goals" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Primary Fitness Goal
                                        </Label>
                                        <select
                                            id="fitness_goals"
                                            value={data.fitness_goals}
                                            onChange={(e) => setData('fitness_goals', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full cursor-pointer truncate"
                                        >
                                            <option value="Muscle Gain (Hypertrophy Split)">Muscle Gain (Hypertrophy Split)</option>
                                            <option value="Fat Loss / Leaning">Fat Loss / Leaning</option>
                                            <option value="Strength & Powerlifting">Strength & Powerlifting</option>
                                            <option value="Endurance & Conditioning">Endurance & Conditioning</option>
                                            <option value="General Health & Mobility">General Health & Mobility</option>
                                            <option value="Athletic Performance">Athletic Performance</option>
                                        </select>
                                        {errors.fitness_goals && <p className="text-[11px] text-destructive font-medium mt-1">{errors.fitness_goals}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="activity_level" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Weekly Activity Level
                                        </Label>
                                        <select
                                            id="activity_level"
                                            value={data.activity_level}
                                            onChange={(e) => setData('activity_level', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full cursor-pointer truncate"
                                        >
                                            <option value="Very Active (6-7 training days)">Very Active (6-7 training days)</option>
                                            <option value="Moderately Active (3-5 days)">Moderately Active (3-5 days)</option>
                                            <option value="Lightly Active (1-2 days)">Lightly Active (1-2 days)</option>
                                            <option value="Sedentary">Sedentary</option>
                                            <option value="Extremely Active / Athlete">Extremely Active / Athlete</option>
                                        </select>
                                        {errors.activity_level && <p className="text-[11px] text-destructive font-medium mt-1">{errors.activity_level}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="unit_preference" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Unit Preference
                                        </Label>
                                        <select
                                            id="unit_preference"
                                            value={data.unit_preference}
                                            onChange={(e) => setData('unit_preference', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full cursor-pointer"
                                        >
                                            <option value="Metric (kg, cm)">Metric (kg, cm)</option>
                                            <option value="Imperial (lbs, in)">Imperial (lbs, in)</option>
                                        </select>
                                        {errors.unit_preference && <p className="text-[11px] text-destructive font-medium mt-1">{errors.unit_preference}</p>}
                                    </div>
                                </div>

                                {/* Row 6: Target Goal Weight & Target Date */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                                    <div>
                                        <Label htmlFor="target_weight" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Target Goal Weight (kg)
                                        </Label>
                                        <input
                                            id="target_weight"
                                            type="text"
                                            value={data.target_weight}
                                            onChange={(e) => setData('target_weight', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="80.00"
                                        />
                                        {errors.target_weight && <p className="text-[11px] text-destructive font-medium mt-1">{errors.target_weight}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="target_date" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Target Date
                                        </Label>
                                        <input
                                            id="target_date"
                                            type="date"
                                            value={data.target_date}
                                            onChange={(e) => setData('target_date', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                        />
                                        {errors.target_date && <p className="text-[11px] text-destructive font-medium mt-1">{errors.target_date}</p>}
                                    </div>
                                </div>

                                {/* Row 7: Emergency Contact Name & Emergency Contact Phone */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                                    <div>
                                        <Label htmlFor="emergency_contact_name" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Emergency Contact Name
                                        </Label>
                                        <input
                                            id="emergency_contact_name"
                                            type="text"
                                            value={data.emergency_contact_name}
                                            onChange={(e) => setData('emergency_contact_name', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="e.g. Umesh Mehta"
                                        />
                                        {errors.emergency_contact_name && <p className="text-[11px] text-destructive font-medium mt-1">{errors.emergency_contact_name}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="emergency_contact_phone" className="text-xs font-semibold text-foreground block mb-1.5">
                                            Emergency Contact Phone
                                        </Label>
                                        <input
                                            id="emergency_contact_phone"
                                            type="tel"
                                            value={data.emergency_contact_phone}
                                            onChange={(e) => setData('emergency_contact_phone', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="e.g. 9950506514"
                                        />
                                        {errors.emergency_contact_phone && <p className="text-[11px] text-destructive font-medium mt-1">{errors.emergency_contact_phone}</p>}
                                    </div>
                                </div>

                                {/* Row 8: City & State / Region */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                                    <div>
                                        <Label htmlFor="city" className="text-xs font-semibold text-foreground block mb-1.5">
                                            City
                                        </Label>
                                        <input
                                            id="city"
                                            type="text"
                                            value={data.city}
                                            onChange={(e) => setData('city', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="e.g. Manglwad"
                                        />
                                        {errors.city && <p className="text-[11px] text-destructive font-medium mt-1">{errors.city}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="state" className="text-xs font-semibold text-foreground block mb-1.5">
                                            State / Region
                                        </Label>
                                        <input
                                            id="state"
                                            type="text"
                                            value={data.state}
                                            onChange={(e) => setData('state', e.target.value)}
                                            className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                            placeholder="e.g. Rajasthan"
                                        />
                                        {errors.state && <p className="text-[11px] text-destructive font-medium mt-1">{errors.state}</p>}
                                    </div>
                                </div>

                                {/* Row 9: Residential Address (Full Width) */}
                                <div>
                                    <Label htmlFor="address" className="text-xs font-semibold text-foreground block mb-1.5">
                                        Residential Address
                                    </Label>
                                    <input
                                        id="address"
                                        type="text"
                                        value={data.address}
                                        onChange={(e) => setData('address', e.target.value)}
                                        className="h-10 px-3.5 rounded-[10px] bg-background border border-input text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red focus:border-brand-red transition-colors w-full"
                                        placeholder="e.g. Mehta Restaurant"
                                    />
                                    {errors.address && <p className="text-[11px] text-destructive font-medium mt-1">{errors.address}</p>}
                                </div>

                                {/* Bottom Action Section: Save Button (Right Aligned using SquircleButton) */}
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border">
                                    <p className="text-[11px] text-muted-foreground">
                                        <span className="text-brand-red font-semibold">*</span> Required for facility registration and biometric models
                                    </p>
                                    <SquircleButton
                                        type="submit"
                                        variant="primary"
                                        size="md"
                                        icon={Save}
                                        disabled={processing}
                                        className="w-full sm:w-auto font-semibold shadow-xs"
                                    >
                                        {processing ? 'Saving Profile...' : 'Save Profile Details'}
                                    </SquircleButton>
                                </div>
                            </div>
                        </GlassCard>
                    </form>
                </div>
            )}

            {/* TAB VIEW 3: WORKOUT ROUTINE (SPLIT PRESET BUNDLES & 7-DAY SCHEDULE) */}
            {activeSubTab === 'workout_routine' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                    {/* Feedback Toast */}
                    {appliedToast && (
                        <div className="p-4 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                            <p className="text-xs sm:text-sm font-bold text-foreground">{appliedToast}</p>
                        </div>
                    )}

                    {/* Section Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h3 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                                <Dumbbell className="w-5 h-5 text-brand-red" />
                                <span>7-Day Workout Routine &amp; Split Presets</span>
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Select from calibrated preset bundles, customize routines day-by-day, or add custom presets. Real-time synchronized with Train workspace.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <SquircleButton
                                type="button"
                                variant="outline"
                                size="sm"
                                icon={RotateCcw}
                                onClick={handleRestoreDefaults}
                                title="Reset to default 5 split bundles"
                            >
                                Restore Defaults
                            </SquircleButton>
                            <SquircleButton
                                type="button"
                                variant="primary"
                                size="sm"
                                icon={Plus}
                                onClick={handleStartAddPreset}
                            >
                                + Add New Split Preset
                            </SquircleButton>
                        </div>
                    </div>

                    {/* Split Presets Selector Bar */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-foreground">
                                Available Split Bundles ({presets.length}):
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                                Click to preview and configure
                            </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                            {presets.map((preset) => {
                                const isSelected = selectedPresetId === preset.id;
                                const isApplied = appliedPresetId === preset.id;
                                return (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedPresetId(preset.id);
                                            setActiveDayIndex(0);
                                        }}
                                        className={cn(
                                            'p-3.5 rounded-[12px] text-left border transition-all duration-150 cursor-pointer flex flex-col justify-between space-y-2 relative',
                                            isSelected
                                                ? 'bg-card border-brand-red shadow-sm ring-1 ring-brand-red/40'
                                                : 'bg-card/50 border-border hover:border-border-strong hover:bg-card/80'
                                        )}
                                    >
                                        {isApplied && (
                                            <span className="absolute top-2.5 right-2.5 px-1.5 py-0.5 rounded-[4px] text-[8px] font-black uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                                Active
                                            </span>
                                        )}
                                        <div>
                                            <span className="text-[10px] uppercase font-bold text-brand-red tracking-wider block">
                                                {preset.difficulty}
                                            </span>
                                            <h4 className="text-xs font-bold text-foreground mt-0.5 line-clamp-1">
                                                {preset.name}
                                            </h4>
                                            <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">
                                                {preset.tagline}
                                            </p>
                                        </div>
                                        <span className="text-[10px] font-mono text-muted-foreground block pt-1 border-t border-border/50">
                                            {preset.frequency}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Active Selected Preset Overview Card */}
                    <GlassCard radius="lg" className="p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="text-base font-extrabold text-foreground tracking-tight">
                                        {selectedPreset.name}
                                    </h4>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-brand-red/10 text-brand-red border border-brand-red/20">
                                        {selectedPreset.frequency}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-muted text-muted-foreground border border-border">
                                        {selectedPreset.difficulty}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    {selectedPreset.description}
                                </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                                <SquircleButton
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    icon={Pencil}
                                    onClick={handleStartEditPreset}
                                >
                                    Edit Preset Info
                                </SquircleButton>
                                <SquircleButton
                                    type="button"
                                    variant="primary"
                                    size="md"
                                    icon={Check}
                                    onClick={() => handleApplySplit(selectedPreset.id)}
                                    disabled={appliedPresetId === selectedPreset.id}
                                    className="font-semibold"
                                >
                                    {appliedPresetId === selectedPreset.id ? 'Active Routine' : 'Apply This 7-Day Split'}
                                </SquircleButton>
                            </div>
                        </div>

                        {/* 7-Day Interactive Day Selector Strip */}
                        <div className="space-y-2">
                            <span className="text-xs font-semibold text-foreground block">
                                Weekly Schedule Timeline (Click any day to view or edit routine):
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                                {selectedPreset.days.map((day, idx) => {
                                    const isDayActive = activeDayIndex === idx;
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => setActiveDayIndex(idx)}
                                            className={cn(
                                                'p-3 rounded-[10px] text-left border transition-all duration-150 cursor-pointer space-y-1',
                                                isDayActive
                                                    ? 'bg-brand-red text-white border-brand-red shadow-xs font-bold'
                                                    : day.isRest
                                                    ? 'bg-muted/30 border-border hover:bg-muted/60 text-muted-foreground'
                                                    : 'bg-card border-border hover:border-brand-red/50 text-foreground'
                                            )}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className={cn('text-xs font-bold', isDayActive ? 'text-white' : 'text-foreground')}>
                                                    {day.dayName.substring(0, 3)}
                                                </span>
                                                <span
                                                    className={cn(
                                                        'text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-full',
                                                        isDayActive
                                                            ? 'bg-white/20 text-white'
                                                            : day.isRest
                                                            ? 'bg-muted text-muted-foreground'
                                                            : 'bg-brand-red/10 text-brand-red'
                                                    )}
                                                >
                                                    {day.isRest ? 'Rest' : 'Workout'}
                                                </span>
                                            </div>
                                            <p
                                                className={cn(
                                                    'text-[10px] line-clamp-1',
                                                    isDayActive ? 'text-white/80' : 'text-muted-foreground'
                                                )}
                                            >
                                                {day.title.split('—')[0] || day.title}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Selected Day In-Depth Movement Breakdown */}
                        <div className="p-5 rounded-[12px] bg-muted/20 border border-border space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-bold uppercase font-mono text-brand-red">
                                            {activeDay.dayName}
                                        </span>
                                        <span className="text-muted-foreground">•</span>
                                        <h5 className="text-sm font-extrabold text-foreground">
                                            {activeDay.title}
                                        </h5>
                                        {activeDay.isRest && (
                                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                Rest Day
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Target: {activeDay.targetMuscles}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                                    <span className="flex items-center gap-1">
                                        <Clock className="w-3.5 h-3.5 text-brand-red" />
                                        {activeDay.duration}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                                        {activeDay.intensity} Intensity
                                    </span>
                                    <SquircleButton
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        icon={Sliders}
                                        onClick={handleStartEditDay}
                                        className="ml-2 font-semibold"
                                    >
                                        Edit Day Routine
                                    </SquircleButton>
                                </div>
                            </div>

                            {/* Exercises / Routine Structure List */}
                            <div className="space-y-2">
                                <span className="text-xs font-bold text-foreground block">
                                    {activeDay.isRest ? 'Rest Day Protocol & Safeguards:' : 'Workout Structure & Target Volume:'}
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {activeDay.exercises.map((item, i) => (
                                        <div
                                            key={i}
                                            className={cn(
                                                'p-3 rounded-[8px] border text-xs flex items-center justify-between gap-2',
                                                activeDay.isRest
                                                    ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400 font-medium'
                                                    : 'bg-card border-border text-foreground font-medium'
                                            )}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span className="w-5 h-5 rounded-full bg-brand-red/10 text-brand-red border border-brand-red/20 text-[10px] font-bold flex items-center justify-center shrink-0">
                                                    {i + 1}
                                                </span>
                                                <span className="truncate">{item}</span>
                                            </div>
                                            {!activeDay.isRest && (
                                                <span className="text-[10px] uppercase font-mono text-muted-foreground shrink-0">
                                                    Working
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {activeDay.cues && (
                                <div className="p-3 rounded-[8px] bg-muted/40 border border-border text-xs text-muted-foreground flex items-start gap-2">
                                    <Sparkles className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                                    <span><strong>Coach Performance Cue:</strong> {activeDay.cues}</span>
                                </div>
                            )}
                        </div>
                    </GlassCard>

                    {/* MODAL 1: EDIT PRESET DETAILS */}
                    {isEditingPreset && (
                        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                            <div className="max-w-lg w-full bg-card border border-border rounded-[16px] p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <div className="flex items-center gap-2">
                                        <Pencil className="w-4 h-4 text-brand-red" />
                                        <h4 className="text-sm font-bold text-foreground">Edit Split Preset Details</h4>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditingPreset(false)}
                                        className="text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                <form onSubmit={handleSaveEditPreset} className="space-y-3.5">
                                    <div>
                                        <Label htmlFor="edit_preset_name" className="text-xs font-semibold text-foreground block mb-1">
                                            Preset Bundle Name *
                                        </Label>
                                        <input
                                            id="edit_preset_name"
                                            type="text"
                                            required
                                            value={editPresetForm.name}
                                            onChange={(e) => setEditPresetForm((prev) => ({ ...prev, name: e.target.value }))}
                                            className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="edit_preset_tagline" className="text-xs font-semibold text-foreground block mb-1">
                                            Tagline / Subtitle
                                        </Label>
                                        <input
                                            id="edit_preset_tagline"
                                            type="text"
                                            value={editPresetForm.tagline}
                                            onChange={(e) => setEditPresetForm((prev) => ({ ...prev, tagline: e.target.value }))}
                                            className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label htmlFor="edit_preset_frequency" className="text-xs font-semibold text-foreground block mb-1">
                                                Training Frequency
                                            </Label>
                                            <input
                                                id="edit_preset_frequency"
                                                type="text"
                                                value={editPresetForm.frequency}
                                                onChange={(e) => setEditPresetForm((prev) => ({ ...prev, frequency: e.target.value }))}
                                                className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="edit_preset_diff" className="text-xs font-semibold text-foreground block mb-1">
                                                Target Difficulty
                                            </Label>
                                            <input
                                                id="edit_preset_diff"
                                                type="text"
                                                value={editPresetForm.difficulty}
                                                onChange={(e) => setEditPresetForm((prev) => ({ ...prev, difficulty: e.target.value }))}
                                                className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="edit_preset_desc" className="text-xs font-semibold text-foreground block mb-1">
                                            Description &amp; Overview
                                        </Label>
                                        <textarea
                                            id="edit_preset_desc"
                                            rows={2}
                                            value={editPresetForm.description}
                                            onChange={(e) => setEditPresetForm((prev) => ({ ...prev, description: e.target.value }))}
                                            className="p-2.5 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full resize-none"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between pt-3 border-t border-border">
                                        {presets.length > 1 ? (
                                            <button
                                                type="button"
                                                onClick={() => handleDeletePreset(selectedPreset.id)}
                                                className="text-xs text-red-500 hover:text-red-400 flex items-center gap-1 font-semibold transition-colors"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                                <span>Delete Preset</span>
                                            </button>
                                        ) : <div />}

                                        <div className="flex items-center gap-2">
                                            <SquircleButton
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setIsEditingPreset(false)}
                                            >
                                                Cancel
                                            </SquircleButton>
                                            <SquircleButton
                                                type="submit"
                                                variant="primary"
                                                size="sm"
                                                icon={Save}
                                            >
                                                Save Changes
                                            </SquircleButton>
                                        </div>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* MODAL 2: ADD NEW SPLIT PRESET */}
                    {isAddingPreset && (
                        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                            <div className="max-w-lg w-full bg-card border border-border rounded-[16px] p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <div className="flex items-center gap-2">
                                        <Plus className="w-4 h-4 text-brand-red" />
                                        <h4 className="text-sm font-bold text-foreground">Create New Split Preset Bundle</h4>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsAddingPreset(false)}
                                        className="text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                <form onSubmit={handleSaveNewPreset} className="space-y-3.5">
                                    <div>
                                        <Label htmlFor="new_preset_name" className="text-xs font-semibold text-foreground block mb-1">
                                            Preset Bundle Name *
                                        </Label>
                                        <input
                                            id="new_preset_name"
                                            type="text"
                                            required
                                            placeholder="e.g. Upper / Lower / Arms Specialization"
                                            value={newPresetForm.name}
                                            onChange={(e) => setNewPresetForm((prev) => ({ ...prev, name: e.target.value }))}
                                            className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="new_preset_tagline" className="text-xs font-semibold text-foreground block mb-1">
                                            Tagline / Goal
                                        </Label>
                                        <input
                                            id="new_preset_tagline"
                                            type="text"
                                            placeholder="e.g. 5-Day Mass &amp; Functional Hypertrophy"
                                            value={newPresetForm.tagline}
                                            onChange={(e) => setNewPresetForm((prev) => ({ ...prev, tagline: e.target.value }))}
                                            className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label htmlFor="new_preset_frequency" className="text-xs font-semibold text-foreground block mb-1">
                                                Training Frequency
                                            </Label>
                                            <input
                                                id="new_preset_frequency"
                                                type="text"
                                                placeholder="e.g. 5 Training Days • 2 Rest Days"
                                                value={newPresetForm.frequency}
                                                onChange={(e) => setNewPresetForm((prev) => ({ ...prev, frequency: e.target.value }))}
                                                className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="new_preset_diff" className="text-xs font-semibold text-foreground block mb-1">
                                                Target Difficulty
                                            </Label>
                                            <input
                                                id="new_preset_diff"
                                                type="text"
                                                placeholder="e.g. Intermediate"
                                                value={newPresetForm.difficulty}
                                                onChange={(e) => setNewPresetForm((prev) => ({ ...prev, difficulty: e.target.value }))}
                                                className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="new_preset_desc" className="text-xs font-semibold text-foreground block mb-1">
                                            Description &amp; Strategy
                                        </Label>
                                        <textarea
                                            id="new_preset_desc"
                                            rows={2}
                                            placeholder="Detail the muscle groups, progressive overload style, and recovery pattern..."
                                            value={newPresetForm.description}
                                            onChange={(e) => setNewPresetForm((prev) => ({ ...prev, description: e.target.value }))}
                                            className="p-2.5 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full resize-none"
                                        />
                                    </div>

                                    <div className="p-3 rounded-[8px] bg-muted/30 border border-border text-[11px] text-muted-foreground flex items-start gap-2">
                                        <Sparkles className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                                        <span>FitForge will initialize a calibrated 7-day schedule (Monday to Sunday) with customizable workout movements and rest days which you can immediately calibrate day-by-day.</span>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                                        <SquircleButton
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setIsAddingPreset(false)}
                                        >
                                            Cancel
                                        </SquircleButton>
                                        <SquircleButton
                                            type="submit"
                                            variant="primary"
                                            size="sm"
                                            icon={Plus}
                                        >
                                            Create Split Bundle
                                        </SquircleButton>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* MODAL 3: DAY-WISE MANUAL ROUTINE EDITOR */}
                    {isEditingDay && (
                        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                            <div className="max-w-2xl w-full bg-card border border-border rounded-[16px] p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <div className="flex items-center gap-2">
                                        <Sliders className="w-4 h-4 text-brand-red" />
                                        <h4 className="text-sm font-bold text-foreground">
                                            Edit {editDayForm.dayName} Routine — {selectedPreset.name}
                                        </h4>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditingDay(false)}
                                        className="text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                <form onSubmit={handleSaveEditDay} className="space-y-4">
                                    {/* Rest Day Toggle */}
                                    <div className="p-3 rounded-[10px] bg-muted/20 border border-border flex items-center justify-between">
                                        <div>
                                            <span className="text-xs font-bold text-foreground block">Session Type</span>
                                            <span className="text-[11px] text-muted-foreground">Toggle between a high-output training session or recovery day</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 p-1 rounded-[8px] bg-background border border-input">
                                            <button
                                                type="button"
                                                onClick={() => setEditDayForm((prev) => ({ ...prev, isRest: false }))}
                                                className={cn(
                                                    'px-3 py-1 rounded-[6px] text-xs font-bold transition-all',
                                                    !editDayForm.isRest
                                                        ? 'bg-brand-red text-white shadow-xs'
                                                        : 'text-muted-foreground hover:text-foreground'
                                                )}
                                            >
                                                Workout Day
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setEditDayForm((prev) => ({ ...prev, isRest: true, intensity: 'Rest' }))}
                                                className={cn(
                                                    'px-3 py-1 rounded-[6px] text-xs font-bold transition-all',
                                                    editDayForm.isRest
                                                        ? 'bg-emerald-500 text-white shadow-xs'
                                                        : 'text-muted-foreground hover:text-foreground'
                                                )}
                                            >
                                                Rest Day
                                            </button>
                                        </div>
                                    </div>

                                    {/* Day Title */}
                                    <div>
                                        <Label htmlFor="edit_day_title" className="text-xs font-semibold text-foreground block mb-1">
                                            Day Routine Title *
                                        </Label>
                                        <input
                                            id="edit_day_title"
                                            type="text"
                                            required
                                            value={editDayForm.title}
                                            onChange={(e) => setEditDayForm((prev) => ({ ...prev, title: e.target.value }))}
                                            placeholder="e.g. Push A — Chest, Shoulders &amp; Triceps"
                                            className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                        />
                                    </div>

                                    {/* Target Muscle Groups */}
                                    <div>
                                        <Label htmlFor="edit_day_muscles" className="text-xs font-semibold text-foreground block mb-1">
                                            Target Muscle Groups / Biological Focus
                                        </Label>
                                        <input
                                            id="edit_day_muscles"
                                            type="text"
                                            value={editDayForm.targetMuscles}
                                            onChange={(e) => setEditDayForm((prev) => ({ ...prev, targetMuscles: e.target.value }))}
                                            placeholder="e.g. Pectorals, Anterior Deltoids, Triceps"
                                            className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                        />
                                    </div>

                                    {/* Duration & Intensity */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label htmlFor="edit_day_duration" className="text-xs font-semibold text-foreground block mb-1">
                                                Session Duration
                                            </Label>
                                            <input
                                                id="edit_day_duration"
                                                type="text"
                                                value={editDayForm.duration}
                                                onChange={(e) => setEditDayForm((prev) => ({ ...prev, duration: e.target.value }))}
                                                placeholder="e.g. 60 mins"
                                                className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="edit_day_intensity" className="text-xs font-semibold text-foreground block mb-1">
                                                Training Intensity
                                            </Label>
                                            <select
                                                id="edit_day_intensity"
                                                value={editDayForm.intensity}
                                                onChange={(e) => setEditDayForm((prev) => ({ ...prev, intensity: e.target.value }))}
                                                className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            >
                                                <option value="Rest">Rest / Recovery</option>
                                                <option value="Low">Low</option>
                                                <option value="Moderate">Moderate</option>
                                                <option value="Moderate-High">Moderate-High</option>
                                                <option value="High">High</option>
                                                <option value="Very High">Very High (Peak Overload)</option>
                                            </select>
                                        </div>
                                    </div>

                                    {/* Movements / Exercises Manager */}
                                    <div className="space-y-2 pt-2 border-t border-border">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-xs font-semibold text-foreground">
                                                {editDayForm.isRest ? 'Rest Day Safeguards & Protocols' : 'Movement Breakdown & Exercise Sets'} ({editDayForm.exercises.length}):
                                            </Label>
                                        </div>

                                        <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                            {editDayForm.exercises.map((exercise, idx) => (
                                                <div key={idx} className="flex items-center gap-2">
                                                    <span className="w-6 h-6 rounded-full bg-brand-red/10 text-brand-red border border-brand-red/20 text-[10px] font-bold flex items-center justify-center shrink-0">
                                                        {idx + 1}
                                                    </span>
                                                    <input
                                                        type="text"
                                                        value={exercise}
                                                        onChange={(e) => handleUpdateExercise(idx, e.target.value)}
                                                        className="h-8 px-2.5 rounded-[6px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red flex-1"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveExercise(idx)}
                                                        className="p-1.5 text-muted-foreground hover:text-red-500 rounded transition-colors"
                                                        title="Delete movement"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                            {editDayForm.exercises.length === 0 && (
                                                <p className="text-xs text-muted-foreground italic py-2">
                                                    No exercises added yet. Add movements below.
                                                </p>
                                            )}
                                        </div>

                                        {/* Add movement row */}
                                        <div className="flex items-center gap-2 pt-1">
                                            <input
                                                type="text"
                                                value={newExerciseInput}
                                                onChange={(e) => setNewExerciseInput(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleAddExercise();
                                                    }
                                                }}
                                                placeholder="e.g. Incline Dumbbell Press (4 sets × 10 reps)"
                                                className="h-8 px-3 rounded-[6px] bg-background border border-input text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red flex-1"
                                            />
                                            <SquircleButton
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                icon={Plus}
                                                onClick={handleAddExercise}
                                            >
                                                Add Movement
                                            </SquircleButton>
                                        </div>
                                    </div>

                                    {/* Coach Cue */}
                                    <div>
                                        <Label htmlFor="edit_day_cue" className="text-xs font-semibold text-foreground block mb-1">
                                            Coach Performance Cue (Optional)
                                        </Label>
                                        <input
                                            id="edit_day_cue"
                                            type="text"
                                            value={editDayForm.cues}
                                            onChange={(e) => setEditDayForm((prev) => ({ ...prev, cues: e.target.value }))}
                                            placeholder="e.g. Focus on deep stretch and controlled 2-second negative."
                                            className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                        />
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                                        <SquircleButton
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setIsEditingDay(false)}
                                        >
                                            Cancel
                                        </SquircleButton>
                                        <SquircleButton
                                            type="submit"
                                            variant="primary"
                                            size="sm"
                                            icon={Save}
                                        >
                                            Save Day Routine
                                        </SquircleButton>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB VIEW 4: BODY MEASUREMENTS */}
            {activeSubTab === 'body_measurements' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                    {/* Log Success Toast */}
                    {logSuccessToast && (
                        <div className="p-4 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                            <p className="text-xs sm:text-sm font-bold text-foreground">
                                Body measurement entry successfully logged to your athletic trajectory!
                            </p>
                        </div>
                    )}

                    {/* Section Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h3 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                                <Ruler className="w-5 h-5 text-brand-red" />
                                <span>Body Measurements &amp; Physical Composition</span>
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Track circumference changes, lean muscle gains, and body fat reduction across seasonal checkpoints.
                            </p>
                        </div>
                        <span className="self-start sm:self-auto px-2.5 py-1 rounded-[6px] text-[10px] font-bold uppercase tracking-wider bg-brand-red/10 text-brand-red border border-brand-red/20">
                            Verified Anthropometry
                        </span>
                    </div>

                    {/* Measurement Metric Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <GlassCard radius="lg" className="p-4 space-y-1.5">
                            <span className="text-xs text-muted-foreground">Current Verified Weight</span>
                            <div className="text-2xl font-black font-mono text-foreground">
                                {calculatedMetrics.currentWeight} kg
                            </div>
                            <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                                <TrendingDown className="w-3 h-3" />
                                Recomposition active
                            </span>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-4 space-y-1.5">
                            <span className="text-xs text-muted-foreground">Target Goal Weight</span>
                            <div className="text-2xl font-black font-mono text-brand-red">
                                {calculatedMetrics.targetWeight} kg
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                                Target Date: {data.target_date || '2027-01-03'}
                            </span>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-4 space-y-1.5">
                            <span className="text-xs text-muted-foreground">Standing Stature / Height</span>
                            <div className="text-2xl font-black font-mono text-foreground">
                                {data.height} cm
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                                Calibrated base height
                            </span>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-4 space-y-1.5">
                            <span className="text-xs text-muted-foreground">Estimated Body Fat</span>
                            <div className="text-2xl font-black font-mono text-foreground">
                                {measurementsList[0]?.bodyFatPercentage || 15.0}%
                            </div>
                            <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                                <TrendingDown className="w-3 h-3" />
                                Athletic body fat range
                            </span>
                        </GlassCard>
                    </div>

                    {/* Circumference Matrix & Quick Log Form Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Anthropometric Circumferences Card */}
                        <div className="lg:col-span-7">
                            <GlassCard radius="lg" className="p-6 space-y-5">
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <Scale className="w-4 h-4 text-brand-red" />
                                        <span>Current Circumference Baseline (cm)</span>
                                    </h4>
                                    <span className="text-[10px] uppercase font-mono text-muted-foreground">
                                        Latest: {measurementsList[0]?.recordedAt || 'Recent'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                    <div className="p-3.5 rounded-[10px] bg-muted/30 border border-border">
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground">Chest / Bust</span>
                                        <div className="text-xl font-bold font-mono text-foreground mt-0.5">
                                            {measurementsList[0]?.chestCm || 102.0} cm
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-[10px] bg-muted/30 border border-border">
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground">Waist</span>
                                        <div className="text-xl font-bold font-mono text-foreground mt-0.5">
                                            {measurementsList[0]?.waistCm || 82.0} cm
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-[10px] bg-muted/30 border border-border">
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground">Arms / Biceps</span>
                                        <div className="text-xl font-bold font-mono text-foreground mt-0.5">
                                            {measurementsList[0]?.armsCm || 38.0} cm
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-[10px] bg-muted/30 border border-border">
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground">Hips</span>
                                        <div className="text-xl font-bold font-mono text-foreground mt-0.5">
                                            {measurementsList[0]?.hipsCm || 98.0} cm
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-[10px] bg-muted/30 border border-border">
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground">Thighs</span>
                                        <div className="text-xl font-bold font-mono text-foreground mt-0.5">
                                            58.5 cm
                                        </div>
                                    </div>
                                    <div className="p-3.5 rounded-[10px] bg-muted/30 border border-border">
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground">Calves</span>
                                        <div className="text-xl font-bold font-mono text-foreground mt-0.5">
                                            39.0 cm
                                        </div>
                                    </div>
                                </div>

                                {/* Measurement History Entries */}
                                <div className="space-y-2 pt-2">
                                    <span className="text-xs font-semibold text-foreground block">
                                        Historical Checkpoint Log:
                                    </span>
                                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                        {measurementsList.map((m) => (
                                            <div
                                                key={m.id}
                                                className="p-3 rounded-[8px] bg-muted/20 border border-border flex items-center justify-between text-xs"
                                            >
                                                <div>
                                                    <span className="font-bold text-foreground">
                                                        {m.weightKg} kg • {m.bodyFatPercentage}% BF
                                                    </span>
                                                    <p className="text-[10px] text-muted-foreground mt-0.5">
                                                        Waist: {m.waistCm} cm • Chest: {m.chestCm} cm • {m.notes}
                                                    </p>
                                                </div>
                                                <span className="font-mono text-[10px] text-muted-foreground">
                                                    {m.recordedAt}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </GlassCard>
                        </div>

                        {/* Interactive "Log New Measurement" Form */}
                        <div className="lg:col-span-5">
                            <GlassCard radius="lg" className="p-6 space-y-4">
                                <div className="border-b border-border pb-3">
                                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <Plus className="w-4 h-4 text-brand-red" />
                                        <span>Log New Body Checkpoint</span>
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Record fresh tape measurements to calibrate your metabolic curve
                                    </p>
                                </div>

                                <form onSubmit={handleAddMeasurement} className="space-y-3.5">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label htmlFor="log_weight" className="text-xs font-semibold text-foreground block mb-1">
                                                Scale Weight (kg)
                                            </Label>
                                            <input
                                                id="log_weight"
                                                type="number"
                                                step="0.1"
                                                required
                                                value={logWeight}
                                                onChange={(e) => setLogWeight(e.target.value)}
                                                className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="log_bf" className="text-xs font-semibold text-foreground block mb-1">
                                                Body Fat (%)
                                            </Label>
                                            <input
                                                id="log_bf"
                                                type="number"
                                                step="0.1"
                                                value={logBodyFat}
                                                onChange={(e) => setLogBodyFat(e.target.value)}
                                                className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2">
                                        <div>
                                            <Label htmlFor="log_waist" className="text-[11px] font-semibold text-foreground block mb-1">
                                                Waist (cm)
                                            </Label>
                                            <input
                                                id="log_waist"
                                                type="number"
                                                step="0.5"
                                                value={logWaist}
                                                onChange={(e) => setLogWaist(e.target.value)}
                                                className="h-9 px-2.5 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="log_chest" className="text-[11px] font-semibold text-foreground block mb-1">
                                                Chest (cm)
                                            </Label>
                                            <input
                                                id="log_chest"
                                                type="number"
                                                step="0.5"
                                                value={logChest}
                                                onChange={(e) => setLogChest(e.target.value)}
                                                className="h-9 px-2.5 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="log_arms" className="text-[11px] font-semibold text-foreground block mb-1">
                                                Arms (cm)
                                            </Label>
                                            <input
                                                id="log_arms"
                                                type="number"
                                                step="0.5"
                                                value={logArms}
                                                onChange={(e) => setLogArms(e.target.value)}
                                                className="h-9 px-2.5 rounded-[8px] bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="log_notes" className="text-xs font-semibold text-foreground block mb-1">
                                            Checkpoint Notes
                                        </Label>
                                        <input
                                            id="log_notes"
                                            type="text"
                                            value={logNotes}
                                            onChange={(e) => setLogNotes(e.target.value)}
                                            placeholder="e.g. Post-cardio morning weigh-in"
                                            className="h-9 px-3 rounded-[8px] bg-background border border-input text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand-red w-full"
                                        />
                                    </div>

                                    <SquircleButton
                                        type="submit"
                                        variant="primary"
                                        size="md"
                                        icon={Save}
                                        className="w-full font-semibold shadow-xs"
                                    >
                                        Save Measurement Checkpoint
                                    </SquircleButton>
                                </form>
                            </GlassCard>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB VIEW 5: FITNESS MATRICES (METABOLIC & BIOMETRIC CALCULATORS) */}
            {activeSubTab === 'fitness_matrices' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                    {/* Section Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h3 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                                <Activity className="w-5 h-5 text-brand-red" />
                                <span>Physiological &amp; Metabolic Performance Matrices</span>
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Real-time athletic telemetry calibrated using your biological sex, standing stature, activity frequency, and weight goals.
                            </p>
                        </div>
                        <span className="self-start sm:self-auto px-2.5 py-1 rounded-[6px] text-[10px] font-bold uppercase tracking-wider bg-brand-red/10 text-brand-red border border-brand-red/20">
                            Mifflin-St Jeor Engine
                        </span>
                    </div>

                    {/* Primary Metabolic Telemetry Tiles */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <GlassCard radius="lg" className="p-5 space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Basal Metabolic Rate (BMR)</span>
                                <Flame className="w-4 h-4 text-brand-red" />
                            </div>
                            <div className="text-2xl font-black font-mono text-foreground">
                                {calculatedMetrics.bmr} <span className="text-xs font-normal text-muted-foreground">kcal/day</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Absolute energy expended at complete physical rest
                            </p>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-5 space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Total Daily Energy (TDEE)</span>
                                <Zap className="w-4 h-4 text-brand-red" />
                            </div>
                            <div className="text-2xl font-black font-mono text-foreground">
                                {calculatedMetrics.tdee} <span className="text-xs font-normal text-muted-foreground">kcal/day</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Maintenance budget calibrated to {data.activity_level.split('(')[0].trim()}
                            </p>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-5 space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Body Mass Index (BMI)</span>
                                <Scale className="w-4 h-4 text-brand-red" />
                            </div>
                            <div className="text-2xl font-black font-mono text-foreground">
                                {calculatedMetrics.bmi}{' '}
                                <span className={cn('text-xs font-bold font-sans', calculatedMetrics.bmiColor)}>
                                    ({calculatedMetrics.bmiCategory})
                                </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Stature: {data.height} cm • Mass: {calculatedMetrics.currentWeight} kg
                            </p>
                        </GlassCard>

                        <GlassCard radius="lg" className="p-5 space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Daily Goal Target Intake</span>
                                <Target className="w-4 h-4 text-brand-red" />
                            </div>
                            <div className="text-2xl font-black font-mono text-brand-red">
                                {calculatedMetrics.calorieTarget} <span className="text-xs font-normal text-muted-foreground">kcal/day</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground truncate">
                                Calibrated for: {data.fitness_goals}
                            </p>
                        </GlassCard>
                    </div>

                    {/* Macronutrient & Hydration Matrix Card */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Macronutrient Breakdown */}
                        <div className="lg:col-span-7">
                            <GlassCard radius="lg" className="p-6 space-y-5">
                                <div className="border-b border-border pb-3">
                                    <h4 className="text-sm font-bold text-foreground">
                                        Calibrated Daily Macronutrient Distribution
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Engineered nutrient partition for optimal recovery, protein synthesis, and energy density.
                                    </p>
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                    <div className="p-4 rounded-[10px] bg-muted/30 border border-border text-center space-y-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-red">
                                            Protein
                                        </span>
                                        <div className="text-xl font-black font-mono text-foreground">
                                            {calculatedMetrics.proteinGrams}g
                                        </div>
                                        <span className="text-[10px] text-muted-foreground block">
                                            {calculatedMetrics.proteinGrams * 4} kcal (~30%)
                                        </span>
                                    </div>

                                    <div className="p-4 rounded-[10px] bg-muted/30 border border-border text-center space-y-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
                                            Fats
                                        </span>
                                        <div className="text-xl font-black font-mono text-foreground">
                                            {calculatedMetrics.fatGrams}g
                                        </div>
                                        <span className="text-[10px] text-muted-foreground block">
                                            {calculatedMetrics.fatGrams * 9} kcal (~25%)
                                        </span>
                                    </div>

                                    <div className="p-4 rounded-[10px] bg-muted/30 border border-border text-center space-y-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                                            Carbohydrates
                                        </span>
                                        <div className="text-xl font-black font-mono text-foreground">
                                            {calculatedMetrics.carbGrams}g
                                        </div>
                                        <span className="text-[10px] text-muted-foreground block">
                                            {calculatedMetrics.carbGrams * 4} kcal (~45%)
                                        </span>
                                    </div>
                                </div>

                                <div className="p-4 rounded-[10px] bg-muted/20 border border-border space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-foreground">Protein Synthesis Threshold</span>
                                        <span className="font-mono text-muted-foreground">2.2 g / kg bodyweight</span>
                                    </div>
                                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden flex">
                                        <div className="bg-brand-red h-full w-[30%]" title="Protein 30%" />
                                        <div className="bg-amber-500 h-full w-[25%]" title="Fats 25%" />
                                        <div className="bg-emerald-500 h-full w-[45%]" title="Carbs 45%" />
                                    </div>
                                    <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1">
                                        <span>Red: Protein</span>
                                        <span>Amber: Dietary Lipids</span>
                                        <span>Emerald: Complex Carbs</span>
                                    </div>
                                </div>
                            </GlassCard>
                        </div>

                        {/* Hydration & Milestone Trajectory */}
                        <div className="lg:col-span-5 space-y-4">
                            {/* Hydration Telemetry */}
                            <GlassCard radius="lg" className="p-5 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Droplets className="w-4 h-4 text-blue-500" />
                                        <h5 className="text-xs font-bold text-foreground">Hydration &amp; Fluid Recovery Index</h5>
                                    </div>
                                    <span className="text-[10px] font-mono text-muted-foreground">Baseline</span>
                                </div>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-2xl font-black font-mono text-foreground">{calculatedMetrics.waterLitres}</span>
                                    <span className="text-xs text-muted-foreground">Liters / day</span>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Calculated as 35ml per kg of bodyweight + 500ml athletic sweat loss compensation.
                                </p>
                            </GlassCard>

                            {/* Milestone Trajectory */}
                            <GlassCard radius="lg" className="p-5 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Target className="w-4 h-4 text-brand-red" />
                                        <h5 className="text-xs font-bold text-foreground">Goal Milestone Trajectory</h5>
                                    </div>
                                    <span className="text-[10px] font-mono font-bold text-brand-red">
                                        {calculatedMetrics.daysToTarget} Days
                                    </span>
                                </div>
                                <div className="space-y-1.5 text-xs">
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">Weight Delta:</span>
                                        <span className="font-mono font-bold text-foreground">{calculatedMetrics.weightDelta} kg</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">Weekly Target Rate:</span>
                                        <span className="font-mono font-bold text-foreground">
                                            {Math.abs(parseFloat(calculatedMetrics.weightDelta) / (calculatedMetrics.daysToTarget / 7)).toFixed(2)} kg / week
                                        </span>
                                    </div>
                                </div>
                                <p className="text-[11px] text-muted-foreground pt-1 border-t border-border">
                                    Consistent caloric adherence will keep your physical trajectory directly on pace.
                                </p>
                            </GlassCard>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
