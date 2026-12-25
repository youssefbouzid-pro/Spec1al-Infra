'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2,
  Layers,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { EnvironmentTypeBadge } from '@/components/shared/status-badges';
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
import { environmentsApi } from '@/services/environments.api';
import { projectsApi } from '@/services/projects.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, humanizeEnum } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { ENVIRONMENT_TYPES, type Environment, type EnvironmentType } from '@/types/api';

const PAGE_SIZE = 10;

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
  type: z.enum(ENVIRONMENT_TYPES),
  projectId: z.string().min(1, 'Select a project'),
});

type FormValues = z.infer<typeof schema>;

function EnvironmentFormDialog({
  open,
  onOpenChange,
  environment,
  defaultProjectId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  environment: Environment | null;
  defaultProjectId?: number;
}) {
  const queryClient = useQueryClient();
  const { data: projectsData, isLoading: projectsLoading } = useQuery({
    queryKey: queryKeys.projects.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => projectsApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled: open,
  });
  const projects = projectsData?.data ?? [];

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
    defaultValues: { name: '', type: 'DEVELOPMENT', projectId: '' },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: environment?.name ?? '',
      type: environment?.type ?? 'DEVELOPMENT',
      projectId: String(environment?.projectId ?? defaultProjectId ?? ''),
    });
  }, [open, environment, defaultProjectId, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload = {
        name: values.name.trim(),
        type: values.type,
        projectId: Number(values.projectId),
      };
      return environment
        ? environmentsApi.update(environment.id, { name: payload.name, type: payload.type })
        : environmentsApi.create(payload);
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await mutation.mutateAsync(values);
      toast.success(environment ? 'Environment updated' : 'Environment created');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.environments.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      ]);
      onOpenChange(false);
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to save environment');
      setError('root', { message });
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!mutation.isPending ? onOpenChange(next) : null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{environment ? 'Edit environment' : 'New environment'}</DialogTitle>
          <DialogDescription>
            {environment
              ? 'Update the environment name or classification.'
              : 'Create a deployment target inside a project, such as staging or production.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {errors.root?.message ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errors.root.message}
            </p>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="env-name">Environment name</Label>
            <Input
              id="env-name"
              placeholder="Production EU-West"
              autoFocus
              aria-invalid={errors.name ? true : undefined}
              {...register('name')}
            />
            {errors.name ? <p className="text-xs font-medium text-destructive">{errors.name.message}</p> : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="env-project">Project</Label>
              <Select
                value={watch('projectId') || undefined}
                onValueChange={(value) => setValue('projectId', value, { shouldValidate: true })}
                disabled={Boolean(environment) || projectsLoading}
              >
                <SelectTrigger id="env-project" aria-invalid={errors.projectId ? true : undefined}>
                  <SelectValue placeholder={projectsLoading ? 'Loading projects…' : 'Select a project'} />
                </SelectTrigger>
                <SelectContent>
                  {projects.length === 0 ? (
                    <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                      No projects available
                    </div>
                  ) : (
                    projects.map((project) => (
                      <SelectItem key={project.id} value={String(project.id)}>
                        {project.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {errors.projectId ? (
                <p className="text-xs font-medium text-destructive">{errors.projectId.message}</p>
              ) : environment ? (
                <p className="text-xs text-muted-foreground">Environments cannot be moved between projects.</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="env-type">Type</Label>
              <Select
                value={watch('type')}
                onValueChange={(value) => setValue('type', value as EnvironmentType, { shouldValidate: true })}
              >
                <SelectTrigger id="env-type" aria-invalid={errors.type ? true : undefined}>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {ENVIRONMENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {humanizeEnum(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type ? <p className="text-xs font-medium text-destructive">{errors.type.message}</p> : null}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : null}
              {environment ? 'Save changes' : 'Create environment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EnvironmentActionsMenu({
  environment,
  canManage,
  onEdit,
  onDelete,
}: {
  environment: Environment;
  canManage: boolean;
  onEdit: (environment: Environment) => void;
  onDelete: (environment: Environment) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${environment.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <Link href={`/servers?projectId=${environment.projectId}`}>
            <Building2 />
            Project servers
          </Link>
        </DropdownMenuItem>
        {canManage ? (
          <>
            <DropdownMenuItem onSelect={() => onEdit(environment)}>
              <Pencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDelete(environment)}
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

export function EnvironmentsClient({ initialProjectId }: { initialProjectId?: number }) {
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [projectFilter, setProjectFilter] = useState(initialProjectId ? String(initialProjectId) : 'ALL');
  const [typeFilter, setTypeFilter] = useState<EnvironmentType | 'ALL'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Environment | null>(null);
  const [deleting, setDeleting] = useState<Environment | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, projectFilter, typeFilter]);

  const query = {
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    projectId: projectFilter !== 'ALL' ? Number(projectFilter) : undefined,
    type: typeFilter !== 'ALL' ? typeFilter : undefined,
    sortBy: 'createdAt',
    sortOrder: 'DESC' as const,
  };

  const environmentsQuery = useQuery({
    queryKey: queryKeys.environments.list(query),
    queryFn: ({ signal }) => environmentsApi.list(query, signal),
  });

  const { data: projectsData } = useQuery({
    queryKey: queryKeys.projects.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => projectsApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
  });
  const projects = projectsData?.data ?? [];

  const deleteMutation = useMutation({
    mutationFn: (id: number) => environmentsApi.remove(id),
    onSuccess: async () => {
      toast.success('Environment deleted');
      setDeleting(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.environments.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      ]);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete environment')),
  });

  const environments = environmentsQuery.data?.data ?? [];
  const meta = environmentsQuery.data?.meta;
  const hasFilters = Boolean(debouncedSearch) || projectFilter !== 'ALL' || typeFilter !== 'ALL';
  const defaultProjectId = projectFilter !== 'ALL' ? Number(projectFilter) : initialProjectId;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Environments"
        description="Deployment targets that group applications and workloads inside each project."
        actions={
          permissions.manageEnvironments ? (
            <Button onClick={openCreate}>
              <Plus />
              New environment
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
            placeholder="Search environments by name…"
            aria-label="Search environments"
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
          <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value as EnvironmentType | 'ALL')}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Filter by environment type">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              {ENVIRONMENT_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {humanizeEnum(type)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {environmentsQuery.isLoading ? (
        <TableSkeleton rows={6} columns={5} />
      ) : environmentsQuery.isError ? (
        <ErrorState error={environmentsQuery.error} onRetry={() => void environmentsQuery.refetch()} />
      ) : environments.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={Layers}
            title={hasFilters ? 'No environments match your filters' : 'No environments yet'}
            description={
              hasFilters
                ? 'Try adjusting the search, project or type filters.'
                : 'Create environments to separate development, staging and production workloads.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setProjectFilter('ALL');
                    setTypeFilter('ALL');
                  }}
                >
                  Clear filters
                </Button>
              ) : permissions.manageEnvironments ? (
                <Button onClick={openCreate}>
                  <Plus />
                  New environment
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <ul className="divide-y xl:hidden">
            {environments.map((environment) => (
              <li key={environment.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Building2 className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="break-words font-medium text-foreground">{environment.name}</p>
                      <div className="mt-1">
                        <EnvironmentTypeBadge type={environment.type} />
                      </div>
                    </div>
                  </div>
                  <EnvironmentActionsMenu
                    environment={environment}
                    canManage={permissions.manageEnvironments}
                    onEdit={(item) => {
                      setEditing(item);
                      setFormOpen(true);
                    }}
                    onDelete={setDeleting}
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                  <span>Project</span>
                  {environment.project ? (
                    <Link
                      href={`/projects/${environment.project.id}`}
                      className="min-w-0 truncate font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {environment.project.name}
                    </Link>
                  ) : (
                    <span>Project #{environment.projectId}</span>
                  )}
                  <span className="ml-auto whitespace-nowrap">Created {formatDate(environment.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Environment</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-14 pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {environments.map((environment) => (
                  <TableRow key={environment.id}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <Building2 className="size-4" aria-hidden="true" />
                        </span>
                        <span className="font-medium">{environment.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <EnvironmentTypeBadge type={environment.type} />
                    </TableCell>
                    <TableCell>
                      {environment.project ? (
                        <Link
                          href={`/projects/${environment.project.id}`}
                          className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {environment.project.name}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">Project #{environment.projectId}</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDate(environment.createdAt)}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <EnvironmentActionsMenu
                        environment={environment}
                        canManage={permissions.manageEnvironments}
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
          <TablePagination meta={meta} onPageChange={setPage} itemLabel="environments" />
        </div>
      )}

      {permissions.manageEnvironments ? (
        <EnvironmentFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          environment={editing}
          defaultProjectId={defaultProjectId}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (!open ? setDeleting(null) : null)}
        title="Delete environment?"
        description={
          <>
            <strong>{deleting?.name}</strong> will be permanently removed. Applications attached to
            this environment will keep running but lose their environment assignment.
          </>
        }
        confirmLabel="Delete environment"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
