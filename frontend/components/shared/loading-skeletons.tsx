import { Skeleton } from '@/components/ui/skeleton';

export function TableSkeleton({ rows = 6, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="surface-card overflow-hidden" aria-hidden="true">
      <div className="flex gap-4 border-b px-4 py-3">
        {Array.from({ length: columns }).map((_, index) => (
          <Skeleton key={index} className="h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex items-center gap-4 border-b border-border/60 px-4 py-3.5 last:border-b-0">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={className ?? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4'} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="surface-card p-5">
          <Skeleton className="mb-4 h-4 w-24" />
          <Skeleton className="mb-2 h-8 w-16" />
          <Skeleton className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={className ?? 'surface-card p-5'} aria-hidden="true">
      <Skeleton className="mb-1 h-5 w-40" />
      <Skeleton className="mb-5 h-3.5 w-56" />
      <Skeleton className="h-[240px] w-full rounded-lg" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="page-container" aria-busy="true" aria-label="Loading page">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <CardsSkeleton />
      <TableSkeleton />
    </div>
  );
}
