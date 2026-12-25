'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BellRing,
  Boxes,
  Info,
  Layers,
  Pencil,
  Server as ServerIcon,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { DetailRow } from '@/components/shared/detail-row';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import {
  AlertStatusBadge,
  ApplicationStatusBadge,
  ConnectionStatusBadge,
  EnabledBadge,
  EnvironmentTypeBadge,
  MetricTypeBadge,
  ServerStatusBadge,
  SeverityBadge,
} from '@/components/shared/status-badges';
import { ServerFormDialog } from '@/components/servers/server-form-dialog';
import { ServerMonitoringPanel } from '@/components/monitoring/server-monitoring-panel';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/providers/auth-provider';
import { serversApi } from '@/services/servers.api';
import { applicationsApi } from '@/services/applications.api';
import { alertRulesApi, alertsApi } from '@/services/alerts.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDateTime, formatNumber, formatRelativeTime, truncate } from '@/lib/format';
import { getErrorMessage, isNotFoundError } from '@/lib/errors';

function DetailSkeleton() {
  return (
    <div className="page-container" aria-busy="true">
      <Skeleton className="h-8 w-32" />
      <div className="space-y-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="surface-card space-y-5 p-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-5 w-36" />
            </div>
          ))}
        </div>
      </div>
      <TableSkeleton rows={4} columns={4} />
    </div>
  );
}

