'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Boxes,
  Layers,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Server as ServerIcon,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { ApplicationStatusBadge, EnvironmentTypeBadge } from '@/components/shared/status-badges';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { TablePagination } from '@/components/shared/table-pagination';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useAuth } from '@/providers/auth-provider';
import { applicationsApi } from '@/services/applications.api';
import { serversApi } from '@/services/servers.api';
import { environmentsApi } from '@/services/environments.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, humanizeEnum } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationStatus,
} from '@/types/api';

const PAGE_SIZE = 10;

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150, 'Name is too long'),
  version: z.string().trim().min(1, 'Version is required').max(50, 'Version is too long'),
  status: z.enum(APPLICATION_STATUSES),
  serverId: z.string().min(1, 'Select a hosting server'),
  environmentId: z.string(),
});

type FormValues = z.infer<typeof schema>;

function ApplicationFormDialog({
  open,
  onOpenChange,
  application,
  defaultServerId,
  defaultEnvironmentId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  application: Application | null;
  defaultServerId?: number;
  defaultEnvironmentId?: number;
}) {
  const queryClient = useQueryClient();
  const { data: serversData, isLoading: serversLoading } = useQuery({
    queryKey: queryKeys.servers.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => serversApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled: open,
  });
  const { data: environmentsData, isLoading: environmentsLoading } = useQuery({
    queryKey: queryKeys.environments.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => environmentsApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled: open,
  });
  const servers = serversData?.data ?? [];
  const environments = environmentsData?.data ?? [];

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
    defaultValues: { name: '', version: '', status: 'STOPPED', serverId: '', environmentId: 'NONE' },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: application?.name ?? '',
      version: application?.version ?? '',
      status: application?.status ?? 'STOPPED',
      serverId: String(application?.serverId ?? defaultServerId ?? ''),
      environmentId: application?.environmentId
        ? String(application.environmentId)
        : defaultEnvironmentId
          ? String(defaultEnvironmentId)
          : 'NONE',
    });
  }, [open, application, defaultServerId, defaultEnvironmentId, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const base = {
        name: values.name.trim(),
        version: values.version.trim(),
        status: values.status,
        serverId: Number(values.serverId),
      };
      if (application) {
        return applicationsApi.update(application.id, {
          ...base,
          environmentId: values.environmentId === 'NONE' ? null : Number(values.environmentId),
        });
      }
      return applicationsApi.create({
        ...base,
        environmentId: values.environmentId === 'NONE' ? undefined : Number(values.environmentId),
      });
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await mutation.mutateAsync(values);
      toast.success(application ? 'Application updated' : 'Application registered');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.applications.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.environments.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.servers.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      ]);
      onOpenChange(false);
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to save application');
      setError('root', { message });
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!mutation.isPending ? onOpenChange(next) : null)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{application ? 'Edit application' : 'Register application'}</DialogTitle>
          <DialogDescription>
            {application
              ? 'Update deployment details, hosting server or environment.'
              : 'Track a deployed application and which server and environment host it.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {errors.root?.message ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errors.root.message}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <div className="space-y-1.5">
              <Label htmlFor="app-name">Application name</Label>
              <Input
                id="app-name"
                placeholder="payments-api"
                autoFocus
                aria-invalid={errors.name ? true : undefined}
                {...register('name')}
              />
              {errors.name ? <p className="text-xs font-medium text-destructive">{errors.name.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="app-version">Version</Label>
              <Input
                id="app-version"
                placeholder="1.4.2"
                aria-invalid={errors.version ? true : undefined}
                {...register('version')}
              />
              {errors.version ? (
                <p className="text-xs font-medium text-destructive">{errors.version.message}</p>
              ) : null}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="app-server">Hosting server</Label>
              <Select
                value={watch('serverId') || undefined}
                onValueChange={(value) => setValue('serverId', value, { shouldValidate: true })}
                disabled={serversLoading}
              >
                <SelectTrigger id="app-server" aria-invalid={errors.serverId ? true : undefined}>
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
              ) : servers.length === 0 && !serversLoading ? (
                <p className="text-xs text-muted-foreground">
                  Register a server first in{' '}
                  <Link href="/servers" className="font-medium text-primary hover:underline">
                    Servers
                  </Link>
                  .
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="app-status">Status</Label>
              <Select
                value={watch('status')}
                onValueChange={(value) => setValue('status', value as ApplicationStatus, { shouldValidate: true })}
              >
                <SelectTrigger id="app-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {APPLICATION_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {humanizeEnum(status)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="app-environment">Environment</Label>
            <Select
              value={watch('environmentId')}
              onValueChange={(value) => setValue('environmentId', value)}
              disabled={environmentsLoading}
            >
              <SelectTrigger id="app-environment">
                <SelectValue placeholder={environmentsLoading ? 'Loading environments…' : 'Select an environment'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">No environment</SelectItem>
                {environments.map((environment) => (
                  <SelectItem key={environment.id} value={String(environment.id)}>
                    {environment.name} · {humanizeEnum(environment.type)}
                    {environment.project ? ` · ${environment.project.name}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Optional. Environments are optional deployment scopes; you can detach an application later.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending || servers.length === 0}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : null}
              {application ? 'Save changes' : 'Register application'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ApplicationActionsMenu({
  application,
  canManage,
  onEdit,
  onDelete,
}: {
  application: Application;
  canManage: boolean;
  onEdit: (application: Application) => void;
  onDelete: (application: Application) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${application.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {application.server ? (
          <DropdownMenuItem asChild>
            <Link href={`/servers/${application.server.id}`}>
              <ServerIcon />
              Open server
            </Link>
          </DropdownMenuItem>
        ) : null}
        {canManage ? (
          <>
            <DropdownMenuItem onSelect={() => onEdit(application)}>
              <Pencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDelete(application)}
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

export function ApplicationsClient({
  initialSearch,
  initialServerId,
  initialEnvironmentId,
}: {
  initialSearch: string;
  initialServerId?: number;
  initialEnvironmentId?: number;
}) {
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(initialSearch);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'ALL'>('ALL');
  const [serverFilter, setServerFilter] = useState(initialServerId ? String(initialServerId) : 'ALL');
  const [environmentFilter, setEnvironmentFilter] = useState(initialEnvironmentId ? String(initialEnvironmentId) : 'ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Application | null>(null);
  const [deleting, setDeleting] = useState<Application | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, serverFilter, environmentFilter]);

  const query = {
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    serverId: serverFilter !== 'ALL' ? Number(serverFilter) : undefined,
    environmentId: environmentFilter !== 'ALL' ? Number(environmentFilter) : undefined,
    sortBy: 'createdAt',
    sortOrder: 'DESC' as const,
  };

  const applicationsQuery = useQuery({
    queryKey: queryKeys.applications.list(query),
    queryFn: ({ signal }) => applicationsApi.list(query, signal),
  });

  const { data: serversData } = useQuery({
    queryKey: queryKeys.servers.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => serversApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
  });
  const { data: environmentsData } = useQuery({
    queryKey: queryKeys.environments.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => environmentsApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
  });
  const servers = serversData?.data ?? [];
  const environments = environmentsData?.data ?? [];

  const deleteMutation = useMutation({
    mutationFn: (id: number) => applicationsApi.remove(id),
    onSuccess: async () => {
      toast.success('Application deleted');
      setDeleting(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.applications.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.servers.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.environments.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      ]);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete application')),
  });

  const applications = applicationsQuery.data?.data ?? [];
  const meta = applicationsQuery.data?.meta;
  const hasFilters =
    Boolean(debouncedSearch) || statusFilter !== 'ALL' || serverFilter !== 'ALL' || environmentFilter !== 'ALL';

  return (
    <div className="page-container">
      <PageHeader
        title="Applications"
        description="Inventory of deployed applications, their hosting servers and environments."
        actions={
          permissions.manageApplications ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              Register application
            </Button>
          ) : null
        }
      />

      <div className="surface-card flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search applications by name…"
            aria-label="Search applications"
            className="pl-9"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3 lg:flex">
          <Select
            value={serverFilter}
            onValueChange={setServerFilter}
          >
            <SelectTrigger className="w-full lg:w-48" aria-label="Filter by server">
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
          <Select
            value={environmentFilter}
            onValueChange={setEnvironmentFilter}
          >
            <SelectTrigger className="w-full lg:w-48" aria-label="Filter by environment">
              <SelectValue placeholder="All environments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All environments</SelectItem>
              {environments.map((environment) => (
                <SelectItem key={environment.id} value={String(environment.id)}>
                  {environment.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ApplicationStatus | 'ALL')}>
            <SelectTrigger className="w-full lg:w-40" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {APPLICATION_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {humanizeEnum(status)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {applicationsQuery.isLoading ? (
        <TableSkeleton rows={6} columns={5} />
      ) : applicationsQuery.isError ? (
        <ErrorState error={applicationsQuery.error} onRetry={() => void applicationsQuery.refetch()} />
      ) : applications.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={Boxes}
            title={hasFilters ? 'No applications match your filters' : 'No applications registered'}
            description={
              hasFilters
                ? 'Try adjusting the search or filter selections.'
                : 'Register an application to track its version, status, hosting server and environment.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('ALL');
                    setServerFilter('ALL');
                    setEnvironmentFilter('ALL');
                  }}
                >
                  Clear filters
                </Button>
              ) : permissions.manageApplications ? (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus />
                  Register application
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <ul className="divide-y xl:hidden">
            {applications.map((application) => (
              <li key={application.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Boxes className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="break-words font-medium text-foreground">{application.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                          v{application.version}
                        </span>
                        <ApplicationStatusBadge status={application.status} />
                      </div>
                    </div>
                  </div>
                  <ApplicationActionsMenu
                    application={application}
                    canManage={permissions.manageApplications}
                    onEdit={(item) => {
                      setEditing(item);
                      setFormOpen(true);
                    }}
                    onDelete={setDeleting}
                  />
                </div>

                <div className="mt-3 space-y-2 border-t border-border/70 pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <ServerIcon className="size-3.5" aria-hidden="true" />
                      Server
                    </span>
                    {application.server ? (
                      <Link
                        href={`/servers/${application.server.id}`}
                        className="font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {application.server.name}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">Server #{application.serverId}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <Layers className="size-3.5" aria-hidden="true" />
                      Environment
                    </span>
                    {application.environment ? (
                      <>
                        <span className="font-medium text-foreground">{application.environment.name}</span>
                        <EnvironmentTypeBadge type={application.environment.type} />
                      </>
                    ) : (
                      <span className="text-muted-foreground">Unassigned</span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Updated {formatDate(application.updatedAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Application</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Server</TableHead>
                  <TableHead>Environment</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Updated</TableHead>
                  <TableHead className="w-14 pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((application) => (
                  <TableRow key={application.id}>
                    <TableCell className="max-w-[260px] pl-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Boxes className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{application.name}</p>
                          <span className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                            v{application.version}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <ApplicationStatusBadge status={application.status} />
                    </TableCell>
                    <TableCell>
                      {application.server ? (
                        <Link
                          href={`/servers/${application.server.id}`}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-foreground hover:text-primary hover:underline"
                        >
                          <ServerIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                          {application.server.name}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">Server #{application.serverId}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {application.environment ? (
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-sm font-medium">{application.environment.name}</span>
                          <EnvironmentTypeBadge type={application.environment.type} />
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Layers className="size-3.5" aria-hidden="true" />
                          Unassigned
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground 2xl:table-cell">
                      {formatDate(application.updatedAt)}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <ApplicationActionsMenu
                        application={application}
                        canManage={permissions.manageApplications}
                        onEdit={(item) => {
                          setEditing(item);
                          setFormOpen(true);
                        }}
                        onDelete={setDeleting}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination meta={meta} onPageChange={setPage} itemLabel="applications" />
        </div>
      )}

      {permissions.manageApplications ? (
        <ApplicationFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          application={editing}
          defaultServerId={serverFilter !== 'ALL' ? Number(serverFilter) : undefined}
          defaultEnvironmentId={environmentFilter !== 'ALL' ? Number(environmentFilter) : undefined}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (!open ? setDeleting(null) : null)}
        title="Delete application?"
        description={
          <>
            <strong>{deleting?.name}</strong> (v{deleting?.version}) will be permanently removed from
            the inventory. This does not stop or uninstall the application on its server.
          </>
        }
        confirmLabel="Delete application"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
