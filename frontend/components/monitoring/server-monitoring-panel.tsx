'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  CheckCircle2,
  Cpu,
  MemoryStick,
  RefreshCw,
  ServerOff,
  WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { TrendAreaChart, type ChartSeries } from '@/components/charts/trend-area-chart';
import { ErrorState } from '@/components/shared/error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { monitoringApi } from '@/services/monitoring.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDateTime, formatPercent, formatRelativeTime } from '@/lib/format';
import { getErrorMessage, isNotFoundError } from '@/lib/errors';
import { cn } from '@/lib/utils';
import type { HistoryPoint, Metric } from '@/types/api';

const RANGES = [
  { label: '1h', hours: 1 },
  { label: '6h', hours: 6 },
  { label: '24h', hours: 24 },
  { label: '7d', hours: 168 },
] as const;

const CPU_SERIES: ChartSeries[] = [{ key: 'value', label: 'CPU usage', color: 'hsl(var(--chart-1))' }];
const RAM_SERIES: ChartSeries[] = [{ key: 'value', label: 'Memory usage', color: 'hsl(var(--chart-2))' }];
const AVAILABILITY_SERIES: ChartSeries[] = [
  { key: 'value', label: 'Availability', color: 'hsl(var(--chart-3))' },
];

function toChartData(points: HistoryPoint[] | undefined, availability = false) {
  return (points ?? []).map((point) => ({
    timestamp: point.timestamp,
    value: availability ? (point.value ? 1 : 0) : Number(point.value),
  }));
}

function MetricValueCard({
  label,
  value,
  icon: Icon,
  iconClassName,
  progress,
  progressClassName,
  hint,
}: {
  label: string;
  value: string;
  icon: typeof Cpu;
  iconClassName: string;
  progress?: number;
  progressClassName?: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <span className={cn('flex size-8 items-center justify-center rounded-lg', iconClassName)}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {typeof progress === 'number' ? (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div
            className={cn('h-full rounded-full transition-all', progressClassName ?? 'bg-primary')}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      ) : null}
      <p className="mt-2 truncate text-xs text-muted-foreground" title={hint}>
        {hint}
      </p>
    </div>
  );
}

