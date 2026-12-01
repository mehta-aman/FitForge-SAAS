import React, { useState } from 'react';
import { useForm, router, Link } from '@inertiajs/react';
import { SuperAdminLayout } from '@/layouts/super-admin/super-admin-layout';
import { SuperAdminPageHeader } from '@/components/super-admin/page-header';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { StatusBadge } from '@/components/ui/status-badge';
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
    ChevronRight,
    Shield,
    CheckCircle2,
    Archive,
    FileText,
    Layers,
    Activity,
    Info,
    AlertTriangle,
} from 'lucide-react';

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
    const [editingExercise, setEditingExercise] = useState<ExerciseItem | null>(null);
    const [previewExercise, setPreviewExercise] = useState<ExerciseItem | null>(null);

    const createForm = useForm({
        name: '',
        category: 'Compound',
        muscle_group: 'Chest',
        secondary_muscles: [] as string[],
        equipment: 'Barbell',
        difficulty_level: 'intermediate',
        movement_pattern: 'Horizontal Push',
        instructions: '',
        safety_notes: '',
        video_url: '',
        thumbnail_url: '',
        status: 'published',
    });

    const editForm = useForm({
        name: '',
        category: 'Compound',
        muscle_group: 'Chest',
        secondary_muscles: [] as string[],
        equipment: 'Barbell',
        difficulty_level: 'intermediate',
        movement_pattern: 'Horizontal Push',
        instructions: '',
        safety_notes: '',
        video_url: '',
        thumbnail_url: '',
        status: 'published',
    });

    const handleFilter = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        router.get('/super-admin/exercises', {
            search: search || undefined,
            muscle: muscle || undefined,
            category: category || undefined,
            equipment: equipment || undefined,
            difficulty: difficulty || undefined,
            status: status || undefined,
        }, { preserveState: true });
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
            category: ex.category || 'Compound',
            muscle_group: ex.muscle_group || 'Chest',
            secondary_muscles: ex.secondary_muscles || [],
            equipment: ex.equipment || 'Barbell',
            difficulty_level: ex.difficulty_level || 'intermediate',
            movement_pattern: ex.movement_pattern || 'Horizontal Push',
            instructions: ex.instructions || '',
            safety_notes: ex.safety_notes || '',
            video_url: ex.video_url || '',
            thumbnail_url: ex.thumbnail_url || '',
            status: ex.status || 'published',
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingExercise) return;
        editForm.put(`/super-admin/exercises/${editingExercise.id}`, {
            onSuccess: () => setEditingExercise(null),
        });
    };

    const handleDelete = (id: number) => {
        if (confirm('Deactivate or archive this master exercise from global catalog? If it is already used in gym workout plans, it will be safely soft-archived.')) {
            router.delete(`/super-admin/exercises/${id}`);
        }
    };

    const getDifficultyBadge = (level: string) => {
        switch (level) {
            case 'beginner':
                return <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Beginner</span>;
            case 'intermediate':
                return <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">Intermediate</span>;
            case 'advanced':
                return <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">Advanced</span>;
            case 'elite':
                return <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">Elite</span>;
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
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <GlassCard glow="none" className="p-4 border-l-4 border-l-brand-red">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                            <span>Total Library</span>
                            <Layers className="h-4 w-4 text-brand-red" />
                        </div>
                        <div className="text-2xl font-bold font-mono text-foreground mt-1.5">{stats.total_exercises.toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Global master movements</div>
                    </GlassCard>

                    <GlassCard glow="none" className="p-4 border-l-4 border-l-emerald-500">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                            <span>Published</span>
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        </div>
                        <div className="text-2xl font-bold font-mono text-emerald-400 mt-1.5">{stats.published_count.toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Live across all gym tenants</div>
                    </GlassCard>

                    <GlassCard glow="none" className="p-4 border-l-4 border-l-amber-500">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                            <span>Draft Review</span>
                            <Activity className="h-4 w-4 text-amber-400" />
                        </div>
                        <div className="text-2xl font-bold font-mono text-amber-400 mt-1.5">{stats.draft_count.toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Unpublished internal drafts</div>
                    </GlassCard>

                    <GlassCard glow="none" className="p-4 border-l-4 border-l-neutral-600">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                            <span>Archived</span>
                            <Archive className="h-4 w-4 text-neutral-400" />
                        </div>
                        <div className="text-2xl font-bold font-mono text-neutral-400 mt-1.5">{stats.archived_count.toLocaleString()}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">Preserved for legacy splits</div>
                    </GlassCard>
                </div>

                {/* 2. Taxonomy Muscle Quick Pills */}
                <GlassCard className="p-4">
                    <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                            <Dumbbell className="h-3.5 w-3.5 text-brand-red" />
                            Filter by Primary Anatomy:
                        </span>
                        {muscle && (
                            <button
                                onClick={() => {
                                    setMuscle('');
                                    router.get('/super-admin/exercises', {
                                        search: search || undefined,
                                        category: category || undefined,
                                        equipment: equipment || undefined,
                                        difficulty: difficulty || undefined,
                                        status: status || undefined,
                                    }, { preserveState: true });
                                }}
                                className="text-xs text-brand-red hover:underline flex items-center gap-1"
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
                                router.get('/super-admin/exercises', {
                                    search: search || undefined,
                                    category: category || undefined,
                                    equipment: equipment || undefined,
                                    difficulty: difficulty || undefined,
                                    status: status || undefined,
                                }, { preserveState: true });
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                                !muscle
                                    ? 'bg-brand-red text-white shadow-xs font-semibold'
                                    : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/70 border border-border/50'
                            }`}
                        >
                            All ({stats.total_exercises})
                        </button>
                        {muscle_groups.map((mg) => {
                            const isSelected = muscle.toLowerCase() === mg.toLowerCase();
                            return (
                                <button
                                    key={mg}
                                    type="button"
                                    onClick={() => {
                                        setMuscle(mg);
                                        router.get('/super-admin/exercises', {
                                            search: search || undefined,
                                            muscle: mg,
                                            category: category || undefined,
                                            equipment: equipment || undefined,
                                            difficulty: difficulty || undefined,
                                            status: status || undefined,
                                        }, { preserveState: true });
                                    }}
                                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                                        isSelected
                                            ? 'bg-brand-red text-white shadow-xs font-semibold'
                                            : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/70 border border-border/50'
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
                    <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                        <div className="sm:col-span-2 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search movement, pattern, equipment..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-muted/40 border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-red"
                            />
                        </div>

                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                        >
                            <option value="">All Categories</option>
                            {categories.map((c) => (
                                <option key={c} value={c}>{c}</option>
                            ))}
                        </select>

                        <select
                            value={equipment}
                            onChange={(e) => setEquipment(e.target.value)}
                            className="bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                        >
                            <option value="">All Equipment</option>
                            {equipment_list.map((eq) => (
                                <option key={eq} value={eq}>{eq}</option>
                            ))}
                        </select>

                        <select
                            value={difficulty}
                            onChange={(e) => setDifficulty(e.target.value)}
                            className="bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                        >
                            <option value="">All Difficulties</option>
                            <option value="beginner">Beginner</option>
                            <option value="intermediate">Intermediate</option>
                            <option value="advanced">Advanced</option>
                            <option value="elite">Elite</option>
                        </select>

                        <div className="flex items-center gap-2">
                            <SquircleButton type="submit" variant="primary" size="sm" icon={Filter} className="flex-1">
                                Apply
                            </SquircleButton>
                            {(search || muscle || category || equipment || difficulty || status) && (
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {exercises.data.length === 0 ? (
                        <div className="col-span-full py-16 text-center text-muted-foreground text-sm border border-dashed border-border rounded-2xl p-8 bg-muted/10">
                            <Dumbbell className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                            <div className="font-semibold text-foreground">No exercises found</div>
                            <div className="text-xs text-muted-foreground mt-1">Try adjusting your taxonomy filters or search criteria.</div>
                        </div>
                    ) : (
                        exercises.data.map((ex) => (
                            <GlassCard key={ex.id} className="p-5 flex flex-col justify-between hover:border-brand-red/40 transition-all group">
                                <div className="space-y-2.5">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <h4 className="font-extrabold text-sm sm:text-base text-foreground group-hover:text-brand-red transition-colors leading-snug break-words">
                                                {ex.name}
                                            </h4>
                                            <span className="text-[10px] font-mono text-muted-foreground block truncate mt-0.5">
                                                {ex.slug || `ex-${ex.id}`}
                                            </span>
                                        </div>
                                        <div className="flex-shrink-0">
                                            {getDifficultyBadge(ex.difficulty_level)}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                                        <span className="px-2 py-0.5 rounded-md bg-brand-red/10 text-brand-red font-medium border border-brand-red/20">
                                            🎯 {ex.muscle_group}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium border border-border">
                                            ⚙️ {ex.equipment}
                                        </span>
                                        {ex.category && (
                                            <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-mono">
                                                {ex.category}
                                            </span>
                                        )}
                                    </div>

                                    {ex.movement_pattern && (
                                        <div className="text-[11px] text-muted-foreground font-mono flex items-center gap-1">
                                            <Activity className="h-3 w-3 text-brand-red" />
                                            <span>Pattern: {ex.movement_pattern}</span>
                                        </div>
                                    )}

                                    {ex.instructions && (
                                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed bg-muted/20 p-2 rounded-lg border border-border/40">
                                            {ex.instructions}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center justify-between pt-3 mt-3 border-t border-border text-xs">
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setPreviewExercise(ex)}
                                            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 font-medium"
                                        >
                                            <Info className="h-3.5 w-3.5" /> Details
                                        </button>
                                        {ex.video_url && (
                                            <a
                                                href={ex.video_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-brand-red hover:underline flex items-center gap-1 text-[11px] font-medium"
                                            >
                                                Video <ExternalLink className="h-3 w-3" />
                                            </a>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => handleOpenEdit(ex)}
                                            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-lg transition-colors"
                                            title="Edit Movement"
                                        >
                                            <Edit3 className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(ex.id)}
                                            className="p-1.5 text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                                            title="Archive Exercise"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </GlassCard>
                        ))
                    )}
                </div>

                {/* 5. Pagination */}
                {exercises.last_page > 1 && (
                    <GlassCard className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-muted-foreground">
                        <div>
                            Showing page <span className="font-bold text-foreground">{exercises.current_page}</span> of <span className="font-bold text-foreground">{exercises.last_page}</span> ({exercises.total.toLocaleString()} total movements)
                        </div>

                        <div className="flex gap-2">
                            {exercises.current_page > 1 && (
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    icon={ChevronLeft}
                                    onClick={() => router.get('/super-admin/exercises', {
                                        search: search || undefined,
                                        muscle: muscle || undefined,
                                        category: category || undefined,
                                        equipment: equipment || undefined,
                                        difficulty: difficulty || undefined,
                                        status: status || undefined,
                                        page: exercises.current_page - 1,
                                    }, { preserveState: true })}
                                >
                                    Previous
                                </SquircleButton>
                            )}
                            {exercises.current_page < exercises.last_page && (
                                <SquircleButton
                                    variant="outline"
                                    size="sm"
                                    onClick={() => router.get('/super-admin/exercises', {
                                        search: search || undefined,
                                        muscle: muscle || undefined,
                                        category: category || undefined,
                                        equipment: equipment || undefined,
                                        difficulty: difficulty || undefined,
                                        status: status || undefined,
                                        page: exercises.current_page + 1,
                                    }, { preserveState: true })}
                                >
                                    Next
                                </SquircleButton>
                            )}
                        </div>
                    </GlassCard>
                )}
            </div>

            {/* Preview Modal */}
            {previewExercise && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                    <GlassCard className="max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                                <h3 className="font-bold text-foreground text-base sm:text-lg">{previewExercise.name}</h3>
                                <p className="text-xs font-mono text-muted-foreground">Slug: {previewExercise.slug || `ex-${previewExercise.id}`}</p>
                            </div>
                            <button onClick={() => setPreviewExercise(null)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-3 text-xs sm:text-sm">
                            <div className="grid grid-cols-2 gap-3 p-3 bg-muted/30 rounded-xl border border-border">
                                <div>
                                    <span className="text-[11px] text-muted-foreground block">Primary Muscle</span>
                                    <span className="font-bold text-foreground">{previewExercise.muscle_group}</span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-muted-foreground block">Equipment</span>
                                    <span className="font-bold text-foreground">{previewExercise.equipment}</span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-muted-foreground block">Category</span>
                                    <span className="font-bold text-foreground">{previewExercise.category}</span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-muted-foreground block">Difficulty</span>
                                    <span className="font-bold capitalize text-foreground">{previewExercise.difficulty_level}</span>
                                </div>
                            </div>

                            {previewExercise.movement_pattern && (
                                <div>
                                    <span className="text-[11px] text-muted-foreground block font-semibold uppercase">Movement Pattern</span>
                                    <p className="text-xs text-foreground mt-0.5">{previewExercise.movement_pattern}</p>
                                </div>
                            )}

                            {previewExercise.instructions && (
                                <div>
                                    <span className="text-[11px] text-muted-foreground block font-semibold uppercase">Execution Instructions & Form Cues</span>
                                    <p className="text-xs text-foreground leading-relaxed mt-1 p-3 bg-muted/20 rounded-xl border border-border whitespace-pre-wrap">
                                        {previewExercise.instructions}
                                    </p>
                                </div>
                            )}

                            {previewExercise.safety_notes && (
                                <div>
                                    <span className="text-[11px] text-amber-400 block font-semibold uppercase flex items-center gap-1">
                                        <AlertTriangle className="h-3.5 w-3.5" /> Safety Notes & Contraindications
                                    </span>
                                    <p className="text-xs text-amber-200/90 leading-relaxed mt-1 p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 whitespace-pre-wrap">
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
                                        className="text-xs text-brand-red hover:underline flex items-center gap-1 font-semibold"
                                    >
                                        Watch Video Demonstration <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end pt-3 border-t border-border">
                            <SquircleButton variant="outline" size="sm" onClick={() => setPreviewExercise(null)}>
                                Close
                            </SquircleButton>
                        </div>
                    </GlassCard>
                </div>
            )}

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                    <GlassCard className="max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="font-bold text-foreground text-base sm:text-lg">Add Master Platform Exercise</h3>
                            <button onClick={() => setShowCreateModal(false)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-3.5">
                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Exercise Name *</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Barbell Bulgarian Split Squat"
                                    value={createForm.data.name}
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Primary Muscle Group *</label>
                                    <select
                                        value={createForm.data.muscle_group}
                                        onChange={(e) => createForm.setData('muscle_group', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                        required
                                    >
                                        {muscle_groups.map((m) => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Category</label>
                                    <select
                                        value={createForm.data.category}
                                        onChange={(e) => createForm.setData('category', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    >
                                        {categories.map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Equipment</label>
                                    <select
                                        value={createForm.data.equipment}
                                        onChange={(e) => createForm.setData('equipment', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    >
                                        {equipment_list.map((eq) => (
                                            <option key={eq} value={eq}>{eq}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Difficulty Level</label>
                                    <select
                                        value={createForm.data.difficulty_level}
                                        onChange={(e) => createForm.setData('difficulty_level', e.target.value as any)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    >
                                        <option value="beginner">Beginner</option>
                                        <option value="intermediate">Intermediate</option>
                                        <option value="advanced">Advanced</option>
                                        <option value="elite">Elite</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Movement Pattern</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Squat, Hip Hinge, Horizontal Push, Vertical Pull"
                                    value={createForm.data.movement_pattern}
                                    onChange={(e) => createForm.setData('movement_pattern', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Form Instructions & Cues</label>
                                <textarea
                                    value={createForm.data.instructions}
                                    onChange={(e) => createForm.setData('instructions', e.target.value)}
                                    rows={3}
                                    placeholder="Setup position, execution tempo, breathing pattern..."
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Safety Notes & Contraindications</label>
                                <textarea
                                    value={createForm.data.safety_notes}
                                    onChange={(e) => createForm.setData('safety_notes', e.target.value)}
                                    rows={2}
                                    placeholder="Spinal precautions, shoulder impingement warnings..."
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Video Demo URL</label>
                                    <input
                                        type="url"
                                        placeholder="https://..."
                                        value={createForm.data.video_url}
                                        onChange={(e) => createForm.setData('video_url', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Publication Status</label>
                                    <select
                                        value={createForm.data.status}
                                        onChange={(e) => createForm.setData('status', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    >
                                        <option value="published">Published (Live to all Gyms)</option>
                                        <option value="draft">Draft (Platform Internal)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
                                <SquircleButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setShowCreateModal(false)}
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton type="submit" variant="primary" size="sm" disabled={createForm.processing}>
                                    Save Master Exercise
                                </SquircleButton>
                            </div>
                        </form>
                    </GlassCard>
                </div>
            )}

            {/* Edit Modal */}
            {editingExercise && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                    <GlassCard className="max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="font-bold text-foreground text-base sm:text-lg">Edit Master Exercise</h3>
                            <button onClick={() => setEditingExercise(null)} className="text-muted-foreground hover:text-foreground">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-3.5">
                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Exercise Name *</label>
                                <input
                                    type="text"
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Primary Muscle Group *</label>
                                    <select
                                        value={editForm.data.muscle_group}
                                        onChange={(e) => editForm.setData('muscle_group', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                        required
                                    >
                                        {muscle_groups.map((m) => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Category</label>
                                    <select
                                        value={editForm.data.category}
                                        onChange={(e) => editForm.setData('category', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    >
                                        {categories.map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Equipment</label>
                                    <select
                                        value={editForm.data.equipment}
                                        onChange={(e) => editForm.setData('equipment', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    >
                                        {equipment_list.map((eq) => (
                                            <option key={eq} value={eq}>{eq}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Difficulty Level</label>
                                    <select
                                        value={editForm.data.difficulty_level}
                                        onChange={(e) => editForm.setData('difficulty_level', e.target.value as any)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    >
                                        <option value="beginner">Beginner</option>
                                        <option value="intermediate">Intermediate</option>
                                        <option value="advanced">Advanced</option>
                                        <option value="elite">Elite</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Movement Pattern</label>
                                <input
                                    type="text"
                                    value={editForm.data.movement_pattern}
                                    onChange={(e) => editForm.setData('movement_pattern', e.target.value)}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Form Instructions & Cues</label>
                                <textarea
                                    value={editForm.data.instructions}
                                    onChange={(e) => editForm.setData('instructions', e.target.value)}
                                    rows={3}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground mb-1">Safety Notes</label>
                                <textarea
                                    value={editForm.data.safety_notes}
                                    onChange={(e) => editForm.setData('safety_notes', e.target.value)}
                                    rows={2}
                                    className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Video Demo URL</label>
                                    <input
                                        type="url"
                                        value={editForm.data.video_url}
                                        onChange={(e) => editForm.setData('video_url', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-muted-foreground mb-1">Status</label>
                                    <select
                                        value={editForm.data.status}
                                        onChange={(e) => editForm.setData('status', e.target.value)}
                                        className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red"
                                    >
                                        <option value="published">Published</option>
                                        <option value="draft">Draft</option>
                                        <option value="archived">Archived</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
                                <SquircleButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setEditingExercise(null)}
                                >
                                    Cancel
                                </SquircleButton>
                                <SquircleButton type="submit" variant="primary" size="sm" disabled={editForm.processing}>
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
