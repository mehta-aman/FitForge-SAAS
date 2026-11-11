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
        <div className={cn('overflow-hidden rounded-[18px] border border-border/80 bg-card/60 backdrop-blur-md', className)}>
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-foreground">
                    <thead className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                        <tr>
                            {headers.map((header, index) => (
                                <th key={index} scope="col" className="px-5 py-3.5 whitespace-nowrap">
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                        {isLoading ? (
                            <tr>
                                <td colSpan={headers.length} className="py-12 text-center text-muted-foreground">
                                    <div className="flex items-center justify-center gap-2">
                                        <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
                                        <span>Loading records...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : isEmpty ? (
                            <tr>
                                <td colSpan={headers.length} className="py-10 text-center text-muted-foreground text-xs">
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
                <div className="flex items-center justify-between border-t border-border/60 px-5 py-3 text-xs text-muted-foreground bg-muted/20">
                    <div>
                        Page {pagination.currentPage} of {pagination.totalPages}
                    </div>
                    <div className="flex items-center gap-1.5">
                        <SquircleButton
                            variant="ghost"
                            size="sm"
                            disabled={pagination.currentPage <= 1}
                            onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
                            icon={ChevronLeft}
                        >
                            Previous
                        </SquircleButton>
                        <SquircleButton
                            variant="ghost"
                            size="sm"
                            disabled={pagination.currentPage >= pagination.totalPages}
                            onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
                            icon={ChevronRight}
                        >
                            Next
                        </SquircleButton>
                    </div>
                </div>
            )}
        </div>
    );
}
