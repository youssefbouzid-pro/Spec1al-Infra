'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { MetricTypeBadge, SeverityBadge } from '@/components/shared/status-badges';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { TablePagination } from '@/components/shared/table-pagination';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/providers/auth-provider';
import { alertRulesApi } from '@/services/alerts.api';
import { serversApi } from '@/services/servers.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, humanizeEnum } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import {
  ALERT_SEVERITIES,
  type AlertRule,
  type AlertSeverity,
  type MetricType,
} from '@/types/api';
import { METRIC_TYPES } from '@/types/api';

const PAGE_SIZE = 10;

const schema = z.object({
  serverId: z.string().min(1, 'Select a server'),
  metricType: z.enum(METRIC_TYPES),
  threshold: z
    .number()
    .min(0, 'Threshold must be between 0 and 100')
    .max(100, 'Threshold must be between 0 and 100'),
  severity: z.enum(ALERT_SEVERITIES),
  enabled: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

function RuleFormDialog({
  open,
  onOpenChange,
  rule,
  defaultServerId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: AlertRule | null;
  defaultServerId?: number;
}) {
  const queryClient = useQueryClient();
  const { data: serversData, isLoading: serversLoading } = useQuery({
    queryKey: queryKeys.servers.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => serversApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled: open,
  });
  const servers = serversData?.data ?? [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      serverId: '',
      metricType: 'CPU',
      threshold: 90,
      severity: 'HIGH',
      enabled: true,
    },
  });

  const metricType = watch('metricType');
  const isAvailability = metricType === 'AVAILABILITY';

  useEffect(() => {
    if (!open) return;
    reset({
      serverId: String(rule?.serverId ?? defaultServerId ?? ''),
      metricType: rule?.metricType ?? 'CPU',
      threshold: rule?.threshold ?? 90,
      severity: rule?.severity ?? 'HIGH',
      enabled: rule?.enabled ?? true,
    });
  }, [open, rule, defaultServerId, reset]);

  useEffect(() => {
    if (isAvailability) setValue('threshold', 0);
  }, [isAvailability, setValue]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload = {
        serverId: Number(values.serverId),
        metricType: values.metricType,
        threshold: values.metricType === 'AVAILABILITY' ? 0 : values.threshold,
        severity: values.severity,
        enabled: values.enabled,
      };
      return rule ? alertRulesApi.update(rule.id, payload) : alertRulesApi.create(payload);
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await mutation.mutateAsync(values);
      toast.success(rule ? 'Alert rule updated' : 'Alert rule created');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.alertRules.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.servers.all }),
      ]);
      onOpenChange(false);
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to save alert rule');
      setError('root', { message });
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!mutation.isPending ? onOpenChange(next) : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{rule ? 'Edit alert rule' : 'New alert rule'}</DialogTitle>
          <DialogDescription>
            {rule
              ? 'Adjust the monitored server, metric, threshold or incident severity.'
              : 'Define a condition that creates an alert when a server metric crosses the threshold.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {errors.root?.message ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errors.root.message}
            </p>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="rule-server">Server</Label>
            <Select
              value={watch('serverId') || undefined}
              onValueChange={(value) => setValue('serverId', value, { shouldValidate: true })}
              disabled={serversLoading}
            >
              <SelectTrigger id="rule-server" aria-invalid={errors.serverId ? true : undefined}>
                <SelectValue placeholder={serversLoading ? 'Loading servers…' : 'Select a server'} />
              </SelectTrigger>
              <SelectContent>
                {servers.length === 0 ? (
                  <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                    No servers available
                  </div>
                ) : (
                  servers.map((server) => (
                    <SelectItem key={server.id} value={String(server.id)}>
                      {server.name} · {server.ip}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {errors.serverId ? (
              <p className="text-xs font-medium text-destructive">{errors.serverId.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rule-metric">Metric</Label>
              <Select
                value={watch('metricType')}
                onValueChange={(value) => setValue('metricType', value as MetricType, { shouldValidate: true })}
              >
                <SelectTrigger id="rule-metric">
                  <SelectValue placeholder="Select metric" />
                </SelectTrigger>
                <SelectContent>
                  {METRIC_TYPES.map((metric) => (
                    <SelectItem key={metric} value={metric}>
                      {metric === 'CPU' ? 'CPU usage (%)' : metric === 'RAM' ? 'Memory usage (%)' : 'Availability (down)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-severity">Severity</Label>
              <Select
                value={watch('severity')}
                onValueChange={(value) => setValue('severity', value as AlertSeverity, { shouldValidate: true })}
              >
                <SelectTrigger id="rule-severity">
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  {ALERT_SEVERITIES.map((severity) => (
                    <SelectItem key={severity} value={severity}>
                      {humanizeEnum(severity)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rule-threshold">Threshold (%)</Label>
            <Input
              id="rule-threshold"
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0}
              max={100}
              disabled={isAvailability}
              aria-invalid={errors.threshold ? true : undefined}
              {...register('threshold', { valueAsNumber: true })}
            />
            {isAvailability ? (
              <p className="text-xs text-muted-foreground">
                Availability rules ignore the threshold and trigger whenever the server is unreachable.
              </p>
            ) : errors.threshold ? (
              <p className="text-xs font-medium text-destructive">{errors.threshold.message}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                An alert is created when usage is at or above this percentage.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/20 px-3.5 py-3">
            <div>
              <p className="text-sm font-medium">Rule enabled</p>
              <p className="text-xs text-muted-foreground">Disabled rules are not evaluated during collection.</p>
            </div>
            <Switch
              checked={watch('enabled')}
              onCheckedChange={(checked) => setValue('enabled', checked)}
              aria-label="Rule enabled"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending || servers.length === 0}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : null}
              {rule ? 'Save changes' : 'Create rule'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RuleActionsMenu({
  rule,
  canManage,
  onEdit,
  onDelete,
}: {
  rule: AlertRule;
  canManage: boolean;
  onEdit: (rule: AlertRule) => void;
  onDelete: (rule: AlertRule) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for rule #${rule.id}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {rule.server ? (
          <DropdownMenuItem asChild>
            <Link href={`/servers/${rule.server.id}?tab=monitoring`}>
              <SlidersHorizontal />
              Server monitoring
            </Link>
          </DropdownMenuItem>
        ) : null}
        {canManage ? (
          <>
            <DropdownMenuItem onSelect={() => onEdit(rule)}>
              <Pencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDelete(rule)}
              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AlertRulesClient({
  initialServerId,
  initialMetricType,
}: {
  initialServerId?: number;
  initialMetricType?: MetricType;
}) {
  const { permissions } = useAuth();
  const canManage = permissions.manageAlertRules;
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [serverFilter, setServerFilter] = useState(initialServerId ? String(initialServerId) : 'ALL');
  const [metricFilter, setMetricFilter] = useState<MetricType | 'ALL'>(initialMetricType ?? 'ALL');
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | 'ALL'>('ALL');
  const [enabledFilter, setEnabledFilter] = useState<'ALL' | 'true' | 'false'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AlertRule | null>(null);
  const [deleting, setDeleting] = useState<AlertRule | null>(null);

  useEffect(() => {
    setPage(1);
  }, [serverFilter, metricFilter, severityFilter, enabledFilter]);

  const query = {
    page,
    limit: PAGE_SIZE,
    serverId: serverFilter !== 'ALL' ? Number(serverFilter) : undefined,
    metricType: metricFilter !== 'ALL' ? metricFilter : undefined,
    severity: severityFilter !== 'ALL' ? severityFilter : undefined,
    enabled: enabledFilter === 'ALL' ? undefined : enabledFilter === 'true',
    sortBy: 'createdAt',
    sortOrder: 'DESC' as const,
  };

  const rulesQuery = useQuery({
    queryKey: queryKeys.alertRules.list(query),
    queryFn: ({ signal }) => alertRulesApi.list(query, signal),
  });

  const { data: serversData } = useQuery({
    queryKey: queryKeys.servers.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => serversApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
  });
  const servers = serversData?.data ?? [];

  const invalidateRules = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.alertRules.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.servers.all }),
    ]);

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      alertRulesApi.update(id, { enabled }),
    onSuccess: async (_data, variables) => {
      toast.success(variables.enabled ? 'Rule enabled' : 'Rule disabled');
      await invalidateRules();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to update alert rule')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => alertRulesApi.remove(id),
    onSuccess: async () => {
      toast.success('Alert rule deleted');
      setDeleting(null);
      await invalidateRules();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete alert rule')),
  });

  const rules = rulesQuery.data?.data ?? [];
  const meta = rulesQuery.data?.meta;
  const hasFilters =
    serverFilter !== 'ALL' || metricFilter !== 'ALL' || severityFilter !== 'ALL' || enabledFilter !== 'ALL';

  const clearFilters = () => {
    setServerFilter('ALL');
    setMetricFilter('ALL');
    setSeverityFilter('ALL');
    setEnabledFilter('ALL');
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Alert Rules"
        description="Define which metric conditions create incidents, how severe they are and whether they are active."
        actions={
          canManage ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              New rule
            </Button>
          ) : null
        }
      />

      <div className="surface-card grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select value={serverFilter} onValueChange={setServerFilter}>
          <SelectTrigger aria-label="Filter by server">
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
        <Select value={metricFilter} onValueChange={(value) => setMetricFilter(value as MetricType | 'ALL')}>
          <SelectTrigger aria-label="Filter by metric">
            <SelectValue placeholder="All metrics" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All metrics</SelectItem>
            {METRIC_TYPES.map((metric) => (
              <SelectItem key={metric} value={metric}>
                {metric === 'CPU' ? 'CPU usage' : metric === 'RAM' ? 'Memory usage' : 'Availability'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={severityFilter} onValueChange={(value) => setSeverityFilter(value as AlertSeverity | 'ALL')}>
          <SelectTrigger aria-label="Filter by severity">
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
        <div className="flex gap-2">
          <Select value={enabledFilter} onValueChange={(value) => setEnabledFilter(value as 'ALL' | 'true' | 'false')}>
            <SelectTrigger aria-label="Filter by rule state">
              <SelectValue placeholder="Any state" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any state</SelectItem>
              <SelectItem value="true">Enabled</SelectItem>
              <SelectItem value="false">Disabled</SelectItem>
            </SelectContent>
          </Select>
          {hasFilters ? (
            <Button variant="ghost" size="sm" className="h-9 shrink-0 px-2.5" onClick={clearFilters}>
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {rulesQuery.isLoading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : rulesQuery.isError ? (
        <ErrorState error={rulesQuery.error} onRetry={() => void rulesQuery.refetch()} />
      ) : rules.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={SlidersHorizontal}
            title={hasFilters ? 'No rules match your filters' : 'No alert rules configured'}
            description={
              hasFilters
                ? 'Try adjusting the server, metric, severity or state filters.'
                : 'Create rules for CPU, memory or availability so monitoring collections can raise alerts automatically.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : canManage ? (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus />
                  New rule
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <ul className="divide-y xl:hidden">
            {rules.map((rule) => {
              const toggling = toggleMutation.isPending && toggleMutation.variables?.id === rule.id;
              return (
                <li key={rule.id} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {rule.server ? (
                        <Link
                          href={`/servers/${rule.server.id}`}
                          className="font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {rule.server.name}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">Server #{rule.serverId}</span>
                      )}
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Rule #{rule.id} · Updated {formatDate(rule.updatedAt)}
                      </p>
                    </div>
                    <RuleActionsMenu
                      rule={rule}
                      canManage={canManage}
                      onEdit={(item) => {
                        setEditing(item);
                        setFormOpen(true);
                      }}
                      onDelete={setDeleting}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <MetricTypeBadge metricType={rule.metricType} />
                    <span className="text-sm font-medium text-foreground">
                      {rule.metricType === 'AVAILABILITY' ? 'Server is down' : `≥ ${rule.threshold}%`}
                    </span>
                    <SeverityBadge severity={rule.severity} />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={rule.enabled}
                        disabled={!canManage || toggling}
                        onCheckedChange={(checked) => toggleMutation.mutate({ id: rule.id, enabled: checked })}
                        aria-label={`${rule.enabled ? 'Disable' : 'Enable'} rule for ${rule.server?.name ?? `server #${rule.serverId}`}`}
                      />
                      {toggling ? (
                        <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-hidden="true" />
                      ) : (
                        <span className={cn('text-xs', rule.enabled ? 'text-success' : 'text-muted-foreground')}>
                          {rule.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      )}
                    </div>
                    {canManage ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditing(rule);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil />
                        Edit
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Server</TableHead>
                  <TableHead>Metric</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Updated</TableHead>
                  <TableHead className="w-14 pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.map((rule) => {
                  const toggling = toggleMutation.isPending && toggleMutation.variables?.id === rule.id;
                  return (
                    <TableRow key={rule.id}>
                      <TableCell className="pl-4">
                        {rule.server ? (
                          <Link
                            href={`/servers/${rule.server.id}`}
                            className="font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {rule.server.name}
                          </Link>
                        ) : (
                          <span className="text-sm text-muted-foreground">Server #{rule.serverId}</span>
                        )}
                        <p className="mt-0.5 text-xs text-muted-foreground">Rule #{rule.id}</p>
                      </TableCell>
                      <TableCell>
                        <MetricTypeBadge metricType={rule.metricType} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {rule.metricType === 'AVAILABILITY' ? 'Server is down' : `≥ ${rule.threshold}%`}
                      </TableCell>
                      <TableCell>
                        <SeverityBadge severity={rule.severity} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={rule.enabled}
                            disabled={!canManage || toggling}
                            onCheckedChange={(checked) => toggleMutation.mutate({ id: rule.id, enabled: checked })}
                            aria-label={`${rule.enabled ? 'Disable' : 'Enable'} rule for ${rule.server?.name ?? `server #${rule.serverId}`}`}
                          />
                          {toggling ? (
                            <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-hidden="true" />
                          ) : (
                            <span className={cn('text-xs', rule.enabled ? 'text-success' : 'text-muted-foreground')}>
                              {rule.enabled ? 'Enabled' : 'Disabled'}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground 2xl:table-cell">
                        {formatDate(rule.updatedAt)}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <RuleActionsMenu
                          rule={rule}
                          canManage={canManage}
                          onEdit={(item) => {
                            setEditing(item);
                            setFormOpen(true);
                          }}
                          onDelete={setDeleting}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <TablePagination meta={meta} onPageChange={setPage} itemLabel="alert rules" />
        </div>
      )}

      {canManage ? (
        <RuleFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          rule={editing}
          defaultServerId={serverFilter !== 'ALL' ? Number(serverFilter) : initialServerId}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (!open ? setDeleting(null) : undefined)}
        title="Delete alert rule?"
        description={
          <>
            Rule #{deleting?.id} for{' '}
            <strong>{deleting?.server?.name ?? `server #${deleting?.serverId}`}</strong> will stop
            being evaluated. Existing alerts remain available in the alert list and history.
          </>
        }
        confirmLabel="Delete rule"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
