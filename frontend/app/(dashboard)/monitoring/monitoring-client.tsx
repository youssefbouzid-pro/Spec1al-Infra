'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowUpRight, Server as ServerIcon } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { ServerStatusBadge } from '@/components/shared/status-badges';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { ServerMonitoringPanel } from '@/components/monitoring/server-monitoring-panel';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/providers/auth-provider';
import { monitoringApi } from '@/services/monitoring.api';
import { serversApi } from '@/services/servers.api';
import { queryKeys } from '@/lib/query-keys';
import { formatPercent, formatRelativeTime } from '@/lib/format';
import { isNotFoundError } from '@/lib/errors';
import { cn } from '@/lib/utils';
import type { Server } from '@/types/api';

const SERVERS_QUERY = { limit: 100, sortBy: 'name', sortOrder: 'ASC' as const };
const FLEET_PREVIEW_SIZE = 25;

function MiniBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-12 text-right text-sm font-medium tabular-nums">{formatPercent(value)}</span>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className={cn('h-full rounded-full', className ?? 'bg-primary')}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function useLatestSample(serverId: number) {
  const latestQuery = useQuery({
    queryKey: queryKeys.monitoring.latest(serverId),
    queryFn: ({ signal }) => monitoringApi.latest(serverId, signal),
    retry: (failureCount, error) => !isNotFoundError(error) && failureCount < 1,
  });
  return {
    latestQuery,
    latest: latestQuery.data,
    noData: latestQuery.isError && isNotFoundError(latestQuery.error),
  };
}

function FleetRow({
  server,
  selected,
  onSelect,
}: {
  server: Server;
  selected: boolean;
  onSelect: (id: number) => void;
}) {
  const { latestQuery, latest, noData } = useLatestSample(server.id);

  return (
    <TableRow className={cn(selected && 'bg-primary/[0.04]')}>
      <TableCell className="pl-4">
        <button
          type="button"
          onClick={() => onSelect(server.id)}
          className="text-left font-medium text-foreground hover:text-primary hover:underline"
        >
          {server.name}
        </button>
        <p className="text-xs text-muted-foreground">{server.project?.name ?? `Project #${server.projectId}`}</p>
      </TableCell>
      <TableCell>
        <ServerStatusBadge status={server.status} />
      </TableCell>
      <TableCell>
        {latestQuery.isLoading ? (
          <Skeleton className="h-4 w-24" />
        ) : latest ? (
          <MiniBar value={latest.cpuUsage} className="bg-violet-500" />
        ) : (
          <span className="text-xs text-muted-foreground">{noData ? 'No samples' : '—'}</span>
        )}
      </TableCell>
      <TableCell>
        {latestQuery.isLoading ? (
          <Skeleton className="h-4 w-24" />
        ) : latest ? (
          <MiniBar value={latest.ramUsage} className="bg-amber-500" />
        ) : (
          <span className="text-xs text-muted-foreground">{noData ? 'No samples' : '—'}</span>
        )}
      </TableCell>
      <TableCell>
        {latestQuery.isLoading ? (
          <Skeleton className="h-5 w-16 rounded-full" />
        ) : latest ? (
          <Badge variant={latest.isUp ? 'success' : 'destructive'}>{latest.isUp ? 'Up' : 'Down'}</Badge>
        ) : (
          <Badge variant="muted">Unknown</Badge>
        )}
      </TableCell>
      <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground lg:table-cell">
        {latest ? formatRelativeTime(latest.timestamp) : '—'}
      </TableCell>
      <TableCell className="pr-4 text-right">
        <Button variant={selected ? 'default' : 'outline'} size="sm" onClick={() => onSelect(server.id)}>
          <Activity />
          {selected ? 'Viewing' : 'Inspect'}
        </Button>
      </TableCell>
    </TableRow>
  );
}

