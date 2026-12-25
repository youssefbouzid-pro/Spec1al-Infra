import { Badge, type BadgeProps } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { humanizeEnum } from '@/lib/format';
import type {
  AlertRule,
  AlertSeverity,
  AlertStatus,
  ApplicationStatus,
  ConnectionStatus,
  EnvironmentType,
  MetricType,
  ServerStatus,
  UserRole,
} from '@/types/api';
import { Activity, Cpu, MemoryStick } from 'lucide-react';

function Dot({ className }: { className?: string }) {
  return <span className={cn('size-1.5 rounded-full bg-current', className)} aria-hidden="true" />;
}

export function ServerStatusBadge({ status }: { status: ServerStatus }) {
  const config: Record<ServerStatus, { label: string; variant: BadgeProps['variant']; pulse?: boolean }> = {
    ONLINE: { label: 'Online', variant: 'success', pulse: true },
    OFFLINE: { label: 'Offline', variant: 'destructive' },
    MAINTENANCE: { label: 'Maintenance', variant: 'warning' },
    UNKNOWN: { label: 'Unknown', variant: 'muted' },
  };
  const item = config[status] ?? config.UNKNOWN;
  return (
    <Badge variant={item.variant}>
      <Dot className={item.pulse ? 'animate-pulse' : undefined} />
      {item.label}
    </Badge>
  );
}

export function ConnectionStatusBadge({ status }: { status: ConnectionStatus }) {
  const config: Record<ConnectionStatus, { label: string; variant: BadgeProps['variant'] }> = {
    CONNECTED: { label: 'Connected', variant: 'success' },
    DISCONNECTED: { label: 'Disconnected', variant: 'destructive' },
    UNKNOWN: { label: 'Not reporting', variant: 'muted' },
  };
  const item = config[status] ?? config.UNKNOWN;
  return (
    <Badge variant={item.variant}>
      <Dot />
      {item.label}
    </Badge>
  );
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const config: Record<ApplicationStatus, { label: string; variant: BadgeProps['variant'] }> = {
    RUNNING: { label: 'Running', variant: 'success' },
    STOPPED: { label: 'Stopped', variant: 'muted' },
    ERROR: { label: 'Error', variant: 'destructive' },
    DEPLOYING: { label: 'Deploying', variant: 'info' },
  };
  const item = config[status] ?? config.STOPPED;
  return (
    <Badge variant={item.variant}>
      <Dot />
      {item.label}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const map: Record<AlertSeverity, { label: string; className: string }> = {
    CRITICAL: { label: 'Critical', className: 'bg-red-500/10 text-red-600 dark:text-red-400' },
    HIGH: { label: 'High', className: 'bg-orange-500/10 text-orange-600 dark:text-orange-400' },
    MEDIUM: { label: 'Medium', className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
    LOW: { label: 'Low', className: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  };
  const item = map[severity] ?? map.LOW;
  return (
    <Badge variant="outline" className={cn('border-transparent', item.className)}>
      <Dot />
      {item.label}
    </Badge>
  );
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  const map: Record<AlertStatus, { label: string; variant: BadgeProps['variant'] }> = {
    ACTIVE: { label: 'Active', variant: 'destructive' },
    ACKNOWLEDGED: { label: 'Acknowledged', variant: 'warning' },
    RESOLVED: { label: 'Resolved', variant: 'success' },
  };
  const item = map[status] ?? { label: humanizeEnum(status), variant: 'muted' as const };
  return (
    <Badge variant={item.variant}>
      <Dot />
      {item.label}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const map: Record<UserRole, { variant: BadgeProps['variant']; label: string }> = {
    ADMIN: { variant: 'purple', label: 'Admin' },
    DEVOPS: { variant: 'info', label: 'DevOps' },
    VIEWER: { variant: 'muted', label: 'Viewer' },
  };
  const item = map[role] ?? { variant: 'muted' as const, label: role };
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function EnvironmentTypeBadge({ type }: { type: EnvironmentType }) {
  const map: Record<EnvironmentType, { variant: BadgeProps['variant']; label: string }> = {
    PRODUCTION: { variant: 'destructive', label: 'Production' },
    STAGING: { variant: 'warning', label: 'Staging' },
    DEVELOPMENT: { variant: 'info', label: 'Development' },
  };
  const item = map[type] ?? { variant: 'muted' as const, label: humanizeEnum(type) };
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function MetricTypeBadge({ metricType }: { metricType: MetricType }) {
  const map: Record<MetricType, { label: string; variant: BadgeProps['variant'] }> = {
    CPU: { label: 'CPU', variant: 'info' },
    RAM: { label: 'Memory', variant: 'purple' },
    AVAILABILITY: { label: 'Availability', variant: 'success' },
  };
  const item = map[metricType] ?? { label: metricType, variant: 'muted' as const };
  const Icon = metricType === 'CPU' ? Cpu : metricType === 'RAM' ? MemoryStick : Activity;
  return (
    <Badge variant={item.variant}>
      <Icon className="size-3" />
      {item.label}
    </Badge>
  );
}

export function EnabledBadge({ rule }: { rule: Pick<AlertRule, 'enabled'> }) {
  return (
    <Badge variant={rule.enabled ? 'success' : 'muted'}>
      <Dot />
      {rule.enabled ? 'Enabled' : 'Disabled'}
    </Badge>
  );
}
