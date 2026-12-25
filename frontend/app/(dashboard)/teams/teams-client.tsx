'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  FolderKanban,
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
import { TeamFormDialog } from '@/components/teams/team-form-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { teamsApi } from '@/services/teams.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, formatNumber, truncate } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import type { Team } from '@/types/api';

const PAGE_SIZE = 10;

function TeamActionsMenu({
  team,
  canManage,
  onEdit,
  onDelete,
}: {
  team: Team;
  canManage: boolean;
  onEdit: (team: Team) => void;
  onDelete: (team: Team) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${team.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link href={`/teams/${team.id}`}>
            <ArrowRight />
            Open team
          </Link>
        </DropdownMenuItem>
        {canManage ? (
          <>
            <DropdownMenuItem onSelect={() => onEdit(team)}>
              <Pencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDelete(team)}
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

export function TeamsClient() {
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Team | null>(null);
  const [deleting, setDeleting] = useState<Team | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const query = {
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    sortBy: 'createdAt',
    sortOrder: 'DESC' as const,
  };

  const teamsQuery = useQuery({
    queryKey: queryKeys.teams.list(query),
    queryFn: ({ signal }) => teamsApi.list(query, signal),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => teamsApi.remove(id),
    onSuccess: async () => {
      toast.success('Team deleted');
      setDeleting(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.teams.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      ]);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete team')),
  });

  const teams = teamsQuery.data?.data ?? [];
  const meta = teamsQuery.data?.meta;

  return (
    <div className="page-container">
      <PageHeader
        title="Teams"
        description="Group people around the projects and infrastructure they own."
        actions={
          permissions.manageTeams ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              New team
            </Button>
          ) : null
        }
      />

      <div className="surface-card p-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search teams by name…"
            aria-label="Search teams"
            className="pl-9"
          />
        </div>
      </div>

      {teamsQuery.isLoading ? (
        <TableSkeleton rows={5} columns={4} />
      ) : teamsQuery.isError ? (
        <ErrorState error={teamsQuery.error} onRetry={() => void teamsQuery.refetch()} />
      ) : teams.length === 0 ? (
        <div className="surface-card p-5">
          <EmptyState
            icon={UsersRound}
            title={debouncedSearch ? 'No teams match your search' : 'No teams yet'}
            description={
              debouncedSearch
                ? 'Try a different name or clear the search.'
                : 'Create a team before adding projects and assigning members.'
            }
            action={
              debouncedSearch ? (
                <Button variant="outline" onClick={() => setSearch('')}>
                  Clear search
                </Button>
              ) : permissions.manageTeams ? (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus />
                  New team
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          <ul className="divide-y xl:hidden">
            {teams.map((team) => {
              const memberCount =
                typeof team.members?.length === 'number' ? formatNumber(team.members.length) : '—';
              const projectCount =
                typeof team.projects?.length === 'number' ? formatNumber(team.projects.length) : '—';
              return (
                <li key={team.id} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/teams/${team.id}`}
                        className="group inline-flex max-w-full items-center gap-1.5 font-medium text-foreground hover:text-primary"
                      >
                        <span className="truncate">{team.name}</span>
                        <ArrowRight
                          className="size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </Link>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {team.description ? truncate(team.description, 160) : 'No description'}
                      </p>
                    </div>
                    <TeamActionsMenu
                      team={team}
                      canManage={permissions.manageTeams}
                      onEdit={(item) => {
                        setEditing(item);
                        setFormOpen(true);
                      }}
                      onDelete={setDeleting}
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <UsersRound className="size-3.5" aria-hidden="true" />
                      {memberCount} members
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FolderKanban className="size-3.5" aria-hidden="true" />
                      {projectCount} projects
                    </span>
                    <span className="ml-auto">Created {formatDate(team.createdAt)}</span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Team</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Projects</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-14 pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teams.map((team) => (
                  <TableRow key={team.id}>
                    <TableCell className="max-w-[360px] pl-4">
                      <Link
                        href={`/teams/${team.id}`}
                        className="group inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"
                      >
                        <span className="truncate">{team.name}</span>
                        <ArrowRight
                          className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {team.description ? truncate(team.description, 90) : 'No description'}
                      </p>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <UsersRound className="size-3.5" aria-hidden="true" />
                        {typeof team.members?.length === 'number' ? formatNumber(team.members.length) : '—'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <FolderKanban className="size-3.5" aria-hidden="true" />
                        {typeof team.projects?.length === 'number'
                          ? formatNumber(team.projects.length)
                          : '—'}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDate(team.createdAt)}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <TeamActionsMenu
                        team={team}
                        canManage={permissions.manageTeams}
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
          <TablePagination meta={meta} onPageChange={setPage} itemLabel="teams" />
        </div>
      )}

      {permissions.manageTeams ? (
        <TeamFormDialog open={formOpen} onOpenChange={setFormOpen} team={editing} />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (!open ? setDeleting(null) : undefined)}
        title="Delete team?"
        description={
          <>
            <strong>{deleting?.name}</strong> will be permanently removed. Teams that still own
            projects cannot be deleted until those projects are moved or removed.
          </>
        }
        confirmLabel="Delete team"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
