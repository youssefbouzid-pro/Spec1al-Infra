import type { Metadata } from 'next';
import { ApplicationsClient } from './applications-client';

export const metadata: Metadata = {
  title: 'Applications',
  description: 'Track application deployments across servers and environments.',
};

function parseId(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = Array.isArray(params.search) ? params.search[0] : params.search;
  return (
    <ApplicationsClient
      initialSearch={search ?? ''}
      initialServerId={parseId(params.serverId)}
      initialEnvironmentId={parseId(params.environmentId)}
    />
  );
}
