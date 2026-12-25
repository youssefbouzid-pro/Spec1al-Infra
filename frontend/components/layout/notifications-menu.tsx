'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCircle2, ChevronRight } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SeverityBadge } from '@/components/shared/status-badges';
import { useActiveAlerts } from '@/hooks/use-active-alerts';
import { formatRelativeTime, truncate } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError, error, refetch } = useActiveAlerts(8);
  const alerts = data?.data ?? [];
  const total = data?.meta.total ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-muted-foreground hover:text-foreground"
          aria-label={total > 0 ? `Notifications, ${total} active alerts` : 'Notifications'}
        >
          <Bell className="size-[18px]" aria-hidden="true" />
          {total > 0 ? (
            <span
              className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-4 text-white ring-2 ring-background"
              aria-hidden="true"
            >
              {total > 99 ? '99+' : total}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[380px] max-w-[calc(100vw-2rem)] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">
              {total > 0 ? `${total} active alert${total === 1 ? '' : 's'} need attention` : 'Active alert feed'}
            </p>
          </div>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Polling
          </span>
        </div>

        <div className="max-h-[360px] overflow-y-auto">
          {isLoading ? (
            <div className="space-y-3 p-4" aria-label="Loading notifications">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex gap-3">
                  <Skeleton className="size-8 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="space-y-2 p-5 text-center">
              <p className="text-sm font-medium">Could not load alerts</p>
              <p className="text-xs text-muted-foreground">{getErrorMessage(error)}</p>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          ) : alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-success/10 text-success">
                <CheckCircle2 className="size-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium">You&apos;re all caught up</p>
              <p className="mt-1 text-xs text-muted-foreground">
                No active alerts right now. New incidents will show up here automatically.
              </p>
            </div>
          ) : (
            <ul className="divide-y">
              {alerts.map((alert) => {
                const serverName = alert.alertRule?.server?.name;
                return (
                  <li key={alert.id}>
                    <Link
                      href={`/alerts?alertId=${alert.id}`}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex gap-3 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none',
                      )}
                    >
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                        <Bell className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="mb-1 flex flex-wrap items-center gap-1.5">
                          <SeverityBadge severity={alert.severity} />
                          {serverName ? (
                            <span className="truncate text-[11px] text-muted-foreground">{serverName}</span>
                          ) : null}
                        </span>
                        <span className="block text-xs leading-relaxed text-foreground">
                          {truncate(alert.message, 110)}
                        </span>
                        <span className="mt-1 block text-[11px] text-muted-foreground">
                          {formatRelativeTime(alert.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t bg-muted/30 px-4 py-2">
          <Link
            href="/alerts"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View all alerts
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
