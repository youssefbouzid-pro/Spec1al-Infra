import type { Metadata } from 'next';
import { ServerDetailClient } from './server-detail-client';

export const metadata: Metadata = {
  title: 'Server details',
};

export default async function ServerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const tabParam = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  return <ServerDetailClient id={Number(id)} initialTab={tabParam === 'monitoring' ? 'monitoring' : 'overview'} />;
}
