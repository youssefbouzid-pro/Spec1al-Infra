import type {
  AlertRulesQuery,
  AlertsQuery,
  ApplicationsQuery,
  EnvironmentsQuery,
  HistoryQuery,
  MetricsQuery,
  ProjectsQuery,
  ServersQuery,
  TeamsQuery,
  TrendsQuery,
  UsersQuery,
} from '@/types/api';

export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  dashboard: {
    all: ['dashboard'] as const,
    summary: ['dashboard', 'summary'] as const,
    trends: (query: TrendsQuery) => ['dashboard', 'trends', query] as const,
  },
  users: {
    all: ['users'] as const,
    list: (query: UsersQuery) => ['users', 'list', query] as const,
    detail: (id: number) => ['users', 'detail', id] as const,
  },
  teams: {
    all: ['teams'] as const,
    list: (query: TeamsQuery) => ['teams', 'list', query] as const,
    detail: (id: number) => ['teams', 'detail', id] as const,
  },
  projects: {
    all: ['projects'] as const,
    list: (query: ProjectsQuery) => ['projects', 'list', query] as const,
    detail: (id: number) => ['projects', 'detail', id] as const,
  },
  environments: {
    all: ['environments'] as const,
    list: (query: EnvironmentsQuery) => ['environments', 'list', query] as const,
    detail: (id: number) => ['environments', 'detail', id] as const,
  },
  servers: {
    all: ['servers'] as const,
    list: (query: ServersQuery) => ['servers', 'list', query] as const,
    detail: (id: number) => ['servers', 'detail', id] as const,
  },
  applications: {
    all: ['applications'] as const,
    list: (query: ApplicationsQuery) => ['applications', 'list', query] as const,
    detail: (id: number) => ['applications', 'detail', id] as const,
  },
  monitoring: {
    all: ['monitoring'] as const,
    latest: (serverId: number) => ['monitoring', 'latest', serverId] as const,
    metrics: (serverId: number, query: MetricsQuery) =>
      ['monitoring', 'metrics', serverId, query] as const,
    history: (
      serverId: number,
      type: 'cpu' | 'ram' | 'availability',
      query: HistoryQuery,
    ) => ['monitoring', 'history', serverId, type, query] as const,
  },
  alerts: {
    all: ['alerts'] as const,
    list: (query: AlertsQuery) => ['alerts', 'list', query] as const,
    history: (query: AlertsQuery) => ['alerts', 'history', query] as const,
    detail: (id: number) => ['alerts', 'detail', id] as const,
  },
  alertRules: {
    all: ['alert-rules'] as const,
    list: (query: AlertRulesQuery) => ['alert-rules', 'list', query] as const,
    detail: (id: number) => ['alert-rules', 'detail', id] as const,
  },
};
