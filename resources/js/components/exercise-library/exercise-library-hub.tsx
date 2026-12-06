import React, { useState, useMemo, useEffect, useRef } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { PageHeader } from '@/components/ui/page-header';
import {
    Dumbbell,
    Search,
    X,
    ExternalLink,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Activity,
    AlertTriangle,
    Info,
    Play,
    Sparkles,
    Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { parseExerciseInstructions } from '@/lib/exercise-visuals';
import { ExerciseVisualStage } from '@/components/exercise-library/exercise-visual-stage';

export interface ExerciseRecord {
    id: number;
    name: string;
    slug?: string;
    category?: string;
    muscle_group?: string;
    targetMuscle?: string;
    muscle?: string;
    secondary_muscles?: string[] | string | null;
    equipment?: string;
    difficulty_level?: string;
    difficulty?: string;
    movement_pattern?: string;
    instructions?: string;
    formCue?: string;
    safety_notes?: string;
    video_url?: string;
    videoUrl?: string;
    thumbnail_url?: string | null;
    status?: string;
    is_published?: boolean;
}

interface ExerciseLibraryHubProps {
    exercises?: ExerciseRecord[];
    roleTitle?: string;
    eyebrow?: string;
    title?: string;
    subtitle?: string;
}

const MUSCLE_FILTER_OPTIONS = [
    { label: 'All', value: 'all' },
    { label: 'Chest', value: 'chest' },
    { label: 'Back', value: 'back' },
    { label: 'Shoulders', value: 'shoulders' },
    { label: 'Biceps', value: 'biceps' },
    { label: 'Triceps', value: 'triceps' },
    { label: 'Forearms', value: 'forearms' },
    { label: 'Quads', value: 'quads' },
    { label: 'Hamstrings', value: 'hamstrings' },
    { label: 'Glutes', value: 'glutes' },
    { label: 'Calves', value: 'calves' },
    { label: 'Abs & Core', value: 'core' },
    { label: 'Full Body', value: 'full body' },
    { label: 'Cardio & Conditioning', value: 'cardio' },
    { label: 'Mobility & Flexibility', value: 'mobility' },
    { label: 'Pilates & Yoga', value: 'pilates-yoga' },
];

export function ExerciseLibraryHub({
    exercises = [],
    eyebrow = 'EXERCISE REPOSITORY',
    title = 'Exercise Library',
    subtitle = 'Comprehensive standardized movement catalog with kinematic cues, target muscles, and equipment specifications.',
}: ExerciseLibraryHubProps) {
    const [search, setSearch] = useState('');
    const [selectedMuscle, setSelectedMuscle] = useState('all');
    const [selectedEquipment, setSelectedEquipment] = useState('all');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedDifficulty, setSelectedDifficulty] = useState('all');
    const [cardsPerPage, setCardsPerPage] = useState<number | 'all'>(9);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [selectedExercise, setSelectedExercise] =
        useState<ExerciseRecord | null>(null);

    const gridTopRef = useRef<HTMLDivElement | null>(null);

    // Dynamic unique equipment list from loaded dataset
    const equipmentOptions = useMemo(() => {
        const set = new Set<string>();
        exercises.forEach((ex) => {
            if (ex.equipment && ex.equipment.trim()) {
                set.add(ex.equipment.trim());
            }
        });
        return Array.from(set).sort();
    }, [exercises]);

    // Dynamic unique categories
    const categoryOptions = useMemo(() => {
        const set = new Set<string>();
        exercises.forEach((ex) => {
            if (ex.category && ex.category.trim()) {
                set.add(ex.category.trim());
            }
        });
        return Array.from(set).sort();
    }, [exercises]);

    // Reset pagination to first page when filters or page size change
    useEffect(() => {
        setCurrentPage(1);
    }, [
        search,
        selectedMuscle,
        selectedEquipment,
        selectedCategory,
        selectedDifficulty,
        cardsPerPage,
    ]);

    // High-performance filter pipeline
    const filteredExercises = useMemo(() => {
        const searchLower = search.trim().toLowerCase();
        const muscleLower = selectedMuscle.toLowerCase();
        const equipmentLower = selectedEquipment.toLowerCase();
        const categoryLower = selectedCategory.toLowerCase();
        const diffLower = selectedDifficulty.toLowerCase();

        return exercises.filter((ex) => {
            // 1. Text Search matching name, movement pattern, equipment, form cues, or category
            if (searchLower) {
                const name = (ex.name || '').toLowerCase();
                const pattern = (ex.movement_pattern || '').toLowerCase();
                const eq = (ex.equipment || '').toLowerCase();
                const cues = (
                    ex.instructions ||
                    ex.formCue ||
                    ''
                ).toLowerCase();
                const cat = (ex.category || '').toLowerCase();
                if (
                    !name.includes(searchLower) &&
                    !pattern.includes(searchLower) &&
                    !eq.includes(searchLower) &&
                    !cues.includes(searchLower) &&
                    !cat.includes(searchLower)
                ) {
                    return false;
                }
            }

            // 2. Muscle Anatomy / Discipline Filter
            if (muscleLower !== 'all') {
                const muscleName = (
                    ex.muscle_group ||
                    ex.muscle ||
                    ex.targetMuscle ||
                    ''
                ).toLowerCase();
                const catName = (ex.category || '').toLowerCase();
                if (muscleLower === 'pilates-yoga') {
                    if (
                        !catName.includes('pilates') &&
                        !catName.includes('yoga')
                    ) {
                        return false;
                    }
                } else if (muscleLower === 'core') {
                    if (
                        !muscleName.includes('core') &&
                        !muscleName.includes('ab') &&
                        !muscleName.includes('waist')
                    ) {
                        return false;
                    }
                } else if (muscleLower === 'mobility') {
                    if (
                        !muscleName.includes('mobility') &&
                        !muscleName.includes('flexibility') &&
                        !catName.includes('yoga')
                    ) {
                        return false;
                    }
                } else if (muscleLower === 'cardio') {
                    if (
                        !muscleName.includes('cardio') &&
                        !catName.includes('cardio')
                    ) {
                        return false;
                    }
                } else {
                    if (!muscleName.includes(muscleLower)) {
                        return false;
                    }
                }
            }

            // 3. Equipment Filter
            if (equipmentLower !== 'all') {
                const eq = (ex.equipment || '').toLowerCase();
                if (eq !== equipmentLower) {
                    return false;
                }
            }

            // 4. Category Filter
            if (categoryLower !== 'all') {
                const cat = (ex.category || '').toLowerCase();
                if (cat !== categoryLower) {
                    return false;
                }
            }

            // 5. Difficulty Filter
            if (diffLower !== 'all') {
                const diff = (
                    ex.difficulty_level ||
                    ex.difficulty ||
                    ''
                ).toLowerCase();
                if (!diff.includes(diffLower)) {
                    return false;
                }
            }

            return true;
        });
    }, [
        exercises,
        search,
        selectedMuscle,
        selectedEquipment,
        selectedCategory,
        selectedDifficulty,
    ]);

    // Total pages calculation
    const totalPages = useMemo(() => {
        if (cardsPerPage === 'all') return 1;
        return Math.max(1, Math.ceil(filteredExercises.length / cardsPerPage));
    }, [filteredExercises.length, cardsPerPage]);

    // Keep currentPage within valid bounds
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    // Paginated slice of movements
    const paginatedExercises = useMemo(() => {
        if (cardsPerPage === 'all') return filteredExercises;
        const startIndex = (currentPage - 1) * cardsPerPage;
        return filteredExercises.slice(startIndex, startIndex + cardsPerPage);
    }, [filteredExercises, currentPage, cardsPerPage]);

    const handlePageChange = (newPage: number) => {
        const page = Math.max(1, Math.min(newPage, totalPages));
        setCurrentPage(page);
        if (gridTopRef.current) {
            gridTopRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        }
    };

    const handleClearFilters = () => {
        setSearch('');
        setSelectedMuscle('all');
        setSelectedEquipment('all');
        setSelectedCategory('all');
        setSelectedDifficulty('all');
    };

    const isAnyFilterActive =
        search !== '' ||
        selectedMuscle !== 'all' ||
        selectedEquipment !== 'all' ||
        selectedCategory !== 'all' ||
        selectedDifficulty !== 'all';

    // Smart pagination buttons window
    const pageNumbers = useMemo(() => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const pages: (number | string)[] = [];
        pages.push(1);
        if (currentPage > 3) {
            pages.push('dots-1');
        }
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        for (let i = start; i <= end; i++) {
            pages.push(i);
        }
        if (currentPage < totalPages - 2) {
            pages.push('dots-2');
        }
        pages.push(totalPages);
        return pages;
    }, [currentPage, totalPages]);

    const getDifficultyBadge = (level?: string) => {
        const normalized = (level || 'intermediate').toLowerCase();
        if (normalized.includes('beg')) {
            return (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-400 uppercase">
                    Beginner
                </span>
            );
        }
        if (normalized.includes('adv')) {
            return (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-400 uppercase">
                    Advanced
                </span>
            );
        }
        if (normalized.includes('elit')) {
            return (
                <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] text-rose-400 uppercase">
                    Elite
                </span>
            );
        }
        return (
            <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 font-mono text-[10px] text-blue-400 uppercase">
                Intermediate
            </span>
        );
    };

    return (
        <div className="animate-in space-y-6 duration-300 fade-in">
            {/* 1. Universal PageHeader */}
            <PageHeader
                title={title}
                subtitle={subtitle}
                eyebrow={eyebrow}
                icon={Dumbbell}
                badge={
                    <span className="rounded-[6px] border border-brand-red/30 bg-brand-red/10 px-2.5 py-1 font-mono text-xs font-bold text-brand-red">
                        {exercises.length} TOTAL MOVEMENTS
                    </span>
                }
            />

            {/* 2. Primary Muscle Anatomy Quick Filter Pills */}
            <GlassCard className="p-4">
                <div className="mb-2.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        <Dumbbell className="h-3.5 w-3.5 text-brand-red" />
                        Target Anatomy:
                    </span>
                    {selectedMuscle !== 'all' && (
                        <button
                            type="button"
                            onClick={() => setSelectedMuscle('all')}
                            className="flex cursor-pointer items-center gap-1 text-xs text-brand-red hover:underline"
                        >
                            Reset Muscle <X className="h-3 w-3" />
                        </button>
                    )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {MUSCLE_FILTER_OPTIONS.map((opt) => {
                        const isSelected = selectedMuscle === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setSelectedMuscle(opt.value)}
                                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                                    isSelected
                                        ? 'bg-brand-red font-semibold text-white shadow-xs'
                                        : 'border border-border/50 bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            </GlassCard>

            {/* 3. Search, Multi-Criteria Filtering, and Viewing Cards Options */}
            <GlassCard className="p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="relative sm:col-span-2">
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search exercise, movement pattern, equipment..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-xl border border-border bg-muted/40 py-2 pr-4 pl-9 text-xs text-foreground transition-colors placeholder:text-muted-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                        />
                    </div>

                    <select
                        value={selectedEquipment}
                        onChange={(e) => setSelectedEquipment(e.target.value)}
                        className="cursor-pointer rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                    >
                        <option value="all">All Equipment Types</option>
                        {equipmentOptions.slice(0, 30).map((eq) => (
                            <option key={eq} value={eq}>
                                {eq}
                            </option>
                        ))}
                    </select>

                    <select
                        value={selectedDifficulty}
                        onChange={(e) => setSelectedDifficulty(e.target.value)}
                        className="cursor-pointer rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                    >
                        <option value="all">All Difficulties</option>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                        <option value="elite">Elite</option>
                    </select>

                    <div className="flex items-center gap-2">
                        <select
                            value={selectedCategory}
                            onChange={(e) =>
                                setSelectedCategory(e.target.value)
                            }
                            className="flex-1 cursor-pointer rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-foreground focus:border-brand-red focus:outline-none sm:text-sm"
                        >
                            <option value="all">All Categories</option>
                            {categoryOptions.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>

                        {isAnyFilterActive && (
                            <button
                                type="button"
                                onClick={handleClearFilters}
                                title="Clear all filters"
                                className="cursor-pointer rounded-xl border border-border p-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Filter Results Tracker & Viewing Cards Options Bar */}
                <div className="mt-3 flex flex-col justify-between gap-3 border-t border-border/50 pt-3 text-xs text-muted-foreground md:flex-row md:items-center">
                    <div className="flex flex-wrap items-center gap-2">
                        <span>
                            Showing{' '}
                            <strong className="text-foreground">
                                {filteredExercises.length === 0
                                    ? 0
                                    : cardsPerPage === 'all'
                                      ? `1–${filteredExercises.length}`
                                      : `${(currentPage - 1) * cardsPerPage + 1}–${Math.min(currentPage * cardsPerPage, filteredExercises.length)}`}
                            </strong>{' '}
                            of{' '}
                            <strong className="text-foreground">
                                {filteredExercises.length}
                            </strong>{' '}
                            movements{' '}
                            {filteredExercises.length !== exercises.length && (
                                <span className="text-muted-foreground/80">
                                    (from {exercises.length} total)
                                </span>
                            )}
                        </span>
                        {cardsPerPage !== 'all' && totalPages > 1 && (
                            <span className="rounded border border-border/60 bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
                                Page {currentPage} of {totalPages}
                            </span>
                        )}
                    </div>

                    {/* Viewing Cards Options Controls */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-semibold text-muted-foreground">
                            Viewing Cards:
                        </span>
                        <div className="inline-flex rounded-lg border border-border/60 bg-muted/30 p-0.5">
                            {[9, 18, 27, 36].map((count) => (
                                <button
                                    key={count}
                                    type="button"
                                    onClick={() => setCardsPerPage(count)}
                                    className={cn(
                                        'cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-all',
                                        cardsPerPage === count
                                            ? 'bg-brand-red text-white shadow-xs'
                                            : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                                    )}
                                    title={`Show ${count} cards per page`}
                                >
                                    {count}
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={() => setCardsPerPage('all')}
                                className={cn(
                                    'cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-all',
                                    cardsPerPage === 'all'
                                        ? 'bg-brand-red text-white shadow-xs'
                                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                                )}
                                title="Show all cards at once"
                            >
                                All
                            </button>
                        </div>
                        {isAnyFilterActive && (
                            <button
                                type="button"
                                onClick={handleClearFilters}
                                className="ml-1 cursor-pointer text-xs font-semibold text-brand-red hover:underline"
                            >
                                Reset filters
                            </button>
                        )}
                    </div>
                </div>
            </GlassCard>

            {/* Scroll Anchor for smooth pagination navigation */}
            <div ref={gridTopRef} className="scroll-mt-6" />

            {/* 4. Master Exercise Catalog Grid: 3 cards per row on desktop so full names display cleanly */}
            {paginatedExercises.length === 0 ? (
                <GlassCard className="rounded-2xl border border-dashed border-border bg-muted/10 p-8 py-16 text-center text-muted-foreground">
                    <Dumbbell className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
                    <div className="text-sm font-semibold text-foreground">
                        No exercises found
                    </div>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                        No movement matches your active search term or filter
                        selection.
                    </p>
                    <div className="mt-4">
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            onClick={handleClearFilters}
                        >
                            Clear Filters & View All
                        </SquircleButton>
                    </div>
                </GlassCard>
            ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {paginatedExercises.map((ex) => {
                        const muscle =
                            ex.muscle_group ||
                            ex.muscle ||
                            ex.targetMuscle ||
                            'General';
                        const equipment = ex.equipment || 'Bodyweight & Mat';
                        const rawInstructions =
                            ex.instructions || ex.formCue || '';
                        const { coachingText, prescription } =
                            parseExerciseInstructions(rawInstructions);
                        const videoUrl = ex.video_url || ex.videoUrl;

                        return (
                            <GlassCard
                                key={ex.id}
                                className="group flex flex-col justify-between overflow-hidden shadow-xs transition-all hover:border-brand-red/40"
                            >
                                <div>
                                    {/* Start/End Demonstration Photos or Anatomical Muscle Map */}
                                    <ExerciseVisualStage
                                        exercise={ex}
                                        variant="card"
                                        onClick={() => setSelectedExercise(ex)}
                                        className="border-b border-border/60"
                                        topLeftBadge={
                                            ex.category ? (
                                                <span className="rounded-full border border-white/15 bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                                                    {ex.category}
                                                </span>
                                            ) : null
                                        }
                                        topRightBadge={getDifficultyBadge(
                                            ex.difficulty_level ||
                                                ex.difficulty,
                                        )}
                                    />

                                    <div className="space-y-3 p-5">
                                        {/* Full-width Exercise Name so long names are always cleanly visible */}
                                        <div>
                                            <h4
                                                onClick={() =>
                                                    setSelectedExercise(ex)
                                                }
                                                className="cursor-pointer text-base leading-snug font-extrabold break-words text-foreground transition-colors group-hover:text-brand-red"
                                            >
                                                {ex.name}
                                            </h4>
                                            {ex.movement_pattern && (
                                                <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                                                    <Activity className="h-3 w-3 shrink-0 text-brand-red" />
                                                    <span>
                                                        {ex.movement_pattern}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                                            <span className="inline-flex items-center gap-1 rounded-md border border-brand-red/20 bg-brand-red/10 px-2 py-0.5 font-semibold text-brand-red">
                                                <Target className="h-3 w-3" />{' '}
                                                {muscle}
                                            </span>
                                            <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                                                {equipment}
                                            </span>
                                        </div>

                                        {coachingText && (
                                            <div className="space-y-2 rounded-xl border border-border/40 bg-muted/20 p-3">
                                                <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                                                    {coachingText}
                                                </p>
                                                {prescription && (
                                                    <div className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/80 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                                                        <Sparkles className="h-2.5 w-2.5 text-brand-red" />
                                                        <span>
                                                            {prescription}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-border bg-muted/10 px-5 py-3.5 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedExercise(ex)}
                                        className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                                    >
                                        <Info className="h-3.5 w-3.5 text-brand-red" />{' '}
                                        Details &amp; Form Cues
                                    </button>

                                    {videoUrl ? (
                                        <a
                                            href={videoUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex items-center gap-1 text-[11px] font-semibold text-brand-red hover:underline"
                                        >
                                            <Play className="h-3 w-3 fill-current" />{' '}
                                            Demo
                                        </a>
                                    ) : (
                                        <span className="text-[11px] text-muted-foreground/60">
                                            Model Verified
                                        </span>
                                    )}
                                </div>
                            </GlassCard>
                        );
                    })}
                </div>
            )}

            {/* 5. Pagination Controls & "Show More Pages" Navigation */}
            {cardsPerPage !== 'all' && totalPages > 1 && (
                <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-border bg-muted/20 p-4 sm:p-5 md:flex-row">
                    <div className="text-center text-xs text-muted-foreground md:text-left">
                        Showing Page{' '}
                        <strong className="text-foreground">
                            {currentPage}
                        </strong>{' '}
                        of{' '}
                        <strong className="text-foreground">
                            {totalPages}
                        </strong>{' '}
                        (
                        <span className="font-semibold text-foreground">
                            {filteredExercises.length}
                        </span>{' '}
                        total movements)
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {/* First Page */}
                        <button
                            type="button"
                            disabled={currentPage === 1}
                            onClick={() => handlePageChange(1)}
                            className="flex h-8.5 cursor-pointer items-center gap-1 rounded-lg border border-border/50 bg-muted/40 px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                            title="First page"
                        >
                            <ChevronsLeft className="h-3.5 w-3.5" />
                        </button>

                        {/* Prev Page */}
                        <button
                            type="button"
                            disabled={currentPage === 1}
                            onClick={() => handlePageChange(currentPage - 1)}
                            className="flex h-8.5 cursor-pointer items-center gap-1 rounded-lg border border-border/50 bg-muted/40 px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                            title="Previous page"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" /> Prev
                        </button>

                        {/* Page Numbers */}
                        {pageNumbers.map((p, idx) =>
                            typeof p === 'number' ? (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => handlePageChange(p)}
                                    className={cn(
                                        'h-8.5 min-w-[34px] cursor-pointer rounded-lg px-2.5 text-xs font-bold transition-all',
                                        currentPage === p
                                            ? 'bg-brand-red text-white shadow-xs'
                                            : 'border border-border/50 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground',
                                    )}
                                >
                                    {p}
                                </button>
                            ) : (
                                <span
                                    key={`ellipsis-${idx}`}
                                    className="px-1.5 text-xs text-muted-foreground"
                                >
                                    •••
                                </span>
                            ),
                        )}

                        {/* Next Page */}
                        <button
                            type="button"
                            disabled={currentPage === totalPages}
                            onClick={() => handlePageChange(currentPage + 1)}
                            className="flex h-8.5 cursor-pointer items-center gap-1 rounded-lg border border-border/50 bg-muted/40 px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                            title="Next page"
                        >
                            Next <ChevronRight className="h-3.5 w-3.5" />
                        </button>

                        {/* Last Page */}
                        <button
                            type="button"
                            disabled={currentPage === totalPages}
                            onClick={() => handlePageChange(totalPages)}
                            className="flex h-8.5 cursor-pointer items-center gap-1 rounded-lg border border-border/50 bg-muted/40 px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                            title="Last page"
                        >
                            <ChevronsRight className="h-3.5 w-3.5" />
                        </button>
                    </div>

                    {/* Quick Next Page Action Button */}
                    {currentPage < totalPages && (
                        <SquircleButton
                            type="button"
                            variant="primary"
                            size="sm"
                            icon={ChevronRight}
                            onClick={() => handlePageChange(currentPage + 1)}
                            className="font-semibold"
                        >
                            Show Next Page (
                            {Math.min(
                                typeof cardsPerPage === 'number'
                                    ? cardsPerPage
                                    : 9,
                                filteredExercises.length -
                                    currentPage *
                                        (typeof cardsPerPage === 'number'
                                            ? cardsPerPage
                                            : 9),
                            )}{' '}
                            more)
                        </SquircleButton>
                    )}
                </div>
            )}

            {/* 6. Detailed Exercise Modal */}
            {selectedExercise &&
                (() => {
                    const { coachingText, prescription } =
                        parseExerciseInstructions(
                            selectedExercise.instructions ||
                                selectedExercise.formCue,
                        );
                    const secondaryList = Array.isArray(
                        selectedExercise.secondary_muscles,
                    )
                        ? selectedExercise.secondary_muscles
                        : [];

                    return (
                        <div className="fixed inset-0 z-50 flex animate-in items-center justify-center bg-black/75 p-4 backdrop-blur-sm duration-200 fade-in">
                            <GlassCard className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto border-brand-red/30 p-6 shadow-2xl">
                                <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                                    <div>
                                        <h3 className="text-base leading-snug font-extrabold text-foreground sm:text-lg">
                                            {selectedExercise.name}
                                        </h3>
                                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                                            {selectedExercise.category ||
                                                'Strength'}{' '}
                                            &middot;{' '}
                                            {selectedExercise.movement_pattern ||
                                                'Standard Movement'}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedExercise(null)
                                        }
                                        className="shrink-0 cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                {/* Start & End Demonstration Photos or Anatomical Muscle Map */}
                                <ExerciseVisualStage
                                    exercise={selectedExercise}
                                    variant="modal"
                                    className="rounded-2xl border border-border"
                                />

                                <div className="space-y-3 text-xs sm:text-sm">
                                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                                        <div>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Primary Muscle
                                            </span>
                                            <span className="font-bold text-foreground">
                                                {selectedExercise.muscle_group ||
                                                    selectedExercise.muscle ||
                                                    selectedExercise.targetMuscle ||
                                                    'General'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Equipment
                                            </span>
                                            <span className="font-bold text-foreground">
                                                {selectedExercise.equipment ||
                                                    'Bodyweight & Mat'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Category
                                            </span>
                                            <span className="font-bold text-foreground">
                                                {selectedExercise.category ||
                                                    'General'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[11px] text-muted-foreground">
                                                Difficulty
                                            </span>
                                            <span className="font-bold text-foreground capitalize">
                                                {selectedExercise.difficulty_level ||
                                                    selectedExercise.difficulty ||
                                                    'Intermediate'}
                                            </span>
                                        </div>
                                    </div>

                                    {secondaryList.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="mr-1 text-[11px] font-semibold text-muted-foreground uppercase">
                                                Secondary Muscles:
                                            </span>
                                            {secondaryList.map((m) => (
                                                <span
                                                    key={m}
                                                    className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground"
                                                >
                                                    {m}
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    {coachingText && (
                                        <div>
                                            <span className="block text-[11px] font-semibold text-muted-foreground uppercase">
                                                Execution &amp; Coaching Guide
                                            </span>
                                            <div className="mt-1.5 space-y-2.5 rounded-xl border border-border bg-muted/20 p-3.5">
                                                <p className="text-xs leading-relaxed whitespace-pre-wrap text-foreground sm:text-sm">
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

                                    {selectedExercise.safety_notes && (
                                        <div>
                                            <span className="block flex items-center gap-1 text-[11px] font-semibold text-amber-500 uppercase">
                                                <AlertTriangle className="h-3.5 w-3.5" />{' '}
                                                Safety Notes &amp; Form
                                                Guardrails
                                            </span>
                                            <p className="mt-1 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs leading-relaxed whitespace-pre-wrap text-amber-700 dark:text-amber-200/90">
                                                {selectedExercise.safety_notes}
                                            </p>
                                        </div>
                                    )}

                                    {(selectedExercise.video_url ||
                                        selectedExercise.videoUrl) && (
                                        <div className="pt-2">
                                            <a
                                                href={
                                                    selectedExercise.video_url ||
                                                    selectedExercise.videoUrl
                                                }
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-2 rounded-xl bg-brand-red px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-red-hover"
                                            >
                                                <Play className="h-3.5 w-3.5 fill-current" />{' '}
                                                Watch Video Demonstration{' '}
                                                <ExternalLink className="ml-1 h-3 w-3" />
                                            </a>
                                        </div>
                                    )}
                                </div>

                                <div className="flex justify-end border-t border-border pt-3">
                                    <SquircleButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setSelectedExercise(null)
                                        }
                                    >
                                        Close
                                    </SquircleButton>
                                </div>
                            </GlassCard>
                        </div>
                    );
                })()}
        </div>
    );
}
