'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  FolderKanban,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  UsersRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { TablePagination } from '@/components/shared/table-pagination';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
import { projectsApi, type CreateProjectInput, type UpdateProjectInput } from '@/services/projects.api';
import { teamsApi } from '@/services/teams.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, formatRelativeTime, truncate } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import type { Project } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150, 'Name is too long'),
  description: z.string().trim().max(2000, 'Description is too long').optional(),
  teamId: z.string().min(1, 'Select an owning team'),
});

type FormValues = z.infer<typeof schema>;

const PAGE_SIZE = 10;

function ProjectFormDialog({
  open,
  onOpenChange,
  project,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project | null;
}) {
  const queryClient = useQueryClient();
  const { data: teamsData, isLoading: teamsLoading } = useQuery({
    queryKey: queryKeys.teams.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => teamsApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled: open,
  });
  const teams = teamsData?.data ?? [];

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
    defaultValues: { name: '', description: '', teamId: '' },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: project?.name ?? '',
      description: project?.description ?? '',
      teamId: project?.teamId ? String(project.teamId) : '',
    });
  }, [open, project, reset]);

  const createMutation = useMutation({
    mutationFn: (input: CreateProjectInput) => projectsApi.create(input),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateProjectInput }) =>
      projectsApi.update(id, input),
  });
  const saving = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: FormValues) => {
    const payload = {
      name: values.name.trim(),
      description: values.description?.trim() ? values.description.trim() : undefined,
      teamId: Number(values.teamId),
    };
    try {
      if (project) {
        await updateMutation.mutateAsync({ id: project.id, input: payload });
        toast.success('Project updated');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Project created');
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teams.all }),
      ]);
      onOpenChange(false);
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to save project');
      setError('root', { message });
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!saving ? onOpenChange(next) : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{project ? 'Edit project' : 'New project'}</DialogTitle>
          <DialogDescription>
            {project
              ? 'Update project details or reassign it to a different team.'
              : 'Group related environments, servers and applications under a project.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {errors.root?.message ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errors.root.message}
            </p>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="project-name">Project name</Label>
            <Input
              id="project-name"
              placeholder="Payments Platform"
              autoFocus
              aria-invalid={errors.name ? true : undefined}
              {...register('name')}
            />
            {errors.name ? <p className="text-xs font-medium text-destructive">{errors.name.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-team">Owning team</Label>
            <Select
              value={watch('teamId') || undefined}
              onValueChange={(value) => setValue('teamId', value, { shouldValidate: true })}
              disabled={teamsLoading}
            >
              <SelectTrigger id="project-team" aria-invalid={errors.teamId ? true : undefined}>
                <SelectValue placeholder={teamsLoading ? 'Loading teams…' : 'Select a team'} />
              </SelectTrigger>
              <SelectContent>
                {teams.length === 0 ? (
                  <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                    No teams available. Create a team first.
                  </div>
                ) : (
                  teams.map((team) => (
                    <SelectItem key={team.id} value={String(team.id)}>
                      {team.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {errors.teamId ? <p className="text-xs font-medium text-destructive">{errors.teamId.message}</p> : null}
            {!teamsLoading && teams.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Projects must belong to a team.{' '}
                <Link href="/teams" className="font-medium text-primary hover:underline">
                  Go to Teams
                </Link>
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-description">Description</Label>
            <Textarea
              id="project-description"
              rows={4}
              placeholder="What does this project own and support?"
              aria-invalid={errors.description ? true : undefined}
              {...register('description')}
            />
            {errors.description ? (
              <p className="text-xs font-medium text-destructive">{errors.description.message}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Optional. Max 2000 characters.</p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || teams.length === 0}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              {project ? 'Save changes' : 'Create project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProjectActionsMenu({
  project,
  canManage,
  onEdit,
  onDelete,
}: {
  project: Project;
  canManage: boolean;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${project.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link href={`/projects/${project.id}`}>
            <ArrowRight />
            Open project
          </Link>
        </DropdownMenuItem>
        {canManage ? (
          <>
            <DropdownMenuItem onSelect={() => onEdit(project)}>
              <Pencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDelete(project)}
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

export function ProjectsClient() {
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, teamFilter]);

  const query = {
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    teamId: teamFilter !== 'ALL' ? Number(teamFilter) : undefined,
    sortBy: 'createdAt',
    sortOrder: 'DESC' as const,
  };

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects.list(query),
    queryFn: ({ signal }) => projectsApi.list(query, signal),
  });

  const { data: teamsData } = useQuery({
    queryKey: queryKeys.teams.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => teamsApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
  });
  const teams = teamsData?.data ?? [];

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectsApi.remove(id),
    onSuccess: async () => {
      toast.success('Project deleted');
      setDeleting(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teams.all }),
      ]);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete project')),
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    setFormOpen(true);
  };

  const projects = projectsQuery.data?.data ?? [];
  const meta = projectsQuery.data?.meta;
  const hasFilters = Boolean(debouncedSearch) || teamFilter !== 'ALL';

  return (
    <div className="page-container">
      <PageHeader
        title="Projects"
        description="Organize environments, servers and applications by product or business capability."
        actions={
          permissions.manageProjects ? (
            <Button onClick={openCreate}>
              <Plus />
              New project
            </Button>
          ) : null
        }
      />

      <div className="surface-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects by name…"
            aria-label="Search projects"
            className="pl-9"
          />
        </div>
        <Select value={teamFilter} onValueChange={setTeamFilter}>
          <SelectTrigger className="w-full sm:w-56" aria-label="Filter by team">
            <SelectValue placeholder="All teams" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All teams</SelectItem>
            {teams.map((team) => (
              <SelectItem key={team.id} value={String(team.id)}>
                {team.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {projectsQuery.isLoading ? (
        <TableSkeleton rows={6} columns={4} />
      ) : projectsQuery.isError ? (
        <ErrorState error={projectsQuery.error} onRetry={() => void projectsQuery.refetch()} />
      ) : projects.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={FolderKanban}
            title={hasFilters ? 'No projects match your filters' : 'No projects yet'}
            description={
              hasFilters
                ? 'Try a different search term or clear the team filter.'
                : 'Create your first project to start organizing environments and infrastructure.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setTeamFilter('ALL');
                  }}
                >
                  Clear filters
                </Button>
              ) : permissions.manageProjects ? (
                <Button onClick={openCreate}>
                  <Plus />
                  New project
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <ul className="divide-y xl:hidden">
            {projects.map((project) => (
              <li key={project.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/projects/${project.id}`}
                      className="group inline-flex max-w-full items-center gap-1.5 font-medium text-foreground hover:text-primary"
                    >
                      <span className="truncate">{project.name}</span>
                      <ArrowRight
                        className="size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {project.description ? truncate(project.description, 160) : 'No description'}
                    </p>
                  </div>
                  <ProjectActionsMenu
                    project={project}
                    canManage={permissions.manageProjects}
                    onEdit={openEdit}
                    onDelete={setDeleting}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {project.team ? (
                    <Link
                      href={`/teams/${project.team.id}`}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <UsersRound className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="truncate">{project.team.name}</span>
                    </Link>
                  ) : (
                    <span className="text-xs text-muted-foreground">Team #{project.teamId}</span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    Created {formatRelativeTime(project.createdAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Project</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Updated</TableHead>
                  <TableHead className="w-14 pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell className="max-w-[380px] pl-4">
                      <Link
                        href={`/projects/${project.id}`}
                        className="group inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"
                      >
                        <span className="truncate">{project.name}</span>
                        <ArrowRight
                          className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {project.description ? truncate(project.description, 90) : 'No description'}
                      </p>
                    </TableCell>
                    <TableCell>
                      {project.team ? (
                        <Link
                          href={`/teams/${project.team.id}`}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border bg-muted/40 px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          <UsersRound className="size-3.5 text-muted-foreground" aria-hidden="true" />
                          {project.team.name}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">Team #{project.teamId}</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      <span title={formatDate(project.createdAt)}>{formatRelativeTime(project.createdAt)}</span>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground 2xl:table-cell">
                      {formatDate(project.updatedAt)}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <ProjectActionsMenu
                        project={project}
                        canManage={permissions.manageProjects}
                        onEdit={openEdit}
                        onDelete={setDeleting}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePagination meta={meta} onPageChange={setPage} itemLabel="projects" />
        </div>
      )}

      {permissions.manageProjects ? (
        <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} project={editing} />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (!open ? setDeleting(null) : undefined)}
        title="Delete project?"
        description={
          <>
            <strong>{deleting?.name}</strong> will be permanently removed. Projects that still
            contain servers or environments cannot be deleted until those resources are removed.
          </>
        }
        confirmLabel="Delete project"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
