'use client';

import { useEffect } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="page-container">
      <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-xl border border-destructive/25 bg-destructive/[0.04] px-6 text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" />
        </div>
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          This page ran into an unexpected problem. You can try again; if it keeps happening, check
          that the backend API is healthy.
        </p>
        <Button className="mt-5" onClick={reset}>
          <RotateCcw className="size-4" />
          Try again
        </Button>
      </div>
    </div>
  );
}
