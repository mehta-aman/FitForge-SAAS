import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { SquircleButton } from '@/components/ui/squircle-button';

export interface DataTableProps {
    headers: string[];
    children?: React.ReactNode;
    isEmpty?: boolean;
    emptyMessage?: string;
    isLoading?: boolean;
    pagination?: {
        currentPage: number;
        totalPages: number;
        onPageChange: (page: number) => void;
    };
    className?: string;
}

export function DataTable({
    headers,
    children,
    isEmpty = false,
    emptyMessage = 'No records found.',
    isLoading = false,
    pagination,
    className,
}: DataTableProps) {
    return (
        <div className={cn('overflow-hidden rounded-[12px] border border-border bg-card shadow-xs', className)}>
            <div className="overflow-x-auto focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-red/30" tabIndex={0} role="region" aria-label="Data table">
                <table className="w-full text-left text-xs sm:text-sm text-foreground" aria-busy={isLoading}>
                    <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <tr>
                            {headers.map((header, index) => (
                                <th key={index} scope="col" className="px-3.5 sm:px-4 py-3 whitespace-nowrap">
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {isLoading ? (
                            <tr>
                                <td colSpan={headers.length} className="py-10 text-center text-muted-foreground">
                                    <div className="flex items-center justify-center gap-2">
                                        <Loader2 className="h-5 w-5 animate-spin text-brand-red shrink-0" aria-hidden="true" />
                                        <span className="text-xs sm:text-sm">Loading records...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : isEmpty ? (
                            <tr>
                                <td colSpan={headers.length} className="py-10 text-center text-muted-foreground text-xs sm:text-sm">
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            children
                        )}
                    </tbody>
                </table>
            </div>

            {pagination && pagination.totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground bg-muted/20">
                    <div>
                        Page <span className="font-mono font-medium text-foreground">{pagination.currentPage}</span> of <span className="font-mono font-medium text-foreground">{pagination.totalPages}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            icon={ChevronLeft}
                            disabled={pagination.currentPage <= 1}
                            onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
                            className="h-8 px-2.5 text-xs min-h-[36px]"
                            aria-label="Previous page"
                        >
                            Previous
                        </SquircleButton>
                        <SquircleButton
                            variant="outline"
                            size="sm"
                            disabled={pagination.currentPage >= pagination.totalPages}
                            onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
                            className="h-8 px-2.5 text-xs min-h-[36px]"
                            aria-label="Next page"
                        >
                            <span>Next</span>
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </SquircleButton>
                    </div>
                </div>
            )}
        </div>
    );
}