export function ServerMonitoringPanel({
  serverId,
  canCollect,
}: {
  serverId: number;
  canCollect: boolean;
}) {
  const queryClient = useQueryClient();
  const [rangeHours, setRangeHours] = useState<number>(24);
  const since = useMemo(() => new Date(Date.now() - rangeHours * 3_600_000).toISOString(), [rangeHours]);
  const historyQueryBase = { from: since, limit: 500 };

  const latestQuery = useQuery({
    queryKey: queryKeys.monitoring.latest(serverId),
    queryFn: ({ signal }) => monitoringApi.latest(serverId, signal),
    refetchInterval: 30_000,
    retry: (failureCount, error) => !isNotFoundError(error) && failureCount < 1,
  });

  const cpuQuery = useQuery({
    queryKey: queryKeys.monitoring.history(serverId, 'cpu', historyQueryBase),
    queryFn: ({ signal }) => monitoringApi.history(serverId, 'cpu', historyQueryBase, signal),
  });

  const ramQuery = useQuery({
    queryKey: queryKeys.monitoring.history(serverId, 'ram', historyQueryBase),
    queryFn: ({ signal }) => monitoringApi.history(serverId, 'ram', historyQueryBase, signal),
  });

  const availabilityQuery = useQuery({
    queryKey: queryKeys.monitoring.history(serverId, 'availability', historyQueryBase),
    queryFn: ({ signal }) => monitoringApi.history(serverId, 'availability', historyQueryBase, signal),
  });

  const collectMutation = useMutation({
    mutationFn: () => monitoringApi.collectNow(serverId),
    onSuccess: async (result) => {
      toast.success(
        result.alertsCreated > 0
          ? `Metric collected · ${result.alertsCreated} new alert${result.alertsCreated === 1 ? '' : 's'} triggered`
          : 'Metric collected successfully',
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.monitoring.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alerts.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.servers.all }),
      ]);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to collect metrics')),
  });

  const latest: Metric | undefined = latestQuery.data;
  const noLatest = latestQuery.isError && isNotFoundError(latestQuery.error);
  const historyFetching = cpuQuery.isFetching || ramQuery.isFetching || availabilityQuery.isFetching;

  const refreshAll = () => {
    void latestQuery.refetch();
    void cpuQuery.refetch();
    void ramQuery.refetch();
    void availabilityQuery.refetch();
  };

  const historyError = cpuQuery.error ?? ramQuery.error ?? availabilityQuery.error;

  return (
    <div className="space-y-4">
      <section className="surface-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Latest telemetry</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Most recent sample reported for this server. Refreshes automatically every 30 seconds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border bg-muted/30 p-0.5" role="group" aria-label="History time range">
              {RANGES.map((range) => (
                <button
                  key={range.hours}
                  type="button"
                  aria-pressed={rangeHours === range.hours}
                  onClick={() => setRangeHours(range.hours)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    rangeHours === range.hours
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {range.label}
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={refreshAll} disabled={historyFetching || latestQuery.isFetching}>
              <RefreshCw className={cn(historyFetching && 'animate-spin')} />
              Refresh
            </Button>
            {canCollect ? (
              <Button size="sm" onClick={() => collectMutation.mutate()} disabled={collectMutation.isPending}>
                {collectMutation.isPending ? <RefreshCw className="animate-spin" /> : <Activity />}
                Collect now
              </Button>
            ) : null}
          </div>
        </div>

        {latestQuery.isLoading ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-[118px] w-full rounded-xl" />
            ))}
          </div>
        ) : noLatest ? (
          <div className="mt-4 flex flex-col items-start gap-3 rounded-lg border border-dashed bg-muted/20 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ServerOff className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-medium">No metrics collected yet</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {canCollect
                    ? 'Trigger a collection to generate the first CPU, memory and availability sample.'
                    : 'Ask an administrator or DevOps engineer to trigger a collection for this server.'}
                </p>
              </div>
            </div>
            {canCollect ? (
              <Button size="sm" onClick={() => collectMutation.mutate()} disabled={collectMutation.isPending}>
                {collectMutation.isPending ? <RefreshCw className="animate-spin" /> : <Activity />}
                Collect now
              </Button>
            ) : null}
          </div>
        ) : latestQuery.isError ? (
          <div className="mt-4">
            <ErrorState compact error={latestQuery.error} onRetry={() => void latestQuery.refetch()} />
          </div>
        ) : latest ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricValueCard
              label="CPU usage"
              value={formatPercent(latest.cpuUsage)}
              icon={Cpu}
              iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
              progress={latest.cpuUsage}
              progressClassName="bg-violet-500"
              hint={`Sampled ${formatRelativeTime(latest.timestamp)}`}
            />
            <MetricValueCard
              label="Memory usage"
              value={formatPercent(latest.ramUsage)}
              icon={MemoryStick}
              iconClassName="bg-amber-500/10 text-amber-600 dark:text-amber-400"
              progress={latest.ramUsage}
              progressClassName="bg-amber-500"
              hint={`Sampled ${formatRelativeTime(latest.timestamp)}`}
            />
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Availability</p>
                <span
                  className={cn(
                    'flex size-8 items-center justify-center rounded-lg',
                    latest.isUp
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-destructive/10 text-destructive',
                  )}
                >
                  {latest.isUp ? (
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                  ) : (
                    <WifiOff className="size-4" aria-hidden="true" />
                  )}
                </span>
              </div>
              <div className="mt-2">
                <Badge variant={latest.isUp ? 'success' : 'destructive'}>
                  {latest.isUp ? 'Server is up' : 'Server is down'}
                </Badge>
              </div>
              <p className="mt-2 truncate text-xs text-muted-foreground" title={formatDateTime(latest.timestamp)}>
                {formatDateTime(latest.timestamp)}
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Last sample</p>
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Activity className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{formatRelativeTime(latest.timestamp)}</p>
              <p className="mt-2 truncate text-xs text-muted-foreground" title={formatDateTime(latest.timestamp)}>
                {formatDateTime(latest.timestamp)}
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {historyError ? (
        <ErrorState
          error={historyError}
          onRetry={refreshAll}
          title="Unable to load metric history"
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="surface-card p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold tracking-tight">CPU usage history</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Percentage of CPU capacity used over the selected range.
                </p>
              </div>
              {cpuQuery.isLoading ? (
                <Skeleton className="h-[260px] w-full rounded-lg" />
              ) : (
                <TrendAreaChart
                  data={toChartData(cpuQuery.data)}
                  series={CPU_SERIES}
                  height={260}
                  yDomain={[0, 100]}
                  yTicks={[0, 25, 50, 75, 100]}
                  valueFormatter={(value) => `${Math.round(value)}%`}
                  showLegend={false}
                  emptyMessage="No CPU samples in this time range."
                />
              )}
            </section>

            <section className="surface-card p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold tracking-tight">Memory usage history</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Percentage of RAM used over the selected range.
                </p>
              </div>
              {ramQuery.isLoading ? (
                <Skeleton className="h-[260px] w-full rounded-lg" />
              ) : (
                <TrendAreaChart
                  data={toChartData(ramQuery.data)}
                  series={RAM_SERIES}
                  height={260}
                  yDomain={[0, 100]}
                  yTicks={[0, 25, 50, 75, 100]}
                  valueFormatter={(value) => `${Math.round(value)}%`}
                  showLegend={false}
                  emptyMessage="No memory samples in this time range."
                />
              )}
            </section>
          </div>

          <section className="surface-card p-5">
            <div className="mb-4">
              <h2 className="text-base font-semibold tracking-tight">Availability history</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Whether the server was reachable during each collection cycle.
              </p>
            </div>
            {availabilityQuery.isLoading ? (
              <Skeleton className="h-[220px] w-full rounded-lg" />
            ) : (
              <TrendAreaChart
                data={toChartData(availabilityQuery.data, true)}
                series={AVAILABILITY_SERIES}
                height={220}
                yDomain={[0, 1]}
                yTicks={[0, 1]}
                yAxisWidth={50}
                valueFormatter={(value) => (value >= 1 ? 'Up' : 'Down')}
                showLegend={false}
                step
                emptyMessage="No availability samples in this time range."
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
