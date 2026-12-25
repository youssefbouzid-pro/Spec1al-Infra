'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  Cpu,
  MemoryStick,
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
import { ConnectionStatusBadge, ServerStatusBadge } from '@/components/shared/status-badges';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { TablePagination } from '@/components/shared/table-pagination';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ServerFormDialog } from '@/components/servers/server-form-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { serversApi } from '@/services/servers.api';
import { projectsApi } from '@/services/projects.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDateTime, formatNumber, formatRelativeTime } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { SERVER_STATUSES, type Server, type ServerStatus } from '@/types/api';

const PAGE_SIZE = 10;

function ServerActionsMenu({
  server,
  canManage,
  onEdit,
  onDelete,
}: {
  server: Server;
  canManage: boolean;
  onEdit: (server: Server) => void;
  onDelete: (server: Server) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${server.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <Link href={`/servers/${server.id}`}>
            <ArrowRight />
            Open server
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/servers/${server.id}?tab=monitoring`}>
            <Activity />
            Monitoring
          </Link>
        </DropdownMenuItem>
        {canManage ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onEdit(server)}>
              <Pencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => onDelete(server)}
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

export function ServersClient({
  initialProjectId,
  initialStatus,
}: {
  initialProjectId?: number;
  initialStatus?: ServerStatus;
}) {
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [projectFilter, setProjectFilter] = useState(initialProjectId ? String(initialProjectId) : 'ALL');
  const [statusFilter, setStatusFilter] = useState<ServerStatus | 'ALL'>(initialStatus ?? 'ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Server | null>(null);
  const [deleting, setDeleting] = useState<Server | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, projectFilter, statusFilter]);

  const query = {
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    projectId: projectFilter !== 'ALL' ? Number(projectFilter) : undefined,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    sortBy: 'createdAt',
    sortOrder: 'DESC' as const,
  };

  const serversQuery = useQuery({
    queryKey: queryKeys.servers.list(query),
    queryFn: ({ signal }) => serversApi.list(query, signal),
  });

  const { data: projectsData } = useQuery({
    queryKey: queryKeys.projects.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => projectsApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
  });
  const projects = projectsData?.data ?? [];

  const deleteMutation = useMutation({
    mutationFn: (id: number) => serversApi.remove(id),
    onSuccess: async () => {
      toast.success('Server deleted');
      setDeleting(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.servers.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
      ]);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete server')),
  });

  const servers = serversQuery.data?.data ?? [];
  const meta = serversQuery.data?.meta;
  const hasFilters = Boolean(debouncedSearch) || projectFilter !== 'ALL' || statusFilter !== 'ALL';

  return (
    <div className="page-container">
      <PageHeader
        title="Servers"
        description="Compute instances across projects with live status, connectivity and hardware specifications."
        actions={
          permissions.manageServers ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              Register server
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
            placeholder="Search servers by name or IP…"
            aria-label="Search servers"
            className="pl-9"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select value={projectFilter} onValueChange={setProjectFilter}>
            <SelectTrigger className="w-full sm:w-56" aria-label="Filter by project">
              <SelectValue placeholder="All projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All projects</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={String(project.id)}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ServerStatus | 'ALL')}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {SERVER_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status === 'ONLINE'
                    ? 'Online'
                    : status === 'OFFLINE'
                      ? 'Offline'
                      : status === 'MAINTENANCE'
                        ? 'Maintenance'
                        : 'Unknown'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {serversQuery.isLoading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : serversQuery.isError ? (
        <ErrorState error={serversQuery.error} onRetry={() => void serversQuery.refetch()} />
      ) : servers.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={ServerIcon}
            title={hasFilters ? 'No servers match your filters' : 'No servers registered yet'}
            description={
              hasFilters
                ? 'Try a different search term or clear the project and status filters.'
                : 'Register a server to start monitoring CPU, memory and availability.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setProjectFilter('ALL');
                    setStatusFilter('ALL');
                  }}
                >
                  Clear filters
                </Button>
              ) : permissions.manageServers ? (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus />
                  Register server
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <ul className="divide-y xl:hidden">
            {servers.map((server) => (
              <li key={server.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                      <ServerIcon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/servers/${server.id}`}
                        className="block break-words font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {server.name}
                      </Link>
                      <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">{server.ip}</p>
                    </div>
                  </div>
                  <ServerActionsMenu
                    server={server}
                    canManage={permissions.manageServers}
                    onEdit={(item) => {
                      setEditing(item);
                      setFormOpen(true);
                    }}
                    onDelete={setDeleting}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <ServerStatusBadge status={server.status} />
                  <ConnectionStatusBadge status={server.connectionStatus} />
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/70 pt-3 text-xs">
                  <div className="min-w-0">
                    <dt className="text-muted-foreground">Project</dt>
                    <dd className="mt-0.5 truncate font-medium text-foreground">
                      {server.project ? (
                        <Link
                          href={`/projects/${server.project.id}`}
                          className="hover:text-primary hover:underline"
                        >
                          {server.project.name}
                        </Link>
                      ) : (
                        `Project #${server.projectId}`
                      )}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-muted-foreground">Provider / Region</dt>
                    <dd className="mt-0.5 truncate font-medium text-foreground">
                      {server.provider} / {server.region}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-muted-foreground">Specs</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatNumber(server.cpu)} vCPU · {formatNumber(server.ram)} GB RAM
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-muted-foreground">Last seen</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      <span title={formatDateTime(server.lastSeenAt)}>
                        {formatRelativeTime(server.lastSeenAt)}
                      </span>
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>

          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Server</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Provider / Region</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Specs</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Last seen</TableHead>
                  <TableHead className="w-14 pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {servers.map((server) => (
                  <TableRow key={server.id}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                          <ServerIcon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/servers/${server.id}`}
                            className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {server.name}
                          </Link>
                          <span className="block truncate font-mono text-xs text-muted-foreground">
                            {server.ip}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1.5">
                        <ServerStatusBadge status={server.status} />
                        <ConnectionStatusBadge status={server.connectionStatus} />
                      </div>
                    </TableCell>
                    <TableCell>
                      {server.project ? (
                        <Link
                          href={`/projects/${server.project.id}`}
                          className="text-sm text-foreground hover:text-primary hover:underline"
                        >
                          {server.project.name}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">Project #{server.projectId}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="block text-sm font-medium">{server.provider}</span>
                      <span className="block text-xs text-muted-foreground">{server.region}</span>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground 2xl:table-cell">
                      <span className="inline-flex items-center gap-1">
                        <Cpu className="size-3.5" aria-hidden="true" />
                        {formatNumber(server.cpu)}
                      </span>
                      <span className="mx-1.5 text-border">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MemoryStick className="size-3.5" aria-hidden="true" />
                        {formatNumber(server.ram)} GB
                      </span>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground 2xl:table-cell">
                      <span title={formatDateTime(server.lastSeenAt)}>
                        {formatRelativeTime(server.lastSeenAt)}
                      </span>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <ServerActionsMenu
                        server={server}
                        canManage={permissions.manageServers}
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
          <TablePagination meta={meta} onPageChange={setPage} itemLabel="servers" />
        </div>
      )}

      {permissions.manageServers ? (
        <ServerFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          server={editing}
          defaultProjectId={projectFilter !== 'ALL' ? Number(projectFilter) : initialProjectId}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (!open ? setDeleting(null) : null)}
        title="Delete server?"
        description={
          <>
            <strong>{deleting?.name}</strong> will be permanently removed. Servers that still host
            applications or alert rules cannot be deleted until those resources are removed.
          </>
        }
        confirmLabel="Delete server"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
