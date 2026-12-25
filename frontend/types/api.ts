export const USER_ROLES = ['ADMIN', 'DEVOPS', 'VIEWER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ENVIRONMENT_TYPES = ['DEVELOPMENT', 'STAGING', 'PRODUCTION'] as const;
export type EnvironmentType = (typeof ENVIRONMENT_TYPES)[number];

export const SERVER_STATUSES = ['ONLINE', 'OFFLINE', 'MAINTENANCE', 'UNKNOWN'] as const;
export type ServerStatus = (typeof SERVER_STATUSES)[number];

export const CONNECTION_STATUSES = ['CONNECTED', 'DISCONNECTED', 'UNKNOWN'] as const;
export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];

export const APPLICATION_STATUSES = ['RUNNING', 'STOPPED', 'ERROR', 'DEPLOYING'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const METRIC_TYPES = ['CPU', 'RAM', 'AVAILABILITY'] as const;
export type MetricType = (typeof METRIC_TYPES)[number];

export const ALERT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];

export const ALERT_STATUSES = ['ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'] as const;
export type AlertStatus = (typeof ALERT_STATUSES)[number];

export type SortOrder = 'ASC' | 'DESC';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
  teams?: Team[];
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: User;
}

export interface Team {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  members?: User[];
  projects?: Project[];
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  teamId: number;
  team?: Team;
  environments?: Environment[];
  createdAt: string;
  updatedAt: string;
}

export interface Environment {
  id: number;
  name: string;
  type: EnvironmentType;
  projectId: number;
  project?: Project;
  applications?: Application[];
  createdAt: string;
  updatedAt: string;
}

export interface Server {
  id: number;
  name: string;
  provider: string;
  region: string;
  cpu: number;
  ram: number;
  storage: number;
  ip: string;
  hostname: string | null;
  publicIp: string | null;
  privateIp: string | null;
  sshPort: number;
  status: ServerStatus;
  connectionStatus: ConnectionStatus;
  lastSeenAt: string | null;
  agentIdentifier: string | null;
  projectId: number;
  project?: Project;
  createdAt: string;
  updatedAt: string;
}

export interface Application {
  id: number;
  name: string;
  version: string;
  status: ApplicationStatus;
  serverId: number;
  environmentId: number | null;
  server?: Server;
  environment?: Environment | null;
  createdAt: string;
  updatedAt: string;
}

export interface AlertRule {
  id: number;
  metricType: MetricType;
  threshold: number;
  severity: AlertSeverity;
  enabled: boolean;
  serverId: number;
  server?: Server;
  createdAt: string;
  updatedAt: string;
}

export interface Alert {
  id: number;
  message: string;
  severity: AlertSeverity;
  status: AlertStatus;
  alertRuleId: number;
  alertRule?: AlertRule;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
}

export interface Metric {
  id: number;
  serverId: number;
  cpuUsage: number;
  ramUsage: number;
  isUp: boolean;
  timestamp: string;
}

export interface HistoryPoint {
  timestamp: string;
  value: number | boolean;
}

export interface ProcessSampleResult {
  metric: Metric;
  alertsCreated: number;
}

export interface TrendPoint {
  timestamp: string;
  avgCpuUsage: number;
  avgRamUsage: number;
  samples: number;
  uptimePercent: number;
}

export interface DashboardTrends {
  hours: number;
  bucketMinutes: number;
  from: string;
  points: TrendPoint[];
}

export interface DashboardSummary {
  totals: {
    teams: number;
    projects: number;
    servers: number;
    applications: number;
  };
  servers: {
    online: number;
    offline: number;
    other: number;
  };
  alerts: {
    active: number;
    critical: number;
  };
  metrics: {
    averageCpuUsage: number;
    averageRamUsage: number;
  };
  recentIncidents: Alert[];
  monitoringTrends: DashboardTrends;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
  path?: string;
  timestamp?: string;
}

export interface ListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: SortOrder;
}

export interface UsersQuery extends ListQuery {
  role?: UserRole | '';
}

export interface TeamsQuery extends ListQuery {
  memberId?: number;
}

export interface ProjectsQuery extends ListQuery {
  teamId?: number;
}

export interface EnvironmentsQuery extends ListQuery {
  projectId?: number;
  type?: EnvironmentType | '';
}

export interface ServersQuery extends ListQuery {
  projectId?: number;
  status?: ServerStatus | '';
  provider?: string;
}

export interface ApplicationsQuery extends ListQuery {
  serverId?: number;
  environmentId?: number;
  status?: ApplicationStatus | '';
}

export interface AlertRulesQuery extends ListQuery {
  serverId?: number;
  metricType?: MetricType | '';
  severity?: AlertSeverity | '';
  enabled?: boolean;
}

export interface AlertsQuery extends ListQuery {
  status?: AlertStatus | '';
  severity?: AlertSeverity | '';
  serverId?: number;
  alertRuleId?: number;
  from?: string;
  to?: string;
}

export interface MetricsQuery {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
}

export interface HistoryQuery {
  from?: string;
  to?: string;
  limit?: number;
}

export interface TrendsQuery {
  hours?: number;
  bucketMinutes?: number;
}
