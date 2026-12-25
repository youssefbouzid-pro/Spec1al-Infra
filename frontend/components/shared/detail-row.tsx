import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface DetailRowProps {
  label: string;
  children: ReactNode;
  className?: string;
}

export function DetailRow({ label, children, className }: DetailRowProps) {
  return (
    <div className={cn('flex flex-col gap-0.5 py-2.5', className)}>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="break-words text-sm text-foreground">{children}</dd>
    </div>
  );
}
