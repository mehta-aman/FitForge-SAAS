import React, { useState, useMemo, useEffect, useRef } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { SquircleButton } from '@/components/ui/squircle-button';
import { PageHeader } from '@/components/ui/page-header';
import {
    Dumbbell,
    Search,
    Filter,
    X,
    ExternalLink,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Activity,
    Layers,
    AlertTriangle,
    Info,
    Sparkles,
    CheckCircle2,
    Play,
} from 'lucide-react';
import { cn } from '@/lib/utils';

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
    thumbnail_url?: string;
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
    { label: 'Legs', value: 'legs' },
    { label: 'Shoulders', value: 'shoulders' },
    { label: 'Biceps', value: 'biceps' },
    { label: 'Triceps', value: 'triceps' },
    { label: 'Abs & Core', value: 'core' },
    { label: 'Functional & Mobility', value: 'functional' },
    { label: 'Cardio', value: 'cardio' },
];

export function ExerciseLibraryHub({
    exercises = [],
    roleTitle,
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
    const [selectedExercise, setSelectedExercise] = useState<ExerciseRecord | null>(null);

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
    }, [search, selectedMuscle, selectedEquipment, selectedCategory, selectedDifficulty, cardsPerPage]);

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
                const cues = (ex.instructions || ex.formCue || '').toLowerCase();
                const cat = (ex.category || '').toLowerCase();
                if (!name.includes(searchLower) && !pattern.includes(searchLower) && !eq.includes(searchLower) && !cues.includes(searchLower) && !cat.includes(searchLower)) {
                    return false;
                }
            }

            // 2. Muscle Anatomy Filter
            if (muscleLower !== 'all') {
                const muscleName = (ex.muscle_group || ex.muscle || ex.targetMuscle || '').toLowerCase();
                if (muscleLower === 'legs') {
                    if (!muscleName.includes('leg') && !muscleName.includes('quad') && !muscleName.includes('hamstring') && !muscleName.includes('glute') && !muscleName.includes('calv')) {
                        return false;
                    }
                } else if (muscleLower === 'core') {
                    if (!muscleName.includes('core') && !muscleName.includes('ab') && !muscleName.includes('waist')) {
                        return false;
                    }
                } else if (muscleLower === 'functional') {
                    if (!muscleName.includes('functional') && !muscleName.includes('mobility') && !muscleName.includes('full')) {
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
                const diff = (ex.difficulty_level || ex.difficulty || '').toLowerCase();
                if (!diff.includes(diffLower)) {
                    return false;
                }
            }

            return true;
        });
    }, [exercises, search, selectedMuscle, selectedEquipment, selectedCategory, selectedDifficulty]);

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
            gridTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const handleClearFilters = () => {
        setSearch('');
        setSelectedMuscle('all');
        setSelectedEquipment('all');
        setSelectedCategory('all');
        setSelectedDifficulty('all');
    };

    const isAnyFilterActive = search !== '' || selectedMuscle !== 'all' || selectedEquipment !== 'all' || selectedCategory !== 'all' || selectedDifficulty !== 'all';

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
            return <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Beginner</span>;
        }
        if (normalized.includes('adv')) {
            return <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">Advanced</span>;
        }
        if (normalized.includes('elit')) {
            return <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">Elite</span>;
        }
        return <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">Intermediate</span>;
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* 1. Universal PageHeader */}
            <PageHeader
                title={title}
                subtitle={subtitle}
                eyebrow={eyebrow}
                icon={Dumbbell}
                badge={
                    <span className="px-2.5 py-1 rounded-[6px] text-xs font-mono font-bold bg-brand-red/10 text-brand-red border border-brand-red/30">
                        {exercises.length} TOTAL MOVEMENTS
                    </span>
                }
            />

            {/* 2. Primary Muscle Anatomy Quick Filter Pills */}
            <GlassCard className="p-4">
                <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <Dumbbell className="h-3.5 w-3.5 text-brand-red" />
                        Target Anatomy:
                    </span>
                    {selectedMuscle !== 'all' && (
                        <button
                            type="button"
                            onClick={() => setSelectedMuscle('all')}
                            className="text-xs text-brand-red hover:underline flex items-center gap-1 cursor-pointer"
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
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                                    isSelected
                                        ? 'bg-brand-red text-white shadow-xs font-semibold'
                                        : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/70 border border-border/50'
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="sm:col-span-2 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search exercise, movement pattern, equipment..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-muted/40 border border-border rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-red transition-colors"
                        />
                    </div>

                    <select
                        value={selectedEquipment}
                        onChange={(e) => setSelectedEquipment(e.target.value)}
                        className="bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red cursor-pointer"
                    >
                        <option value="all">All Equipment Types</option>
                        {equipmentOptions.slice(0, 30).map((eq) => (
                            <option key={eq} value={eq}>{eq}</option>
                        ))}
                    </select>

                    <select
                        value={selectedDifficulty}
                        onChange={(e) => setSelectedDifficulty(e.target.value)}
                        className="bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red cursor-pointer"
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
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="flex-1 bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:border-brand-red cursor-pointer"
                        >
                            <option value="all">All Categories</option>
                            {categoryOptions.map((c) => (
                                <option key={c} value={c}>{c}</option>
                            ))}
                        </select>

                        {isAnyFilterActive && (
                            <button
                                type="button"
                                onClick={handleClearFilters}
                                title="Clear all filters"
                                className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Filter Results Tracker & Viewing Cards Options Bar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mt-3 pt-3 border-t border-border/50 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span>
                            Showing{' '}
                            <strong className="text-foreground">
                                {filteredExercises.length === 0
                                    ? 0
                                    : cardsPerPage === 'all'
                                    ? `1–${filteredExercises.length}`
                                    : `${(currentPage - 1) * cardsPerPage + 1}–${Math.min(currentPage * cardsPerPage, filteredExercises.length)}`}
                            </strong>{' '}
                            of <strong className="text-foreground">{filteredExercises.length}</strong> movements{' '}
                            {filteredExercises.length !== exercises.length && (
                                <span className="text-muted-foreground/80">(from {exercises.length} total)</span>
                            )}
                        </span>
                        {cardsPerPage !== 'all' && totalPages > 1 && (
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-muted text-foreground border border-border/60">
                                Page {currentPage} of {totalPages}
                            </span>
                        )}
                    </div>

                    {/* Viewing Cards Options Controls */}
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-xs font-semibold text-muted-foreground">Viewing Cards:</span>
                        <div className="inline-flex rounded-lg border border-border/60 bg-muted/30 p-0.5">
                            {[9, 18, 27, 36].map((count) => (
                                <button
                                    key={count}
                                    type="button"
                                    onClick={() => setCardsPerPage(count)}
                                    className={cn(
                                        "px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer",
                                        cardsPerPage === count
                                            ? "bg-brand-red text-white shadow-xs"
                                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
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
                                    "px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer",
                                    cardsPerPage === 'all'
                                        ? "bg-brand-red text-white shadow-xs"
                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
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
                                className="text-brand-red hover:underline text-xs font-semibold ml-1 cursor-pointer"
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
                <GlassCard className="py-16 text-center text-muted-foreground border border-dashed border-border rounded-2xl p-8 bg-muted/10">
                    <Dumbbell className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                    <div className="font-semibold text-foreground text-sm">No exercises found</div>
                    <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                        No movement matches your active search term or filter selection.
                    </p>
                    <div className="mt-4">
                        <SquircleButton variant="outline" size="sm" onClick={handleClearFilters}>
                            Clear Filters & View All
                        </SquircleButton>
                    </div>
                </GlassCard>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {paginatedExercises.map((ex) => {
                        const muscle = ex.muscle_group || ex.muscle || ex.targetMuscle || 'General';
                        const equipment = ex.equipment || 'Gym Equipment';
                        const instructions = ex.instructions || ex.formCue || '';
                        const videoUrl = ex.video_url || ex.videoUrl;

                        return (
                            <GlassCard
                                key={ex.id}
                                className="p-5 flex flex-col justify-between hover:border-brand-red/40 transition-all group shadow-xs"
                            >
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            {/* Full exercise name display without line clamping */}
                                            <h4 className="font-extrabold text-sm sm:text-base text-foreground group-hover:text-brand-red transition-colors leading-snug break-words">
                                                {ex.name}
                                            </h4>
                                            <span className="text-[10px] font-mono text-muted-foreground block truncate mt-0.5">
                                                {ex.slug || `ex-${ex.id}`}
                                            </span>
                                        </div>
                                        <div className="flex-shrink-0">
                                            {getDifficultyBadge(ex.difficulty_level || ex.difficulty)}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                                        <span className="px-2 py-0.5 rounded-md bg-brand-red/10 text-brand-red font-semibold border border-brand-red/20">
                                            🎯 {muscle}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium border border-border">
                                            ⚙️ {equipment}
                                        </span>
                                        {ex.category && (
                                            <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-mono">
                                                {ex.category}
                                            </span>
                                        )}
                                    </div>

                                    {ex.movement_pattern && (
                                        <div className="text-[11px] text-muted-foreground font-mono flex items-center gap-1.5">
                                            <Activity className="h-3.5 w-3.5 text-brand-red" />
                                            <span>Pattern: {ex.movement_pattern}</span>
                                        </div>
                                    )}

                                    {instructions && (
                                        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed bg-muted/20 p-2.5 rounded-lg border border-border/40">
                                            {instructions}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center justify-between pt-3 mt-4 border-t border-border text-xs">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedExercise(ex)}
                                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 font-semibold cursor-pointer transition-colors"
                                    >
                                        <Info className="h-3.5 w-3.5 text-brand-red" /> Details &amp; Cues
                                    </button>

                                    {videoUrl ? (
                                        <a
                                            href={videoUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-brand-red hover:underline flex items-center gap-1 text-[11px] font-semibold"
                                        >
                                            <Play className="h-3 w-3 fill-current" /> Demo
                                        </a>
                                    ) : (
                                        <span className="text-[11px] text-muted-foreground/60">Standard Form</span>
                                    )}
                                </div>
                            </GlassCard>
                        );
                    })}
                </div>
            )}

            {/* 5. Pagination Controls & "Show More Pages" Navigation */}
            {cardsPerPage !== 'all' && totalPages > 1 && (
                <div className="p-4 sm:p-5 bg-muted/20 border border-border rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 mt-6">
                    <div className="text-xs text-muted-foreground text-center md:text-left">
                        Showing Page <strong className="text-foreground">{currentPage}</strong> of{' '}
                        <strong className="text-foreground">{totalPages}</strong> (
                        <span className="font-semibold text-foreground">{filteredExercises.length}</span> total movements)
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-center">
                        {/* First Page */}
                        <button
                            type="button"
                            disabled={currentPage === 1}
                            onClick={() => handlePageChange(1)}
                            className="h-8.5 px-2.5 rounded-lg text-xs font-semibold bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors border border-border/50 cursor-pointer flex items-center gap-1"
                            title="First page"
                        >
                            <ChevronsLeft className="h-3.5 w-3.5" />
                        </button>

                        {/* Prev Page */}
                        <button
                            type="button"
                            disabled={currentPage === 1}
                            onClick={() => handlePageChange(currentPage - 1)}
                            className="h-8.5 px-3 rounded-lg text-xs font-semibold bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors border border-border/50 cursor-pointer flex items-center gap-1"
                            title="Previous page"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" /> Prev
                        </button>

                        {/* Page Numbers */}
                        {pageNumbers.map((p, idx) => (
                            typeof p === 'number' ? (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => handlePageChange(p)}
                                    className={cn(
                                        "min-w-[34px] h-8.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                                        currentPage === p
                                            ? "bg-brand-red text-white shadow-xs"
                                            : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/50"
                                    )}
                                >
                                    {p}
                                </button>
                            ) : (
                                <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-muted-foreground">
                                    •••
                                </span>
                            )
                        ))}

                        {/* Next Page */}
                        <button
                            type="button"
                            disabled={currentPage === totalPages}
                            onClick={() => handlePageChange(currentPage + 1)}
                            className="h-8.5 px-3 rounded-lg text-xs font-semibold bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors border border-border/50 cursor-pointer flex items-center gap-1"
                            title="Next page"
                        >
                            Next <ChevronRight className="h-3.5 w-3.5" />
                        </button>

                        {/* Last Page */}
                        <button
                            type="button"
                            disabled={currentPage === totalPages}
                            onClick={() => handlePageChange(totalPages)}
                            className="h-8.5 px-2.5 rounded-lg text-xs font-semibold bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:pointer-events-none transition-colors border border-border/50 cursor-pointer flex items-center gap-1"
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
                            Show Next Page ({Math.min(typeof cardsPerPage === 'number' ? cardsPerPage : 9, filteredExercises.length - currentPage * (typeof cardsPerPage === 'number' ? cardsPerPage : 9))} more)
                        </SquircleButton>
                    )}
                </div>
            )}

            {/* 6. Detailed Exercise Modal */}
            {selectedExercise && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
                    <GlassCard className="max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl border-brand-red/30">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                                <h3 className="font-extrabold text-foreground text-base sm:text-lg">{selectedExercise.name}</h3>
                                <p className="text-xs font-mono text-muted-foreground">
                                    Slug: {selectedExercise.slug || `ex-${selectedExercise.id}`}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedExercise(null)}
                                className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/60 transition-colors cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-3 text-xs sm:text-sm">
                            <div className="grid grid-cols-2 gap-3 p-3 bg-muted/30 rounded-xl border border-border">
                                <div>
                                    <span className="text-[11px] text-muted-foreground block">Primary Muscle</span>
                                    <span className="font-bold text-foreground">
                                        {selectedExercise.muscle_group || selectedExercise.muscle || selectedExercise.targetMuscle || 'General'}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-muted-foreground block">Equipment</span>
                                    <span className="font-bold text-foreground">{selectedExercise.equipment || 'Gym Equipment'}</span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-muted-foreground block">Category</span>
                                    <span className="font-bold text-foreground">{selectedExercise.category || 'General'}</span>
                                </div>
                                <div>
                                    <span className="text-[11px] text-muted-foreground block">Difficulty</span>
                                    <span className="font-bold capitalize text-foreground">
                                        {selectedExercise.difficulty_level || selectedExercise.difficulty || 'Intermediate'}
                                    </span>
                                </div>
                            </div>

                            {selectedExercise.movement_pattern && (
                                <div>
                                    <span className="text-[11px] text-muted-foreground block font-semibold uppercase">Movement Pattern</span>
                                    <p className="text-xs text-foreground mt-0.5">{selectedExercise.movement_pattern}</p>
                                </div>
                            )}

                            {(selectedExercise.instructions || selectedExercise.formCue) && (
                                <div>
                                    <span className="text-[11px] text-muted-foreground block font-semibold uppercase">Execution Instructions &amp; Kinematic Cues</span>
                                    <p className="text-xs text-foreground leading-relaxed mt-1 p-3 bg-muted/20 rounded-xl border border-border whitespace-pre-wrap">
                                        {selectedExercise.instructions || selectedExercise.formCue}
                                    </p>
                                </div>
                            )}

                            {selectedExercise.safety_notes && (
                                <div>
                                    <span className="text-[11px] text-amber-400 block font-semibold uppercase flex items-center gap-1">
                                        <AlertTriangle className="h-3.5 w-3.5" /> Safety Notes &amp; Contraindications
                                    </span>
                                    <p className="text-xs text-amber-200/90 leading-relaxed mt-1 p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 whitespace-pre-wrap">
                                        {selectedExercise.safety_notes}
                                    </p>
                                </div>
                            )}

                            {(selectedExercise.video_url || selectedExercise.videoUrl) && (
                                <div className="pt-2">
                                    <a
                                        href={selectedExercise.video_url || selectedExercise.videoUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-semibold shadow-xs transition-colors"
                                    >
                                        <Play className="h-3.5 w-3.5 fill-current" /> Watch Video Demonstration <ExternalLink className="h-3 w-3 ml-1" />
                                    </a>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end pt-3 border-t border-border">
                            <SquircleButton variant="outline" size="sm" onClick={() => setSelectedExercise(null)}>
                                Close
                            </SquircleButton>
                        </div>
                    </GlassCard>
                </div>
            )}
        </div>
    );
}
