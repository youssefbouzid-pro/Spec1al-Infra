import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PaginationMeta } from '@/types/api';
import { cn } from '@/lib/utils';

interface TablePaginationProps {
  meta: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
  className?: string;
  itemLabel?: string;
}

function getPageWindow(page: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const valid = [...pages].filter((value) => value >= 1 && value <= totalPages).sort((a, b) => a - b);
  const result: Array<number | 'ellipsis'> = [];
  valid.forEach((value, index) => {
    if (index > 0 && value - valid[index - 1] > 1) result.push('ellipsis');
    result.push(value);
  });
  return result;
}

export function TablePagination({ meta, onPageChange, className, itemLabel = 'results' }: TablePaginationProps) {
  if (!meta) return null;
  const { total, page, limit, totalPages } = meta;
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const pages = getPageWindow(page, Math.max(totalPages, 1));

  return (
    <div
      className={cn(
        'flex flex-col gap-3 border-t border-border/70 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <p className="text-muted-foreground">
        Showing <span className="font-medium text-foreground">{start}</span>–
        <span className="font-medium text-foreground">{end}</span> of{' '}
        <span className="font-medium text-foreground">{total}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <div className="hidden items-center gap-1 sm:flex">
          {pages.map((value, index) =>
            value === 'ellipsis' ? (
              <span key={`ellipsis-${index}`} className="px-1.5 text-muted-foreground" aria-hidden="true">
                …
              </span>
            ) : (
              <Button
                key={value}
                variant={value === page ? 'default' : 'ghost'}
                size="icon-sm"
                aria-label={`Page ${value}`}
                aria-current={value === page ? 'page' : undefined}
                onClick={() => onPageChange(value)}
              >
                {value}
              </Button>
            ),
          )}
        </div>
        <span className="px-2 text-xs text-muted-foreground sm:hidden">
          Page {page} of {Math.max(totalPages, 1)}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