function CardMeter({ value, className }: { value: number; className?: string }) {
  return (
    <div className="mt-1 space-y-1">
      <span className="block text-sm font-medium tabular-nums">{formatPercent(value)}</span>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className={cn('h-full rounded-full', className ?? 'bg-primary')}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function FleetCard({
  server,
  selected,
  onSelect,
}: {
  server: Server;
  selected: boolean;
  onSelect: (id: number) => void;
}) {
  const { latestQuery, latest, noData } = useLatestSample(server.id);

  return (
    <li className={cn('px-4 py-4', selected && 'bg-primary/[0.04]')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onSelect(server.id)}
            className="text-left font-medium text-foreground transition-colors hover:text-primary hover:underline"
          >
            {server.name}
          </button>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {server.project?.name ?? `Project #${server.projectId}`}
          </p>
        </div>
        <ServerStatusBadge status={server.status} />
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-border/70 pt-3 text-xs">
        <div>
          <dt className="font-medium text-muted-foreground">CPU</dt>
          <dd>
            {latestQuery.isLoading ? (
              <Skeleton className="mt-1 h-8 w-full" />
            ) : latest ? (
              <CardMeter value={latest.cpuUsage} className="bg-violet-500" />
            ) : (
              <span className="mt-1 block text-sm text-muted-foreground">{noData ? 'No samples' : '—'}</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-muted-foreground">Memory</dt>
          <dd>
            {latestQuery.isLoading ? (
              <Skeleton className="mt-1 h-8 w-full" />
            ) : latest ? (
              <CardMeter value={latest.ramUsage} className="bg-amber-500" />
            ) : (
              <span className="mt-1 block text-sm text-muted-foreground">{noData ? 'No samples' : '—'}</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-muted-foreground">Availability</dt>
          <dd className="mt-1">
            {latestQuery.isLoading ? (
              <Skeleton className="h-5 w-16 rounded-full" />
            ) : latest ? (
              <Badge variant={latest.isUp ? 'success' : 'destructive'}>{latest.isUp ? 'Up' : 'Down'}</Badge>
            ) : (
              <Badge variant="muted">Unknown</Badge>
            )}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">
          {latest ? `Sampled ${formatRelativeTime(latest.timestamp)}` : 'No sample timestamps'}
        </span>
        <Button variant={selected ? 'default' : 'outline'} size="sm" onClick={() => onSelect(server.id)}>
          <Activity />
          {selected ? 'Viewing' : 'Inspect'}
        </Button>
      </div>
    </li>
  );
}

export function MonitoringClient({ initialServerId }: { initialServerId?: number }) {
  const { permissions } = useAuth();
  const [selectedId, setSelectedId] = useState<number | undefined>(initialServerId);

  const serversQuery = useQuery({
    queryKey: queryKeys.servers.list(SERVERS_QUERY),
    queryFn: ({ signal }) => serversApi.list(SERVERS_QUERY, signal),
  });

  const servers = useMemo(() => serversQuery.data?.data ?? [], [serversQuery.data]);

  useEffect(() => {
    if (servers.length === 0) return;
    if (!selectedId || !servers.some((server) => server.id === selectedId)) {
      setSelectedId(initialServerId && servers.some((server) => server.id === initialServerId)
        ? initialServerId
        : servers[0].id);
    }
  }, [servers, selectedId, initialServerId]);

  const selectedServer = servers.find((server) => server.id === selectedId);
  const fleet = servers.slice(0, FLEET_PREVIEW_SIZE);

  const handleSelect = (id: number) => {
    setSelectedId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('serverId', String(id));
    window.history.replaceState(null, '', url.toString());
    document.getElementById('server-monitoring')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Monitoring"
        description="Inspect CPU, memory and availability telemetry. Choose a server to view detailed history or trigger an on-demand collection."
      />

      {serversQuery.isLoading ? (
        <div className="surface-card space-y-4 p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-full max-w-md" />
          <Skeleton className="h-[260px] w-full rounded-lg" />
        </div>
      ) : serversQuery.isError ? (
        <ErrorState error={serversQuery.error} onRetry={() => void serversQuery.refetch()} />
      ) : servers.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={Activity}
            title="No servers to monitor"
            description="Register at least one server to start collecting CPU, memory and availability metrics."
            action={
              permissions.manageServers ? (
                <Button asChild>
                  <Link href="/servers">
                    <ServerIcon />
                    Go to servers
                  </Link>
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <div id="server-monitoring" className="scroll-mt-24 space-y-4">
            <section className="surface-card p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="w-full max-w-md space-y-1.5">
                  <label htmlFor="monitoring-server" className="text-sm font-medium">
                    Select server
                  </label>
                  <Select
                    value={selectedId ? String(selectedId) : undefined}
                    onValueChange={(value) => handleSelect(Number(value))}
                  >
                    <SelectTrigger id="monitoring-server">
                      <SelectValue placeholder="Choose a server" />
                    </SelectTrigger>
                    <SelectContent>
                      {servers.map((server) => (
                        <SelectItem key={server.id} value={String(server.id)}>
                          {server.name} · {server.provider} / {server.region}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {selectedServer ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <ServerStatusBadge status={selectedServer.status} />
                    <span className="text-sm text-muted-foreground">
                      {selectedServer.project?.name ?? `Project #${selectedServer.projectId}`}
                    </span>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/servers/${selectedServer.id}`}>
                        Server details
                        <ArrowUpRight />
                      </Link>
                    </Button>
                  </div>
                ) : null}
              </div>
            </section>

            {selectedId ? (
              <ServerMonitoringPanel key={selectedId} serverId={selectedId} canCollect={permissions.collectMetrics} />
            ) : null}
          </div>

          <section className="surface-card overflow-hidden">
            <div className="flex flex-col gap-1 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Fleet snapshot</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Latest known CPU, memory and reachability for each server.
                </p>
              </div>
              {servers.length > FLEET_PREVIEW_SIZE ? (
                <span className="text-xs text-muted-foreground">
                  Showing first {FLEET_PREVIEW_SIZE} of {servers.length} servers
                </span>
              ) : null}
            </div>
            {fleet.length === 0 ? (
              <div className="p-5">
                <TableSkeleton rows={3} columns={5} />
              </div>
            ) : (
              <>
                <ul className="divide-y xl:hidden">
                  {fleet.map((server) => (
                    <FleetCard
                      key={server.id}
                      server={server}
                      selected={server.id === selectedId}
                      onSelect={handleSelect}
                    />
                  ))}
                </ul>
                <div className="hidden xl:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Server</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>CPU</TableHead>
                        <TableHead>Memory</TableHead>
                        <TableHead>Availability</TableHead>
                        <TableHead className="hidden 2xl:table-cell">Last sample</TableHead>
                        <TableHead className="w-32 pr-4 text-right">
                          <span className="sr-only">Inspect</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fleet.map((server) => (
                        <FleetRow
                          key={server.id}
                          server={server}
                          selected={server.id === selectedId}
                          onSelect={handleSelect}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
