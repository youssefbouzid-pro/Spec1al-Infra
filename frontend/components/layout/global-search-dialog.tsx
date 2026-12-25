'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BellRing,
  Boxes,
  CornerDownLeft,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  Search,
  Server,
  SlidersHorizontal,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { projectsApi } from '@/services/projects.api';
import { teamsApi } from '@/services/teams.api';
import { serversApi } from '@/services/servers.api';
import { applicationsApi } from '@/services/applications.api';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';

interface SearchResultItem {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  icon: LucideIcon;
}

interface SearchGroup {
  label: string;
  items: SearchResultItem[];
}

const QUICK_LINKS: SearchResultItem[] = [
  { id: 'q-overview', label: 'Overview', sublabel: 'Infrastructure dashboard', href: '/', icon: LayoutDashboard },
  { id: 'q-servers', label: 'Servers', sublabel: 'Inventory and server consoles', href: '/servers', icon: Server },
  { id: 'q-monitoring', label: 'Monitoring', sublabel: 'CPU, memory and availability', href: '/monitoring', icon: Activity },
  { id: 'q-alerts', label: 'Alerts', sublabel: 'Active incidents and history', href: '/alerts', icon: BellRing },
  { id: 'q-rules', label: 'Alert Rules', sublabel: 'Threshold configuration', href: '/alert-rules', icon: SlidersHorizontal },
];

export function GlobalSearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 250);
  const enabled = open && debouncedQuery.length >= 2;

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects.list({ search: debouncedQuery, limit: 5, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) =>
      projectsApi.list({ search: debouncedQuery, limit: 5, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled,
  });

  const teamsQuery = useQuery({
    queryKey: queryKeys.teams.list({ search: debouncedQuery, limit: 5, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) =>
      teamsApi.list({ search: debouncedQuery, limit: 5, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled,
  });

  const serversQuery = useQuery({
    queryKey: queryKeys.servers.list({ search: debouncedQuery, limit: 5, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) =>
      serversApi.list({ search: debouncedQuery, limit: 5, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled,
  });

  const applicationsQuery = useQuery({
    queryKey: queryKeys.applications.list({ search: debouncedQuery, limit: 5, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) =>
      applicationsApi.list({ search: debouncedQuery, limit: 5, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled,
  });

  const loading =
    enabled &&
    (projectsQuery.isFetching ||
      teamsQuery.isFetching ||
      serversQuery.isFetching ||
      applicationsQuery.isFetching);

  const groups: SearchGroup[] = [
    {
      label: 'Projects',
      items: (projectsQuery.data?.data ?? []).map((project) => ({
        id: `project-${project.id}`,
        label: project.name,
        sublabel: project.team?.name ? `Team · ${project.team.name}` : 'Project',
        href: `/projects/${project.id}`,
        icon: FolderKanban,
      })),
    },
    {
      label: 'Teams',
      items: (teamsQuery.data?.data ?? []).map((team) => ({
        id: `team-${team.id}`,
        label: team.name,
        sublabel: team.description || 'Team',
        href: `/teams/${team.id}`,
        icon: UsersRound,
      })),
    },
    {
      label: 'Servers',
      items: (serversQuery.data?.data ?? []).map((server) => ({
        id: `server-${server.id}`,
        label: server.name,
        sublabel: `${server.ip} · ${server.provider} / ${server.region}`,
        href: `/servers/${server.id}`,
        icon: Server,
      })),
    },
    {
      label: 'Applications',
      items: (applicationsQuery.data?.data ?? []).map((application) => ({
        id: `application-${application.id}`,
        label: application.name,
        sublabel: `v${application.version}${application.server ? ` · ${application.server.name}` : ''}`,
        href: `/applications?search=${encodeURIComponent(application.name)}`,
        icon: Boxes,
      })),
    },
  ].filter((group) => group.items.length > 0);

  const totalResults = groups.reduce((sum, group) => sum + group.items.length, 0);

  const handleNavigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0" showCloseButton={false}>
        <DialogTitle className="sr-only">Global search</DialogTitle>
        <DialogDescription className="sr-only">
          Search projects, teams, servers and applications across CloudOps Manager.
        </DialogDescription>
        <div className="flex items-center gap-2 border-b px-3.5">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects, teams, servers, applications…"
            aria-label="Search infrastructure"
            className="h-12 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          {loading ? (
            <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
          ) : null}
          <kbd className="hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {query.trim().length < 2 ? (
            <div>
              <p className="px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Jump to
              </p>
              <ul className="space-y-0.5">
                {QUICK_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.href)}
                        className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted"
                      >
                        <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{item.label}</span>
                          <span className="block truncate text-xs text-muted-foreground">{item.sublabel}</span>
                        </span>
                        <CornerDownLeft className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : !enabled ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">Type at least 2 characters…</p>
          ) : loading && totalResults === 0 ? (
            <p className="flex items-center justify-center gap-2 px-3 py-8 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Searching infrastructure…
            </p>
          ) : totalResults === 0 ? (
            <div className="px-3 py-10 text-center">
              <p className="text-sm font-medium">No matches for “{debouncedQuery}”</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try a project, team, server name, IP address or application.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {groups.map((group) => (
                <div key={group.label}>
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </p>
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleNavigate(item.href)}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted',
                            )}
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                              <Icon className="size-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium">{item.label}</span>
                              <span className="block truncate text-xs text-muted-foreground">{item.sublabel}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t bg-muted/30 px-4 py-2.5 text-[11px] text-muted-foreground">
          <span>Search covers projects, teams, servers and applications.</span>
          <span className="hidden sm:inline">Alert text search is not exposed by the API.</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
