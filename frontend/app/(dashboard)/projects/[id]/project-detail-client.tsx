'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Boxes,
  FolderKanban,
  Layers,
  Plus,
  Server,
  UsersRound,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { EnvironmentTypeBadge, ServerStatusBadge } from '@/components/shared/status-badges';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { projectsApi } from '@/services/projects.api';
import { environmentsApi } from '@/services/environments.api';
import { serversApi } from '@/services/servers.api';
import { useAuth } from '@/providers/auth-provider';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, formatNumber } from '@/lib/format';
import { isNotFoundError } from '@/lib/errors';
import type { Project } from '@/types/api';

function ProjectDetailSkeleton() {
  return (
    <div className="page-container" aria-busy="true">
      <Skeleton className="h-8 w-40" />
      <div className="surface-card space-y-4 p-6">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
        <div className="grid gap-4 sm:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-20 w-full" />
          ))}
        </div>
      </div>
      <TableSkeleton rows={4} columns={4} />
    </div>
  );
}

export function ProjectDetailClient({ id }: { id: number }) {
  const { permissions } = useAuth();
  const validId = Number.isInteger(id) && id > 0;

  const projectQuery = useQuery({
    queryKey: queryKeys.projects.detail(id),
    queryFn: ({ signal }) => projectsApi.get(id, signal),
    enabled: validId,
  });

  const environmentsQuery = useQuery({
    queryKey: queryKeys.environments.list({ projectId: id, limit: 100, sortBy: 'createdAt', sortOrder: 'ASC' }),
    queryFn: ({ signal }) =>
      environmentsApi.list({ projectId: id, limit: 100, sortBy: 'createdAt', sortOrder: 'ASC' }, signal),
    enabled: validId && Boolean(projectQuery.data),
  });

  const serversQuery = useQuery({
    queryKey: queryKeys.servers.list({ projectId: id, limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) =>
      serversApi.list({ projectId: id, limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled: validId && Boolean(projectQuery.data),
  });

  if (!validId || (projectQuery.isError && isNotFoundError(projectQuery.error))) {
    return (
      <div className="page-container">
        <EmptyState
          icon={FolderKanban}
          title="Project not found"
          description="This project may have been deleted, or you may not have access to it."
          action={
            <Button asChild variant="outline">
              <Link href="/projects">
                <ArrowLeft />
                Back to projects
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (projectQuery.isLoading) return <ProjectDetailSkeleton />;

  if (projectQuery.isError || !projectQuery.data) {
    return (
      <div className="page-container">
        <PageHeader title="Project" />
        <ErrorState error={projectQuery.error} onRetry={() => void projectQuery.refetch()} />
      </div>
    );
  }

  const project: Project = projectQuery.data;
  const environments = environmentsQuery.data?.data ?? [];
  const servers = serversQuery.data?.data ?? [];
  const onlineServers = servers.filter((server) => server.status === 'ONLINE').length;
  const teamMembers = project.team?.members?.length;

  return (
    <div className="page-container">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground">
          <Link href="/projects">
            <ArrowLeft />
            All projects
          </Link>
        </Button>
      </div>

      <PageHeader
        title={project.name}
        description={project.description || 'No description has been added for this project yet.'}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/servers?projectId=${project.id}`}>
                <Server />
                View servers
              </Link>
            </Button>
            {permissions.manageEnvironments ? (
              <Button asChild>
                <Link href={`/environments?projectId=${project.id}`}>
                  <Plus />
                  Manage environments
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <section className="surface-card p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {project.team ? (
            <Link
              href={`/teams/${project.team.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium transition-colors hover:bg-muted"
            >
              <UsersRound className="size-3.5 text-muted-foreground" aria-hidden="true" />
              {project.team.name}
            </Link>
          ) : null}
          <span className="rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
            Project #{project.id}
          </span>
          <span className="rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
            Created {formatDate(project.createdAt)}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Layers className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Environments</p>
              <p className="text-2xl font-semibold leading-tight">
                {environmentsQuery.isLoading ? '—' : formatNumber(environments.length)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <Server className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Servers</p>
              <p className="text-2xl font-semibold leading-tight">
                {serversQuery.isLoading ? '—' : formatNumber(servers.length)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Boxes className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Online now</p>
              <p className="text-2xl font-semibold leading-tight">
                {serversQuery.isLoading ? '—' : `${formatNumber(onlineServers)} / ${formatNumber(servers.length)}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <UsersRound className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Team members</p>
              <p className="text-2xl font-semibold leading-tight">
                {typeof teamMembers === 'number' ? formatNumber(teamMembers) : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b px-5 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Environments</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Deployment targets owned by this project.
            </p>
          </div>
          {permissions.manageEnvironments ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/environments?projectId=${project.id}`}>
                <Plus />
                Add environment
              </Link>
            </Button>
          ) : null}
        </div>
        {environmentsQuery.isLoading ? (
          <div className="p-5">
            <TableSkeleton rows={3} columns={3} />
          </div>
        ) : environmentsQuery.isError ? (
          <div className="p-5">
            <ErrorState compact error={environmentsQuery.error} onRetry={() => void environmentsQuery.refetch()} />
          </div>
        ) : environments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Layers}
              title="No environments yet"
              description={`Add environments such as development, staging or production for ${project.name}.`}
              compact
            />
          </div>
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {environments.map((environment) => (
                <li key={environment.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 break-words font-medium text-foreground">{environment.name}</p>
                    <EnvironmentTypeBadge type={environment.type} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {typeof environment.applications?.length === 'number'
                        ? `${formatNumber(environment.applications.length)} applications`
                        : 'Applications —'}
                    </span>
                    <span>Created {formatDate(environment.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">Environment</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Applications</TableHead>
                    <TableHead className="pr-5">Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {environments.map((environment) => (
                    <TableRow key={environment.id}>
                      <TableCell className="pl-5 font-medium">{environment.name}</TableCell>
                      <TableCell>
                        <EnvironmentTypeBadge type={environment.type} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {typeof environment.applications?.length === 'number'
                          ? formatNumber(environment.applications.length)
                          : '—'}
                      </TableCell>
                      <TableCell className="pr-5 text-muted-foreground">{formatDate(environment.createdAt)}</TableCell>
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
            <h2 className="text-base font-semibold tracking-tight">Servers</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Compute instances registered under this project.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href={`/servers?projectId=${project.id}`}>
              Open servers
              <Plus />
            </Link>
          </Button>
        </div>
        {serversQuery.isLoading ? (
          <div className="p-5">
            <TableSkeleton rows={3} columns={5} />
          </div>
        ) : serversQuery.isError ? (
          <div className="p-5">
            <ErrorState compact error={serversQuery.error} onRetry={() => void serversQuery.refetch()} />
          </div>
        ) : servers.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Server}
              title="No servers in this project"
              description="Register a server to start tracking its health and resource usage."
              compact
            />
          </div>
        ) : (
          <>
            <ul className="divide-y md:hidden">
              {servers.map((server) => (
                <li key={server.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/servers/${server.id}`}
                        className="block break-words font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {server.name}
                      </Link>
                      <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">{server.ip}</p>
                    </div>
                    <ServerStatusBadge status={server.status} />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {server.provider} / {server.region} · {formatNumber(server.cpu)} vCPU ·{' '}
                    {formatNumber(server.ram)} GB RAM
                  </p>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">Server</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Provider / Region</TableHead>
                    <TableHead>Specs</TableHead>
                    <TableHead className="hidden lg:table-cell">IP address</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {servers.map((server) => (
                    <TableRow key={server.id}>
                      <TableCell className="pl-5">
                        <Link
                          href={`/servers/${server.id}`}
                          className="font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {server.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">{server.hostname || `Server #${server.id}`}</p>
                      </TableCell>
                      <TableCell>
                        <ServerStatusBadge status={server.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {server.provider} / {server.region}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {server.cpu} vCPU · {server.ram} GB RAM
                      </TableCell>
                      <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">
                        {server.ip}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
