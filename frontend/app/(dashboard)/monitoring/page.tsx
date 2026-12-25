import type { Metadata } from 'next';
import { MonitoringClient } from './monitoring-client';

export const metadata: Metadata = {
  title: 'Monitoring',
  description: 'Inspect CPU, memory and availability telemetry for monitored servers.',
};

function parseId(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export default async function MonitoringPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <MonitoringClient initialServerId={parseId(params.serverId)} />;
}
