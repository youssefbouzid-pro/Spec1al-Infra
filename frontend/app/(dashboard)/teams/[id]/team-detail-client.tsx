'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  FolderKanban,
  Loader2,
  Pencil,
  Trash2,
  UserMinus,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/error-state';
import { EmptyState } from '@/components/shared/empty-state';
import { RoleBadge } from '@/components/shared/status-badges';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { TableSkeleton } from '@/components/shared/loading-skeletons';
import { TeamFormDialog } from '@/components/teams/team-form-dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/providers/auth-provider';
import { teamsApi } from '@/services/teams.api';
import { usersApi } from '@/services/users.api';
import { queryKeys } from '@/lib/query-keys';
import { formatDate, getInitials } from '@/lib/format';
import { getErrorMessage, isNotFoundError } from '@/lib/errors';
import type { User } from '@/types/api';

function TeamDetailSkeleton() {
  return (
    <div className="page-container" aria-busy="true">
      <Skeleton className="h-8 w-36" />
      <div className="surface-card space-y-3 p-6">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <TableSkeleton rows={4} columns={4} />
    </div>
  );
}

export function TeamDetailClient({ id }: { id: number }) {
  const router = useRouter();
  const { permissions, user } = useAuth();
  const queryClient = useQueryClient();
  const validId = Number.isInteger(id) && id > 0;
  const canManage = permissions.manageTeams;
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [removing, setRemoving] = useState<User | null>(null);

  const teamQuery = useQuery({
    queryKey: queryKeys.teams.detail(id),
    queryFn: ({ signal }) => teamsApi.get(id, signal),
    enabled: validId,
  });

  const usersQuery = useQuery({
    queryKey: queryKeys.users.list({ limit: 100, sortBy: 'fullName', sortOrder: 'ASC' }),
    queryFn: ({ signal }) =>
      usersApi.list({ limit: 100, sortBy: 'fullName', sortOrder: 'ASC' }, signal),
    enabled: canManage && Boolean(teamQuery.data),
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
    ]);
  };

  const addMutation = useMutation({
    mutationFn: (userId: number) => teamsApi.addMember(id, userId),
    onSuccess: async () => {
      toast.success('Member added to team');
      setSelectedUserId('');
      await invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to add team member')),
  });

  const removeMutation = useMutation({
    mutationFn: (userId: number) => teamsApi.removeMember(id, userId),
    onSuccess: async () => {
      toast.success('Member removed from team');
      setRemoving(null);
      await invalidate();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to remove team member')),
  });

  const deleteMutation = useMutation({
    mutationFn: () => teamsApi.remove(id),
    onSuccess: async () => {
      toast.success('Team deleted');
      await invalidate();
      router.push('/teams');
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Unable to delete team')),
  });

  if (!validId || (teamQuery.isError && isNotFoundError(teamQuery.error))) {
    return (
      <div className="page-container">
        <EmptyState
          icon={UsersRound}
          title="Team not found"
          description="This team may have been deleted, or the link is no longer valid."
          action={
            <Button asChild variant="outline">
              <Link href="/teams">
                <ArrowLeft />
                Back to teams
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (teamQuery.isLoading) return <TeamDetailSkeleton />;

  if (teamQuery.isError || !teamQuery.data) {
    return (
      <div className="page-container">
        <PageHeader title="Team" />
        <ErrorState error={teamQuery.error} onRetry={() => void teamQuery.refetch()} />
      </div>
    );
  }

  const team = teamQuery.data;
  const members = team.members ?? [];
  const projects = team.projects ?? [];
  const memberIds = new Set(members.map((member) => member.id));
  const availableUsers = (usersQuery.data?.data ?? []).filter((candidate) => !memberIds.has(candidate.id));

  return (
    <div className="page-container">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground">
          <Link href="/teams">
            <ArrowLeft />
            All teams
          </Link>
        </Button>
      </div>

      <PageHeader
        title={team.name}
        description={team.description || 'No description has been added for this team yet.'}
        actions={
          canManage ? (
            <>
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil />
                Edit team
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

      <section className="surface-card p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
            <UsersRound className="size-3.5" aria-hidden="true" />
            {members.length} member{members.length === 1 ? '' : 's'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
            <FolderKanban className="size-3.5" aria-hidden="true" />
            {projects.length} project{projects.length === 1 ? '' : 's'}
          </span>
          <span className="rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
            Team #{team.id} · Created {formatDate(team.createdAt)}
          </span>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {team.description || 'No description provided.'}
        </p>
      </section>

      <div className="grid gap-4 xl:grid-cols-5">
        <section className="surface-card overflow-hidden xl:col-span-3">
          <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Members</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                People who belong to this team and their platform roles.
              </p>
            </div>
            {canManage ? (
              <div className="flex w-full gap-2 sm:w-auto">
                <Select value={selectedUserId} onValueChange={setSelectedUserId} disabled={usersQuery.isLoading}>
                  <SelectTrigger className="w-full sm:w-52" aria-label="Select user to add">
                    <SelectValue
                      placeholder={usersQuery.isLoading ? 'Loading users…' : 'Add a member…'}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {availableUsers.length === 0 ? (
                      <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                        All users are already members
                      </div>
                    ) : (
                      availableUsers.map((candidate) => (
                        <SelectItem key={candidate.id} value={String(candidate.id)}>
                          {candidate.fullName}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  className="h-9 shrink-0"
                  disabled={!selectedUserId || addMutation.isPending}
                  onClick={() => addMutation.mutate(Number(selectedUserId))}
                >
                  {addMutation.isPending ? <Loader2 className="animate-spin" /> : <UserPlus />}
                  Add
                </Button>
              </div>
            ) : null}
          </div>

          {canManage && usersQuery.isError ? (
            <p className="border-b bg-destructive/5 px-5 py-2.5 text-xs text-destructive">
              Could not load the user directory: {getErrorMessage(usersQuery.error)}
            </p>
          ) : null}

          {members.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={UsersRound}
                title="No members in this team"
                description={
                  canManage
                    ? 'Add users from the directory to give this team members and a clear point of ownership.'
                    : 'An administrator can add members to this team.'
                }
                compact
              />
            </div>
          ) : (
            <ul className="divide-y">
              {members.map((member) => (
                <li key={member.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Avatar className="size-9">
                    <AvatarFallback>{getInitials(member.fullName)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {member.fullName}
                      {member.id === user?.id ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">You</span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                  </div>
                  <RoleBadge role={member.role} />
                  {canManage ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Remove ${member.fullName} from team`}
                      disabled={removeMutation.isPending}
                      onClick={() => setRemoving(member)}
                    >
                      <UserMinus />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card overflow-hidden xl:col-span-2">
          <div className="border-b px-5 py-4">
            <h2 className="text-base font-semibold tracking-tight">Owned projects</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Projects assigned to this team.
            </p>
          </div>
          {projects.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={FolderKanban}
                title="No projects yet"
                description="Projects assigned to this team will be listed here."
                compact
              />
            </div>
          ) : (
            <ul className="divide-y">
              {projects.map((project) => (
                <li key={project.id}>
                  <Link
                    href={`/projects/${project.id}`}
                    className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FolderKanban className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{project.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {project.description || `Project #${project.id}`}
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {canManage ? (
        <TeamFormDialog open={editOpen} onOpenChange={setEditOpen} team={team} />
      ) : null}

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => (!open ? setRemoving(null) : undefined)}
        title="Remove team member?"
        description={
          <>
            <strong>{removing?.fullName}</strong> will be removed from {team.name}. Their user
            account and project access are not affected.
          </>
        }
        confirmLabel="Remove member"
        destructive
        loading={removeMutation.isPending}
        onConfirm={() => {
          if (removing) removeMutation.mutate(removing.id);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete team?"
        description={
          <>
            <strong>{team.name}</strong> will be permanently removed. Teams that still own projects
            cannot be deleted until those projects are moved or deleted.
          </>
        }
        confirmLabel="Delete team"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
