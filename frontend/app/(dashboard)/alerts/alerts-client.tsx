'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BellRing,
  Check,
  CheckCheck,
  Eye,
  History,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { DetailRow } from '@/components/shared/detail-row';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { TablePagination } from '@/components/shared/table-pagination';
import {
  AlertStatusBadge,
  EnabledBadge,
  MetricTypeBadge,
  SeverityBadge,
} from '@/components/shared/status-badges';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/providers/auth-provider';
import { alertsApi } from '@/services/alerts.api';
import { serversApi } from '@/services/servers.api';
import { queryKeys } from '@/lib/query-keys';
import {
  formatDateTime,
  formatRelativeTime,
  humanizeEnum,
  truncate,
} from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import {
  ALERT_SEVERITIES,
  ALERT_STATUSES,
  type Alert,
  type AlertSeverity,
  type AlertStatus,
} from '@/types/api';

const PAGE_SIZE = 10;

function AlertDetailDialog({
  alertId,
  onClose,
  canManage,
  onAcknowledge,
  onResolve,
  actionPending,
}: {
  alertId: number;
  onClose: () => void;
  canManage: boolean;
  onAcknowledge: (id: number) => void;
  onResolve: (id: number) => void;
  actionPending: boolean;
}) {
  const alertQuery = useQuery({
    queryKey: queryKeys.alerts.detail(alertId),
    queryFn: ({ signal }) => alertsApi.get(alertId, signal),
  });
  const alert = alertQuery.data;
  const server = alert?.alertRule?.server;

  return (
    <Dialog open onOpenChange={(open) => (!open && !actionPending ? onClose() : undefined)}>
      <DialogContent className="max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
            Alert #{alertId}
            {alert ? <SeverityBadge severity={alert.severity} /> : null}
            {alert ? <AlertStatusBadge status={alert.status} /> : null}
          </DialogTitle>
          <DialogDescription>
            Incident details, trigger context and response timeline.
          </DialogDescription>
        </DialogHeader>

        {alertQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-lg" />
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-10 w-full" />
            ))}
          </div>
        ) : alertQuery.isError || !alert ? (
          <ErrorState compact error={alertQuery.error} onRetry={() => void alertQuery.refetch()} />
        ) : (
          <>
            <div className="rounded-lg border bg-muted/30 px-4 py-3 text-sm leading-relaxed text-foreground">
              {alert.message}
            </div>
            <dl className="grid gap-x-6 sm:grid-cols-2">
              <DetailRow label="Triggered at">{formatDateTime(alert.createdAt)}</DetailRow>
              <DetailRow label="Acknowledged at">
                {alert.acknowledgedAt ? formatDateTime(alert.acknowledgedAt) : 'Not acknowledged'}
              </DetailRow>
              <DetailRow label="Resolved at">
                {alert.resolvedAt ? formatDateTime(alert.resolvedAt) : 'Not resolved'}
              </DetailRow>
              <DetailRow label="Alert rule">Rule #{alert.alertRuleId}</DetailRow>
              <DetailRow label="Metric">
                {alert.alertRule ? <MetricTypeBadge metricType={alert.alertRule.metricType} /> : '—'}
              </DetailRow>
              <DetailRow label="Current rule threshold">
                {alert.alertRule
                  ? alert.alertRule.metricType === 'AVAILABILITY'
                    ? 'Triggers when server is down'
                    : `≥ ${alert.alertRule.threshold}%`
                  : '—'}
              </DetailRow>
              <DetailRow label="Server">
                {server ? (
                  <Link href={`/servers/${server.id}`} className="font-medium text-primary hover:underline">
                    {server.name}
                  </Link>
                ) : (
                  '—'
                )}
              </DetailRow>
              <DetailRow label="Current rule state">
                {alert.alertRule ? <EnabledBadge rule={alert.alertRule} /> : '—'}
              </DetailRow>
            </dl>
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={actionPending}>
            Close
          </Button>
          {alert && canManage && alert.status === 'ACTIVE' ? (
            <Button variant="secondary" onClick={() => onAcknowledge(alert.id)} disabled={actionPending}>
              <Check />
              Acknowledge
            </Button>
          ) : null}
          {alert && canManage && (alert.status === 'ACTIVE' || alert.status === 'ACKNOWLEDGED') ? (
            <Button onClick={() => onResolve(alert.id)} disabled={actionPending}>
              <CheckCheck />
              Resolve alert
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AlertsClient({
  initialAlertId,
  initialServerId,
  initialStatus,
  initialSeverity,
}: {
  initialAlertId?: number;
  initialServerId?: number;
  initialStatus?: AlertStatus;
  initialSeverity?: AlertSeverity;
}) {
  const router = useRouter();
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const canManage = permissions.manageAlerts;

  const [tab, setTab] = useState<'current' | 'history'>('current');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<AlertStatus | 'ALL'>(initialStatus ?? 'ALL');
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | 'ALL'>(initialSeverity ?? 'ALL');
  const [serverFilter, setServerFilter] = useState(initialServerId ? String(initialServerId) : 'ALL');
  const [detailId, setDetailId] = useState<number | null>(initialAlertId ?? null);
  const [resolving, setResolving] = useState<Alert | null>(null);

  useEffect(() => {
    setPage(1);
  }, [tab, statusFilter, severityFilter, serverFilter]);

  const query = {
    page,
    limit: PAGE_SIZE,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    severity: severityFilter !== 'ALL' ? severityFilter : undefined,
    serverId: serverFilter !== 'ALL' ? Number(serverFilter) : undefined,
    sortBy: 'createdAt',
    sortOrder: 'DESC' as const,
  };

  const alertsQuery = useQuery({
    queryKey:
      tab === 'current'
        ? queryKeys.alerts.list(query)
        : queryKeys.alerts.history({ ...query, status: statusFilter !== 'ALL' ? statusFilter : 'RESOLVED' }),
    queryFn: ({ signal }) =>
      tab === 'current'
        ? alertsApi.list(query, signal)
        : alertsApi.history({ ...query, status: statusFilter !== 'ALL' ? statusFilter : 'RESOLVED' }, signal),
  });

  const { data: serversData } = useQuery({
    queryKey: queryKeys.servers.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => serversApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
  });
  const servers = serversData?.data ?? [];

  const invalidateAlerts = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.alerts.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
    ]);

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'acknowledge' | 'resolve' }) =>
      action === 'acknowledge' ? alertsApi.acknowledge(id) : alertsApi.resolve(id),
    onSuccess: async (updated, variables) => {
      toast.success(variables.action === 'acknowledge' ? 'Alert acknowledged' : 'Alert resolved');
      setResolving(null);
      queryClient.setQueryData(queryKeys.alerts.detail(variables.id), updated);
      await invalidateAlerts();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to update alert')),
  });

  const alerts = alertsQuery.data?.data ?? [];
  const meta = alertsQuery.data?.meta;
  const hasFilters = statusFilter !== 'ALL' || severityFilter !== 'ALL' || serverFilter !== 'ALL';

  const handleTabChange = (next: string) => {
    setTab(next === 'history' ? 'history' : 'current');
    setStatusFilter('ALL');
  };

  const clearFilters = () => {
    setStatusFilter('ALL');
    setSeverityFilter('ALL');
    setServerFilter('ALL');
  };

  const closeDetail = () => {
    setDetailId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('alertId')) {
        url.searchParams.delete('alertId');
        router.replace(`${url.pathname}${url.search}`, { scroll: false });
      }
    }
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Alerts"
        description="Respond to active incidents, track acknowledgement and resolution, and review historical alerts."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => void alertsQuery.refetch()}
              disabled={alertsQuery.isFetching}
            >
              <RefreshCw className={cn(alertsQuery.isFetching && 'animate-spin')} />
              Refresh
            </Button>
            <Button asChild variant="outline">
              <Link href="/alert-rules">
                <SlidersHorizontal />
                Alert rules
              </Link>
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={tab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="current">
              <BellRing className="size-4" aria-hidden="true" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="size-4" aria-hidden="true" />
              Incident history
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <p className="text-xs text-muted-foreground">
          {tab === 'history'
            ? 'Incident history defaults to resolved alerts.'
            : 'Alert text search is not supported by the API; filter by server and severity.'}
        </p>
      </div>

      <div className="surface-card flex flex-col gap-3 p-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Select value={serverFilter} onValueChange={setServerFilter}>
          <SelectTrigger className="w-full sm:w-56" aria-label="Filter by server">
            <SelectValue placeholder="All servers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All servers</SelectItem>
            {servers.map((server) => (
              <SelectItem key={server.id} value={String(server.id)}>
                {server.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={severityFilter} onValueChange={(value) => setSeverityFilter(value as AlertSeverity | 'ALL')}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by severity">
            <SelectValue placeholder="All severities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All severities</SelectItem>
            {ALERT_SEVERITIES.map((severity) => (
              <SelectItem key={severity} value={severity}>
                {humanizeEnum(severity)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as AlertStatus | 'ALL')}>
          <SelectTrigger className="w-full sm:w-48" aria-label="Filter by status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">
              {tab === 'history' ? 'Resolved (default)' : 'All statuses'}
            </SelectItem>
            {ALERT_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {humanizeEnum(status)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
      </div>

      {alertsQuery.isLoading ? (
        <TableSkeleton rows={6} columns={5} />
      ) : alertsQuery.isError ? (
        <ErrorState error={alertsQuery.error} onRetry={() => void alertsQuery.refetch()} />
      ) : alerts.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={BellRing}
            title={hasFilters ? 'No alerts match your filters' : tab === 'history' ? 'No incident history yet' : 'No alerts'}
            description={
              hasFilters
                ? 'Try adjusting the server, severity or status filters.'
                : tab === 'history'
                  ? 'Resolved alerts will be archived here as incidents are closed.'
                  : 'There are no alerts to display. New alerts appear automatically when a rule threshold is crossed.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <ul className="divide-y xl:hidden">
            {alerts.map((alert) => {
              const server = alert.alertRule?.server;
              const pending =
                actionMutation.isPending && actionMutation.variables?.id === alert.id;
              const canActOnAlert =
                canManage && (alert.status === 'ACTIVE' || alert.status === 'ACKNOWLEDGED');

              return (
                <li key={alert.id} className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={alert.severity} />
                    <AlertStatusBadge status={alert.status} />
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatRelativeTime(alert.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailId(alert.id)}
                    className="mt-2.5 block text-left text-sm font-medium leading-snug text-foreground transition-colors hover:text-primary"
                  >
                    {alert.message}
                  </button>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      Alert #{alert.id}
                      {alert.alertRule ? ` · ${humanizeEnum(alert.alertRule.metricType)}` : ''}
                    </span>
                    {server ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <Link
                          href={`/servers/${server.id}`}
                          className="font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {server.name}
                        </Link>
                      </>
                    ) : null}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {canManage && alert.status === 'ACTIVE' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pending}
                        onClick={() => actionMutation.mutate({ id: alert.id, action: 'acknowledge' })}
                      >
                        <Check />
                        Acknowledge
                      </Button>
                    ) : null}
                    {canActOnAlert ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pending}
                        onClick={() => setResolving(alert)}
                      >
                        <CheckCheck />
                        Resolve
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto"
                      onClick={() => setDetailId(alert.id)}
                    >
                      <Eye />
                      Details
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Severity</TableHead>
                  <TableHead>Alert</TableHead>
                  <TableHead className="hidden xl:table-cell">Server</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Triggered</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map((alert) => {
                  const server = alert.alertRule?.server;
                  const pending =
                    actionMutation.isPending && actionMutation.variables?.id === alert.id;
                  return (
                    <TableRow key={alert.id}>
                      <TableCell className="pl-4 align-top">
                        <SeverityBadge severity={alert.severity} />
                      </TableCell>
                      <TableCell className="max-w-[380px] align-top">
                        <button
                          type="button"
                          onClick={() => setDetailId(alert.id)}
                          className="text-left text-sm font-medium leading-relaxed text-foreground transition-colors hover:text-primary hover:underline"
                        >
                          {truncate(alert.message, 130)}
                        </button>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Alert #{alert.id}
                          {alert.alertRule ? ` · ${humanizeEnum(alert.alertRule.metricType)}` : ''}
                        </p>
                      </TableCell>
                      <TableCell className="hidden align-top xl:table-cell">
                        {server ? (
                          <Link
                            href={`/servers/${server.id}`}
                            className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {server.name}
                          </Link>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <AlertStatusBadge status={alert.status} />
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap align-top text-sm text-muted-foreground md:table-cell">
                        <span title={formatDateTime(alert.createdAt)}>{formatRelativeTime(alert.createdAt)}</span>
                        {alert.acknowledgedAt ? (
                          <span className="mt-0.5 block text-xs">
                            Ack {formatRelativeTime(alert.acknowledgedAt)}
                          </span>
                        ) : null}
                        {alert.resolvedAt ? (
                          <span className="mt-0.5 block text-xs">
                            Resolved {formatRelativeTime(alert.resolvedAt)}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="pr-4 text-right align-top">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {canManage && alert.status === 'ACTIVE' ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={pending}
                              onClick={() => actionMutation.mutate({ id: alert.id, action: 'acknowledge' })}
                            >
                              <Check />
                              Ack
                            </Button>
                          ) : null}
                          {canManage && (alert.status === 'ACTIVE' || alert.status === 'ACKNOWLEDGED') ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={pending}
                              onClick={() => setResolving(alert)}
                            >
                              <CheckCheck />
                              Resolve
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Inspect alert #${alert.id}`}
                            onClick={() => setDetailId(alert.id)}
                          >
                            <Eye />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <TablePagination meta={meta} onPageChange={setPage} itemLabel="alerts" />
        </div>
      )}

      {detailId ? (
        <AlertDetailDialog
          alertId={detailId}
          onClose={closeDetail}
          canManage={canManage}
          actionPending={actionMutation.isPending}
          onAcknowledge={(id) => actionMutation.mutate({ id, action: 'acknowledge' })}
          onResolve={(id) => actionMutation.mutate({ id, action: 'resolve' })}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(resolving)}
        onOpenChange={(open) => (!open ? setResolving(null) : undefined)}
        title="Resolve alert?"
        description={
          <>
            Alert #{resolving?.id} will be marked as resolved and moved out of the active incident
            view. The underlying metric condition can still trigger a new alert later.
          </>
        }
        confirmLabel="Resolve alert"
        loading={actionMutation.isPending}
        onConfirm={() => {
          if (resolving) actionMutation.mutate({ id: resolving.id, action: 'resolve' });
        }}
      />
    </div>
  );
}
