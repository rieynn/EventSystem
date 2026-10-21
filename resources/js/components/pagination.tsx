import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { PaginatedData } from '@/types/event';

type Props<T> = {
    pagination: PaginatedData<T>;
    className?: string;
    itemName?: string;
};

export function Pagination<T>({
    pagination,
    className,
    itemName = 'results',
}: Props<T>) {
    if (pagination.total === 0 || pagination.last_page <= 1) {
        return null;
    }

    return (
        <div
            className={cn(
                'flex flex-col items-center justify-between gap-4 border-t border-border px-2 py-4 text-xs text-muted-foreground sm:flex-row',
                className,
            )}
        >
            <div>
                {pagination.from !== null && pagination.to !== null ? (
                    <span>
                        Showing{' '}
                        <strong className="font-semibold text-foreground">
                            {pagination.from}
                        </strong>{' '}
                        to{' '}
                        <strong className="font-semibold text-foreground">
                            {pagination.to}
                        </strong>{' '}
                        of{' '}
                        <strong className="font-semibold text-foreground">
                            {pagination.total}
                        </strong>{' '}
                        {itemName}
                    </span>
                ) : (
                    <span>
                        Total {pagination.total} {itemName}
                    </span>
                )}
            </div>

            <div className="flex items-center gap-1">
                {/* Previous Button */}
                {pagination.prev_page_url ? (
                    <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                    >
                        <Link
                            href={pagination.prev_page_url}
                            preserveScroll
                            preserveState
                        >
                            <ChevronLeft className="mr-1 h-4 w-4" />
                            Previous
                        </Link>
                    </Button>
                ) : (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled
                        className="h-8 cursor-not-allowed px-2.5 text-xs opacity-50"
                    >
                        <ChevronLeft className="mr-1 h-4 w-4" />
                        Previous
                    </Button>
                )}

                {/* Numbered Page Links (desktop / tablet) */}
                <div className="hidden items-center gap-1 sm:flex">
                    {pagination.links
                        .filter(
                            (link) =>
                                !link.label.includes('Previous') &&
                                !link.label.includes('Next'),
                        )
                        .map((link, idx) => {
                            if (!link.url) {
                                return (
                                    <span
                                        key={idx}
                                        className="flex h-8 min-w-8 items-center justify-center px-2 text-xs text-muted-foreground"
                                    >
                                        ...
                                    </span>
                                );
                            }

                            return (
                                <Button
                                    key={idx}
                                    asChild
                                    variant={
                                        link.active ? 'default' : 'outline'
                                    }
                                    size="sm"
                                    className={cn(
                                        'h-8 min-w-8 px-2.5 text-xs',
                                        link.active &&
                                            'bg-primary font-semibold text-primary-foreground shadow-xs',
                                    )}
                                >
                                    <Link
                                        href={link.url}
                                        preserveScroll
                                        preserveState
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                </Button>
                            );
                        })}
                </div>

                {/* Next Button */}
                {pagination.next_page_url ? (
                    <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                    >
                        <Link
                            href={pagination.next_page_url}
                            preserveScroll
                            preserveState
                        >
                            Next
                            <ChevronRight className="ml-1 h-4 w-4" />
                        </Link>
                    </Button>
                ) : (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled
                        className="h-8 cursor-not-allowed px-2.5 text-xs opacity-50"
                    >
                        Next
                        <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                )}
            </div>
        </div>
    );
}