export function ServerDetailClient({
  id,
  initialTab,
}: {
  id: number;
  initialTab: 'overview' | 'monitoring';
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { permissions } = useAuth();
  const validId = Number.isInteger(id) && id > 0;
  const [tab, setTab] = useState<'overview' | 'monitoring'>(initialTab);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const canManage = permissions.manageServers;

  const serverQuery = useQuery({
    queryKey: queryKeys.servers.detail(id),
    queryFn: ({ signal }) => serversApi.get(id, signal),
    enabled: validId,
  });

  const server = serverQuery.data;

  const appsQuery = useQuery({
    queryKey: queryKeys.applications.list({ serverId: id, limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) =>
      applicationsApi.list({ serverId: id, limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled: validId && Boolean(server) && tab === 'overview',
  });

  const rulesQuery = useQuery({
    queryKey: queryKeys.alertRules.list({ serverId: id, limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' }),
    queryFn: ({ signal }) =>
      alertRulesApi.list({ serverId: id, limit: 100, sortBy: 'createdAt', sortOrder: 'DESC' }, signal),
    enabled: validId && Boolean(server) && tab === 'overview',
  });

  const alertsQuery = useQuery({
    queryKey: queryKeys.alerts.list({ serverId: id, limit: 5, sortBy: 'createdAt', sortOrder: 'DESC' }),
    queryFn: ({ signal }) =>
      alertsApi.list({ serverId: id, limit: 5, sortBy: 'createdAt', sortOrder: 'DESC' }, signal),
    enabled: validId && Boolean(server) && tab === 'overview',
  });

  const deleteMutation = useMutation({
    mutationFn: () => serversApi.remove(id),
    onSuccess: async () => {
      toast.success('Server deleted');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.servers.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
      ]);
      router.push('/servers');
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete server')),
  });

  const handleTabChange = (next: string) => {
    const value = next === 'monitoring' ? 'monitoring' : 'overview';
    setTab(value);
    router.replace(`/servers/${id}${value === 'monitoring' ? '?tab=monitoring' : ''}`, { scroll: false });
  };

  if (!validId || (serverQuery.isError && isNotFoundError(serverQuery.error))) {
    return (
      <div className="page-container">
        <EmptyState
          icon={ServerIcon}
          title="Server not found"
          description="This server may have been deleted, or the link is no longer valid."
          action={
            <Button asChild variant="outline">
              <Link href="/servers">
                <ArrowLeft />
                Back to servers
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (serverQuery.isLoading) return <DetailSkeleton />;

  if (serverQuery.isError || !server) {
    return (
      <div className="page-container">
        <PageHeader title="Server" />
        <ErrorState error={serverQuery.error} onRetry={() => void serverQuery.refetch()} />
      </div>
    );
  }

  const applications = appsQuery.data?.data ?? [];
  const rules = rulesQuery.data?.data ?? [];
  const alerts = alertsQuery.data?.data ?? [];

  return (
    <div className="page-container">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground">
          <Link href="/servers">
            <ArrowLeft />
            All servers
          </Link>
        </Button>
      </div>

      <PageHeader
        title={server.name}
        description={`${server.provider} / ${server.region} · ${server.ip}`}
        actions={
          canManage ? (
            <>
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil />
                Edit server
              </Button>
              <Button
                variant="outline"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 />
                Delete
              </Button>
            </>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <ServerStatusBadge status={server.status} />
        <ConnectionStatusBadge status={server.connectionStatus} />
        {server.project ? (
          <Link
            href={`/projects/${server.project.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium transition-colors hover:bg-muted"
          >
            <Layers className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {server.project.name}
          </Link>
        ) : null}
        <span className="rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
          Last seen {formatRelativeTime(server.lastSeenAt)}
        </span>
      </div>

      <Tabs value={tab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="overview">
            <Info className="size-4" aria-hidden="true" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="monitoring">
            <Activity className="size-4" aria-hidden="true" />
            Monitoring
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-3">
            <section className="surface-card p-5 xl:col-span-2">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Server details</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Registration metadata, connectivity and hardware allocation.
                  </p>
                </div>
              </div>
              <dl className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                <DetailRow label="Server ID">{server.id}</DetailRow>
                <DetailRow label="Project">
                  {server.project ? (
                    <Link href={`/projects/${server.project.id}`} className="font-medium text-primary hover:underline">
                      {server.project.name}
                    </Link>
                  ) : (
                    `Project #${server.projectId}`
                  )}
                </DetailRow>
                <DetailRow label="Provider">{server.provider}</DetailRow>
                <DetailRow label="Region">{server.region}</DetailRow>
                <DetailRow label="Hostname">
                  <span className="break-all font-mono text-xs">{server.hostname || '—'}</span>
                </DetailRow>
                <DetailRow label="Primary IP">
                  <span className="font-mono text-xs">{server.ip}</span>
                </DetailRow>
                <DetailRow label="Public IP">
                  <span className="font-mono text-xs">{server.publicIp || '—'}</span>
                </DetailRow>
                <DetailRow label="Private IP">
                  <span className="font-mono text-xs">{server.privateIp || '—'}</span>
                </DetailRow>
                <DetailRow label="SSH port">{server.sshPort}</DetailRow>
                <DetailRow label="vCPUs">{formatNumber(server.cpu)}</DetailRow>
                <DetailRow label="Memory">{formatNumber(server.ram)} GB</DetailRow>
                <DetailRow label="Storage">{formatNumber(server.storage)} GB</DetailRow>
                <DetailRow label="Agent identifier">
                  <span className="break-all font-mono text-xs">{server.agentIdentifier || 'Not assigned'}</span>
                </DetailRow>
                <DetailRow label="Last seen">{formatDateTime(server.lastSeenAt)}</DetailRow>
                <DetailRow label="Registered">{formatDateTime(server.createdAt)}</DetailRow>
                <DetailRow label="Last updated">{formatDateTime(server.updatedAt)}</DetailRow>
              </dl>
            </section>

            <section className="surface-card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Applications</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">Hosted on this server</p>
                </div>
                <Button asChild variant="ghost" size="sm" className="-mr-2 text-muted-foreground">
                  <Link href={`/applications?serverId=${server.id}`}>
                    All
                    <ArrowRight />
                  </Link>
                </Button>
              </div>
              {appsQuery.isLoading ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((item) => (
                    <Skeleton key={item} className="h-14 w-full" />
                  ))}
                </div>
              ) : appsQuery.isError ? (
                <ErrorState compact error={appsQuery.error} onRetry={() => void appsQuery.refetch()} />
              ) : applications.length === 0 ? (
                <EmptyState
                  icon={Boxes}
                  title="No applications"
                  description="Applications hosted on this server will appear here."
                  compact
                />
              ) : (
                <ul className="space-y-2">
                  {applications.map((application) => (
                    <li
                      key={application.id}
                      className="flex items-start justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{application.name}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="font-mono">v{application.version}</span>
                          {application.environment ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{application.environment.name}</span>
                              <EnvironmentTypeBadge type={application.environment.type} />
                            </>
                          ) : (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>No environment</span>
                            </>
                          )}
                        </p>
                      </div>
                      <ApplicationStatusBadge status={application.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <section className="surface-card overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Alert rules</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Thresholds evaluated against this server.
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/alert-rules?serverId=${server.id}`}>
                    <SlidersHorizontal />
                    Manage
                  </Link>
                </Button>
              </div>
              {rulesQuery.isLoading ? (
                <div className="p-5">
                  <TableSkeleton rows={3} columns={4} />
                </div>
              ) : rulesQuery.isError ? (
                <div className="p-5">
                  <ErrorState compact error={rulesQuery.error} onRetry={() => void rulesQuery.refetch()} />
                </div>
              ) : rules.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={SlidersHorizontal}
                    title="No alert rules for this server"
                    description="Create a rule to be notified when CPU, memory or availability crosses a threshold."
                    compact
                  />
                </div>
              ) : (
                <>
                  <ul className="divide-y md:hidden">
                    {rules.map((rule) => (
                      <li key={rule.id} className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <MetricTypeBadge metricType={rule.metricType} />
                            <span className="text-sm font-medium text-foreground">
                              {rule.metricType === 'AVAILABILITY' ? 'Server is down' : `≥ ${rule.threshold}%`}
                            </span>
                            <SeverityBadge severity={rule.severity} />
                          </div>
                          <EnabledBadge rule={rule} />
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground">Rule #{rule.id}</p>
                      </li>
                    ))}
                  </ul>
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="pl-5">Metric</TableHead>
                          <TableHead>Threshold</TableHead>
                          <TableHead>Severity</TableHead>
                          <TableHead className="pr-5">State</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rules.map((rule) => (
                          <TableRow key={rule.id}>
                            <TableCell className="pl-5">
                              <MetricTypeBadge metricType={rule.metricType} />
                            </TableCell>
                            <TableCell className="whitespace-nowrap font-medium tabular-nums">
                              {rule.metricType === 'AVAILABILITY' ? 'Server is down' : `≥ ${rule.threshold}%`}
                            </TableCell>
                            <TableCell>
                              <SeverityBadge severity={rule.severity} />
                            </TableCell>
                            <TableCell className="pr-5">
                              <EnabledBadge rule={rule} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </section>

            <section className="surface-card overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Recent alerts</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">Latest incidents from this server.</p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/alerts?serverId=${server.id}`}>
                    <BellRing />
                    All alerts
                  </Link>
                </Button>
              </div>
              {alertsQuery.isLoading ? (
                <div className="p-5">
                  <TableSkeleton rows={3} columns={3} />
                </div>
              ) : alertsQuery.isError ? (
                <div className="p-5">
                  <ErrorState compact error={alertsQuery.error} onRetry={() => void alertsQuery.refetch()} />
                </div>
              ) : alerts.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={BellRing}
                    title="No alerts recorded"
                    description="Alerts triggered by this server's rules will appear here."
                    compact
                  />
                </div>
              ) : (
                <ul className="divide-y">
                  {alerts.map((alert) => (
                    <li key={alert.id} className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={alert.severity} />
                        <AlertStatusBadge status={alert.status} />
                        <span className="text-xs text-muted-foreground">
                          {formatRelativeTime(alert.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed">{truncate(alert.message, 140)}</p>
                      <Link
                        href={`/alerts?alertId=${alert.id}`}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        View incident
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </TabsContent>

        <TabsContent value="monitoring">
          {validId ? <ServerMonitoringPanel serverId={server.id} canCollect={permissions.collectMetrics} /> : null}
        </TabsContent>
      </Tabs>

      {canManage ? (
        <ServerFormDialog open={editOpen} onOpenChange={setEditOpen} server={server} />
      ) : null}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete server?"
        description={
          <>
            <strong>{server.name}</strong> will be permanently removed from the inventory. Servers
            that still host applications or alert rules cannot be deleted until those are removed.
          </>
        }
        confirmLabel="Delete server"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
