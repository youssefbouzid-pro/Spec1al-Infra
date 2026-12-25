import type { Metadata } from 'next';
import { EnvironmentsClient } from './environments-client';

export const metadata: Metadata = {
  title: 'Environments',
  description: 'Manage deployment environments across projects.',
};

function parseId(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export default async function EnvironmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <EnvironmentsClient initialProjectId={parseId(params.projectId)} />;
}
