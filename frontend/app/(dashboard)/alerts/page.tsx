import type { Metadata } from 'next';
import { AlertsClient } from './alerts-client';
import { ALERT_SEVERITIES, ALERT_STATUSES, type AlertSeverity, type AlertStatus } from '@/types/api';

export const metadata: Metadata = {
  title: 'Alerts',
  description: 'Review active incidents, acknowledge alerts and browse incident history.',
};

function parseId(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function parseEnum<T extends string>(value: string | string[] | undefined, allowed: readonly T[]): T | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return allowed.includes(raw as T) ? (raw as T) : undefined;
}

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <AlertsClient
      initialAlertId={parseId(params.alertId)}
      initialServerId={parseId(params.serverId)}
      initialStatus={parseEnum<AlertStatus>(params.status, ALERT_STATUSES)}
      initialSeverity={parseEnum<AlertSeverity>(params.severity, ALERT_SEVERITIES)}
    />
  );
}
