import type { Metadata } from 'next';
import { ServersClient } from './servers-client';
import { SERVER_STATUSES, type ServerStatus } from '@/types/api';

export const metadata: Metadata = {
  title: 'Servers',
  description: 'Inventory of compute instances with status, specs and connectivity details.',
};

function parseId(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function parseStatus(value: string | string[] | undefined): ServerStatus | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return SERVER_STATUSES.includes(raw as ServerStatus) ? (raw as ServerStatus) : undefined;
}

export default async function ServersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <ServersClient initialProjectId={parseId(params.projectId)} initialStatus={parseStatus(params.status)} />;
}
