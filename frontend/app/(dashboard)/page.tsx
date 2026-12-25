'use client';

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BellRing,
  Boxes,
  CheckCircle2,
  Cpu,
  FolderKanban,
  MemoryStick,
  RefreshCw,
  Server,
  UsersRound,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { AlertStatusBadge, SeverityBadge } from '@/components/shared/status-badges';
import { FleetHealthDonut } from '@/components/charts/fleet-health-donut';
import { TrendAreaChart, type ChartSeries } from '@/components/charts/trend-area-chart';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dashboardApi } from '@/services/dashboard.api';
import { queryKeys } from '@/lib/query-keys';
import {
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  truncate,
} from '@/lib/format';
import { cn } from '@/lib/utils';

const SERIES: ChartSeries[] = [
  { key: 'cpu', label: 'CPU usage', color: 'hsl(var(--chart-1))' },
  { key: 'ram', label: 'Memory usage', color: 'hsl(var(--chart-2))' },
];

function formatWindow(hours: number, bucketMinutes: number): string {
  const window = hours % 24 === 0 ? `${hours / 24}d` : `${hours}h`;
  const bucket =
    bucketMinutes % 60 === 0 ? `${bucketMinutes / 60}h buckets` : `${bucketMinutes}m buckets`;
  return `Last ${window} · ${bucket}`;
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  iconClassName,
  progress,
  progressClassName,
  alert,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  href: string;
  iconClassName?: string;
  progress?: number;
  progressClassName?: string;
  alert?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'surface-card group relative block p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-popover focus-visible:ring-2 focus-visible:ring-ring',
        alert && 'border-destructive/30',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
            iconClassName,
          )}
        >
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">{value}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{hint}</p>
        <ArrowRight
          className="size-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
      {typeof progress === 'number' ? (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div
            className={cn('h-full rounded-full bg-primary transition-all', progressClassName)}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      ) : null}
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="page-container" aria-busy="true" aria-label="Loading overview">
      <div className="space-y-2">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="surface-card p-5">
            <Skeleton className="mb-4 h-4 w-28" />
            <Skeleton className="mb-2 h-9 w-20" />
            <Skeleton className="h-3 w-36" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="surface-card p-5 xl:col-span-2">
          <Skeleton className="mb-2 h-5 w-44" />
          <Skeleton className="mb-5 h-3.5 w-72" />
          <Skeleton className="h-[300px] w-full rounded-lg" />
        </div>
        <div className="surface-card p-5">
          <Skeleton className="mb-2 h-5 w-36" />
          <Skeleton className="mb-5 h-3.5 w-48" />
          <Skeleton className="mx-auto h-[196px] w-[196px] rounded-full" />
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="surface-card space-y-3 p-5 xl:col-span-2">
          <Skeleton className="h-5 w-40" />
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-10 w-full" />
          ))}
        </div>
        <div className="surface-card space-y-3 p-5">
          <Skeleton className="h-5 w-36" />
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-9 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const summaryQuery = useQuery({
    queryKey: queryKeys.dashboard.summary,
    queryFn: ({ signal }) => dashboardApi.summary(signal),
    refetchInterval: 60_000,
  });

  if (summaryQuery.isLoading) return <DashboardSkeleton />;

  if (summaryQuery.isError || !summaryQuery.data) {
    return (
      <div className="page-container">
        <PageHeader
          title="Overview"
          description="Live health of your infrastructure, projects and active incidents."
        />
        <ErrorState
          error={summaryQuery.error}
          onRetry={() => void summaryQuery.refetch()}
          title="Unable to load dashboard"
        />
      </div>
    );
  }

  const summary = summaryQuery.data;
  const { totals, servers, alerts, metrics, recentIncidents, monitoringTrends } = summary;
  const trendData = monitoringTrends.points.map((point) => ({
    timestamp: point.timestamp,
    cpu: point.avgCpuUsage,
    ram: point.avgRamUsage,
    uptime: point.uptimePercent,
  }));
  const onlineShare = totals.servers > 0 ? (servers.online / totals.servers) * 100 : 0;
  const availabilityPoints = monitoringTrends.points.filter((point) => point.samples > 0);
  const averageUptime =
    availabilityPoints.length > 0
      ? availabilityPoints.reduce((sum, point) => sum + point.uptimePercent, 0) /
        availabilityPoints.length
      : null;

  return (
    <div className="page-container">
      <PageHeader
        title="Overview"
        description="Live health of your infrastructure, projects and active incidents."
        actions={
          <Button
            variant="outline"
            onClick={() => void summaryQuery.refetch()}
            disabled={summaryQuery.isFetching}
          >
            <RefreshCw className={cn(summaryQuery.isFetching && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {alerts.critical > 0 || servers.offline > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.05] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">Attention needed</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {[
                  alerts.critical > 0
                    ? `${alerts.critical} critical alert${alerts.critical === 1 ? '' : 's'} active`
                    : null,
                  servers.offline > 0
                    ? `${servers.offline} server${servers.offline === 1 ? '' : 's'} offline`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                .
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            {alerts.critical > 0 ? (
              <Button asChild size="sm" variant="destructive">
                <Link href="/alerts?status=ACTIVE&severity=CRITICAL">Review alerts</Link>
              </Button>
            ) : null}
            {servers.offline > 0 ? (
              <Button asChild size="sm" variant="outline">
                <Link href="/servers?status=OFFLINE">View offline servers</Link>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Monitored servers"
          value={formatNumber(totals.servers)}
          hint={`${servers.online} online · ${servers.offline} offline · ${servers.other} other`}
          icon={Server}
          href="/servers"
          iconClassName="bg-sky-500/10 text-sky-600 dark:text-sky-400"
        />
        <KpiCard
          label="Active alerts"
          value={formatNumber(alerts.active)}
          hint={`${alerts.critical} critical · ${alerts.active - alerts.critical} other active`}
          icon={BellRing}
          href="/alerts?status=ACTIVE"
          iconClassName={cn(
            alerts.active > 0 && 'bg-destructive/10 text-destructive',
          )}
          alert={alerts.critical > 0}
        />
        <KpiCard
          label="Average CPU usage"
          value={formatPercent(metrics.averageCpuUsage)}
          hint="Across latest server samples"
          icon={Cpu}
          href="/monitoring"
          iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
          progress={metrics.averageCpuUsage}
          progressClassName="bg-violet-500"
        />
        <KpiCard
          label="Average memory usage"
          value={formatPercent(metrics.averageRamUsage)}
          hint="Across latest server samples"
          icon={MemoryStick}
          href="/monitoring"
          iconClassName="bg-amber-500/10 text-amber-600 dark:text-amber-400"
          progress={metrics.averageRamUsage}
          progressClassName="bg-amber-500"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="surface-card p-5 sm:p-6 xl:col-span-2">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Resource utilization</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Average CPU and memory usage across monitored servers.
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <Activity className="size-3.5" aria-hidden="true" />
              {formatWindow(monitoringTrends.hours, monitoringTrends.bucketMinutes)}
            </span>
          </div>

          <TrendAreaChart
            data={trendData}
            series={SERIES}
            height={300}
            yDomain={[0, 100]}
            yTicks={[0, 25, 50, 75, 100]}
            valueFormatter={(value) => `${Math.round(value)}%`}
            emptyMessage="No metrics collected in the last 24 hours. Trigger a collection from Monitoring to populate trends."
          />

          <div className="mt-4 grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-3">
            <div className="rounded-lg bg-muted/40 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Avg CPU
              </p>
              <p className="mt-0.5 text-lg font-semibold">{formatPercent(metrics.averageCpuUsage)}</p>
            </div>
            <div className="rounded-lg bg-muted/40 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Avg memory
              </p>
              <p className="mt-0.5 text-lg font-semibold">{formatPercent(metrics.averageRamUsage)}</p>
            </div>
            <div className="rounded-lg bg-muted/40 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Avg uptime (window)
              </p>
              <p className="mt-0.5 text-lg font-semibold">
                {averageUptime === null ? '—' : formatPercent(averageUptime)}
              </p>
            </div>
          </div>
        </section>

        <section className="surface-card p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Fleet health</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">Server status distribution</p>
            </div>
            <Button asChild variant="ghost" size="sm" className="-mr-2 -mt-1 text-muted-foreground">
              <Link href="/servers">
                View servers
                <ArrowRight />
              </Link>
            </Button>
          </div>
          <FleetHealthDonut
            online={servers.online}
            offline={servers.offline}
            other={servers.other}
            height={190}
          />
          <div className="mt-5 rounded-lg border bg-muted/20 px-3.5 py-3">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                Online coverage
              </span>
              <span className="font-semibold">{formatPercent(onlineShare)}</span>
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="surface-card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b px-5 py-4">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Recent incidents</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Latest alerts generated across your servers.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/alerts">
                View all
                <ArrowRight />
              </Link>
            </Button>
          </div>

          {recentIncidents.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={BellRing}
                title="No incidents recorded yet"
                description="When a monitored metric crosses an alert rule threshold, it will appear here."
                compact
              />
            </div>
          ) : (
            <>
              <ul className="divide-y md:hidden">
                {recentIncidents.map((alert) => (
                  <li key={alert.id}>
                    <Link
                      href={`/alerts?alertId=${alert.id}`}
                      className="block px-5 py-3.5 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={alert.severity} />
                        <AlertStatusBadge status={alert.status} />
                        <span className="ml-auto text-xs text-muted-foreground">
                          {formatRelativeTime(alert.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-foreground">
                        {alert.message}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <Server className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{alert.alertRule?.server?.name ?? 'Unknown server'}</span>
                        </span>
                        <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <Table className="min-w-[560px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-5">Severity</TableHead>
                      <TableHead>Alert</TableHead>
                      <TableHead className="hidden lg:table-cell">Server</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Triggered</TableHead>
                      <TableHead className="w-12 pr-5">
                        <span className="sr-only">Open</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentIncidents.map((alert) => (
                      <TableRow key={alert.id}>
                        <TableCell className="pl-5">
                          <SeverityBadge severity={alert.severity} />
                        </TableCell>
                        <TableCell className="max-w-[360px]">
                          <Link
                            href={`/alerts?alertId=${alert.id}`}
                            className="block font-medium text-foreground hover:text-primary hover:underline"
                            title={alert.message}
                          >
                            {truncate(alert.message, 72)}
                          </Link>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <span className="text-sm text-muted-foreground">
                            {alert.alertRule?.server?.name ?? '—'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <AlertStatusBadge status={alert.status} />
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                          <span title={formatDateTime(alert.createdAt)}>
                            {formatRelativeTime(alert.createdAt)}
                          </span>
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <Button asChild variant="ghost" size="icon-sm" aria-label={`Inspect alert: ${alert.message}`}>
                            <Link href={`/alerts?alertId=${alert.id}`}>
                              <ArrowRight />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </section>

        <section className="surface-card p-5">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Infrastructure inventory</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">Managed resources by type</p>
            </div>
          </div>
          <ul className="space-y-2">
            {[
              { label: 'Projects', value: totals.projects, icon: FolderKanban, href: '/projects', className: 'bg-primary/10 text-primary' },
              { label: 'Teams', value: totals.teams, icon: UsersRound, href: '/teams', className: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
              { label: 'Applications', value: totals.applications, icon: Boxes, href: '/applications', className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
              { label: 'Servers', value: totals.servers, icon: Server, href: '/servers', className: 'bg-violet-500/10 text-violet-600 dark:text-violet-400' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 rounded-lg border border-transparent px-2.5 py-2.5 transition-colors hover:border-border hover:bg-muted/40"
                  >
                    <span className={cn('flex size-9 items-center justify-center rounded-lg', item.className)}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="flex-1 text-sm font-medium">{item.label}</span>
                    <span className="text-lg font-semibold tabular-nums">{formatNumber(item.value)}</span>
                    <ArrowRight className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
            Data refreshes automatically every minute. Use Refresh to pull the latest summary
            immediately.
          </p>
        </section>
      </div>
    </div>
  );
}
