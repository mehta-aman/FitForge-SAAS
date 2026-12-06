import React, { useEffect, useRef, useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import {
    Dumbbell,
    Search,
    Filter,
    Plus,
    Edit3,
    Trash2,
    X,
    ExternalLink,
    ChevronLeft,
    CheckCircle2,
    Archive,
    Layers,
    Activity,
    Info,
    AlertTriangle,
    Image as ImageIcon,
    Upload,
    Sparkles,
    Target,
} from 'lucide-react';
import { parseExerciseInstructions } from '@/lib/exercise-visuals';
import { ExerciseVisualStage } from '@/components/exercise-library/exercise-visual-stage';
import { AnatomicalMuscleMap } from '@/components/exercise-library/anatomical-muscle-map';

export interface ExerciseItem {
    id: number;
    name: string;
    slug?: string;
    category: string;
    muscle_group: string;
    secondary_muscles?: string[];
    equipment: string;
    difficulty_level: 'beginner' | 'intermediate' | 'advanced' | 'elite';
    movement_pattern?: string;
    instructions?: string;
    safety_notes?: string;
    video_url?: string;
    thumbnail_url?: string;
    is_published: boolean;
    status: 'published' | 'draft' | 'archived';
    is_global: boolean;
}

interface ExercisesProps {
    exercises: {
        data: ExerciseItem[];
        current_page: number;
        last_page: number;
        total: number;
        per_page: number;
    };
    stats: {
        total_exercises: number;
        published_count: number;
        draft_count: number;
        archived_count: number;
    };
    muscle_groups: string[];
    equipment_list: string[];
    categories: string[];
    filters: {
        search?: string;
        muscle?: string;
        category?: string;
        equipment?: string;
        difficulty?: string;
        status?: string;
    };
}

interface ThumbnailFieldProps {
    file: File | null;
    existingUrl: string;
    fallbackExercise: {
        name: string;
        category: string;
        muscle_group: string;
        movement_pattern: string;
    };
    onFileChange: (file: File | null) => void;
    onUrlChange: (url: string) => void;
    onResetToModel: () => void;
}

function ExerciseThumbnailField({
    file,
    existingUrl,
    fallbackExercise,
    onFileChange,
    onUrlChange,
    onResetToModel,
}: ThumbnailFieldProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [objectUrl, setObjectUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!file) {
            setObjectUrl(null);
            return;
        }
        const url = URL.createObjectURL(file);
        setObjectUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    const previewSrc =
        objectUrl || (existingUrl.trim() ? existingUrl.trim() : null);

    return (
        <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
            <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <ImageIcon className="h-3.5 w-3.5 text-brand-red" />
                    Model / Exercise Demonstration Image
                </span>
                <span className="text-[10px] text-muted-foreground">
                    PNG, JPG, WebP, GIF, SVG · Max 5MB
                </span>
            </div>

            <div className="flex flex-col items-center gap-3 sm:flex-row">
                <div className="h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-border bg-zinc-950">
                    {previewSrc ? (
                        <img
                            src={previewSrc}
                            alt="Demonstration preview"
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <AnatomicalMuscleMap
                            primaryMuscle={fallbackExercise.muscle_group}
                            className="h-full w-full"
                        />
                    )}
                </div>

                <div className="w-full flex-1 space-y-2">
                    <input
                        ref={inputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                        onChange={(e) =>
                            onFileChange(e.target.files?.[0] ?? null)
                        }
                        className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        <SquircleButton
                            type="button"
                            variant="outline"
                            size="sm"
                            icon={Upload}
                            onClick={() => inputRef.current?.click()}
                        >
                            {file ? 'Replace Image' : 'Upload Image'}
                        </SquircleButton>
                        {(file || existingUrl.startsWith('/storage/')) && (
                            <button
                                type="button"
                                onClick={onResetToModel}
                                className="cursor-pointer text-[11px] font-medium text-muted-foreground hover:text-brand-red"
                            >
                                Use Default Model Pose
                            </button>
                        )}
                    </div>
                    <input
                        type="text"
                        placeholder="Or paste custom image / model URL..."
                        value={existingUrl}
                        onChange={(e) => onUrlChange(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background/70 px-2.5 py-1.5 text-[11px] text-foreground focus:border-brand-red focus:outline-none"
                    />
                </div>
            </div>
        </div>
    );
}

export default function GlobalExercises({
    exercises,
    stats,
    muscle_groups,
    equipment_list,
    categories,
    filters,
}: ExercisesProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [muscle, setMuscle] = useState(filters.muscle || '');
    const [category, setCategory] = useState(filters.category || '');
    const [equipment, setEquipment] = useState(filters.equipment || '');
    const [difficulty, setDifficulty] = useState(filters.difficulty || '');
    const [status, setStatus] = useState(filters.status || '');

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingExercise, setEditingExercise] = useState<ExerciseItem | null>(
        null,
    );
    const [previewExercise, setPreviewExercise] = useState<ExerciseItem | null>(
        null,
    );
    const [editSubmitting, setEditSubmitting] = useState(false);

    const createForm = useForm({
        name: '',
        category: categories[0] || 'Strength (Compound)',
        muscle_group: muscle_groups[0] || 'Chest',
        secondary_muscles: [] as string[],
        equipment: equipment_list[0] || 'Barbell',
        difficulty_level: 'intermediate',
        movement_pattern: 'Horizontal Push',
        instructions: '',
        safety_notes: '',
        video_url: '',
        thumbnail_url: '',
        thumbnail: null as File | null,
        status: 'published',
    });

    const editForm = useForm({
        name: '',
        category: categories[0] || 'Strength (Compound)',
        muscle_group: muscle_groups[0] || 'Chest',
        secondary_muscles: [] as string[],
        equipment: equipment_list[0] || 'Barbell',
        difficulty_level: 'intermediate',
        movement_pattern: 'Horizontal Push',
        instructions: '',
        safety_notes: '',
        video_url: '',
        thumbnail_url: '',
        thumbnail: null as File | null,
        remove_thumbnail: false,
        status: 'published',
    });

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        router.get(
            '/super-admin/exercises',
            {
                search: search || undefined,
                muscle: muscle || undefined,
                category: category || undefined,
                equipment: equipment || undefined,
                difficulty: difficulty || undefined,
                status: status || undefined,
            },
            { preserveState: true },
        );
    };

    const handleClearFilters = () => {
        setSearch('');
        setMuscle('');
        setCategory('');
        setEquipment('');
        setDifficulty('');
        setStatus('');
        router.get('/super-admin/exercises');
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/super-admin/exercises', {
            forceFormData: true,
            onSuccess: () => {
                setShowCreateModal(false);
                createForm.reset();
            },
        });
    };

    const handleOpenEdit = (ex: ExerciseItem) => {
        setEditingExercise(ex);
        editForm.setData({
            name: ex.name,
            category: ex.category || categories[0] || 'Strength (Compound)',
            muscle_group: ex.muscle_group || muscle_groups[0] || 'Chest',
            secondary_muscles: ex.secondary_muscles || [],
            equipment: ex.equipment || equipment_list[0] || 'Barbell',
            difficulty_level: ex.difficulty_level || 'intermediate',
            movement_pattern: ex.movement_pattern || 'Horizontal Push',
            instructions: ex.instructions || '',
            safety_notes: ex.safety_notes || '',
            video_url: ex.video_url || '',
            thumbnail_url: ex.thumbnail_url || '',
            thumbnail: null,
            remove_thumbnail: false,
            status: ex.status || 'published',
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingExercise) return;
        setEditSubmitting(true);
        router.post(
            `/super-admin/exercises/${editingExercise.id}`,
            {
                ...editForm.data,
                _method: 'put',
            },
            {
                forceFormData: true,
                onSuccess: () => setEditingExercise(null),
                onFinish: () => setEditSubmitting(false),
            },
        );
    };

    const handleDelete = (id: number) => {
        if (
            confirm(
                'Deactivate or archive this master exercise from global catalog? If it is already used in gym workout plans, it will be safely soft-archived.',
            )
        ) {
            router.delete(`/super-admin/exercises/${id}`);
        }
    };

    const getDifficultyBadge = (level: string) => {
        switch (level) {
            case 'beginner':
                return (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-400 uppercase">
                        Beginner
                    </span>
                );
            case 'intermediate':
                return (
                    <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 font-mono text-[10px] text-blue-400 uppercase">
                        Intermediate
                    </span>
                );
            case 'advanced':
                return (
                    <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-400 uppercase">
                        Advanced
                    </span>
                );
            case 'elite':
                return (
                    <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] text-rose-400 uppercase">
                        Elite
                    </span>
                );
            default:
                return null;
        }
    };

    return (
        <SuperAdminLayout
            title="Central Exercise Library"
            subtitle={`Master catalog of ${stats.total_exercises.toLocaleString()} standardized workout movements syndicated globally to all gym tenants`}
            breadcrumbs={[
                { label: 'Platform Management' },
                { label: 'Central Exercise Library' },
            ]}
        >
            <div className="space-y-6">
                <SuperAdminPageHeader
                    title="Central Master Exercise Library"
                    subtitle="Global, tenant-agnostic catalog of movements syndicated to all gyms. Custom gym exercises remain isolated at the tenant level."
                    icon={Dumbbell}
                    actions={
                        <SquircleButton
                            onClick={() => setShowCreateModal(true)}
                            variant="primary"
                            size="sm"
                            icon={Plus}
                        >
                            Add Master Exercise
                        </SquircleButton>
                    }
                />

                {/* 1. Master Catalog Telemetry KPI Row */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <GlassCard
                        glow="none"
                        className="border-l-4 border-l-brand-red p-4"
                    >
                        <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                            <span>Total Library</span>
                            <Layers className="h-4 w-4 text-brand-red" />
                        </div>
                        <div className="mt-1.5 font-mono text-2xl font-bold text-foreground">
                            {stats.total_exercises.toLocaleString()}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                            Global master movements
                        </div>
                    </GlassCard>

                    <GlassCard
                        glow="none"
                        className="border-l-4 border-l-emerald-500 p-4"
                    >
                        <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                            <span>Published</span>
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        </div>
                        <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-400">
                            {stats.published_count.toLocaleString()}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                            Live across all gym tenants
                        </div>
                    </GlassCard>

                    <GlassCard
                        glow="none"
                        className="border-l-4 border-l-amber-500 p-4"
                    >
                        <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                            <span>Draft Review</span>
                            <Activity className="h-4 w-4 text-amber-400" />
                        </div>
                        <div className="mt-1.5 font-mono text-2xl font-bold text-amber-400">
                            {stats.draft_count.toLocaleString()}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                            Unpublished internal drafts
                        </div>
                    </GlassCard>

                    <GlassCard
                        glow="none"
                        className="border-l-4 border-l-neutral-600 p-4"
                    >
                        <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                            <span>Archived</span>
                            <Archive className="h-4 w-4 text-neutral-400" />
                        </div>
                        <div className="mt-1.5 font-mono text-2xl font-bold text-neutral-400">
                            {stats.archived_count.toLocaleString()}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                            Preserved for legacy splits
                        </div>
                    </GlassCard>
                </div>

                {/* 2. Taxonomy Muscle Quick Pills */}
                <GlassCard className="p-4">
                    <div className="mb-2.5 flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            <Dumbbell className="h-3.5 w-3.5 text-brand-red" />
                            Filter by Primary Anatomy:
                        </span>
                        {muscle && (
                            <button
                                onClick={() => {
                                    setMuscle('');
                                    router.get(
                                        '/super-admin/exercises',
                                        {
                                            search: search || undefined,
                                            category: category || undefined,
                                            equipment: equipment || undefined,
                                            difficulty: difficulty || undefined,
                                            status: status || undefined,
                                        },
                                        { preserveState: true },
                                    );
                                }}
                                className="flex items-center gap-1 text-xs text-brand-red hover:underline"
                            >
                                Clear muscle selection <X className="h-3 w-3" />
                            </button>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        <button
                            type="button"
                            onClick={() => {
                                setMuscle('');
                                router.get(
                                    '/super-admin/exercises',
                                    {
                                        search: search || undefined,
                                        category: category || undefined,
                                        equipment: equipment || undefined,
                                        difficulty: difficulty || undefined,
                                        status: status || undefined,
                                    },
                                    { preserveState: true },
                                );
                            }}
                            className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                                !muscle
                                    ? 'bg-brand-red font-semibold text-white shadow-xs'
                                    : 'border border-border/50 bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                            }`}
                        >
                            All ({stats.total_exercises})
                        </button>
                        {muscle_groups.map((mg) => {
                            const isSelected =
                                muscle.toLowerCase() === mg.toLowerCase();
                            return (
                                <button
                                    key={mg}
                                    type="button"
                                    onClick={() => {
                                        setMuscle(mg);
                                        router.get(
                                            '/super-admin/exercises',
                                            {
                                                search: search || undefined,
                                                muscle: mg,
                                                category: category || undefined,
                                                equipment:
                                                    equipment || undefined,
                                                difficulty:
                                                    difficulty || undefined,
                                                status: status || undefined,
                                            },
                                            { preserveState: true },
                                        );
                                    }}
                                    className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                                        isSelected
                                            ? 'bg-brand-red font-semibold text-white shadow-xs'
                                            : 'border border-border/50 bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                                    }`}
                                >
                                    {mg}
                                </button>
                            );
                        })}
                    </div>
                </GlassCard>

                {/* 3. Search & Advanced Taxonomy Filters */}
                <GlassCard className="p-4">
                    <form
                        onSubmit={handleFilter}
                        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
                    >
                        <div className="relative sm:col-span-2">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search movement, pattern, equipment..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full rounded-xl border border-border bg-muted/40 py-2 pr-4 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                            />
                        </div>

                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                        >
                            <option value="">All Categories</option>
                            {categories.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>

                        <select
                            value={equipment}
                            onChange={(e) => setEquipment(e.target.value)}
                            className="rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                        >
                            <option value="">All Equipment</option>
                            {equipment_list.map((eq) => (
                                <option key={eq} value={eq}>
                                    {eq}
                                </option>
                            ))}
                        </select>

                        <select
                            value={difficulty}
                            onChange={(e) => setDifficulty(e.target.value)}
                            className="rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                        >
                            <option value="">All Difficulties</option>
                            <option value="beginner">Beginner</option>
                            <option value="intermediate">Intermediate</option>
                            <option value="advanced">Advanced</option>
                            <option value="elite">Elite</option>
                        </select>

                        <div className="flex items-center gap-2">
                            <SquircleButton
                                type="submit"
                                variant="primary"
                                size="sm"
                                icon={Filter}
                                className="flex-1"
                            >
                                Apply
                            </SquircleButton>
                            {(search ||
                                muscle ||
                                category ||
                                equipment ||
                                difficulty ||
                                status) && (
                                <SquircleButton
                                    type="button"
                                    onClick={handleClearFilters}
                                    variant="outline"
                                    size="sm"
                                    icon={X}
                                    title="Clear all filters"
                                />
                            )}
                        </div>
                    </form>
                </GlassCard>

                {/* 4. Master Exercise Catalog Grid: 3 cards per row on desktop for complete name visibility */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {exercises.data.length === 0 ? (
                        <div className="col-span-full rounded-2xl border border-dashed border-border bg-muted/10 p-8 py-16 text-center text-sm text-muted-foreground">
                            <Dumbbell className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
                            <div className="font-semibold text-foreground">
                                No exercises found
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground">
                                Try adjusting your taxonomy filters or search
                                criteria.
                            </div>
                        </div>
                    ) : (
                        exercises.data.map((ex) => {
                            const { coachingText, prescription } =
                                parseExerciseInstructions(ex.instructions);

                            return (
                                <GlassCard
                                    key={ex.id}
                                    className="group flex flex-col justify-between overflow-hidden transition-all hover:border-brand-red/40"
                                >
                                    <div>
                                        {/* Start/End Demonstration Photos or Anatomical Muscle Map */}
                                        <ExerciseVisualStage
                                            exercise={ex}
                                            variant="card"
                                            onClick={() =>
                                                setPreviewExercise(ex)
                                            }
                                            className="border-b border-border/60"
                                            topLeftBadge={
                                                ex.category ? (
                                                    <span className="rounded-full border border-white/15 bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                                                        {ex.category}
                                                    </span>
                                                ) : null
                                            }
                                            topRightBadge={getDifficultyBadge(
                                                ex.difficulty_level,
                                            )}
                                        />

                                        <div className="space-y-2.5 p-5">
                                            <div>
                                                <h4
                                                    onClick={() =>
                                                        setPreviewExercise(ex)
                                                    }
                                                    className="cursor-pointer text-base leading-snug font-extrabold break-words text-foreground transition-colors group-hover:text-brand-red"
                                                >
                                                    {ex.name}
                                                </h4>
                                                {ex.movement_pattern && (
                                                    <div className="mt-1 flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                                                        <Activity className="h-3 w-3 shrink-0 text-brand-red" />
                                                        <span>
                                                            {
                                                                ex.movement_pattern
                                                            }
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap gap-1.5 text-[11px]">
                                                <span className="inline-flex items-center gap-1 rounded-md border border-brand-red/20 bg-brand-red/10 px-2 py-0.5 font-medium text-brand-red">
                                                    <Target className="h-3 w-3" />{' '}
                                                    {ex.muscle_group}
                                                </span>
                                                <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                                                    {ex.equipment}
                                                </span>
                                            </div>

                                            {coachingText && (
                                                <div className="space-y-1.5 rounded-lg border border-border/40 bg-muted/20 p-2.5">
                                                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                                        {coachingText}
                                                    </p>
                                                    {prescription && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-foreground">
                                                            <Sparkles className="h-2.5 w-2.5 text-brand-red" />
                                                            {prescription}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between border-t border-border bg-muted/10 px-5 py-3 text-xs">
                                        <div className="flex items-center gap-2.5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewExercise(ex)
                                                }
                                                className="flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                                            >
                                                <Info className="h-3.5 w-3.5 text-brand-red" />{' '}
                                                Details
                                            </button>
                                            {ex.video_url && (
                                                <a
                                                    href={ex.video_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex items-center gap-1 text-[11px] font-medium text-brand-red hover:underline"
                                                >
                                                    Video{' '}
                                                    <ExternalLink className="h-3 w-3" />
                                                </a>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleOpenEdit(ex)
                                                }
                                                className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                                                title="Edit Movement"
                                            >
                                                <Edit3 className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDelete(ex.id)
                                                }
                                                className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                                                title="Archive Exercise"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                </GlassCard>
                            );
                        })
                    )}
                </div>

                {/* 5. Pagination */}
                {exercises.last_page > 1 && (
                    <GlassCard className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-muted-foreground sm:text-sm">
                        <div>
                            Showing page{' '}
                            <span className="font-bold text-foreground">
                                {exercises.current_page}
                            </span>{' '}
                            of{' '}
                            <span className="font-bold text-foreground">
                                {exercises.last_page}
                            </span>{' '}
                            ({exercises.total.toLocaleString()} total movements)
                        </div>

                        <div className="flex gap-2">
                            {exercises.current_page > 1 && (
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    icon={ChevronLeft}
                                    onClick={() =>
                                        router.get(
                                            '/super-admin/exercises',
                                            {
                                                search: search || undefined,
                                                muscle: muscle || undefined,
                                                category: category || undefined,
                                                equipment:
                                                    equipment || undefined,
                                                difficulty:
                                                    difficulty || undefined,
                                                status: status || undefined,
                                                page:
                                                    exercises.current_page - 1,
                                            },
                                            { preserveState: true },
                                        )
                                    }
                                >
                                    Previous
                                </SquircleButton>
                            )}
                            {exercises.current_page < exercises.last_page && (
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        router.get(
                                            '/super-admin/exercises',
                                            {
                                                search: search || undefined,
                                                muscle: muscle || undefined,
                                                category: category || undefined,
                                                equipment:
                                                    equipment || undefined,
                                                difficulty:
                                                    difficulty || undefined,
                                                status: status || undefined,
                                                page:
                                                    exercises.current_page + 1,
                                            },
                                            { preserveState: true },
                                        )
                                    }
                                >
                                    Next
                                </SquircleButton>
                            )}
                        </div>
                    </GlassCard>
                )}
            </div>

            {/* Preview Modal */}
            {previewExercise &&
                (() => {
                    const { coachingText, prescription } =
                        parseExerciseInstructions(previewExercise.instructions);

                    return (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                            <GlassCard className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto p-6">
                                <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                                    <div>
                                        <h3 className="text-base font-bold text-foreground sm:text-lg">
                                            {previewExercise.name}
                                        </h3>
                                        <p className="font-mono text-xs text-muted-foreground">
                                            {previewExercise.category} &middot;{' '}
                                            {previewExercise.movement_pattern ||
                                                previewExercise.slug ||
                                                `ex-${previewExercise.id}`}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setPreviewExercise(null)}
                                        className="cursor-pointer text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <ExerciseVisualStage
                                    exercise={previewExercise}
                                    variant="modal"
                                    className="rounded-2xl border border-border"
                                />

                                <div className="space-y-3 text-xs sm:text-sm">
                                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-3">
                                        <div>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Primary Muscle
                                            </span>
                                            <span className="font-bold text-foreground">
                                                {previewExercise.muscle_group}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Equipment
                                            </span>
                                            <span className="font-bold text-foreground">
                                                {previewExercise.equipment}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Category
                                            </span>
                                            <span className="font-bold text-foreground">
                                                {previewExercise.category}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Difficulty
                                            </span>
                                            <span className="font-bold text-foreground capitalize">
                                                {
                                                    previewExercise.difficulty_level
                                                }
                                            </span>
                                        </div>
                                    </div>

                                    {coachingText && (
                                        <div>
                                            <span className="block text-[11px] font-semibold text-muted-foreground uppercase">
                                                Execution Instructions &amp;
                                                Form Cues
                                            </span>
                                            <div className="mt-1 space-y-2 rounded-xl border border-border bg-muted/20 p-3">
                                                <p className="text-xs leading-relaxed whitespace-pre-wrap text-foreground">
                                                    {coachingText}
                                                </p>
                                                {prescription && (
                                                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-brand-red/25 bg-brand-red/10 px-2.5 py-1 text-xs font-semibold text-brand-red">
                                                        <Sparkles className="h-3.5 w-3.5" />
                                                        <span>
                                                            Recommended:{' '}
                                                            {prescription}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {previewExercise.safety_notes && (
                                        <div>
                                            <span className="block flex items-center gap-1 text-[11px] font-semibold text-amber-500 uppercase">
                                                <AlertTriangle className="h-3.5 w-3.5" />{' '}
                                                Safety Notes &amp;
                                                Contraindications
                                            </span>
                                            <p className="mt-1 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs leading-relaxed whitespace-pre-wrap text-amber-700 dark:text-amber-200/90">
                                                {previewExercise.safety_notes}
                                            </p>
                                        </div>
                                    )}

                                    {previewExercise.video_url && (
                                        <div className="pt-2">
                                            <a
                                                href={previewExercise.video_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex items-center gap-1 text-xs font-semibold text-brand-red hover:underline"
                                            >
                                                Watch Video Demonstration{' '}
                                                <ExternalLink className="h-3.5 w-3.5" />
                                            </a>
                                        </div>
                                    )}
                                </div>

                                <div className="flex justify-end border-t border-border pt-3">
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setPreviewExercise(null)}
                                    >
                                        Close
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        </div>
                    );
                })()}

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                    <GlassCard className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="text-base font-bold text-foreground sm:text-lg">
                                Add Master Platform Exercise
                            </h3>
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-3.5">
                            <ExerciseThumbnailField
                                file={createForm.data.thumbnail}
                                existingUrl={createForm.data.thumbnail_url}
                                fallbackExercise={createForm.data}
                                onFileChange={(file) =>
                                    createForm.setData('thumbnail', file)
                                }
                                onUrlChange={(url) =>
                                    createForm.setData('thumbnail_url', url)
                                }
                                onResetToModel={() => {
                                    createForm.setData((prev) => ({
                                        ...prev,
                                        thumbnail: null,
                                        thumbnail_url: '',
                                    }));
                                }}
                            />

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                    Exercise Name *
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Barbell Bulgarian Split Squat"
                                    value={createForm.data.name}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'name',
                                            e.target.value,
                                        )
                                    }
                                    className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Primary Muscle Group *
                                    </label>
                                    <select
                                        value={createForm.data.muscle_group}
                                        onChange={(e) =>
                                            createForm.setData(
                                                'muscle_group',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                        required
                                    >
                                        {muscle_groups.map((m) => (
                                            <option key={m} value={m}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Category
                                    </label>
                                    <select
                                        value={createForm.data.category}
                                        onChange={(e) =>
                                            createForm.setData(
                                                'category',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    >
                                        {categories.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Equipment
                                    </label>
                                    <select
                                        value={createForm.data.equipment}
                                        onChange={(e) =>
                                            createForm.setData(
                                                'equipment',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    >
                                        {equipment_list.map((eq) => (
                                            <option key={eq} value={eq}>
                                                {eq}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Difficulty Level
                                    </label>
                                    <select
                                        value={createForm.data.difficulty_level}
                                        onChange={(e) =>
                                            createForm.setData(
                                                'difficulty_level',
                                                e.target.value as any,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    >
                                        <option value="beginner">
                                            Beginner
                                        </option>
                                        <option value="intermediate">
                                            Intermediate
                                        </option>
                                        <option value="advanced">
                                            Advanced
                                        </option>
                                        <option value="elite">Elite</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                    Movement Pattern
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Squat, Hip Hinge, Horizontal Push, Vertical Pull"
                                    value={createForm.data.movement_pattern}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'movement_pattern',
                                            e.target.value,
                                        )
                                    }
                                    className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                    Form Instructions &amp; Cues
                                </label>
                                <textarea
                                    value={createForm.data.instructions}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'instructions',
                                            e.target.value,
                                        )
                                    }
                                    rows={3}
                                    placeholder="Setup position, execution tempo, breathing pattern..."
                                    className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                    Safety Notes &amp; Contraindications
                                </label>
                                <textarea
                                    value={createForm.data.safety_notes}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'safety_notes',
                                            e.target.value,
                                        )
                                    }
                                    rows={2}
                                    placeholder="Spinal precautions, shoulder impingement warnings..."
                                    className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Video Demo URL
                                    </label>
                                    <input
                                        type="url"
                                        placeholder="https://..."
                                        value={createForm.data.video_url}
                                        onChange={(e) =>
                                            createForm.setData(
                                                'video_url',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Publication Status
                                    </label>
                                    <select
                                        value={createForm.data.status}
                                        onChange={(e) =>
                                            createForm.setData(
                                                'status',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    >
                                        <option value="published">
                                            Published (Live to all Gyms)
                                        </option>
                                        <option value="draft">
                                            Draft (Platform Internal)
                                        </option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 border-t border-border pt-3">
                                <SquircleButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setShowCreateModal(false)}
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton
                                    type="submit"
                                    variant="primary"
                                    size="sm"
                                    disabled={createForm.processing}
                                >
                                    Save Master Exercise
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            )}

            {/* Edit Modal */}
            {editingExercise && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                    <GlassCard className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="text-base font-bold text-foreground sm:text-lg">
                                Edit Master Exercise
                            </h3>
                            <button
                                onClick={() => setEditingExercise(null)}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-3.5">
                            <ExerciseThumbnailField
                                file={editForm.data.thumbnail}
                                existingUrl={editForm.data.thumbnail_url}
                                fallbackExercise={editForm.data}
                                onFileChange={(file) => {
                                    editForm.setData((prev) => ({
                                        ...prev,
                                        thumbnail: file,
                                        remove_thumbnail: false,
                                    }));
                                }}
                                onUrlChange={(url) => {
                                    editForm.setData((prev) => ({
                                        ...prev,
                                        thumbnail_url: url,
                                        remove_thumbnail: false,
                                    }));
                                }}
                                onResetToModel={() => {
                                    editForm.setData((prev) => ({
                                        ...prev,
                                        thumbnail: null,
                                        thumbnail_url: '',
                                        remove_thumbnail: true,
                                    }));
                                }}
                            />

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                    Exercise Name *
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.name}
                                    onChange={(e) =>
                                        editForm.setData('name', e.target.value)
                                    }
                                    className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Primary Muscle Group *
                                    </label>
                                    <select
                                        value={editForm.data.muscle_group}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'muscle_group',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                        required
                                    >
                                        {muscle_groups.map((m) => (
                                            <option key={m} value={m}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Category
                                    </label>
                                    <select
                                        value={editForm.data.category}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'category',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    >
                                        {categories.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Equipment
                                    </label>
                                    <select
                                        value={editForm.data.equipment}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'equipment',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    >
                                        {equipment_list.map((eq) => (
                                            <option key={eq} value={eq}>
                                                {eq}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Difficulty Level
                                    </label>
                                    <select
                                        value={editForm.data.difficulty_level}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'difficulty_level',
                                                e.target.value as any,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    >
                                        <option value="beginner">
                                            Beginner
                                        </option>
                                        <option value="intermediate">
                                            Intermediate
                                        </option>
                                        <option value="advanced">
                                            Advanced
                                        </option>
                                        <option value="elite">Elite</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                    Movement Pattern
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.movement_pattern}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'movement_pattern',
                                            e.target.value,
                                        )
                                    }
                                    className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                    Form Instructions &amp; Cues
                                </label>
                                <textarea
                                    value={editForm.data.instructions}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'instructions',
                                            e.target.value,
                                        )
                                    }
                                    rows={3}
                                    className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                    Safety Notes
                                </label>
                                <textarea
                                    value={editForm.data.safety_notes}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'safety_notes',
                                            e.target.value,
                                        )
                                    }
                                    rows={2}
                                    className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Video Demo URL
                                    </label>
                                    <input
                                        type="url"
                                        value={editForm.data.video_url}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'video_url',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                                        Status
                                    </label>
                                    <select
                                        value={editForm.data.status}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'status',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-border bg-muted/40 px-3.5 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                                    >
                                        <option value="published">
                                            Published
                                        </option>
                                        <option value="draft">Draft</option>
                                        <option value="archived">
                                            Archived
                                        </option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 border-t border-border pt-3">
                                <SquircleButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setEditingExercise(null)}
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton
                                    type="submit"
                                    variant="primary"
                                    size="sm"
                                    disabled={editSubmitting}
                                >
                                    Save Changes
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            )}
        </SuperAdminLayout>
    );
}
